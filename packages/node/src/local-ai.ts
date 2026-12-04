import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  type AiConnectionTest,
  type AiProvider,
  type AiSettings,
  configSchema,
  parseConfig,
  type ReinsConfig,
} from "@reinss/core";
import { resolveWithinRoot } from "./paths.js";

interface CloudProvider {
  id: string;
  label: string;
  baseUrl: string;
  keyEnv: string[];
  models: string[];
}

const CLOUD_PROVIDERS: CloudProvider[] = [
  {
    id: "deepseek",
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    keyEnv: ["DEEPSEEK_API_KEY", "REINS_LLM_API_KEY"],
    models: ["deepseek-chat", "deepseek-reasoner"],
  },
  {
    id: "gemini",
    label: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    keyEnv: ["GEMINI_API_KEY", "GOOGLE_API_KEY", "REINS_LLM_API_KEY"],
    models: ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-2.5-pro"],
  },
  {
    id: "grok",
    label: "xAI Grok",
    baseUrl: "https://api.x.ai/v1",
    keyEnv: ["XAI_API_KEY", "GROK_API_KEY", "REINS_LLM_API_KEY"],
    models: ["grok-3-mini", "grok-3", "grok-2-latest"],
  },
  {
    id: "claude",
    label: "Anthropic Claude",
    baseUrl: "https://api.anthropic.com/v1",
    keyEnv: ["ANTHROPIC_API_KEY", "CLAUDE_API_KEY", "REINS_LLM_API_KEY"],
    models: ["claude-sonnet-4-20250514", "claude-3-5-haiku-latest"],
  },
  {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    keyEnv: ["OPENAI_API_KEY", "REINS_LLM_API_KEY"],
    models: ["gpt-4o-mini", "gpt-4o"],
  },
];

const LOCAL_CANDIDATES = [
  { id: "ollama", label: "Ollama", baseUrl: "http://127.0.0.1:11434/v1" },
  { id: "lmstudio", label: "LM Studio", baseUrl: "http://127.0.0.1:1234/v1" },
  { id: "llamacpp", label: "llama.cpp", baseUrl: "http://127.0.0.1:8080/v1" },
  { id: "vllm", label: "vLLM", baseUrl: "http://127.0.0.1:8000/v1" },
  { id: "textgen", label: "text-generation-webui", baseUrl: "http://127.0.0.1:5000/v1" },
  { id: "ccproxy", label: "Claude Code proxy", baseUrl: "http://127.0.0.1:8082/v1" },
  { id: "agentproxy", label: "Local agent proxy", baseUrl: "http://127.0.0.1:4000/v1" },
];

export function isLocalEndpoint(url: string | null): boolean {
  if (!url) return false;
  try {
    const host = new URL(url).hostname;
    return host === "127.0.0.1" || host === "localhost" || host === "::1" || host === "0.0.0.0";
  } catch {
    return false;
  }
}

export function keyFromEnv(envs: string[]): string | null {
  for (const name of envs) {
    const value = process.env[name];
    if (value) return value;
  }
  return null;
}

export function providerFor(config: ReinsConfig): CloudProvider | AiProvider | null {
  const byId = CLOUD_PROVIDERS.find(
    (provider) => provider.id === config.llm.provider || provider.label === config.llm.provider,
  );
  if (byId) return byId;
  const byUrl = CLOUD_PROVIDERS.find((provider) => provider.baseUrl === config.llm.baseUrl);
  return byUrl ?? null;
}

export function keyEnvFor(config: ReinsConfig): string[] {
  const provider = providerFor(config);
  if (provider) return provider.keyEnv;
  return ["REINS_LLM_API_KEY", "OPENAI_API_KEY"];
}

export function settingsApiKey(config: ReinsConfig): {
  apiKey: string | null;
  keyEnv: string[];
  local: boolean;
} {
  const keyEnv = keyEnvFor(config);
  const local = isLocalEndpoint(config.llm.baseUrl);
  return { apiKey: local ? null : keyFromEnv(keyEnv), keyEnv, local };
}

export function aiSettingsView(config: ReinsConfig): AiSettings {
  const { apiKey, keyEnv, local } = settingsApiKey(config);
  return {
    enabled: config.llm.enabled,
    provider: config.llm.provider,
    model: config.llm.model,
    baseUrl: config.llm.baseUrl,
    hasApiKey: Boolean(apiKey) || local,
    local,
    keyEnv,
  };
}

function globalConfigPath(): string {
  return path.join(process.env.REINS_HOME ?? os.homedir(), ".reins", "config.json");
}

export async function readGlobalAiConfig(): Promise<ReinsConfig["llm"] | null> {
  try {
    const raw = JSON.parse(await fs.readFile(globalConfigPath(), "utf8")) as {
      llm?: unknown;
    };
    if (!("llm" in raw)) return null;
    const parsed = configSchema.shape.llm.safeParse(raw.llm);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

async function writeGlobalAiConfig(llm: ReinsConfig["llm"]): Promise<void> {
  const target = globalConfigPath();
  await fs.mkdir(path.dirname(target), { recursive: true });
  let raw: Record<string, unknown> = {};
  try {
    raw = JSON.parse(await fs.readFile(target, "utf8")) as Record<string, unknown>;
  } catch {
    // new global config
  }
  const next = { version: 1, ...raw, llm };
  const temp = `${target}.${process.pid}.tmp`;
  await fs.writeFile(temp, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  await fs.rename(temp, target);
}

export async function readConfigFile(root: string): Promise<Record<string, unknown> | null> {
  try {
    const text = await fs.readFile(resolveWithinRoot(root, ".reins/config.json"), "utf8");
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function saveAiSettings(
  _root: string,
  current: ReinsConfig,
  input: {
    enabled: boolean;
    provider?: string | null;
    model?: string | null;
    baseUrl?: string | null;
  },
): Promise<AiSettings> {
  const llm = {
    enabled: input.enabled,
    provider: input.provider ?? null,
    model: input.model ?? null,
    baseUrl: input.baseUrl ?? null,
  };
  parseConfig({ version: 1, llm });
  await writeGlobalAiConfig(llm);
  return aiSettingsView({ ...current, llm } as ReinsConfig);
}

async function probeModels(baseUrl: string, apiKey: string | null): Promise<string[]> {
  try {
    const response = await fetch(`${baseUrl}/models`, {
      signal: AbortSignal.timeout(1_500),
      headers: {
        accept: "application/json",
        ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
      },
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as { data?: Array<{ id?: string }> };
    return (payload.data ?? [])
      .map((model) => model.id)
      .filter((id): id is string => typeof id === "string" && id.length > 0)
      .slice(0, 100);
  } catch {
    return [];
  }
}

async function localProvider(candidate: {
  id: string;
  label: string;
  baseUrl: string;
}): Promise<AiProvider | null> {
  const models = await probeModels(candidate.baseUrl, null);
  if (!models.length) return null;
  return {
    id: candidate.baseUrl,
    label: candidate.label,
    baseUrl: candidate.baseUrl,
    models,
    kind: "local",
    keyEnv: [],
    configured: true,
  };
}

async function cloudProvider(provider: CloudProvider): Promise<AiProvider> {
  const apiKey = keyFromEnv(provider.keyEnv);
  const discovered = apiKey ? await probeModels(provider.baseUrl, apiKey) : [];
  const models = discovered.length
    ? [...new Set([...discovered, ...provider.models])].slice(0, 100)
    : provider.models;
  return {
    id: provider.id,
    label: provider.label,
    baseUrl: provider.baseUrl,
    models,
    kind: "cloud",
    keyEnv: provider.keyEnv,
    configured: Boolean(apiKey),
  };
}

export async function discoverLocalAi(): Promise<AiProvider[]> {
  const results = await Promise.all(LOCAL_CANDIDATES.map((candidate) => localProvider(candidate)));
  return results.filter((item): item is AiProvider => item !== null);
}

export async function discoverAi(): Promise<AiProvider[]> {
  const [local, cloud] = await Promise.all([
    discoverLocalAi(),
    Promise.all(CLOUD_PROVIDERS.map((provider) => cloudProvider(provider))),
  ]);
  return [...cloud, ...local];
}

export { CLOUD_PROVIDERS };

export async function testAiConnection(config: ReinsConfig): Promise<AiConnectionTest> {
  const provider = providerFor(config);
  const baseUrl = config.llm.baseUrl ?? provider?.baseUrl ?? "https://api.openai.com/v1";
  const model = config.llm.model;
  const providerLabel = provider && "label" in provider ? provider.label : config.llm.provider;
  if (!model) {
    return {
      ok: false,
      provider: providerLabel,
      baseUrl,
      model: "",
      latencyMs: 0,
      message: "Set a model before testing the connection.",
      models: [],
    };
  }
  const { apiKey } = settingsApiKey(config);
  const models = await probeModels(baseUrl, apiKey);
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "content-type": "application/json",
        ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: "Reply with the single word OK." }],
        max_tokens: 8,
        temperature: 0,
      }),
    });
    const latencyMs = Date.now() - started;
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 240);
      return {
        ok: false,
        provider: providerLabel,
        baseUrl,
        model,
        latencyMs,
        message: `HTTP ${response.status}: ${detail}`,
        models,
      };
    }
    return {
      ok: true,
      provider: providerLabel,
      baseUrl,
      model,
      latencyMs,
      message: `Connected. ${model} replied in ${latencyMs} ms.`,
      models,
    };
  } catch (err) {
    const latencyMs = Date.now() - started;
    return {
      ok: false,
      provider: providerLabel,
      baseUrl,
      model,
      latencyMs,
      message:
        err instanceof Error && err.name === "AbortError"
          ? "Timed out after 15 seconds."
          : `Request failed: ${String(err)}`,
      models,
    };
  } finally {
    clearTimeout(timer);
  }
}
