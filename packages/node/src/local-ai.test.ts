import { promises as fs } from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import { defaultConfig } from "@reinss/core";
import { describe, expect, it } from "vitest";
import {
  aiSettingsView,
  CLOUD_PROVIDERS,
  discoverAi,
  discoverLocalAi,
  isLocalEndpoint,
  keyEnvFor,
  saveAiSettings,
  settingsApiKey,
  testAiConnection,
} from "./local-ai.js";

async function tempRepo(): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), "reins-ai-"));
}

describe("local AI settings", () => {
  it("detects loopback endpoints", () => {
    expect(isLocalEndpoint("http://127.0.0.1:11434/v1")).toBe(true);
    expect(isLocalEndpoint("http://localhost:1234/v1")).toBe(true);
    expect(isLocalEndpoint("https://api.openai.com/v1")).toBe(false);
    expect(isLocalEndpoint(null)).toBe(false);
    expect(isLocalEndpoint("not a url")).toBe(false);
  });

  it("saves llm settings to the global ~/.reins config", async () => {
    const root = await tempRepo();
    const home = await fs.mkdtemp(path.join(os.tmpdir(), "reins-home-"));
    const previousHome = process.env.REINS_HOME;
    process.env.REINS_HOME = home;
    try {
      await fs.mkdir(path.join(root, ".reins"), { recursive: true });
      await fs.writeFile(
        path.join(root, ".reins/config.json"),
        JSON.stringify({ version: 1, graftDir: "graft", ui: { theme: "dark" } }),
      );
      const view = await saveAiSettings(root, defaultConfig, {
        enabled: true,
        provider: "Ollama",
        model: "llama3.2",
        baseUrl: "http://127.0.0.1:11434/v1",
      });
      expect(view.enabled).toBe(true);
      expect(view.local).toBe(true);
      const raw = JSON.parse(
        await fs.readFile(path.join(home, ".reins/config.json"), "utf8"),
      ) as Record<string, unknown>;
      expect(raw.llm).toMatchObject({
        enabled: true,
        model: "llama3.2",
        baseUrl: "http://127.0.0.1:11434/v1",
      });
      const repoRaw = JSON.parse(
        await fs.readFile(path.join(root, ".reins/config.json"), "utf8"),
      ) as Record<string, unknown>;
      expect(repoRaw.graftDir).toBe("graft");
      expect(repoRaw.ui).toEqual({ theme: "dark" });
      expect(repoRaw.llm).toBeUndefined();
    } finally {
      if (previousHome === undefined) delete process.env.REINS_HOME;
      else process.env.REINS_HOME = previousHome;
    }
  });

  it("reports whether an API key is present", () => {
    const previous = process.env.REINS_LLM_API_KEY;
    const previousOpenAi = process.env.OPENAI_API_KEY;
    delete process.env.REINS_LLM_API_KEY;
    delete process.env.OPENAI_API_KEY;
    expect(aiSettingsView(defaultConfig).hasApiKey).toBe(false);
    process.env.REINS_LLM_API_KEY = "test";
    expect(aiSettingsView(defaultConfig).hasApiKey).toBe(true);
    if (previous) process.env.REINS_LLM_API_KEY = previous;
    else delete process.env.REINS_LLM_API_KEY;
    if (previousOpenAi) process.env.OPENAI_API_KEY = previousOpenAi;
  });

  it("returns no providers when nothing is listening", async () => {
    const providers = await discoverLocalAi();
    expect(Array.isArray(providers)).toBe(true);
  });
});

describe("cloud providers", () => {
  it("lists the supported providers", () => {
    const ids = CLOUD_PROVIDERS.map((provider) => provider.id);
    expect(ids).toEqual(expect.arrayContaining(["deepseek", "gemini", "grok", "claude", "openai"]));
    for (const provider of CLOUD_PROVIDERS) {
      expect(provider.baseUrl.startsWith("https://")).toBe(true);
      expect(provider.keyEnv.length).toBeGreaterThan(0);
      expect(provider.models.length).toBeGreaterThan(0);
    }
  });

  it("returns cloud entries even without keys", async () => {
    const previous = process.env.DEEPSEEK_API_KEY;
    delete process.env.DEEPSEEK_API_KEY;
    const providers = await discoverAi();
    const deepseek = providers.find((provider) => provider.id === "deepseek");
    expect(deepseek?.kind).toBe("cloud");
    expect(deepseek?.configured).toBe(false);
    expect(deepseek?.models).toContain("deepseek-chat");
    if (previous) process.env.DEEPSEEK_API_KEY = previous;
  });

  it("picks the provider key environment variable", () => {
    const config = {
      ...defaultConfig,
      llm: {
        ...defaultConfig.llm,
        enabled: true,
        provider: "deepseek",
        model: "deepseek-chat",
        baseUrl: "https://api.deepseek.com/v1",
      },
    };
    expect(keyEnvFor(config)[0]).toBe("DEEPSEEK_API_KEY");
    const previous = process.env.DEEPSEEK_API_KEY;
    process.env.DEEPSEEK_API_KEY = "sk-test";
    const resolved = settingsApiKey(config);
    expect(resolved.apiKey).toBe("sk-test");
    expect(aiSettingsView(config).hasApiKey).toBe(true);
    delete process.env.DEEPSEEK_API_KEY;
    if (previous) process.env.DEEPSEEK_API_KEY = previous;
  });
});

describe("testAiConnection", () => {
  it("checks the model with a small chat request", async () => {
    const server = createServer((request, response) => {
      response.setHeader("content-type", "application/json");
      if (request.url?.endsWith("/models")) {
        response.end(JSON.stringify({ data: [{ id: "test-model" }] }));
        return;
      }
      response.end(JSON.stringify({ choices: [{ message: { content: "OK" } }] }));
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;
    try {
      const config = {
        ...defaultConfig,
        llm: {
          ...defaultConfig.llm,
          enabled: true,
          provider: "ollama",
          model: "test-model",
          baseUrl: `http://127.0.0.1:${port}/v1`,
        },
      };
      const result = await testAiConnection(config);
      expect(result.ok).toBe(true);
      expect(result.model).toBe("test-model");
      expect(result.models).toEqual(["test-model"]);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
