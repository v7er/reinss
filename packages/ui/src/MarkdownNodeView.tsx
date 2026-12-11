import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Code,
  Group,
  SegmentedControl,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from "@mantine/core";
import type { KnowledgeNode, NodeType } from "@reinss/core";
import { IconCheck, IconCopy, IconX } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { stripDuplicateHeading } from "./markdown.js";

const nodeTypes: NodeType[] = ["spec", "decision", "constraint", "howto", "question"];

const typeColor: Record<NodeType, string> = {
  spec: "blue",
  decision: "grape",
  constraint: "orange",
  howto: "teal",
  question: "yellow",
};

const statusColor: Record<string, string> = {
  proposed: "gray",
  accepted: "green",
  superseded: "yellow",
  deprecated: "orange",
  rejected: "red",
};

function CodeFrame({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);
  return (
    <div className="reins-md-code">
      <div className="reins-md-code-head">
        <span>code</span>
        <Tooltip label={copied ? "Copied" : "Copy code"} position="left">
          <ActionIcon
            size={18}
            radius="sm"
            variant="subtle"
            aria-label="Copy code"
            onClick={() => {
              const text = ref.current?.textContent ?? "";
              void navigator.clipboard.writeText(text).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1200);
              });
            }}
          >
            {copied ? <IconCheck size={13} /> : <IconCopy size={13} />}
          </ActionIcon>
        </Tooltip>
      </div>
      <pre ref={ref}>{children}</pre>
    </div>
  );
}

export interface MarkdownNodeViewProps {
  node: KnowledgeNode;
  onClose?: () => void;
  onSave?: (input: { title: string; type: NodeType; body: string }) => Promise<void>;
}

export function MarkdownNodeView({ node, onClose, onSave }: MarkdownNodeViewProps) {
  const [mode, setMode] = useState<"view" | "edit">("view");
  const [title, setTitle] = useState(node.title);
  const [type, setType] = useState<NodeType>(node.type);
  const [body, setBody] = useState(node.body);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMode("view");
    setError(null);
    setTitle(node.title);
    setType(node.type);
    setBody(node.body);
  }, [node]);

  const save = async () => {
    if (!onSave) return;
    setSaving(true);
    setError(null);
    try {
      await onSave({ title: title.trim(), type, body });
      setMode("view");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    // display: contents keeps the sticky header in the scroll content's containing block.
    // A real box here is only as tall as the header plus the body, so the header unsticks
    // and content scrolls over it when the body is short.
    <Stack gap="sm" style={{ display: "contents" }}>
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 3,
          background: "var(--mantine-color-body)",
          paddingBottom: 6,
        }}
      >
        <Group justify="space-between" wrap="nowrap" align="flex-start">
          <Text fw={650} size="lg" style={{ minWidth: 0 }}>
            {node.title}
          </Text>
          <Group gap={4} wrap="nowrap">
            <SegmentedControl
              size="xs"
              radius="md"
              value={mode}
              onChange={(value) => setMode(value as "view" | "edit")}
              data={[
                { label: "View", value: "view" },
                { label: "Edit", value: "edit" },
              ]}
            />
            {onClose && (
              <Tooltip label="Close" position="left">
                <ActionIcon
                  size="md"
                  radius="md"
                  variant="subtle"
                  aria-label="Close node"
                  onClick={onClose}
                >
                  <IconX size={16} />
                </ActionIcon>
              </Tooltip>
            )}
          </Group>
        </Group>

        <Group gap={6}>
          <Badge size="xs" variant="light" color={typeColor[node.type]} title="Node type">
            {node.type}
          </Badge>
          <Badge
            size="xs"
            variant="light"
            color={statusColor[node.status] ?? "gray"}
            title="Review status"
          >
            {node.status}
          </Badge>
          {node.layer && (
            <Badge size="xs" variant="light" color="gray" title="Layer declared in template.md">
              {node.layer}
            </Badge>
          )}
          {node.boundary && (
            <Badge
              size="xs"
              variant="light"
              color="indigo"
              title="Boundary node for this component"
            >
              boundary
            </Badge>
          )}
          {node.source === "openspec" && (
            <Badge size="xs" variant="light" color="gray" title="Imported read-only from openspec/">
              openspec
            </Badge>
          )}
          {node.component && node.component !== node.layer && (
            <Badge size="xs" variant="light" color="gray" title="Folder that groups this node">
              {node.component}
            </Badge>
          )}
          <Badge size="xs" variant="light" color="gray" title="Last update date">
            {node.updated}
          </Badge>
          <Badge size="xs" variant="light" color="gray" title="Nodes linking to this one">
            {node.backlinkCount} backlinks
          </Badge>
        </Group>

        <Text size="xs" c="dimmed" mt={6}>
          <Code>{node.address}</Code> · <Code>{node.path}</Code>
        </Text>
      </div>

      {mode === "edit" ? (
        <Stack gap="sm">
          <TextInput
            label="Title"
            value={title}
            onChange={(event) => setTitle(event.currentTarget.value)}
          />
          <Select
            label="Type"
            data={nodeTypes}
            value={type}
            onChange={(value) => value && setType(value as NodeType)}
            allowDeselect={false}
          />
          <Textarea
            label="Markdown"
            value={body}
            onChange={(event) => setBody(event.currentTarget.value)}
            autosize
            minRows={14}
            maxRows={40}
            ff="monospace"
          />
          {error && (
            <Alert color="red" variant="light">
              {error}
            </Alert>
          )}
          <Group justify="flex-end">
            <Button
              size="compact-sm"
              variant="default"
              title="Discard changes"
              onClick={() => {
                setTitle(node.title);
                setType(node.type);
                setBody(node.body);
                setMode("view");
              }}
            >
              Cancel
            </Button>
            <Button
              size="compact-sm"
              loading={saving}
              disabled={!title.trim() || !body.trim() || !onSave}
              title="Write the markdown file"
              onClick={() => void save()}
            >
              Save
            </Button>
          </Group>
        </Stack>
      ) : (
        <div className="reins-markdown">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              pre: ({ children }) => <CodeFrame>{children}</CodeFrame>,
              code: ({ className, children }) => {
                const block = Boolean(className?.startsWith("language-"));
                return block ? (
                  <code className={className}>{children}</code>
                ) : (
                  <code className="reins-md-inline">{children}</code>
                );
              },
              table: ({ children }) => (
                <div className="reins-md-table">
                  <table>{children}</table>
                </div>
              ),
              a: ({ href, children }) => (
                <a href={href} target="_blank" rel="noreferrer">
                  {children}
                </a>
              ),
              img: ({ src, alt }) => (
                <img src={src} alt={alt ?? ""} loading="lazy" className="reins-md-image" />
              ),
            }}
          >
            {stripDuplicateHeading(node.body, node.title)}
          </ReactMarkdown>
        </div>
      )}
    </Stack>
  );
}
