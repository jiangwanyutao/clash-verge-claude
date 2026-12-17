# Claude Route · Claude 分流助手

Independent Clash Verge Rev fork that keeps Claude and Codex on fixed, protected exits, with a glass-style interface.

Downloads: [GitHub Releases](https://github.com/jiangwanyutao/clash-verge-claude/releases) (Windows x64 and macOS Apple Silicon beta builds).

## Dedicated routing

The **专用分流 (Routing)** page has separate switches and exits for Claude and Codex.

- **Exits** come from **配置出口**: fill in an HTTP, SOCKS5 or VLESS REALITY node by hand, pick a node from **any** subscription (not only the active one), or import from a YAML file. Subscription nodes are saved as fixed snapshots and do not follow later subscription updates; add them again after the node changes.
- **Fail-closed**: while a service's routing is on, its requests use only the selected exit. If the exit is unavailable or the configuration is invalid, the requests are rejected instead of falling back to another node or `DIRECT`.
- **Claude is blocked when its routing is off or not configured.** Claude domains and IP ranges are rejected so they never leave through subscription nodes or `DIRECT`. Codex routing, when off, follows the current subscription's rules.
- **Rules** are editable under **编辑规则** and can be restored to the built-in defaults. The defaults are versioned snapshots (Claude: CleanIP, reviewed November 25, 2026; Codex: Net.Coffee OpenAI list); they do not update automatically. Some entries cover shared third-party domains and may also match other apps.
- Use **Rule** mode. Enabling a dedicated route requires it; Global and Direct modes bypass the dedicated rules.

The sidebar and home page show each route's state and the traffic currently flowing through it.

## DNS leak protection

Unless you enable a DNS override on the DNS settings page, the subscription's DNS is rewritten when the configuration is generated:

- Non-CN domains are resolved by `1.1.1.1` and `8.8.8.8` over DoH, with queries routed by your rules (`respect-rules`) instead of leaving directly from your network.
- `geosite:cn` domains use domestic DoH resolvers.
- The subscription's original resolvers and policies are kept only for resolving proxy node domains, so node connectivity is unchanged.

A DNS override you configure yourself always takes precedence.

## First setup

1. On first startup, existing remote subscriptions and their cached profiles are copied once from the original Clash Verge installation. Check the subscription page and select the subscription you want to use, or add subscriptions manually.
2. Open **专用分流 → 配置出口** and add your exits (manual node, subscription node, or YAML import), then select an exit and enable the switch.
3. Point the application you want to proxy at `http://127.0.0.1:17897`, or explicitly enable this app's system proxy when you want it to take over.

Do not copy the original app's global `Script.js`: its old Claude rules would stay active alongside this app's routing. Credentials and subscription URLs stay in your local configuration; do not upload them to GitHub.

## Coexistence with Clash Verge Rev

| | Claude Route | Clash Verge Rev |
| --- | --- | --- |
| Data directory | `%APPDATA%\io.github.jiangwanyutao.claude-verge` | `%APPDATA%\io.github.clash-verge-rev.clash-verge-rev` |
| Mixed proxy port | `17897` | `7897` |
| Controller | `127.0.0.1:19097` | `127.0.0.1:9097` |

The executable, core, startup task and IPC names are separate, and Claude Route never modifies or deletes the original installation's data. Subscription import is a one-time copy; later edits are independent, and original scripts, overrides and selected nodes are not imported.

This fork runs its own sidecar core. TUN, shared service management and proxy guard are disabled. Both applications can run at the same time, but Windows has a single system-proxy setting: enable system proxy in only the application you want to use.

## Interface

The glass interface uses the built-in wallpaper when no custom background is set, with a darker veil in dark mode to keep text readable. Custom backgrounds are shown unchanged. Both the native title bar and the app's own title bar are supported.

## GitHub updates

Claude Route checks its own GitHub Releases update channel and verifies each update with the fork's signing key; each release shows its changelog on the release page and in the update dialog. Updates can be disabled in settings. Upgrading from 2.5.10 requires installing a newer version manually once. macOS builds are not Apple-notarized.

## Development

Use the Rust toolchain in `rust-toolchain.toml` and the pnpm version in `package.json`. Run `pnpm install --frozen-lockfile`, `pnpm prebuild`, `pnpm gen:contract`, and `pnpm build`. Linux and Intel macOS have not been verified for this fork.

Original project information and GPL licensing follow below.

---

<h1 align="center">
  <img src="./src-tauri/icons/icon.png" alt="Clash" width="128" />
  <br>
  Continuation of <a href="https://github.com/zzzgydi/clash-verge">Clash Verge</a>
  <br>
</h1>

<h3 align="center">
A Clash Meta GUI based on <a href="https://github.com/tauri-apps/tauri">Tauri</a>.
</h3>

<p align="center">
  Languages:
  <a href="./docs/README_en.md">English</a> ·
  <a href="./docs/README_es.md">Español</a> ·
  <a href="./docs/README_fa.md">فارسی</a> ·
  <a href="./docs/README_ja.md">日本語</a> ·
  <a href="./docs/README_ko.md">한국어</a> ·
  <a href="./docs/README_pt.md">Português</a> ·
  <a href="./docs/README_ru.md">Русский</a> ·
  <a href="./README.md">简体中文</a>
</p>

## Preview

| Dark                             | Light                             |
| -------------------------------- | --------------------------------- |
| ![预览](./docs/preview_dark.png) | ![预览](./docs/preview_light.png) |

## Install

请到发布页面下载对应的安装包：[Release page](https://github.com/clash-verge-rev/clash-verge-rev/releases)<br>
Go to the [Release page](https://github.com/clash-verge-rev/clash-verge-rev/releases) to download the corresponding installation package<br>
Supports Windows (x64/x86), Linux (x64/arm64) and macOS 11+ (intel/apple).
支持 Windows (x64/x86)、Linux (x64/arm64) 和 macOS 11+ (intel/apple)。

#### 我应当怎样选择发行版

| 版本        | 特征                                     | 链接                                                                                   |
| :---------- | :--------------------------------------- | :------------------------------------------------------------------------------------- |
| Stable      | 正式版，高可靠性，适合日常使用。         | [Release](https://github.com/clash-verge-rev/clash-verge-rev/releases)                 |
| Alpha(废弃) | 测试发布流程。                           | [Alpha](https://github.com/clash-verge-rev/clash-verge-rev/releases/tag/alpha)         |
| AutoBuild   | 滚动更新版，适合测试反馈，可能存在缺陷。 | [AutoBuild](https://github.com/clash-verge-rev/clash-verge-rev/releases/tag/autobuild) |

#### 安装说明和常见问题，请到 [文档页](https://clash-verge-rev.github.io/) 查看

### TG 频道: [@clash_verge_rev](https://t.me/clash_verge_re)

---

## Promotion

### ✈️ [AI云边 -- 全新架构机场 ClaudeBorder](https://cruise.54678999.xyz/#/register?code=58q5UJZc)

🔥热销中使用本链接注册即送 **3 天免费试用**，每日 **1GB 流量**：👉 [点此注册](https://cruise.54678999.xyz/#/register?code=58q5UJZc)

#### AI云边 -- 全新架构机场。

- 💻 多次**技术迭代后**全新亮相。
- 🗺 全**高速稳定**正价节点。
- 🌏 **海外团队**，不跑路
- 🚀 线路**冗余**设计，**自动化运维**对抗各类封锁
- 👨‍🦲 团队架构师为**大厂**网络架构师
- 💰 极致**稳定**，亲民价**价格**
- 🌐 全面支持**流媒体及各AI访问**
- 🙋 7*12小时真人客服。解决您的各类问题。

🌐 官网：👉 [https://www.claudeborder.com](https://cruise.54678999.xyz/#/register?code=58q5UJZc)

### 🤖 [GPTKefu —— 与 Crisp 深度整合的 AI 智能客服平台](https://gptkefu.com)

- 🧠 深度理解完整对话上下文 + 图片识别，自动给出专业、精准的回复，告别机械式客服。
- ♾️ **不限回答数量**，无额度焦虑，区别于其他按条计费的 AI 客服产品。
- 💬 售前咨询、售后服务、复杂问题解答，全场景轻松覆盖，真实用户案例已验证效果。
- ⚡ 3 分钟极速接入，零门槛上手，即刻提升客服效率与客户满意度。
- 🎁 高级套餐免费试用 14 天，先体验后付费：👉 [立即试用](https://gptkefu.com)
- 📢 智能客服TG 频道：[@crisp_ai](https://t.me/crisp_ai)

### ⚡️ [Anyuse —— 给 AI Agent 一站打通海内外搜索、社媒追踪与多模态 API](https://anyuse.app/?utm_source=clash-verge-rev)

> 翻出去用 AI，网络只是第一步——更烦的是每个海外工具都要单独注册、过风控、绑外币卡、买包月订阅。用一个 Anyuse 账号，把这些外部能力一次接进你的 Agent。

- 📡 **海内外社媒追踪与内容读取**：免养号、免折腾反爬，直接追踪 **X (Twitter)、YouTube、TikTok、Instagram** 及 **小红书、抖音、公众号** 的账号动态、帖子、评论与热点趋势。
- 🌐 **实时联网搜索与网页抓取**：聚合 **Google、Exa、Tavily、Firecrawl、Jina** 等搜索与网页解析能力（能力目录持续更新），让 AI 随时拿到一手公开信息。
- 🎨 **主流生图 / 生视频 / 多模态统一调用**：一个入口调用 **GPT Image、Flux、Seedream、Kling、Seedance** 等多模态模型，以及语音合成/转写、文档转换与 OCR，不用到处开会员。
- 🔌 **原生支持 MCP / CLI / HTTP API**：一条配置直连 **Claude Code、Codex、Cursor、Claude.ai、Cherry Studio、OpenClaw** 等主流客户端，也支持 @anyuse/cli 与标准 API 接入脚本。
- 💳 **支持支付宝 / 微信充值，按次付费不囤月费**：告别外币卡门槛和一堆闲置订阅，一个余额池用多少扣多少；调用前先报价，支持单次预算与 API Key 消费上限，不怕 Agent 刷爆额度。
- 🎁 **新用户注册并验证邮箱即送 $1 免费体验额度**，先跑通再充值：👉 [立即体验 Anyuse](https://anyuse.app/?utm_source=clash-verge-rev)

---

## Features

- 基于性能强劲的 Rust 和 Tauri 2 框架
- 内置[Clash.Meta(mihomo)](https://github.com/MetaCubeX/mihomo)内核，并支持切换 `Alpha` 版本内核。
- 简洁美观的用户界面，支持自定义主题颜色、代理组/托盘图标以及 `CSS Injection`。
- 配置文件管理和增强（Merge 和 Script），配置文件语法提示。
- 系统代理和守卫、`TUN(虚拟网卡)` 模式。
- 可视化节点和规则编辑
- WebDav 配置备份和同步

### FAQ

Refer to [Doc FAQ Page](https://clash-verge-rev.github.io/faq/windows.html)

### Donation

[捐助Clash Verge Rev的开发](https://github.com/sponsors/clash-verge-rev)

## Development

See [CONTRIBUTING.md](./CONTRIBUTING.md) for more details.

To run the development server, execute the following commands after all prerequisites for **Tauri** are installed:

```shell
pnpm i
pnpm run prebuild
pnpm dev
```

`pnpm dev` runs the desktop app in debug mode against the single Service
channel: an installed service is reused, and an uninstalled one keeps the app
in Sidecar mode. Debug sessions keep their profiles and settings in the
isolated `.dev` application data directory.

## Contributions

Issue and PR welcome!

## Acknowledgement

Clash Verge rev was based on or inspired by these projects and so on:

- [zzzgydi/clash-verge](https://github.com/zzzgydi/clash-verge): A Clash GUI based on tauri. Supports Windows, macOS and Linux.
- [tauri-apps/tauri](https://github.com/tauri-apps/tauri): Build smaller, faster, and more secure desktop applications with a web frontend.
- [Dreamacro/clash](https://github.com/Dreamacro/clash): A rule-based tunnel in Go.
- [MetaCubeX/mihomo](https://github.com/MetaCubeX/mihomo): A rule-based tunnel in Go.
- [Fndroid/clash_for_windows_pkg](https://github.com/Fndroid/clash_for_windows_pkg): A Windows/macOS GUI based on Clash.
- [vitejs/vite](https://github.com/vitejs/vite): Next generation frontend tooling. It's fast!

## Privacy

Clash Verge Rev 不收集任何用户数据，配置与日志仅保存在本地。详见[隐私政策](./PRIVACY.md)。

Clash Verge Rev does not collect any user data; configuration and logs stay on
your own device. See the [Privacy Policy](./PRIVACY.md) for details.

## License

GPL-3.0 License. See [License here](./LICENSE) for details.
