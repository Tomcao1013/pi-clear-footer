<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
  <img src="docs/assets/banner-light.svg" width="100%" alt="Pi Clear Footer — Clarity at a glance.">
</picture>

# Pi Clear Footer

See how much context you’ve used, how much quota you have left, and when it resets — right below the [Pi](https://pi.dev/) editor.

<p align="center">
  <a href="CHANGELOG.md"><img alt="Version 1.1.0" src="https://img.shields.io/badge/version-1.1.0-2563eb"></a>
  <a href="https://pi.dev/"><img alt="Tested with Pi 1.10.0" src="https://img.shields.io/badge/tested_with-Pi_1.10.0-7956c9"></a>
  <a href="package.json"><img alt="Node.js 22.19.0 or newer" src="https://img.shields.io/badge/Node.js-%E2%89%A522.19.0-15803d"></a>
</p>

<p align="center"><b>English</b> · <a href="README.zh-CN.md">简体中文</a></p>
<p align="center"><a href="#preview">Preview</a> · <a href="#install">Install</a> · <a href="#commands">Commands</a> · <a href="#faq">FAQ</a> · <a href="CHANGELOG.md">Changelog</a></p>

## Preview

![Dark terminal: 35% context used, 70% of the five-hour quota and 90% of the weekly quota left](docs/assets/preview-dark.svg)

![Light terminal showing the same context usage, quotas, token counts and optional Ponytail status](docs/assets/preview-light.svg)

Both illustrations use the same sample data. To compare everyday use with a quota warning, download [the interactive preview](preview.html) and open it in a browser. It uses simulated data only.

## Features

- **Keep your terminal background.** The footer adjusts its colors without painting a background or changing Pi’s theme. Long lines wrap in narrow panes.
- **Compare quota windows.** See short-term and weekly limits together when your provider reports them. Each window has its own reset countdown.
- **Track session usage.** Check input, output, cache reads and writes, and estimated API cost without leaving the editor.

## Install

Requires Git, Node.js 22.19.0 or newer, and Pi (tested with 1.10.0). One package includes the footer and quota adapter. No build or separate usage plugin is needed.

> [!IMPORTANT]
> By default, the adapter checks configured providers proactively. Some API keys or providers without a quota endpoint may trigger a small, billable model request. To disable proactive checks, start Pi with `PI_USAGE_PROACTIVE=false pi`. Some quotas may then be missing. `/usage` still requests a manual refresh.

```sh
pi install git:github.com/Tomcao1013/pi-clear-footer
```

Run `/reload` in an open Pi session or start a new one. If needed, sign in to your provider with `/login` on each device.

<details>
<summary>Private repository: Git asks for credentials or reports “Repository not found”</summary>

Your GitHub account needs read access. To set up HTTPS authentication with the GitHub CLI, run these commands once, then retry the installation:

```sh
gh auth login --hostname github.com --git-protocol https
gh auth setup-git
```

</details>

## Reading the footer

| Row | What it tells you |
| --- | --- |
| Header | Working directory, Git branch and session name when available, plus the model and its thinking level for reasoning models. |
| `CTX` | Context **used**. The meter turns amber at 60% and red at 85%. |
| `LIM` | Quota **remaining**. The meter turns amber at 40% or less and red at 15% or less. `↻` shows time until reset. |
| `TOK` | Session totals: `↑` input, `↓` output, `R` cache reads and `W` cache writes. `API equiv. est.` is an estimate, **not a subscription bill**. |
| Status | Authentication method and status messages from other extensions. |

## Commands

| Command | Action |
| --- | --- |
| `/clear-footer` | Show the current color setting. |
| `/clear-footer auto` | Detect the terminal background again and resume automatic selection (default). |
| `/clear-footer light` | Use dark text on a light background. |
| `/clear-footer dark` | Use bright text on a dark background. |
| `/usage` | Request fresh usage data from configured providers. |

`light` and `dark` describe the **terminal background**. In `auto`, the footer uses the reported background, then Pi’s theme appearance, then dark mode. If your terminal doesn’t announce a theme change, run `/clear-footer auto` again.

Changes apply immediately and persist across projects in Pi’s agent directory (normally `~/.pi/agent/clear-footer-mode`).

<details>
<summary>Colors and contrast</summary>

When the terminal reports a matching background, text colors target 4.5:1 contrast in true color. Light mode uses softer fills and darker percentages; the fills and tracks do not guarantee 3:1 contrast. A forced mode takes precedence over a conflicting background report. Transparency, background images and 256-color mapping can change the result.

</details>

## Optional: Ponytail

Install [Ponytail](https://github.com/DietrichGebert/ponytail) with `pi install git:github.com/DietrichGebert/ponytail`, then run `/reload`. The footer shows `○` when idle and `●` when working. Switch modes with `/ponytail lite`, `/ponytail full` or `/ponytail ultra`. `/ponytail off` shows a muted `OFF`. The footer does not guess a missing mode.

## FAQ

**Why is a quota missing?**

Providers expose different data. `Unavailable` or `—` means no value is available, `Unknown` means the window length is unknown, and `stale` means the window has expired. Run `/usage` to refresh.

**Why do I see duplicate requests or a different footer?**

Use `pi config` to disable older copies of `clear-footer.ts`, `footer-usage` or standalone `@mtrojnar/pi-usage`. Don’t load both local and GitHub copies. `@zaganjade/pi-usage` is a separate statistics plugin and can coexist. If commands overlap, check the descriptions of `/usage:1` and `/usage:2` in autocomplete.

**How do I update or remove it?**

Update:

```sh
pi update git:github.com/Tomcao1013/pi-clear-footer
```

Remove:

```sh
pi remove git:github.com/Tomcao1013/pi-clear-footer
```

Run `/reload` after either command. Running `/reload` alone doesn’t fetch updates. If `/clear-footer` is missing, check the loaded path with `pi list`. Update local installs in their source directory. For pinned installs, remove using the same source and version.

## Credits

The bundled [quota adapter](footer-usage/) is based on [@mtrojnar/pi-usage 0.2.1](https://github.com/mtrojnar/pi-usage) and retains its [MIT license](footer-usage/LICENSE). Local changes share quota snapshots over Pi’s event bus and avoid guessing unknown Codex windows or invalid values. The adapter updates with this repository, not automatically from npm.
