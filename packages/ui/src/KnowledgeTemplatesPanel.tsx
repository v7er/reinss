import {
  Alert,
  Badge,
  Button,
  Group,
  Loader,
  ScrollArea,
  Stack,
  Text,
  Textarea,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import type { KnowledgeTemplateInfo } from "@reinss/core";
import { useEffect, useState } from "react";
import { useReins } from "./context.js";
import { useAsync } from "./useAsync.js";

const BLANK = {
  id: "",
  name: "",
  description: "",
  template: `# Knowledge template

## Layers

| Layer | Glob | Purpose |
| --- | --- | --- |
| product | \`product/**\` | Product intent |
| component | \`components/**\` | Code components |
| inbox | \`inbox/**\` | Proposals |

## Required fields

title, type, status, created, updated

## Rules

1. A component node states the contract.
`,
};

export function KnowledgeTemplatesPanel() {
  const { client } = useReins();
  const state = useAsync(() => client.call<KnowledgeTemplateInfo[]>("knowledgeTemplates"), []);
  const [selected, setSelected] = useState<string | null>(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const templates = state.data ?? [];
  const current = templates.find((template) => template.id === selected) ?? null;

  useEffect(() => {
    if (!selected && templates[0]) setSelected(templates[0].id);
  }, [selected, templates]);

  const edit = (template: KnowledgeTemplateInfo) => {
    setSelected(template.id);
    setError(null);
    setNotice(
      template.builtin
        ? "Built-in templates are read-only. This starts a custom copy; change the id before saving."
        : null,
    );
    setForm({
      id: template.builtin ? `${template.id}-custom` : template.id,
      name: template.builtin ? `${template.name} custom` : template.name,
      description: template.description,
      template: template.template,
    });
  };

  const duplicate = (template: KnowledgeTemplateInfo) => {
    setSelected(null);
    setForm({
      id: `${template.id}-custom`,
      name: `${template.name} custom`,
      description: template.description,
      template: template.template,
    });
    setError(null);
    setNotice("New template draft. Change the id if needed, then Save.");
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const next = await client.call<KnowledgeTemplateInfo[]>("saveKnowledgeTemplate", form);
      state.reload();
      setSelected(form.id);
      setNotice(`Saved template "${form.name}". It is available in Initialize.`);
      void next;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!current || current.builtin) return;
    setSaving(true);
    setError(null);
    try {
      await client.call<KnowledgeTemplateInfo[]>("deleteKnowledgeTemplate", { id: current.id });
      state.reload();
      setSelected(null);
      setForm(BLANK);
      setNotice(`Deleted template "${current.name}".`);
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
          Loading templates…
        </Text>
      </Group>
    );
  }

  return (
    <Stack gap="md">
      <Stack gap={2}>
        <Text fw={600}>Knowledge templates</Text>
        <Text size="xs" c="dimmed">
          Four built-ins plus your own. Custom templates live in{" "}
          <code>.reins/knowledge/_templates/</code> and appear in the Initialize dialog.
        </Text>
      </Stack>

      <ScrollArea.Autosize mah={150} type="auto">
        <Stack gap={2}>
          {templates.map((template) => (
            <UnstyledButton
              key={template.id}
              className="reins-row"
              aria-current={selected === template.id}
              onClick={() => void edit(template)}
            >
              <span className="reins-row-main">
                <Text span size="sm" fw={600}>
                  {template.name}
                </Text>
                <Badge size="xs" variant="light" color={template.builtin ? "gray" : "teal"}>
                  {template.builtin ? "built-in" : "custom"}
                </Badge>
                <Text span size="xs" c="dimmed">
                  {template.layers} layers
                </Text>
              </span>
              <span className="reins-row-meta">{template.id}</span>
            </UnstyledButton>
          ))}
        </Stack>
      </ScrollArea.Autosize>

      <Group gap="xs">
        <Button
          size="compact-xs"
          variant="default"
          onClick={() => {
            setSelected(null);
            setForm(BLANK);
            setError(null);
            setNotice("New template draft.");
          }}
        >
          New template
        </Button>
        {current && (
          <Button size="compact-xs" variant="default" onClick={() => duplicate(current)}>
            Duplicate
          </Button>
        )}
        {current && !current.builtin && (
          <Button size="compact-xs" color="red" variant="light" onClick={() => void remove()}>
            Delete
          </Button>
        )}
      </Group>

      <TextInput
        label="Id"
        placeholder="team-api"
        value={form.id}
        onChange={(event) => setForm({ ...form, id: event.currentTarget.value })}
        disabled={Boolean(current && !current.builtin)}
        ff="monospace"
        size="xs"
      />
      <TextInput
        label="Name"
        value={form.name}
        onChange={(event) => setForm({ ...form, name: event.currentTarget.value })}
        size="xs"
      />
      <TextInput
        label="Description"
        value={form.description}
        onChange={(event) => setForm({ ...form, description: event.currentTarget.value })}
        size="xs"
      />
      <Textarea
        label="Template markdown"
        description="Needs a Layers table and a Required fields line. The first glob prefix becomes a folder."
        value={form.template}
        onChange={(event) => setForm({ ...form, template: event.currentTarget.value })}
        autosize
        minRows={10}
        maxRows={20}
        ff="monospace"
      />

      {error ? (
        <Alert color="red" variant="light">
          {error}
        </Alert>
      ) : null}
      {notice ? (
        <Alert color="blue" variant="light">
          {notice}
        </Alert>
      ) : null}

      <Group justify="flex-end">
        <Button
          size="compact-sm"
          loading={saving}
          disabled={!form.id || !form.name}
          onClick={() => void save()}
        >
          Save template
        </Button>
      </Group>
    </Stack>
  );
}
