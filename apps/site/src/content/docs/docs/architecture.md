---
title: Architecture
description: The packages, the boundaries, and the one source of truth for each job.
---

Reins keeps one owner per job. Breaking an invariant is a defect, not a style choice.

## Packages

| Package | Owns |
| --- | --- |
| `@reinss/core` | Pure types, schemas, graph normalization, diff types, knowledge rules. No Node, no React, no filesystem. |
| `@reinss/node` | Trail adapter, Git, surface scanners, semantic diff, knowledge loader, session. |
| `@reinss/ui` | React components and styles. No Node, no Tauri. |
| `@reinss/cli` | `reinss` commands and the MCP stdio server. Thin adapter. |
| `@reinss/desktop` | Tauri shell and the browser renderer. Thin adapter. |

## One source per fact

| Fact | Source |
| --- | --- |
| Code structure | Trail's `graft/` graph. Never copied into a database or JSON store. |
| Operations | `ReinsApi` in `@reinss/core`. CLI, desktop, MCP, and UI call the same methods. |
| Intent | Markdown nodes in `.reins/knowledge/`. OpenSpec is imported read-only. |
| History | Git, read through the Git adapter. |
| Caches | Disposable. Deleting `.reins/.cache/` costs speed, never data. |

## Process model

```text
Desktop (Tauri)
  └─ Node sidecar: apps/cli/dist/serve.js
       └─ @reinss/node ─ Trail (child process) ─ Git (child process)

CLI ── @reinss/node ── Trail / Git
MCP ── @reinss/node ── Trail / Git
Browser / host app ── ReinsClient ── your transport ── @reinss/node
```

Trail and Git are the only child processes. Reins parses and reads; it never executes repository code.

## Boundaries

- `@reinss/core` imports no `node:*`, Tauri, React, or filesystem module.
- `@reinss/ui` imports no `@reinss/node`, no Tauri, no `node:*`.
- The UI talks to the engine only through `ReinsClient`.
- No local HTTP server in the product, no second graph database, no state library.

## Offline by default

Indexing, graph, diff, knowledge, and check work with no network. LLM features are opt-in and never a silent dependency.

## Deep dive

The full specification lives in the repository:

- [Product spec](https://github.com/v7er/reinss/blob/main/docs/01-product-spec.md)
- [Architecture](https://github.com/v7er/reinss/blob/main/docs/02-architecture.md)
- [Data contracts](https://github.com/v7er/reinss/blob/main/docs/03-data-contracts.md)
- [Decisions and risks](https://github.com/v7er/reinss/blob/main/docs/07-decisions-and-risks.md)
