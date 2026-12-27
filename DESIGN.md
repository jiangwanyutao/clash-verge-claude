# DESIGN.md — Claude Route (`clash-verge-claude`) UI/UX Redesign Specification

> **Status**: Final Approved (`v16`) · 2026-12-27  
> **Target Repository**: `clash-verge-claude`

---

## 1. Visual Direction & Design Philosophy

- **Aesthetic World**: **Refined Native macOS Vibrancy + Airy Desktop Bento** (inspired by FlClash's crisp surface layering and Bloom start/pause control, tailored to Claude Route's product truth).
- **Surface Discipline**:
  - **Sidebar**: Translucent macOS vibrancy (`backdrop-filter: blur(42px) saturate(185%)`) with hairline inner rim and soft rounded active pill + 3px left primary indicator bar.
  - **Main Canvas**: Clean, solid neutral pearl-grey (`#eef0f5` light / `#121110` dark) carrying elevated pure white / warm obsidian cards (`22px–24px` continuous radius, feather-light tonal shadow, zero heavy borders, zero murky full-page glassmorphism).
  - **Quiet Ambient Accent**: Subtle, low-saturation organic corner cloud accent on Status Hero and Real-Time Traffic card (echoing without competing for attention).
- **Hard Craft Redlines**:
  - **Zero native browser scrollbars**: All scrollable containers use a custom `5px` overlay-style translucent scrollbar thumb (transparent at rest, soft reveal on hover, transparent track).
  - **Zero native browser popups**: Replace every `<select>`, `alert`, `confirm`, `prompt` with custom macOS floating Popovers (custom MUI Popover / Menu without OS native menu chrome), in-window Dialogs, and in-window HUD Toast notifications.
  - **Zero dead voids**: Never stretch sparse cards with `justify-content: space-between`; use balanced vertical column stacks (e.g., Settings 2-column independent stack) and fill-height proportional rows on Home.
  - **Self-explanatory UI**: Keep UI copy crisp and scannable; avoid multi-line explanatory prose except brief tooltips on genuinely complex constraints (locked Rule mode, Claude block-when-off).
  - **100% Functional Parity**: Every existing page, action, modal, brand asset, and sidebar status readout in `clash-verge-claude` MUST be preserved.

---

## 2. Color & Surface Token System

### Light Theme (Ice Blue)
| Token | Value | Usage |
|---|---|---|
| `--fc-sidebar` | `rgba(235, 238, 245, 0.68)` | Translucent vibrancy sidebar |
| `--fc-canvas` | `#eef0f5` | Main content canvas |
| `--fc-card` | `#ffffff` | Primary Bento cards |
| `--fc-block` | `#f2f4f8` | Nested soft tonal pills / rows / controls |
| `--fc-block-hover` | `#e8ecf3` | Tonal hover surface |
| `--fc-line` | `rgba(15, 23, 42, 0.065)` | Hairline dividers & subtle borders |
| `--fc-fg` | `#141821` | Primary text (WCAG AAA on white) |
| `--fc-sub` | `#586274` | Secondary labels (WCAG AA >= 5.8:1) |
| `--fc-primary` | `#156cf6` | Primary action / Download wave / Active state |
| `--fc-primary-deep` | `#0e58d2` | Primary text on soft tinted surfaces (>= 5.6:1) |
| `--fc-primary-soft` | `#e5f0ff` | Selected pill / active highlight background |
| `--fc-cookie` | `#dfeeff` | Subtle organic corner backdrop tint |
| `--fc-ok` / `--fc-ok-soft` | `#0e7c47` / `#dcf5e7` | Connected / Active / Good latency |
| `--fc-warn` / `--fc-warn-soft` | `#945206` / `#fdf0d5` | High latency / Warning / Blocked |
| `--fc-bad` / `--fc-bad-soft` | `#c02020` / `#fee2e2` | Unreachable / Error / Destructive |
| `--fc-scroll-thumb` | `rgba(15, 23, 42, 0.16)` | Hover-reveal custom scrollbar thumb |

### Dark Theme (Warm Obsidian & Amber)
| Token | Value | Usage |
|---|---|---|
| `--fc-sidebar` | `rgba(26, 24, 22, 0.72)` | Translucent dark vibrancy sidebar |
| `--fc-canvas` | `#121110` | Main dark canvas |
| `--fc-card` | `#1d1b18` | Elevated dark surface cards |
| `--fc-block` | `#282420` | Nested soft tonal controls |
| `--fc-block-hover` | `#322d27` | Dark hover state |
| `--fc-line` | `rgba(255, 255, 255, 0.075)` | Subtle hairline divider |
| `--fc-fg` | `#f5f2ed` | Primary warm white text |
| `--fc-sub` | `#a69e94` | Secondary warm muted text |
| `--fc-primary` | `#f59436` | Warm amber primary accent & active state |
| `--fc-primary-soft` | `rgba(245, 148, 54, 0.18)` | Active pill tint |
| `--fc-cookie` | `rgba(245, 148, 54, 0.12)` | Subtle warm corner accent |
| `--fc-ok` / `--fc-ok-soft` | `#3ad98b` / `rgba(58, 217, 139, 0.16)` | Active / Connected |
| `--fc-warn` / `--fc-warn-soft` | `#f6c04c` / `rgba(246, 192, 76, 0.18)` | Warning / High latency |
| `--fc-bad` / `--fc-bad-soft` | `#f87171` / `rgba(248, 113, 113, 0.16)` | Unreachable / Error |
| `--fc-scroll-thumb` | `rgba(255, 255, 255, 0.16)` | Hover-reveal dark scrollbar thumb |

---

## 3. Window Geometry & Responsive Breakpoints

- **Default Window Size** (`src-tauri/src/utils/resolve/window.rs`): **`940 × 700`** (keep as default).
- **Minimal Window Size**: **`520 × 520`**.
- **Container Query Rules**:
  - **`@container win (max-width: 720px)`**: Sidebar auto-collapses to `68px` (keeping icon + short label under each nav icon, NEVER icon-only; bottom status switches to 4-pill semantic icon stack).
  - **`@container pane (max-width: 640px)`**: Main canvas reflows 2-column Bento rows to 1-column stack, 3-column rows to 2-column, and releases Home fill-height so narrowed views scroll naturally.
  - **`@container pane (max-width: 520px)`**: Compact desktop window mode — all multi-column grids (including `home-row-3`, `settings-cols`, `rt-topo-strip`) stack cleanly into 1 column with `min-width: 0` and ellipsis truncation; table non-essential columns hide cleanly (`Connections` hides chain column).
- **Default `940 × 700` Home Zero-Scroll Fit**:
  - Titlebar height: `44px`; `.page-scroll` padding: `2px 16px 14px`.
  - Home uses `min-height: 100%; display: flex; flex-direction: column; gap: 11px;` with proportional rows: Row 1 (`flex: 1.12`), Row 2 (`flex: 1`), Row 3 (`flex: 0.94`) — **all 3 rows fill the exact `940 × 700` window cleanly to the bottom edge with zero vertical scrollbar and zero empty bottom void**.

---

## 4. Sidebar & Brand Assets Specification

- **Brand Logo**: Reuse original Cat SVG (`icon_light/dark.svg`) + `Claude Route` title.
- **Navigation (9 Items)**: 首页 (`home`), 代理 (`proxies`), 专用分流 (`routing`), 订阅 (`profiles`), 连接 (`connections`), 规则 (`rules`), 日志 (`logs`), 解锁 (`unlock`), 设置 (`settings`).
- **Icon System**:
  - **Default**: Clean monochrome Lucide linear icons (`stroke-width: 2`, subtle `scale(1.08)` micro-hover, active icon tinted `--fc-primary`).
  - **Optional Toggle** (inside Settings → 界面布局设置): Switchable with original colorful gradient circular icons.
  - **Region Badges**: Structured 2-letter tonal badges (`JP`, `HK`, `US`, `SG`, `TW`, `DE`) — no emoji flags.
- **Official Antigravity Brand Icon** (replaces erroneous Google `G` mark across Sidebar, Home, and Routing):
  - Source: `https://antigravity.google/favicon.svg` (`#3186FF` base brand color):
  ```svg
  <svg viewBox="11 16 90 82" fill="currentColor">
    <path d="M89.6992 93.695C94.3659 97.195 101.366 94.8617 94.9492 88.445C75.6992 69.7783 79.7825 18.445 55.8659 18.445C31.9492 18.445 36.0325 69.7783 16.7825 88.445C9.78251 95.445 17.3658 97.195 22.0325 93.695C40.1159 81.445 38.9492 59.8617 55.8659 59.8617C72.7825 59.8617 71.6159 81.445 89.6992 93.695Z"/>
  </svg>
  ```
- **Sidebar Footer (`LayoutTraffic` Full Parity)**:
  - **Expanded Mode**: Frosted inner card showing `实时流量` + live status dot (`已连接`/`已暂停`), interactive mini dual-wave traffic canvas (`28px`), `↑` / `↓` speed + `内存` usage, hairline divider, and the 3 AI dedicated routing channels (`Claude`, `Codex`, `Antigravity`) with brand icon, status dot, name, and live speed/blocked status.
  - **Collapsed Mode (`68–72px`)**: Compacts into **4 clean rounded icon pills (`38×21px`)** stacked inside the frosted card (Realtime Traffic Pulse icon + Claude + Codex + Antigravity) using **3 semantic states** (hover Tooltip shows live speed / chain latency):
    - **Green (`--fc-ok` on `--fc-ok-soft`)**: Active & connected
    - **Grey (`--fc-sub` on `--fc-nav-active`)**: Inactive / paused / disabled
    - **Red (`--fc-bad` on `--fc-bad-soft`)**: Unreachable / error / blocked (e.g. Claude off)

---

## 5. Page-by-Page Architecture (All 9 Pages × 100% Source Feature Parity)

### 5.1 Home (`src/pages/home.tsx`) — Fused 3-Row Bento
- **Row 1 (`1.08fr : 1fr`)**:
  1. **Unified Status + Route Switcher + Takeover Hero** (merges `CurrentProxyCard` + `ProxyTunCard` + `ClashModeCard`):
     - Top: Takeover status pill (`● 系统代理已接管` / `○ 已暂停`) + live uptime + link to Proxies + **12-petal Scalloped Bloom Start/Pause button**.
     - Mid: Country scallop badge (`JP`), active node title, protocol tags (`VLESS Reality`, `UDP`, `TFO`), live latency pill.
     - Route Switcher Row: Custom floating popover triggers for **策略组** + **出口线路** + `测速` & `默认/延迟/名称` 3-way sort.
     - Bottom Takeover Bar: Unified `[● 系统代理] [○ TUN 模式]` pill segment + `🔒 规则模式` locked indicator (with tooltip explaining Rule mode lock for AI routing).
  2. **Merged Airy Real-Time Traffic Card** (replaces dual small cards + `EnhancedTrafficStats`):
     - Pure white card + quiet organic top-right corner blob + `波浪图 / 柱状图` toggle pill.
     - Open dual-column metrics: `↓ 下载` (speed, total, peak) + `↑ 上传` (speed, total, peak).
     - Metadata pills: clickable `活跃连接` (jumps to Connections) + `内存占用`.
     - Full-bleed bottom canvas (`82px` height): **independent Catmull-Rom cubic Bezier flowing waves** for Download (`--fc-primary`) and Upload (`#38bdf8` light / `#fbbf24` dark), click card to toggle smooth wave ↔ rounded bar spectrum.
- **Row 2 (`1fr : 1fr`)**:
  1. **AI Dedicated Routing Card (`DedicatedRoutingCard`)**: `全检` + 3 rows (`Claude`, `Codex`, `Antigravity` with real brand SVGs), 2-hop chain summary, latency pill, per-row `检测` button.
  2. **Full Subscription Profile Card (`HomeProfileCard`)**: Active subscription name + remaining days badge + refresh / edit / profiles jump icons, 3-cell metadata strip (`订阅来源` / clickable `更新时间` / `到期时间`), used/total quota + node count + wavy progress bar.
- **Row 3 (`1fr : 1fr : 1fr`)**:
  1. **Website Test (`TestCard`)**: Refresh all + `+` Add Site modal + full-height 2×2 tile grid (`Apple`, `GitHub`, `Google`, `YouTube` with real SVGs + signal bars + tap-to-retest).
  2. **Exit IP (`IpInfoCard`)**: Eye privacy toggle + refresh spin + country tag + IP + `ASN`/`城市`/`运营商` chips + `自动刷新` toggle pill + timezone.
  3. **Core & System 2-Tab Card** (merges `ClashInfoCard` + `SystemInfoCard`): `内核信息 | 系统信息` mini segmented switch + Restart Core button + Settings jump; Core tab shows Mihomo version, proxy address, mixed port, rule count; System tab shows OS, interactive Auto-Launch toggle, service mode pill, and Check Update trigger.

### 5.2 Proxies (`src/pages/proxies.tsx`)
- Group tabs, `代理集合` modal, `🔒 规则` lock chip, `链式代理` toggle (with confirmation dialog + active multi-hop topology bar).
- Toolbar: search input, 3-state sort, `隐藏超时` toggle, `定位当前` scroll+highlight, `一键测速`.
- Responsive 3→2→1 column node card grid with country badge, latency pill (or `超时`), protocol; selecting a node syncs Home Hero, Exit IP, and Unlock exit hint.

### 5.3 Dedicated Routing (`src/pages/routing.tsx` + `claude-routing-panel.tsx`)
- 2-column responsive full service cards for `Claude`, `Codex`, `Antigravity` with real brand icons, status badge (`保护中` / Claude off → orange `已阻断` / others off → `跟随订阅`), enable switch, traffic + connection count, latency pill, 3-hop topology strip (`入口 → 前置中转 → 固定落地`), **custom popover exit selector**, `检测链路`, and full modals: `设置中转`, `配置出口` (订阅快照 / 手动添加出口 VLESS/SOCKS5/HTTP), `分流规则` (with `恢复内置默认`).

### 5.4 Profiles (`src/pages/profiles.tsx`)
- Top import bar: URL input (supports drag-drop `.yaml`), `粘贴`, `导入`, `新建`, `全部更新`, `批量管理` (toggles checkboxes on cards), `运行时配置` (read-only YAML viewer).
- 3→2→1 column profile cards with active border ring, source/relay tags, wavy progress bar, quota/expiry, refresh/edit/override actions.
- Bottom `全局扩展增强` bar: `全局 Merge`, `全局 Script`, `重新激活配置`.

### 5.5 Connections (`src/pages/connections.tsx`)
- `活跃 / 已关闭` tabs with live counters, total ↓/↑ stats, `表格视图 / 列表视图` toggle, `全部断开`.
- Toolbar: custom popover Sort (`按时间/按下载/按上传`) & Protocol (`全部/TCP/UDP`) + live search.
- Clicking any row opens in-window `连接详情` modal with full metadata + single-connection disconnect.

### 5.6 Rules (`src/pages/rules.tsx`)
- Top 3-pill `RoutingTraffic` AI summary strip (`Claude-Verge`, `Codex-Verge`, `Antigravity`).
- Search input + `全部 / AI 分流 / GeoSite` filter tabs + `规则集合` modal button.
- Indexed rules list (`#`, `类型`, `匹配项`, `策略`).

### 5.7 Logs (`src/pages/logs.tsx`)
- Level filter tabs (`ALL / INFO / WARN / ERR / DEBUG`), `暂停/继续`, `倒序/正序`, `清空`, live search, and clean monospace log list with color-coded level pills.

### 5.8 Unlock (`src/pages/unlock.tsx`)
- Summary pill (`X / N 已解锁`), `全部检测` button.
- 3→2→1 column clean tonal cards (zero 4px left-stripe borders) with service name, status pill, 2-letter region badge, timestamp, and per-card `重测`.

### 5.9 Settings (`src/pages/settings.tsx` + `src/components/setting/*`) — 100% 36-Item Full Parity
- Top bar: Live `SettingsSearch` filtering all rows & dialogs + action icons.
- **Balanced 2-Column Independent Vertical Stack (`.settings-cols`)** — zero stretched white voids:
  - **Left Column**:
    1. `系统设置` (`SettingSystem`): TUN 模式 (+ ⚙️ TUN 配置弹窗), 系统代理 (+ ⚙️ 守卫/PAC/绕过弹窗), 开机自启, 静默启动.
    2. `Clash 内核设置` (`SettingClash`): 允许局域网 (+ 网卡 IP 弹窗), DNS 覆写 (+ ⚙️ DNS 覆写弹窗), IPv6, 统一延迟, 日志等级, 端口配置, 外部控制 (+ ⚙️ CORS), Web UI, Clash 内核, 更新 GeoData, 隧道配置 Tunnels.
  - **Right Column**:
    3. `界面与基础设置` (`SettingVergeBasic`): 语言, 主题模式 (`浅色/深色/系统`), 托盘点击事件, 复制环境变量类型 (+ 一键复制), 启动默认页, 启动脚本 (`浏览`/`清除`), 主题设置, 界面布局设置 (含极简单色/原版彩色图标、折叠侧栏、流量图、内存、托盘网速), 杂项设置, 热键设置.
    4. `高级与维护` (`SettingVergeAdvanced`): 备份设置, 运行时配置, 打开配置目录, 打开内核目录, 打开日志目录, 检查更新, 打开开发者工具, 轻量模式设置, 退出应用, 导出诊断信息, 应用版本 (一键复制).

---

## 6. Motion & Implementation Hygiene

- **Transitions**: `140ms–220ms cubic-bezier(0.16, 1, 0.3, 1)` on sidebar collapse, popover pop-in, switch thumbs, and Bloom button rotation. Respect `@media (prefers-reduced-motion: reduce)`.
- **Typography**: System UI (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC"`) + monospace (`SF Mono, ui-monospace`) + `font-variant-numeric: tabular-nums` on every numeric metric.
- **Verification**:
  1. TypeScript check (`pnpm typecheck` / `tsrs -p . --noEmit`) and production frontend build (`pnpm web:build`) must pass cleanly.
  2. Visual check at **`940 × 700`** (Home fills 100% with **0px vertical overflow**), **`760 × 700`**, and **`540 × 700`** (collapsed sidebar shows 4 semantic green/grey/red icon pills cleanly) across both Light and Dark themes.
  3. Confirm zero native scrollbars and zero native `<select>` popups / `alert()` calls remain in any modified view.
