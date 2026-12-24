export interface LyricLine {
  time: number; // seconds
  text: string;
}

export type MoodTag = 'Synthwave' | 'Chill' | 'Pop' | 'Indie' | 'Focus' | 'Late Night';

export interface Track {
  id: string;
  youtubeId?: string;
  title: string;
  artist: string;
  album: string;
  year?: string;
  plays: string;
  durationSec: number;
  durationLabel: string;
  quality: string;
  cover: string;
  auraColors: [string, string, string];
  bpm: number;
  baseFreq: number;
  liked: boolean;
  favourite: boolean;
  downloaded: boolean;
  savedOnHome?: boolean;
  mood: MoodTag;
  sizeMb: number;
  category: 'artist' | 'discover' | 'radio';
  lyrics: LyricLine[];
  localAudioUrl?: string;
}

export interface TopArtist {
  id: string;
  name: string;
  listeners: string;
  verified: boolean;
  avatar: string;
  banner: string;
}

export interface AlbumCollection {
  id: string;
  title: string;
  artist: string;
  year: string;
  cover: string;
  genre: string;
  trackIds: string[];
}

export interface RadioStation {
  id: string;
  title: string;
  subtitle: string;
  seedArtist: string;
  cover: string;
  trackIds: string[];
}

const LIGHT_WP = (c1: string, c2: string, c3: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="55%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/></svg>`
  )}`;

export const ASSETS = {
  scenicValleyWallpaper: LIGHT_WP('#06281e', '#0c4a6e', '#020617'),
  glassWallpaper: LIGHT_WP('#042f2e', '#1e293b', '#090d16'),
  heroArtistCyan: '/src/assets/images/hero_artist_cyan_1796451262331.jpg',
  coverNeonDusk: '/src/assets/images/cover_neon_dusk_1796451262228.jpg',
  coverCrimsonPulse: '/src/assets/images/cover_crimson_pulse_1796451262179.jpg',
  coverCoastalDrive: '/src/assets/images/cover_coastal_drive_1796451263269.jpg',
  avatarPopVocalist: '/src/assets/images/avatar_pop_vocalist_1796451263973.jpg',
};

// Built-in sample songs removed: SEMII MUSIC uses the user's recently played, searched, and local tracks.
export const INITIAL_TRACKS: Track[] = [];
export const TOP_ARTISTS: TopArtist[] = [];
export const ALBUM_COLLECTIONS: AlbumCollection[] = [];
export const RADIO_STATIONS: RadioStation[] = [];

import {
  LIVE_ANIME_WALLPAPERS,
  NORMAL_OS_WALLPAPERS,
  UNIQUE_DEFAULT_WALLPAPER,
  type LiveAnimeWallpaperId,
  type NormalWallpaperId,
  type WallpaperCategory,
} from './wallpapersCatalog';

export type WallpaperPreset =
  | 'catalyst-unique-default'
  | 'sequoia-forest'
  | 'purple-peaks'
  | 'sunrise-road'
  | 'glass-capsules'
  | 'scenic-valley'
  | 'light-silk-4k'
  | 'light-meadow-4k'
  | 'live-aurora-wave'
  | 'live-rain-glass'
  | 'glass-prism'
  | 'teal-spheres'
  | 'album-aura'
  | 'night-drive'
  | 'custom-upload'
  | NormalWallpaperId
  | LiveAnimeWallpaperId;

export const UPLOADED_WALLPAPER_URLS = {
  'catalyst-unique-default': UNIQUE_DEFAULT_WALLPAPER.imageUrl,
  'sequoia-forest': LIGHT_WP('#06281e', '#0f4c3a', '#020f0b'),
  'purple-peaks': LIGHT_WP('#1e1b4b', '#312e81', '#09090b'),
  'sunrise-road': LIGHT_WP('#0c4a6e', '#7c2d12', '#090d16'),
  'glass-capsules': LIGHT_WP('#042f2e', '#0e7490', '#312e81'),
} as const;

export type MusicThemeId = 'current-os' | 'uploaded-glass' | 'velvet-obsidian' | 'emerald-pulse';

export const MUSIC_THEME_OPTIONS: {
  id: MusicThemeId;
  label: string;
  desc: string;
  accent: string;
}[] = [
  {
    id: 'current-os',
    label: 'Recent OS Glass',
    desc: 'Your signature glass workspace with dynamic adaptive translucency',
    accent: '#6ee7b7',
  },
  {
    id: 'uploaded-glass',
    label: 'Uploaded Glass Concept',
    desc: 'Floating detached nav card, dark smoked glass, emerald play & genre bar',
    accent: '#22c55e',
  },
  {
    id: 'velvet-obsidian',
    label: 'Velvet Studio',
    desc: 'Slate frosted workspace with emerald transport accents',
    accent: '#22c55e',
  },
  {
    id: 'emerald-pulse',
    label: 'Emerald Pulse',
    desc: 'Deep midnight stage with crisp neon emerald focus',
    accent: '#10b981',
  },
];

export type EqPreset =
  | 'Casual Flat'
  | 'Warm Vocal'
  | 'Deep Bass'
  | 'Acoustic'
  | 'Electronic / EDM'
  | 'Studio Reference'
  | 'Rock'
  | 'Late Night'
  | 'Treble Sparkle'
  | 'Custom';

export interface EqBandDef {
  id: string;
  freq: number;
  label: string;
  type: BiquadFilterType;
}

export const EQ_BANDS: EqBandDef[] = [
  { id: '60hz', freq: 60, label: '60Hz', type: 'lowshelf' },
  { id: '170hz', freq: 170, label: '170Hz', type: 'peaking' },
  { id: '350hz', freq: 350, label: '350Hz', type: 'peaking' },
  { id: '1khz', freq: 1000, label: '1kHz', type: 'peaking' },
  { id: '2.5khz', freq: 2500, label: '2.5kHz', type: 'peaking' },
  { id: '6khz', freq: 6000, label: '6kHz', type: 'peaking' },
  { id: '12khz', freq: 12000, label: '12kHz', type: 'peaking' },
  { id: '16khz', freq: 16000, label: '16kHz', type: 'highshelf' },
];

export const DEFAULT_EQ_BANDS: number[] = [0, 0, 0, 0, 0, 0, 0, 0];

export const EQ_PRESET_BANDS: Record<Exclude<EqPreset, 'Custom'>, number[]> = {
  'Casual Flat': [0, 0, 0, 0, 0, 0, 0, 0],
  'Warm Vocal': [-2, -1, 1.5, 4.5, 5, 3, 1.5, 0.5],
  'Deep Bass': [8, 6.5, 3, -1, -1.5, 1, 2.5, 3],
  Acoustic: [2.5, 2, 1.5, 2, 3.5, 4, 3.5, 2.5],
  'Electronic / EDM': [7, 5, 1, -1.5, 1.5, 4.5, 6, 5.5],
  'Studio Reference': [0.5, 0, -0.5, 0, 1, 1.5, 1, 0.5],
  Rock: [5, 3.5, -1, -1.5, 2, 4.5, 5.5, 4],
  'Late Night': [4.5, 3, 1, 2, 2.5, 1.5, 0, -1.5],
  'Treble Sparkle': [-1, -0.5, 0, 1.5, 3.5, 6, 7.5, 8],
};

export const EQ_PRESETS: EqPreset[] = [
  'Casual Flat',
  'Warm Vocal',
  'Deep Bass',
  'Acoustic',
  'Electronic / EDM',
  'Studio Reference',
  'Rock',
  'Late Night',
  'Treble Sparkle',
  'Custom',
];

const LIGHT_SILK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3840 2160" width="3840" height="2160"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f8fafc"/><stop offset="48%" stop-color="#e0f2fe"/><stop offset="100%" stop-color="#ecfdf5"/></linearGradient><radialGradient id="g1" cx="25%" cy="22%" r="55%"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/><stop offset="100%" stop-color="#bae6fd" stop-opacity="0"/></radialGradient><radialGradient id="g2" cx="80%" cy="76%" r="52%"><stop offset="0%" stop-color="#a7f3d0" stop-opacity="0.45"/><stop offset="100%" stop-color="#e0f2fe" stop-opacity="0"/></radialGradient></defs><rect width="3840" height="2160" fill="url(#bg)"/><rect width="3840" height="2160" fill="url(#g1)"/><rect width="3840" height="2160" fill="url(#g2)"/><path d="M0 1620 Q960 1320 1920 1560 T3840 1440 L3840 2160 L0 2160 Z" fill="#cbd5e1" fill-opacity="0.32"/><path d="M0 1760 Q1200 1520 2400 1700 T3840 1580 L3840 2160 L0 2160 Z" fill="#94a3b8" fill-opacity="0.22"/></svg>`;

const LIGHT_MEADOW_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3840 2160" width="3840" height="2160"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#dff4ff"/><stop offset="45%" stop-color="#f2fbff"/><stop offset="100%" stop-color="#fefce8"/></linearGradient><radialGradient id="sun" cx="76%" cy="24%" r="36%"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/><stop offset="50%" stop-color="#bae6fd" stop-opacity="0.35"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/></radialGradient><linearGradient id="ridgeFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7dd3fc"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient><linearGradient id="ridgeMid" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0ea5e9"/><stop offset="100%" stop-color="#0369a1"/></linearGradient><linearGradient id="ridgeNear" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0f766e"/><stop offset="100%" stop-color="#064e3b"/></linearGradient></defs><rect width="3840" height="2160" fill="url(#sky)"/><rect width="3840" height="2160" fill="url(#sun)"/><path d="M0 1380 Q680 1120 1380 1290 T2760 1180 T3840 1320 L3840 2160 L0 2160 Z" fill="url(#ridgeFar)" fill-opacity="0.65"/><path d="M0 1520 C640 1320 1140 1140 1920 1080 C2640 1030 3180 1340 3840 1440 L3840 2160 L0 2160 Z" fill="url(#ridgeMid)"/><path d="M0 1690 C780 1540 1420 1380 2180 1480 C2920 1580 3380 1460 3840 1560 L3840 2160 L0 2160 Z" fill="url(#ridgeNear)"/></svg>`;

export const BUILTIN_4K_LIGHT_URLS = {
  silk: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(LIGHT_SILK_SVG)}`,
  meadow: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(LIGHT_MEADOW_SVG)}`,
};

export interface WallpaperOptionItem {
  id: WallpaperPreset;
  label: string;
  desc: string;
  tag?: string;
  category: WallpaperCategory;
  previewUrl?: string;
}

export const WALLPAPER_OPTIONS: WallpaperOptionItem[] = [
  {
    id: UNIQUE_DEFAULT_WALLPAPER.id,
    label: UNIQUE_DEFAULT_WALLPAPER.label,
    desc: UNIQUE_DEFAULT_WALLPAPER.desc,
    tag: UNIQUE_DEFAULT_WALLPAPER.tag,
    category: 'unique',
    previewUrl: UNIQUE_DEFAULT_WALLPAPER.previewUrl,
  },
  ...NORMAL_OS_WALLPAPERS.map((w) => ({
    id: w.id as WallpaperPreset,
    label: w.label,
    desc: w.desc,
    tag: w.tag,
    category: 'normal' as const,
    previewUrl: w.imageUrl,
  })),
  ...LIVE_ANIME_WALLPAPERS.map((w) => ({
    id: w.id as WallpaperPreset,
    label: w.label,
    desc: w.desc,
    tag: w.tag,
    category: 'live-anime' as const,
    previewUrl: w.previewUrl,
  })),
  {
    id: 'sequoia-forest',
    label: 'Sequoia Morning Mist',
    desc: 'Lightweight emerald gradient',
    tag: 'Fast',
    category: 'ambient',
    previewUrl: LIGHT_WP('#06281e', '#0f4c3a', '#020f0b'),
  },
  {
    id: 'purple-peaks',
    label: 'Starry Twilight Peaks',
    desc: 'Lightweight violet twilight gradient',
    tag: 'Fast',
    category: 'ambient',
    previewUrl: LIGHT_WP('#1e1b4b', '#312e81', '#09090b'),
  },
  {
    id: 'sunrise-road',
    label: 'Big Sur Sunrise Highway',
    desc: 'Lightweight alpine dawn gradient',
    tag: 'Fast',
    category: 'ambient',
    previewUrl: LIGHT_WP('#0c4a6e', '#7c2d12', '#090d16'),
  },
  {
    id: 'glass-capsules',
    label: 'Liquid Prism Capsules',
    desc: 'Lightweight teal & indigo glass gradient',
    tag: 'Fast',
    category: 'ambient',
    previewUrl: LIGHT_WP('#042f2e', '#0e7490', '#312e81'),
  },
  {
    id: 'scenic-valley',
    label: 'Scenic Valley Casual',
    desc: 'Twilight lake & mountain horizon',
    tag: 'Depth',
    category: 'ambient',
    previewUrl: ASSETS.scenicValleyWallpaper,
  },
  {
    id: 'light-silk-4k',
    label: '4K Daylight Silk',
    desc: 'Ultra-crisp bright pearl & glacier light backdrop',
    tag: '4K Light',
    category: 'ambient',
    previewUrl: BUILTIN_4K_LIGHT_URLS.silk,
  },
  {
    id: 'light-meadow-4k',
    label: '4K Alpine Crest',
    desc: 'Bright daylight sky with teal ridge depth overlap',
    tag: '4K Light',
    category: 'ambient',
    previewUrl: BUILTIN_4K_LIGHT_URLS.meadow,
  },
  {
    id: 'live-aurora-wave',
    label: 'Live Aurora Borealis',
    desc: 'Real-time 60fps northern lights & stardust',
    tag: 'Live',
    category: 'ambient',
  },
  {
    id: 'live-rain-glass',
    label: 'Live Glass Rain',
    desc: 'Real-time 60fps falling rain & luminous mist',
    tag: 'Live',
    category: 'ambient',
  },
  {
    id: 'glass-prism',
    label: 'Liquid Glass',
    desc: 'Translucent glass ribbons & refracted light',
    tag: 'Glass',
    category: 'ambient',
    previewUrl: ASSETS.glassWallpaper,
  },
  {
    id: 'teal-spheres',
    label: 'Soft Floating Teal Spheres',
    desc: 'Gentle 60fps ambient orbs',
    tag: 'Live',
    category: 'ambient',
  },
  {
    id: 'album-aura',
    label: 'Dynamic Album Aura',
    desc: 'Slow-drifting artwork color mesh',
    tag: 'Live',
    category: 'ambient',
  },
  {
    id: 'night-drive',
    label: 'Night Minimal',
    desc: 'Low-glare dark twilight backdrop',
    tag: 'Dark',
    category: 'ambient',
  },
];

export function resolveWallpaperPreviewSrc(
  preset: WallpaperPreset,
  customUrl: string | null = null,
  customType: 'image' | 'video' | null = null
): string | null {
  if (preset === 'custom-upload' && customUrl && customType !== 'video') {
    return customUrl;
  }
  const uploaded = UPLOADED_WALLPAPER_URLS[preset as keyof typeof UPLOADED_WALLPAPER_URLS];
  if (uploaded) return uploaded;
  const opt = WALLPAPER_OPTIONS.find((w) => w.id === preset);
  if (opt?.previewUrl) return opt.previewUrl;
  if (preset === 'glass-prism') return ASSETS.glassWallpaper;
  if (preset === 'light-silk-4k') return BUILTIN_4K_LIGHT_URLS.silk;
  if (preset === 'light-meadow-4k') return BUILTIN_4K_LIGHT_URLS.meadow;
  if (preset === 'scenic-valley') return ASSETS.scenicValleyWallpaper;
  return null;
}

