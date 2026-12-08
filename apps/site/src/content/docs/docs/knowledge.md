---
title: Knowledge
description: Specs, decisions, constraints, and how-tos as markdown next to the code.
---

Knowledge is the second source of truth. The graph answers "what calls this"; the knowledge tree answers "why is it like this, and what must not break".

## Where it lives

```text
.reins/knowledge/
├── template.md              # guidance, never a node
├── product/
│   └── refunds.md
├── components/
│   └── billing/
│       ├── _rules.md        # guidance for this component
│       └── billing.md
├── decisions/
│   └── ledger-first.md
├── constraints/
│   └── no-direct-payouts.md
└── inbox/
    └── proposed-node.md
```

Every `.md` file is a node except files whose stem starts with `_` and `template.md`.

## Node format

```markdown
---
title: Ledger first
type: decision
status: accepted
created: 2026-12-08
updated: 2026-12-08
tags: [billing, money]
links:
  - rel: explains
    node: product/refunds
---

## Decision

Write the ledger entry before calling the payment provider.

## Why

A captured charge with no ledger entry is money the business cannot explain.
```

| Field | Required | Values |
| --- | --- | --- |
| `title` | yes | Short, human, unique enough to search |
| `type` | yes | `spec`, `decision`, `constraint`, `howto`, `question` |
| `status` | yes | `proposed`, `accepted`, `superseded`, `deprecated`, `rejected` |
| `created`, `updated` | yes | `YYYY-MM-DD` |
| `tags` | no | Lowercase words |
| `links` | no | `rel` plus `node`, `symbol`, `surface`, `commit`, or `file` |

Relations: `implements`, `supersedes`, `constrains`, `explains`, `depends_on`, `exposes`, `affects`, `relates_to`.

## Propose, then accept

Agents write to `inbox/`. Humans accept.

```bash
reinss propose "Refund reasons" --type constraint --body "Every refund has a reason the customer can read."
reinss knowledge search "refund"
reinss knowledge accept constraints/refund-reasons
```

The desktop Knowledge studio shows the tree, coverage, and review status. A proposed node is visible but does not count as accepted truth.

## Check

```bash
reinss check
reinss check --scope knowledge+code --strict
```

`check` validates frontmatter, duplicate IDs, broken links, unknown symbols, surfaces, and stale symbol spans. It exits non-zero on errors.

## OpenSpec

Reins imports `openspec/` read-only as accepted nodes:

| Path | Type |
| --- | --- |
| `openspec/config.yaml` | `constraint` |
| `openspec/project.md` | `spec` |
| `openspec/specs/**/spec.md` | `spec` |
| `openspec/changes/**/proposal.md` | `spec` |
| `openspec/changes/**/design.md` | `decision` |
| `openspec/changes/**/tasks.md` | `howto` |

`reinss spec` lists what it sees. `reinss ask` searches it. Reins never writes to `openspec/`.

## Ask before reading code

```bash
reinss ask "who owns refunds"
reinss pack "add a refund reason" --max-tokens 2000
reinss knowledge context src/billing/refunds.ts
```

The pack is deterministic and token-bounded: matching nodes, guidance files, and linked symbols.
