import { Alert, Button, Code, Group, Loader, Stack, Text, Textarea } from "@mantine/core";
import type { KnowledgePrompts } from "@reinss/core";
import { useEffect, useState } from "react";
import { useReins } from "./context.js";
import { useAsync } from "./useAsync.js";

const PLACEHOLDERS = [
  "{template}",
  "{markdown}",
  "{openapi}",
  "{components}",
  "{maxNodes}",
  "{project}",
  "{vision}",
  "{domain}",
  "{domainSummary}",
  "{nodeTitle}",
  "{nodeType}",
  "{nodeSummary}",
];

export function KnowledgePromptsPanel() {
  const { client } = useReins();
  const state = useAsync(() => client.call<KnowledgePrompts>("knowledgePrompts"), []);
  const [outline, setOutline] = useState("");
  const [node, setNode] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    if (!state.data) return;
    setOutline(state.data.outline);
    setNode(state.data.node);
  }, [state.data]);

  const save = async (reset = false) => {
    setSaving(true);
    setError(null);
    setSaved(null);
    try {
      const next = await client.call<KnowledgePrompts>("saveKnowledgePrompts", {
        outline: reset ? "" : outline,
        node: reset ? "" : node,
      });
      setOutline(next.outline);
      setNode(next.node);
      setSaved(reset ? "Defaults restored." : "Prompts saved to _prompts.json.");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  if (state.loading && !state.data) {
    return (
      <Group gap="sm">
        <Loader size="sm" />
        <Text size="sm" c="dimmed">
          Loading prompts…
        </Text>
      </Group>
    );
  }

  return (
    <Stack gap="md">
      <Stack gap={2}>
        <Text fw={600}>Knowledge prompts</Text>
        <Text size="xs" c="dimmed">
          Used by the business agent loop for every template. Stored in{" "}
          <Code>.reins/knowledge/_prompts.json</Code> and committed. Leave a field empty to use the
          built-in default.
        </Text>
      </Stack>

      <Textarea
        label="Outline prompt"
        description="Plans business domains and nodes. Must return the JSON object described in the default."
        value={outline}
        onChange={(event) => setOutline(event.currentTarget.value)}
        autosize
        minRows={8}
        maxRows={18}
        ff="monospace"
      />
      <Textarea
        label="Node prompt"
        description="Writes one full node body. Must return markdown only."
        value={node}
        onChange={(event) => setNode(event.currentTarget.value)}
        autosize
        minRows={8}
        maxRows={18}
        ff="monospace"
      />

      <Stack gap={2}>
        <Text size="xs" fw={600}>
          Placeholders
        </Text>
        <Text size="xs" c="dimmed" ff="monospace">
          {PLACEHOLDERS.join("  ")}
        </Text>
      </Stack>

      {error ? (
        <Alert color="red" variant="light">
          {error}
        </Alert>
      ) : null}
      {saved ? (
        <Alert color="green" variant="light">
          {saved}
        </Alert>
      ) : null}

      <Group justify="space-between">
        <Button
          size="compact-sm"
          variant="default"
          loading={saving}
          title="Replace both prompts with the built-in defaults"
          onClick={() => void save(true)}
        >
          Restore defaults
        </Button>
        <Button
          size="compact-sm"
          loading={saving}
          title="Write both prompts to _prompts.json"
          onClick={() => void save()}
        >
          Save prompts
        </Button>
      </Group>
    </Stack>
  );
}
