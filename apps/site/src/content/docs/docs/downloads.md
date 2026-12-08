---
title: Downloads
description: Reins desktop builds and CLI install options.
---

## Desktop

Version 0.1.0.

| Platform | Build | Download |
| --- | --- | --- |
| macOS, Apple silicon | arm64 `.app.zip` | [Reins_0.1.0_aarch64.app.zip](/downloads/Reins_0.1.0_aarch64.app.zip) |
| macOS, Intel | x64 `.app.zip` | [Reins_0.1.0_x64.app.zip](/downloads/Reins_0.1.0_x64.app.zip) |

Windows and Linux builds are not published yet.

All builds need Node.js 22 or newer and Trail 0.28 or newer on the machine.

The build is not signed or notarized yet. Unzip it, move Reins.app to Applications, then right-click and choose Open the first time.

## CLI

```bash
npm install -g @reinss/cli
```

or

```bash
npx @reinss/cli --version
```

The CLI is the same engine. Use it in a terminal, CI, or as an MCP server.

## Checksums

Published with each release on [GitHub Releases](https://github.com/v7er/reinss/releases).
