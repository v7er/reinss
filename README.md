# Reins

A local-first desktop app and embeddable React component set for three jobs:

1. Read a repository's structure without re-parsing it by hand: symbols, callers, callees, blast radius, and the entry points users actually reach (APIs, pages, screens, CLI commands).
2. Keep the intent next to the code: specs, decisions, constraints, and "how we build here", linked to real symbols and diff ranges.
3. Review change by structure, not by line noise: moved, renamed, extracted, reformatted, and truly edited code, with a machine-readable form for agents.

Reins is built on [Trail](https://github.com/trailhq) as the code graph. It does not fork or reimplement Trail's parser or storage. It wraps Trail behind one adapter, then adds surfaces, semantic diff, knowledge, and review on top.

**Status: implemented MVP.** The workspace, core, Trail adapter, surface scanners, semantic diff, knowledge ledger, CLI, MCP server, embeddable React components, and Tauri shell exist. Surfaces are grouped by C1 component (webapp, mobile, backoffice, core, cli), can be filtered to the lines a Git range changed, and verify their symbols against the Trail graph. The Git tool shows status, stages and unstages files, commits, reviews a range in one tab, draws history as a Canvas tree, lists git-appraise reviews, manages local and remote branches, tags, and worktrees, and warns when refs drift from their remotes. The desktop uses `Cmd+K` as its only navigation surface. Phase 6 hardening remains: Windows/Linux packaging, macOS signing and notarization, OpenAPI YAML import, Expo, package export surfaces, and LLM summaries for surfaces and diffs. macOS builds are published from `apps/site/public/downloads`, and the file watcher is in. [TODO.md](TODO.md) tracks the gaps against the full product.

## Documents

| File | Answers |
| --- | --- |
| [docs/01-product-spec.md](docs/01-product-spec.md) | What Reins is, who it serves, and what each release must do. Includes requirement IDs and acceptance criteria. |
| [docs/02-architecture.md](docs/02-architecture.md) | How the pieces fit: process model, packages, ports, API, storage, caching, security, budgets. |
| [docs/03-data-contracts.md](docs/03-data-contracts.md) | The JSON and file contracts: config, symbols, surfaces, semantic diff, knowledge nodes, errors, cache, versioning. |
| [docs/04-roadmap.md](docs/04-roadmap.md) | Eight phases with scope, exit gates, and what each phase refuses to build. |
| [docs/05-phase-1-foundation.md](docs/05-phase-1-foundation.md) | The detailed build plan for the small-codebase phase: layout, modules, tests, budgets, demo. |
| [docs/06-ai-harness.md](docs/06-ai-harness.md) | The agent layer: AGENTS.md, project skills, MCP tools, context packs, evaluation, approval gates. |
| [docs/07-decisions-and-risks.md](docs/07-decisions-and-risks.md) | Accepted architecture decisions, rejected ideas, open questions, risk register, spikes to run. |
| [DESIGN.md](DESIGN.md) | The 20plus design system as applied to Reins: tokens, type, layout, logo files, component rules. |
| [AGENTS.md](AGENTS.md) | The rules an agent follows in this repository. |
| [RULES.md](RULES.md) | Package whitelist and performance rules. Read before adding a dependency or a scan. |
| `openspec/` | Project brief, requirements, technical decisions, and change plans. Read first when present. |

## OpenSpec knowledge

Reins reads [OpenSpec](https://github.com/Fission-AI/OpenSpec) as the project knowledge base. OpenSpec is not only a spec folder. It holds the brief, requirements, technical decisions, and the task plan for every change, so a person or an agent starts there before reading code. This repository keeps its own knowledge base under `openspec/`.

Reins imports these files read-only and marks them `source: openspec`:

| Path | Node type |
| --- | --- |
| `openspec/config.yaml` | `constraint` |
| `openspec/project.md` | `spec` |
| `openspec/specs/**/spec.md` | `spec` |
| `openspec/changes/**/proposal.md` | `spec` |
| `openspec/changes/**/design.md` | `decision` |
| `openspec/changes/**/tasks.md` | `howto` |
| `openspec/changes/**/specs/**/spec.md` | `spec` |

`reinss spec` lists the files. `reinss ask` searches them, and `reinss pack` includes imported constraints and decisions. Reins never writes to `openspec/`.

### Initialize in an existing project

1. Install the OpenSpec CLI. It needs Node 22.20 or newer:

   ```bash
   npm install -g @fission-ai/openspec@latest
   ```

2. Initialize at the repository root:

   ```bash
   cd your-project
   openspec init
   ```

   The default installs the workflow skills on your machine. Use `openspec init --scope project` when the skills must be committed with the repository, for example for CI or a hosted agent. Run `openspec update` after upgrading the CLI to refresh them.

3. Move the existing intent into OpenSpec. Start with what the project already knows:

   - `openspec/config.yaml`: project context, commands, and constraints that every change must follow.
   - `openspec/specs/<capability>/spec.md`: current behavior. One requirement per behavior, each with a scenario.
   - `openspec/changes/<change>/proposal.md`: why the change exists and what it changes.
   - `openspec/changes/<change>/design.md`: technical decisions, alternatives, and consequences.
   - `openspec/changes/<change>/tasks.md`: the implementation checklist.

   Keep the old documents where they are until the OpenSpec files are reviewed. Do not copy a template over a document that already states the fact.

4. Validate the structure:

   ```bash
   openspec validate --all --strict
   ```

5. Confirm Reins reads it:

   ```bash
   reinss spec
   reinss ask "refunds"
   ```

### Initialize in a new project

Use the `openspec-init` skill in [.agents/skills/openspec-init/SKILL.md](.agents/skills/openspec-init/SKILL.md). It installs the CLI, runs `openspec init`, writes the first `config.yaml`, seeds the first spec, and verifies that Reins sees the files.

Without an agent, run the same commands:

```bash
npm install -g @fission-ai/openspec@latest
mkdir my-project && cd my-project
openspec init
```

Then ask the agent to explore the idea and propose the first change. The first change creates the first specs. Later changes update them when archived.

## Phase summary

| Phase | Outcome | Gate in one line |
| --- | --- | --- |
| 0 | Spec and decisions | Done. |
| 1 | Strong codebase and one vertical slice | Done: `pnpm check` green; open a repo, search a symbol, see callers. |
| 2 | Surfaces and graph exploration | Done: Express, Hono, Commander, Next.js, React Router, FastAPI, and OpenAPI JSON detectors; C1 component grouping; Git change overlay; flow view. |
| 3 | Semantic diff | Done: move, rename, reformat, modify, extract, add, remove; Git ranges. |
| 4 | Knowledge ledger | Done: nodes, typed links, backlinks, OpenSpec import, `reinss check`. |
| 5 | Review workspace and embed | Done: diff, graph, knowledge in one view; components mount in a host React app. |
| 6 | Hardening and full agent layer | Partial: MCP, harness packs, skills, the file watcher, and macOS builds exist; Windows/Linux packaging, signing and notarization, OpenAPI YAML import, Expo, package export surfaces, and LLM summaries remain. |
| 7 | Knowledge tree and studio | Done: component tree, template layers, lexical index, bootstrap, coverage, Git-notes comments, studio UI. |

The implementation follows the same boundaries the spec set: one Trail adapter, one API, one knowledge source, one diff engine.

## UI

![Reins light workspace](docs/assets/ui-home.png)

![Reins dark workspace](docs/assets/ui-dark.png)

![Reins surfaces](docs/assets/ui-surfaces.png)

![Reins semantic diff](docs/assets/ui-diff.png)

Mantine theme on the 20plus system: paper white or carbon black, one fixed blue-violet aurora field, one signal blue, flat surfaces with hairline borders (see [DESIGN.md](DESIGN.md)). The homepage is recent tools, open git-appraise reviews that need you, and `Cmd+K`. No top bar. `Cmd+K` opens the Spotlight palette. The workspace has three tools: Git (changes, review, history tree, reviews, branches, tags, worktrees), Surfaces (entry points by component, flow, call graph), and Knowledge (studio, check).

## Product principles

- **Wrap, do not rebuild.** One adapter owns Trail. One diff engine owns AST comparison. One knowledge parser owns markdown. No parallel implementations.
- **Local and deterministic by default.** No network call is required to index, search, graph, diff, or check knowledge. An LLM is an explicit opt-in, never a silent dependency.
- **One API, three transports.** The same operations answer the CLI, the desktop Tauri bridge, and MCP. No transport-specific business logic.
- **Embed-first UI.** Every major view is a React component with an injectable client. `node:*`, Tauri, and filesystem imports stay out of the UI packages.
- **Progressive disclosure.** Structural answers first. Optional prose summaries and LLM suggestions come later and are labeled as suggestions.
- **Small code wins ties.** When two designs solve the same problem, the one with fewer packages, fewer dependencies, and fewer states ships.

## Non-goals

- Hosted service, accounts, sync, or remote storage.
- A general-purpose IDE, text editor, or language server.
- Type inference across a whole program.
- Replacing Git, pack files, or the user's editor.
- Reimplementing Trail's parser, graph storage, or learnings format.
- Multiplayer editing in the first releases.
- Running repository code during indexing or diffing.

## Run

```bash
pnpm install
pnpm build
pnpm dev                 # Tauri app
pnpm test                # 149 unit and integration tests
pnpm typecheck
pnpm dev:site            # landing + docs dev server, localhost:4321
pnpm build:site          # landing + docs (apps/site, Node >= 22.23.4)
pnpm deploy:site         # builds and deploys to Cloudflare (scripts/deploy-cloudflare.sh)
```

Desktop builds, the landing page, and the docs site are in [apps/site](apps/site). Its README covers the download bundles and deploy steps.

CLI:

```bash
# after publishing
npx @reinss/cli status <repo> --json

# before publishing, run the local package through npx
npx --yes --package ./apps/cli reinss status <repo> --json

# or use the local build directly
pnpm reinss status <repo> --json
./bin/reinss status <repo> --json
```

The same commands work for `init`, `bootstrap`, `search`, `callers`, `callees`, `graph`, `surfaces`, `flow`, `diff`, `propose`, `check`, `pack`, `spec`, `ask`, `knowledge`, `studio`, and `mcp`. `bootstrap` is the idempotent one-step setup: config, knowledge template, folders, graph, and surfaces.

Knowledge commands:

```bash
reinss knowledge init --list-templates         # default, minimal, c4, domain
reinss knowledge init --template c4            # write the template and layer directories
reinss knowledge init --from-code --dry-run    # propose a component tree from the Trail graph
reinss knowledge init --from-code --ai --write # one model call: draft nodes from code and specs
reinss knowledge agent --write --max-nodes 12 # business loop: seed, domains, full node bodies
reinss knowledge new --title "Refund policy" --type spec --component components/billing
reinss knowledge get components/billing/refund-policy
reinss knowledge context src/billing --json
reinss ask "why do refunds write to the ledger first"
reinss knowledge check
reinss knowledge coverage
reinss knowledge migrate --map specs=components/product --dry-run
reinss knowledge comment components/billing/refund-policy --body "Reviewed with finance"
reinss knowledge clean --rejected --deprecated   # preview temp files, empty dirs, dead nodes
reinss knowledge clean --write                  # delete cache, temp files, empty dirs
reinss knowledge clean --all --write            # remove every node and guidance file, keep template.md
reinss studio
```

In the desktop app, `Cmd+K` also exposes **Clean knowledge**: it previews temp files, cache, empty folders, and optionally rejected or deprecated nodes, then deletes only what you confirm. The gear button opens Settings. The AI section lists DeepSeek, Gemini, Grok, Claude, and OpenAI with their key state, probes Ollama, LM Studio, llama.cpp, vLLM, and text-generation-webui on loopback, and saves the choice to `~/.reins/config.json` for every repository. Keys come from the environment only. Knowledge > Studio offers an IDE-style folder tree, a recursive directory Graph view, and a markdown Preview/Edit toggle, and has an Initialize button that picks a built-in or custom template and runs the business agent loop.

Nodes are markdown plus YAML frontmatter under `.reins/knowledge/`. The directory is the component. `_` files are guidance. `template.md` declares layers and ships as four built-in presets: `default`, `minimal`, `c4`, `domain`. The index is a disposable cache and never calls a model. AI is opt-in: `knowledge init --ai` and `knowledge agent` require `llm.enabled`, `llm.model`, and a provider key, preview their work, and write only proposed nodes. The desktop Initialize dialog offers only the business agent loop.

Publish the three public packages (`@reinss/core`, `@reinss/node`, `@reinss/cli`). Private packages (`@reinss/ui`, the desktop app) are skipped by the script.

```bash
pnpm release:plan   # show public packages, versions, publish order
pnpm bump           # patch-bump the public packages
pnpm bump:minor     # or minor / major
pnpm publish:dry    # pnpm publish --dry-run per package, no auth needed
pnpm publish:all    # real publish, requires npm login and a clean tree
```

The explicit sequence:

```bash
npm login
pnpm release:plan
pnpm bump
git add packages/*/package.json apps/cli/package.json
git commit -m "release: v0.2.0"
pnpm publish:dry
pnpm publish:all
```

`publish:all` checks `npm whoami`, refuses a dirty tree, builds core, then node, then cli, and publishes each with `--access public --no-git-checks`. It does not create a git tag or commit. `pnpm release` bumps then publishes with `--allow-dirty` in one shot; prefer the explicit sequence.

`@reinss/cli` is the CLI package. `@reinss/core` and `@reinss/node` are its dependencies. `@reinss/ui` and the desktop app stay private.

Desktop: open a repository, then press `Cmd+K` (or `Ctrl+K`). There is no top bar. The Mantine Spotlight palette is the only navigation. Recent tools are saved locally. The center area shows one of three tools at a time: Git, Surfaces, or Knowledge.

The Tauri shell spawns `apps/cli/dist/serve.js` as its sidecar with Node 22 or newer. `pnpm dev` builds the sidecar first. If you run the Tauri binary directly, run `pnpm --filter @reinss/cli build` once. Override the script path with `REINS_SERVE_SCRIPT=/absolute/path/to/serve.js`.

The shell finds Node through `PATH`, Homebrew, Volta, nvm, fnm, mise, nodenv, and asdf. If Node lives somewhere else, set `REINS_NODE_BIN=/absolute/path/to/node` before launching. A missing or old Node now reports the path it tried instead of a bare spawn error.

Embed:

```tsx
import { ReinsProvider, ReviewWorkspace, type ReinsClient } from '@reinss/ui';
import '@reinss/ui/styles.css';

export function Review({ client }: { client: ReinsClient }) {
  return (
    <ReinsProvider client={client}>
      <ReviewWorkspace range={{ mode: 'working' }} />
    </ReinsProvider>
  );
}
```

The host supplies the client. The desktop uses the Tauri invoke client; a web host can supply its own transport. No component imports Tauri or Node.

Requirements: Node 22 or newer, pnpm 10, Trail 0.28 or newer, Git 2.30 or newer. The desktop uses Tauri with the system webview and a Node sidecar. Rust and the Tauri CLI are required for desktop work.

Current machine note: `trail` is installed at `/Users/tuevo/.volta/bin/trail` (0.28.0). The `pnpm` shim resolves to Volta but no pnpm toolchain is installed, so `pnpm --version` fails. The build in this session used `npx pnpm@10` with a local store.

## Reading order

For project intent, read `openspec/` first when it exists, then `01` and `04`. For implementation, read `02` then `03` then `05`. For agent work, read `AGENTS.md` then `06`. `07` records why the design looks this way and what is still unproven.
