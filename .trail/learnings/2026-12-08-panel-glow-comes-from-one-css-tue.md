---
title: "Panel glow comes from one CSS token, applied to every Paper through theme defaultProps"
author: Tue
date: 2026-12-08
branch: main
id: l-1b8c7f86
scope: repo
status: active
src: agent
touches:
  - apps/desktop/src/renderer/app.css
  - apps/site/src/pages/download.astro
  - apps/site/src/pages/index.astro
  - apps/site/src/styles/landing.css
  - packages/ui/src/styles.css
  - packages/ui/src/theme.ts
---

## Decided
- Panel and page glow live in one token, `--reins-glow`, in `packages/ui/src/styles.css`. Every Paper gets it through `Paper.defaultProps.className = "reins-glow"` in `packages/ui/src/theme.ts`, so the desktop app and embedded components cannot drift apart. Page and card backgrounds stack the same token over their color: `background: var(--reins-glow), var(--reins-paper)`.

## Why
- The site hero card (`apps/site/src/styles/landing.css` `.card-hero`) already uses those two radials at 16% and 14% alpha. Copying the gradient into each component would leave two sources of truth for one look.

## Watch out
- Mantine merges `defaultProps` with a plain object spread, so any Paper that passes its own `className` drops the glow. That is why `.app-controls` stays flat on purpose.
- The token holds an image list only, not a color, so it always needs a color after it in the shorthand.
