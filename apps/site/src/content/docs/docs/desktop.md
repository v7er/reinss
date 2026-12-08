---
title: Desktop app
description: The full Reins workspace for macOS.
---

The desktop app is a Tauri window over the same engine as the CLI. It adds the workspace: Git, surfaces, knowledge, and review in one place.

## Requirements

- Node.js 22 or newer on the machine. The desktop launches the CLI sidecar with your Node runtime.
- Git 2.30 or newer.
- Trail 0.28 or newer, installed globally or on `PATH`.

If the app cannot find Node, set `REINS_NODE_BIN` to the absolute path of the `node` binary before launching.

## Install

Download the macOS build from the [download page](/download).

| Platform | Build |
| --- | --- |
| macOS, Apple silicon | `.app.zip`, arm64 |
| macOS, Intel | `.app.zip`, x64 |

Windows and Linux builds are not published yet.

The build is not signed or notarized yet. Unzip it, move `Reins.app` to Applications, then right-click and choose Open the first time.

## The workspace

| Tool | What it shows |
| --- | --- |
| Git | Status, staging, commits, reviews, history tree, branches, tags, worktrees. |
| Surfaces | Entry points grouped by component, with flow and call graph. |
| Knowledge | The node tree, coverage, review status, and the knowledge studio. |
| Review | Semantic diff, graph, and linked knowledge for a Git range. |

`Cmd+K` (or `Ctrl+K`) is the navigation surface. There is no top bar.

## Open a repository

1. Launch Reins.
2. Pick a recent repository or open a folder.
3. If the graph is missing, Reins says so and offers the command. It never builds in the background without asking.

## Troubleshooting

**"Node.js 22 or newer was not found"**
Install Node 22, or set `REINS_NODE_BIN`:

```bash
REINS_NODE_BIN=/opt/homebrew/bin/node open -a Reins
```

**Graph unavailable**
The repository has no `graft/` directory, or Trail is older than 0.28. Run:

```bash
trail build
```

**The graph is stale**
The working tree changed after the last build. Rebuild, or accept the stale answer knowingly.
