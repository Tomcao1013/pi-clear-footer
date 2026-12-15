<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
  <img src="docs/assets/banner-light.svg" width="100%" alt="Pi Clear Footer — 会话用量，一目了然。">
</picture>

# Pi Clear Footer

上下文用了多少、额度还剩多少、多久后重置？看一眼 [Pi](https://pi.dev/) 编辑器下方的页脚就知道。

<p align="center">
  <a href="CHANGELOG.md"><img alt="版本 1.1.0" src="https://img.shields.io/badge/version-1.1.0-2563eb"></a>
  <a href="https://pi.dev/"><img alt="已在 Pi 1.10.0 测试" src="https://img.shields.io/badge/tested_with-Pi_1.10.0-7956c9"></a>
  <a href="package.json"><img alt="Node.js 22.19.0 或更高版本" src="https://img.shields.io/badge/Node.js-%E2%89%A522.19.0-15803d"></a>
</p>

<p align="center"><a href="README.md">English</a> · <b>简体中文</b></p>
<p align="center"><a href="#效果预览">效果预览</a> · <a href="#安装">安装</a> · <a href="#常用命令">常用命令</a> · <a href="#常见问题">常见问题</a> · <a href="CHANGELOG.md">更新日志</a></p>

## 效果预览

![深色终端：上下文已用 35%，5 小时额度剩余 70%，每周额度剩余 90%](docs/assets/preview-dark.svg)

![浅色终端：相同的上下文、额度、Token 用量及可选的 Ponytail 状态](docs/assets/preview-light.svg)

两张示意图使用同一组模拟数据。下载[交互式预览](preview.html)并用浏览器打开，可以对比日常使用和额度预警时的配色。预览不会读取真实额度。

## 核心功能

- **保留终端底色**：页脚自动调整配色，不绘制背景，也不改变 Pi 主题。分屏时宽度不够，长行会自动换行。
- **同时查看多个额度窗口**：服务商提供数据时，短期额度和每周额度分行显示，各自标明距离重置还有多久。
- **查看会话用量**：不用离开编辑器，就能查看输入、输出、缓存读写和 API 等价费用估算。

## 安装

需要 Git、Node.js 22.19.0 或更高版本，以及 Pi（已在 1.10.0 测试）。页脚与配额适配器随同一个包安装，无需编译或另装用量插件。

> [!IMPORTANT]
> 默认会主动查询已配置的服务商。使用部分 API 密钥或遇到没有配额接口的服务商时，适配器可能发起小型模型探测请求，产生少量费用。要关闭主动查询，请用 `PI_USAGE_PROACTIVE=false pi` 启动 Pi。此时部分额度可能不可见，手动执行 `/usage` 仍会发起刷新请求。

```sh
pi install git:github.com/Tomcao1013/pi-clear-footer
```

在已打开的 Pi 会话中执行 `/reload`，或重新启动 Pi。如需登录模型服务商，请在每台设备上分别执行 `/login`。

<details>
<summary>私有仓库：Git 要求输入凭据或提示「Repository not found」</summary>

请先确认你的 GitHub 账号有仓库读取权限。使用 GitHub CLI 配置 HTTPS 认证后，重新执行安装命令。每台设备通常只需配置一次：

```sh
gh auth login --hostname github.com --git-protocol https
gh auth setup-git
```

</details>

## 读懂页脚

| 行 | 含义 |
| --- | --- |
| 顶栏 | 工作目录、Git 分支和会话名（如有），以及当前模型。推理模型还会显示思考等级。 |
| `CTX` | **已用**上下文。用到 60% 变为琥珀色，达到 85% 变为红色。 |
| `LIM` | **剩余**额度。剩余 40% 或更少时变为琥珀色，降至 15% 或更少时变为红色。`↻` 表示距离重置的时间。 |
| `TOK` | 会话累计用量：`↑` 输入、`↓` 输出、`R` 缓存读取、`W` 缓存写入。`API equiv. est.` 是 API 等价费用估算，**不是订阅账单**。 |
| 状态栏 | 认证方式和其他插件提供的状态。 |

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `/clear-footer` | 查看当前配色设置。 |
| `/clear-footer auto` | 重新检测终端背景，恢复自动配色（默认）。 |
| `/clear-footer light` | 浅色背景使用深色文字。 |
| `/clear-footer dark` | 深色背景使用亮色文字。 |
| `/usage` | 向已配置的服务商请求最新用量。 |

`light` 和 `dark` 指的是**终端背景**。`auto` 优先使用终端报告的背景亮度，其次参考 Pi 主题，最后回退到深色模式。如果切换主题后终端没有发出通知，执行 `/clear-footer auto` 即可重新检测。

设置立即生效，保存在 Pi 用户目录中（默认 `~/.pi/agent/clear-footer-mode`），跨项目和会话使用。

<details>
<summary>配色与对比度</summary>

当终端报告的背景与当前模式一致时，真彩色下文字与背景的目标对比度为 4.5:1。浅色模式采用柔和的填充色和较深的百分比文字，填充与空槽不保证达到 3:1。若终端报告与手动设置冲突，以手动设置为准。透明度、背景图片和 256 色映射都会影响实际效果。

</details>

## 可选集成：Ponytail

运行 `pi install git:github.com/DietrichGebert/ponytail` 安装 [Ponytail](https://github.com/DietrichGebert/ponytail)，然后执行 `/reload`。`○` 表示空闲，`●` 表示正在工作。用 `/ponytail lite`、`/ponytail full` 或 `/ponytail ultra` 切换模式，`/ponytail off` 会显示灰色 `OFF`。没有状态数据时，页脚不会猜测模式。

## 常见问题

**为什么看不到额度？**

不同服务商提供的数据不同。`Unavailable` 或 `—` 表示暂无数据，`Unknown` 表示窗口时长未知，`stale` 表示窗口已过期。执行 `/usage` 可手动刷新。

**为什么出现重复请求，或显示了别的页脚？**

用 `pi config` 禁用旧版 `clear-footer.ts`、旧 `footer-usage` 副本或独立的 `@mtrojnar/pi-usage`。不要同时加载本地和 GitHub 两份插件。`@zaganjade/pi-usage` 是另一款统计插件，可以共存。若命令重名，请按自动补全中 `/usage:1` 和 `/usage:2` 的描述选择。

**如何更新或卸载？**

更新：

```sh
pi update git:github.com/Tomcao1013/pi-clear-footer
```

卸载：

```sh
pi remove git:github.com/Tomcao1013/pi-clear-footer
```

更新或卸载后执行 `/reload`。单独执行 `/reload` 不会拉取更新。找不到 `/clear-footer` 时，用 `pi list` 核对加载路径。本地安装请在源码目录更新；固定版本安装请使用相同的源和版本卸载。

## 致谢与来源

随包分发的[配额适配器](footer-usage/)基于 [@mtrojnar/pi-usage 0.2.1](https://github.com/mtrojnar/pi-usage)，保留其 [MIT 许可证](footer-usage/LICENSE)。本地修改通过 Pi 事件总线共享额度快照，不对未知的 Codex 窗口时长或无效数值作默认推断。适配器随本仓库更新，不自动跟随上游 npm 包。
