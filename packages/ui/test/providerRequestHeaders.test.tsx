// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BUILTIN_USER_AGENT_PRESETS,
  ProviderHeadersEditor,
} from "@/settings/model-provider-section/ProviderHeadersEditor.js";
import {
  normalizeDraftRequestHeaders,
  resolvePendingProviderDraftSave,
} from "@/settings/model-provider-section/ProviderDraftSave.js";
import type { ProviderDraftValues } from "@/settings/model-provider-section/ProviderDraftSave.js";
import type { IntlInstance } from "@/i18n/IntlProvider.js";
import type { ProviderSettingsFormProvider } from "@/lib/providerSettingsFormTypes.js";

vi.mock("@/i18n/IntlProvider.js", () => ({
  useZCodeIntl: () => ({
    intl: {
      locale: "zh-CN",
      formatMessage: ({ id }: { id: string }) => id,
    } as unknown as IntlInstance,
  }),
}));

function baseDraft(headers: Record<string, string>): ProviderDraftValues {
  return {
    nameValue: "测试供应商",
    apiFormat: "openai-chat-completions",
    baseUrlValue: "https://example.test/v1",
    apiKeyValue: "sk-test",
    headersValue: headers,
  };
}

function baseProvider(
  apiHeaders: Record<string, string> | undefined,
): ProviderSettingsFormProvider {
  return {
    providerId: "p1",
    enabled: true,
    providerName: "测试供应商",
    config: {
      group: "standard-personal",
      access: { type: "api-key", apiKey: "sk-test" },
      api: {
        type: "openai-chat-completions",
        baseUrl: "https://example.test/v1",
        ...(apiHeaders ? { headers: apiHeaders } : {}),
      },
    },
    personalConfig: {},
    models: [],
    builtinModelIds: [],
  } as unknown as ProviderSettingsFormProvider;
}

describe("Provider 自定义请求头：保存链路", () => {
  it("draft 请求头与配置不同时生成保存对象，且写进 config 与 personalConfig", () => {
    const next = resolvePendingProviderDraftSave({
      provider: baseProvider(undefined),
      draft: baseDraft({ "User-Agent": "codex_cli_rs/0.167.0" }),
      readOnlyEndpoints: false,
      now: Date.now,
    });
    expect(next).not.toBeNull();
    expect(next?.config.api?.headers).toEqual({ "User-Agent": "codex_cli_rs/0.167.0" });
    expect(next?.personalConfig.api?.headers).toEqual({ "User-Agent": "codex_cli_rs/0.167.0" });
  });

  it("清空请求头时 overlay 的 headers 变为未声明（不落空对象、不继承旧值）", () => {
    const next = resolvePendingProviderDraftSave({
      provider: baseProvider({ "User-Agent": "codex_cli_rs/0.167.0", "X-Custom": "1" }),
      draft: baseDraft({}),
      readOnlyEndpoints: false,
      now: Date.now,
    });
    expect(next).not.toBeNull();
    // 显式 undefined 会从序列化里消失：personal overlay 落盘时等于摘掉 headers，
    // 执行层 toAiSdkProviderConfig 读到 undefined 即视为无自定义头。
    expect(next?.config.api?.headers).toBeUndefined();
    expect(next?.personalConfig.api?.headers).toBeUndefined();
  });

  it("仅改其他字段时不动 headers；draft 请求头与配置一致时判为无变更", () => {
    const unchanged = resolvePendingProviderDraftSave({
      provider: baseProvider({ "User-Agent": "codex_cli_rs/0.167.0" }),
      draft: baseDraft({ "User-Agent": "codex_cli_rs/0.167.0" }),
      readOnlyEndpoints: false,
      nameConfirmed: false,
      now: Date.now,
    });
    expect(unchanged).toBeNull();
  });

  it("normalizeDraftRequestHeaders 丢弃空键空值、trim、按字典序排序", () => {
    expect(
      normalizeDraftRequestHeaders({
        " B ": " 2 ", "": "x", A: " 1 ", C: "   ",
      }),
    ).toEqual({ A: "1", B: "2" });
  });
});

describe("Provider 自定义请求头：编辑器挂载", () => {
  afterEach(cleanup);

  it("渲染既有键值行；添加行并输入后上抛归并结果", () => {
    let latest: Record<string, string> | undefined;
    render(
      createElement(ProviderHeadersEditor, {
        headers: { "X-Existing": "on" },
        onChange: (next) => {
          latest = next;
        },
      }),
    );
    expect(
      (screen.getByTestId("provider-request-header-name") as HTMLInputElement).value,
    ).toBe("X-Existing");

    fireEvent.click(screen.getByTestId("provider-request-header-add"));
    const nameInputs = screen.getAllByTestId("provider-request-header-name");
    const valueInputs = screen.getAllByTestId("provider-request-header-value");
    fireEvent.change(nameInputs[1], { target: { value: "User-Agent" } });
    fireEvent.change(valueInputs[1], { target: { value: "opencode/latest/2.2.7/cli" } });
    expect(latest).toEqual({
      "X-Existing": "on",
      "User-Agent": "opencode/latest/2.2.7/cli",
    });
  });

  it("行删除后不再上抛该头", () => {
    let latest: Record<string, string> | undefined;
    render(
      createElement(ProviderHeadersEditor, {
        headers: { "X-Existing": "on" },
        onChange: (next) => {
          latest = next;
        },
      }),
    );
    fireEvent.click(screen.getByTestId("provider-request-header-remove"));
    expect(latest).toEqual({});
  });

  it("半成品行（只有键或只有值）不进合并结果，大小写同名键后行覆盖前行", () => {
    let latest: Record<string, string> | undefined;
    render(
      createElement(ProviderHeadersEditor, {
        headers: {},
        onChange: (next) => {
          latest = next;
        },
      }),
    );
    fireEvent.click(screen.getByTestId("provider-request-header-add"));
    const nameInputs = screen.getAllByTestId("provider-request-header-name");
    const valueInputs = screen.getAllByTestId("provider-request-header-value");
    fireEvent.change(nameInputs[0], { target: { value: "user-agent" } });
    // 只有键没有值：合并结果里没有有效头。
    expect(latest).toEqual({});
    fireEvent.change(valueInputs[0], { target: { value: "v1" } });
    expect(latest).toEqual({ "user-agent": "v1" });
  });

  it("内置 UA 预设包含用户指定的三条", () => {
    expect(BUILTIN_USER_AGENT_PRESETS.map((preset) => preset.value)).toEqual([
      "codex_cli_rs/0.167.0 (Mac OS 26.6.0; arm64) Apple_Terminal/455",
      "GeminiCLI/0.67.0/gemini-2.5-pro (darwin; arm64; terminal)",
      "opencode/latest/2.2.7/cli",
    ]);
  });
});
