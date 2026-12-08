---
title: Install
description: Install the Reins CLI, the Trail graph, and the desktop app.
---

## Requirements

| Requirement | Version | Why |
| --- | --- | --- |
| Node.js | 22 or newer | CLI and desktop sidecar |
| Trail | 0.28 or newer | The only code graph |
| Git | 2.30 or newer | History, ranges, reviews |

Reins never installs Trail for you. If Trail is missing, the CLI stops and tells you what to run.

## Install the CLI

```bash
npm install -g @reinss/cli
```

Or run it without installing:

```bash
npx @reinss/cli --version
```

## Install Trail

```bash
npm install -g @trailhq/trail-code
trail --version
```

Trail writes the graph to `graft/` in the repository. Reins reads that graph; it does not keep a second copy.

## Verify

```bash
reinss --version   # 0.1.0
trail --version    # 0.28.0 or newer
```

Inside a repository:

```bash
reinss status
```

You should see the repository name, graph state, Trail version, Git ref, knowledge count, and surfaces count.

## Desktop app

The desktop app bundles the same engine behind a Tauri window. It needs Node.js 22 on the machine for its local sidecar. macOS builds are available now; Windows and Linux are not published yet.

[Download Reins for macOS →](/download)

## Next

- [Quickstart](/docs/quickstart)
- [CLI reference](/docs/cli)
