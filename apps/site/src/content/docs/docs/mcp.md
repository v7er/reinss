---
title: MCP for agents
description: Give Claude, Cursor, Codex, or any MCP client the repository graph and knowledge.
---

Reins runs as a stdio MCP server. The agent gets the same answers as the CLI, with bounded output and file:line references.

## Configure

Add the server to your MCP client. For a client that reads JSON configuration:

```json
{
  "mcpServers": {
    "reins": {
      "command": "npx",
      "args": ["-y", "@reinss/cli", "mcp", "/absolute/path/to/repo"]
    }
  }
}
```

Pass the repository as the last argument, or run the command from the repository root and omit it.

For Claude Code:

```bash
claude mcp add reins -- npx -y @reinss/cli mcp /absolute/path/to/repo
```

## Tools

| Tool | Answers |
| --- | --- |
| `reins_status` | Graph freshness, Trail version, Git head, knowledge counts. Start here. |
| `reins_symbols` | Search symbols by name or phrase. |
| `reins_symbols_list` | List graph nodes without a query. |
| `reins_callers` | Callers, callees, or blast radius with `file:line`. |
| `reins_surfaces` | Entry points by component, kind, framework, or changed lines. |
| `reins_flow` | Trace a surface from entry point to implementation. |
| `reins_diff` | Semantic operations for a Git range. |
| `reins_git_graph` | Commit history as a graph. |
| `reins_git_branches` | Local and remote branches, drift from upstream. |
| `reins_git_tags` | Tags and their commits. |
| `reins_git_worktrees` | Worktrees attached to the repository. |
| `reins_knowledge_search` | Search accepted knowledge nodes by meaning. |
| `reins_knowledge_get` | Read one node by address. |
| `reins_knowledge_context` | Context pack for a code path. |
| `reins_knowledge_coverage` | Which components have knowledge, and what is missing. |

## Rules that keep output small

- Search returns locations and scores, never file bodies.
- Graph queries are capped by `maxNodes` and `depth`.
- Knowledge search returns ranked excerpts with node addresses.
- Every response is JSON with a stable contract version.

## Suggested agent loop

1. `reins_status`
2. `reins_symbols "refund"` or `reins_knowledge_search "refund rules"`
3. `reins_callers <symbol> --depth 2`
4. Open only the two or three files the answer points to.
5. `reins_diff` before proposing a change.

The [skills](/docs/skills) encode this loop as reusable instructions.
