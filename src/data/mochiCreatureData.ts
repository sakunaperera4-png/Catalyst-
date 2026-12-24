export interface MochiColorPalette {
  id: string;
  name: string;
  baseColor: string;
  tipColor: string;
  skinColor: string;
  footColor: string;
  rimColor: string;
  cost: number;
}

export interface MochiEducationTier {
  level: number;
  name: string;
  perk: string;
  cost: number;
}

export type MochiActivityMode = 'awake' | 'study' | 'sleep';

export interface MochiCreatureState {
  name: string;
  level: number; // 1..50
  activeColorId: string;
  ownedColorIds: string[];
  educationTier: number; // 0..3
  graduated: boolean;
  stethoscopeEquipped: boolean;
  graduatedWeeks: string[];
  bioStethoscopeUnlocked: boolean;
  activityMode: MochiActivityMode;
  studyMinutesToday: number;
  furLength: number; // 0.08..0.22
  glassDomeVisible: boolean;
  autoRotate: boolean;
}

export const MOCHI_STORAGE_KEY = 'catalyst_mochi_creature_v1';

export const MOCHI_COLOR_PALETTES: MochiColorPalette[] = [
  {
    id: 'sakura-berry',
    name: 'Sakura Berry',
    baseColor: '#7a3f68',
    tipColor: '#ffbfd8',
    skinColor: '#4a3248',
    footColor: '#5a3d5a',
    rimColor: '#f9a8d4',
    cost: 0,
  },
  {
    id: 'kyoto-matcha',
    name: 'Kyoto Matcha',
    baseColor: '#2d5a47',
    tipColor: '#b7f0cf',
    skinColor: '#1e3a30',
    footColor: '#2d5243',
    rimColor: '#6ee7b7',
    cost: 60,
  },
  {
    id: 'midnight-indigo',
    name: 'Twilight Spirit',
    baseColor: '#312e81',
    tipColor: '#c4b5fd',
    skinColor: '#1e1b4b',
    footColor: '#312e81',
    rimColor: '#a78bfa',
    cost: 90,
  },
  {
    id: 'glacier-pearl',
    name: 'Cloud Pearl',
    baseColor: '#4b6584',
    tipColor: '#e0f2fe',
    skinColor: '#2c3e50',
    footColor: '#3e546d',
    rimColor: '#7dd3fc',
    cost: 120,
  },
  {
    id: 'autumn-fox',
    name: 'Amber Kitsune',
    baseColor: '#7c2d12',
    tipColor: '#fed7aa',
    skinColor: '#431407',
    footColor: '#65240e',
    rimColor: '#fdba74',
    cost: 160,
  },
  {
    id: 'sovereign-gold',
    name: 'Sovereign Gold',
    baseColor: '#78350f',
    tipColor: '#fef08a',
    skinColor: '#451a03',
    footColor: '#622b0c',
    rimColor: '#facc15',
    cost: 240,
  },
];

export const MOCHI_EDUCATION_TIERS: MochiEducationTier[] = [
  { level: 0, name: 'Curious Sprout', perk: 'Gentle Zen companion', cost: 0 },
  { level: 1, name: 'Wire Scholar', perk: 'Golden reading glasses unlocked', cost: 80 },
  { level: 2, name: 'Book Keeper', perk: 'Floating 3D open study book', cost: 180 },
  { level: 3, name: 'Bio Sage', perk: 'Orbiting scholar stardust halo', cost: 320 },
];

export const DEFAULT_MOCHI_STATE: MochiCreatureState = {
  name: 'Mochi',
  level: 1,
  activeColorId: 'sakura-berry',
  ownedColorIds: ['sakura-berry'],
  educationTier: 0,
  graduated: false,
  stethoscopeEquipped: false,
  graduatedWeeks: [],
  bioStethoscopeUnlocked: false,
  activityMode: 'awake',
  studyMinutesToday: 0,
  furLength: 0.145,
  glassDomeVisible: true,
  autoRotate: false,
};

export function loadMochiState(): MochiCreatureState {
  if (typeof window === 'undefined') return DEFAULT_MOCHI_STATE;
  try {
    const raw = window.localStorage.getItem(MOCHI_STORAGE_KEY);
    if (!raw) return DEFAULT_MOCHI_STATE;
    const parsed = JSON.parse(raw) as Partial<MochiCreatureState>;
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : 'Mochi',
      level: typeof parsed.level === 'number' ? Math.max(1, Math.min(50, Math.round(parsed.level))) : 1,
      activeColorId:
        typeof parsed.activeColorId === 'string' &&
        MOCHI_COLOR_PALETTES.some((p) => p.id === parsed.activeColorId)
          ? parsed.activeColorId
          : 'sakura-berry',
      ownedColorIds: Array.isArray(parsed.ownedColorIds) && parsed.ownedColorIds.length > 0
        ? Array.from(new Set(['sakura-berry', ...parsed.ownedColorIds]))
        : ['sakura-berry'],
      educationTier:
        typeof parsed.educationTier === 'number'
          ? Math.max(0, Math.min(3, Math.round(parsed.educationTier)))
          : 0,
      graduated: Boolean(parsed.graduated),
      stethoscopeEquipped: Boolean(parsed.stethoscopeEquipped),
      graduatedWeeks: Array.isArray(parsed.graduatedWeeks) ? parsed.graduatedWeeks : [],
      bioStethoscopeUnlocked: Boolean(parsed.bioStethoscopeUnlocked),
      activityMode:
        parsed.activityMode === 'study' || parsed.activityMode === 'sleep' || parsed.activityMode === 'awake'
          ? parsed.activityMode
          : 'awake',
      studyMinutesToday:
        typeof parsed.studyMinutesToday === 'number' && Number.isFinite(parsed.studyMinutesToday)
          ? Math.max(0, Math.round(parsed.studyMinutesToday))
          : 0,
      furLength:
        typeof parsed.furLength === 'number' && Number.isFinite(parsed.furLength)
          ? Math.max(0.08, Math.min(0.22, parsed.furLength))
          : 0.145,
      glassDomeVisible: typeof parsed.glassDomeVisible === 'boolean' ? parsed.glassDomeVisible : true,
      autoRotate: typeof parsed.autoRotate === 'boolean' ? parsed.autoRotate : false,
    };
  } catch {
    return DEFAULT_MOCHI_STATE;
  }
}

export function saveMochiState(state: MochiCreatureState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOCHI_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function getMochiPaletteById(id: string): MochiColorPalette {
  return MOCHI_COLOR_PALETTES.find((p) => p.id === id) || MOCHI_COLOR_PALETTES[0];
}

export function getMochiLevelUpCost(currentLevel: number): number {
  return 30 + currentLevel * 12;
}
