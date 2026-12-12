# pi-clear-footer

为 Pi Coding Agent 提供紧凑的 One Dark 风格页脚。只改变页脚背景，不修改全局主题。一个 Pi 包包含页脚和配额适配器，无需手动复制配置、编译或另装用量插件。

```text
 ~/work/project                           openai-codex/model  ◆ MED
 ───────────────────────────────────────────────────────────────────
 CTX  ████░░░░░░░░░░░░░░░░   18.5%  50.3K/272K
 LIM  ████████████████░░░░     80%  left · 5h      · ↻ 2h · Codex
      ████████████████████    100%  left · Weekly  · ↻ 7d · Codex
 TOK  ↑51.9K  ↓5.9K │ Cache R:1.4M W:0 │ API equiv. est. $1.201
 ● OAuth │ ● Ponytail: FULL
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

在已打开的 Pi 会话执行 `/reload`，或下次启动时使用。每台设备单独登录模型服务商（`/login`）。本包不包含账号、密钥或会话。Ponytail 可选，启用后自动显示状态。

**已有同类插件？** 先用 `pi config` 禁用原 `clear-footer.ts`、独立的 `@mtrojnar/pi-usage` 或旧 `footer-usage` 副本，避免页脚覆盖和重复请求。`@zaganjade/pi-usage` 是不同的统计插件，可共存；若命令重名，按 Pi 自动补全的 `/usage:1`、`/usage:2` 描述选择。

## 配额与请求

配额取决于服务商提供的数据。`Unavailable` / `—` 表示暂无数据，`Unknown` 为窗口时长未知，`stale` 为已过期。使用 `/usage` 手动刷新。默认会主动查询已配置的服务商；部分 API key 或不支持额度接口的服务商可能触发轻量模型探测并产生少量费用。若只想自动读取正常请求的响应头，可用 `PI_USAGE_PROACTIVE=false pi` 启动；此时部分额度可能不可见。

## 更新与卸载

```sh
pi update --extensions  # 更新已配置的扩展包
pi remove git:github.com/Tomcao1013/pi-clear-footer
```

操作后执行 `/reload`。如需固定版本，可在安装源末尾添加 `@v1.0.0`，卸载时使用相同的源。

## 来源

`footer-usage/` 基于 [@mtrojnar/pi-usage 0.2.1](https://github.com/mtrojnar/pi-usage)，保留 [MIT 许可证](footer-usage/LICENSE)。本地修改通过 Pi 事件总线共享额度快照，并避免对未知的 Codex 窗口时长和无效数值作默认推断。该适配器随本仓库更新，不自动跟随上游 npm 包。
