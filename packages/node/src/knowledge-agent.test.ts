import { promises as fs } from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import { defaultConfig, type KnowledgeBootstrapPlan, parseTemplate } from "@reinss/core";
import { describe, expect, it } from "vitest";
import { directoryFor, parseOutline, runKnowledgeAgent } from "./knowledge-agent.js";
import { knowledgeTemplatePresets } from "./knowledge-templates.js";

function parseC4() {
  const preset = knowledgeTemplatePresets.find((item) => item.id === "c4");
  return parseTemplate(preset?.template ?? "").template;
}

const TEMPLATE = `# Template

## Layers

| Layer | Glob | Purpose |
| --- | --- | --- |
| product | \`product/**\` | Product |
| component | \`components/**\` | Components |

## Required fields

title, type, status, created, updated
`;

const OUTLINE = JSON.stringify({
  project: "Fixture",
  vision: "A billing product for invoices and refunds.",
  domains: [
    {
      name: "Billing",
      summary: "Invoices and refunds",
      nodes: [
        { title: "Refund policy", type: "spec", summary: "How refunds work" },
        { title: "ESLint config", type: "howto", summary: "Tooling must be ignored" },
      ],
    },
  ],
});

describe("knowledge agent", () => {
  it("parses an outline and drops tooling nodes", () => {
    const outline = parseOutline(OUTLINE, 10);
    expect(outline.domains[0]?.nodes).toHaveLength(1);
    expect(outline.domains[0]?.nodes[0]?.title).toBe("Refund policy");
  });

  it("maps domains into template directories", () => {
    const template = {
      layers: [
        { name: "product", glob: "product/**", purpose: "" },
        { name: "component", glob: "components/**", purpose: "" },
      ],
      requiredFields: [],
      rules: "",
      raw: "",
    };
    expect(directoryFor(template, "billing")).toBe("components/billing");
    const c4 = parseC4();
    expect(directoryFor(c4, "billing")).toBe("3-component/billing");
  });

  it("runs one loop and writes a seed plus business nodes", async () => {
    const server = createServer((request, response) => {
      let body = "";
      request.on("data", (chunk) => {
        body += String(chunk);
      });
      request.on("end", () => {
        response.setHeader("content-type", "application/json");
        const prompt = (JSON.parse(body || "{}") as { messages?: Array<{ content?: string }> })
          .messages?.[1]?.content;
        const content = String(prompt).includes("Return ONLY a JSON object")
          ? OUTLINE
          : "# Refund policy\n\nRefunds are reviewed before capture.\n\n## Who uses it\nSupport.\n\n## Flow\nReview, approve, pay.\n\n## Rules\nNo refund before capture.\n\n## Technical notes\nUse the API to read status.";
        response.end(JSON.stringify({ choices: [{ message: { content } }] }));
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "reins-agent-"));
    await fs.mkdir(path.join(root, ".reins/knowledge"), { recursive: true });
    await fs.writeFile(path.join(root, ".reins/knowledge/template.md"), TEMPLATE);
    const plan: KnowledgeBootstrapPlan = {
      template: true,
      components: [],
      skipped: [],
      truncated: false,
      cap: 50,
    };
    const config = {
      ...defaultConfig,
      llm: {
        ...defaultConfig.llm,
        enabled: true,
        provider: "ollama",
        model: "mock",
        baseUrl: `http://127.0.0.1:${port}/v1`,
      },
    };
    try {
      const progress: Array<{ running: boolean; files: Array<{ status: string }> }> = [];
      const result = await runKnowledgeAgent(
        root,
        ".reins/knowledge",
        config,
        plan,
        { write: true },
        (update) => progress.push(update),
      );
      expect(result.written.length).toBeGreaterThanOrEqual(2);
      expect(result.seed).toBe("product/overview");
      const files = await fs.readdir(path.join(root, ".reins/knowledge/components/billing"));
      expect(files).toContain("refund-policy.md");
      expect(progress.length).toBeGreaterThan(2);
      expect(progress.at(-1)?.running).toBe(false);
      expect(progress.at(-1)?.files.some((file) => file.status === "done")).toBe(true);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
