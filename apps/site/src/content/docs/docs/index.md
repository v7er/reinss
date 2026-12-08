---
title: What is Reins
description: A local-first code intelligence app for people and agents.
---

Reins is a local-first desktop app and CLI for three jobs:

1. **Read structure.** Symbols, callers, callees, imports, blast radius, and the entry points users actually reach.
2. **Keep intent next to the code.** Specs, decisions, constraints, and how-tos as markdown nodes, linked to real symbols and diff ranges.
3. **Review change by meaning.** Moved, renamed, extracted, reformatted, and truly edited code, with a machine-readable form for agents.

It runs on your machine. Indexing, search, graph, diff, and knowledge checks work offline.

## How it fits together

```text
Git history ─┐
             ├─ Trail (the only code graph)
Your code ───┘
                  │
                  ▼
             Reins core  ── one API ──┬── CLI
                  │                   ├── Desktop (Tauri)
                  │                   ├── MCP server
                  │                   └── React components
                  ▼
        Surfaces · Semantic diff · Knowledge
```

Reins does not fork or reimplement Trail's parser or storage. It wraps Trail behind one adapter and adds surfaces, semantic diff, knowledge, and review on top.

## What ships today

| Piece | Status |
| --- | --- |
| CLI (`@reinss/cli`) | npm, v0.1.0 |
| MCP server | `reinss mcp` |
| Desktop app (Tauri) | macOS builds |
| React components (`@reinss/ui`) | Embeddable, in the repository |
| OpenSpec import | Read-only, automatic |

## Principles

- **Local and deterministic by default.** No network call is needed to index, search, graph, diff, or check knowledge.
- **One API, three transports.** CLI, desktop, and MCP share the same operations.
- **Embed-first UI.** Every major view is a React component with an injectable client.
- **Small code wins ties.** Fewer packages, dependencies, and states.

## Next

- [Install Reins](/docs/install)
- [Run the quickstart](/docs/quickstart)
- [Embed the React components](/docs/embed)
