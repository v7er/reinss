import { promises as fs } from "node:fs";
import type { KnowledgeCleanPlan, KnowledgeTree } from "@reinss/core";
import fg from "fast-glob";
import { resolveWithinRoot } from "./paths.js";

const KEEP_DIRS = new Set(["", "inbox", "components"]);

async function collectDirs(root: string, knowledgeDir: string): Promise<string[]> {
  const out: string[] = [];
  const walk = async (relative: string) => {
    const absolute = resolveWithinRoot(root, relative);
    let entries: import("node:fs").Dirent[];
    try {
      entries = await fs.readdir(absolute, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
      const child = `${relative}/${entry.name}`;
      out.push(child);
      await walk(child);
    }
  };
  await walk(knowledgeDir);
  return out;
}

async function isEmptyAfter(
  root: string,
  relative: string,
  deleted: Set<string>,
): Promise<boolean> {
  let entries: import("node:fs").Dirent[];
  try {
    entries = await fs.readdir(resolveWithinRoot(root, relative), { withFileTypes: true });
  } catch {
    return false;
  }
  for (const entry of entries) {
    const child = `${relative}/${entry.name}`;
    if (entry.isFile()) {
      if (!deleted.has(child)) return false;
      continue;
    }
    if (entry.isDirectory() && !(await isEmptyAfter(root, child, deleted))) return false;
  }
  return true;
}

export async function cleanKnowledge(
  root: string,
  knowledgeDir: string,
  tree: KnowledgeTree,
  req: { write?: boolean; rejected?: boolean; deprecated?: boolean; all?: boolean } = {},
): Promise<KnowledgeCleanPlan> {
  const rejected = req.rejected
    ? tree.nodes
        .filter((node) => node.source === "reins" && node.status === "rejected")
        .map((node) => node.path)
    : [];
  const deprecated = req.deprecated
    ? tree.nodes
        .filter((node) => node.source === "reins" && node.status === "deprecated")
        .map((node) => node.path)
    : [];
  const all = req.all
    ? [
        ...tree.nodes.filter((node) => node.source === "reins").map((node) => node.path),
        ...(await fg([`${knowledgeDir}/**/_*.md`, `${knowledgeDir}/**/index.{yaml,json}`], {
          cwd: root,
          onlyFiles: true,
          dot: true,
          ignore: ["**/node_modules/**"],
        })),
      ].filter((file) => !file.endsWith("/template.md"))
    : [];
  const tempFiles = await fg([`${knowledgeDir}/**/*.tmp`, `${knowledgeDir}/**/.*.tmp`], {
    cwd: root,
    onlyFiles: true,
    dot: true,
    ignore: ["**/node_modules/**"],
  });
  const cachePath = ".reins/.cache/knowledge-index.json";
  const cache = await fs.access(resolveWithinRoot(root, cachePath)).then(
    () => true,
    () => false,
  );

  const deleted = new Set([...rejected, ...deprecated, ...all, ...tempFiles]);
  const dirs = await collectDirs(root, knowledgeDir);
  const emptyDirs: string[] = [];
  for (const dir of dirs) {
    const name = dir.slice(knowledgeDir.length + 1);
    if (KEEP_DIRS.has(name)) continue;
    if (await isEmptyAfter(root, dir, deleted)) emptyDirs.push(dir);
  }
  emptyDirs.sort((left, right) => right.length - left.length);

  const plan: KnowledgeCleanPlan = {
    emptyDirs,
    rejected,
    deprecated,
    all,
    tempFiles,
    cache,
    written: [],
  };
  if (req.write) {
    for (const file of [...new Set([...rejected, ...deprecated, ...all, ...tempFiles])]) {
      await fs.rm(resolveWithinRoot(root, file), { force: true });
      plan.written.push(file);
    }
    if (cache) {
      await fs.rm(resolveWithinRoot(root, cachePath), { force: true });
      plan.written.push(cachePath);
    }
    for (const dir of emptyDirs) {
      await fs.rmdir(resolveWithinRoot(root, dir));
      plan.written.push(dir);
    }
  }
  return plan;
}

export { KEEP_DIRS };
