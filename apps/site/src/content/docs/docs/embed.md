---
title: Embed React components
description: Mount the Reins views in any React host with an injectable client.
---

Every major Reins view is a React component. The components know nothing about Node, Tauri, or the filesystem: they call a small client interface and render what it returns. That is what makes them embeddable.

## What you get

| Component | Renders |
| --- | --- |
| `KnowledgeGraph` | The knowledge tree as a navigable canvas. |
| `KnowledgeTreeView` | The same tree as a sorted list. |
| `MarkdownNodeView` | One node, read or edit, with save. |
| `GraphView` | Symbols and callers for a root symbol. |
| `DiffViewer` | Semantic operations for a Git range. |
| `SurfaceExplorer` | Entry points by component, kind, and framework. |
| `ReviewWorkspace` | Diff, graph, and knowledge in one layout. |
| `RepoStatus` | Repository, graph, and Git state. |
| `CodeViewer` | A file with a highlighted line range. |
| `KnowledgeStudio` | The full knowledge workspace. |

## Install

`@reinss/ui` ships in the Reins workspace today. Inside the monorepo:

```json
{
  "dependencies": {
    "@reinss/core": "workspace:*",
    "@reinss/ui": "workspace:*"
  }
}
```

A standalone npm package is not published yet. The API below is the contract it will ship with.

## Provide a client

The provider takes anything that implements `ReinsClient`:

```ts
import type { ReinsClient } from "@reinss/core";

export const client: ReinsClient = {
  kind: "http",
  async call(method, params) {
    const response = await fetch(`/api/reins/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(params ?? {}),
    });
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  },
  subscribe(callback) {
    const source = new EventSource("/api/reins/events");
    source.onmessage = () => callback({ type: "graph-changed" });
    return () => source.close();
  },
};
```

`call` is typed against `ReinsApi`, the single operation surface shared by the CLI, desktop, and MCP server.

## Mount the provider

```tsx
import "@mantine/core/styles.css";
import "@reinss/ui/styles.css";
import { ReinsProvider, RepoStatus, KnowledgeGraph } from "@reinss/ui";

export function App() {
  return (
    <ReinsProvider client={client} theme="system" onNavigate={(target) => console.log(target)}>
      <RepoStatus />
      <KnowledgeGraph
        tree={tree}
        selected={selected}
        onSelect={setSelected}
        height={480}
      />
    </ReinsProvider>
  );
}
```

Components that take data props (`KnowledgeGraph`, `KnowledgeTreeView`, `MarkdownNodeView`, `GraphView` with `data`) need no provider. Use the provider when a component fetches through the client, and for theme, events, and navigation.

## Mount one view

The smallest embed is a node reader. It needs one node as plain JSON:

```tsx
import { MarkdownNodeView } from "@reinss/ui";

<MarkdownNodeView node={node} onSave={async (input) => api.save(node.address, input)} />
```

`node` is the `KnowledgeNode` shape from `@reinss/core`: frontmatter fields plus `body`, `links`, and `commits`. No client required.

## Rules the components keep

- No `node:*`, Tauri, or filesystem imports in `@reinss/ui`.
- No local server of their own. They call your `ReinsClient`.
- No second API. One method name means the same thing in the CLI, desktop, and browser.
- Mantine theme tokens, so light and dark follow the host.

## Live demo

The [home page](/) mounts a real `KnowledgeGraph` and `MarkdownNodeView` over mocked data. That is the same code path a host app uses.
