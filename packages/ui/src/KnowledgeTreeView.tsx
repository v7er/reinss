import { ActionIcon, Badge, Text, UnstyledButton } from "@mantine/core";
import type { KnowledgeComponent, KnowledgeTreeNode, NodeType } from "@reinss/core";
import {
  IconChevronRight,
  IconFileText,
  IconFolder,
  IconFolderOpen,
  IconPlus,
} from "@tabler/icons-react";
import { useMemo, useState } from "react";

const typeColor: Record<NodeType, string> = {
  spec: "blue",
  decision: "grape",
  constraint: "orange",
  howto: "teal",
  question: "yellow",
};

interface Folder {
  name: string;
  path: string;
  folders: Map<string, Folder>;
  nodes: KnowledgeTreeNode[];
}

function buildTree(nodes: KnowledgeTreeNode[]): Folder {
  const root: Folder = { name: "", path: "", folders: new Map(), nodes: [] };
  for (const node of nodes) {
    const parts = node.address.split("/");
    const fileName = parts.pop() ?? node.address;
    let current = root;
    for (const part of parts) {
      const path = current.path ? `${current.path}/${part}` : part;
      let folder = current.folders.get(part);
      if (!folder) {
        folder = { name: part, path, folders: new Map(), nodes: [] };
        current.folders.set(part, folder);
      }
      current = folder;
    }
    current.nodes.push({ ...node, title: node.title || fileName });
  }
  return root;
}

function folderPaths(folder: Folder, depth = 0, out: string[] = []): string[] {
  for (const child of folder.folders.values()) {
    if (depth <= 1) out.push(child.path);
    folderPaths(child, depth + 1, out);
  }
  return out;
}

function countNodes(folder: Folder): number {
  let count = folder.nodes.length;
  for (const child of folder.folders.values()) count += countNodes(child);
  return count;
}

export interface KnowledgeTreeViewProps {
  nodes: KnowledgeTreeNode[];
  components: KnowledgeComponent[];
  selected: string | null;
  selectedFolder?: string;
  onSelect: (address: string) => void;
  onSelectFolder?: (path: string) => void;
  onCreate?: (folder: string) => void;
}

export function KnowledgeTreeView({
  nodes,
  components,
  selected,
  selectedFolder = "",
  onSelect,
  onSelectFolder,
  onCreate,
}: KnowledgeTreeViewProps) {
  const tree = useMemo(() => buildTree(nodes), [nodes]);
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(folderPaths(buildTree(nodes))),
  );
  const coverage = useMemo(
    () => new Map(components.map((component) => [component.path, component.coverage])),
    [components],
  );

  const toggle = (path: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const renderFolder = (folder: Folder, depth: number): React.ReactNode => {
    const children = [...folder.folders.values()].sort((left, right) =>
      left.name.localeCompare(right.name),
    );
    const folderNodes = [...folder.nodes].sort((left, right) =>
      left.title.localeCompare(right.title),
    );
    const isOpen = expanded.has(folder.path);

    return (
      <div key={folder.path || "root"}>
        {folder.path !== "" && (
          <div
            className="reins-tree-row"
            style={{ paddingLeft: 4 + depth * 16, cursor: "pointer" }}
            title={`${folder.path}: ${countNodes(folder)} node${countNodes(folder) === 1 ? "" : "s"}`}
            role="treeitem"
            tabIndex={0}
            data-active={selectedFolder === folder.path}
            aria-expanded={isOpen}
            onClick={() => {
              toggle(folder.path);
              onSelectFolder?.(folder.path);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              toggle(folder.path);
              onSelectFolder?.(folder.path);
            }}
          >
            <span className="reins-row-main" style={{ gap: 5 }}>
              <IconChevronRight
                size={13}
                style={{
                  transition: "transform 120ms ease",
                  transform: isOpen ? "rotate(90deg)" : "none",
                  flexShrink: 0,
                }}
              />
              {isOpen ? (
                <IconFolderOpen size={15} style={{ flexShrink: 0 }} />
              ) : (
                <IconFolder size={15} style={{ flexShrink: 0 }} />
              )}
              <Text span size="sm" fw={isOpen ? 550 : 450} truncate>
                {folder.name}
              </Text>
              <Text
                span
                size="xs"
                c="dimmed"
                title={`${countNodes(folder)} node${countNodes(folder) === 1 ? "" : "s"} inside`}
              >
                {countNodes(folder)}
              </Text>
            </span>
            <span
              className="reins-row-meta"
              style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
            >
              {coverage.has(folder.path) && (
                <span
                  role="img"
                  title={`Coverage: ${coverage.get(folder.path)}`}
                  aria-label={`Coverage: ${coverage.get(folder.path)}`}
                >
                  <span
                    style={{
                      display: "inline-block",
                      width: 6,
                      height: 6,
                      borderRadius: 6,
                      background:
                        coverage.get(folder.path) === "covered"
                          ? "var(--mantine-color-green-6)"
                          : coverage.get(folder.path) === "invalid"
                            ? "var(--mantine-color-red-6)"
                            : "var(--mantine-color-orange-6)",
                    }}
                  />
                </span>
              )}
              {onCreate && !folder.path.startsWith("openspec") && (
                <ActionIcon
                  size={18}
                  radius="sm"
                  variant="subtle"
                  aria-label={`New file in ${folder.path}`}
                  title={`New file in ${folder.path}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    onCreate(folder.path);
                  }}
                >
                  <IconPlus size={13} />
                </ActionIcon>
              )}
            </span>
          </div>
        )}
        {folder.path === "" || isOpen ? (
          <div>
            {children.map((child) => renderFolder(child, depth + 1))}
            {folderNodes.map((node) => (
              <UnstyledButton
                key={node.address}
                className="reins-tree-row"
                style={{ paddingLeft: 4 + depth * 16 + 22 }}
                aria-current={selected === node.address ? "true" : undefined}
                onClick={() => {
                  onSelect(node.address);
                  const folderPath = node.address.includes("/")
                    ? node.address.slice(0, node.address.lastIndexOf("/"))
                    : "";
                  onSelectFolder?.(folderPath);
                }}
                title={`${node.title} — ${node.type}${node.status === "proposed" ? " (proposed)" : ""}\n${node.address}`}
              >
                <span className="reins-row-main" style={{ gap: 6 }}>
                  <IconFileText size={14} style={{ flexShrink: 0, opacity: 0.7 }} />
                  <Text span size="sm" truncate>
                    {node.title}
                  </Text>
                  <Badge
                    size="xs"
                    variant="light"
                    color={typeColor[node.type]}
                    radius="sm"
                    title={`Node type: ${node.type}`}
                  >
                    {node.type}
                  </Badge>
                  {node.status === "proposed" && (
                    <Badge
                      size="xs"
                      variant="light"
                      color="gray"
                      radius="sm"
                      title="Proposed node: a human must accept it before it counts as knowledge."
                    >
                      proposed
                    </Badge>
                  )}
                </span>
                {node.source === "openspec" && (
                  <span
                    className="reins-row-meta"
                    title="Imported read-only from the openspec/ folder."
                  >
                    openspec
                  </span>
                )}
              </UnstyledButton>
            ))}
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <div role="tree" aria-label="Knowledge folders">
      {renderFolder(tree, 0)}
    </div>
  );
}
