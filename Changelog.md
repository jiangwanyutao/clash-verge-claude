<!-- Release-notes skeleton. Entries accumulate in ./Changelog.md as PRs land;
     before publishing a release, distill them:
     - user-visible changes only — no dev tooling, CI fixes, or refactors whose
       effect is already covered by another entry
     - describe outcomes, not internals: no internal module names, IPC or
       protocol details, or implementation mechanics — write what the user
       observes, not how the code achieves it
     - one line per theme: merge entries that share a root cause
     - each entry fits a single readable line (about 60 CJK characters); if it
       overflows, it is packing multiple themes or detail that belongs in the
       linked issue/PR — split it or drop the detail
     - line grammar: open with a verb (修复/新增/优化), with the platform
       first (Windows/macOS/Linux) when the change is platform-specific;
       merge sub-symptoms as 主题：症状、症状; full-width punctuation,
       「」 for UI labels, backticks for config keys and commands
     - omit the redundant suffix 「的问题」; end with the concrete symptom
       or outcome instead
     - platform entries sit under their platform heading (bold, emoji
       prefixed, ordered Windows/macOS/Linux, combined for pairs like
       macOS/Linux) at the end of their section;
       scripts-workflow/group_platforms.sh regroups, --check verifies
     HTML comments are stripped by the update dialog's sanitizer and hidden on
     GitHub, so they never reach users. -->
## v2.10.0

- **合并上游 Clash Verge Rev v2.6.0 的修复与新功能**

<details>
<summary><strong> 🐞 修复问题 </strong></summary>

- 修复开启 TUN 模式后实际未生效，流量仍未经过虚拟网卡
- 修复订阅的规则、代理组、节点编辑器快速连续操作时条目可能重复或错位
- 修复订阅切换期间离开页面后，最后选择的订阅可能未生效
- 修复订阅响应过大导致内存占用过高，限制单次下载为 4 MiB
- 修复服务端文件名无效时导入的订阅名称为空
- 修复订阅中未加引号的 REALITY `short-id` 被误读为数字，导致订阅无法启用
- 修复窗口较窄时，首页「当前节点」卡片中过长的节点名把延迟标签挤出卡片
- 修复断开链式代理时清空已选节点，导致再次连接需要重新选择
- 修复「连接」页表格排序时表头换行、标题位置跳动
- 修复「TUN 设置」未手动保存时，界面显示的默认 MTU 1500 未生效
- 修复使用本地代理认证时首页 IP 信息显示直连地址或报错

**🖥️ Windows**

- 修复 Windows 普通用户因权限不足无法开启「开机自启」

**🍎 macOS**

- 修复 macOS TUN 模式下原有 DNS 被清除、关闭后 DNS 未恢复
- 修复 macOS 断网时误报代理已回退直连，恢复联网后自动重试系统代理

**🐧 Linux**

- 修复 Linux OpenRC 环境下服务安装失败
- 修复 Linux 左键点击托盘图标时无法唤回主窗口

</details>

<details>
<summary><strong> ✨ 新增功能 </strong></summary>

- 新增设置页搜索，可直接定位到具体设置项
- 新增首页「Clash 信息」卡片的重启内核按钮
- 新增连接页面按网络协议（TCP/UDP）筛选连接
- 新增从连接详情设置域名、进程或源／目标 IP 规则
- 新增越南语界面

</details>

<details>
<summary><strong> 🚀 优化改进 </strong></summary>

- 优化连接、规则和日志筛选：切换页面后保留过滤条件
- 优化延迟测试：节点超时后自动重测一次再显示结果，减少网络波动造成的误报
- 优化首页「当前节点」卡片：按规则指向的代理组逐级显示和切换实际生效的节点

</details>

## v2.9.1

<details>
<summary><strong> 🐞 修复问题 </strong></summary>

- 修复打开原版 Clash Verge 后，Claude Route 的系统代理被误判为被抢占而自动关闭
- 修复左下角专用分流网速达到 MB/s 时换行显示

</details>

## v2.9.0

<details>
<summary><strong> 🐞 修复问题 </strong></summary>

- 修复 Windows 以管理员身份运行时无法开启 TUN 模式

</details>

<details>
<summary><strong> ✨ 新增功能 </strong></summary>

- 新增 Claude Route 系统服务：安装后无需管理员身份即可开启 TUN 模式，与原版 Clash Verge 服务互不影响

</details>

<details>
<summary><strong> 🚀 优化改进 </strong></summary>

- 优化专用分流「中转」：一键检测进行中也能选择节点并保存

</details>

## v2.8.0

<details>
<summary><strong> ✨ 新增功能 </strong></summary>

- 新增 Antigravity 专用分流：Antigravity CLI 的请求走单独设置的出口，出口不可用时直接拦截，不换用其他节点

</details>

## v2.7.1

<details>
<summary><strong> 🚀 优化改进 </strong></summary>

- 优化玻璃界面：卡片恢复阴影与高光，菜单、对话框边框改为半透明，滚动条轨道透明
- 优化订阅卡片、右键菜单、对话框与侧边栏的间距和字号，右键菜单新增图标
- 优化英文与数字字体，改用内置 Geist 字体
- 优化订阅卡片流量进度条：用量超过 70% 显示橙色，用满显示红色
- 优化键盘操作：重新显示焦点框

</details>

## v2.7.0

<details>
<summary><strong> ✨ 新增功能 </strong></summary>

- 新增订阅「中转…」：任意订阅可选另一订阅的节点作为中转，一键检测可用节点，出口仍是本订阅

</details>

## v2.6.0

<details>
<summary><strong> ✨ 新增功能 </strong></summary>

- 专用分流「中转」新增「订阅中的同一出口也走此中转」：切换到包含同一台服务器的订阅后，该节点也经所选中转连接

</details>

## v2.5.25

<details>
<summary><strong> 🐞 修复问题 </strong></summary>

- 无法直连 GitHub 时检查更新失败：改为先经镜像获取更新信息

</details>

## v2.5.24

<details>
<summary><strong> 🚀 优化改进 </strong></summary>

- 专用分流卡片：醒目显示当前状态和「本机 → 中转 → 出口」链路，检测后标出出问题的一段
- 选择中转节点时支持「一键检测」经中转到出口的耗时，按快慢排序

</details>

## v2.5.23

<details>
<summary><strong> 🐞 修复问题 </strong></summary>

- 首页「专用分流状态」卡片在小窗口下「检测」按钮被挤成竖排

</details>

<details>
<summary><strong> ✨ 新增功能 </strong></summary>

- 专用分流新增「中转」：出口可从任意订阅选择中转节点链式连接，支持测试连通性、重新同步和改回直连

</details>

## v2.5.22

<details>
<summary><strong> 🚀 优化改进 </strong></summary>

- 应用内的使用手册和帮助链接改为打开 Claude Route 的说明文档，移除 Telegram 按钮
- **🪟 Windows**
  - 系统代理被其他程序更改或关闭（如原版 Clash Verge 退出时）后，会弹出通知并同步关闭本应用的系统代理开关

</details>

## v2.5.21

<details>
<summary><strong> ✨ 新增功能 </strong></summary>

- 开启系统代理时，若系统代理正由其他程序（如原版 Clash Verge）使用，会先弹窗确认
- DNS 覆写开关旁新增防泄露说明
- 专用分流相关界面支持多语言

</details>

<details>
<summary><strong> 🚀 优化改进 </strong></summary>

- 仅支持规则模式：全局和直连模式会绕过 Claude 的专用分流与拦截，已在首页、代理页和托盘中停用，原先处于这两种模式的会自动改回规则模式
- Claude 专用分流关闭时，首页、侧栏和专用分流页显示“已拦截”
- 首页专用分流卡片移除无法使用的出口 IP 项
- 首页使用手册改为打开 Claude Route 说明

</details>

<details>
<summary><strong> 🐞 修复问题 </strong></summary>

- 修复专用分流页关闭 Claude 时仍提示“跟随当前订阅规则”
- 订阅中未加引号的 REALITY short-id（如 1234e123）不再被误解析为数字

</details>

## v2.5.20

<details>
<summary><strong> 🚀 优化改进 </strong></summary>

- 发布页面和软件内检查更新显示当前版本的更新日志

</details>

<details>
<summary><strong> 🐞 修复问题 </strong></summary>

- 首页 IP 信息改为经当前代理端口查询，不再暴露本机真实 IP
- 订阅等文本响应限制在 4 MiB，避免异常响应耗尽内存
- 修复恢复备份时可能与其他配置修改互相覆盖

</details>

## v2.5.19

<details>
<summary><strong> ✨ 新增功能 </strong></summary>

- 默认防止 DNS 泄露：非国内域名改用境外加密 DNS 并经代理查询，订阅节点解析方式保持不变
- Claude 专用分流关闭或未配置时，拦截所有 Claude 请求，不再经订阅节点或直连发出
- 专用出口可以从任意订阅中选择节点，不再局限于当前订阅
- 未设置背景时显示内置玻璃壁纸
- 侧栏 Claude、Codex 专用分流显示品牌图标

</details>

<details>
<summary><strong> 🚀 优化改进 </strong></summary>

- 全局图标统一为细线条风格，导航图标重新选型并左对齐
- 首页在默认窗口下恢复三列排布，卡片内容不再挤压
- 侧栏固定宽度，减少导航文字后的空白
- 侧栏连接状态呼吸灯缩小光晕、加大圆点
- 使用系统标题栏时，窗口外壳不再重复圆角和边框

</details>

<details>
<summary><strong> 🐞 修复问题 </strong></summary>

- 修复首页“当前节点”未测速时图标只显示一个圆点

</details>

## v2.5.18

<details>
<summary><strong> 🐞 修复问题 </strong></summary>

- 修复默认窗口下侧栏导航被流量卡片挤出可视区，流量与 Claude、Codex 专用流量合并为一张卡片
- 侧栏加宽，窄窗口自动收起为图标栏
- 修复首页卡片在侧栏展开时排列过挤、文字溢出

</details>

## v2.5.17

<details>
<summary><strong> 🐞 修复问题 </strong></summary>

- 修复侧栏流量卡片宽度不足，优化窄窗口下的侧栏展示

</details>

## v2.5.16

<details>
<summary><strong> 🚀 优化改进 </strong></summary>

- 优化首页卡片窄屏排列，调整侧栏流量卡片布局并允许出口信息换行

</details>

## v2.5.15

<details>
<summary><strong> ✨ 新增功能 </strong></summary>

- 新增 Claude 专用分流开关和出口选择，新增或切换订阅后保留配置
- 新增运行配置导入，关闭专用分流后跟随当前订阅规则
- 优化应用名称为「Claude Route」，统一窗口、托盘与安装包名称

**🖥️ Windows**

- Windows：新增独立安装与数据目录，可与原版共存，首版暂不支持 TUN
- Windows：首次启动自动读取原版远程订阅，后续独立管理
- Windows：修复启动时覆盖原版导入协议关联的问题

</details>

## v2.5.10
## v2.6.0

- **Mihomo 内核升级至 v1.19.35**

<details>
<summary><strong> 🐞 修复问题 </strong></summary>

- 修复「外部控制器」复制成功的提示一闪而过
- 修复订阅的规则、代理组、节点编辑器快速连续操作时条目可能重复或错位
- 修复订阅切换期间离开页面后，最后选择的订阅可能未生效
- 修复检测更新后又发布新版时，应用内更新失败
- 修复关闭「自动检查更新」后，手动检查更新时弹窗空白
- 修复订阅响应过大导致内存占用过高，限制单次下载为 4 MiB
- 修复服务端文件名无效时导入的订阅名称为空
- 修复全局模式默认停在 `DIRECT` 或 `REJECT` 导致流量未经代理，现自动切换到第一个策略组
- 修复订阅中未加引号的 REALITY `short-id`（如 `1234e123`）被误读为数字，导致订阅无法启用
- 修复订阅中唯一的代理组名为 `GLOBAL` 或没有代理组时，规则模式下代理页面显示「未获取到代理信息」
- 修复窗口较窄时，首页「当前节点」卡片中过长的节点名把延迟标签挤出卡片
- 修复断开链式代理时清空已选节点，导致再次连接需要重新选择
- 修复「连接」页表格排序时表头换行、标题位置跳动
- 修复「TUN 设置」未手动保存时，界面显示的默认 MTU 1500 未生效
- 修复连接详情较窄时操作按钮偏离右侧
- 修复「链式代理」节点列表按名称排序，未保持订阅中的节点顺序
- 修复规则模式下 Muse AI 解锁检测显示错误的出口地区
- 修复使用系统代理或本地代理认证时首页 IP 信息显示直连地址或报错
- 修复打开「链式代理」时自动对全部节点发起延迟测试
- 修复启动后「代理」页偶尔未选中任何代理模式
- 修复侧边栏彩色图标遮挡较长的导航文字

**🖥️ Windows**

- 修复 Windows 普通用户因权限不足无法开启「开机自启」

**🍎 macOS**

- 修复 macOS TUN 模式下原有 DNS 被清除、关闭后 DNS 未恢复及联网后设置未生效
- 修复 macOS 断网时误报代理已回退直连，恢复联网后自动重试系统代理
- 修复 macOS 切换主题后标题栏保留原有深浅色
- 修复 macOS 开启「系统代理守卫」后，代理配置未变化时仍频繁写入磁盘

**🐧 Linux**

- 修复 Linux OpenRC 环境下服务安装失败
- 修复 Linux 左键点击托盘图标时无法唤回主窗口

</details>

<details>
<summary><strong> ✨ 新增功能 </strong></summary>

- 新增连接页面按网络协议（TCP/UDP）筛选连接
- 新增从连接详情设置域名、进程或源／目标 IP 规则，支持识别主域、匹配子域、自定义 IP 网段及修改已有规则
- 新增规则模式下在规则流量未经过的代理组选节点时，自动将首个包含该组的 `select` 代理组切换到该组，可在「杂项设置」关闭

</details>

<details>
<summary><strong> 🚀 优化改进 </strong></summary>

- 优化设置页打开时的开销：布局设置弹窗首次打开时才加载图标
- 优化连接、规则和日志筛选：切换页面后保留过滤条件
- 优化全局模式代理列表：仅显示 `GLOBAL` 节点，选中其中的策略组时才显示该组
- 优化设置页开关和选项所在行的鼠标悬停高亮，便于对应说明与控件
- 优化首页「当前节点」卡片：按规则指向的代理组逐级显示和切换实际生效的节点，选中后下拉菜单自动收起
- 优化延迟测试：节点超时后自动重测一次再显示结果，减少网络波动造成的误报

**🖥️ Windows**

- 优化 Windows 升级安装时自动重装已安装的服务并保留启停设置，重装失败时提示

**🍎 macOS**

- 优化 macOS TUN 模式的系统 DNS，增加阿里和 Cloudflare 地址

</details>
