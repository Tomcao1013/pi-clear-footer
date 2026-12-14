# pi-clear-footer

[更新日志](CHANGELOG.md) · [交互式配色预览](preview.html)（下载后用浏览器打开）

为 Pi Coding Agent 提供紧凑的自适应页脚。页脚不绘制背景，沿用终端底色，不修改 Pi 全局主题。一个 Pi 包包含页脚和配额适配器，无需手动复制配置、编译或另装用量插件。

```text
 ~/work/project                           openai-codex/model  ◆ MED
 ───────────────────────────────────────────────────────────────────
 CTX  ████░░░░░░░░░░░░░░░░   18.5%  50.3K/272K
 LIM  ████████████████░░░░     80%  left · 5h      · ↻ 2h · Codex
      ████████████████████    100%  left · Weekly  · ↻ 7d · Codex
 TOK  ↑51.9K  ↓5.9K │ Cache R:1.4M W:0 │ API equiv. est. $1.201
 ● OAuth │ ● Ponytail FULL
```

以上为示例。进度条在终端中以颜色区分，宽度不足时换行。`CTX` 为已用上下文，`LIM` 为剩余额度，`↻` 为距重置的时间。费用是 API 等价估算，不是订阅账单。

## 安装

需要 Git、Pi（已在 1.10.0 测试）及兼容的 Node.js。仓库为私有，Git 必须能通过 HTTPS 读取该仓库。新设备可先用 GitHub CLI 配置一次：

```sh
gh auth login --hostname github.com --git-protocol https
gh auth setup-git
```

已授权的设备只需运行：

```sh
pi install git:github.com/Tomcao1013/pi-clear-footer
```

在已打开的 Pi 会话执行 `/reload`，或下次启动时使用。每台设备单独登录模型服务商（`/login`）。本包不包含账号、密钥或会话。Ponytail 可选，使用 `pi install git:github.com/DietrichGebert/ponytail` 安装后执行 `/reload`。页脚在认证信息后显示 `○ Ponytail FULL` 等状态：`○` 表示空闲，`●` 表示正在工作。通过 `/ponytail lite`、`/ponytail full` 或 `/ponytail ultra` 切换模式，`/ponytail off` 显示灰色 `OFF`。未安装或没有状态数据时不猜测模式。

**已有同类插件？** 先用 `pi config` 禁用原 `clear-footer.ts`、独立的 `@mtrojnar/pi-usage` 或旧 `footer-usage` 副本，避免页脚覆盖和重复请求。`@zaganjade/pi-usage` 是不同的统计插件，可共存；若命令重名，按 Pi 自动补全的 `/usage:1`、`/usage:2` 描述选择。

## 页脚配色

**从 1.0.0 升级**：不再显示固定的黑色背景，无需修改 Pi 主题。浅色背景配深色文字，深色背景配亮色文字。命令中的 `light` 和 `dark` 指的是终端背景，而不是文字颜色。

想先比较两种效果？用浏览器打开仓库中的 `preview.html`，可切换截图用量、日常使用和额度预警三组模拟数据。预览不会访问你的账号或读取真实额度。

默认使用 `auto`。优先按终端报告的背景亮度选择独立的浅色或深色配色；没有背景信息时使用 Pi 主题的明暗属性，最后回退到深色。收到终端明暗切换通知后会重新检测。若终端不发送通知，可执行 `/clear-footer auto` 重新检测。

| 命令 | 效果 |
|---|---|
| `/clear-footer` | 查看当前设置 |
| `/clear-footer auto` | 自动检测，恢复默认行为 |
| `/clear-footer light` | 强制使用适合浅色背景的深色文字 |
| `/clear-footer dark` | 强制使用适合深色背景的亮色文字 |

设置立即生效，保存在 Pi 用户目录的 `clear-footer-mode` 文件中（默认 `~/.pi/agent/clear-footer-mode`），跨项目和会话使用。

浅色模式采用 Soft Modern 配色：实心进度条使用柔和的蓝、绿、琥珀和珊瑚色，百分比单独使用深色文字。为保留预览中的浅色效果，填充与空槽不强制达到 3:1。深色模式保留原配色。获取到背景颜色后，真彩色下文字与背景的目标对比度为 4.5:1。若终端报告的明暗与手动选择冲突，则以手动预设为准。256 色映射、终端透明度和背景图片可能影响实际显示效果。

## 配额与请求

配额取决于服务商提供的数据。`Unavailable` / `—` 表示暂无数据，`Unknown` 为窗口时长未知，`stale` 为已过期。使用 `/usage` 手动刷新。默认会主动查询已配置的服务商；部分 API key 或不支持额度接口的服务商可能触发轻量模型探测并产生少量费用。若只想自动读取正常请求的响应头，可用 `PI_USAGE_PROACTIVE=false pi` 启动；此时部分额度可能不可见。

## 更新与卸载

```sh
pi update git:github.com/Tomcao1013/pi-clear-footer  # 更新此插件
pi remove git:github.com/Tomcao1013/pi-clear-footer
```

更新或卸载后执行 `/reload`。如果找不到 `/clear-footer`，运行 `pi list` 核对加载路径。`/reload` 只重新加载已安装的文件，不会从 GitHub 拉取新代码。使用本地路径安装时，请在对应目录更新源码，不要同时加载本地和 GitHub 两份插件。固定版本安装时请使用相同的源和版本卸载。

## 来源

`footer-usage/` 基于 [@mtrojnar/pi-usage 0.2.1](https://github.com/mtrojnar/pi-usage)，保留 [MIT 许可证](footer-usage/LICENSE)。本地修改通过 Pi 事件总线共享额度快照，并避免对未知的 Codex 窗口时长和无效数值作默认推断。该适配器随本仓库更新，不自动跟随上游 npm 包。
