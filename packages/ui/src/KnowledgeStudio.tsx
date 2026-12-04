import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Code,
  Divider,
  Group,
  Kbd,
  Loader,
  Modal,
  Paper,
  ScrollArea,
  SegmentedControl,
  Select,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import type {
  CoverageItem,
  CoverageState,
  KnowledgeAgentProgress,
  KnowledgeAgentResult,
  KnowledgeAiStep,
  KnowledgeBootstrapResult,
  KnowledgeCommentThread,
  KnowledgeNode,
  KnowledgeQueryResult,
  KnowledgeSaveResult,
  KnowledgeTemplateInfo,
  KnowledgeTree,
  NodeType,
} from "@reinss/core";
import { IconCheck, IconListTree, IconPlus, IconSitemap } from "@tabler/icons-react";
import { type CSSProperties, useEffect, useState } from "react";
import { useReins } from "./context.js";
import { KnowledgeGraph } from "./KnowledgeGraph.js";
import { KnowledgeTreeView } from "./KnowledgeTreeView.js";
import { MarkdownNodeView } from "./MarkdownNodeView.js";
import { useAsync } from "./useAsync.js";

export interface KnowledgeStudioProps {
  height?: number | string;
  initSignal?: number;
  refreshSignal?: number;
}

const AI_INIT_STAGES = [
  "Read markdown",
  "Find OpenAPI",
  "Plan components",
  "Call model",
  "Validate drafts",
  "Write nodes",
];
const CODE_INIT_STAGES = ["Apply template", "Scan code", "Write nodes"];

const coverageHint: Record<string, string> = {
  covered: "A component node exists and its links resolve.",
  stale: "A linked file changed after the node was updated.",
  orphan: "This component has no matching code directory.",
  unmapped: "A code area has no component node.",
  invalid: "The component contains an invalid node.",
};

const typeColor: Record<NodeType, string> = {
  spec: "blue",
  decision: "grape",
  constraint: "orange",
  howto: "teal",
  question: "yellow",
};

const coverageColor: Record<CoverageState, string> = {
  covered: "green",
  stale: "yellow",
  orphan: "orange",
  unmapped: "gray",
  invalid: "red",
};

const ellipsis: CSSProperties = {
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};
const panel: CSSProperties = { display: "flex", flexDirection: "column", minHeight: 0 };
const nodeTypes: NodeType[] = ["spec", "decision", "constraint", "howto", "question"];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function TypeBadge({ type }: { type: NodeType }) {
  return (
    <Badge
      size="xs"
      variant="light"
      color={typeColor[type]}
      radius="sm"
      title={`Node type: ${type}`}
    >
      {type}
    </Badge>
  );
}

function Loading({ label }: { label: string }) {
  return (
    <Group gap="sm">
      <Loader size="sm" />
      <Text size="sm" c="dimmed">
        {label}
      </Text>
    </Group>
  );
}

export function KnowledgeStudio({
  height = "100%",
  initSignal = 0,
  refreshSignal = 0,
}: KnowledgeStudioProps) {
  const { client } = useReins();
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [draft, setDraft] = useState("");
  const [commentError, setCommentError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [actionError, setActionError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    type: "spec" as NodeType,
    folder: "",
    file: "",
    linkTo: "",
    body: "",
  });
  const [targetFolder, setTargetFolder] = useState("");
  const [saved, setSaved] = useState<KnowledgeSaveResult | null>(null);
  const [acceptTo, setAcceptTo] = useState("");
  const [savingNode, setSavingNode] = useState(false);
  const [initOpen, setInitOpen] = useState(false);
  const [initTemplate, setInitTemplate] = useState<string>("default");
  const [initCode, setInitCode] = useState(true);
  const [initAgent, setInitAgent] = useState(false);
  const [agentProgress, setAgentProgress] = useState<KnowledgeAgentProgress>({
    running: false,
    step: "Idle",
    current: 0,
    total: 0,
    files: [],
  });
  const [initBusy, setInitBusy] = useState(false);
  const [initPreview, setInitPreview] = useState<string | null>(null);
  const [initResult, setInitResult] = useState<string | null>(null);
  const [initStage, setInitStage] = useState(0);
  const [initTrace, setInitTrace] = useState<KnowledgeAiStep[]>([]);
  const [view, setView] = useState<"tree" | "graph">("tree");
  const treeState = useAsync(() => client.call<KnowledgeTree>("knowledgeTree"), []);
  const coverageState = useAsync(() => client.call<CoverageItem[]>("knowledgeCoverage"), []);
  const nodeState = useAsync(
    () =>
      selected
        ? client.call<KnowledgeNode>("knowledgeNode", { address: selected })
        : Promise.resolve(null),
    [selected],
  );
  const commentsState = useAsync(
    () =>
      selected
        ? client.call<KnowledgeCommentThread>("knowledgeComments", { address: selected })
        : Promise.resolve(null),
    [selected],
  );
  const templatesState = useAsync(
    () => client.call<KnowledgeTemplateInfo[]>("knowledgeTemplates"),
    [],
  );
  const searchState = useAsync(
    () =>
      submitted
        ? client.call<KnowledgeQueryResult>("searchKnowledge", { query: submitted, limit: 10 })
        : Promise.resolve(null),
    [submitted],
  );

  const tree = treeState.data;
  const node = nodeState.data;
  useEffect(() => {
    if (initSignal > 0) setInitOpen(true);
  }, [initSignal]);

  useEffect(() => {
    if (refreshSignal > 0) {
      treeState.reload();
      coverageState.reload();
      nodeState.reload();
    }
  }, [refreshSignal, treeState.reload, coverageState.reload, nodeState.reload]);

  const coverage = coverageState.data;
  const canSave = Boolean(form.title.trim() && form.body.trim());
  const errorMessage =
    treeState.error?.message ??
    coverageState.error?.message ??
    nodeState.error?.message ??
    commentsState.error?.message ??
    searchState.error?.message ??
    actionError;

  const reload = () => {
    treeState.reload();
    coverageState.reload();
    nodeState.reload();
    commentsState.reload();
  };

  const setType = (value: string | null) => value && setForm({ ...form, type: value as NodeType });

  const change =
    (key: keyof typeof form) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      // Read before setState: React may run the updater after the event is reset,
      // and then event.currentTarget is null.
      const value = event.currentTarget.value;
      setForm((current) => ({ ...current, [key]: value }));
    };

  const run = (action: () => Promise<KnowledgeSaveResult>, done?: () => void) => {
    setSavingNode(true);
    setActionError(null);
    action()
      .then((result) => {
        setSaved(result);
        treeState.reload();
        setSelected(result.address);
        done?.();
      })
      .catch((err: unknown) => setActionError(err instanceof Error ? err.message : String(err)))
      .finally(() => setSavingNode(false));
  };

  const openForm = (folder = targetFolder, linkTo = "") => {
    setForm({
      title: "",
      type: "spec",
      folder,
      file: "",
      linkTo,
      body: "",
    });
    setTargetFolder(folder);
    setFormOpen(true);
  };

  const saveNode = () => {
    if (!tree?.template) return;
    const folder = form.folder.trim().replace(/^\/+|\/+$/g, "");
    const fileName = slugify(form.file || form.title);
    const address = folder ? `${folder}/${fileName}` : fileName;
    run(
      () =>
        client.call<KnowledgeSaveResult>("saveKnowledgeNode", {
          address,
          title: form.title,
          type: form.type,
          body: form.body,
          links: form.linkTo ? [{ rel: "relates_to" as const, node: form.linkTo }] : [],
          ...(folder ? { component: folder } : {}),
        }),
      () => {
        setFormOpen(false);
        setTargetFolder(folder);
      },
    );
  };

  const acceptNode = () => {
    if (!node) return;
    const component = node.component === "inbox" ? acceptTo.trim() : node.component;
    run(
      () =>
        client.call<KnowledgeSaveResult>("acceptKnowledgeNode", {
          address: node.address,
          component,
        }),
      () => {
        setAcceptTo("");
        commentsState.reload();
      },
    );
  };

  const addComment = async () => {
    const body = draft.trim();
    if (!selected || !body) return;
    setSaving(true);
    setCommentError(null);
    try {
      await client.call<KnowledgeCommentThread>("addKnowledgeComment", { address: selected, body });
      setDraft("");
      commentsState.reload();
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const saveEdit = async (input: { title: string; type: NodeType; body: string }) => {
    if (!node) return;
    const result = await client.call<KnowledgeSaveResult>("saveKnowledgeNode", {
      address: node.address,
      title: input.title,
      type: input.type,
      body: input.body,
    });
    setSaved(result);
    treeState.reload();
    nodeState.reload();
  };

  useEffect(() => {
    if (initOpen) templatesState.reload();
  }, [initOpen, templatesState.reload]);

  const runInit = async (write: boolean) => {
    setInitBusy(true);
    setActionError(null);
    setInitPreview(null);
    setInitResult(null);
    setInitTrace([]);
    setInitStage(0);
    setAgentProgress({ running: false, step: "Starting", current: 0, total: 0, files: [] });
    const stages = initAgent ? AI_INIT_STAGES : CODE_INIT_STAGES;
    let progressTimer: number | null = null;
    const stageTimer = window.setInterval(() => {
      setInitStage((current) => Math.min(current + 1, stages.length - 1));
    }, 700);
    try {
      await client.call<{ created: string[]; kept: boolean }>("initKnowledge", {
        template: initTemplate,
      });
      if (initAgent) {
        if (write) {
          progressTimer = window.setInterval(() => {
            void client
              .call<KnowledgeAgentProgress>("knowledgeAgentProgress")
              .then((progress) => setAgentProgress(progress))
              .catch(() => undefined);
          }, 500);
        }
        const agent = await client.call<KnowledgeAgentResult>("knowledgeAgent", { write });
        setInitTrace(agent.steps);
        if (!write) {
          setInitPreview(
            `Agent outline: ${agent.outline.domains.length} domains, ${agent.outline.domains.reduce((sum, domain) => sum + domain.nodes.length, 0)} nodes. Seed: ${agent.seed}`,
          );
        } else {
          setInitResult(
            `${agent.written.length} written, ${agent.skipped.length} skipped. Seed: ${agent.seed}`,
          );
          reload();
        }
        return;
      }
      if (!initCode) {
        setInitResult("Template ready. Turn on code scan to create component nodes.");
        reload();
        return;
      }
      const plan = await client.call<KnowledgeBootstrapResult>("bootstrapKnowledge", { write });
      if (!write) {
        setInitPreview(
          `Plan: ${plan.components.length} components, ${plan.skipped.length} skipped.${
            plan.truncated ? " Truncated by the cap." : ""
          }`,
        );
      } else {
        setInitResult(`${plan.written.length} files written.`);
        setInitTrace([
          { label: "Apply template", detail: "template.md kept or created", ms: 0 },
          { label: "Scan code", detail: `${plan.components.length} components planned`, ms: 0 },
          { label: "Write nodes", detail: `${plan.written.length} files written`, ms: 0 },
        ]);
        reload();
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      window.clearInterval(stageTimer);
      if (progressTimer !== null) window.clearInterval(progressTimer);
      setInitBusy(false);
    }
  };

  const nodePanel = node ? (
    <ScrollArea style={{ flex: 1, minHeight: 0 }} type="auto" p="md">
      <Stack gap="sm">
        <MarkdownNodeView node={node} onClose={() => setSelected(null)} onSave={saveEdit} />
        {node.status === "proposed" && node.source === "reins" && (
          <Group gap="xs" align="flex-end">
            {node.component === "inbox" && (
              <TextInput
                size="xs"
                label="Destination component"
                value={acceptTo}
                onChange={(event) => setAcceptTo(event.currentTarget.value)}
                style={{ flex: 1 }}
              />
            )}
            <Button
              size="compact-sm"
              loading={savingNode}
              disabled={node.component === "inbox" && !acceptTo.trim()}
              title="Move the node into a component and mark it accepted"
              onClick={acceptNode}
            >
              Accept
            </Button>
          </Group>
        )}
        <Divider label="Comments" labelPosition="left" />
        {commentsState.data && (
          <Stack gap="xs">
            {!commentsState.data.refAvailable && (
              <Text size="xs" c="dimmed">
                Git notes ref is absent. Comments may not persist.
              </Text>
            )}
            {commentsState.data.comments.length === 0 && (
              <Text size="xs" c="dimmed">
                No comments yet.
              </Text>
            )}
            {commentsState.data.comments.map((comment) => (
              <Text key={comment.id} size="sm" style={{ whiteSpace: "pre-wrap" }}>
                <Text span size="xs" c="dimmed">
                  {comment.author} · {comment.at}
                  {comment.resolved ? " · resolved " : " "}
                </Text>
                {comment.body}
              </Text>
            ))}
            <Textarea
              value={draft}
              onChange={(event) => setDraft(event.currentTarget.value)}
              placeholder="Add a comment"
              aria-label="Add a comment"
              autosize
              minRows={2}
              maxRows={4}
            />
            {commentError && (
              <Text size="xs" c="red">
                {commentError}
              </Text>
            )}
            <Group justify="flex-end">
              <Button
                size="compact-sm"
                loading={saving}
                disabled={!draft.trim()}
                title="Store this comment in git notes refs/notes/reins"
                onClick={addComment}
              >
                Add comment
              </Button>
            </Group>
          </Stack>
        )}
      </Stack>
    </ScrollArea>
  ) : (
    <Text size="sm" c="dimmed" p="sm">
      Select a node to read it.
    </Text>
  );

  return (
    <Stack gap="sm" h={height}>
      <Group justify="space-between" gap="sm" wrap="nowrap">
        <form
          style={{ flex: 1, maxWidth: 520 }}
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(query.trim());
          }}
        >
          <Group gap="xs" wrap="nowrap">
            <TextInput
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              placeholder="Search knowledge"
              aria-label="Search knowledge"
              radius="xl"
              style={{ flex: 1 }}
            />
            <Button
              type="submit"
              size="compact-sm"
              variant="default"
              title="Search title, headings, body, tags, and links by meaning"
            >
              Search
            </Button>
          </Group>
        </form>
        <SegmentedControl
          size="xs"
          radius="xl"
          value={view}
          aria-label="Knowledge view"
          onChange={(value) => {
            const next = value as "tree" | "graph";
            setView(next);
            if (next === "graph") setSubmitted("");
          }}
          data={[
            {
              value: "tree",
              label: (
                <span
                  title="Folder tree"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    minWidth: 64,
                  }}
                >
                  <IconListTree size={14} />
                  <span>Tree</span>
                </span>
              ),
            },
            {
              value: "graph",
              label: (
                <span
                  title="Node graph"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    minWidth: 64,
                  }}
                >
                  <IconSitemap size={14} />
                  <span>Graph</span>
                </span>
              ),
            },
          ]}
        />
      </Group>

      {searchState.data && (
        <Text size="xs" c="dimmed">
          {searchState.data.filter.reason} · {searchState.data.total} matches ·{" "}
          {searchState.data.tookMs} ms
        </Text>
      )}
      {errorMessage && (
        <Alert color="red" variant="light">
          {errorMessage}
        </Alert>
      )}
      {saved && (
        <Paper withBorder radius="lg" p="xs">
          <Text size="xs" c="dimmed" mb={4}>
            {saved.address}
          </Text>
          <Code block data-language="diff" style={{ maxHeight: 120, overflow: "auto" }}>
            {saved.diff}
          </Code>
        </Paper>
      )}
      {treeState.loading && !tree && <Loading label="Loading knowledge…" />}

      {tree && tree.template === null && (
        <Paper withBorder radius="lg" p="lg" style={{ flex: 1 }}>
          <Stack gap="sm" align="flex-start">
            <Text fw={600}>No knowledge template yet.</Text>
            <Text size="sm" c="dimmed">
              Knowledge Studio reads `.reins/knowledge/template.md`. Press <Kbd>Cmd</Kbd> +{" "}
              <Kbd>K</Kbd> and run <b>Initialize knowledge</b> to create it.
            </Text>
          </Stack>
        </Paper>
      )}

      {tree && tree.template !== null && view === "graph" && !submitted ? (
        <div
          style={{
            position: "relative",
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <Paper withBorder radius="lg" p="xs" style={{ ...panel, flex: 1 }}>
            <Group justify="space-between" px={6} pb={4} wrap="nowrap">
              <Text size="xs" tt="uppercase" c="dimmed" fw={600}>
                Graph
              </Text>
              <ActionIcon
                size={18}
                radius="sm"
                variant="subtle"
                aria-label="New file at the knowledge root"
                title="New file at the knowledge root"
                onClick={() => openForm(targetFolder)}
              >
                <IconPlus size={13} />
              </ActionIcon>
            </Group>
            <KnowledgeGraph
              tree={tree}
              selected={selected}
              onSelect={setSelected}
              onCreate={(address) => {
                const source = tree.nodes.find((item) => item.address === address);
                openForm(source?.component ?? "", address);
              }}
              height="100%"
            />
          </Paper>
          {node && (
            <Paper
              withBorder
              radius="lg"
              style={{
                position: "absolute",
                top: 8,
                right: 8,
                bottom: 8,
                width: "min(420px, 92%)",
                zIndex: 10,
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                boxShadow: "0 16px 48px rgb(0 0 0 / 20%)",
              }}
            >
              {nodePanel}
            </Paper>
          )}
        </div>
      ) : tree && tree.template !== null ? (
        <div
          style={{
            display: "grid",
            flex: 1,
            gap: 12,
            gridTemplateColumns: "minmax(0, 0.9fr) minmax(0, 1.4fr)",
            minHeight: 0,
          }}
        >
          <Paper withBorder radius="lg" p="xs" style={panel}>
            <Group justify="space-between" px={6} pb={4} wrap="nowrap">
              <Text size="xs" tt="uppercase" c="dimmed" fw={600}>
                {submitted ? "Results" : "Components"}
              </Text>
              {!submitted && (
                <ActionIcon
                  size={18}
                  radius="sm"
                  variant="subtle"
                  aria-label="New file at the knowledge root"
                  title="New file at the knowledge root"
                  onClick={() => openForm("")}
                >
                  <IconPlus size={13} />
                </ActionIcon>
              )}
            </Group>
            <ScrollArea style={{ flex: 1 }} type="auto">
              {submitted ? (
                <Stack gap={0}>
                  {searchState.loading && <Loading label="Searching…" />}
                  {searchState.data?.items.map((hit) => (
                    <UnstyledButton
                      key={hit.address}
                      className="reins-row"
                      aria-current={selected === hit.address}
                      title={`${hit.title} — ${hit.type} in ${hit.component || "root"}\n${hit.address}`}
                      onClick={() => setSelected(hit.address)}
                    >
                      <span style={{ minWidth: 0 }}>
                        <span style={{ ...ellipsis, fontWeight: 550 }}>
                          <TypeBadge type={hit.type} /> {hit.title}
                        </span>
                        <Text size="xs" c="dimmed" style={ellipsis}>
                          {hit.excerpt}
                        </Text>
                      </span>
                      <span className="reins-row-meta">{hit.score.toFixed(2)}</span>
                    </UnstyledButton>
                  ))}
                  {searchState.data?.items.length === 0 && (
                    <Text size="sm" c="dimmed" p="sm">
                      No matches.
                    </Text>
                  )}
                </Stack>
              ) : (
                <KnowledgeTreeView
                  nodes={tree.nodes}
                  components={tree.components}
                  selected={selected}
                  selectedFolder={targetFolder}
                  onSelect={setSelected}
                  onSelectFolder={setTargetFolder}
                  onCreate={(folder) => openForm(folder)}
                />
              )}
            </ScrollArea>
          </Paper>

          <Paper withBorder radius="lg" style={panel}>
            {nodePanel}
          </Paper>
        </div>
      ) : null}

      {tree && (
        <Paper withBorder radius="lg" p="xs">
          <Group justify="space-between" mb={4}>
            <Text size="xs" tt="uppercase" c="dimmed" fw={600}>
              Coverage
            </Text>
            <Text size="xs" c="dimmed">
              {coverage?.length ?? 0} findings
            </Text>
          </Group>
          <ScrollArea.Autosize mah={120} type="auto">
            <Stack gap={4}>
              {coverage?.map((item, index) => (
                <Text key={`${item.component}-${item.address ?? index}`} component="div" size="xs">
                  <Badge
                    size="xs"
                    variant="light"
                    color={coverageColor[item.state]}
                    radius="sm"
                    mr={6}
                    title={coverageHint[item.state]}
                  >
                    {item.state}
                  </Badge>
                  <Text span fw={600}>
                    {item.component}
                  </Text>{" "}
                  · {item.message} ·{" "}
                  <Text span c="dimmed">
                    {item.fix}
                  </Text>
                </Text>
              ))}
              {coverage?.length === 0 && (
                <Text size="xs" c="dimmed">
                  No coverage findings.
                </Text>
              )}
            </Stack>
          </ScrollArea.Autosize>
        </Paper>
      )}

      <Modal
        opened={initOpen}
        onClose={() => setInitOpen(false)}
        title="Initialize knowledge"
        centered
        size="lg"
      >
        <Stack gap="sm">
          <Select
            label="Template"
            data={
              templatesState.data?.map((template) => ({
                value: template.id,
                label: `${template.name}${template.builtin ? "" : " (custom)"}`,
              })) ?? [{ value: "default", label: "Default" }]
            }
            value={initTemplate}
            onChange={(value) => value && setInitTemplate(value)}
          />
          <Switch
            label="Scan code with Trail"
            description="Creates one proposed node per component."
            checked={initCode}
            onChange={(event) => setInitCode(event.currentTarget.checked)}
          />
          <Switch
            label="Business agent loop"
            description="One seed, then a full write per business node. Several model calls; can take a few minutes."
            checked={initAgent}
            onChange={(event) => setInitAgent(event.currentTarget.checked)}
          />
          {(initBusy || initTrace.length > 0) && (
            <Stack gap={3}>
              {(initBusy
                ? (initAgent ? AI_INIT_STAGES : CODE_INIT_STAGES).map((label, index) => ({
                    label,
                    detail: "",
                    ms: 0,
                    state: index < initStage ? "done" : index === initStage ? "active" : "todo",
                  }))
                : initTrace.map((step) => ({ ...step, state: "done" }))
              ).map((step) => (
                <Group key={step.label} gap={6} wrap="nowrap">
                  {step.state === "done" ? (
                    <IconCheck size={13} color="var(--mantine-color-green-6)" />
                  ) : step.state === "active" ? (
                    <Loader size={12} />
                  ) : (
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 6,
                        border: "1px solid var(--reins-hairline-strong)",
                      }}
                    />
                  )}
                  <Text size="xs" fw={step.state === "active" ? 600 : 400}>
                    {step.label}
                  </Text>
                  {step.detail && (
                    <Text size="xs" c="dimmed" truncate>
                      · {step.detail}
                    </Text>
                  )}
                  {step.ms > 0 && (
                    <Text size="xs" c="dimmed" ml="auto">
                      {step.ms} ms
                    </Text>
                  )}
                </Group>
              ))}
            </Stack>
          )}
          {initAgent && agentProgress.files.length > 0 && (
            <Paper withBorder radius="md" p="xs">
              <Group justify="space-between" mb={4}>
                <Text size="xs" fw={600}>
                  {agentProgress.step}
                </Text>
                <Text size="xs" c="dimmed">
                  {agentProgress.current}/{agentProgress.total} files
                </Text>
              </Group>
              <ScrollArea.Autosize mah={180} type="auto">
                <Stack gap={2}>
                  {agentProgress.files.map((file) => (
                    <Group key={file.path} gap={6} wrap="nowrap">
                      {file.status === "done" ? (
                        <IconCheck size={13} color="var(--mantine-color-green-6)" />
                      ) : file.status === "writing" ? (
                        <Loader size={12} />
                      ) : file.status === "skipped" ? (
                        <Text size="xs" c="dimmed">
                          –
                        </Text>
                      ) : (
                        <span
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: 6,
                            border: "1px solid var(--reins-hairline-strong)",
                          }}
                        />
                      )}
                      <Text size="xs" ff="monospace" truncate>
                        {file.path}
                      </Text>
                    </Group>
                  ))}
                </Stack>
              </ScrollArea.Autosize>
            </Paper>
          )}
          {initPreview && (
            <Code block style={{ maxHeight: 180, overflow: "auto", whiteSpace: "pre-wrap" }}>
              {initPreview}
            </Code>
          )}
          {initResult && (
            <Alert color="green" variant="light">
              {initResult}
            </Alert>
          )}
          {actionError && (
            <Alert color="red" variant="light">
              {actionError}
            </Alert>
          )}
          <Group justify="flex-end">
            <Button
              size="compact-sm"
              variant="default"
              loading={initBusy}
              title="Show the template and plan or prompt without writing anything"
              onClick={() => void runInit(false)}
            >
              Preview
            </Button>
            <Button
              size="compact-sm"
              loading={initBusy}
              title="Create the template, then write proposed nodes"
              onClick={() => void runInit(true)}
            >
              Initialize
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={formOpen} onClose={() => setFormOpen(false)} title="New file" centered>
        <Stack gap="sm">
          <TextInput
            label="Folder"
            description="Empty means the knowledge root. Use an existing folder path to keep the tree tidy."
            placeholder="components/billing"
            value={form.folder}
            onChange={change("folder")}
            ff="monospace"
          />
          <TextInput
            label="File name"
            description="Lowercase kebab case, without .md. Defaults to the title."
            placeholder="refund-policy"
            value={form.file}
            onChange={change("file")}
            ff="monospace"
          />
          <TextInput label="Title" value={form.title} onChange={change("title")} />
          <Select label="Type" data={nodeTypes} value={form.type} onChange={setType} />
          {form.linkTo && (
            <Alert color="blue" variant="light">
              Creates a <code>relates_to</code> link to <code>{form.linkTo}</code>.
            </Alert>
          )}
          <Textarea label="Body" autosize minRows={6} value={form.body} onChange={change("body")} />
          {actionError && (
            <Alert color="red" variant="light">
              {actionError}
            </Alert>
          )}
          <Group justify="flex-end">
            <Button
              loading={savingNode}
              disabled={!canSave}
              title="Create the markdown file in this folder"
              onClick={saveNode}
            >
              Save
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
