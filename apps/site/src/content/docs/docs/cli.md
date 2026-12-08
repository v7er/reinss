---
title: CLI
description: Every command, its flags, and what it reads.
---

The CLI is a thin adapter over the same API the desktop and MCP server use. Add `--json` to any command for machine-readable output.

## Repository

| Command | What it does |
| --- | --- |
| `reinss init [dir]` | Create `.reins/config.json`, `.reins/.gitignore`, and the knowledge folders. Refuses to overwrite. |
| `reinss bootstrap [dir]` | Init, build the graph, and scan surfaces in one step. |
| `reinss status [dir]` | Graph freshness, Trail version, Git head, knowledge and surface counts. |
| `reinss check [dir]` | Validate knowledge, links, symbols, surfaces, and stale spans. |
| `reinss serve` | Stdio sidecar used by the desktop shell. |

## Structure

| Command | What it does |
| --- | --- |
| `reinss search <query> [dir]` | Ranked symbols by name or phrase. |
| `reinss symbols [dir]` | List graph nodes, most connected first. |
| `reinss callers <symbol> [dir]` | Who calls this symbol (`--depth`, default 1). |
| `reinss callees <symbol> [dir]` | What this symbol calls. |
| `reinss graph <symbol> [dir]` | Callers or callees as a slice (`--direction in\|out\|both`). |
| `reinss surfaces [dir]` | Entry points, filterable by `--kind`, `--framework`, `--component`, `--changed`, `--query`. |
| `reinss flow <target> [dir]` | Trace a surface or symbol from entry point down. |
| `reinss diff [dir]` | Semantic diff for the working tree, `--staged`, `--base`, `--from/--to`, or `--commit`. |

## Knowledge

| Command | What it does |
| --- | --- |
| `reinss propose <title> [dir]` | Write a proposed node to the inbox (`--type`, `--body`, `--body-file`). |
| `reinss ask <question> [dir]` | Search the knowledge tree offline (`--type`, `--component`, `--limit`). |
| `reinss pack <intent> [dir]` | Token-bounded context pack (`--max-tokens`, default 4000). |
| `reinss knowledge <command>` | `init`, `new`, `get`, `accept`, `search`, `context`, `check`, `migrate`. |
| `reinss spec [dir]` | List OpenSpec files that Reins imports. |
| `reinss studio [dir]` | Open the knowledge studio. |

## Agents and Git

| Command | What it does |
| --- | --- |
| `reinss mcp [dir]` | Start the MCP server on stdio. |
| `reinss git <command>` | Git status, staging, commits, reviews, branches, tags, worktrees, history. |

## Examples

```bash
# Machine-readable status for CI or an agent
reinss status --json

# Only the entry points touched by the working tree
reinss surfaces --changed --kind http --json

# A review of everything since main
reinss diff --base main --json

# A 2,000-token pack for a task
reinss pack "add refund reason validation" --max-tokens 2000
```

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Success |
| `1` | The operation failed; read the error code and message on stderr |

Errors carry a stable code (`TRAIL_MISSING`, `TRAIL_VERSION_UNSUPPORTED`, `GRAPH_STALE`, and so on) in JSON mode.
