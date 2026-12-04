import { promises as fs } from "node:fs";
import { type KnowledgePrompts, ReinsError } from "@reinss/core";
import { resolveWithinRoot, writeAtomic } from "./paths.js";

export const DEFAULT_OUTLINE_PROMPT = `You are a business analyst writing project knowledge for a repository.

Return ONLY a JSON object:
{"project":"name","vision":"2 to 4 sentences","domains":[{"name":"Billing","summary":"what this domain is for","nodes":[{"title":"Refund policy","type":"spec|decision|constraint|howto|question","summary":"one line"}]}]}

RULES:
- Business first. Describe users, capabilities, workflows, rules, and outcomes. A little technical detail only when it explains how to use the product.
- NEVER create nodes about tooling or code infrastructure: no ESLint, Prettier, TypeScript config, package.json, CI, build, dependencies, lint, formatting, test runners, Docker, or deployment scripts.
- One node per business idea. 2 to 8 domains, 1 to 4 nodes each, at most {maxNodes} nodes total.
- Directory names are derived from domain names; do not invent paths.
- Use only evidence in the documents below. If evidence is thin, write a short spec with a TODO, do not invent facts.

Template:
{template}

Project markdown:
{markdown}

OpenAPI:
{openapi}

Code components:
{components}
`;

export const DEFAULT_NODE_PROMPT = `Write the markdown body for one knowledge node in a business knowledge base.

Project: {project}
Vision: {vision}
Domain: {domain} — {domainSummary}
Node: {nodeTitle} ({nodeType}) — {nodeSummary}

Rules:
- Return ONLY markdown, no frontmatter, no code fences around the whole answer.
- Sections: a short intro, "Who uses it", "Flow", "Rules", "Technical notes".
- "Technical notes" explains only how to use or integrate the product. No tooling, dependencies, lint, build, CI, Docker, or package names.
- 400 to 1,200 words. Concrete, business language. Use only evidence below; mark uncertainty as TODO.

Documents:
{markdown}
`;

const PROMPTS_FILE = "_prompts.json";

interface StoredPrompts {
  version: 1;
  outline: string;
  node: string;
}

export function renderPrompt(text: string, vars: Record<string, string>): string {
  let result = text;
  for (const [key, value] of Object.entries(vars)) {
    result = result.split(`{${key}}`).join(value);
  }
  return result;
}

export async function loadKnowledgePrompts(
  root: string,
  knowledgeDir: string,
): Promise<KnowledgePrompts> {
  let stored: Partial<StoredPrompts> = {};
  try {
    const text = await fs.readFile(
      resolveWithinRoot(root, `${knowledgeDir}/${PROMPTS_FILE}`),
      "utf8",
    );
    stored = JSON.parse(text) as Partial<StoredPrompts>;
  } catch {
    // defaults
  }
  const outline =
    typeof stored.outline === "string" && stored.outline.trim()
      ? stored.outline
      : DEFAULT_OUTLINE_PROMPT;
  const node =
    typeof stored.node === "string" && stored.node.trim() ? stored.node : DEFAULT_NODE_PROMPT;
  return {
    outline,
    node,
    defaults: { outline: DEFAULT_OUTLINE_PROMPT, node: DEFAULT_NODE_PROMPT },
  };
}

export async function saveKnowledgePrompts(
  root: string,
  knowledgeDir: string,
  input: { outline: string; node: string },
): Promise<KnowledgePrompts> {
  for (const [name, value] of Object.entries(input)) {
    if (value.length > 20_000) {
      throw new ReinsError("INVALID_INPUT", `${name} prompt is limited to 20,000 characters.`);
    }
  }
  const stored: StoredPrompts = {
    version: 1,
    outline: input.outline.trim(),
    node: input.node.trim(),
  };
  await writeAtomic(
    root,
    `${knowledgeDir}/${PROMPTS_FILE}`,
    `${JSON.stringify(stored, null, 2)}\n`,
  );
  return loadKnowledgePrompts(root, knowledgeDir);
}
