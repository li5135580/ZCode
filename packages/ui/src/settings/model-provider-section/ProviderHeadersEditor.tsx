import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useZCodeIntl } from "@/i18n/IntlProvider.js";
import { TECHNICAL_INPUT_ATTRIBUTES } from "@/lib/technicalInputAttributes.js";

/** 头名不区分大小写；预设与行编辑都以这个名字定位 User-Agent。 */
const USER_AGENT_HEADER_NAME = "user-agent";

/**
 * 二开：内置 User-Agent 预设。部分网关按客户端 UA 识别/放行，
 * 常见 CLI 的 UA 是最常用的伪装目标，做成快捷选择省去手抄。
 */
export const BUILTIN_USER_AGENT_PRESETS = [
  {
    id: "codex",
    value: "codex_cli_rs/0.167.0 (Mac OS 26.6.0; arm64) Apple_Terminal/455",
  },
  {
    id: "gemini",
    value: "GeminiCLI/0.67.0/gemini-2.5-pro (darwin; arm64; terminal)",
  },
  {
    id: "opencode",
    value: "opencode/latest/2.2.7/cli",
  },
] as const;

const UA_PRESET_OPTION_DEFAULT = "default";
const UA_PRESET_OPTION_CUSTOM = "custom";

interface HeaderRow {
  readonly key: string;
  name: string;
  value: string;
}

function toHeaderRows(headers: Readonly<Record<string, string>>): HeaderRow[] {
  return Object.entries(headers).map(([name, value]) => ({ key: name, name, value }));
}

/** 大小写不敏感查找请求头；返回找到的原键名。 */
function findHeaderEntry(
  headers: Readonly<Record<string, string>>,
  normalizedName: string,
): [name: string, value: string] | undefined {
  for (const [name, value] of Object.entries(headers)) {
    if (name.toLowerCase() === normalizedName) return [name, value];
  }
  return undefined;
}

/**
 * 把行数组归并成 draft 请求头：只保留 name/value 都非空的行；
 * 大小写同名键后行覆盖前行（与执行层 mergeModelRequestHeaders 的语义一致）。
 */
function mergeHeaderRows(rows: readonly HeaderRow[]): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const row of rows) {
    const name = row.name.trim();
    const value = row.value.trim();
    if (!name || !value) continue;
    for (const existing of Object.keys(headers)) {
      if (existing.toLowerCase() === name.toLowerCase()) delete headers[existing];
    }
    headers[name] = value;
  }
  return headers;
}

/**
 * 二开：Provider 自定义请求头编辑器。
 *
 * 行数组是编辑态的唯一事实源（半成品行不进 draft），完整行实时归并上抛；
 * 上层用 key={providerId} 保证切换供应商时重建。User-Agent 另有快捷预设下拉，
 * 选预设会覆盖/新建同名行，选「默认」则删除该行。
 */
export function ProviderHeadersEditor({
  headers,
  onChange,
}: {
  headers: Readonly<Record<string, string>>;
  onChange: (next: Record<string, string>) => void;
}) {
  const { intl } = useZCodeIntl();
  const [rows, setRows] = useState<HeaderRow[]>(() => toHeaderRows(headers));
  const nextRowKeyRef = useRef(0);

  const commitRows = (next: HeaderRow[]) => {
    setRows(next);
    onChange(mergeHeaderRows(next));
  };

  const updateRow = (key: string, patch: Partial<Pick<HeaderRow, "name" | "value">>) => {
    commitRows(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const removeRow = (key: string) => {
    commitRows(rows.filter((row) => row.key !== key));
  };

  const addRow = () => {
    commitRows([...rows, { key: `row-${nextRowKeyRef.current++}`, name: "", value: "" }]);
  };

  const userAgentEntry = findHeaderEntry(mergeHeaderRows(rows), USER_AGENT_HEADER_NAME);
  const matchedPreset = BUILTIN_USER_AGENT_PRESETS.find(
    (preset) => preset.value === userAgentEntry?.[1],
  );
  const userAgentSelectValue = matchedPreset
    ? matchedPreset.id
    : userAgentEntry
      ? UA_PRESET_OPTION_CUSTOM
      : UA_PRESET_OPTION_DEFAULT;

  const handleUserAgentPresetChange = (option: string) => {
    if (option === UA_PRESET_OPTION_CUSTOM) return; // 保持现状，用户直接编辑下方行
    if (option === UA_PRESET_OPTION_DEFAULT) {
      commitRows(rows.filter((row) => row.name.trim().toLowerCase() !== USER_AGENT_HEADER_NAME));
      return;
    }
    const preset = BUILTIN_USER_AGENT_PRESETS.find((candidate) => candidate.id === option);
    if (!preset) return;
    const existing = rows.find(
      (row) => row.name.trim().toLowerCase() === USER_AGENT_HEADER_NAME,
    );
    commitRows(
      existing
        ? rows.map((row) => (row === existing ? { ...row, value: preset.value } : row))
        : [...rows, { key: `row-${nextRowKeyRef.current++}`, name: "User-Agent", value: preset.value }],
    );
  };

  return (
    <div data-testid="provider-request-headers-editor">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <label className="block text-ui-base text-foreground-subtle">
          {intl.formatMessage({ id: "settings.modelProvider.requestHeaders" })}
        </label>
      </div>
      <p className="mb-2 text-ui-sm leading-4 text-foreground-subtle">
        {intl.formatMessage({ id: "settings.modelProvider.requestHeadersHint" })}
      </p>

      <div className="mb-2">
        <label className="mb-1 block text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "settings.modelProvider.requestHeadersUaPreset" })}
        </label>
        <Select value={userAgentSelectValue} onValueChange={handleUserAgentPresetChange}>
          <SelectTrigger
            data-testid="provider-request-headers-ua-preset"
            className="h-9 w-full"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={UA_PRESET_OPTION_DEFAULT}>
              {intl.formatMessage({ id: "settings.modelProvider.requestHeadersUaDefault" })}
            </SelectItem>
            {BUILTIN_USER_AGENT_PRESETS.map((preset) => (
              <SelectItem key={preset.id} value={preset.id}>
                {intl.formatMessage({ id: "settings.modelProvider.requestHeadersUaPreset" })}
                {": "}
                {preset.value}
              </SelectItem>
            ))}
            <SelectItem value={UA_PRESET_OPTION_CUSTOM}>
              {intl.formatMessage({ id: "settings.modelProvider.requestHeadersUaCustom" })}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {rows.length > 0 ? (
        <div className="mb-2 space-y-2">
          {rows.map((row) => (
            <div key={row.key} className="flex items-center gap-2" data-testid="provider-request-header-row">
              <Input
                {...TECHNICAL_INPUT_ATTRIBUTES}
                type="text"
                size="sm"
                className="w-2/5 shrink-0"
                data-testid="provider-request-header-name"
                aria-label={intl.formatMessage({ id: "settings.modelProvider.requestHeaderName" })}
                value={row.name}
                placeholder={intl.formatMessage({ id: "settings.modelProvider.requestHeaderName" })}
                onChange={(event) => updateRow(row.key, { name: event.target.value })}
              />
              <Input
                {...TECHNICAL_INPUT_ATTRIBUTES}
                type="text"
                size="sm"
                className="min-w-0 flex-1"
                data-testid="provider-request-header-value"
                aria-label={intl.formatMessage({ id: "settings.modelProvider.requestHeaderValue" })}
                value={row.value}
                placeholder={intl.formatMessage({ id: "settings.modelProvider.requestHeaderValue" })}
                onChange={(event) => updateRow(row.key, { value: event.target.value })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="shrink-0 text-foreground-subtle hover:text-foreground"
                aria-label={intl.formatMessage({ id: "settings.modelProvider.requestHeaderRemove" })}
                data-testid="provider-request-header-remove"
                onClick={() => removeRow(row.key)}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>
      ) : null}

      <Button
        type="button"
        variant="outline"
        size="sm"
        data-testid="provider-request-header-add"
        onClick={addRow}
      >
        <Plus className="size-4" aria-hidden="true" />
        {intl.formatMessage({ id: "settings.modelProvider.requestHeaderAdd" })}
      </Button>
    </div>
  );
}
