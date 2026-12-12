---
name: reins
description: The 20plus design system applied to Reins, the local-first code intelligence app.
colors:
  signal-blue: "#2D6DF9"
  signal-blue-deep: "#1F5AE0"
  signal-blue-soft: "#5C8CFF"
  signal-blue-bright: "#7AA2FF"
  signal-blue-tint: "#EEF3FF"
  signal-blue-tint-dark: "#16203A"
  ink: "#0A0A0A"
  paper: "#FFFFFF"
  paper-mist: "#F5F5F7"
  paper-dim: "#F4F4F5"
  carbon: "#0B0B0C"
  graphite: "#151517"
  graphite-raised: "#1C1C1F"
  line-light: "#E4E4E7"
  line-dark: "#2A2A2E"
  muted-light: "#666666"
  muted-dark: "#A1A1AA"
  danger: "#DC2626"
  danger-soft: "#F87171"
  bg-glow-primary: "#0A84FF52"
  bg-glow-secondary: "#785CFF3D"
  bg-glow-floor: "#0A84FF26"
  bg-sheen: "#FFFFFF09"
typography:
  display:
    fontFamily: "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: "clamp(2.5rem, 1.4rem + 4vw, 5rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.045em"
  headline:
    fontFamily: "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.08em"
  mono:
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
rounded:
  xs: "4px"
  sm: "6px"
  md: "10px"
  lg: "14px"
  xl: "20px"
  tile: "22%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
  section: "64px"
components:
  button-primary:
    backgroundColor: "{colors.signal-blue}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.signal-blue-deep}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: "40px"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: "40px"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "20px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
    height: "40px"
---

# Design System: Reins

## Overview

**Creative North Star: "The Superscript"**

Reins belongs to the 20plus family, so it uses the family system unchanged: one heavy lowercase word on a pure ground with one small blue glyph at the top right. Paper or carbon, one signal blue, hairline structure, a lot of air. The product is dense by nature (a repository workspace), so density is the only local variation: the shell stays calm and flat while the working surfaces carry the data.

The system is monochrome first. Light theme is paper white with ink black; dark theme is carbon black with paper white. One fixed aurora field sits behind the page: two blue-violet radial glows and a faint top sheen. Everything above it stays flat. Blue is a glyph and a state color inside components, not a wash. If a screen starts to look like a dashboard, remove color until the blue is the only saturated thing left.

**Key characteristics:**

- Pure white or near-black canvas with one fixed blue-violet aurora field. No component gradients, grain, glass, or blur.
- One accent hue on roughly 10% of any screen or less.
- Heavy lowercase wordmark, headings with negative tracking, 400/600 for interface text.
- 1px hairlines for in-flow structure; shadows only on floating layers.
- 10px controls, 14px cards, 20px dialogs, 22% on the app icon tile.

## Colors

A two-color system stretched into a full neutral ramp: ink on paper, paper on carbon, one signal blue.

### Primary

- **Signal Blue** (`#2D6DF9`): primary buttons, focus rings, the active nav marker, the accent glyph, key data. White text on it measures 4.5:1.
- **Signal Blue Deep** (`#1F5AE0`): hover and pressed fills, and the only blue allowed for body-size text on white (5.8:1).
- **Signal Blue Soft** (`#5C8CFF`): the accent on dark surfaces (6.2:1 on carbon), and the primary fill in dark theme.
- **Signal Blue Bright** (`#7AA2FF`): hover and pressed state of the dark-theme accent (7.9:1 on carbon).
- **Signal Blue Tint** (`#EEF3FF`): selected rows, badges, and callouts in light theme only. Text on it is ink.
- **Signal Blue Tint Dark** (`#16203A`): the same tinted surfaces in dark theme.

### Neutral

- **Ink** (`#0A0A0A`): primary text and wordmarks on light.
- **Paper** (`#FFFFFF`): light page and card background.
- **Paper Mist** (`#F5F5F7`): light shell background behind white cards in the dense workspace. Cards stay Paper.
- **Paper Dim** (`#F4F4F5`): neutral hover wash on light, and primary text on dark.
- **Carbon** (`#0B0B0C`): dark page background and app icon tile.
- **Graphite** (`#151517`): dark card and input surface.
- **Graphite Raised** (`#1C1C1F`): dark popovers, menus, tooltips.
- **Line Light** (`#E4E4E7`) / **Line Dark** (`#2A2A2E`): borders and dividers.
- **Muted Light** (`#666666`) / **Muted Dark** (`#A1A1AA`): secondary text.
- **Danger** (`#DC2626`) / **Danger Soft** (`#F87171`): errors and destructive text.

Semantic diff colors stay functional and stay off the accent: added `#237032` on `#E3F1DA`, removed `#B02A2A` on `#FEE3DB`; the dark theme uses `#51CF66` / `#FF8787` on the matching dark tints. They are never used as brand color.

### Named rules

**The Superscript Rule.** The accent is a small mark, not a field. Keep it under about 10% of any screen. If two blue elements compete, one of them is wrong.

**The One Blue Rule.** One accent hue. Reins does not add a second accent, including for status, charts, or decorative canvases.

**The Paper or Carbon Rule.** The page base is `#FFFFFF` or `#0B0B0C`, with the aurora field layered on top. The dense workspace may sit on Paper Mist behind Paper cards. Content surfaces stay opaque; tints are for small surfaces only.

## Background field

The page carries one fixed aurora layer. It is blue and violet, very low alpha, and it never moves or reacts. Content sits on opaque paper or carbon above it. The layer is the only gradient allowed in the system.

```css
body {
  background-color: var(--bg);
  background-image:
    radial-gradient(80rem 50rem at 8% -14%, var(--bg-glow-primary), transparent 62%),
    radial-gradient(66rem 42rem at 96% -8%, var(--bg-glow-secondary), transparent 60%),
    radial-gradient(90rem 54rem at 50% 120%, var(--bg-glow-floor), transparent 66%),
    linear-gradient(180deg, var(--bg-sheen) 0, transparent 30rem);
  background-attachment: fixed;
  background-repeat: no-repeat;
}
```

### Tokens

| Token | Light | Dark |
| --- | --- | --- |
| `--bg-glow-primary` | `#0A84FF1F` | `#0A84FF52` |
| `--bg-glow-secondary` | `#785CFF1A` | `#785CFF3D` |
| `--bg-glow-floor` | `#0A84FF14` | `#0A84FF26` |
| `--bg-sheen` | transparent | `#FFFFFF09` |

The `@reinss/ui` package exposes the same values with the `--reins-` prefix (`--reins-bg-glow-primary`).

### Named rules

**The One Field Rule.** One aurora layer per page, anchored to the viewport. Do not add a second glow, animate it, or place it inside a card.

**The Opaque Surface Rule.** Panels, menus, rows, and long-form docs stay on Paper, Carbon, Graphite, or Paper Mist. A marketing hero may sit directly on the field; dense content may not.

## Typography

**Display and body:** Inter (fallback Helvetica Neue, Helvetica, Arial). **Mono:** JetBrains Mono (fallback ui-monospace, SFMono-Regular, Menlo).

The wordmarks are lowercase, tight, and black; the UI mirrors that with negative tracking on large sizes and normal tracking at body size. Keep the fallback stack: the system font is a fine substitute, and no screen may wait on a web font.

### Hierarchy

- **Display** (800, `clamp(2.5rem, 1.4rem + 4vw, 5rem)`, 1.0, `-0.045em`): landing hero and empty-state headline.
- **Headline** (700, `2rem`, 1.15, `-0.03em`): page titles and section openers.
- **Title** (600, `1.25rem`, 1.3, `-0.015em`): card and dialog titles.
- **Body** (400, `1rem`, 1.6): running text, 65 to 75ch max; secondary copy uses the muted neutral.
- **Label** (600, `0.75rem`, 1.2, `0.08em`, uppercase): table headers, field labels, eyebrow text. Never uppercase a full sentence.
- **Mono** (400, `0.875rem`, 1.5): code, tokens, IDs, keyboard hints.

### Named rules

**The Lowercase Rule.** The wordmark is `reins`, lowercase, always. UI copy is sentence case.

**The Two-Weight Rule.** Use 400 and 600 for interface text; 700 and 800 belong to headings and the wordmark. A screen with four weights is broken.

## Layout

A 12-column grid with 24px gutters on desktop and 16px on mobile, inside a `1200px` max content width. Page gutters are 16px below 640px, 24px to 1024px, 40px above. Sections stack on an 8px rhythm with 64px between major sections and 32px between blocks inside one.

Density is comfortable. Controls are 40px, rows 48px, cards pad 20px, dialogs pad 24px, and the workspace rail stays fixed while the content column follows the grid. Content columns cap at 72ch for prose and 960px for tables. Breakpoints: 640, 768, 1024, 1280, 1536px.

The desktop shell keeps navigation in the floating control cluster and the command palette as the only global move (`Cmd+K`). Do not add a second navigation surface. Marketing pages center one mark with at least 15% clear space on every side.

## Elevation and depth

Flat by default. Structure comes from 1px hairlines and a one-step surface lift, not from shadows. Cards and inputs sit directly on the page with a `Line Light` / `Line Dark` border. Only layers that genuinely float above the page (dialogs, popovers, menus, toasts, the floating control cluster) get a shadow, and even then it is one soft, low-contrast step.

### Shadow vocabulary

- **Overlay** (`0 8px 24px rgba(0, 0, 0, 0.08)`): light dialogs, menus, popovers.
- **Overlay Dark** (`0 8px 24px rgba(0, 0, 0, 0.55)`): the same layers in dark theme.
- **Focus ring** (`0 0 0 2px #FFFFFF, 0 0 0 4px #2D6DF9`): on light. On dark, carbon replaces the inner white and Signal Blue Soft replaces the outer blue.

### Named rules

**The Hairline Rule.** If a surface is in the document flow, separate it with a border, not a shadow. A shadow means the element is temporary and floating.

## Shapes

Corners are soft but not pill-shaped. Default radius is 10px on controls, 14px on cards, 20px on dialogs. Pills are reserved for status dots and tags; full rounding on buttons reads as a different brand. Borders are always 1px; pressed states thicken nothing.

**Wordmark and app icon.** The mark is `reins` in weight 800, tracking `-0.03em` to `-0.05em`, in ink or paper only, with one solid accent glyph at the top right sized to about 18 to 22% of the word height. Clear space equals the glyph width on all sides. Minimum size is 24px tall for the glyph; below that use the app icon. App icons are a 22% radius tile: carbon tile with paper wordmark, or paper tile with ink wordmark. Never stretch, rotate, outline, add a second glyph, or recolor the wordmark.

**Logo files.** Assets live in `apps/site/public/` and `apps/desktop/`. Ship `reins_white_{320,640}.png` and `reins_black_{320,640}.png`.

- `_white` is the carbon tile with a white wordmark. Use it on a white or light surface.
- `_black` is the paper tile with an ink wordmark. Use it on a black or dark surface.
- Match the file to the surface, not to the theme name. Do not swap the pair or recolor a file.
- 320 for UI up to 96px, 640 for larger placements.

The old gradient `R` mark is retired. It must not ship in the app, the site, the favicon, or the Tauri bundle.

**The Square Rule.** Decorative geometry is right-angled or 10px-rounded. Circles belong to avatars, status dots, and the accent glyph, nothing else.

## Components

### Buttons

- **Shape:** 10px radius, 40px tall, 16px horizontal padding, 600 label at 14px.
- **Primary:** Signal Blue fill, Paper label. One per view, the main action only.
- **Hover / focus:** hover deepens to Signal Blue Deep; pressed is the same color with a 1px inset. Focus shows the 2px offset ring, never a color change.
- **Secondary:** Paper fill, 1px Line Light border, Ink label. Hover uses Paper Dim; on dark, Graphite fill with Line Dark border and Paper Dim label.
- **Ghost / tertiary:** transparent, Ink or Muted label, hover a 4% ink wash. Destructive is a text-and-outline treatment in Danger; the brand never uses red as a fill.

### Chips and tags

- 20px radius, 1px border, 12px/600 label, 6px vertical padding.
- Unselected uses the hairline and muted text; selected uses Signal Blue Tint with ink text and a Signal Blue border. No filled blue chips.

### Cards and containers

- 14px radius, Paper on light and Graphite on dark, 1px Line Light / Line Dark border.
- No shadow in flow. Internal padding 20px, 24px for feature cards.

### Inputs and fields

- 40px tall, 10px radius, Paper or Graphite fill, 1px hairline, 14px text, 12px horizontal padding.
- Focus turns the border Signal Blue and shows the 2px ring. No glow, no background change.
- Error and disabled: Danger border and message; disabled drops to 50% opacity with a not-allowed cursor. Labels sit above the field at 12px/600, never placeholder-only.

### Navigation and workspace

- The desktop global control cluster is a floating surface with a 20px radius; its buttons are 10px and icon-only with tooltips.
- The command palette is the only cross-workspace navigation. Panels and tabs inside a tool stay local.
- Rows are 40px tall with a 10px radius; active rows use the Signal Blue tint and a 3px left marker. Hover is a 4% ink wash, no underline.

## Do and do not

### Do

- Keep the page base pure `#FFFFFF` or `#0B0B0C` under one fixed aurora field, and the accent under roughly 10% of the screen.
- Set display type at weight 800 with `-0.045em` tracking, and use 400/600 for everything else.
- Separate in-flow surfaces with 1px hairlines and 10/14/20px radii.
- Use Signal Blue Deep for body-size links on white, and Signal Blue Soft on carbon.
- Keep the wordmark lowercase and monochrome, with exactly one accent glyph at top right.
- Give every interactive state a visible `:focus-visible` ring that meets 3:1 against its background.
- Animate state changes with `160ms cubic-bezier(0.2, 0, 0, 1)` and disable motion under `prefers-reduced-motion`.
- Test both themes at 320px and 1440px before shipping a screen.

### Do not

- Put gradients on components, text, buttons, or cards, or stack extra glows, glass, grain, or mesh behind content. The aurora field is the only gradient in the system.
- Fill large areas with Signal Blue or introduce a second accent hue.
- Round buttons into pills or mix more than two radii in one component.
- Uppercase body copy, stretch type, or apply 800 weight to text smaller than 24px.
- Recolor, outline, rotate, or add effects to a logo; use the correct white or black file as shipped.
- Use pure `#000000` for UI text or `#FFFFFF` as a dark-theme surface. Use Ink and Graphite.
