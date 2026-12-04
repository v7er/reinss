import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cleanKnowledge } from "./knowledge-clean.js";
import { loadKnowledgeTree } from "./knowledge-tree.js";

const TEMPLATE = `# Template

## Layers

| Layer | Glob | Purpose |
| --- | --- | --- |
| component | \`components/**\` | Components |
| inbox | \`inbox/**\` | Proposals |

## Required fields

title, type, status, created, updated
`;

async function repo(): Promise<string> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "reins-clean-"));
  await fs.mkdir(path.join(root, ".reins/knowledge/inbox"), { recursive: true });
  await fs.mkdir(path.join(root, ".reins/knowledge/components/billing"), { recursive: true });
  await fs.mkdir(path.join(root, ".reins/knowledge/components/empty"), { recursive: true });
  await fs.mkdir(path.join(root, ".reins/.cache"), { recursive: true });
  await fs.writeFile(path.join(root, ".reins/knowledge/template.md"), TEMPLATE);
  await fs.writeFile(path.join(root, ".reins/.cache/knowledge-index.json"), "{}");
  await fs.writeFile(
    path.join(root, ".reins/knowledge/components/billing/rejected.md"),
    "---\ntitle: Rejected\ntype: spec\nstatus: rejected\ncreated: 2026-01-01\nupdated: 2026-01-01\n---\n\nNo.\n",
  );
  await fs.writeFile(path.join(root, ".reins/knowledge/components/billing/x.md.tmp"), "tmp");
  return root;
}

describe("cleanKnowledge", () => {
  it("previews without deleting", async () => {
    const root = await repo();
    const tree = await loadKnowledgeTree(root, ".reins/knowledge");
    const plan = await cleanKnowledge(root, ".reins/knowledge", tree.tree, { rejected: true });
    expect(plan.rejected).toEqual([".reins/knowledge/components/billing/rejected.md"]);
    expect(plan.tempFiles).toEqual([".reins/knowledge/components/billing/x.md.tmp"]);
    expect(plan.emptyDirs).toContain(".reins/knowledge/components/empty");
    expect(plan.cache).toBe(true);
    await expect(
      fs.access(path.join(root, ".reins/knowledge/components/billing/rejected.md")),
    ).resolves.toBeUndefined();
  });

  it("removes every node and guidance file but keeps the template", async () => {
    const root = await repo();
    await fs.writeFile(path.join(root, ".reins/knowledge/components/billing/_rules.md"), "Rule.");
    await fs.writeFile(
      path.join(root, ".reins/knowledge/components/billing/index.yaml"),
      "order: []",
    );
    const tree = await loadKnowledgeTree(root, ".reins/knowledge");
    const plan = await cleanKnowledge(root, ".reins/knowledge", tree.tree, {
      write: true,
      all: true,
    });
    expect(plan.all).toContain(".reins/knowledge/components/billing/rejected.md");
    expect(plan.all).toContain(".reins/knowledge/components/billing/_rules.md");
    expect(plan.all).toContain(".reins/knowledge/components/billing/index.yaml");
    expect(plan.all).not.toContain(".reins/knowledge/template.md");
    await expect(
      fs.access(path.join(root, ".reins/knowledge/components/billing/rejected.md")),
    ).rejects.toThrow();
    await expect(
      fs.access(path.join(root, ".reins/knowledge/components/billing/_rules.md")),
    ).rejects.toThrow();
    await expect(
      fs.access(path.join(root, ".reins/knowledge/template.md")),
    ).resolves.toBeUndefined();
  });

  it("deletes only the planned paths when asked", async () => {
    const root = await repo();
    const tree = await loadKnowledgeTree(root, ".reins/knowledge");
    const plan = await cleanKnowledge(root, ".reins/knowledge", tree.tree, {
      write: true,
      rejected: true,
    });
    expect(plan.written.length).toBeGreaterThan(0);
    await expect(
      fs.access(path.join(root, ".reins/knowledge/components/billing/rejected.md")),
    ).rejects.toThrow();
    await expect(
      fs.access(path.join(root, ".reins/knowledge/components/billing/x.md.tmp")),
    ).rejects.toThrow();
    await expect(fs.access(path.join(root, ".reins/knowledge/components/empty"))).rejects.toThrow();
    await expect(fs.access(path.join(root, ".reins/knowledge/inbox"))).resolves.toBeUndefined();
  });
});
