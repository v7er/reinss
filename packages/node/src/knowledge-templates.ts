import { promises as fs } from "node:fs";
import {
  type KnowledgeTemplateInfo,
  type KnowledgeTemplateInput,
  parseTemplate,
  ReinsError,
} from "@reinss/core";
import { resolveWithinRoot, writeAtomic } from "./paths.js";

export interface KnowledgeTemplatePreset {
  id: string;
  name: string;
  description: string;
  template: string;
  directories: string[];
}

const REQUIRED = "title, type, status, created, updated";

function doc(input: {
  title: string;
  intro: string;
  layers: Array<[string, string, string]>;
  rules: string[];
  extra?: string;
}): string {
  const rows = input.layers.map(
    ([name, glob, purpose]) => `| ${name} | \`${glob}\` | ${purpose} |`,
  );
  return `# ${input.title}

${input.intro}

## Layers

| Layer | Glob | Purpose |
| --- | --- | --- |
${rows.join("\n")}

## Required fields

${REQUIRED}

## Naming

- Node files: lowercase kebab case, 2 to 64 characters.
- Components: match the code directory they cover; set \`code\` in frontmatter when the names differ.
- Guidance files start with \`_\` and never appear as nodes.

## Rules

${input.rules.map((rule, index) => `${index + 1}. ${rule}`).join("\n")}
${input.extra ? `\n${input.extra}\n` : ""}`;
}

export const knowledgeTemplatePresets: KnowledgeTemplatePreset[] = [
  {
    id: "default",
    name: "Default",
    description: "Product intent, one directory per code component, delivery workflows.",
    template: doc({
      title: "Knowledge template",
      intro:
        "Knowledge lives next to the code. One markdown node per intent. The directory that contains a node is its component or boundary.",
      layers: [
        ["product", "product/**", "Product intent and requirements"],
        ["component", "components/**", "One directory per code component, boundary node first"],
        ["delivery", "workflows/**", "How work is done, reviews, releases"],
        ["inbox", "inbox/**", "Proposals waiting for a human decision"],
      ],
      rules: [
        "A component node states the contract, not the implementation.",
        "A decision names what was ruled out and why.",
        "Link the code you mean. A link that cannot resolve is a defect.",
        "An agent proposes; a human accepts.",
      ],
    }),
    directories: ["product", "components", "workflows", "inbox"],
  },
  {
    id: "minimal",
    name: "Minimal",
    description: "Components and an inbox. Nothing else to learn.",
    template: doc({
      title: "Knowledge template",
      intro: "One directory per component. Keep each node short and link the code it owns.",
      layers: [
        ["component", "components/**", "One directory per code component"],
        ["inbox", "inbox/**", "Proposals waiting for a human decision"],
      ],
      rules: [
        "A component node states what the component owns and what it does not.",
        "If a decision is not stable, keep it as a question.",
      ],
    }),
    directories: ["components", "inbox"],
  },
  {
    id: "c4",
    name: "C4 architecture",
    description: "Four C4 levels, one folder per level, plus the proposal inbox.",
    template: doc({
      title: "Knowledge template: C4",
      intro:
        "Four C4 levels, one folder per level. Level 1 zooms out to the system and its users. Each deeper level zooms into one box of the level above. Inbox is not a C4 level; it holds proposals.",
      layers: [
        [
          "context",
          "1-context/**",
          "Level 1 System Context: the system, its users, and external systems",
        ],
        [
          "container",
          "2-container/**",
          "Level 2 Container: independently runnable apps, APIs, and data stores",
        ],
        [
          "component",
          "3-component/**",
          "Level 3 Component: modules inside one container and how they connect",
        ],
        [
          "code",
          "4-code/**",
          "Level 4 Code: implementation detail worth a diagram, ideally generated",
        ],
        ["inbox", "inbox/**", "Proposals waiting for a human decision, not a C4 level"],
      ],
      rules: [
        "One folder per level. Do not skip a level: a component links up to its container, a container links up to the system context.",
        "Level 1 names the persons, the system, and external systems. No internal modules here.",
        "Level 2 lists deployable containers, not Docker containers. A web app, API, worker, and database are containers.",
        "Level 3 lists components inside one container: auth, payment, product, user.",
        "Level 4 exists only where a class or module diagram changes a decision. The code is the source.",
        "Name the level in the title, for example `Container: billing API`.",
      ],
      extra:
        "## C4 links\n\nUse `rel: depends_on` between levels and `rel: implements` from a deeper level to the box it describes.",
    }),
    directories: ["1-context", "2-container", "3-component", "4-code", "inbox"],
  },
  {
    id: "domain",
    name: "Domain and bounded contexts",
    description: "Bounded contexts, aggregates, and the decisions that shape them.",
    template: doc({
      title: "Knowledge template: domain",
      intro:
        "One directory per bounded context. A context node names its language, its invariants, and what it refuses to own.",
      layers: [
        ["product", "product/**", "Product intent that crosses contexts"],
        ["context", "contexts/**", "One directory per bounded context and its nodes"],
        ["component", "components/**", "Code ownership when it differs from a context"],
        ["inbox", "inbox/**", "Proposals waiting for a human decision"],
      ],
      rules: [
        "A context node states the ubiquitous language and the invariants.",
        "A cross-context decision belongs in product, not in one context.",
        "Name the event or contract at every context boundary.",
      ],
    }),
    directories: ["product", "contexts", "components", "inbox"],
  },
];

export function getKnowledgeTemplatePreset(id: string): KnowledgeTemplatePreset {
  const preset = knowledgeTemplatePresets.find((item) => item.id === id);
  if (!preset) {
    throw new ReinsError(
      "INVALID_INPUT",
      `Unknown template "${id}". Known templates: ${knowledgeTemplatePresets.map((item) => item.id).join(", ")}.`,
    );
  }
  return preset;
}

interface StoredTemplate {
  name: string;
  description: string;
  template: string;
}

const CUSTOM_DIR = "_templates";

function customPath(knowledgeDir: string, id: string): string {
  return `${knowledgeDir}/${CUSTOM_DIR}/${id}.json`;
}

function deriveDirectories(templateText: string): string[] {
  const parsed = parseTemplate(templateText);
  if (!parsed.template) return [];
  const directories = new Set<string>();
  for (const layer of parsed.template.layers) {
    const prefix = layer.glob.split("*")[0]?.replace(/\/$/, "");
    if (prefix) directories.add(prefix);
  }
  return [...directories];
}

export async function listKnowledgeTemplates(
  root: string,
  knowledgeDir: string,
): Promise<KnowledgeTemplateInfo[]> {
  const builtins: KnowledgeTemplateInfo[] = knowledgeTemplatePresets.map((preset) => ({
    id: preset.id,
    name: preset.name,
    description: preset.description,
    builtin: true,
    layers: parseTemplate(preset.template).template?.layers.length ?? 0,
    template: preset.template,
  }));
  const custom: KnowledgeTemplateInfo[] = [];
  try {
    const directory = resolveWithinRoot(root, `${knowledgeDir}/${CUSTOM_DIR}`);
    const entries = await fs.readdir(directory);
    for (const entry of entries) {
      if (!entry.endsWith(".json")) continue;
      const id = entry.slice(0, -5);
      try {
        const stored = JSON.parse(
          await fs.readFile(resolveWithinRoot(root, customPath(knowledgeDir, id)), "utf8"),
        ) as StoredTemplate;
        const layers = parseTemplate(stored.template).template?.layers.length ?? 0;
        custom.push({
          id,
          name: stored.name,
          description: stored.description,
          builtin: false,
          layers,
          template: stored.template,
        });
      } catch {
        // skip an unreadable custom template
      }
    }
  } catch {
    // no custom templates
  }
  return [...builtins, ...custom.sort((left, right) => left.name.localeCompare(right.name))];
}

export async function resolveKnowledgeTemplate(
  root: string,
  knowledgeDir: string,
  id: string,
): Promise<{
  id: string;
  name: string;
  description: string;
  template: string;
  directories: string[];
}> {
  const builtin = knowledgeTemplatePresets.find((preset) => preset.id === id);
  if (builtin) {
    return {
      id: builtin.id,
      name: builtin.name,
      description: builtin.description,
      template: builtin.template,
      directories: builtin.directories,
    };
  }
  try {
    const stored = JSON.parse(
      await fs.readFile(resolveWithinRoot(root, customPath(knowledgeDir, id)), "utf8"),
    ) as StoredTemplate;
    return {
      id,
      name: stored.name,
      description: stored.description,
      template: stored.template,
      directories: deriveDirectories(stored.template),
    };
  } catch {
    throw new ReinsError(
      "INVALID_INPUT",
      `Unknown template "${id}". Built-in: ${knowledgeTemplatePresets.map((item) => item.id).join(", ")}.`,
    );
  }
}

export async function saveKnowledgeTemplate(
  root: string,
  knowledgeDir: string,
  input: KnowledgeTemplateInput,
): Promise<KnowledgeTemplateInfo[]> {
  if (!/^[a-z][a-z0-9-]{1,40}$/.test(input.id)) {
    throw new ReinsError(
      "INVALID_INPUT",
      "Template id must be lowercase letters, digits, and hyphens, 2 to 41 characters.",
    );
  }
  if (knowledgeTemplatePresets.some((preset) => preset.id === input.id)) {
    throw new ReinsError("INVALID_INPUT", `"${input.id}" is a built-in template.`);
  }
  if (!input.name.trim() || !input.description.trim()) {
    throw new ReinsError("INVALID_INPUT", "A template needs a name and a description.");
  }
  const parsed = parseTemplate(input.template);
  if (!parsed.template || parsed.errors.length > 0) {
    throw new ReinsError(
      "INVALID_INPUT",
      parsed.errors.map((issue) => issue.message).join("; ") || "Invalid template.",
    );
  }
  const stored: StoredTemplate = {
    name: input.name.trim().slice(0, 80),
    description: input.description.trim().slice(0, 240),
    template: input.template,
  };
  await writeAtomic(
    root,
    customPath(knowledgeDir, input.id),
    `${JSON.stringify(stored, null, 2)}\n`,
  );
  return listKnowledgeTemplates(root, knowledgeDir);
}

export async function deleteKnowledgeTemplate(
  root: string,
  knowledgeDir: string,
  id: string,
): Promise<KnowledgeTemplateInfo[]> {
  if (knowledgeTemplatePresets.some((preset) => preset.id === id)) {
    throw new ReinsError("INVALID_INPUT", `"${id}" is a built-in template.`);
  }
  await fs.rm(resolveWithinRoot(root, customPath(knowledgeDir, id)), { force: true });
  return listKnowledgeTemplates(root, knowledgeDir);
}

export async function applyKnowledgeTemplate(
  root: string,
  knowledgeDir: string,
  preset: { template: string; directories: string[] },
): Promise<{ created: string[]; kept: boolean }> {
  const created: string[] = [];
  const templatePath = `${knowledgeDir}/template.md`;
  let kept = false;
  try {
    await fs.access(resolveWithinRoot(root, templatePath));
    kept = true;
  } catch {
    await writeAtomic(root, templatePath, preset.template);
    created.push(templatePath);
  }
  for (const directory of preset.directories) {
    const relative = `${knowledgeDir}/${directory}`;
    try {
      await fs.access(resolveWithinRoot(root, relative));
    } catch {
      await fs.mkdir(resolveWithinRoot(root, relative), { recursive: true });
      created.push(relative);
    }
  }
  return { created, kept };
}
