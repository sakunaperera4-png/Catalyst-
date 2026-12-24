/**
 * Global UI Button & Accent Color Palette Engine
 * Dynamically overrides Tailwind v4 `--color-emerald-*` CSS variables and
 * `--semii-accent` on `:root` so every button, pill, slider, toggle, badge,
 * ring, and glow across the entire OS transforms instantly.
 */

export interface UiButtonPalette {
  id: string;
  label: string;
  hex: string; // Primary 400 button color
  hoverHex: string; // 300 hover color
  deepHex: string; // 600 deep color
  inkHex: string; // Readable text on primary button fill
}

export const DEFAULT_UI_BUTTON_COLOR = '#34d399';

export const UI_BUTTON_PALETTES: UiButtonPalette[] = [
  { id: 'emerald', label: 'Emerald Mint', hex: '#34d399', hoverHex: '#6ee7b7', deepHex: '#059669', inkHex: '#022c22' },
  { id: 'sapphire', label: 'Ocean Sapphire', hex: '#38bdf8', hoverHex: '#7dd3fc', deepHex: '#0284c7', inkHex: '#082f49' },
  { id: 'sakura', label: 'Sakura Rose', hex: '#fb7185', hoverHex: '#fda4af', deepHex: '#e11d48', inkHex: '#4c0519' },
  { id: 'amber', label: 'Amber Gold', hex: '#fbbf24', hoverHex: '#fcd34d', deepHex: '#d97706', inkHex: '#451a03' },
  { id: 'amethyst', label: 'Amethyst', hex: '#a78bfa', hoverHex: '#c4b5fd', deepHex: '#7c3aed', inkHex: '#2e1065' },
  { id: 'samurai', label: 'Crimson Blade', hex: '#f87171', hoverHex: '#fca5a5', deepHex: '#dc2626', inkHex: '#450a0a' },
  { id: 'cyan', label: 'Cyber Cyan', hex: '#22d3ee', hoverHex: '#67e8f9', deepHex: '#0891b2', inkHex: '#083344' },
  { id: 'coral', label: 'Sunset Coral', hex: '#fb923c', hoverHex: '#fdba74', deepHex: '#ea580c', inkHex: '#431407' },
  { id: 'lime', label: 'Neon Matcha', hex: '#a3e635', hoverHex: '#bef264', deepHex: '#65a30d', inkHex: '#1a2e05' },
  { id: 'indigo', label: 'Kyoto Indigo', hex: '#818cf8', hoverHex: '#a5b4fc', deepHex: '#4f46e5', inkHex: '#1e1b4b' },
  { id: 'teal', label: 'Jade Lagoon', hex: '#2dd4bf', hoverHex: '#5eead4', deepHex: '#0d9488', inkHex: '#042f2e' },
  { id: 'pearl', label: 'Pearl Silver', hex: '#e2e8f0', hoverHex: '#f8fafc', deepHex: '#94a3b8', inkHex: '#0f172a' },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [52, 211, 153];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(a: string, b: string, ratioB: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(
    r1 + (r2 - r1) * ratioB,
    g1 + (g2 - g1) * ratioB,
    b1 + (b2 - b1) * ratioB
  );
}

function getReadableInk(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55 ? mixHex(hex, '#020617', 0.86) : '#f8fafc';
}

export function normalizePaletteHex(hex?: string): string {
  if (!hex || typeof hex !== 'string') return DEFAULT_UI_BUTTON_COLOR;
  const trimmed = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [r, g, b] = hexToRgb(trimmed);
    return rgbToHex(r, g, b);
  }
  return DEFAULT_UI_BUTTON_COLOR;
}

/**
 * Generates a full 50..950 Tailwind color ramp around a base `400` hex color
 * and writes it into `:root` CSS variables so every UI button, active pill,
 * ring, badge, border, and slider across the OS recolors live.
 */
export function applyUiButtonPalette(hex?: string, target?: HTMLElement): void {
  if (typeof document === 'undefined' && !target) return;
  const root = target ?? document.documentElement;
  const base = normalizePaletteHex(hex);
  const [r, g, b] = hexToRgb(base);

  const ramp: Record<string, string> = {
    '50': mixHex(base, '#ffffff', 0.9),
    '100': mixHex(base, '#ffffff', 0.78),
    '200': mixHex(base, '#ffffff', 0.58),
    '300': mixHex(base, '#ffffff', 0.3),
    '400': base,
    '500': mixHex(base, '#000000', 0.14),
    '600': mixHex(base, '#000000', 0.28),
    '700': mixHex(base, '#000000', 0.42),
    '800': mixHex(base, '#000000', 0.58),
    '900': mixHex(base, '#000000', 0.72),
    '950': mixHex(base, '#000000', 0.84),
  };

  Object.entries(ramp).forEach(([shade, value]) => {
    root.style.setProperty(`--color-emerald-${shade}`, value);
  });

  root.style.setProperty('--semii-accent', ramp['300']);
  root.style.setProperty('--ui-btn-accent', base);
  root.style.setProperty('--ui-btn-accent-rgb', `${r}, ${g}, ${b}`);
  root.style.setProperty('--ui-btn-hover', ramp['300']);
  root.style.setProperty('--ui-btn-ink', getReadableInk(base));
}
