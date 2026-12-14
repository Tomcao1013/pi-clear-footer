import { colorToRgb, parseColor, rgbColor, type RgbColor } from '@earendil-works/pi-tui';

export type Mode = 'auto' | 'light' | 'dark';
const presets = {
  dark: {
    track: '#353942', divider: '#353942', text: '#C9D1D9', muted: '#8B949E', purple: '#C4A7E7',
    blue: '#61AFEF', cyan: '#56B6C2', green: '#98C379', gold: '#E5C07B', red: '#E06C75',
  },
  light: {
    track: '#EDF0F5', divider: '#E2E8F0', text: '#334155', muted: '#64748B', purple: '#7C5CD6',
    blue: '#2563EB', cyan: '#087E8B', green: '#15803D', gold: '#B7791F', red: '#CF222E',
  },
};

function luminance({ r, g, b }: RgbColor) {
  const linear = (v: number) => v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4;
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function palette(mode: Mode, appearance: 'light' | 'dark', background?: RgbColor) {
  const bg = background && luminance(background);
  // At this luminance black and white have equal WCAG contrast.
  const detected = bg == null ? appearance : bg >= Math.sqrt(0.0525) - 0.05 ? 'light' : 'dark';
  const surface = mode === 'auto' ? detected : mode;
  const preset = presets[surface];
  const track = parseColor(preset.track);
  const darkInk = surface === 'light';
  const ink = (hex: string) => {
    const original = parseColor(hex);
    // A forced mode can correct an inaccurate terminal report. Never invert it back.
    if (bg == null || surface !== detected) return original;
    const limit = darkInk ? (bg + 0.05) / 4.5 : (bg + 0.05) * 4.5;
    const { r, g, b } = colorToRgb(original);
    const channel = (v: number, step: number) => Math.round(v + ((darkInk ? 0 : 255) - v) * step / 255);
    const at = (step: number) => rgbColor(channel(r, step), channel(g, step), channel(b, step));
    // Find the smallest mix with black or white that passes after RGB rounding.
    let lo = 0, hi = 255;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const value = luminance(colorToRgb(at(mid))) + 0.05;
      if (darkInk ? value <= limit : value >= limit) hi = mid;
      else lo = mid + 1;
    }
    return lo ? at(lo) : original;
  };
  const values = {
    blue: ink(preset.blue), green: ink(preset.green), gold: ink(preset.gold), red: ink(preset.red),
  };
  // Soft Modern uses lighter fills than the readable percentage next to each meter.
  const fill = surface === 'light' ? {
    blue: parseColor('#60A5FA'), green: parseColor('#4ADE80'),
    gold: parseColor('#FBBF24'), red: parseColor('#FB7185'),
  } : values;
  return {
    track, divider: parseColor(preset.divider), fill, ...values,
    text: ink(preset.text), muted: ink(preset.muted), purple: ink(preset.purple), cyan: ink(preset.cyan),
  };
}
