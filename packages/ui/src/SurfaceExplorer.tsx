import {
  Alert,
  Badge,
  Group,
  Loader,
  Paper,
  ScrollArea,
  Select,
  Stack,
  Switch,
  Tabs,
  Text,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import type { Component, Surface, SurfacePage } from "@reinss/core";
import { IconSearch } from "@tabler/icons-react";
import { useEffect, useMemo, useState } from "react";
import { useReins } from "./context.js";
import { isSurfaceCacheFresh, readSurfaceCache, writeSurfaceCache } from "./surfaceCache.js";
import { useAsync } from "./useAsync.js";

export interface SurfaceExplorerProps {
  kind?: Surface["kind"];
  framework?: string;
  height?: number | string;
}

const kindColor: Record<Component["kind"], string> = {
  webapp: "blue",
  mobile: "grape",
  backoffice: "orange",
  core: "teal",
  cli: "cyan",
  service: "indigo",
  library: "gray",
  unknown: "gray",
};

export function SurfaceExplorer({ kind, framework, height = "100%" }: SurfaceExplorerProps) {
  const { client, onNavigate, repoRoot } = useReins();
  const [query, setQuery] = useState("");
  const [component, setComponent] = useState<string | null>(null);
  const [changedOnly, setChangedOnly] = useState(false);
  const [openapiOnly, setOpenapiOnly] = useState(false);
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const filterKey = JSON.stringify({
    repo: repoRoot ?? "repo",
    kind: kind ?? null,
    framework: framework ?? null,
    query,
    component,
    changedOnly,
    openapiOnly,
  });
  const state = useAsync(
    async () => {
      if (isSurfaceCacheFresh(filterKey)) {
        const cached = readSurfaceCache(filterKey);
        if (cached) return cached;
      }
      const page = await client.call<SurfacePage>("listSurfaces", {
        ...(kind ? { kind } : {}),
        ...(framework ? { framework } : {}),
        ...(query ? { query } : {}),
        ...(component ? { component } : {}),
        ...(changedOnly ? { changed: true } : {}),
        ...(openapiOnly ? { evidence: "openapi" } : {}),
        range: { mode: "working" },
        limit: 500,
      });
      writeSurfaceCache(filterKey, page);
      return page;
    },
    [kind, framework, query, component, changedOnly, openapiOnly, filterKey],
    readSurfaceCache(filterKey),
  );

  // First paint comes from the cache; refresh in the background every 10 seconds.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      state.reload();
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [state.reload]);

  const componentOptions = useMemo(() => {
    const components = state.data?.components ?? [];
    const kinds = [...new Set(components.map((item) => item.kind))];
    return [
      {
        group: "Kind",
        items: kinds.map((item) => ({ value: item, label: item })),
      },
      {
        group: "Component",
        items: components.map((item) => ({
          value: item.id,
          label: `${item.name} (${item.kind})`,
        })),
      },
    ];
  }, [state.data]);

  const groups = useMemo(() => {
    const data = state.data;
    if (!data) return [];
    const buckets = new Map<string, Surface[]>();
    for (const surface of data.items) {
      const list = buckets.get(surface.componentId) ?? [];
      list.push(surface);
      buckets.set(surface.componentId, list);
    }
    return data.components
      .filter((component) => buckets.has(component.id))
      .map((component) => ({ component, surfaces: buckets.get(component.id) ?? [] }));
  }, [state.data]);

  const active = groups.some((group) => group.component.id === activeGroup)
    ? activeGroup
    : (groups[0]?.component.id ?? null);

  return (
    <Stack gap="sm" h={height} style={{ minHeight: 0 }}>
      <Group justify="space-between">
        <TextInput
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          placeholder="Filter routes, pages, commands"
          aria-label="Filter surfaces"
          radius="md"
          leftSection={<IconSearch size={16} />}
          style={{ flex: 1, maxWidth: 420 }}
        />
        <Group gap="md">
          <Select
            value={component}
            onChange={setComponent}
            data={componentOptions}
            placeholder="All components"
            aria-label="Filter by component"
            clearable
            searchable
            radius="md"
            style={{ width: 220 }}
          />
          <Switch
            size="sm"
            checked={changedOnly}
            onChange={(event) => setChangedOnly(event.currentTarget.checked)}
            label="Changed only"
          />
          <Switch
            size="sm"
            checked={openapiOnly}
            onChange={(event) => setOpenapiOnly(event.currentTarget.checked)}
            label="OpenAPI only"
          />
          <Badge variant="light" color="gray" radius="xl">
            {state.data?.total ?? 0} surfaces
          </Badge>
        </Group>
      </Group>
      {state.loading && !state.data ? (
        <Group gap="sm">
          <Loader size="sm" />
          <Text size="sm" c="dimmed">
            Scanning entry points…
          </Text>
        </Group>
      ) : null}
      {state.error ? (
        <Alert color="red" variant="light">
          {state.error.message}
        </Alert>
      ) : null}
      {groups.length > 0 ? (
        <Tabs
          value={active}
          onChange={(value) => setActiveGroup(value)}
          style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}
        >
          <Tabs.List>
            {groups.map(({ component: groupComponent, surfaces }) => (
              <Tabs.Tab
                key={groupComponent.id}
                value={groupComponent.id}
                title={`${groupComponent.kind} · ${surfaces.length} surfaces`}
              >
                <Group gap={6} wrap="nowrap">
                  <span>{groupComponent.name}</span>
                  <Badge size="xs" variant="light" color={kindColor[groupComponent.kind]}>
                    {surfaces.length}
                  </Badge>
                  {groupComponent.changed ? (
                    <Badge size="xs" variant="filled" color="yellow">
                      changed
                    </Badge>
                  ) : null}
                </Group>
              </Tabs.Tab>
            ))}
          </Tabs.List>
          {groups.map(({ component: groupComponent, surfaces }) => (
            <Tabs.Panel
              key={groupComponent.id}
              value={groupComponent.id}
              pt="sm"
              style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}
            >
              <Group gap="xs" mb={6}>
                <Badge size="xs" variant="light" color={kindColor[groupComponent.kind]}>
                  {groupComponent.kind}
                </Badge>
                <Text size="xs" c="dimmed">
                  {groupComponent.name} owns {surfaces.length} entry points
                </Text>
              </Group>
              <ScrollArea style={{ flex: 1 }} type="auto">
                <Paper withBorder radius="lg" p={4}>
                  {surfaces.map((surface) => (
                    <UnstyledButton
                      key={`${surface.id}-${surface.file}-${surface.line}`}
                      className="reins-row"
                      onClick={() => onNavigate?.({ type: "surface", id: surface.id })}
                    >
                      <span className="reins-row-main">
                        {surface.method ? `${surface.method} ` : ""}
                        {surface.route ?? surface.label}
                        {surface.change ? (
                          <Badge
                            size="xs"
                            ml={8}
                            variant="light"
                            color={surface.change.touched ? "yellow" : "gray"}
                          >
                            {surface.change.touched ? "changed" : "file"}
                          </Badge>
                        ) : null}
                      </span>
                      <span className="reins-row-meta">
                        {surface.file}:{surface.line}
                        {surface.symbolName ? ` · ${surface.symbolName}` : ""}
                      </span>
                    </UnstyledButton>
                  ))}
                </Paper>
              </ScrollArea>
            </Tabs.Panel>
          ))}
        </Tabs>
      ) : state.data ? (
        <Text size="sm" c="dimmed">
          {changedOnly
            ? "No surfaces changed in the working tree."
            : "No surfaces found. Try a repository with Express, Hono, Next.js, React Router, Commander, or FastAPI."}
        </Text>
      ) : null}
    </Stack>
  );
}
