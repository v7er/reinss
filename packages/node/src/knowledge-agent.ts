import {
  type AiConnectionTest,
  type KnowledgeAgentFile,
  type KnowledgeAgentProgress,
  type KnowledgeAgentResult,
  type KnowledgeAiStep,
  type KnowledgeBootstrapPlan,
  knowledgeAddress,
  layerFor,
  type NodeType,
  nodeSlugFromTitle,
  type ReinsConfig,
  ReinsError,
} from "@reinss/core";
import matter from "gray-matter";
import { markdownContext, openapiContext, requestAiDrafts } from "./knowledge-ai.js";
import { loadKnowledgePrompts, renderPrompt } from "./knowledge-prompts.js";
import { loadKnowledgeTree } from "./knowledge-tree.js";
import { keyEnvFor, providerFor, settingsApiKey, testAiConnection } from "./local-ai.js";
import { writeAtomic } from "./paths.js";

const BUSINESS_TYPES: NodeType[] = ["spec", "decision", "constraint", "howto", "question"];

interface OutlineNode {
  title: string;
  type: NodeType;
  summary: string;
}

interface OutlineDomain {
  name: string;
  summary: string;
  nodes: OutlineNode[];
}

interface Outline {
  project: string;
  vision: string;
  domains: OutlineDomain[];
}

function extractObject(text: string): Record<string, unknown> {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) {
    throw new ReinsError("LLM_FAILED", "The model did not return a JSON object.");
  }
  const raw = text.slice(start, end + 1).replace(/,\s*([}\]])/g, "$1");
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch (err) {
    throw new ReinsError("LLM_FAILED", "The model returned invalid JSON.", { cause: err });
  }
}

const TOOLING =
  /\b(eslint|prettier|webpack|vite|turbo|docker|ci|pipeline|package\.json|lockfile|dependency|dependencies|lint|format|tsconfig|babel|jest|vitest|playwright)\b/i;

function parseOutline(text: string, maxNodes: number): Outline {
  const record = extractObject(text);
  const project = typeof record.project === "string" ? record.project.trim() : "Project";
  const vision = typeof record.vision === "string" ? record.vision.trim() : "";
  const domainsRaw = Array.isArray(record.domains) ? record.domains : [];
  const domains: OutlineDomain[] = [];
  let total = 0;
  for (const domain of domainsRaw) {
    if (!domain || typeof domain !== "object") continue;
    const item = domain as Record<string, unknown>;
    const name = typeof item.name === "string" ? item.name.trim() : "";
    const summary = typeof item.summary === "string" ? item.summary.trim() : "";
    if (!name) continue;
    const nodesRaw = Array.isArray(item.nodes) ? item.nodes : [];
    const nodes: OutlineNode[] = [];
    for (const node of nodesRaw) {
      if (!node || typeof node !== "object") continue;
      const entry = node as Record<string, unknown>;
      const title = typeof entry.title === "string" ? entry.title.trim() : "";
      const type = typeof entry.type === "string" ? entry.type : "";
      const nodeSummary = typeof entry.summary === "string" ? entry.summary.trim() : "";
      if (title.length < 3 || !BUSINESS_TYPES.includes(type as NodeType)) continue;
      if (TOOLING.test(`${title} ${nodeSummary}`)) continue;
      nodes.push({ title, type: type as NodeType, summary: nodeSummary });
      total += 1;
      if (total >= maxNodes) break;
    }
    if (nodes.length) domains.push({ name, summary, nodes });
    if (total >= maxNodes) break;
  }
  if (!vision || !domains.length) {
    throw new ReinsError("LLM_FAILED", "The model returned no usable business outline.");
  }
  return { project, vision, domains };
}

function directoryFor(
  template: { layers: Array<{ name: string; glob: string }> } | null,
  slug: string,
): string {
  if (!template) return `components/${slug}`;
  const componentLayer = template.layers.find(
    (layer) => layer.name === "component" || layer.glob.includes("component/"),
  );
  const prefix = componentLayer?.glob.split("*")[0]?.replace(/\/$/, "");
  return prefix ? `${prefix}/${slug}` : `components/${slug}`;
}

function seedDirectory(template: { layers: Array<{ name: string; glob: string }> } | null): string {
  if (!template) return "product";
  const product = template.layers.find(
    (layer) => layer.name === "product" || layer.name === "context",
  );
  if (product) {
    const prefix = product.glob.split("*")[0]?.replace(/\/$/, "");
    if (prefix) return prefix;
  }
  return directoryFor(template, "overview");
}

export interface KnowledgeAgentRequest {
  write?: boolean;
  maxNodes?: number;
}

export async function runKnowledgeAgent(
  root: string,
  knowledgeDir: string,
  config: ReinsConfig,
  plan: KnowledgeBootstrapPlan,
  req: KnowledgeAgentRequest = {},
  onProgress?: (progress: KnowledgeAgentProgress) => void,
): Promise<KnowledgeAgentResult> {
  const started = Date.now();
  const steps: KnowledgeAiStep[] = [];
  const provider = providerFor(config);
  const baseUrl = config.llm.baseUrl ?? provider?.baseUrl ?? "https://api.openai.com/v1";
  const model = config.llm.model;
  if (!config.llm.enabled || !model) {
    throw new ReinsError("LLM_DISABLED", "Enable llm and set a model before building knowledge.");
  }
  const { apiKey } = settingsApiKey(config);
  if (!apiKey && !/^http:\/\/(127\.0\.0\.1|localhost)/.test(baseUrl)) {
    throw new ReinsError(
      "LLM_DISABLED",
      `Set ${keyEnvFor(config).join(" or ")} for this provider.`,
    );
  }
  const connection: AiConnectionTest = await testAiConnection(config);
  steps.push({
    label: "Test model",
    detail: connection.ok ? `${model} · ${connection.latencyMs} ms` : connection.message,
    ms: connection.latencyMs,
  });
  if (!connection.ok) {
    throw new ReinsError("LLM_FAILED", connection.message);
  }

  const markdownStarted = Date.now();
  const markdown = await markdownContext(root);
  const openapi = await openapiContext(root);
  steps.push({
    label: "Read markdown",
    detail: `${markdown.files} files · ${markdown.chars} chars`,
    ms: Date.now() - markdownStarted,
  });
  steps.push({
    label: "Read OpenAPI",
    detail: `${openapi.files} files`,
    ms: 0,
  });

  const tree = await loadKnowledgeTree(root, knowledgeDir);
  if (!tree.tree.template) {
    throw new ReinsError("TEMPLATE_MISSING", `${knowledgeDir}/template.md is required.`);
  }
  const prompts = await loadKnowledgePrompts(root, knowledgeDir);

  const components = plan.components
    .map((component) => `- ${component.component} (code: ${component.code})`)
    .join("\n");
  const outlinePrompt = renderPrompt(prompts.outline, {
    maxNodes: String(req.maxNodes ?? 12),
    template: tree.templateText ?? "",
    markdown: markdown.blocks.join("\n\n"),
    openapi: openapi.blocks.join("\n\n") || "(none)",
    components,
  });

  const outlineStarted = Date.now();
  const outlineRaw = await requestAiDrafts(outlinePrompt, {
    baseUrl,
    model,
    apiKey: apiKey ?? "",
  });
  const outline = parseOutline(outlineRaw, req.maxNodes ?? 12);
  steps.push({
    label: "Plan business outline",
    detail: `${outline.domains.length} domains · ${outline.domains.reduce((sum, domain) => sum + domain.nodes.length, 0)} nodes`,
    ms: Date.now() - outlineStarted,
  });

  const template = tree.tree.template;
  const today = new Date().toISOString().slice(0, 10);
  const written: string[] = [];
  const skipped: string[] = [];

  const seedFolder = seedDirectory(template);
  const seedAddress = `${seedFolder}/overview`;
  const seedPath = `${knowledgeDir}/${seedAddress}.md`;

  const planned: Array<{ address: string; domain: OutlineDomain; node: OutlineNode }> = [];
  outline.domains.forEach((domain, domainIndex) => {
    const slug = domain.name
      .toLowerCase()
      .replace(/^@[^/]+\//, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40);
    const directory = directoryFor(template, slug || `domain-${domainIndex + 1}`);
    for (const node of domain.nodes) {
      planned.push({
        address: `${directory}/${nodeSlugFromTitle(node.title)}`,
        domain,
        node,
      });
    }
  });

  const files: KnowledgeAgentFile[] = [
    { path: seedAddress, status: "pending" },
    ...planned.map((item) => ({ path: item.address, status: "pending" as const })),
  ];
  let step = "Outline ready";
  const emit = (next?: string) => {
    if (next) step = next;
    onProgress?.({
      running: true,
      step,
      current: files.filter((file) => file.status === "done" || file.status === "skipped").length,
      total: files.length,
      files: files.map((file) => ({ ...file })),
    });
  };
  const setStatus = (address: string, status: KnowledgeAgentFile["status"], next?: string) => {
    const file = files.find((item) => item.path === address);
    if (file) file.status = status;
    emit(next);
  };
  emit();

  if (req.write) {
    const existingSeed = tree.nodes.find((node) => node.address === seedAddress);
    if (existingSeed) {
      skipped.push(`${seedAddress} (exists)`);
      setStatus(seedAddress, "skipped", "Seed exists");
    } else {
      setStatus(seedAddress, "writing", "Write seed");
      const seedBody = `# ${outline.project}\n\n${outline.vision}\n\n## Parts\n\n${outline.domains
        .map((domain) => `- **${domain.name}**: ${domain.summary}`)
        .join("\n")}\n`;
      const seedLayer = layerFor(template, seedAddress);
      const text = matter.stringify(`\n${seedBody}`, {
        title: outline.project,
        type: "spec",
        status: "proposed",
        created: today,
        updated: today,
        tags: ["business", "vision"],
        links: [],
        component: seedFolder,
        ...(seedLayer ? { layer: seedLayer } : {}),
        provenance: { kind: "agent", agent: "knowledge-agent", model },
      });
      await writeAtomic(root, seedPath, text);
      written.push(seedPath);
      setStatus(seedAddress, "done", "Seed written");
    }
  } else {
    skipped.push("preview only: seed not written");
    setStatus(seedAddress, "skipped", "Preview");
  }

  const nodeStarted = Date.now();
  for (const item of planned) {
    const { address, domain, node } = item;
    if (tree.nodes.some((entry) => entry.address === address)) {
      skipped.push(`${address} (exists)`);
      setStatus(address, "skipped", "Writing nodes");
      continue;
    }
    if (!req.write) {
      skipped.push(`${address} (preview)`);
      setStatus(address, "skipped", "Preview");
      continue;
    }
    setStatus(address, "writing", `Writing ${address}`);
    const bodyPrompt = renderPrompt(prompts.node, {
      project: outline.project,
      vision: outline.vision,
      domain: domain.name,
      domainSummary: domain.summary,
      nodeTitle: node.title,
      nodeType: node.type,
      nodeSummary: node.summary,
      markdown: markdown.blocks.slice(0, 6).join("\n\n"),
    });
    const bodyRaw = await requestAiDrafts(bodyPrompt, {
      baseUrl,
      model,
      apiKey: apiKey ?? "",
    });
    const body = bodyRaw
      .replace(/^```(?:markdown|md)?\s*/i, "")
      .replace(/```\s*$/, "")
      .trim();
    if (body.length < 80) {
      skipped.push(`${address} (empty body)`);
      setStatus(address, "skipped", "Empty body");
      continue;
    }
    const layer = layerFor(template, address);
    if (!layer) {
      skipped.push(`${address} (no layer)`);
      setStatus(address, "skipped", "No layer");
      continue;
    }
    const text = matter.stringify(`\n# ${node.title}\n\n${body}\n`, {
      title: node.title,
      type: node.type,
      status: "proposed",
      created: today,
      updated: today,
      tags: [domain.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), "business"],
      links: [{ rel: "implements", node: seedAddress }],
      component: address.slice(0, address.lastIndexOf("/")),
      layer,
      provenance: { kind: "agent", agent: "knowledge-agent", model },
    });
    await writeAtomic(root, `${knowledgeDir}/${address}.md`, text);
    written.push(`${knowledgeDir}/${address}.md`);
    setStatus(address, "done", `Written ${address}`);
  }
  onProgress?.({
    running: false,
    step: "Complete",
    current: files.filter((file) => file.status === "done" || file.status === "skipped").length,
    total: files.length,
    files: files.map((file) => ({ ...file })),
  });

  steps.push({
    label: "Write business nodes",
    detail: `${written.length} written · ${skipped.length} skipped`,
    ms: Date.now() - nodeStarted,
  });
  steps.push({
    label: "Loop complete",
    detail: `${outline.domains.length} domains processed`,
    ms: Date.now() - started,
  });

  return {
    enabled: true,
    model,
    prompt: outlinePrompt,
    promptChars: outlinePrompt.length,
    drafts: [],
    written,
    skipped,
    steps,
    outline,
    seed: knowledgeAddress(seedPath, knowledgeDir),
  };
}

export { directoryFor, parseOutline };
