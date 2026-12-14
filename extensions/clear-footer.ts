import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { getAgentDir, type ExtensionAPI, type ExtensionContext } from '@earendil-works/pi-coding-agent';
import { visibleWidth, wrapTextWithAnsi, type Color, type TerminalColors } from '@earendil-works/pi-tui';
import { palette, type Mode } from './palette.ts';
import type { UsageSnapshot, SubscriptionQuotaWindow } from '../footer-usage/src/types.ts';
import { quotaWindowIsExpired } from '../footer-usage/src/format.ts';
import { codexQuotaWindows, codexWindowLabel, resetDuration } from '../footer-usage/src/render.ts';

const isMode = (value: string): value is Mode => value === 'auto' || value === 'light' || value === 'dark';
function loadMode(path: string): Mode {
  try {
    const value = readFileSync(path, 'utf8').trim();
    if (isMode(value)) return value;
  } catch { /* No saved preference. */ }
  return 'auto';
}

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const fmt = (n: number | null | undefined) => n == null ? '—' : compact.format(n);
const clean = (s: string) => stripVTControlCharacters(s).replace(/[\x00-\x1f\x7f-\x9f]/g, ' ');

function stats(ctx: ExtensionContext) {
  let input = 0, output = 0, read = 0, write = 0, cost = 0;
  for (const entry of ctx.sessionManager.getEntries()) {
    const item = entry.type === 'message' ? entry.message : entry;
    if (!('usage' in item) || !item.usage) continue;
    const u = item.usage;
    input += u.input; output += u.output;
    read += u.cacheRead; write += u.cacheWrite; cost += u.cost.total;
  }
  return { input, output, read, write, cost, context: ctx.getContextUsage() };
}

function authMethod({ model, modelRegistry }: ExtensionContext) {
  if (!model) return;
  const auth = modelRegistry.getProviderAuthStatus(model.provider);
  if (!auth.configured) return;
  if (auth.source === 'runtime') return 'API key';
  if (modelRegistry.isUsingOAuth(model)) return 'OAuth';
  if (auth.source === 'stored' || auth.source === 'models_json_key' || auth.source === 'models_json_command') return 'API key';
  if (auth.source === 'environment') return 'Environment';
}

export default function (pi: ExtensionAPI) {
  const path = join(getAgentDir(), 'clear-footer-mode');
  let mode = loadMode(path);
  let refresh: (() => void) | undefined;
  pi.registerCommand('clear-footer', {
    description: 'Footer palette: auto | light | dark',
    async handler(args, ctx) {
      const value = args.trim().toLowerCase();
      if (!isMode(value)) {
        ctx.ui.notify(`Clear Footer: ${mode} · /clear-footer auto|light|dark`, value ? 'warning' : 'info');
        return;
      }
      mode = value;
      refresh?.();
      try {
        mkdirSync(getAgentDir(), { recursive: true });
        writeFileSync(path, `${mode}\n`);
        ctx.ui.notify(`Clear Footer: ${mode}`, 'info');
      } catch {
        ctx.ui.notify(`Clear Footer: ${mode} (session only; could not save ${path})`, 'warning');
      }
    },
  });
  let usage: UsageSnapshot | undefined;
  pi.events.on('clear-footer:usage', snapshot => { usage = snapshot as UsageSnapshot; });
  pi.on('session_start', (_, ctx) => {
    if (ctx.mode !== 'tui') return;
    ctx.ui.setFooter((tui, theme, data) => {
      const sm = ctx.sessionManager;
      const hasPonytail = pi.getCommands().some(command => command.name === 'ponytail' && command.source === 'extension');
      let ponytailOff: boolean | undefined;
      let key = '', totals: ReturnType<typeof stats>;
      const fg = (color: Color, s: string) => theme.style(s, { fg: color });
      let background: TerminalColors['background'];
      let colors: ReturnType<typeof palette> | undefined;
      let generation = 0;
      const redraw = () => { colors = undefined; tui.requestRender(); };
      const query = () => {
        const current = ++generation;
        const apply = (result: TerminalColors) => {
          if (current !== generation) return;
          background = result.background;
          redraw();
        };
        if (tui.queryTerminalColors) {
          void tui.queryTerminalColors({ timeoutMs: 100, onLateReply: apply }).then(apply, () => apply({}));
        }
      };
      refresh = () => { redraw(); query(); };
      const unsubscribe = tui.onTerminalColorSchemeChange?.(query);
      const offBranch = data.onBranchChange(() => tui.requestRender());
      query();
      return {
        dispose() {
          generation++;
          unsubscribe?.();
          offBranch();
          refresh = undefined;
        },
        invalidate() { key = ''; colors = undefined; },
        render(width) {
          if (width < 2) return [];
          colors ??= palette(mode, theme.appearance ?? 'dark', background);
          const { track, divider, fill, text, muted, purple, blue, cyan, green, gold, red } = colors;
          const values = colors;
          const dim = (s: string) => fg(muted, s);
          const model = ctx.model;
          const next = `${sm.getLeafId()}:${model?.provider}/${model?.id}:${model?.contextWindow}`;
          if (next !== key) {
            totals = stats(ctx);
            key = next;
            ponytailOff = undefined;
          }
          const { input, output, read, write, cost, context } = totals;
          const pad = width >= 40 ? ' ' : '';
          const room = width - 2 * pad.length;
          const sep = fg(divider, ' │ ');
          const lines: string[] = [];
          const cwd = clean(sm.getCwd());
          const path = cwd === homedir() ? '~' : cwd.startsWith(homedir() + '/') ? '~' + cwd.slice(homedir().length) : cwd;
          const branch = data.getGitBranch(), name = sm.getSessionName();
          const left = fg(text, path) + (branch ? fg(green, `  ⎇ ${clean(branch)}`) : '') + (name ? dim(` · ${clean(name)}`) : '');
          const level = pi.getThinkingLevel();
          const thinking = level === 'medium' ? blue : level === 'high' ? purple : level === 'xhigh' || level === 'max' ? gold : muted;
          const right = fg(purple, model ? clean(`${model.provider}/${model.id}`) : 'no-model') +
            (model?.reasoning ? fg(thinking, `  ◆ ${level === 'medium' ? 'MED' : level.toUpperCase()}`) : '');
          const gap = room - visibleWidth(left + right);
          if (gap >= 2) lines.push(left + ' '.repeat(gap) + right);
          else lines.push(left, right);
          lines.push(fg(divider, '─'.repeat(room)));

          const size = Math.max(4, Math.min(36, Math.floor(room / 4)));
          const meter = (label: string, value: number | null | undefined, role: keyof typeof fill, detail: string) => {
            const p = value != null && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : undefined;
            const filled = Math.round(size * (p ?? 0) / 100);
            const bar = fg(fill[role], '█'.repeat(filled)) + fg(track, '█'.repeat(size - filled));
            const percent = p == null ? '—' : `${label === 'CTX' ? p.toFixed(1) : +p.toFixed(1)}%`;
            lines.push(dim(label + '  ') + bar + fg(p == null ? muted : values[role], percent.padStart(8)) + '  ' + detail);
          };
          const p = context?.percent;
          meter('CTX', p, (p ?? 0) >= 85 ? 'red' : (p ?? 0) >= 60 ? 'gold' : 'blue',
            dim(`${fmt(context?.tokens)}/${fmt(context?.contextWindow ?? model?.contextWindow)}`));

          const statuses = data.getExtensionStatuses();
          const shown = new Set<string>();
          const quota = (provider: string, label: string, window?: SubscriptionQuotaWindow, limited = false) => {
            if (!window || (window.remainingPercent == null && window.usedPercent == null)) return;
            const expired = quotaWindowIsExpired(window);
            const left = expired ? undefined : window.remainingPercent ?? (100 - window.usedPercent!);
            const color = (left ?? 100) <= 15 ? 'red' : (left ?? 100) <= 40 ? 'gold' : 'green';
            const reset = expired ? 'stale' : `↻ ${resetDuration(window.resetAt, window.resetAfterSeconds) ?? '—'}`;
            meter(shown.size ? '   ' : 'LIM', left, color, dim(`left · ${label.padEnd(7)} · ${reset} · ${provider}`) + (limited ? fg(red, ' limited') : ''));
            shown.add(provider);
          };
          const codex = usage?.codex;
          if (codex && (!codex.error || codex.rateLimited)) {
            for (const window of codexQuotaWindows(codex)) {
              const min = window.minutes;
              const label = min === 10080 ? 'Weekly' : min === 300 ? '5h' : min > 0 ? codexWindowLabel(min) : 'Unknown';
              quota('Codex', label, window, codex.rateLimited);
            }
          }
          const claude = usage?.anthropic;
          for (const [key, label] of [['fiveHour', '5h'], ['weekly', 'Weekly']] as const) {
            const w = claude?.[key];
            if (w) quota('Claude', label, { ...w, usedPercent: w.utilizationPercent }, claude?.status === 'rate_limited');
          }
          const copilot = usage?.copilot;
          const limited = (s?: string) => s === 'rate_limited' || s === 'credits_error';
          quota('Copilot', 'Premium', copilot?.premiumRequests, limited(copilot?.status));
          quota('Copilot', 'Requests', copilot?.requests, limited(copilot?.status));
          for (const sub of [usage?.go, ...usage?.subscriptions ?? []]) {
            if (!sub || sub.status === 'no_key') continue;
            for (const key of ['rolling', 'weekly', 'monthly'] as const) {
              quota(sub.shortLabel, key[0].toUpperCase() + key.slice(1), sub[key], limited(sub.status));
            }
          }
          // Keep non-window summaries (credit balances, errors, retry hints) from pi-usage.
          const summary = clean(statuses.get('pi-usage') ?? '').replace(/^⚡\s*/, '');
          const extras = summary.split(' │ ').filter(part => part && !part.includes('%') && !shown.has(part.split(':')[0].replace(/ limited$/, '')));
          if (!shown.size) extras.unshift('Unavailable');
          if (extras.length) lines.push(dim('LIM  ' + extras.join(' · ')));

          lines.push(dim('TOK  ') + fg(blue, `↑${fmt(input)}`) + fg(cyan, `  ↓${fmt(output)}`) + sep +
            dim(`Cache R:${fmt(read)} W:${fmt(write)}`) + sep + fg(gold, `API equiv. est. ${cost > 0 ? '$' + cost.toFixed(3) : '—'}`));
          const auth = authMethod(ctx);
          let bottom = auth ? fg(green, '● ' + auth) : dim('Auth —');
          const pony = clean(statuses.get('ponytail') ?? '').trim();
          const match = pony.match(/^([●○]).*ponytail:\s*.*\b(LITE|FULL|ULTRA)$/i);
          if (match) {
            const level = match[2].toUpperCase();
            const color = level === 'LITE' ? cyan : level === 'FULL' ? green : purple;
            bottom += sep + fg(color, match[1]) + fg(text, ' Ponytail ') + fg(color, level);
          } else if (pony) bottom += sep + fg(purple, pony);
          else if (hasPonytail) {
            // An absent indicator can also mean hidden status. Only report an explicit OFF.
            if (ponytailOff == null) {
              const last = sm.getBranch().findLast(entry => entry.type === 'custom' && entry.customType === 'ponytail-mode');
              ponytailOff = last?.type === 'custom' && (last.data as { mode?: string } | undefined)?.mode === 'off';
            }
            if (ponytailOff) bottom += sep + dim('○ Ponytail OFF');
          }
          for (const [id, status] of statuses) {
            if (id === 'pi-usage' || id === 'ponytail') continue;
            bottom += sep + fg(purple, clean(status));
          }
          lines.push(bottom);
          return lines.flatMap(line => visibleWidth(line) <= room ? [line] : wrapTextWithAnsi(line, room))
            .map(line => pad + line + ' '.repeat(Math.max(0, room - visibleWidth(line))) + pad);
        },
      };
    });
  });
}
