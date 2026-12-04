---
name: reins-api-knowledge
description: Use when an existing backend or API project needs a knowledge base. Reads the project markdown and OpenAPI spec, reviews backend surfaces, then proposes C4-layered knowledge nodes for human acceptance. Backend first, UI only when it defines an API contract.
---

# reins-api-knowledge

Build the knowledge tree for a backend from what the repository already declares: markdown intent, the OpenAPI contract, and the code surfaces that implement it. Propose nodes; never accept them.

## When to use

- A repository has a backend and no useful `.reins/knowledge` yet.
- An OpenAPI or Swagger file is the most precise contract in the repo.
- The user asks for C4 layers, module ownership, or API knowledge.

Do not use for frontend-only work, or when the knowledge tree already has accepted context nodes that cover the same ground.

## Inputs to confirm

1. Repository root.
2. OpenAPI path or paths. Find them first; ask only if more than one candidate disagrees.
3. Backend source root, usually `apps/server`, `src`, or `api`.
4. Template. Default to `c4`; use `default` only when the project has no architecture layers.

## Steps

1. Inventory every markdown document first.

   ```bash
   rg --files -g '*.md' -g '!node_modules' -g '!.git' -g '!.reins' -g '!graft' -g '!legacy'
   ```

   Read in this order: `AGENTS.md`, `README.md`, `ARCHITECTURE.md`, `docs/**`, `openspec/**`, then the remaining markdown. Write five lines before touching OpenAPI: what the project is for, the runtime parts and their count, the main modules, what changes often, and what is explicitly out of scope. Do not draft a node until those lines exist.

2. Check state and template.

   ```bash
   reinss status --json
   reinss knowledge init --list-templates
   ```

   If `.reins/knowledge/template.md` is missing, apply C4:

   ```bash
   reinss knowledge init --template c4
   ```

   If a template exists, read it. Its layer names are the only layers you may use.

3. Read the OpenAPI spec.

   ```bash
   rg --files | rg -i 'openapi|swagger'
   ```

   Extract: servers, tags, paths, operations, security schemes, shared schemas, and error envelope. Do not copy the spec. Summarize the contract each group of endpoints enforces.

4. Map the backend.

   ```bash
   reinss surfaces --json
   reinss ask "who owns <domain>"
   reinss knowledge context <backend-path> --json
   ```

   Keep only server surfaces: HTTP handlers, jobs, consumers. Group them by module, not by file.

5. Draft C4 nodes as proposals, context first.

   ```bash
   reinss propose "Context: <system>" --type spec --body-file /tmp/context.md
   reinss propose "Container: <service>" --type spec --body-file /tmp/container.md
   reinss propose "Component: <module>" --type spec --body-file /tmp/component.md
   reinss propose "Decision: <contract choice>" --type decision --body-file /tmp/decision.md
   ```

   One folder per C4 level, one node per idea:
   - Level 1 Context (`1-context/`): users, the system, external systems, runtime parts and their count, what changes often.
   - Level 2 Container (`2-container/`): deployable apps, APIs, workers, stores, queues, and the protocol between them. Not Docker containers.
   - Level 3 Component (`3-component/`): one module inside a container, what it owns, what it refuses, its API group.
   - Level 4 Code (`4-code/`): only where a contract or decision is not visible from the endpoint.
   - `inbox/` is not a C4 level. Proposals land there until accepted.

   Add links in the body with explicit addresses once the target is accepted; do not guess addresses.

   Optional drafting aid: `reinss knowledge init --from-code --ai` reads all markdown and OpenAPI and writes proposed nodes. Review every draft against the five lines from step 1; discard anything that invents product facts.

6. Verify before reporting.

   ```bash
   reinss knowledge check
   reinss knowledge coverage
   reinss knowledge context <backend-path> --json
   reinss ask "<main domain> requirement"
   ```

7. Report the proposals, the layer each belongs to, the accepted target it should link to, and every gap: endpoints with no owning module, modules with no code, OpenAPI sections not covered.

## Stop conditions

- No OpenAPI file and no declared HTTP contract: ask whether to build from surfaces alone.
- More than one OpenAPI file with different servers: ask which is canonical.
- The template is not C4 and the user asked for C4: ask before replacing it.
- A proposal cannot name a real path, surface, or existing node: leave the link out and say so.

## Output

A list of proposed inbox paths, one line each: layer, title, owning component, and what evidence backs it. Plus the check result and the coverage gaps.

## Failure modes

- Turning every endpoint into a node. One module node plus one contract summary beats 80 path nodes.
- Inventing domains from route prefixes. Use code ownership and OpenAPI tags together.
- Writing accepted nodes or editing `template.md` on your own authority.
- Treating the OpenAPI description as the product vision. The markdown says why; the spec says what.
