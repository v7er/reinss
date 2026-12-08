---
title: Quickstart
description: Index a repository and ask your first structural question in two minutes.
---

## 1. Index the repository

From the repository root:

```bash
reinss bootstrap
```

`bootstrap` does four things in one step:

1. Creates `.reins/config.json` and `.reins/.gitignore`.
2. Creates the knowledge template and folders.
3. Builds the Trail graph into `graft/`.
4. Scans the code for entry points (surfaces).

It never runs your project's scripts, package manager, or tests.

## 2. Confirm the graph

```bash
reinss status
```

```text
repo      your-project
graph     ready (1240 nodes)
trail     0.28.0
git       4f2c1a9 (clean)
knowledge 12 nodes, 2 proposed
surfaces  34
```

If the graph reports `stale`, the working tree changed since the last build. Rebuild with `trail build`, or accept a stale answer knowingly.

## 3. Ask a structural question

```bash
reinss search "refund"
reinss callers createRefund --depth 2
reinss graph createRefund --direction both
```

Every answer points at `file:line`. Open those files, not the whole directory.

## 4. Look at entry points

```bash
reinss surfaces
reinss surfaces --component webapp --changed
```

Surfaces are APIs, pages, screens, CLI commands, and exports, grouped by component and traced back to the symbol that implements them.

## 5. Review a change

```bash
reinss diff                 # working tree
reinss diff --staged        # index against HEAD
reinss diff --base main     # merge base to HEAD
```

The output is a list of semantic operations, not a line diff.

## 6. Open the workspace

```bash
reinss studio          # knowledge studio in the browser
```

Or install the desktop app for Git, surfaces, knowledge, and review in one window.

## Next

- [CLI reference](/docs/cli)
- [Knowledge](/docs/knowledge)
- [Skills for agents](/docs/skills)
