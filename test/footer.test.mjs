import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { stripVTControlCharacters } from 'node:util';
import { colorToRgb, styleText, visibleWidth } from '@earendil-works/pi-tui';
import footer from '../extensions/clear-footer.ts';
import { parseCodexUsageHeaders } from '../footer-usage/src/codex.ts';
import { renderCodexWindows } from '../footer-usage/src/render.ts';
import { palette } from '../extensions/palette.ts';

function contrast(a, b) {
  const linear = x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  const light = ({ r, g, b }) => 0.05 + 0.2126 * linear(r / 255) + 0.7152 * linear(g / 255) + 0.0722 * linear(b / 255);
  return Math.max(light(a), light(b)) / Math.min(light(a), light(b));
}

const white = { r: 255, g: 255, b: 255 };
const black = { r: 0, g: 0, b: 0 };

test('Soft Modern separates meter fills from text and keeps dark colors', () => {
  const light = palette('auto', 'dark', white);
  assert.deepEqual(colorToRgb(light.track), { r: 237, g: 240, b: 245 });
  assert.deepEqual(colorToRgb(light.divider), { r: 226, g: 232, b: 240 });
  const dark = palette('auto', 'light', black);
  for (const [role, hex] of Object.entries({ blue: '60a5fa', green: '4ade80', gold: 'fbbf24', red: 'fb7185' })) {
    const { r, g, b } = colorToRgb(light.fill[role]);
    assert.equal(Buffer.from([r, g, b]).toString('hex'), hex);
    assert.notDeepEqual(light.fill[role], light[role]);
    assert.deepEqual(dark.fill[role], dark[role]);
    assert.ok(contrast(colorToRgb(dark.fill[role]), colorToRgb(dark.track)) >= 3);
  }
});

test('auto protects text across gray and tinted backgrounds', () => {
  const backgrounds = Array.from({ length: 256 }, (_, n) => ({ r: n, g: n, b: n }));
  backgrounds.push({ r: 220, g: 244, b: 201 }, { r: 255, g: 240, b: 198 }, { r: 23, g: 40, b: 90 });
  for (const bg of backgrounds) {
    const { track, divider, fill, ...inks } = palette('auto', 'dark', bg);
    for (const [role, color] of Object.entries(inks)) {
      assert.ok(contrast(colorToRgb(color), bg) >= 4.5, role);
    }
  }
});

test('manual override wins over a conflicting report; no report uses Pi appearance', () => {
  assert.deepEqual(palette('light', 'dark', black), palette('auto', 'light'));
  assert.deepEqual(palette('dark', 'light', white), palette('auto', 'dark'));
});

test('LIM ignores empty Codex slots but shows unused 5h windows in either slot', () => {
  let update, component;
  const ctx = {
    mode: 'tui', getContextUsage: () => ({}),
    sessionManager: { getEntries: () => [], getLeafId: () => '1', getCwd: () => '/', getSessionName() {} },
    ui: { setFooter(factory) {
      component = factory({}, { style: s => s }, {
        onBranchChange: () => () => {}, getGitBranch() {}, getExtensionStatuses: () => new Map(),
      });
    } },
  };
  footer({
    events: { on(name, fn) { if (name === 'clear-footer:usage') update = fn; } },
    registerCommand() {}, getCommands: () => [], getThinkingLevel: () => 'medium',
    on(event, fn) { if (event === 'session_start') fn({}, ctx); },
  });
  let codex;
  const rows = headers => {
    codex = parseCodexUsageHeaders(headers, 200, codex).usage;
    update({ codex });
    return component.render(120).filter(line => line.includes('· Codex'))
      .map(line => line.match(/(\d+%)  left · (\S+)/)?.slice(1));
  };
  const weekly = { 'x-codex-plan-type': 'pro', 'x-codex-primary-used-percent': '1', 'x-codex-primary-window-minutes': '10080' };
  assert.deepEqual(rows(weekly), [['99%', 'Weekly']]);
  assert.deepEqual(rows({ 'x-codex-secondary-used-percent': '0' }), [['99%', 'Weekly']]);
  assert.deepEqual(rows({ 'x-codex-secondary-window-minutes': '300' }), [['99%', 'Weekly'], ['100%', '5h']]);
  assert.deepEqual(rows({ 'x-codex-primary-window-minutes': '300', 'x-codex-primary-used-percent': '0',
    'x-codex-secondary-window-minutes': '10080', 'x-codex-secondary-used-percent': '1' }), [['100%', '5h'], ['99%', 'Weekly']]);
  assert.deepEqual(rows(weekly), [['99%', 'Weekly']]);
  component.dispose();
});

test('Codex allocation warning labels windows by their real duration', () => {
  const usage = parseCodexUsageHeaders({
    'x-codex-plan-type': 'pro',
    'x-codex-primary-window-minutes': '300',
    'x-codex-primary-used-percent': '100',
    'x-codex-secondary-window-minutes': '10080',
    'x-codex-secondary-used-percent': '40',
    'x-codex-primary-over-secondary-limit-percent': '25',
  }, 200).usage;
  const lines = renderCodexWindows(usage, (_color, text) => text, false);
  assert.ok(lines.some(line => line.includes('5hr exceeds week allocation: 25%')), lines.join('\n'));
});

test('transparent rendering, late replies, scheme changes and saved preference', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'clear-footer-'));
  const old = process.env.PI_CODING_AGENT_DIR;
  process.env.PI_CODING_AGENT_DIR = dir;
  t.after(() => {
    if (old == null) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = old;
    rmSync(dir, { recursive: true });
  });
  let command, component, change, late;
  const tui = {
    requestRender() {},
    onTerminalColorSchemeChange(fn) { change = fn; return () => { change = undefined; }; },
    async queryTerminalColors(options) { late = options.onLateReply; return {}; },
  };
  const statuses = new Map();
  const branch = [];
  const ctx = {
    mode: 'tui', getContextUsage: () => ({ percent: 25 }),
    sessionManager: { getEntries: () => branch, getBranch: () => branch, getLeafId: () => String(branch.length), getCwd: () => '/测试', getSessionName() {} },
    ui: {
      notify() {},
      setFooter(factory) {
        component = factory(tui, { appearance: 'dark', style: (s, opts) => styleText(s, opts, 'truecolor') }, {
          onBranchChange: () => () => {}, getGitBranch: () => 'main', getExtensionStatuses: () => statuses,
        });
      },
    },
  };
  const start = () => footer({
    events: { on() {} }, getThinkingLevel: () => 'medium',
    getCommands: () => [{ name: 'ponytail', source: 'extension' }],
    registerCommand(name, spec) { assert.equal(name, 'clear-footer'); command = spec.handler; },
    on(event, fn) { if (event === 'session_start') fn({}, ctx); },
  });
  start();
  await Promise.resolve();
  const dark = component.render(100);
  const stale = late;
  late({ background: white });
  const light = component.render(100);
  assert.notDeepEqual(light, dark);
  assert.ok(light[2].includes('38;2;96;165;250m██████'));
  assert.ok(light[2].includes('38;2;37;99;235m   25.0%'));
  assert.deepEqual(light.map(stripVTControlCharacters), dark.map(stripVTControlCharacters));
  for (const width of [20, 39, 40, 100]) {
    for (const line of component.render(width)) {
      assert.ok(visibleWidth(line) <= width);
      assert.doesNotMatch(line, /\x1b\[48[;:]/);
    }
  }
  change('dark');
  await Promise.resolve();
  late({ background: black });
  stale({ background: white });
  assert.deepEqual(component.render(100), dark);
  await command('light', ctx);
  const forced = component.render(100);
  assert.notDeepEqual(forced, dark);
  component.dispose();
  assert.equal(change, undefined);
  start();
  assert.deepEqual(component.render(100), forced);
  await command('auto', ctx);
  assert.deepEqual(component.render(100), dark);
  const bottom = () => stripVTControlCharacters(component.render(100).at(-1)).trim();
  statuses.set('ultracode', 'ultracode · auto');
  assert.equal(bottom(), 'Auth — │ ultracode · auto');
  for (const [dot, icon, mode] of [['○', '🌿', 'LITE'], ['●', '⚡', 'FULL'], ['○', '🔥', 'ULTRA']]) {
    statuses.set('ponytail', `${dot} 🐴 \x1b[90mponytail: \x1b[0m${icon} ${mode}`);
    assert.equal(bottom(), `Auth — │ ${dot} Ponytail ${mode} │ ultracode · auto`);
  }
  statuses.delete('ponytail');
  branch.push({ type: 'custom', customType: 'ponytail-mode', data: { mode: 'off' } });
  assert.equal(bottom(), 'Auth — │ ○ Ponytail OFF │ ultracode · auto');
  component.dispose();
});
