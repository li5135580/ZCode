# ZCode 二开增强版（构建标签 `v4.2.0-fork.1`）

## 📦 发布内容

本 Release 包含由本仓库 CI 从二开源码**完整构建**的安装包
（不是对官方包打补丁）。二开功能已内置在安装包内。

| 文件 | 说明 |
|------|------|
| `ZCode-Preview-4.2.1-fork.1-win-x64.exe` | Windows x64 安装包，连接生产后端 |
| `ZCode-Preview-4.2.1-fork.1-win-x64.exe.blockmap` | Windows 差分更新块 |
| `ZCode-Preview-4.2.1-fork.1-linux-x86_64.AppImage` | Linux x64 免安装包（也是更新产物） |
| `ZCode-Preview-4.2.1-fork.1-linux-amd64.deb` | Debian/Ubuntu 首次安装包 |
| `latest.yml` / `latest-linux.yml` | 自动更新元数据 |

> 版本号规则：tag 的 base 版本 patch + 1，再带 fork 序号。tag `v4.2.0-fork.1`
> 产出 `4.2.1-fork.1`。patch + 1 保证产物版本大于上游 4.2.0 与上一版 `4.0.1-fork.2`，
> 老用户能正常收到更新。
>
> 安装包以 **Preview 身份**构建（应用名 `ZCode Preview`、独立数据目录
> `%LOCALAPPDATA%\Programs\ZCode Preview\`），与官方 ZCode 可并排安装、互不覆盖。

## 🔄 本版对齐上游 v4.2.0

上游从 v4.0.0 跨到 **v4.2.0**：**1315 个文件、+13.77 万行 / -1.47 万行**，
新增 269 文件、删除 20 个，与二开改动重合 **11 处**，全部手工合并。

上游本版主要变化：

- **Chrome 扩展后端**：浏览器自动化可接管本机已登录的 Chrome（扩展桥接 + 独立
  backend），不必再开 Electron 内置浏览器；设置页新增开关与连接状态。
- **Git 面板**：对话内新增 Git 面板，含分支对比提示，改动可直接在侧栏查看。
- **附件预览侧栏**：图片/文件附件改为独立侧栏预览，不再抢输入框区域。
- **新标签页启动器**：新建标签页时可搜索最近访问与工作区文件。
- **托管 Worktree**：设置里集中管理 worktree 清单（创建/清理/占用情况）。
- **更新安装包原生验签**：新增 `zcode-update-signature.exe` 原生 helper，
  安装前对下载的安装包做 Authenticode 校验，并把结果分成
  校验中 / 通过 / 无效 / 不可用 四态展示在更新弹窗里。
- **内置智能体「跟随主模型」**：内置角色可显式声明继承父会话模型，
  与具体模型覆盖互斥（`inheritParentModel`）。
- **新增 5 种界面语言**：西班牙语、印地语、印尼语、葡萄牙语（巴西）、土耳其语。
- **内置模型规则**：revision 44 → **53**，补上 GLM-5.4、Gemini 4 系列、Kimi K3 等规则。

## 🛠 二开改动（相对上游）

1. **验签开关接到上游新路径**。二开安装包没有代码签名，上游新的原生验签会把
   未签名安装包判为「无效」并**直接拒绝安装**，等于自断更新链。现在
   `ZCODE_CODE_SIGNING_ENABLED` 为假时整段验签跳过（仍要求安装器文件存在，
   缺文件是真实错误不静默放行）；同时明确 `TRUST_E_NOSIGNATURE` 归入
   「不可用」而非「无效」——「没签名」和「签名是假的」不是一回事。
2. **runtime-host 构建脚本融合**。上游把 Windows 原生 helper 扩到 3 个二进制
   （新增 `update-signature`），二开保留 MinGW 兜底、ASCII 临时目录复制、
   单配置生成器产物目录探测等既有修复，`--with-update-signature` 一并编译。
3. **子 Agent 执行器以二开为基底**。上游对 `executeChildAgent` 动了 728 行
   （事件回调、parked/unparked、消息 sink 注册签名变更），二开在其上保留
   断线续跑与 handoff 提示等能力，冲突逐段手工对齐而非整文件覆盖。
4. **模型链优先级明确高于「跟随主模型」**。角色模型链一旦启用，就以每次尝试的
   显式 `modelOverride` 注入，优先级高于上游新加的 `inheritParentModel`；
   设置页也按此顺序校验（链不完整时阻止保存），避免两套语义互相覆盖。
5. **内置模型规则重建**。以上游 revision 53 为基底（88 条），末尾追加二开的
   5 条覆盖（GPT-5.6 / Claude 4 系列 / Grok 4.7 / Qwen3-VL / `[1m]` 长上下文），
   共 93 条，保证上游规则更新与二开兜底同时生效。
6. **界面**：Composer 下方状态区仍合并为一行（上游新增的状态胶囊不另起一行，
   只允许在极窄宽度换行）；更新弹窗在「已下载」阶段同时容纳更新说明与验签状态行，
   独立更新窗口按验签态动态增高，避免内容被压成不可见。

## ⚠️ 已知限制

- **无代码签名**：Windows 安装包会触发 SmartScreen 提示（可选「仍要运行」）；
  自动更新在安装前跳过 Authenticode 校验（`ZCODE_CODE_SIGNING_ENABLED` 控制）。
- **本版不含 macOS 产物**：GitHub 的 macOS runner 近期排队不稳定，构建会被取消。
  macOS 用户请继续使用上一版，`latest-mac.yml` 未改动、不会误报更新。
- **Chrome 扩展后端需要手动装扩展**：首次启用时按设置页提示在 Chrome 里加载
  未打包扩展，之后由 ZCode 负责拉起与复用。
