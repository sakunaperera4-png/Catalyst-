export type EdgeEffectId =
  | 'off'
  | 'snowballs'
  | 'firefly'
  | 'music-bars'
  | 'prism-sparks'
  | 'ocean-waves'
  | 'meteor-shower'
  | 'glass-bubbles'
  | 'aurora-ribbons'
  | 'cyber-rain'
  | 'ember-float';

export type EdgeQuality = 'low' | 'medium' | 'high';

export interface EdgeVisualizerConfig {
  effectId: EdgeEffectId;
  quality: EdgeQuality;
  size: number; // 4 - 24 px intensity/thickness
  colorMode: 'track' | 'custom';
  customColor: string;
}

export interface EdgeEffectMeta {
  id: Exclude<EdgeEffectId, 'off'>;
  name: string;
  desc: string;
  defaultColor: string;
}

export const EDGE_EFFECTS: EdgeEffectMeta[] = [
  { id: 'snowballs', name: '1. Snowballs', desc: 'Soft 3D drifting frost & winter snowballs', defaultColor: '#e0f2fe' },
  { id: 'firefly', name: '2. Fireflies', desc: 'Warm golden forest fireflies pulsing in rhythm', defaultColor: '#fde047' },
  { id: 'music-bars', name: '3. Music Bars', desc: 'Smooth stereo equalizer bars along bottom dock', defaultColor: '#6ee7b7' },
  { id: 'prism-sparks', name: '4. Prism Sparks', desc: 'Iridescent floating geometric light sparks', defaultColor: '#38bdf8' },
  { id: 'ocean-waves', name: '5. Ocean Waves', desc: 'Layered translucent coastal tide swells', defaultColor: '#0ea5e9' },
  { id: 'meteor-shower', name: '6. Meteor Shower', desc: 'Crisp diagonal shooting stars across the sky', defaultColor: '#c4b5fd' },
  { id: 'glass-bubbles', name: '7. Glass Bubbles', desc: 'Weightless rising frosted bokeh spheres', defaultColor: '#67e8f9' },
  { id: 'aurora-ribbons', name: '8. Aurora Ribbons', desc: 'Slow swaying northern light curtains overhead', defaultColor: '#34d399' },
  { id: 'cyber-rain', name: '9. Cyber Rain', desc: 'Minimalist emerald digital rain droplets', defaultColor: '#10b981' },
  { id: 'ember-float', name: '10. Ember Float', desc: 'Gentle rising campfire embers & warm glow', defaultColor: '#fb923c' },
];

export const DEFAULT_EDGE_CONFIG: EdgeVisualizerConfig = {
  effectId: 'firefly',
  quality: 'medium',
  size: 12,
  colorMode: 'track',
  customColor: '#6ee7b7',
};

const VALID_EDGE_IDS = new Set<string>([
  'off',
  ...EDGE_EFFECTS.map((e) => e.id),
]);

const LEGACY_EDGE_MAP: Record<string, EdgeEffectId> = {
  'aurora-sweep': 'aurora-ribbons',
  'neon-pulse': 'prism-sparks',
  'prism-spectrum': 'prism-sparks',
  'emerald-breathe': 'firefly',
  'cyber-scan': 'cyber-rain',
  'ocean-tide': 'ocean-waves',
  'ember-glow': 'ember-float',
  'starlight-rim': 'meteor-shower',
  'laser-corners': 'meteor-shower',
  'harmonic-bars': 'music-bars',
  'frost-crystal': 'snowballs',
  'violet-orbit': 'glass-bubbles',
  'mono-minimal': 'glass-bubbles',
};

export function normalizeEdgeEffectId(id: string | undefined): EdgeEffectId {
  if (!id) return DEFAULT_EDGE_CONFIG.effectId;
  if (VALID_EDGE_IDS.has(id)) return id as EdgeEffectId;
  return LEGACY_EDGE_MAP[id] || DEFAULT_EDGE_CONFIG.effectId;
}

export type LinuxCursorId =
  | 'default'
  | 'breeze-dark'
  | 'adwaita-glass'
  | 'bibata-ice'
  | 'capitaine-teal'
  | 'hyprland-dot'
  | 'nord-frost'
  | 'oxygen-neon'
  | 'deepin-blade'
  | 'plasma-ring'
  | 'x11-cross';

export interface LinuxCursorMeta {
  id: LinuxCursorId;
  name: string;
  distro: string;
  previewBg: string;
  pointerDataUrl: string;
  linkDataUrl: string;
}

function svgCursorUri(svg: string, hotX = 4, hotY = 3): string {
  const encoded = encodeURIComponent(svg.replace(/\s+/g, ' ').trim());
  return `url("data:image/svg+xml,${encoded}") ${hotX} ${hotY}`;
}

function arrowSvg(fill: string, stroke: string, extra = ''): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><path d="M5 3 L5 22 L10.5 17 L14.5 25 L17.8 23.4 L13.8 15.5 L20.5 15.5 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>${extra}</svg>`;
}

export const LINUX_CURSORS: LinuxCursorMeta[] = [
  {
    id: 'breeze-dark',
    name: '1. Breeze Dark',
    distro: 'KDE Plasma',
    previewBg: '#1e293b',
    pointerDataUrl: svgCursorUri(arrowSvg('#0f172a', '#f8fafc')),
    linkDataUrl: svgCursorUri(arrowSvg('#0f172a', '#6ee7b7', '<circle cx="21" cy="7" r="3" fill="#6ee7b7"/>')),
  },
  {
    id: 'adwaita-glass',
    name: '2. Adwaita Glass',
    distro: 'GNOME',
    previewBg: '#334155',
    pointerDataUrl: svgCursorUri(arrowSvg('rgba(255,255,255,0.88)', '#0f172a')),
    linkDataUrl: svgCursorUri(arrowSvg('#ffffff', '#0284c7', '<circle cx="21" cy="7" r="3" fill="#38bdf8"/>')),
  },
  {
    id: 'bibata-ice',
    name: '3. Bibata Ice',
    distro: 'Modern Linux',
    previewBg: '#0ea5e9',
    pointerDataUrl: svgCursorUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><path d="M6 3 C6 3 21 13 21 15.5 C21 17 15.5 16.5 14 17.5 C12.5 18.5 10.5 24 8.5 23.5 C6.5 23 6 3 6 3 Z" fill="#e0f2fe" stroke="#0369a1" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
      6,
      4
    ),
    linkDataUrl: svgCursorUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><path d="M6 3 C6 3 21 13 21 15.5 C21 17 15.5 16.5 14 17.5 C12.5 18.5 10.5 24 8.5 23.5 C6.5 23 6 3 6 3 Z" fill="#7dd3fc" stroke="#0c4a6e" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
      6,
      4
    ),
  },
  {
    id: 'capitaine-teal',
    name: '4. Capitaine Teal',
    distro: 'Arch / Manjaro',
    previewBg: '#10b981',
    pointerDataUrl: svgCursorUri(arrowSvg('#10b981', '#ecfdf5')),
    linkDataUrl: svgCursorUri(arrowSvg('#6ee7b7', '#064e3b')),
  },
  {
    id: 'hyprland-dot',
    name: '5. Hyprland Dot',
    distro: 'Wayland Tiling',
    previewBg: '#06b6d4',
    pointerDataUrl: svgCursorUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="6" fill="rgba(110,231,183,0.9)" stroke="#0f172a" stroke-width="2"/><circle cx="13" cy="13" r="10" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.2"/></svg>`,
      13,
      13
    ),
    linkDataUrl: svgCursorUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="4" fill="#ffffff" stroke="#10b981" stroke-width="2.5"/><circle cx="13" cy="13" r="10" fill="none" stroke="#6ee7b7" stroke-width="1.6"/></svg>`,
      13,
      13
    ),
  },
  {
    id: 'nord-frost',
    name: '6. Nord Frost',
    distro: 'Nordic DE',
    previewBg: '#3b82f6',
    pointerDataUrl: svgCursorUri(arrowSvg('#88c0d0', '#2e3440')),
    linkDataUrl: svgCursorUri(arrowSvg('#81a1c1', '#eceff4')),
  },
  {
    id: 'oxygen-neon',
    name: '7. Oxygen Neon',
    distro: 'KDE Legacy',
    previewBg: '#22d3ee',
    pointerDataUrl: svgCursorUri(arrowSvg('#083344', '#22d3ee')),
    linkDataUrl: svgCursorUri(arrowSvg('#22d3ee', '#083344')),
  },
  {
    id: 'deepin-blade',
    name: '8. Deepin Blade',
    distro: 'Deepin OS',
    previewBg: '#6366f1',
    pointerDataUrl: svgCursorUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><polygon points="5,3 22,13 13,16 10,24" fill="#eef2ff" stroke="#4338ca" stroke-width="1.7" stroke-linejoin="round"/></svg>`,
      5,
      3
    ),
    linkDataUrl: svgCursorUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><polygon points="5,3 22,13 13,16 10,24" fill="#818cf8" stroke="#ffffff" stroke-width="1.7" stroke-linejoin="round"/></svg>`,
      5,
      3
    ),
  },
  {
    id: 'plasma-ring',
    name: '9. Plasma Ring',
    distro: 'Fedora KDE',
    previewBg: '#a855f7',
    pointerDataUrl: svgCursorUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><circle cx="14" cy="14" r="9" fill="rgba(168,85,247,0.2)" stroke="#e9d5ff" stroke-width="2"/><circle cx="14" cy="14" r="2.6" fill="#ffffff"/></svg>`,
      14,
      14
    ),
    linkDataUrl: svgCursorUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><circle cx="14" cy="14" r="9" fill="rgba(110,231,183,0.28)" stroke="#6ee7b7" stroke-width="2.2"/><circle cx="14" cy="14" r="3" fill="#ffffff"/></svg>`,
      14,
      14
    ),
  },
  {
    id: 'x11-cross',
    name: '10. X11 Precision',
    distro: 'Classic X11',
    previewBg: '#f43f5e',
    pointerDataUrl: svgCursorUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26"><path d="M13 3 V23 M3 13 H23" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/><circle cx="13" cy="13" r="3.2" fill="#f43f5e" stroke="#ffffff" stroke-width="1.2"/></svg>`,
      13,
      13
    ),
    linkDataUrl: svgCursorUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26"><path d="M13 3 V23 M3 13 H23" stroke="#6ee7b7" stroke-width="2.4" stroke-linecap="round"/><circle cx="13" cy="13" r="3.5" fill="#10b981" stroke="#ffffff" stroke-width="1.2"/></svg>`,
      13,
      13
    ),
  },
];

export interface OsNotificationItem {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  category: 'system' | 'study' | 'media' | 'ai';
  read?: boolean;
  snoozedUntil?: number;
  replies?: Array<{ text: string; at: string }>;
}

export interface FocusScheduleRule {
  id: string;
  name: string;
  enabled: boolean;
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
  days: number[];    // 0=Sun .. 6=Sat
  mutedCategories: Array<OsNotificationItem['category']>;
}

export const DEFAULT_FOCUS_SCHEDULES: FocusScheduleRule[] = [
  {
    id: 'focus-deep-work',
    name: 'Deep Work',
    enabled: false,
    startTime: '09:00',
    endTime: '12:00',
    days: [1, 2, 3, 4, 5],
    mutedCategories: ['system', 'media'],
  },
  {
    id: 'focus-sleep',
    name: 'Night Sleep',
    enabled: false,
    startTime: '23:00',
    endTime: '07:00',
    days: [0, 1, 2, 3, 4, 5, 6],
    mutedCategories: ['system', 'study', 'media', 'ai'],
  },
  {
    id: 'focus-study-sprint',
    name: 'Evening Study',
    enabled: false,
    startTime: '18:00',
    endTime: '20:30',
    days: [1, 2, 3, 4, 5],
    mutedCategories: ['media', 'system'],
  },
];

export type AdaptiveClockFontStyle = 'tall' | 'condensed' | 'sans' | 'editorial' | 'mono';
export type AdaptiveClockStylePreset =
  | 'deer-tall'
  | 'hairline-depth'
  | 'oneui-rounded'
  | 'slim-tall'
  | 'editorial-serif'
  | 'led-stencil'
  | 'analog-dial';

export type AdaptiveClockMaskShape =
  | 'auto-depth'
  | 'mountain-arc'
  | 'circle-frame'
  | 'rounded-card'
  | 'none';

export interface AdaptiveClockConfig {
  stylePreset: AdaptiveClockStylePreset;
  mode: 'auto' | 'manual';
  depthEnabled: boolean;
  fontStyle: AdaptiveClockFontStyle;
  weight: number; // 100 - 800
  scalePct: number; // 50 - 200
  verticalStretchPct: number; // 95 - 165 (One UI tall digit elongation)
  verticalOffsetPx: number; // -160 to 260
  offsetXPx: number; // -340 to 340
  areaWidthPct: number; // 32 to 100
  areaHeightPx: number; // 120 to 380
  numberPaddingX: number; // 0 to 80
  numberPaddingY: number; // 0 to 60
  digitGapPx: number; // -10 to 36
  dateGapPx: number; // -6 to 48
  marginTopPx: number; // -40 to 160
  colorMode: 'auto' | 'custom';
  customColor: string;
  outlineStyle: 'filled' | 'glass-outline';
  horizonCutoffPct: number; // 25 - 82
  edgeSensitivityPct: number; // 15 - 90
  maskShape: AdaptiveClockMaskShape;
  showComplications?: boolean; // Battery % & Screen/Study Time circular gauges
  ledAccentColor?: string; // Glow accent for retro LED stencil clock
}

export interface UploadedClockPresetMeta {
  id: AdaptiveClockStylePreset;
  name: string;
  subtitle: string;
  patch: Partial<AdaptiveClockConfig>;
}

export const UPLOADED_CLOCK_PRESETS: UploadedClockPresetMeta[] = [
  {
    id: 'deer-tall',
    name: 'Tall Adaptive',
    subtitle: 'Narrow vertical depth clock',
    patch: {
      stylePreset: 'deer-tall',
      fontStyle: 'tall',
      weight: 500,
      verticalStretchPct: 132,
      digitGapPx: 2,
      dateGapPx: 6,
      outlineStyle: 'filled',
    },
  },
  {
    id: 'hairline-depth',
    name: 'Hairline Depth',
    subtitle: 'Ultra-thin 19:39 grass style',
    patch: {
      stylePreset: 'hairline-depth',
      fontStyle: 'condensed',
      weight: 200,
      verticalStretchPct: 142,
      digitGapPx: 4,
      dateGapPx: 8,
      outlineStyle: 'filled',
    },
  },
  {
    id: 'oneui-rounded',
    name: 'One UI 17 Tall',
    subtitle: 'Pastel & bold lockscreen gauges',
    patch: {
      stylePreset: 'oneui-rounded',
      fontStyle: 'condensed',
      weight: 700,
      verticalStretchPct: 134,
      digitGapPx: 0,
      dateGapPx: 6,
      outlineStyle: 'filled',
      showComplications: false,
    },
  },
  {
    id: 'slim-tall',
    name: 'Slim Light',
    subtitle: 'Tall 20:38 subject tuck',
    patch: {
      stylePreset: 'slim-tall',
      fontStyle: 'condensed',
      weight: 300,
      verticalStretchPct: 136,
      digitGapPx: -2,
      dateGapPx: 4,
      outlineStyle: 'filled',
    },
  },
  {
    id: 'editorial-serif',
    name: 'Editorial Serif',
    subtitle: 'Classic contrast depth',
    patch: {
      stylePreset: 'editorial-serif',
      fontStyle: 'editorial',
      weight: 600,
      verticalStretchPct: 108,
      digitGapPx: 2,
      dateGapPx: 6,
      outlineStyle: 'filled',
    },
  },
  {
    id: 'led-stencil',
    name: 'Retro LED Stencil',
    subtitle: 'Neon green matrix & Alarm/Timer',
    patch: {
      stylePreset: 'led-stencil',
      fontStyle: 'mono',
      weight: 700,
      verticalStretchPct: 100,
      digitGapPx: 4,
      dateGapPx: 8,
      outlineStyle: 'filled',
      ledAccentColor: '#22c55e',
    },
  },
  {
    id: 'analog-dial',
    name: 'Frosted Analog 12',
    subtitle: 'One UI 17 numeral dial + gauges',
    patch: {
      stylePreset: 'analog-dial',
      fontStyle: 'sans',
      weight: 500,
      verticalStretchPct: 100,
      digitGapPx: 2,
      dateGapPx: 6,
      outlineStyle: 'filled',
      showComplications: false,
    },
  },
];

export const DEFAULT_ADAPTIVE_CLOCK: AdaptiveClockConfig = {
  stylePreset: 'oneui-rounded',
  mode: 'auto',
  depthEnabled: true,
  fontStyle: 'condensed',
  weight: 700,
  scalePct: 118,
  verticalStretchPct: 134,
  verticalOffsetPx: 10,
  offsetXPx: 0,
  areaWidthPct: 74,
  areaHeightPx: 210,
  numberPaddingX: 24,
  numberPaddingY: 14,
  digitGapPx: 2,
  dateGapPx: 6,
  marginTopPx: 0,
  colorMode: 'auto',
  customColor: '#f8fafc',
  outlineStyle: 'filled',
  horizonCutoffPct: 48,
  edgeSensitivityPct: 56,
  maskShape: 'auto-depth',
  showComplications: false,
  ledAccentColor: '#22c55e',
};

export interface MagicPointerConfig {
  enabled: boolean;
  trailEnabled: boolean;
  glowEnabled: boolean;
  smartActionsEnabled: boolean;
  accentColor: string;
}

export const DEFAULT_MAGIC_POINTER: MagicPointerConfig = {
  enabled: true,
  trailEnabled: true,
  glowEnabled: true,
  smartActionsEnabled: true,
  accentColor: '#38bdf8',
};

export type StatusBatteryStyle =
  | 'segmented-4'
  | 'green-solid'
  | 'green-bolt'
  | 'green-leaf'
  | 'plus-minus'
  | 'car-battery';

export type StatusSignalStyle = 'bars' | 'dots';

export type NotchShape = 'pill' | 'squircle' | 'macbook-notch' | 'teardrop' | 'capsule-wide';
export type NotchSize = 'compact' | 'standard' | 'expanded';
export type NotchStyle =
  | 'obsidian'
  | 'liquid-glass'
  | 'aurora-glow'
  | 'minimal-dot'
  | 'mint-horizon'
  | 'frost-ridge'
  | 'graphite-bar'
  | 'crystal-edge'
  | 'emerald-halo'
  | 'midnight-bezel';

export interface NotchStyleOption {
  id: NotchStyle;
  label: string;
  desc: string;
  connectedClass: string;
  earColor: string;
}

export const NOTCH_STYLE_OPTIONS: NotchStyleOption[] = [
  {
    id: 'obsidian',
    label: '1. Obsidian Margin',
    desc: 'Deep matte bezel fused flush to top edge',
    connectedClass: 'bg-black/95 border-b border-x border-white/14 shadow-[0_10px_28px_rgba(0,0,0,0.65)]',
    earColor: 'rgba(0,0,0,0.95)',
  },
  {
    id: 'liquid-glass',
    label: '2. Liquid Glass',
    desc: 'Refractive frosted glass joined to top margin',
    connectedClass: 'bg-slate-900/50 backdrop-blur-3xl border-b border-x border-white/30 shadow-[0_10px_28px_rgba(0,0,0,0.38),inset_0_-1px_0_rgba(255,255,255,0.28)]',
    earColor: 'rgba(15,23,42,0.5)',
  },
  {
    id: 'aurora-glow',
    label: '3. Aurora Margin',
    desc: 'Mint-to-indigo soft horizon rim',
    connectedClass: 'bg-gradient-to-r from-slate-950/92 via-emerald-950/88 to-indigo-950/92 border-b border-x border-emerald-300/45 shadow-[0_10px_30px_rgba(16,185,129,0.28)]',
    earColor: 'rgba(2,6,23,0.92)',
  },
  {
    id: 'minimal-dot',
    label: '4. Quiet Hairline',
    desc: 'Ultra-thin serene black strip',
    connectedClass: 'bg-black/82 border-b border-x border-white/10 shadow-[0_6px_18px_rgba(0,0,0,0.42)]',
    earColor: 'rgba(0,0,0,0.82)',
  },
  {
    id: 'mint-horizon',
    label: '5. Mint Zen Cutout',
    desc: 'Soft mint-tinted frosted notch',
    connectedClass: 'bg-emerald-950/70 backdrop-blur-2xl border-b border-x border-emerald-300/38 shadow-[0_10px_26px_rgba(16,185,129,0.22)]',
    earColor: 'rgba(2,44,34,0.7)',
  },
  {
    id: 'frost-ridge',
    label: '6. Arctic Frost',
    desc: 'Luminous pale ice translucent edge',
    connectedClass: 'bg-white/16 backdrop-blur-3xl border-b border-x border-white/40 shadow-[0_10px_28px_rgba(148,163,184,0.28)]',
    earColor: 'rgba(255,255,255,0.16)',
  },
  {
    id: 'graphite-bar',
    label: '7. Graphite Blade',
    desc: 'Sleek flat anodized aluminum tone',
    connectedClass: 'bg-zinc-900/90 backdrop-blur-xl border-b border-x border-zinc-400/25 shadow-[0_10px_24px_rgba(0,0,0,0.52)]',
    earColor: 'rgba(24,24,27,0.9)',
  },
  {
    id: 'crystal-edge',
    label: '8. Crystal Specular',
    desc: 'Clear refractive rim with cyan shimmer',
    connectedClass: 'bg-sky-950/48 backdrop-blur-3xl border-b border-x border-sky-200/42 shadow-[0_10px_28px_rgba(56,189,248,0.25)]',
    earColor: 'rgba(8,47,73,0.48)',
  },
  {
    id: 'emerald-halo',
    label: '9. Emerald Whisper',
    desc: 'Dark carbon core with quiet mint glow',
    connectedClass: 'bg-neutral-950/92 border-b border-x border-emerald-400/40 shadow-[0_8px_28px_rgba(52,211,153,0.24)]',
    earColor: 'rgba(10,10,10,0.92)',
  },
  {
    id: 'midnight-bezel',
    label: '10. Midnight Bezel',
    desc: 'Seamless slate-navy hardware arch',
    connectedClass: 'bg-slate-950/95 border-b border-x border-indigo-300/28 shadow-[0_12px_30px_rgba(15,23,42,0.72)]',
    earColor: 'rgba(2,6,23,0.95)',
  },
];

export type NotchPlace = 'top-center' | 'top-left' | 'top-right' | 'bottom-center';

export interface StatusBarConfig {
  // Individual top-bar icon & module toggles (add or remove any icon)
  showStartButton: boolean;
  showAppTitle: boolean;
  showNavLinks: boolean;
  showPomodoro: boolean;
  showMediaChip: boolean;
  showWeatherChip: boolean;
  showCpu: boolean;
  showMemory: boolean;
  showNetSpeed: boolean;
  showSignal: boolean;
  signalStyle: StatusSignalStyle;
  showWifi: boolean;
  showBattery: boolean;
  showBatteryPercent: boolean;
  batteryStyle: StatusBatteryStyle;
  showVolume: boolean;
  showDnd: boolean;
  showAlarm: boolean;
  showHeadphones: boolean;
  showLocation: boolean;
  showDownloadsBadge: boolean;
  showMailAlert: boolean;
  showSplitButton: boolean;
  showDesksButton: boolean;
  showLockButton: boolean;
  showFullscreenButton?: boolean;
  showNotificationsButton: boolean;
  showControlCenterButton: boolean;
  showClock: boolean;
  showUserChip: boolean;
  hideWidgetCorner: boolean;
  showNotch: boolean;
  notchBrand: string;
  notchAlwaysOn: boolean;
  notchShape: NotchShape;
  notchSize: NotchSize;
  notchStyle: NotchStyle;
  notchPlace: NotchPlace;
  autoCloseNotificationsOnHoverOff: boolean;
  showLeftWidgetBar: boolean;
  showRightGestureStrip: boolean;
  hoverOpenNotifications: boolean;
  hoverOpenControlCenter: boolean;
  topBarSurface: 'blurred' | 'transparent';
  topBarOpacityPct: number; // 0 - 85
  topBarBlurPx: number; // 0 - 36
  islandMinimalist: boolean;
  settingIslandMinimalist: boolean;
  hideSettingIsland?: boolean;
  startMenuMacIcon?: boolean;
  mergedDevices: string[];
}

export interface CompanionDeviceMeta {
  id: string;
  name: string;
  kind: 'phone' | 'tablet' | 'watch' | 'buds';
  batteryPct: number;
  capability: string;
  accent: string;
}

export const COMPANION_DEVICES: CompanionDeviceMeta[] = [
  {
    id: 'galaxy-phone',
    name: 'Galaxy S26 Ultra',
    kind: 'phone',
    batteryPct: 86,
    capability: 'Clipboard · Calls · Hotspot',
    accent: '#38bdf8',
  },
  {
    id: 'catalyst-tab',
    name: 'Catalyst Tab Pro',
    kind: 'tablet',
    batteryPct: 74,
    capability: 'Extended Display · Notes',
    accent: '#6ee7b7',
  },
  {
    id: 'watch-8',
    name: 'Catalyst Watch 8',
    kind: 'watch',
    batteryPct: 91,
    capability: 'Heart · Alarms · Unlock',
    accent: '#fbbf24',
  },
  {
    id: 'buds-pro',
    name: 'Studio Buds Pro',
    kind: 'buds',
    batteryPct: 95,
    capability: 'Spatial 360° Audio Handoff',
    accent: '#c084fc',
  },
];

export const DEFAULT_STATUS_BAR_CONFIG: StatusBarConfig = {
  showStartButton: true,
  showAppTitle: true,
  showNavLinks: true,
  showPomodoro: true,
  showMediaChip: true,
  showWeatherChip: false,
  showCpu: false,
  showMemory: false,
  showNetSpeed: true,
  showSignal: true,
  signalStyle: 'bars',
  showWifi: true,
  showBattery: false,
  showBatteryPercent: false,
  batteryStyle: 'green-solid',
  showVolume: false,
  showDnd: false,
  showAlarm: true,
  showHeadphones: false,
  showLocation: false,
  showDownloadsBadge: false,
  showMailAlert: false,
  showSplitButton: true,
  showDesksButton: true,
  showLockButton: true,
  showFullscreenButton: true,
  showNotificationsButton: true,
  showControlCenterButton: true,
  showClock: true,
  showUserChip: true,
  hideWidgetCorner: true,
  showNotch: true,
  notchBrand: 'Catalyst 28',
  notchAlwaysOn: true,
  notchShape: 'pill',
  notchSize: 'standard',
  notchStyle: 'obsidian',
  notchPlace: 'top-center',
  autoCloseNotificationsOnHoverOff: true,
  showLeftWidgetBar: true,
  showRightGestureStrip: true,
  hoverOpenNotifications: true,
  hoverOpenControlCenter: true,
  topBarSurface: 'blurred',
  topBarOpacityPct: 26,
  topBarBlurPx: 24,
  islandMinimalist: false,
  settingIslandMinimalist: false,
  hideSettingIsland: false,
  startMenuMacIcon: true,
  mergedDevices: [],
};

// Strictly Mutually Exclusive Live Activity Mode (One UI 17: Samsung Now Bar OR iOS Dynamic Island OR Off)
export type LivePillMode = 'none' | 'now-bar' | 'dynamic-island';

export type NowBarCapsuleId =
  | 'music'
  | 'clock-timer'
  | 'voice-recorder'
  | 'flashlight'
  | 'battery-charging'
  | 'now-brief'
  | 'ongoing-calls'
  | 'modes-routines'
  | 'study-health'
  | 'other-live';

export interface NowBarCapsuleItemConfig {
  id: NowBarCapsuleId;
  label: string;
  enabled: boolean;
  colorOverride: string; // '' = Global
}

export const DEFAULT_NOW_BAR_CAPSULES: NowBarCapsuleItemConfig[] = [
  { id: 'music', label: 'Music & Multimedia', enabled: true, colorOverride: '' },
  { id: 'clock-timer', label: 'Clock, Timer & Stopwatch', enabled: true, colorOverride: '' },
  { id: 'voice-recorder', label: 'Voice Recorder', enabled: true, colorOverride: '' },
  { id: 'flashlight', label: 'Flashlight', enabled: true, colorOverride: '' },
  { id: 'battery-charging', label: 'Battery & Charging', enabled: true, colorOverride: '' },
  { id: 'now-brief', label: 'Now Brief & Catalyst AI', enabled: true, colorOverride: '' },
  { id: 'ongoing-calls', label: 'Ongoing Calls', enabled: true, colorOverride: '' },
  { id: 'modes-routines', label: 'Modes & Routines', enabled: true, colorOverride: '' },
  { id: 'study-health', label: 'Study, Tasks & Health', enabled: true, colorOverride: '' },
  { id: 'other-live', label: 'Other Live Activities', enabled: true, colorOverride: '' },
];

export type NowBarPosition = 'bottom-left' | 'bottom-center' | 'bottom-right';

export type NowBarAnimationId =
  | 'transparent-refraction'
  | 'transparent-mist'
  | 'transparent-prism-rim'
  | 'transparent-ghost-float'
  | 'transparent-rain-blur'
  | 'aurora-pulse'
  | 'liquid-float'
  | 'jelly-breathe'
  | 'neon-shimmer'
  | 'prism-glide'
  | 'heartbeat-pop'
  | 'zen-drift'
  | 'elastic-bounce'
  | 'cyber-scan'
  | 'halo-bloom'
  | 'pendulum-sway'
  | 'wave-ripple'
  | 'crystal-spark'
  | 'silk-morph'
  | 'orbit-tilt'
  | 'comet-sweep'
  | 'velvet-fade'
  | 'magnetic-snap'
  | 'starlight-twinkle'
  | 'kinetic-zoom';

export interface NowBarAnimationMeta {
  id: NowBarAnimationId;
  name: string;
  desc: string;
  transparentEffect?: boolean;
}

export const NOW_BAR_ANIMATIONS: NowBarAnimationMeta[] = [
  { id: 'transparent-refraction', name: 'T1. Crystal Refraction', desc: 'Ultra-clear glass light bending shimmer', transparentEffect: true },
  { id: 'transparent-mist', name: 'T2. Glass Mist Veil', desc: 'Translucent vapor breathing on crystal glass', transparentEffect: true },
  { id: 'transparent-prism-rim', name: 'T3. Prism Rim Glow', desc: 'Iridescent hairline glass border sweep', transparentEffect: true },
  { id: 'transparent-ghost-float', name: 'T4. Ghost Float', desc: 'Weightless near-invisible transparent hover', transparentEffect: true },
  { id: 'transparent-rain-blur', name: 'T5. Liquid Lens Ripple', desc: 'Clear raindrop refraction lens pulse', transparentEffect: true },
  { id: 'aurora-pulse', name: '1. Aurora Pulse', desc: 'Luminous breathing aura ring' },
  { id: 'liquid-float', name: '2. Liquid Float', desc: 'Zero-gravity capsule bob' },
  { id: 'jelly-breathe', name: '3. Jelly Breathe', desc: 'Soft organic stretch & squash' },
  { id: 'neon-shimmer', name: '4. Neon Shimmer', desc: 'Irradiant border sweep' },
  { id: 'prism-glide', name: '5. Prism Glide', desc: 'Chromatic hue spectrum flow' },
  { id: 'heartbeat-pop', name: '6. Heartbeat Pop', desc: 'Double-beat tactile impulse' },
  { id: 'zen-drift', name: '7. Zen Drift', desc: 'Calm horizontal horizon sway' },
  { id: 'elastic-bounce', name: '8. Elastic Bounce', desc: 'Springy vertical cadence' },
  { id: 'cyber-scan', name: '9. Cyber Scan', desc: 'Laser highlight sweep' },
  { id: 'halo-bloom', name: '10. Halo Bloom', desc: 'Soft expanding shadow bloom' },
  { id: 'pendulum-sway', name: '11. Pendulum Sway', desc: 'Gentle 1° harmonic rock' },
  { id: 'wave-ripple', name: '12. Wave Ripple', desc: 'Oceanic contour undulation' },
  { id: 'crystal-spark', name: '13. Crystal Spark', desc: 'Crisp glass brightness gleam' },
  { id: 'silk-morph', name: '14. Silk Morph', desc: 'Fluid pill corner breathing' },
  { id: 'orbit-tilt', name: '15. Orbit Tilt', desc: 'Spatial 3D perspective poise' },
  { id: 'comet-sweep', name: '16. Comet Sweep', desc: 'Diagonal light sheen streak' },
  { id: 'velvet-fade', name: '17. Velvet Fade', desc: 'Smooth translucent mist pulse' },
  { id: 'magnetic-snap', name: '18. Magnetic Snap', desc: 'Quick precision settle cadence' },
  { id: 'starlight-twinkle', name: '19. Starlight Spark', desc: 'Subtle crystalline contrast pulse' },
  { id: 'kinetic-zoom', name: '20. Kinetic Zoom', desc: 'Rhythmic micro-zoom cadence' },
];

export interface NowBarConfig {
  enabledOnDesktop: boolean;
  enabledOnLockscreen: boolean;
  position: NowBarPosition;
  transparentMode: boolean;
  transparentOpacityPct: number; // 0 - 45
  colorMode: 'transparent' | 'solid' | 'wallpaper' | 'gradient' | 'image';
  solidColor: string;
  gradientPreset: 'teal-pink' | 'amber-gold' | 'midnight-indigo' | 'emerald-cyan';
  imagePresetUrl: string;
  artisticStyle: 'original' | 'duotone' | 'noir' | 'pixel' | 'cinema';
  scrimPct: number; // 0 - 80
  scrimStyle: 'uniform' | 'reading';
  hideBgOnAod: boolean;
  animationId: NowBarAnimationId;
  capsules: NowBarCapsuleItemConfig[];
}

export const DEFAULT_NOW_BAR_CONFIG: NowBarConfig = {
  enabledOnDesktop: true,
  enabledOnLockscreen: true,
  position: 'bottom-left',
  transparentMode: true,
  transparentOpacityPct: 12,
  colorMode: 'transparent',
  solidColor: '#1e293b',
  gradientPreset: 'teal-pink',
  imagePresetUrl: '/assets/aistudio/strip_app_a3b12371.png',
  artisticStyle: 'cinema',
  scrimPct: 8,
  scrimStyle: 'uniform',
  hideBgOnAod: false,
  animationId: 'transparent-refraction',
  capsules: DEFAULT_NOW_BAR_CAPSULES,
};

export interface DynamicIslandConfig {
  enabledOnDesktop: boolean;
  enabledOnLockscreen: boolean;
  showMusic: boolean;
  showTimer: boolean;
  showDownloads: boolean;
  showSystemEvents: boolean;
  showOpenAppNotifs: boolean;
  ambientGlow: boolean;
  pillOutline: boolean;
  showCardHeader: boolean;
  originalIconColors: boolean;
  waveformMotion: 'react-audio' | 'smooth' | 'off';
  animationSpeed: 'default' | 'snappy' | 'gentle';
  lowPerformanceMode: boolean;
  minimalistMode: boolean;
  placeMode: NotchPlace;
  scalePct: number; // 80 - 135
  offsetXPx: number; // -200 to 200
  cardDurationSec: number; // 3 - 15
}

export const DEFAULT_DYNAMIC_ISLAND_CONFIG: DynamicIslandConfig = {
  enabledOnDesktop: true,
  enabledOnLockscreen: true,
  showMusic: true,
  showTimer: true,
  showDownloads: true,
  showSystemEvents: true,
  showOpenAppNotifs: true,
  ambientGlow: true,
  pillOutline: true,
  showCardHeader: true,
  originalIconColors: true,
  waveformMotion: 'react-audio',
  animationSpeed: 'default',
  lowPerformanceMode: false,
  minimalistMode: false,
  placeMode: 'top-center',
  scalePct: 100,
  offsetXPx: 0,
  cardDurationSec: 5,
};

export type AppIconPack = 'macos26' | 'oneui17-3d' | 'classic';

export interface OneUiMediaPrefs {
  iconPack: AppIconPack;
  hideMusicPopup: boolean;
  subtitleTransparent: boolean;
  subtitleOpacityPct: number; // 0 - 95
}

export const DEFAULT_ONEUI_MEDIA_PREFS: OneUiMediaPrefs = {
  iconPack: 'macos26',
  hideMusicPopup: true,
  subtitleTransparent: false,
  subtitleOpacityPct: 28,
};

export type SnowPaletteId =
  | 'music-widget'
  | 'frost'
  | 'aurora'
  | 'sunset'
  | 'prism'
  | 'cyber'
  | 'track-aura'
  | 'custom';

export interface SnowPaletteMeta {
  id: SnowPaletteId;
  name: string;
  colors: string[];
  pileGradient: [string, string];
}

export const SNOW_PALETTES: SnowPaletteMeta[] = [
  {
    id: 'music-widget',
    name: 'Music Widget Sync',
    colors: ['#7dd3fc', '#a855f7', '#ffffff'],
    pileGradient: ['rgba(240, 249, 255, 0.9)', 'rgba(125, 211, 252, 0.52)'],
  },
  {
    id: 'frost',
    name: 'Crystal Frost',
    colors: ['#ffffff', '#e0f2fe', '#bae6fd'],
    pileGradient: ['rgba(240, 249, 255, 0.92)', 'rgba(186, 230, 253, 0.58)'],
  },
  {
    id: 'aurora',
    name: 'Aurora Mint',
    colors: ['#a7f3d0', '#6ee7b7', '#38bdf8', '#e0f2fe'],
    pileGradient: ['rgba(167, 243, 208, 0.88)', 'rgba(56, 189, 248, 0.52)'],
  },
  {
    id: 'sunset',
    name: 'Sunset Coral',
    colors: ['#fda4af', '#fdba74', '#fde047', '#fff1f2'],
    pileGradient: ['rgba(253, 186, 116, 0.86)', 'rgba(251, 113, 133, 0.5)'],
  },
  {
    id: 'prism',
    name: 'Iridescent Prism',
    colors: ['#f472b6', '#a78bfa', '#38bdf8', '#6ee7b7', '#fde047'],
    pileGradient: ['rgba(196, 181, 253, 0.88)', 'rgba(56, 189, 248, 0.52)'],
  },
  {
    id: 'cyber',
    name: 'Cyber Neon',
    colors: ['#22d3ee', '#34d399', '#818cf8'],
    pileGradient: ['rgba(34, 211, 238, 0.86)', 'rgba(16, 185, 129, 0.52)'],
  },
  {
    id: 'track-aura',
    name: 'Track Reactive',
    colors: ['#6ee7b7', '#ffffff', '#38bdf8'],
    pileGradient: ['rgba(255, 255, 255, 0.9)', 'rgba(110, 231, 183, 0.55)'],
  },
  {
    id: 'custom',
    name: 'Custom Tint',
    colors: ['#ffffff', '#bae6fd', '#6ee7b7'],
    pileGradient: ['rgba(241, 245, 249, 0.9)', 'rgba(148, 163, 184, 0.55)'],
  },
];

export type SnowEmitterMode = 'bottom-fountain' | 'top-rain';

export interface SnowSettingsConfig {
  palette: SnowPaletteId;
  syncWithMusicWidget?: boolean;
  customColor: string;
  emitterMode?: SnowEmitterMode;
  bottomPileEnabled: boolean;
  maxPileHeightPx: number; // 18 - 110
  audioReactive: boolean;
  bassSensitivity: number; // 0.3 - 2.4
  baseCount: number; // 24 - 160
  minSize: number; // 1.2 - 5
  maxSize: number; // 4 - 14
  fallSpeed: number; // 0.4 - 2.4
}

export const DEFAULT_SNOW_CONFIG: SnowSettingsConfig = {
  palette: 'music-widget',
  syncWithMusicWidget: true,
  customColor: '#e0f2fe',
  emitterMode: 'bottom-fountain',
  bottomPileEnabled: true,
  maxPileHeightPx: 44,
  audioReactive: true,
  bassSensitivity: 1.4,
  baseCount: 72,
  minSize: 1.8,
  maxSize: 6.5,
  fallSpeed: 1.0,
};

export type ChargingAnimationStyle =
  | 'plasma-vortex'
  | 'emerald-surge'
  | 'cryo-snowfall'
  | 'solar-ripple'
  | 'prism-wave';

export type ChargingDurationSec = 15 | 60 | 120 | 0;

export interface ChargingAnimationMeta {
  id: ChargingAnimationStyle;
  name: string;
  shortName: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  wattageLabel: string;
}

export const CHARGING_ANIMATION_STYLES: ChargingAnimationMeta[] = [
  {
    id: 'plasma-vortex',
    name: '1. Plasma Vortex',
    shortName: 'Plasma',
    tagline: 'Dual violet concentric rings + bottom plasma fountain',
    primaryColor: '#a855f7',
    secondaryColor: '#e879f9',
    wattageLabel: 'SUPER FAST · 45W PLASMA',
  },
  {
    id: 'emerald-surge',
    name: '2. Emerald Hyper-Charge',
    shortName: 'Hyper',
    tagline: 'Rotating cyan-emerald turbine arcs + surge stream',
    primaryColor: '#10b981',
    secondaryColor: '#38bdf8',
    wattageLabel: 'HYPER CHARGE · 65W TURBO',
  },
  {
    id: 'cryo-snowfall',
    name: '3. Cryo Snow-Orbital',
    shortName: 'Cryo Snow',
    tagline: 'Frosted crystal ring + bottom charging snowballs',
    primaryColor: '#7dd3fc',
    secondaryColor: '#ffffff',
    wattageLabel: 'CRYO COOL · 35W FROST',
  },
  {
    id: 'solar-ripple',
    name: '4. Solar Mag-Pulse',
    shortName: 'Solar Mag',
    tagline: 'Expanding amber magnetic shockwaves + golden sparks',
    primaryColor: '#f59e0b',
    secondaryColor: '#fde047',
    wattageLabel: 'MAG PULSE · 50W SOLAR',
  },
  {
    id: 'prism-wave',
    name: '5. Iridescent Fluid',
    shortName: 'Prism Wave',
    tagline: 'Liquid chromatic sphere + multicolor rising orbs',
    primaryColor: '#f472b6',
    secondaryColor: '#6ee7b7',
    wattageLabel: 'PRISM FLOW · 80W ULTRA',
  },
];

export interface ChargingAnimationConfig {
  style: ChargingAnimationStyle;
  durationSec: ChargingDurationSec;
  musicWidgetStyle: ChargingAnimationStyle;
  musicWidgetChargerFx: boolean;
}

export const DEFAULT_CHARGING_CONFIG: ChargingAnimationConfig = {
  style: 'plasma-vortex',
  durationSec: 60,
  musicWidgetStyle: 'cryo-snowfall',
  musicWidgetChargerFx: true,
};

const CHARGING_CONFIG_KEY = 'catalyst_charging_config_v1';

export function loadChargingConfig(): ChargingAnimationConfig {
  if (typeof window === 'undefined') return DEFAULT_CHARGING_CONFIG;
  try {
    const raw = window.localStorage.getItem(CHARGING_CONFIG_KEY);
    if (!raw) return DEFAULT_CHARGING_CONFIG;
    return {
      ...DEFAULT_CHARGING_CONFIG,
      ...(JSON.parse(raw) as Partial<ChargingAnimationConfig>),
    };
  } catch {
    return DEFAULT_CHARGING_CONFIG;
  }
}

export function saveChargingConfig(cfg: ChargingAnimationConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CHARGING_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export interface HomeWidgetsVisibility {
  aiBar: boolean;
  workAlarms: boolean;
  liveMedia: boolean;
  clock: boolean;
  lockFingerprint: boolean;
  zenRing: boolean;
}

export const DEFAULT_HOME_WIDGETS: HomeWidgetsVisibility = {
  aiBar: true,
  workAlarms: true,
  liveMedia: true,
  clock: true,
  lockFingerprint: true,
  zenRing: true,
};

export type ScreensaverIdleSec = 0 | 60 | 180 | 300;

export interface SavedClockLook {
  id: string;
  name: string;
  savedAt: string;
  config: AdaptiveClockConfig;
  wallpaperPreset?: string;
}

const SAVED_CLOCK_LOOKS_KEY = 'catalyst_saved_clock_looks_v1';
const LEGACY_SAVED_CLOCK_LOOKS_KEY = 'semii_saved_clock_looks_v1';

const HOME_CLOCK_KEY = 'catalyst_home_clock_v1';
const LOCK_CLOCK_KEY = 'catalyst_lock_clock_v1';
const LEGACY_CLOCK_KEY = 'semii_adaptive_clock_v2';

const HIDE_POWER_SCREENTIME_MIGRATION_KEY = 'catalyst_hide_power_screentime_v1';

export function loadHomeClockConfig(): AdaptiveClockConfig {
  if (typeof window === 'undefined') return DEFAULT_ADAPTIVE_CLOCK;
  try {
    const raw =
      window.localStorage.getItem(HOME_CLOCK_KEY) ||
      window.localStorage.getItem(LEGACY_CLOCK_KEY);
    if (!raw) return DEFAULT_ADAPTIVE_CLOCK;
    const parsed = { ...DEFAULT_ADAPTIVE_CLOCK, ...(JSON.parse(raw) as Partial<AdaptiveClockConfig>) };
    if (!window.localStorage.getItem(HIDE_POWER_SCREENTIME_MIGRATION_KEY)) {
      parsed.showComplications = false;
    }
    return parsed;
  } catch {
    return DEFAULT_ADAPTIVE_CLOCK;
  }
}

export function saveHomeClockConfig(cfg: AdaptiveClockConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HIDE_POWER_SCREENTIME_MIGRATION_KEY, '1');
    window.localStorage.setItem(HOME_CLOCK_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function loadLockClockConfig(): AdaptiveClockConfig {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_ADAPTIVE_CLOCK, stylePreset: 'oneui-rounded', weight: 700, verticalOffsetPx: 6, showComplications: false };
  }
  try {
    const raw = window.localStorage.getItem(LOCK_CLOCK_KEY);
    if (!raw) {
      return {
        ...DEFAULT_ADAPTIVE_CLOCK,
        stylePreset: 'oneui-rounded',
        fontStyle: 'condensed',
        weight: 700,
        verticalOffsetPx: 6,
        showComplications: false,
      };
    }
    const parsed = { ...DEFAULT_ADAPTIVE_CLOCK, ...(JSON.parse(raw) as Partial<AdaptiveClockConfig>) };
    if (!window.localStorage.getItem(HIDE_POWER_SCREENTIME_MIGRATION_KEY)) {
      parsed.showComplications = false;
    }
    return parsed;
  } catch {
    return DEFAULT_ADAPTIVE_CLOCK;
  }
}

export function saveLockClockConfig(cfg: AdaptiveClockConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HIDE_POWER_SCREENTIME_MIGRATION_KEY, '1');
    window.localStorage.setItem(LOCK_CLOCK_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function loadSavedClockLooks(): SavedClockLook[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw =
      window.localStorage.getItem(SAVED_CLOCK_LOOKS_KEY) ||
      window.localStorage.getItem(LEGACY_SAVED_CLOCK_LOOKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedClockLook[]) : [];
  } catch {
    return [];
  }
}

export function saveClockLooks(looks: SavedClockLook[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVED_CLOCK_LOOKS_KEY, JSON.stringify(looks));
  } catch {
    // ignore quota errors
  }
}

export interface DockThemeConfig {
  imageUrl: string | null;
  name?: string;
  opacityPct: number; // 15 - 100
}

export const DEFAULT_DOCK_THEME: DockThemeConfig = {
  imageUrl: null,
  name: undefined,
  opacityPct: 72,
};

const DOCK_THEME_KEY = 'catalyst_dock_theme_v1';

export function loadDockTheme(): DockThemeConfig {
  if (typeof window === 'undefined') return DEFAULT_DOCK_THEME;
  try {
    const raw = window.localStorage.getItem(DOCK_THEME_KEY);
    if (!raw) return DEFAULT_DOCK_THEME;
    return {
      ...DEFAULT_DOCK_THEME,
      ...(JSON.parse(raw) as Partial<DockThemeConfig>),
    };
  } catch {
    return DEFAULT_DOCK_THEME;
  }
}

export function saveDockTheme(cfg: DockThemeConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DOCK_THEME_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage quota errors
  }
}

export async function resizeDockThemeFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxW = 960;
        const maxH = 220;
        const scale = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.max(64, Math.round(img.width * scale));
        const h = Math.max(32, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/webp', 0.86);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Invalid image file'));
    };
    img.src = objectUrl;
  });
}

export interface UploadedDockThemePreset {
  id: string;
  name: string;
  subtitle: string;
  imageUrl: string;
  defaultOpacityPct: number;
}

function svgBannerUri(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;
}

export const UPLOADED_TASKBAR_THEMES: UploadedDockThemePreset[] = [
  {
    id: 'tahoe-liquid',
    name: 'Tahoe Liquid Wave',
    subtitle: 'Blue glass horizon',
    imageUrl: svgBannerUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="100" viewBox="0 0 640 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0c4a6e"/><stop offset="50%" stop-color="#0284c7"/><stop offset="100%" stop-color="#1e1b4b"/></linearGradient></defs><rect width="640" height="100" fill="url(#g)"/></svg>`
    ),
    defaultOpacityPct: 68,
  },
  {
    id: 'nava-frosted',
    name: 'Nava OS Frosted Glass',
    subtitle: 'Ultra-light pastel frosted dock',
    imageUrl: svgBannerUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="100" viewBox="0 0 640 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="50%" stop-color="#475569"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="640" height="100" fill="url(#g)"/></svg>`
    ),
    defaultOpacityPct: 64,
  },
  {
    id: 'sequoia-frost',
    name: 'Sequoia Forest Dusk',
    subtitle: 'Emerald canopy gradient strip',
    imageUrl: svgBannerUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="100" viewBox="0 0 640 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#064e3b"/><stop offset="50%" stop-color="#059669"/><stop offset="100%" stop-color="#022c22"/></linearGradient></defs><rect width="640" height="100" fill="url(#g)"/></svg>`
    ),
    defaultOpacityPct: 76,
  },
  {
    id: 'twilight-peaks',
    name: 'Twilight Purple Peaks',
    subtitle: 'Starry alpine horizon glow',
    imageUrl: svgBannerUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="100" viewBox="0 0 640 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e1b4b"/><stop offset="55%" stop-color="#6d28d9"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="640" height="100" fill="url(#g)"/></svg>`
    ),
    defaultOpacityPct: 78,
  },
  {
    id: 'sunrise-tarmac',
    name: 'Sunrise Alpine Horizon',
    subtitle: 'Warm amber & cobalt silk',
    imageUrl: svgBannerUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="100" viewBox="0 0 640 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0c4a6e"/><stop offset="55%" stop-color="#d97706"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="640" height="100" fill="url(#g)"/></svg>`
    ),
    defaultOpacityPct: 75,
  },
  {
    id: 'glass-capsules',
    name: 'Liquid Glass Capsules',
    subtitle: 'Refractive frosted prism wave',
    imageUrl: svgBannerUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="100" viewBox="0 0 640 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0e7490"/><stop offset="55%" stop-color="#312e81"/><stop offset="100%" stop-color="#042f2e"/></linearGradient></defs><rect width="640" height="100" fill="url(#g)"/></svg>`
    ),
    defaultOpacityPct: 74,
  },
  {
    id: 'aurora-ribbon',
    name: 'Aurora Silk Ribbon',
    subtitle: 'Mint & cyan luminous wave',
    imageUrl: svgBannerUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="160" viewBox="0 0 960 160"><defs><linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#042f2e"/><stop offset="45%" stop-color="#0f766e"/><stop offset="78%" stop-color="#0284c7"/><stop offset="100%" stop-color="#312e81"/></linearGradient><radialGradient id="g2" cx="28%" cy="35%" r="55%"><stop offset="0%" stop-color="#6ee7b7" stop-opacity="0.72"/><stop offset="100%" stop-color="#6ee7b7" stop-opacity="0"/></radialGradient><radialGradient id="g3" cx="76%" cy="65%" r="50%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.65"/><stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/></radialGradient></defs><rect width="960" height="160" fill="url(#g1)"/><rect width="960" height="160" fill="url(#g2)"/><rect width="960" height="160" fill="url(#g3)"/><path d="M0 108 Q240 42 480 96 T960 72 L960 160 L0 160 Z" fill="rgba(255,255,255,0.12)"/></svg>`
    ),
    defaultOpacityPct: 72,
  },
  {
    id: 'midnight-carbon',
    name: 'Midnight Obsidian Mesh',
    subtitle: 'Smoked indigo & rose prism',
    imageUrl: svgBannerUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="160" viewBox="0 0 960 160"><defs><linearGradient id="m1" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#090d16"/><stop offset="50%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#0f172a"/></linearGradient><radialGradient id="m2" cx="22%" cy="50%" r="48%"><stop offset="0%" stop-color="#a855f7" stop-opacity="0.58"/><stop offset="100%" stop-color="#a855f7" stop-opacity="0"/></radialGradient><radialGradient id="m3" cx="80%" cy="40%" r="46%"><stop offset="0%" stop-color="#f472b6" stop-opacity="0.45"/><stop offset="100%" stop-color="#f472b6" stop-opacity="0"/></radialGradient></defs><rect width="960" height="160" fill="url(#m1)"/><rect width="960" height="160" fill="url(#m2)"/><rect width="960" height="160" fill="url(#m3)"/></svg>`
    ),
    defaultOpacityPct: 80,
  },
];

export type NotificationToneId = 'chime' | 'crystal' | 'bubble' | 'soft-bell';

export interface NotificationSoundConfig {
  enabled: boolean;
  tone: NotificationToneId;
  volumePct: number;
}

export const NOTIFICATION_TONES: Array<{ id: NotificationToneId; label: string; desc: string }> = [
  { id: 'chime', label: 'Glass Chime', desc: 'Warm two-note harmonic' },
  { id: 'crystal', label: 'Crystal Ping', desc: 'Crisp high shimmer' },
  { id: 'bubble', label: 'Water Drop', desc: 'Soft fluid droplet' },
  { id: 'soft-bell', label: 'Velvet Bell', desc: 'Gentle rounded tone' },
];

export const DEFAULT_NOTIFICATION_SOUND_CONFIG: NotificationSoundConfig = {
  enabled: true,
  tone: 'chime',
  volumePct: 72,
};

const NOTIF_SOUND_KEY = 'catalyst_notif_sound_v1';

export function loadNotificationSoundConfig(): NotificationSoundConfig {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATION_SOUND_CONFIG;
  try {
    const raw = window.localStorage.getItem(NOTIF_SOUND_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_SOUND_CONFIG;
    return {
      ...DEFAULT_NOTIFICATION_SOUND_CONFIG,
      ...(JSON.parse(raw) as Partial<NotificationSoundConfig>),
    };
  } catch {
    return DEFAULT_NOTIFICATION_SOUND_CONFIG;
  }
}

export function saveNotificationSoundConfig(cfg: NotificationSoundConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NOTIF_SOUND_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

export type HomeWidgetKey = keyof HomeWidgetsVisibility;

export type HomeWidgetPositions = Record<HomeWidgetKey, { x: number; y: number }>;

export const DEFAULT_HOME_WIDGET_POSITIONS: HomeWidgetPositions = {
  clock: { x: 0, y: 0 },
  aiBar: { x: 0, y: 0 },
  workAlarms: { x: 0, y: 0 },
  liveMedia: { x: 0, y: 0 },
  lockFingerprint: { x: 0, y: 0 },
  zenRing: { x: 340, y: -40 },
};

const HOME_WIDGET_POS_KEY = 'catalyst_home_widget_positions_v1';

export function loadHomeWidgetPositions(): HomeWidgetPositions {
  if (typeof window === 'undefined') return DEFAULT_HOME_WIDGET_POSITIONS;
  try {
    const raw = window.localStorage.getItem(HOME_WIDGET_POS_KEY);
    if (!raw) return DEFAULT_HOME_WIDGET_POSITIONS;
    const parsed = JSON.parse(raw) as Partial<HomeWidgetPositions>;
    return {
      clock: parsed.clock ?? { x: 0, y: 0 },
      aiBar: parsed.aiBar ?? { x: 0, y: 0 },
      workAlarms: parsed.workAlarms ?? { x: 0, y: 0 },
      liveMedia: parsed.liveMedia ?? { x: 0, y: 0 },
      lockFingerprint: parsed.lockFingerprint ?? { x: 0, y: 0 },
      zenRing: parsed.zenRing ?? { x: 340, y: -40 },
    };
  } catch {
    return DEFAULT_HOME_WIDGET_POSITIONS;
  }
}

export function saveHomeWidgetPositions(pos: HomeWidgetPositions): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HOME_WIDGET_POS_KEY, JSON.stringify(pos));
  } catch {
    // ignore storage errors
  }
}





