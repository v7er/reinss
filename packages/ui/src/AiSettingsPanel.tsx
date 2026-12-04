import {
  Alert,
  Badge,
  Button,
  Divider,
  Group,
  Loader,
  Paper,
  Select,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import type { AiConnectionTest, AiProvider, AiSettings } from "@reinss/core";
import { useCallback, useEffect, useState } from "react";
import { useReins } from "./context.js";
import { useAsync } from "./useAsync.js";

export interface AiSettingsPanelProps {
  onSaved?: (settings: AiSettings) => void;
}

function isLocalUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return host === "127.0.0.1" || host === "localhost" || host === "::1" || host === "0.0.0.0";
  } catch {
    return false;
  }
}

function ProviderRow({
  provider,
  selected,
  onSelect,
}: {
  provider: AiProvider;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <UnstyledButton className="reins-row" aria-current={selected} onClick={onSelect}>
      <span className="reins-row-main">
        <Text span fw={600} size="sm">
          {provider.label}
        </Text>{" "}
        {provider.kind === "cloud" && (
          <Badge
            size="xs"
            variant="light"
            color={provider.configured ? "green" : "gray"}
            radius="sm"
            title={
              provider.configured
                ? "The provider key is present in the environment."
                : `Set ${provider.keyEnv.join(" or ")} to use this provider.`
            }
          >
            {provider.configured ? "key found" : (provider.keyEnv[0] ?? "key needed")}
          </Badge>
        )}
      </span>
      <span className="reins-row-meta">{provider.models.length} models</span>
    </UnstyledButton>
  );
}

export function AiSettingsPanel({ onSaved }: AiSettingsPanelProps) {
  const { client } = useReins();
  const [provider, setProvider] = useState<string | null>(null);
  const [model, setModel] = useState<string | null>(null);
  const [baseUrl, setBaseUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<AiConnectionTest | null>(null);

  const settingsState = useAsync(() => client.call<AiSettings>("aiSettings"), []);
  const discoverState = useAsync(() => client.call<AiProvider[]>("discoverAi"), []);

  const applySettings = useCallback((settings: AiSettings | null | undefined) => {
    if (!settings) return;
    setProvider(settings.provider);
    setModel(settings.model);
    setBaseUrl(settings.baseUrl ?? "");
  }, []);
  useEffect(() => {
    applySettings(settingsState.data);
  }, [applySettings, settingsState.data]);

  const providers = discoverState.data ?? [];
  const cloud = providers.filter((item) => item.kind === "cloud");
  const local = providers.filter((item) => item.kind === "local");
  const selected = providers.find((item) => item.baseUrl === baseUrl);
  const models = selected?.models ?? [];
  const localEndpoint = isLocalUrl(baseUrl);
  const savedSettings = settingsState.data;
  const keyEnv = selected?.keyEnv ?? savedSettings?.keyEnv ?? ["REINS_LLM_API_KEY"];
  const ready = Boolean(model && baseUrl.trim());

  const chooseProvider = (item: AiProvider) => {
    setBaseUrl(item.baseUrl);
    setProvider(item.kind === "cloud" ? item.id : item.label);
    setModel(item.models[0] ?? null);
    setSaved(false);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const next = await client.call<AiSettings>("saveAiSettings", {
        enabled: ready,
        provider,
        model,
        baseUrl: baseUrl.trim() || null,
      });
      applySettings(next);
      setSaved(true);
      onSaved?.(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    setTesting(true);
    setError(null);
    setTestResult(null);
    try {
      const result = await client.call<AiConnectionTest>("testAiConnection", {
        enabled: true,
        provider,
        model,
        baseUrl: baseUrl.trim() || null,
      });
      setTestResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setTesting(false);
    }
  };

  if (settingsState.loading && !settingsState.data) {
    return (
      <Group gap="sm">
        <Loader size="sm" />
        <Text size="sm" c="dimmed">
          Loading AI settings…
        </Text>
      </Group>
    );
  }

  return (
    <Stack gap="md">
      <Group justify="space-between">
        <Stack gap={2}>
          <Text fw={600}>AI provider</Text>
          <Text size="xs" c="dimmed">
            Cloud providers use their own API key from the environment. Local servers are probed on
            this machine. No key is stored in the repository.
          </Text>
        </Stack>
        <Badge
          variant="light"
          color={ready ? "green" : "gray"}
          title="AI is on when a model and base URL are set"
        >
          {ready ? "on" : "off"}
        </Badge>
      </Group>

      <Group justify="space-between">
        <Text size="sm" fw={550}>
          Cloud
        </Text>
        <Button
          size="compact-xs"
          variant="default"
          loading={discoverState.loading}
          title="Probe local servers and refresh the cloud model lists"
          onClick={() => discoverState.reload()}
        >
          Rescan
        </Button>
      </Group>
      {cloud.length === 0 && !discoverState.loading ? (
        <Alert color="gray" variant="light">
          No providers returned. Check the sidecar.
        </Alert>
      ) : (
        <Stack gap={4}>
          {cloud.map((item) => (
            <ProviderRow
              key={item.id}
              provider={item}
              selected={item.baseUrl === baseUrl}
              onSelect={() => chooseProvider(item)}
            />
          ))}
        </Stack>
      )}

      <Group justify="space-between">
        <Text size="sm" fw={550}>
          Local
        </Text>
        <Text size="xs" c="dimmed">
          {local.length ? `${local.length} found` : "none found"}
        </Text>
      </Group>
      {local.length > 0 ? (
        <Stack gap={4}>
          {local.map((item) => (
            <ProviderRow
              key={item.id}
              provider={item}
              selected={item.baseUrl === baseUrl}
              onSelect={() => chooseProvider(item)}
            />
          ))}
        </Stack>
      ) : (
        <Text size="xs" c="dimmed">
          Start Ollama, LM Studio, a Claude Code proxy, or another OpenAI-compatible server, then
          Rescan.
        </Text>
      )}

      <Divider />

      <Group grow align="flex-end" gap="sm">
        <TextInput
          label="Base URL"
          placeholder="https://api.deepseek.com/v1"
          value={baseUrl}
          onChange={(event) => {
            setBaseUrl(event.currentTarget.value);
            setSaved(false);
          }}
          ff="monospace"
          size="xs"
        />
        {models.length > 0 ? (
          <Select
            label="Model"
            placeholder="Choose a model"
            data={models}
            value={model}
            onChange={(value) => {
              setModel(value);
              setSaved(false);
            }}
            searchable
            clearable
            size="xs"
          />
        ) : (
          <TextInput
            label="Model"
            placeholder="deepseek-chat"
            value={model ?? ""}
            onChange={(event) => {
              setModel(event.currentTarget.value || null);
              setSaved(false);
            }}
            size="xs"
          />
        )}
      </Group>

      <TextInput
        label="Provider id or label"
        placeholder="deepseek"
        value={provider ?? ""}
        onChange={(event) => {
          setProvider(event.currentTarget.value || null);
          setSaved(false);
        }}
        size="xs"
      />

      {!localEndpoint && ready && selected && !selected.configured ? (
        <Alert color="yellow" variant="light">
          Set one of these in the environment before drafting: <code>{keyEnv.join(", ")}</code>
        </Alert>
      ) : null}
      {!localEndpoint && ready && !selected && savedSettings && !savedSettings.hasApiKey ? (
        <Alert color="yellow" variant="light">
          Remote endpoint without a detected key. Set <code>{keyEnv.join(", ")}</code>.
        </Alert>
      ) : null}
      {testResult ? (
        <Alert color={testResult.ok ? "green" : "red"} variant="light">
          {testResult.message}
          {testResult.models.length ? ` ${testResult.models.length} models available.` : ""}
        </Alert>
      ) : null}
      {error ? (
        <Alert color="red" variant="light">
          {error}
        </Alert>
      ) : null}
      {saved ? (
        <Alert color="green" variant="light">
          Saved to ~/.reins/config.json for every repository
        </Alert>
      ) : null}

      <Group justify="flex-end">
        <Button
          size="compact-sm"
          variant="default"
          loading={testing}
          disabled={!ready}
          title="Send one small chat request"
          onClick={() => void test()}
        >
          Test connection
        </Button>
        <Button
          size="compact-sm"
          loading={saving}
          title="Write llm.enabled, provider, model, and baseUrl to ~/.reins/config.json"
          onClick={() => void save()}
        >
          Save AI settings
        </Button>
      </Group>

      <Paper withBorder radius="md" p="sm">
        <Text size="xs" c="dimmed">
          Keys come from the environment: <code>DEEPSEEK_API_KEY</code>, <code>GEMINI_API_KEY</code>{" "}
          or <code>GOOGLE_API_KEY</code>, <code>XAI_API_KEY</code>, <code>ANTHROPIC_API_KEY</code>,{" "}
          <code>OPENAI_API_KEY</code>, or the shared <code>REINS_LLM_API_KEY</code>. Point Base URL
          at a local proxy for Claude Code or another agent tool.
        </Text>
      </Paper>
    </Stack>
  );
}
