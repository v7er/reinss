import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_NODE_PROMPT,
  DEFAULT_OUTLINE_PROMPT,
  loadKnowledgePrompts,
  renderPrompt,
  saveKnowledgePrompts,
} from "./knowledge-prompts.js";

async function repo(): Promise<string> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "reins-prompts-"));
  await fs.mkdir(path.join(root, ".reins/knowledge"), { recursive: true });
  return root;
}

describe("knowledge prompts", () => {
  it("starts from the built-in defaults", async () => {
    const root = await repo();
    const prompts = await loadKnowledgePrompts(root, ".reins/knowledge");
    expect(prompts.outline).toBe(DEFAULT_OUTLINE_PROMPT);
    expect(prompts.node).toBe(DEFAULT_NODE_PROMPT);
    expect(prompts.outline).toContain("{markdown}");
    expect(prompts.node).toContain("{nodeTitle}");
  });

  it("saves and reloads a custom prompt", async () => {
    const root = await repo();
    await saveKnowledgePrompts(root, ".reins/knowledge", {
      outline: "custom outline {markdown}",
      node: "custom node {nodeTitle}",
    });
    const prompts = await loadKnowledgePrompts(root, ".reins/knowledge");
    expect(prompts.outline).toBe("custom outline {markdown}");
    expect(prompts.node).toBe("custom node {nodeTitle}");
  });

  it("restores defaults when saved empty", async () => {
    const root = await repo();
    await saveKnowledgePrompts(root, ".reins/knowledge", { outline: "", node: "" });
    const prompts = await loadKnowledgePrompts(root, ".reins/knowledge");
    expect(prompts.outline).toBe(DEFAULT_OUTLINE_PROMPT);
    expect(prompts.node).toBe(DEFAULT_NODE_PROMPT);
  });

  it("renders placeholders", () => {
    expect(
      renderPrompt("Read {markdown} for {project} at most {maxNodes}", {
        markdown: "docs",
        project: "app",
        maxNodes: "8",
      }),
    ).toBe("Read docs for app at most 8");
  });
});
