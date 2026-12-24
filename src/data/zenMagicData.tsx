import React from 'react';
import { DAYS_OF_WEEK, type DayOfWeekName } from './studyTypes';

export interface ZenDayTheme {
  day: DayOfWeekName;
  short: string;
  sigilName: string;
  defaultColor: string;
  glowRgba: string;
  mantra: string;
}

export const ZEN_DAY_THEMES: ZenDayTheme[] = [
  {
    day: 'Monday',
    short: 'MON',
    sigilName: 'Crescent Bloom',
    defaultColor: '#34d399', // Moon Mint
    glowRgba: 'rgba(52, 211, 153, 0.55)',
    mantra: 'Begin quietly, move steadily.',
  },
  {
    day: 'Tuesday',
    short: 'TUE',
    sigilName: 'Crimson Spark',
    defaultColor: '#fb7185', // Rose Ember
    glowRgba: 'rgba(251, 113, 133, 0.55)',
    mantra: 'Channel calm energy into focus.',
  },
  {
    day: 'Wednesday',
    short: 'WED',
    sigilName: 'Wave Lotus',
    defaultColor: '#38bdf8', // Ocean Cyan
    glowRgba: 'rgba(56, 189, 248, 0.55)',
    mantra: 'Flow smoothly through every task.',
  },
  {
    day: 'Thursday',
    short: 'THU',
    sigilName: 'Astral Spiral',
    defaultColor: '#a78bfa', // Astral Violet
    glowRgba: 'rgba(167, 139, 250, 0.55)',
    mantra: 'Expand clarity with gentle rhythm.',
  },
  {
    day: 'Friday',
    short: 'FRI',
    sigilName: 'Solar Crest',
    defaultColor: '#fbbf24', // Solar Amber
    glowRgba: 'rgba(251, 191, 36, 0.55)',
    mantra: 'Finish strong with serene pride.',
  },
  {
    day: 'Saturday',
    short: 'SAT',
    sigilName: 'Petal Crown',
    defaultColor: '#f472b6', // Lotus Rose
    glowRgba: 'rgba(244, 114, 182, 0.55)',
    mantra: 'Reflect, refine, and recharge.',
  },
  {
    day: 'Sunday',
    short: 'SUN',
    sigilName: 'Eclipse Halo',
    defaultColor: '#818cf8', // Aurora Indigo
    glowRgba: 'rgba(129, 140, 248, 0.55)',
    mantra: 'Rest deeply for the week ahead.',
  },
];

export const ZEN_SEVEN_COLOR_SWATCHES = [
  '#34d399', // Mint
  '#38bdf8', // Cyan
  '#a78bfa', // Violet
  '#f472b6', // Lotus
  '#fb7185', // Ember
  '#fbbf24', // Amber
  '#818cf8', // Indigo
];

export const getDayTheme = (day: DayOfWeekName): ZenDayTheme => {
  return ZEN_DAY_THEMES.find((d) => d.day === day) || ZEN_DAY_THEMES[0];
};

export const getTodayDayOfWeek = (): DayOfWeekName => {
  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  return DAYS_OF_WEEK[(jsDay + 6) % 7];
};

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(52,211,153,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** 7 distinct magical SVG emblems — one for each day of the week */
export const DayMagicalLogo: React.FC<{
  day: DayOfWeekName;
  color?: string;
  size?: number;
  className?: string;
}> = ({ day, color = '#6ee7b7', size = 24, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-label={`${day} magical emblem`}
    >
      {day === 'Monday' && (
        /* Crescent Bloom */
        <g stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 7.5 A11 11 0 1 0 28.5 24 A8.5 8.5 0 1 1 22.5 7.5 Z" fill={hexToRgba(color, 0.22)} />
          <path d="M24 12 L25 14.8 L27.8 15.8 L25 16.8 L24 19.6 L23 16.8 L20.2 15.8 L23 14.8 Z" fill={color} stroke="none" />
          <circle cx="15" cy="18" r="1.4" fill={color} stroke="none" />
        </g>
      )}
      {day === 'Tuesday' && (
        /* Crimson Spark Compass */
        <g stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 4 L21.4 14.6 L32 18 L21.4 21.4 L18 32 L14.6 21.4 L4 18 L14.6 14.6 Z" fill={hexToRgba(color, 0.2)} />
          <circle cx="18" cy="18" r="3.6" fill={color} />
          <circle cx="18" cy="18" r="10.5" strokeOpacity="0.45" strokeDasharray="3 3" />
        </g>
      )}
      {day === 'Wednesday' && (
        /* Wave Lotus */
        <g stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 6 C21.5 11.5 22.5 16 18 22 C13.5 16 14.5 11.5 18 6 Z" fill={hexToRgba(color, 0.26)} />
          <path d="M18 22 C12.5 21 8.5 17 7.5 12.5 C12 13 15.5 16 18 22 Z" fill={hexToRgba(color, 0.16)} />
          <path d="M18 22 C23.5 21 27.5 17 28.5 12.5 C24 13 20.5 16 18 22 Z" fill={hexToRgba(color, 0.16)} />
          <path d="M9 26 Q13.5 23 18 26 T27 26" />
          <path d="M12 30 Q15 28 18 30 T24 30" strokeOpacity="0.6" />
        </g>
      )}
      {day === 'Thursday' && (
        /* Astral Infinity Spiral */
        <g stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="18" cy="18" r="12" strokeOpacity="0.35" strokeDasharray="4 4" />
          <path d="M18 18 C14 11 6 12.5 6 18 C6 23.5 14 25 18 18 C22 11 30 12.5 30 18 C30 23.5 22 25 18 18 Z" fill={hexToRgba(color, 0.18)} />
          <circle cx="18" cy="18" r="2.2" fill={color} stroke="none" />
          <circle cx="18" cy="6" r="1.5" fill={color} stroke="none" />
          <circle cx="18" cy="30" r="1.5" fill={color} stroke="none" />
        </g>
      )}
      {day === 'Friday' && (
        /* Solar Crest */
        <g stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="18" cy="18" r="6.5" fill={hexToRgba(color, 0.28)} />
          <path d="M18 4 V7.5 M18 28.5 V32 M4 18 H7.5 M28.5 18 H32" />
          <path d="M8.1 8.1 L10.6 10.6 M25.4 25.4 L27.9 27.9 M27.9 8.1 L25.4 10.6 M10.6 25.4 L8.1 27.9" strokeOpacity="0.8" />
          <circle cx="18" cy="18" r="2.2" fill={color} stroke="none" />
        </g>
      )}
      {day === 'Saturday' && (
        /* Petal Crown */
        <g stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="18,4 22,12.5 31,13 24,19 26.5,28 18,23.2 9.5,28 12,19 5,13 14,12.5" fill={hexToRgba(color, 0.2)} />
          <circle cx="18" cy="17.5" r="3.2" fill={color} />
        </g>
      )}
      {day === 'Sunday' && (
        /* Eclipse Halo */
        <g stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="18" cy="18" r="11" strokeOpacity="0.55" />
          <circle cx="18" cy="18" r="7" fill={hexToRgba(color, 0.24)} />
          <path d="M18 3 L19.6 7 L18 9 L16.4 7 Z" fill={color} stroke="none" />
          <ellipse cx="18" cy="18" rx="14" ry="5" transform="rotate(-24 18 18)" strokeOpacity="0.65" />
        </g>
      )}
    </svg>
  );
};

export type ZenAnimationId = string;

export interface ZenAnimationMeta {
  id: ZenAnimationId;
  name: string;
  mood: 'Dreamy' | 'Nature' | 'Cosmic' | 'Sacred' | 'Samurai' | 'Japanese';
  archetype?: 'spiral' | 'petals' | 'ripples' | 'orbits' | 'mandala' | 'slash' | 'torii' | 'lanterns' | 'waves' | 'eclipse' | 'bamboo' | 'rain';
}

const BASE_ANIMATIONS: ZenAnimationMeta[] = [
  { id: 'spiral-dream', name: '1. Spiral Dream', mood: 'Dreamy', archetype: 'spiral' },
  { id: 'lotus-bloom', name: '2. Lotus Bloom', mood: 'Nature', archetype: 'petals' },
  { id: 'aurora-ribbons', name: '3. Aurora Ribbons', mood: 'Cosmic', archetype: 'eclipse' },
  { id: 'water-ripples', name: '4. Water Ripples', mood: 'Nature', archetype: 'ripples' },
  { id: 'firefly-drift', name: '5. Firefly Drift', mood: 'Nature', archetype: 'lanterns' },
  { id: 'starfield-orbit', name: '6. Starfield Orbit', mood: 'Cosmic', archetype: 'orbits' },
  { id: 'sacred-mandala', name: '7. Sacred Mandala', mood: 'Sacred', archetype: 'mandala' },
  { id: 'crescent-tide', name: '8. Crescent Tide', mood: 'Cosmic', archetype: 'slash' },
  { id: 'sakura-petals', name: '9. Sakura Petals', mood: 'Japanese', archetype: 'petals' },
  { id: 'prism-halo', name: '10. Prism Halo', mood: 'Dreamy', archetype: 'eclipse' },
  { id: 'stardust-vortex', name: '11. Stardust Vortex', mood: 'Cosmic', archetype: 'spiral' },
  { id: 'liquid-orb', name: '12. Liquid Breathing Orb', mood: 'Dreamy', archetype: 'eclipse' },
  { id: 'sand-waves', name: '13. Zen Sand Waves', mood: 'Japanese', archetype: 'waves' },
  { id: 'mist-veil', name: '14. Mist Veil', mood: 'Nature', archetype: 'waves' },
  { id: 'eclipse-corona', name: '15. Eclipse Corona', mood: 'Cosmic', archetype: 'eclipse' },
  { id: 'lantern-float', name: '16. Lantern Float', mood: 'Japanese', archetype: 'lanterns' },
  { id: 'crystal-lattice', name: '17. Crystal Lattice', mood: 'Sacred', archetype: 'mandala' },
  { id: 'sine-wave', name: '18. Harmonic Sine Wave', mood: 'Dreamy', archetype: 'waves' },
  { id: 'bamboo-sway', name: '19. Bamboo Sway', mood: 'Japanese', archetype: 'bamboo' },
  { id: 'cosmic-infinity', name: '20. Cosmic Infinity', mood: 'Sacred', archetype: 'spiral' },
  { id: 'raindrop-glass', name: '21. Raindrop Glass', mood: 'Nature', archetype: 'rain' },
  { id: 'solar-flare', name: '22. Solar Flare Pulse', mood: 'Cosmic', archetype: 'mandala' },
];

const EXTRA_ZEN_NAMES: Array<[string, ZenAnimationMeta['mood'], NonNullable<ZenAnimationMeta['archetype']>]> = [
  ['Enso Brushstroke', 'Japanese', 'slash'],
  ['Katana Moon Arc', 'Samurai', 'slash'],
  ['Torii Dawn Gate', 'Japanese', 'torii'],
  ['Samurai Honor Seal', 'Samurai', 'mandala'],
  ['Crimson Sakura Storm', 'Samurai', 'petals'],
  ['Shinto Bell Ripple', 'Japanese', 'ripples'],
  ['Koi Pond Shimmer', 'Japanese', 'ripples'],
  ['Fuji Mist Peak', 'Japanese', 'torii'],
  ['Ronin Wind Slash', 'Samurai', 'slash'],
  ['Origami Crane Orbit', 'Japanese', 'orbits'],
  ['Taiko Heartbeat', 'Samurai', 'ripples'],
  ['Matcha Swirl', 'Japanese', 'spiral'],
  ['Paper Lantern River', 'Japanese', 'lanterns'],
  ['Bushido Ring', 'Samurai', 'mandala'],
  ['Autumn Maple Fall', 'Japanese', 'petals'],
  ['Kintsugi Gold Seam', 'Japanese', 'slash'],
  ['Blade Reflection', 'Samurai', 'slash'],
  ['Temple Incense Drift', 'Japanese', 'waves'],
  ['Night Dojo Calm', 'Samurai', 'eclipse'],
  ['Ink Wash Horizon', 'Japanese', 'waves'],
  ['Rising Sun Crest', 'Japanese', 'eclipse'],
  ['Steel Lotus', 'Samurai', 'petals'],
  ['Moonlit Bamboo Grove', 'Japanese', 'bamboo'],
  ['Spirit Fox Trail', 'Japanese', 'lanterns'],
  ['Shogun Banner Wave', 'Samurai', 'waves'],
  ['Silent Snow Garden', 'Japanese', 'rain'],
  ['Bonsai Canopy Pulse', 'Japanese', 'bamboo'],
  ['Sake Mirror Ripple', 'Japanese', 'ripples'],
  ['Dragonfly Stillness', 'Nature', 'orbits'],
  ['Obsidian Tsuba', 'Samurai', 'mandala'],
  ['Kyoto Evening Rain', 'Japanese', 'rain'],
  ['Ember Forge Sparks', 'Samurai', 'lanterns'],
  ['Hakama Flow Arc', 'Samurai', 'waves'],
  ['Wabi-Sabi Stone Ring', 'Japanese', 'ripples'],
  ['Floating Torii Glow', 'Japanese', 'torii'],
  ['Wind Chime Furin', 'Japanese', 'orbits'],
  ['Tea Steam Spiral', 'Japanese', 'spiral'],
  ['Iron Will Pulse', 'Samurai', 'eclipse'],
  ['Jade Forest Canopy', 'Nature', 'bamboo'],
  ['Nara Deer Meadow', 'Japanese', 'petals'],
  ['Golden Armor Halo', 'Samurai', 'eclipse'],
  ['Whispering Pine Mist', 'Nature', 'waves'],
  ['Solstice Tide Ring', 'Cosmic', 'ripples'],
  ['Celestial Compass', 'Sacred', 'mandala'],
  ['Astral Torii Portal', 'Cosmic', 'torii'],
  ['Twilight Cicada Glow', 'Nature', 'lanterns'],
  ['Silver Katana Mist', 'Samurai', 'slash'],
  ['Obsidian Ink Vortex', 'Dreamy', 'spiral'],
  ['Camellia Winter Bloom', 'Japanese', 'petals'],
  ['Zen Pebble Stack', 'Japanese', 'ripples'],
  ['Nebula Silk Ribbon', 'Cosmic', 'waves'],
  ['Twin Koi Harmony', 'Japanese', 'spiral'],
  ['Vermilion Seal Pulse', 'Samurai', 'mandala'],
  ['Distant Temple Gong', 'Japanese', 'ripples'],
  ['Frost Petal Drift', 'Nature', 'petals'],
  ['Dawn Samurai Silhouette', 'Samurai', 'torii'],
  ['Starlit Paper Crane', 'Dreamy', 'orbits'],
  ['Riverbed Current', 'Nature', 'waves'],
  ['Amber Horizon Halo', 'Dreamy', 'eclipse'],
  ['Quiet Courtyard Rain', 'Japanese', 'rain'],
  ['Emerald Moss Glow', 'Nature', 'eclipse'],
  ['Monastery Candlelight', 'Sacred', 'lanterns'],
  ['Solar Wind Thread', 'Cosmic', 'waves'],
  ['Lunar Eclipse Ring', 'Cosmic', 'eclipse'],
  ['Lotus Seed Geometry', 'Sacred', 'mandala'],
  ['Shuriken Star Spin', 'Samurai', 'orbits'],
  ['Cloud Sea Unkai', 'Japanese', 'waves'],
  ['Cedar Smoke Plume', 'Nature', 'spiral'],
  ['Crimson Horizon Blade', 'Samurai', 'slash'],
  ['Crystal Dew Orbit', 'Nature', 'orbits'],
  ['Harmonic Ripple Field', 'Dreamy', 'ripples'],
  ['Silent Pagoda Mist', 'Japanese', 'torii'],
  ['Indigo Night Lanterns', 'Japanese', 'lanterns'],
  ['Midnight Bamboo Rain', 'Samurai', 'bamboo'],
  ['Golden Enso Circle', 'Japanese', 'slash'],
  ['Infinite Calm Mirror', 'Sacred', 'eclipse'],
  ['Spirit Wind Drift', 'Dreamy', 'waves'],
  ['Eternal Zen Blossom', 'Japanese', 'petals'],
  ['Twin Katana Eclipse', 'Samurai', 'slash'],
  ['Crimson Torii Horizon', 'Samurai', 'torii'],
  ['Silent Ronin Moon', 'Samurai', 'eclipse'],
  ['Iron Petal Vortex', 'Samurai', 'spiral'],
  ['Kenshin Wind Arc', 'Samurai', 'slash'],
  ['Samurai Dawn Lantern', 'Samurai', 'lanterns'],
  ['Black Steel Ripple', 'Samurai', 'ripples'],
  ['Sakura Blade Drift', 'Samurai', 'petals'],
  ['Dojo Rain Meditation', 'Samurai', 'rain'],
  ['Shogun Halo Seal', 'Samurai', 'mandala'],
  ['Bamboo Shadow Pulse', 'Samurai', 'bamboo'],
  ['Celestial Katana Orbit', 'Samurai', 'orbits'],
];

export const ZEN_ANIMATIONS: ZenAnimationMeta[] = [
  ...BASE_ANIMATIONS,
  ...EXTRA_ZEN_NAMES.map(([name, mood, archetype], idx) => ({
    id: `zen-${idx + 23}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: `${idx + 23}. ${name}`,
    mood,
    archetype,
  })),
];

export type BreathPattern = 'off' | 'calm-4-4' | 'box-4-4-4-4' | 'relax-4-7-8';
export type AmbientSoundId =
  | 'off'
  | 'kyoto-garden'
  | 'samurai-bamboo'
  | 'lotus-temple'
  | 'moonlit-river'
  | 'rain'
  | 'bowl'
  | 'wind';

export interface ZenMusicTrackMeta {
  id: AmbientSoundId;
  title: string;
  subtitle: string;
  kind: 'music' | 'nature';
  bpmLabel: string;
  accent: string;
}

export const ZEN_MUSIC_TRACKS: ZenMusicTrackMeta[] = [
  {
    id: 'kyoto-garden',
    title: 'Kyoto Garden',
    subtitle: 'Yo pentatonic koto & soft breeze',
    kind: 'music',
    bpmLabel: '54 BPM',
    accent: '#34d399',
  },
  {
    id: 'samurai-bamboo',
    title: 'Samurai Bamboo',
    subtitle: 'Hirajoshi flute tones & deep drone',
    kind: 'music',
    bpmLabel: '48 BPM',
    accent: '#fb7185',
  },
  {
    id: 'lotus-temple',
    title: 'Lotus Temple',
    subtitle: '432Hz harmonic singing-bowl chords',
    kind: 'music',
    bpmLabel: '42 BPM',
    accent: '#a78bfa',
  },
  {
    id: 'moonlit-river',
    title: 'Moonlit River',
    subtitle: 'Soft harp arpeggios & calm pulse',
    kind: 'music',
    bpmLabel: '60 BPM',
    accent: '#38bdf8',
  },
  {
    id: 'rain',
    title: 'Soft Rain',
    subtitle: 'Gentle filtered rainfall',
    kind: 'nature',
    bpmLabel: 'Loop',
    accent: '#7dd3fc',
  },
  {
    id: 'bowl',
    title: 'Singing Bowl',
    subtitle: 'Warm meditative drone',
    kind: 'nature',
    bpmLabel: '174 Hz',
    accent: '#fbbf24',
  },
  {
    id: 'wind',
    title: 'Forest Wind',
    subtitle: 'Whispering cedar pines',
    kind: 'nature',
    bpmLabel: 'Loop',
    accent: '#6ee7b7',
  },
];

export interface ZenMagicConfig {
  activeAnimation: ZenAnimationId;
  useSevenDayColors: boolean;
  dayColors: Record<DayOfWeekName, string>;
  showCornerHalfRing: boolean;
  cornerHalfRingScale: number; // 0.65..1.6
  cornerHalfRingTopPct: number; // 12..86
  cornerHalfRingSide: 'left' | 'right';
  cornerHalfRingOpacity: number; // 0.35..1.0
  japaneseZenEdition: boolean;
  samuraiMode: boolean;
  zenIntroEnabled: boolean;
  breathPattern: BreathPattern;
  ambientSound: AmbientSoundId;
  ambientVolume: number; // 0..1
  chimeOnComplete: boolean;
  autoAdvanceTimer: boolean;
  autoRotateByDay: boolean;
  autoRolloverMissed: boolean;
  showClock: boolean;
  showTooltips: boolean;
  showMagicLogo: boolean;
  showCompletionRipples: boolean;
  showFocusQuote: boolean;
  showWeeklyBridgeGlow: boolean;
  blurStrengthPx: number; // 14..64
  wallpaperTintGlow: boolean;
  microBreakAlert: boolean;
  nightDimMode: boolean;
  softVisualPulse: boolean;
  autoSyncDuration: boolean;
  showWeekPctArc: boolean;
  streakDays: number;
  sessionsCompletedToday: number;
  energyLevel: number; // 1..5
  dailyIntention: string;
  gratitudeNote: string;
  lastActiveDate: string;
}

export const ZEN_QUOTES = [
  'One calm step at a time turns mountains into paths.',
  'Stillness in the mind creates precision in the work.',
  'Consistency beats intensity on every quiet day.',
  'Breathe in clarity, release noise, finish the top ring.',
  'Small daily completions build unstoppable weeks.',
  'Focus softly — let the next task arrive naturally.',
];

export const DEFAULT_DAY_COLORS: Record<DayOfWeekName, string> = {
  Monday: '#34d399',
  Tuesday: '#fb7185',
  Wednesday: '#38bdf8',
  Thursday: '#a78bfa',
  Friday: '#fbbf24',
  Saturday: '#f472b6',
  Sunday: '#818cf8',
};

export const DEFAULT_ZEN_CONFIG: ZenMagicConfig = {
  activeAnimation: 'spiral-dream',
  useSevenDayColors: true,
  dayColors: { ...DEFAULT_DAY_COLORS },
  showCornerHalfRing: true,
  cornerHalfRingScale: 1,
  cornerHalfRingTopPct: 38,
  cornerHalfRingSide: 'left',
  cornerHalfRingOpacity: 0.96,
  japaneseZenEdition: true,
  samuraiMode: true,
  zenIntroEnabled: false,
  breathPattern: 'calm-4-4',
  ambientSound: 'off',
  ambientVolume: 0.35,
  chimeOnComplete: true,
  autoAdvanceTimer: true,
  autoRotateByDay: true,
  autoRolloverMissed: true,
  showClock: true,
  showTooltips: true,
  showMagicLogo: true,
  showCompletionRipples: true,
  showFocusQuote: true,
  showWeeklyBridgeGlow: true,
  blurStrengthPx: 40,
  wallpaperTintGlow: true,
  microBreakAlert: true,
  nightDimMode: false,
  softVisualPulse: true,
  autoSyncDuration: true,
  showWeekPctArc: true,
  streakDays: 3,
  sessionsCompletedToday: 0,
  energyLevel: 4,
  dailyIntention: 'Complete top focus targets with steady calm.',
  gratitudeNote: '',
  lastActiveDate: new Date().toISOString().slice(0, 10),
};

const ZEN_CONFIG_STORAGE_KEY = 'catalyst_zen_magic_config_v1';

export function loadZenMagicConfig(): ZenMagicConfig {
  try {
    const raw = window.localStorage.getItem(ZEN_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ZEN_CONFIG, dayColors: { ...DEFAULT_DAY_COLORS } };
    const parsed = JSON.parse(raw) as Partial<ZenMagicConfig>;
    return {
      ...DEFAULT_ZEN_CONFIG,
      ...parsed,
      dayColors: { ...DEFAULT_DAY_COLORS, ...(parsed.dayColors || {}) },
    };
  } catch {
    return { ...DEFAULT_ZEN_CONFIG, dayColors: { ...DEFAULT_DAY_COLORS } };
  }
}

export function saveZenMagicConfig(cfg: ZenMagicConfig): void {
  try {
    window.localStorage.setItem(ZEN_CONFIG_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Generates an SVG arc path for segment `index` of `total` equal parts around a circle.
 * Handles 1, 2, 3, 4, 5, 7, 8, 9, ... any positive number of tasks cleanly.
 */
export function getEqualArcSegmentPath(
  cx: number,
  cy: number,
  r: number,
  index: number,
  total: number,
  gapDeg = 4
): string {
  const count = Math.max(1, total);
  if (count === 1) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`;
  }
  const segDeg = 360 / count;
  const effGap = count > 18 ? 1.5 : count > 10 ? 2.5 : gapDeg;
  const startDeg = index * segDeg - 90 + effGap / 2;
  const endDeg = (index + 1) * segDeg - 90 - effGap / 2;
  const sRad = (startDeg * Math.PI) / 180;
  const eRad = (endDeg * Math.PI) / 180;
  const x1 = cx + r * Math.cos(sRad);
  const y1 = cy + r * Math.sin(sRad);
  const x2 = cx + r * Math.cos(eRad);
  const y2 = cy + r * Math.sin(eRad);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

/** Feature catalog count = 34 real interactive features */
export const ZEN_FEATURE_CATALOG: Array<{ group: string; count: number; items: string[] }> = [
  {
    group: 'Ritual & Focus',
    count: 10,
    items: [
      'Breathing Pacer (Calm / Box / 4-7-8)',
      'Auto-Advance Pomodoro Timer',
      'Micro-Break Reminder',
      'Daily Intention Mantra',
      'Gratitude Reflection Note',
      'Energy Level Dial (1–5)',
      'Focus Streak Counter',
      'Deep Work Session Counter',
      'Focus Quote Rotator',
      'Zero-Distraction Screensaver',
    ],
  },
  {
    group: 'Rings & Sync',
    count: 9,
    items: [
      '7-Color Interconnected Weekly Map',
      '7 Unique Magical Day Logos',
      'Persistent Left-Corner Half-Ring',
      'Day-by-Day Auto Ring Rotation',
      'Auto-Rollover Unfinished Tasks',
      'Manual Top-Work Tick & Rotate',
      'Task Duration Auto-Sync',
      'Weekly Completion % Arc',
      'One-Click Reset Day Progress',
    ],
  },
  {
    group: 'Atmosphere & Sound',
    count: 8,
    items: [
      'Soft Synth Chime on Complete',
      'Live Ambient Rain Sound',
      'Tibetan Singing Bowl Drone',
      'Forest Wind Breeze Synth',
      'Wallpaper Tint Glow',
      'Ethereal Blur Strength Slider',
      'Night Auto-Dim Atmosphere',
      'Half-Ring Opacity & Scale',
    ],
  },
  {
    group: 'Visuals & Shortcuts',
    count: 7,
    items: [
      '22 Live Zen Core Animations',
      'Completion Ripple Burst',
      'Soft Haptic Visual Pulse',
      'Toggle Clock & Node Tooltips',
      'Weekly Energy Bridge Glow',
      'Keyboard Shortcuts (Space/N/M/Z)',
      'Offline Single-File .html Export',
    ],
  },
];

/** Lightweight Web Audio synthesizer for zen chimes, pentatonic zen music & ambient soundscapes */
class ZenAudioEngine {
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private ambientStopper: (() => void) | null = null;
  private musicTimer: number | null = null;
  private currentSound: AmbientSoundId = 'off';

  private ensureCtx(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return null;
        this.ctx = new AudioCtor();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  playChime() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [528, 792, 1056];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.08 / (idx + 1), now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8 - idx * 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.0);
    });
  }

  private playPluck(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    durationSec: number,
    peakGain: number,
    wave: OscillatorType = 'triangle',
    attackSec = 0.025
  ) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2600, freq * 3.8), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.15), now + durationSec);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + attackSec);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + durationSec + 0.05);
  }

  setAmbient(sound: AmbientSoundId, volume: number) {
    const clampedVol = Math.max(0.01, Math.min(0.85, volume));
    if (this.currentSound === sound && this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(sound === 'off' ? 0 : clampedVol * 0.42, this.ctx.currentTime, 0.15);
      return;
    }
    this.stopAmbient();
    this.currentSound = sound;
    if (sound === 'off') return;

    const ctx = this.ensureCtx();
    if (!ctx) return;

    const master = ctx.createGain();
    master.gain.setValueAtTime(clampedVol * 0.42, ctx.currentTime);
    master.connect(ctx.destination);
    this.ambientGain = master;

    // 4 Procedural Offline Zen Music Tracks (zero MP3 downloads, zero RAM bloat)
    if (
      sound === 'kyoto-garden' ||
      sound === 'samurai-bamboo' ||
      sound === 'lotus-temple' ||
      sound === 'moonlit-river'
    ) {
      const config =
        sound === 'kyoto-garden'
          ? {
              // Japanese Yo pentatonic scale (D major pentatonic)
              notes: [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25],
              drone: [146.83, 220.0],
              stepMs: 1350,
              dur: 2.9,
              wave: 'triangle' as OscillatorType,
              attack: 0.02,
              peak: 0.24,
            }
          : sound === 'samurai-bamboo'
          ? {
              // Japanese Hirajoshi contemplative scale
              notes: [220.0, 246.94, 261.63, 329.63, 349.23, 440.0, 493.88],
              drone: [110.0, 164.81],
              stepMs: 1750,
              dur: 3.4,
              wave: 'sine' as OscillatorType,
              attack: 0.14,
              peak: 0.26,
            }
          : sound === 'lotus-temple'
          ? {
              // 432Hz celestial temple bowl harmonics
              notes: [216.0, 272.14, 324.0, 432.0, 486.0, 544.28, 648.0],
              drone: [108.0, 162.0],
              stepMs: 2400,
              dur: 4.6,
              wave: 'sine' as OscillatorType,
              attack: 0.22,
              peak: 0.22,
            }
          : {
              // Moonlit River calm harp arpeggios
              notes: [261.63, 329.63, 392.0, 493.88, 523.25, 659.25, 783.99],
              drone: [130.81, 196.0],
              stepMs: 1050,
              dur: 2.6,
              wave: 'triangle' as OscillatorType,
              attack: 0.03,
              peak: 0.2,
            };

      // Warm low-volume harmonic pad drone
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 340;
      const droneGain = ctx.createGain();
      droneGain.gain.setValueAtTime(0.09, ctx.currentTime);
      droneFilter.connect(droneGain);
      droneGain.connect(master);

      const droneOscs = config.drone.map((freq) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.connect(droneFilter);
        osc.start();
        return osc;
      });

      let step = 0;
      const playStep = () => {
        if (!this.ctx || this.currentSound !== sound || !this.ambientGain) return;
        const idx = (step * 3 + (step % 2 === 0 ? 0 : 2)) % config.notes.length;
        const freq = config.notes[idx];
        this.playPluck(this.ctx, this.ambientGain, freq, config.dur, config.peak, config.wave, config.attack);
        // Occasional gentle octave harmonic shimmer
        if (step % 3 === 1) {
          const harm = config.notes[(idx + 2) % config.notes.length] * 1.0;
          window.setTimeout(() => {
            if (this.ctx && this.currentSound === sound && this.ambientGain && !document.hidden) {
              this.playPluck(this.ctx, this.ambientGain, harm, config.dur * 0.8, config.peak * 0.55, 'sine', config.attack * 1.4);
            }
          }, Math.floor(config.stepMs * 0.45));
        }
        step += 1;
      };

      playStep();
      this.musicTimer = window.setInterval(() => {
        if (document.hidden) return;
        playStep();
      }, config.stepMs);

      this.ambientStopper = () => {
        if (this.musicTimer !== null) {
          window.clearInterval(this.musicTimer);
          this.musicTimer = null;
        }
        droneOscs.forEach((o) => {
          try {
            o.stop();
          } catch {
            // ignore
          }
        });
      };
      return;
    }

    if (sound === 'bowl') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.value = 174;
      osc2.frequency.value = 261.63;
      const g2 = ctx.createGain();
      g2.gain.value = 0.28;
      osc1.connect(master);
      osc2.connect(g2);
      g2.connect(master);
      osc1.start();
      osc2.start();
      this.ambientStopper = () => {
        try {
          osc1.stop();
          osc2.stop();
        } catch {
          // ignore
        }
      };
      return;
    }

    // Filtered noise for Rain & Forest Wind
    const bufLen = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = sound === 'rain' ? white * 0.35 + last * 1.4 : last * 2.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = sound === 'rain' ? 'bandpass' : 'lowpass';
    filter.frequency.value = sound === 'rain' ? 1150 : 380;
    filter.Q.value = sound === 'rain' ? 0.65 : 1.1;

    src.connect(filter);
    filter.connect(master);
    src.start();
    this.ambientStopper = () => {
      try {
        src.stop();
      } catch {
        // ignore
      }
    };
  }

  stopAmbient() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ambientStopper) {
      this.ambientStopper();
      this.ambientStopper = null;
    }
    if (this.ambientGain) {
      try {
        this.ambientGain.disconnect();
      } catch {
        // ignore
      }
      this.ambientGain = null;
    }
    this.currentSound = 'off';
  }
}

export const zenAudioEngine = new ZenAudioEngine();
