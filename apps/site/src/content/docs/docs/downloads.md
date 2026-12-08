---
title: Downloads
description: Reins desktop builds and CLI install options.
---

## Desktop

Version 0.1.0.

| Platform | Build | Download |
| --- | --- | --- |
| macOS, Apple silicon | arm64 `.dmg` | [Reins_0.1.0_aarch64.dmg](/downloads/Reins_0.1.0_aarch64.dmg) |
| macOS, Intel | x64 `.dmg` | [Reins_0.1.0_x64.dmg](/downloads/Reins_0.1.0_x64.dmg) |

Windows and Linux builds are not published yet.

All builds need Node.js 22 or newer and Trail 0.28 or newer on the machine.

The build is not signed or notarized yet. Open the `.dmg`, move Reins.app to Applications, then right-click and choose Open the first time.

## CLI

```bash
npm install -g @reinss/cli
```

or

```bash
npx @reinss/cli --version
```

The CLI is the same engine. Use it in a terminal, CI, or as an MCP server.

Zip fallbacks: [arm64](/downloads/Reins_0.1.0_aarch64.app.zip), [x64](/downloads/Reins_0.1.0_x64.app.zip).

## Checksums

Published with each release on [GitHub Releases](https://github.com/v7er/reinss/releases).
