---
name: reins-knowledge-loop
description: Use when a project needs business knowledge built with AI. One seed node, then a loop of scan markdown, outline domains, write full business nodes, and report gaps. Business only; tooling and code infrastructure are excluded. Works as a DSH worker contract.
---

# reins-knowledge-loop

Build the knowledge base in rounds. One seed starts it; each round reads the project markdown, proposes business domains, writes full node bodies, and reports what is still missing.

## When to use

- The repository has little or no accepted knowledge.
- The user wants business understanding, not a code tour.
- A DSH worker is asked to build knowledge and report back.

Do not use for a single node, a decision, or a code-only change.

## Inputs

1. Repository root.
2. Node cap for the round, default 12.
3. Template. `default` or `c4`; C4 when the user asks for architecture layers.

## Rules

- Business first: users, capabilities, workflows, rules, outcomes.
- Technical detail only when it explains how to use or integrate the product.
- Never write nodes about ESLint, Prettier, TypeScript config, `package.json`, lockfiles, CI, build, Docker, test runners, or dependency updates.
- Propose only. Never accept nodes or edit `template.md`.
- One node per business idea. Link every node to the seed with `implements`.

## Loop

1. Inventory every markdown document.

   ```bash
   rg --files -g '*.md' -g '!node_modules' -g '!.git' -g '!.reins' -g '!graft' -g '!legacy'
   ```

   Read `AGENTS.md`, `README.md`, `ARCHITECTURE.md`, `docs/**`, `openspec/**`, then the rest. Write five lines: purpose, runtime parts, main modules, what changes often, out of scope.

2. Run one agent round.

   ```bash
   reinss knowledge agent --write --max-nodes 12
   ```

   It creates `product/overview.md` as the seed, then one proposed node per business idea. Review every node; delete tooling or invented claims.

3. Check the result.

   ```bash
   reinss knowledge check
   reinss knowledge coverage
   reinss ask "what does <domain> do"
   ```

4. Find gaps and repeat. Look for capabilities with no node, and nodes whose body is only a summary. Propose missing nodes, then run one more round with a smaller cap. Stop when the check is clean and every main capability has an owner node, or after 3 rounds.

5. Report: seed address, domains, written and skipped nodes, gaps, and what needs a human decision.

## DSH worker

If this runs as a DSH worker, do one round only and return the report. The lead decides whether to run another round. Do not loop forever, and never run `knowledge agent --write` twice without reading the first result.

## Stop conditions

- No model configured: report `LLM_DISABLED` with the env variable the provider needs.
- The outline contains only tooling topics: stop and ask for business docs.
- A proposed node invents facts not in the markdown: delete it and report.
- More than 3 rounds without coverage improvement: stop and list gaps.
