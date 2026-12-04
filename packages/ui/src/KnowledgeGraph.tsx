import {
  Background,
  Controls,
  type Edge,
  Handle,
  type Node,
  type NodeProps,
  Position,
  ReactFlow,
} from "@xyflow/react";
import { useEffect, useMemo, useState } from "react";
import "@xyflow/react/dist/style.css";
import { ActionIcon, Group, Stack, Text, UnstyledButton } from "@mantine/core";
import type { KnowledgeTree, KnowledgeTreeNode, NodeType } from "@reinss/core";
import { IconCheck, IconEye, IconEyeOff, IconPencil, IconPlus } from "@tabler/icons-react";

const NODE_WIDTH = 220;
const NODE_HEIGHT = 74;
const DIR_PAD = 16;
const DIR_HEADER = 34;
const GAP = 16;
const MAX_COLUMNS = 3;

const typeColor: Record<NodeType, string> = {
  spec: "blue",
  decision: "grape",
  constraint: "orange",
  howto: "teal",
  question: "yellow",
};

type Side = "top" | "right" | "bottom" | "left";

type KnowledgeNodeData = {
  node: KnowledgeTreeNode;
  selected: boolean;
  sourceSides: Side[];
  targetSides: Side[];
  core: boolean;
  mergedTarget: boolean;
  onCreate?: (address: string) => void;
};

function sidePosition(side: Side): Position {
  if (side === "top") return Position.Top;
  if (side === "right") return Position.Right;
  if (side === "bottom") return Position.Bottom;
  return Position.Left;
}

function handleStyle(merged = false): React.CSSProperties {
  return {
    opacity: 1,
    width: merged ? 11 : 7,
    height: merged ? 11 : 7,
    background: "var(--mantine-color-white)",
    border: merged
      ? "2px solid var(--mantine-color-gray-6)"
      : "1px solid var(--reins-hairline-strong)",
  };
}

type DirectoryData = {
  name: string;
  path: string;
  nodes: number;
  directories: number;
  selected: boolean;
  collapsed: boolean;
  onFocus?: (path: string) => void;
  onToggle?: (path: string) => void;
};

type GraphData = KnowledgeNodeData | DirectoryData;

type StepEdgeType = Edge & {
  type: "step";
  pathOptions?: { borderRadius?: number; offset?: number };
};

function KnowledgeNodeCard({ data }: NodeProps<Node<KnowledgeNodeData>>) {
  const { node, selected, onCreate } = data;
  const fill = data.core ? "teal" : typeColor[node.type];
  const textColor = "var(--mantine-color-black)";
  const metaColor = "var(--mantine-color-gray-9)";
  const background = `var(--mantine-color-${fill}-2)`;
  return (
    <div
      style={{
        color: textColor,
        width: NODE_WIDTH,
        minHeight: NODE_HEIGHT,
        padding: "8px 10px",
        borderRadius: 12,
        background,
        border: `${data.core ? 2 : 1}px solid var(--mantine-color-${fill}-2)`,
        boxShadow: selected
          ? "0 0 0 2px var(--mantine-color-blue-5)"
          : data.core
            ? "0 0 0 3px color-mix(in srgb, var(--mantine-color-teal-4) 18%, transparent)"
            : "none",
        opacity: node.status === "proposed" ? 0.85 : 1,
      }}
      title={`${node.title} — ${node.type}${node.status === "proposed" ? " (proposed)" : ""}\n${node.address}`}
    >
      {data.targetSides.map((side) => (
        <Handle
          key={`target-${side}`}
          id={`target-${side}`}
          type="target"
          position={sidePosition(side)}
          className={data.mergedTarget ? "reins-merge-handle" : undefined}
          style={handleStyle(data.mergedTarget)}
        />
      ))}
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <div
          style={{
            fontSize: 13,
            fontWeight: 650,
            lineHeight: 1.25,
            minWidth: 0,
            overflow: "hidden",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
          }}
        >
          {node.title}
        </div>
        {node.status === "proposed" ? (
          <span title="Draft" style={{ marginLeft: "auto", flexShrink: 0, display: "flex" }}>
            <IconPencil size={13} aria-label="Draft" />
          </span>
        ) : node.status === "accepted" ? (
          <span title="Approved" style={{ marginLeft: "auto", flexShrink: 0, display: "flex" }}>
            <IconCheck size={13} aria-label="Approved" />
          </span>
        ) : null}
        {onCreate && node.source === "reins" && (
          <ActionIcon
            size={18}
            radius="sm"
            variant="subtle"
            aria-label={`New file linked to ${node.title}`}
            title={`New file linked to ${node.title}`}
            style={{
              marginLeft: node.status === "proposed" || node.status === "accepted" ? 2 : "auto",
              color: metaColor,
            }}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onCreate(node.address);
            }}
          >
            <IconPlus size={13} />
          </ActionIcon>
        )}
      </div>
      {node.excerpt ? (
        <div
          style={{
            fontSize: 11,
            lineHeight: 1.3,
            marginTop: 3,
            color: metaColor,
            overflow: "hidden",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
          }}
        >
          {node.excerpt}
        </div>
      ) : null}
      {data.sourceSides.map((side) => (
        <Handle
          key={`source-${side}`}
          id={`source-${side}`}
          type="source"
          position={sidePosition(side)}
          style={handleStyle()}
        />
      ))}
    </div>
  );
}

function DirectoryGroup({ data }: NodeProps<Node<DirectoryData>>) {
  return (
    <>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: React Flow draws each folder as a canvas group. */}
      <div
        onDoubleClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          data.onFocus?.(data.path);
        }}
        style={{
          width: "100%",
          height: "100%",
          borderRadius: 16,
          border: data.selected
            ? "1.5px solid var(--mantine-color-blue-5)"
            : "1px dashed var(--reins-hairline-strong)",
          background: data.selected
            ? "color-mix(in srgb, var(--mantine-color-blue-1) 45%, transparent)"
            : "color-mix(in srgb, var(--reins-paper-2) 12%, transparent)",
          padding: DIR_PAD,
          cursor: "pointer",
        }}
        title="Double-click to make this folder the graph root"
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 650 }}>{data.name}</span>
          <ActionIcon
            size={18}
            radius="sm"
            variant="subtle"
            aria-label={
              data.collapsed
                ? `Show ${data.path || "knowledge"}`
                : `Hide ${data.path || "knowledge"}`
            }
            title={data.collapsed ? "Show contents" : "Hide contents"}
            onPointerDown={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              data.onToggle?.(data.path);
            }}
          >
            {data.collapsed ? <IconEyeOff size={13} /> : <IconEye size={13} />}
          </ActionIcon>
          <span style={{ marginLeft: "auto", fontSize: 10, color: "var(--mantine-color-dimmed)" }}>
            {data.collapsed
              ? `${data.nodes} nodes hidden`
              : `${data.nodes} nodes · ${data.directories} folders`}
          </span>
        </div>
      </div>
    </>
  );
}

const nodeTypes = { knowledge: KnowledgeNodeCard, directory: DirectoryGroup };

interface Directory {
  name: string;
  path: string;
  nodes: KnowledgeTreeNode[];
  children: Map<string, Directory>;
}

function buildDirectories(nodes: KnowledgeTreeNode[]): Directory {
  const root: Directory = { name: "root", path: "", nodes: [], children: new Map() };
  for (const node of nodes) {
    const parts = node.address.split("/");
    parts.pop();
    let current = root;
    for (const part of parts) {
      const path = current.path ? `${current.path}/${part}` : part;
      let child = current.children.get(part);
      if (!child) {
        child = { name: part, path, nodes: [], children: new Map() };
        current.children.set(part, child);
      }
      current = child;
    }
    current.nodes.push(node);
  }
  return root;
}

function findDirectory(root: Directory, path: string): Directory | null {
  if (!path) return root;
  let current = root;
  for (const segment of path.split("/")) {
    const next = current.children.get(segment);
    if (!next) return null;
    current = next;
  }
  return current;
}

interface Packed {
  width: number;
  height: number;
  positions: Array<{ x: number; y: number }>;
}

interface Measured {
  width: number;
  height: number;
  nodes: KnowledgeTreeNode[];
  children: Array<{ directory: Directory; box: Measured }>;
  ownHeight: number;
  pack: Packed | null;
  maxDegree: number;
}

function packChildren(children: Array<{ box: Measured }>, hubDegree: number): Packed | null {
  if (children.length === 0) return null;
  const totalArea = children.reduce((sum, child) => sum + child.box.width * child.box.height, 0);
  const target = Math.max(...children.map((child) => child.box.width), Math.sqrt(totalArea * 6));
  const positions: Array<{ x: number; y: number }> = [];
  const hubIndexes: number[] = [];
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  let width = 0;
  children.forEach((child, childIndex) => {
    const isHub = hubDegree >= 3 && child.box.maxDegree >= hubDegree;
    if (isHub && x > 0) {
      y += rowHeight + GAP;
      x = 0;
      rowHeight = 0;
    }
    if (x > 0 && x + child.box.width > target) {
      y += rowHeight + GAP;
      x = 0;
      rowHeight = 0;
    }
    positions.push({ x, y });
    if (isHub) hubIndexes.push(childIndex);
    x += child.box.width + GAP;
    rowHeight = Math.max(rowHeight, child.box.height);
    width = Math.max(width, x - GAP);
    if (isHub) {
      y += rowHeight + GAP;
      x = 0;
      rowHeight = 0;
    }
  });
  for (const index of hubIndexes) {
    const position = positions[index];
    const child = children[index];
    if (position && child) position.x = (width - child.box.width) / 2;
  }
  return { width, height: y + rowHeight, positions };
}

type Degrees = Map<string, number>;

function rankDirectory(directory: Directory, degrees: Degrees): number {
  let score = directory.nodes.reduce(
    (best, node) => Math.max(best, degrees.get(node.address) ?? 0),
    0,
  );
  for (const child of directory.children.values()) {
    score = Math.max(score, rankDirectory(child, degrees));
  }
  return score;
}

function measure(
  directory: Directory,
  degrees: Degrees,
  hubDegree: number,
  collapsed: Set<string>,
): Measured {
  if (collapsed.has(directory.path)) {
    return {
      width: 250,
      height: DIR_HEADER + DIR_PAD * 2,
      nodes: [],
      children: [],
      ownHeight: 0,
      pack: null,
      maxDegree: 0,
    };
  }
  const nodes = [...directory.nodes].sort(
    (left, right) =>
      (degrees.get(left.address) ?? 0) - (degrees.get(right.address) ?? 0) ||
      left.title.localeCompare(right.title),
  );
  const columns = Math.max(1, Math.min(MAX_COLUMNS, Math.ceil(Math.sqrt(nodes.length || 1))));
  const rows = Math.ceil(nodes.length / columns);
  const gridWidth = nodes.length ? columns * NODE_WIDTH + (columns - 1) * GAP : 0;
  const ownHeight = nodes.length ? rows * NODE_HEIGHT + (rows - 1) * GAP : 0;
  const children = [...directory.children.values()]
    .sort(
      (left, right) =>
        rankDirectory(right, degrees) - rankDirectory(left, degrees) ||
        left.name.localeCompare(right.name),
    )
    .map((child) => ({ directory: child, box: measure(child, degrees, hubDegree, collapsed) }));
  const pack = packChildren(children, hubDegree);
  const contentWidth = Math.max(gridWidth, pack?.width ?? 0);
  const contentHeight = ownHeight + (pack ? GAP + pack.height : 0);
  return {
    width: DIR_PAD * 2 + contentWidth,
    height: DIR_HEADER + contentHeight + DIR_PAD * 2,
    nodes,
    children,
    ownHeight,
    pack,
    maxDegree: Math.max(
      degrees.get(directory.path || "") ?? 0,
      ...nodes.map((node) => degrees.get(node.address) ?? 0),
      ...children.map((child) => child.box.maxDegree),
    ),
  };
}

function layout(
  tree: KnowledgeTree,
  focus: string,
  collapsed: Set<string>,
): { nodes: Node<GraphData>[]; edges: StepEdgeType[]; valid: boolean } {
  const root = buildDirectories(tree.nodes);
  const target = findDirectory(root, focus);
  if (!target) return { nodes: [], edges: [], valid: false };
  const nodes: Node<GraphData>[] = [];
  const edges: StepEdgeType[] = [];
  const degrees: Degrees = new Map();
  for (const edge of tree.edges ?? []) {
    if (!tree.nodes.some((node) => node.address === edge.source)) continue;
    if (!tree.nodes.some((node) => node.address === edge.target)) continue;
    degrees.set(edge.source, (degrees.get(edge.source) ?? 0) + 1);
    degrees.set(edge.target, (degrees.get(edge.target) ?? 0) + 1);
  }
  const hubDegree = Math.max(0, ...degrees.values());
  const box = measure(target, degrees, hubDegree, collapsed);

  const place = (
    directory: Directory,
    measured: Measured,
    parentId: string | null,
    origin: { x: number; y: number },
  ): void => {
    const id = directory.path ? `dir:${directory.path}` : "dir:root";
    nodes.push({
      id,
      type: "directory",
      position: { x: origin.x, y: origin.y },
      ...(parentId ? { parentId, extent: "parent" as const } : {}),
      style: { width: measured.width, height: measured.height },
      // Declared up front so fitView has real bounds before the DOM is measured.
      measured: { width: measured.width, height: measured.height },
      data: {
        name: directory.path ? directory.name : "knowledge",
        path: directory.path,
        nodes: directory.nodes.length,
        directories: directory.children.size,
        selected: false,
        collapsed: collapsed.has(directory.path),
        onFocus: undefined,
        onToggle: undefined,
      },
      selectable: true,
      draggable: false,
      connectable: false,
    });

    if (collapsed.has(directory.path)) return;

    const columns = Math.max(
      1,
      Math.min(MAX_COLUMNS, Math.ceil(Math.sqrt(measured.nodes.length || 1))),
    );
    const gridWidth = columns * NODE_WIDTH + Math.max(columns - 1, 0) * GAP;
    const x = Math.max(DIR_PAD, (measured.width - gridWidth) / 2);
    const y = DIR_PAD + DIR_HEADER;
    measured.nodes.forEach((node, index) => {
      nodes.push({
        id: node.address,
        type: "knowledge",
        parentId: id,
        extent: "parent",
        position: {
          x: x + (index % columns) * (NODE_WIDTH + GAP),
          y: y + Math.floor(index / columns) * (NODE_HEIGHT + GAP),
        },
        measured: { width: NODE_WIDTH, height: NODE_HEIGHT },
        data: {
          node,
          selected: false,
          sourceSides: ["bottom"],
          targetSides: ["top"],
          core: false,
          mergedTarget: false,
        },
      });
    });

    const pack = measured.pack;
    if (pack) {
      const startY = y + measured.ownHeight + GAP;
      measured.children.forEach((child, index) => {
        const spot = pack.positions[index];
        if (!spot) return;
        place(child.directory, child.box, id, {
          x: DIR_PAD + spot.x,
          y: startY + spot.y,
        });
      });
    }
  };

  if (target.path === "") {
    // At the knowledge root, skip the synthetic root box and show its contents directly.
    const columns = Math.max(
      1,
      Math.min(MAX_COLUMNS, Math.ceil(Math.sqrt(target.nodes.length || 1))),
    );
    target.nodes.forEach((node, index) => {
      nodes.push({
        id: node.address,
        type: "knowledge",
        position: {
          x: (index % columns) * (NODE_WIDTH + GAP),
          y: Math.floor(index / columns) * (NODE_HEIGHT + GAP),
        },
        measured: { width: NODE_WIDTH, height: NODE_HEIGHT },
        data: {
          node,
          selected: false,
          sourceSides: ["bottom"],
          targetSides: ["top"],
          core: false,
          mergedTarget: false,
        },
      });
    });
    const baseY = target.nodes.length ? box.ownHeight + GAP : 0;
    const pack = box.pack;
    box.children.forEach((child, index) => {
      const spot = pack?.positions[index] ?? { x: 0, y: 0 };
      place(child.directory, child.box, null, { x: spot.x, y: baseY + spot.y });
    });
  } else {
    place(target, box, null, { x: 0, y: 0 });
  }

  const nodeSet = new Set(nodes.map((node) => node.id));
  const incomingIndex = new Map<string, number>();
  const incomingCount = new Map<string, number>();
  const outgoingIndex = new Map<string, number>();
  for (const edge of tree.edges ?? []) {
    if (!nodeSet.has(edge.source) || !nodeSet.has(edge.target)) continue;
    incomingCount.set(edge.target, (incomingCount.get(edge.target) ?? 0) + 1);
  }
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const absoluteCache = new Map<string, { x: number; y: number }>();
  const absolute = (id: string): { x: number; y: number } => {
    const cached = absoluteCache.get(id);
    if (cached) return cached;
    const node = byId.get(id);
    if (!node) return { x: 0, y: 0 };
    const parent = node.parentId ? absolute(node.parentId) : { x: 0, y: 0 };
    const point = { x: parent.x + node.position.x, y: parent.y + node.position.y };
    absoluteCache.set(id, point);
    return point;
  };
  const sideFromTo = (from: string, to: string): Side => {
    const source = absolute(from);
    const target = absolute(to);
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    if (Math.abs(dx) > Math.abs(dy) * 1.2) return dx > 0 ? "right" : "left";
    return dy > 0 ? "bottom" : "top";
  };
  const opposite = (side: Side): Side =>
    side === "top" ? "bottom" : side === "bottom" ? "top" : side === "left" ? "right" : "left";
  const sourceSides = new Map<string, Set<Side>>();
  const targetSides = new Map<string, Set<Side>>();
  for (const edge of tree.edges ?? []) {
    if (!nodeSet.has(edge.source) || !nodeSet.has(edge.target)) continue;
    const sourceSide = sideFromTo(edge.source, edge.target);
    const targetSide = opposite(sourceSide);
    if (!sourceSides.has(edge.source)) sourceSides.set(edge.source, new Set());
    if (!targetSides.has(edge.target)) targetSides.set(edge.target, new Set());
    sourceSides.get(edge.source)?.add(sourceSide);
    targetSides.get(edge.target)?.add(targetSide);
  }

  for (const edge of tree.edges ?? []) {
    if (!nodeSet.has(edge.source) || !nodeSet.has(edge.target)) continue;
    const index = incomingIndex.get(edge.target) ?? 0;
    incomingIndex.set(edge.target, index + 1);
    const outIndex = outgoingIndex.get(edge.source) ?? 0;
    outgoingIndex.set(edge.source, outIndex + 1);
    const sourceSide = sideFromTo(edge.source, edge.target);
    const merged = (incomingCount.get(edge.target) ?? 0) > 1;
    edges.push({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: `source-${sourceSide}`,
      targetHandle: `target-${opposite(sourceSide)}`,
      type: "step",
      pathOptions: {
        borderRadius: 0,
        offset: merged ? 20 : 18 + ((outIndex + index) % 8) * 12,
      },
      style: {
        stroke: "var(--reins-edge)",
        strokeWidth: merged ? 1.4 : 1,
        strokeLinecap: "round",
        strokeLinejoin: "round",
      },
      markerEnd: {
        type: "arrowclosed" as const,
        width: 10,
        height: 10,
        color: "var(--reins-edge)",
      },
    });
  }

  for (const node of nodes) {
    if (node.type !== "knowledge") continue;
    const data = node.data as KnowledgeNodeData;
    data.sourceSides = [...(sourceSides.get(node.id) ?? new Set<Side>(["bottom"]))];
    data.targetSides = [...(targetSides.get(node.id) ?? new Set<Side>(["top"]))];
    data.core = hubDegree >= 3 && (degrees.get(node.id) ?? 0) === hubDegree;
    data.mergedTarget = (incomingCount.get(node.id) ?? 0) > 1;
  }

  return { nodes, edges, valid: true };
}

export interface KnowledgeGraphProps {
  tree: KnowledgeTree;
  selected: string | null;
  onSelect: (address: string) => void;
  height?: number | string;
  onCreate?: (address: string) => void;
}

export function KnowledgeGraph({
  tree,
  selected,
  onSelect,
  onCreate,
  height = "100%",
}: KnowledgeGraphProps) {
  const [focus, setFocus] = useState("");
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const base = useMemo(() => layout(tree, focus, collapsed), [tree, focus, collapsed]);

  useEffect(() => {
    if (!base.valid) setFocus("");
  }, [base.valid]);

  const graph = useMemo(
    () => ({
      edges: base.edges,
      nodes: base.nodes.map((node) =>
        node.type === "knowledge"
          ? {
              ...node,
              data: {
                ...(node.data as KnowledgeNodeData),
                selected: selected === node.id,
                onCreate,
              },
            }
          : {
              ...node,
              data: {
                ...(node.data as DirectoryData),
                selected: highlighted === node.id,
                onFocus: (path: string) => {
                  setFocus(path);
                  setHighlighted(null);
                },
                onToggle: (path: string) => {
                  setCollapsed((current) => {
                    const next = new Set(current);
                    if (next.has(path)) next.delete(path);
                    else next.add(path);
                    return next;
                  });
                },
              },
            },
      ),
    }),
    [base, selected, onCreate, highlighted],
  );

  if (tree.nodes.length === 0) {
    return (
      <Text size="sm" c="dimmed" p="sm">
        No nodes to draw yet. Initialize knowledge or add a node.
      </Text>
    );
  }

  const segments = focus ? focus.split("/") : [];
  const visibleNodes = tree.nodes.filter(
    (node) => !focus || node.address === focus || node.address.startsWith(`${focus}/`),
  ).length;

  return (
    <Stack h={height} mih={240} gap={0} style={{ minHeight: 240 }}>
      <Group gap={2} px="sm" py={5} wrap="nowrap" style={{ flexShrink: 0 }}>
        <UnstyledButton
          onClick={() => {
            setFocus("");
            setHighlighted(null);
          }}
          title="Show the whole knowledge folder"
        >
          <Text size="xs" fw={600} c={focus ? "blue" : undefined}>
            knowledge
          </Text>
        </UnstyledButton>
        {segments.map((segment, index) => {
          const path = segments.slice(0, index + 1).join("/");
          return (
            <Group key={path} gap={2} wrap="nowrap">
              <Text size="xs" c="dimmed">
                /
              </Text>
              <UnstyledButton
                onClick={() => {
                  setFocus(path);
                  setHighlighted(null);
                }}
                title={`Focus ${path}`}
              >
                <Text size="xs" fw={index === segments.length - 1 ? 600 : 400}>
                  {segment}
                </Text>
              </UnstyledButton>
            </Group>
          );
        })}
        <Text size="xs" c="dimmed" ml="auto" mr={4}>
          {visibleNodes} nodes
        </Text>
        {focus ? (
          <UnstyledButton
            onClick={() => {
              setFocus("");
              setHighlighted(null);
            }}
            title="Back to the knowledge root"
          >
            <Text size="xs" c="blue">
              all
            </Text>
          </UnstyledButton>
        ) : null}
      </Group>
      <div style={{ flex: 1, minHeight: 0 }}>
        <ReactFlow
          key={`${focus}:${[...collapsed].sort().join("|")}`}
          nodes={graph.nodes}
          edges={graph.edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          minZoom={0.15}
          maxZoom={1.6}
          zoomOnDoubleClick={false}
          nodesConnectable={false}
          onPaneClick={() => setHighlighted(null)}
          onNodeClick={(_event, node) => {
            if (node.type === "directory") {
              setHighlighted(node.id);
            } else {
              onSelect(node.id);
            }
          }}
          onNodeDoubleClick={(_event, node) => {
            if (node.type === "directory") {
              setFocus((node.data as DirectoryData).path);
              setHighlighted(null);
            }
          }}
        >
          <Background gap={18} size={1} />
          <Controls position="bottom-right" showInteractive={false} />
        </ReactFlow>
      </div>
    </Stack>
  );
}
