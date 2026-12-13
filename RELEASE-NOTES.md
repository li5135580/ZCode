# ZCode 二开增强版（构建标签 `v4.2.0-fork.3`）

## 📦 发布内容

本 Release 包含由本仓库 CI 从二开源码**完整构建**的安装包
（不是对官方包打补丁）。二开功能已内置在安装包内。

| 文件 | 说明 |
|------|------|
| `ZCode-Preview-4.2.1-fork.3-win-x64.exe` | Windows x64 安装包，连接生产后端 |
| `ZCode-Preview-4.2.1-fork.3-win-x64.exe.blockmap` | Windows 差分更新块 |
| `ZCode-Preview-4.2.1-fork.3-linux-x86_64.AppImage` | Linux x64 免安装包（也是更新产物） |
| `ZCode-Preview-4.2.1-fork.3-linux-amd64.deb` | Debian/Ubuntu 首次安装包 |
| `latest.yml` / `latest-linux.yml` | 自动更新元数据 |

> 版本号规则：tag 的 base 版本 patch + 1，再带 fork 序号。tag `v4.2.0-fork.3`
> 产出 `4.2.1-fork.3`，大于上一版 `4.2.1-fork.2`，老用户能正常收到更新。
>
> 安装包以 **Preview 身份**构建（应用名 `ZCode Preview`、独立数据目录
> `%LOCALAPPDATA%\Programs\ZCode Preview\`），与官方 ZCode 可并排安装、互不覆盖。

## ✨ 本版新功能：会话中断两道防护

长会话偶发两类「中断」故障：一是历史里的**空回复**被上游网关整包拒绝
（400 `text is required`），之后每个请求都失败、必须反复手动「继续」；
二是上游返回 **finish=stop 但零输出**的「假完成」（用量照常计费），
回合看似正常结束却什么都没干。本版各加一道防护：

1. **空回复占位（治 400 循环）**：发给模型的请求历史里，无文本、无工具调用的
   空 assistant 回复统一补 `(no content)` 占位文本，OpenAI（Responses）与
   OpenAI 兼容端点都生效。此前这类空消息会让严格网关拒绝整个请求，
   会话从此卡死，只能开新会话。
2. **假完成自动重试（治零输出回合）**：`finish=stop` 且无文本、无工具调用、
   无服务端工具调用的响应（无论用量是否计费），自动重试一次；重试仍为空
   才按空响应处理。上游原本只重试「非 stop 且零用量」的形态，
   实测 GLM 网关「stop + 计费 + 零输出」直接穿透。
3. 两道防护都作用在请求侧，**不改动会话落库数据**；占位文本与 Anthropic
   路径长期使用的 `(no content)` 约定一致。

## 🔄 基线说明

本版基线仍为上游 v4.2.0，无上游增量。上一版（`v4.2.0-fork.2`）新增了
Provider 自定义请求头 UI，更早的 v4.2.0 对齐（Chrome 扩展后端、Git 面板、
附件预览侧栏、原生验签开关、模型链优先级等）见对应 Release 说明。

## ⚠️ 已知限制

- **无代码签名**：Windows 安装包会触发 SmartScreen 提示（可选「仍要运行」）；
  自动更新在安装前跳过 Authenticode 校验（`ZCODE_CODE_SIGNING_ENABLED` 控制）。
- **macOS 产物以 CI 实际产出为准**：runner 排队不稳时可能缺席，
  `latest-mac.yml` 未发布则 macOS 用户继续使用旧版，不会误报更新。
- **防护①的占位只修补发送副本**，不改会话存储；若上游网关本身无法恢复，
  假完成重试一次仍空时，行为与旧版一致（回合空结束）。
