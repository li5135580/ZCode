# ZCode 二开增强版（构建标签 `v4.2.0-fork.2`）

## 📦 发布内容

本 Release 包含由本仓库 CI 从二开源码**完整构建**的安装包
（不是对官方包打补丁）。二开功能已内置在安装包内。

| 文件 | 说明 |
|------|------|
| `ZCode-Preview-4.2.1-fork.2-win-x64.exe` | Windows x64 安装包，连接生产后端 |
| `ZCode-Preview-4.2.1-fork.2-win-x64.exe.blockmap` | Windows 差分更新块 |
| `ZCode-Preview-4.2.1-fork.2-linux-x86_64.AppImage` | Linux x64 免安装包（也是更新产物） |
| `ZCode-Preview-4.2.1-fork.2-linux-amd64.deb` | Debian/Ubuntu 首次安装包 |
| `latest.yml` / `latest-linux.yml` | 自动更新元数据 |

> 版本号规则：tag 的 base 版本 patch + 1，再带 fork 序号。tag `v4.2.0-fork.2`
> 产出 `4.2.1-fork.2`，大于上一版 `4.2.1-fork.1`，老用户能正常收到更新。
>
> 安装包以 **Preview 身份**构建（应用名 `ZCode Preview`、独立数据目录
> `%LOCALAPPDATA%\Programs\ZCode Preview\`），与官方 ZCode 可并排安装、互不覆盖。

## ✨ 本版新功能：Provider 自定义请求头

上游底层一直支持给每个模型提供商配置 `api.headers`（随所有模型请求发送、
同名头覆盖默认值），但设置界面没有编辑入口，只能手工改配置文件。本版补上：

1. **可视化编辑**：设置 → 模型提供商 → 供应商详情，新增「自定义请求头」区块。
   键值对逐行编辑，可增删；半成品行不会写入配置。
2. **User-Agent 快捷预设**：下拉一键选择常用 CLI 的 UA，免手抄：
   - `codex_cli_rs/0.167.0 (Mac OS 26.6.0; arm64) Apple_Terminal/455`
   - `GeminiCLI/0.67.0/gemini-2.5-pro (darwin; arm64; terminal)`
   - `opencode/latest/2.2.7/cli`
   - 也可以完全自定义任意键值（不止 User-Agent）。
3. **语义**：该供应商的请求会**覆盖**默认 `User-Agent: ZCode/x.x.x` 等全局头
   （大小写不敏感合并，供应商侧优先）；上下文归因头
   （`x-zcode-query-source` 等）受保护不可配；Anthropic 端点显式配置
   `Authorization` 时优先于自动注入的 API Key。
4. **适用范围**：自定义供应商与预设供应商的 API Key 直连都可用
   （账号套餐登录的供应商不展示，其凭据由登录态管理）。

## 🔄 基线说明

本版基线仍为上游 v4.2.0（上一版 `v4.2.0-fork.1` 已完成对齐：
1315 文件合并、Chrome 扩展后端、Git 面板、附件预览侧栏、原生验签开关、
模型链优先级等，详见上一版说明）。本版在其上叠加上述功能，无上游增量。

## ⚠️ 已知限制

- **无代码签名**：Windows 安装包会触发 SmartScreen 提示（可选「仍要运行」）；
  自动更新在安装前跳过 Authenticode 校验（`ZCODE_CODE_SIGNING_ENABLED` 控制）。
- **macOS 产物以 CI 实际产出为准**：runner 排队不稳时可能缺席，
  `latest-mac.yml` 未发布则 macOS 用户继续使用旧版，不会误报更新。
