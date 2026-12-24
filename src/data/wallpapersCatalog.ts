// Built-in heavy raster wallpapers removed for ultra-fast, low-RAM offline startup

export type NormalWallpaperId =
  | 'normal-01'
  | 'normal-02'
  | 'normal-03'
  | 'normal-04'
  | 'normal-05'
  | 'normal-06'
  | 'normal-07'
  | 'normal-08'
  | 'normal-09'
  | 'normal-10'
  | 'normal-11'
  | 'normal-12'
  | 'normal-13'
  | 'normal-14'
  | 'normal-15'
  | 'normal-16'
  | 'normal-17'
  | 'normal-18'
  | 'normal-19'
  | 'normal-20';

export type LiveAnimeWallpaperId =
  | 'anime-01'
  | 'anime-02'
  | 'anime-03'
  | 'anime-04'
  | 'anime-05'
  | 'anime-06'
  | 'anime-07'
  | 'anime-08'
  | 'anime-09'
  | 'anime-10'
  | 'anime-11'
  | 'anime-12'
  | 'anime-13'
  | 'anime-14'
  | 'anime-15'
  | 'anime-16'
  | 'anime-17'
  | 'anime-18'
  | 'anime-19'
  | 'anime-20';

export type WallpaperCategory = 'unique' | 'normal' | 'live-anime' | 'ambient';

export interface NormalWallpaperDef {
  id: NormalWallpaperId;
  label: string;
  desc: string;
  tag: string;
  imageUrl: string;
}

export interface LiveAnimeWallpaperDef {
  id: LiveAnimeWallpaperId;
  sceneNumber: number;
  label: string;
  desc: string;
  tag: string;
  skyTop: string;
  skyMid: string;
  skyBot: string;
  accent: string;
  particleKind:
    | 'sakura'
    | 'rain'
    | 'ocean-train'
    | 'rooftop'
    | 'firefly'
    | 'snow-lantern'
    | 'cyber-holo'
    | 'meteor'
    | 'fuji-dawn'
    | 'sky-islands'
    | 'harbor-lanterns'
    | 'abyss'
    | 'maple'
    | 'cherry-moon'
    | 'golden-rain'
    | 'aurora-peak'
    | 'samurai-reeds'
    | 'bullet-train'
    | 'crystal-runes'
    | 'starlight-gate';
  previewUrl: string;
}

function make4kHorizonSvg(
  c1: string,
  c2: string,
  c3: string,
  ridge1: string,
  ridge2: string,
  sunColor: string,
  sunX = '72%',
  sunY = '26%'
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3840 2160" width="3840" height="2160"><defs><linearGradient id="sky" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="52%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/></linearGradient><radialGradient id="sun" cx="${sunX}" cy="${sunY}" r="42%"><stop offset="0%" stop-color="${sunColor}" stop-opacity="0.72"/><stop offset="48%" stop-color="${sunColor}" stop-opacity="0.16"/><stop offset="100%" stop-color="${c2}" stop-opacity="0"/></radialGradient><linearGradient id="r1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${ridge1}" stop-opacity="0.88"/><stop offset="100%" stop-color="${c3}"/></linearGradient><linearGradient id="r2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${ridge2}"/><stop offset="100%" stop-color="#020617"/></linearGradient></defs><rect width="3840" height="2160" fill="url(#sky)"/><rect width="3840" height="2160" fill="url(#sun)"/><path d="M0 1340 C680 1120 1280 1390 1940 1160 C2580 940 3180 1280 3840 1190 L3840 2160 L0 2160 Z" fill="url(#r1)"/><path d="M0 1620 C760 1440 1480 1660 2260 1480 C2980 1320 3420 1560 3840 1500 L3840 2160 L0 2160 Z" fill="url(#r2)"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function make4kWaveSvg(
  bg1: string,
  bg2: string,
  wave1: string,
  wave2: string,
  accent: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3840 2160" width="3840" height="2160"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient><radialGradient id="gl" cx="30%" cy="28%" r="55%"><stop offset="0%" stop-color="${accent}" stop-opacity="0.48"/><stop offset="100%" stop-color="${bg1}" stop-opacity="0"/></radialGradient></defs><rect width="3840" height="2160" fill="url(#g)"/><rect width="3840" height="2160" fill="url(#gl)"/><path d="M0 1220 Q960 880 1920 1220 T3840 1160 L3840 2160 L0 2160 Z" fill="${wave1}" fill-opacity="0.52"/><path d="M0 1520 Q1080 1260 2240 1520 T3840 1410 L3840 2160 L0 2160 Z" fill="${wave2}" fill-opacity="0.68"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function makeAnimePreviewSvg(
  skyTop: string,
  skyMid: string,
  skyBot: string,
  accent: string,
  kind: LiveAnimeWallpaperDef['particleKind']
): string {
  const isRain = kind === 'rain' || kind === 'golden-rain';
  const isMoon =
    kind === 'cherry-moon' ||
    kind === 'samurai-reeds' ||
    kind === 'ocean-train' ||
    kind === 'meteor' ||
    kind === 'starlight-gate';
  const orb = isMoon
    ? `<circle cx="480" cy="140" r="56" fill="${accent}" fill-opacity="0.88"/><circle cx="480" cy="140" r="95" fill="${accent}" fill-opacity="0.18"/>`
    : `<circle cx="480" cy="150" r="64" fill="${accent}" fill-opacity="0.28"/>`;
  const rainStrokes = isRain
    ? `<g stroke="${accent}" stroke-opacity="0.45" stroke-width="2"><line x1="120" y1="30" x2="105" y2="95"/><line x1="250" y1="80" x2="235" y2="145"/><line x1="410" y1="45" x2="395" y2="110"/><line x1="560" y1="70" x2="545" y2="135"/></g>`
    : `<g fill="${accent}" fill-opacity="0.72"><circle cx="140" cy="110" r="3"/><circle cx="220" cy="70" r="2.2"/><circle cx="340" cy="135" r="3.5"/><circle cx="520" cy="95" r="2.5"/><circle cx="590" cy="160" r="3"/></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360"><defs><linearGradient id="as" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${skyTop}"/><stop offset="55%" stop-color="${skyMid}"/><stop offset="100%" stop-color="${skyBot}"/></linearGradient></defs><rect width="640" height="360" fill="url(#as)"/>${orb}${rainStrokes}<path d="M0 250 Q160 198 320 236 T640 218 L640 360 L0 360 Z" fill="#070b14" fill-opacity="0.62"/><path d="M0 288 Q220 252 440 284 T640 272 L640 360 L0 360 Z" fill="#030712" fill-opacity="0.88"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const UNIQUE_DEFAULT_WALLPAPER = {
  id: 'catalyst-unique-default' as const,
  label: 'Catalyst Prism 28 (Unique OS)',
  desc: 'Signature smoked liquid-glass obsidian arches & emerald aurora alpine horizon',
  tag: 'Unique OS · Default',
  category: 'unique' as const,
  imageUrl: make4kHorizonSvg('#04151e', '#0c3547', '#020617', '#0f766e', '#0b1929', '#6ee7b7'),
  previewUrl: make4kHorizonSvg('#04151e', '#0c3547', '#020617', '#0f766e', '#0b1929', '#6ee7b7'),
};

// 20 OS-Level Normal Wallpapers (ultra-lightweight vector gradients — zero raster RAM bloat)
export const NORMAL_OS_WALLPAPERS: NormalWallpaperDef[] = [
  {
    id: 'normal-01',
    label: '01 · Sequoia Redwood Light',
    desc: 'Sunlit redwood ridge over emerald misty basin',
    tag: 'Light · Vector',
    imageUrl: make4kHorizonSvg('#06281e', '#0f4c3a', '#020f0b', '#059669', '#064e3b', '#6ee7b7'),
  },
  {
    id: 'normal-02',
    label: '02 · Starry Violet Mirror',
    desc: 'Twilight purple peaks reflected on mirror lake',
    tag: 'Light · Vector',
    imageUrl: make4kHorizonSvg('#1e1b4b', '#312e81', '#09090b', '#6d28d9', '#1e1b4b', '#c4b5fd'),
  },
  {
    id: 'normal-03',
    label: '03 · Coastal Dawn Tarmac',
    desc: 'Sunrise coastal cliffs over alpine ocean pass',
    tag: 'Light · Vector',
    imageUrl: make4kHorizonSvg('#0c4a6e', '#7c2d12', '#090d16', '#f59e0b', '#1e293b', '#fde68a'),
  },
  {
    id: 'normal-04',
    label: '04 · Frosted Prism Capsules',
    desc: 'Studio tactile crystal pillars in soft emerald light',
    tag: 'Light · Vector',
    imageUrl: make4kWaveSvg('#042f2e', '#0e7490', '#312e81', '#020617', '#6ee7b7'),
  },
  {
    id: 'normal-05',
    label: '05 · Alpine Serenity Mist',
    desc: 'Soft glacier lake horizon bathed in morning haze',
    tag: 'Light · Vector',
    imageUrl: make4kHorizonSvg('#083344', '#155e75', '#020617', '#0284c7', '#0f172a', '#bae6fd'),
  },
  {
    id: 'normal-06',
    label: '06 · Obsidian Dune Silk',
    desc: 'Sleek charcoal silk dunes with silver crest',
    tag: 'Normal · 4K',
    imageUrl: make4kWaveSvg('#020617', '#1e293b', '#334155', '#0f172a', '#94a3b8'),
  },
  {
    id: 'normal-07',
    label: '07 · Nordic Glacier Crest',
    desc: 'Crisp arctic cerulean ridge under winter sun',
    tag: 'Normal · 4K',
    imageUrl: make4kHorizonSvg('#082f49', '#0369a1', '#0f172a', '#38bdf8', '#0c4a6e', '#e0f2fe'),
  },
  {
    id: 'normal-08',
    label: '08 · Amber Sahara Terraces',
    desc: 'Warm desert gold ridges fading into amber twilight',
    tag: 'Normal · 4K',
    imageUrl: make4kHorizonSvg('#451a03', '#b45309', '#1c1917', '#d97706', '#292524', '#fde68a', '68%', '28%'),
  },
  {
    id: 'normal-09',
    label: '09 · Emerald Tide Horizon',
    desc: 'Deep teal ocean horizon with jade coastal fog',
    tag: 'Normal · 4K',
    imageUrl: make4kHorizonSvg('#022c22', '#065f46', '#042f2e', '#10b981', '#064e3b', '#a7f3d0', '35%', '22%'),
  },
  {
    id: 'normal-10',
    label: '10 · Pearl Matte Marble',
    desc: 'Bright daytime frosted mineral studio canvas',
    tag: 'Normal · Light',
    imageUrl: make4kWaveSvg('#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8', '#38bdf8'),
  },
  {
    id: 'normal-11',
    label: '11 · Indigo Sierra Night',
    desc: 'Midnight cobalt alpine valleys under clear dusk',
    tag: 'Normal · 4K',
    imageUrl: make4kHorizonSvg('#0f172a', '#1e1b4b', '#090d16', '#4338ca', '#1e1b4b', '#a5b4fc'),
  },
  {
    id: 'normal-12',
    label: '12 · Copper Canyon Dusk',
    desc: 'Terracotta sunset ridges over shadow canyon',
    tag: 'Normal · 4K',
    imageUrl: make4kHorizonSvg('#4c0519', '#9f1239', '#18181b', '#e11d48', '#27272a', '#fda4af', '74%', '30%'),
  },
  {
    id: 'normal-13',
    label: '13 · Mint Vapor Strata',
    desc: 'Airy mint crystal waves with studio illumination',
    tag: 'Normal · 4K',
    imageUrl: make4kWaveSvg('#042f2e', '#115e59', '#2dd4bf', '#0f766e', '#99f6e4'),
  },
  {
    id: 'normal-14',
    label: '14 · Monochrome Quartz',
    desc: 'Minimalist graphite geometric horizon planes',
    tag: 'Normal · 4K',
    imageUrl: make4kHorizonSvg('#18181b', '#3f3f46', '#09090b', '#71717a', '#18181b', '#f4f4f5'),
  },
  {
    id: 'normal-15',
    label: '15 · Pacific Mist Morning',
    desc: 'Pale daylight sky & slate harbor silhouettes',
    tag: 'Normal · Light',
    imageUrl: make4kHorizonSvg('#e0f2fe', '#bae6fd', '#334155', '#64748b', '#1e293b', '#ffffff', '28%', '20%'),
  },
  {
    id: 'normal-16',
    label: '16 · Velvet Plum Horizon',
    desc: 'Deep mulberry ridge layers at evening last light',
    tag: 'Normal · 4K',
    imageUrl: make4kHorizonSvg('#2e1065', '#6b21a8', '#09090b', '#9333ea', '#1e1b4b', '#e9d5ff'),
  },
  {
    id: 'normal-17',
    label: '17 · Solar Eclipse Corona',
    desc: 'Obsidian zenith halo with crisp warm champagne arc',
    tag: 'Normal · 4K',
    imageUrl: make4kWaveSvg('#030712', '#0f172a', '#1e293b', '#020617', '#fbbf24'),
  },
  {
    id: 'normal-18',
    label: '18 · Glacial Turquoise Basin',
    desc: 'Vivid cyan fjord depths against dark basalt cliffs',
    tag: 'Normal · 4K',
    imageUrl: make4kHorizonSvg('#083344', '#0e7490', '#020617', '#06b6d4', '#0f172a', '#67e8f9'),
  },
  {
    id: 'normal-19',
    label: '19 · Lavender Silk Dawn',
    desc: 'Soft pastel lilac morning waves over porcelain mist',
    tag: 'Normal · Light',
    imageUrl: make4kWaveSvg('#f5f3ff', '#ede9fe', '#c4b5fd', '#8b5cf6', '#f472b6'),
  },
  {
    id: 'normal-20',
    label: '20 · Deep Jade Forest Matte',
    desc: 'Calm forest emerald curves for zero-fatigue focus',
    tag: 'Normal · 4K',
    imageUrl: make4kWaveSvg('#022c22', '#064e3b', '#047857', '#022c22', '#34d399'),
  },
];

// 20 OS-Level Live Animated Anime Wallpapers (60fps canvas renderer)
export const LIVE_ANIME_WALLPAPERS: LiveAnimeWallpaperDef[] = [
  {
    id: 'anime-01',
    sceneNumber: 1,
    label: '01 · Sakura Courtyard Breeze',
    desc: 'Drifting pink cherry blossom petals past dusk temple eaves',
    tag: 'Live Anime',
    skyTop: '#1e1b4b',
    skyMid: '#701a75',
    skyBot: '#f472b6',
    accent: '#fbcfe8',
    particleKind: 'sakura',
    previewUrl: makeAnimePreviewSvg('#1e1b4b', '#701a75', '#f472b6', '#fbcfe8', 'sakura'),
  },
  {
    id: 'anime-02',
    sceneNumber: 2,
    label: '02 · Tokyo Midnight Rain',
    desc: 'Rain streaks shimmer with cyber neon puddle reflections',
    tag: 'Live Anime',
    skyTop: '#020617',
    skyMid: '#0f172a',
    skyBot: '#1e293b',
    accent: '#38bdf8',
    particleKind: 'rain',
    previewUrl: makeAnimePreviewSvg('#020617', '#0f172a', '#1e293b', '#38bdf8', 'rain'),
  },
  {
    id: 'anime-03',
    sceneNumber: 3,
    label: '03 · Spirited Ocean Train',
    desc: 'Moonlit shallow sea horizon with gliding lit train silhouette',
    tag: 'Live Anime',
    skyTop: '#0f172a',
    skyMid: '#1d4ed8',
    skyBot: '#38bdf8',
    accent: '#fde68a',
    particleKind: 'ocean-train',
    previewUrl: makeAnimePreviewSvg('#0f172a', '#1d4ed8', '#38bdf8', '#fde68a', 'ocean-train'),
  },
  {
    id: 'anime-04',
    sceneNumber: 4,
    label: '04 · Lofi Twilight Rooftop',
    desc: 'Pastel orange sunset clouds, powerlines & city radio beacons',
    tag: 'Live Anime',
    skyTop: '#312e81',
    skyMid: '#be185d',
    skyBot: '#fb923c',
    accent: '#fef08a',
    particleKind: 'rooftop',
    previewUrl: makeAnimePreviewSvg('#312e81', '#be185d', '#fb923c', '#fef08a', 'rooftop'),
  },
  {
    id: 'anime-05',
    sceneNumber: 5,
    label: '05 · Firefly Bamboo Grove',
    desc: 'Emerald forest bamboo swaying with glowing forest fireflies',
    tag: 'Live Anime',
    skyTop: '#022c22',
    skyMid: '#064e3b',
    skyBot: '#0f766e',
    accent: '#bef264',
    particleKind: 'firefly',
    previewUrl: makeAnimePreviewSvg('#022c22', '#064e3b', '#0f766e', '#bef264', 'firefly'),
  },
  {
    id: 'anime-06',
    sceneNumber: 6,
    label: '06 · Snowy Kyoto Lanterns',
    desc: 'Soft evening snowfall drifting past warm paper shrine lanterns',
    tag: 'Live Anime',
    skyTop: '#0c192c',
    skyMid: '#1e3a5f',
    skyBot: '#334155',
    accent: '#fdba74',
    particleKind: 'snow-lantern',
    previewUrl: makeAnimePreviewSvg('#0c192c', '#1e3a5f', '#334155', '#fdba74', 'snow-lantern'),
  },
  {
    id: 'anime-07',
    sceneNumber: 7,
    label: '07 · Neo-Tokyo Hologram',
    desc: 'High-altitude futuristic towers, speed trails & cyber grid aura',
    tag: 'Live Anime',
    skyTop: '#090d16',
    skyMid: '#1e1b4b',
    skyBot: '#0f766e',
    accent: '#2dd4bf',
    particleKind: 'cyber-holo',
    previewUrl: makeAnimePreviewSvg('#090d16', '#1e1b4b', '#0f766e', '#2dd4bf', 'cyber-holo'),
  },
  {
    id: 'anime-08',
    sceneNumber: 8,
    label: '08 · Meteor Observatory',
    desc: 'Radiant split comet streaking across crisp starfield twilight',
    tag: 'Live Anime',
    skyTop: '#020617',
    skyMid: '#312e81',
    skyBot: '#be185d',
    accent: '#a5f3fc',
    particleKind: 'meteor',
    previewUrl: makeAnimePreviewSvg('#020617', '#312e81', '#be185d', '#a5f3fc', 'meteor'),
  },
  {
    id: 'anime-09',
    sceneNumber: 9,
    label: '09 · Mt. Fuji Dawn Mist',
    desc: 'Rising coral sun over snow-capped Fuji & drifting lake fog',
    tag: 'Live Anime',
    skyTop: '#1e293b',
    skyMid: '#e11d48',
    skyBot: '#fed7aa',
    accent: '#fffbeb',
    particleKind: 'fuji-dawn',
    previewUrl: makeAnimePreviewSvg('#1e293b', '#e11d48', '#fed7aa', '#fffbeb', 'fuji-dawn'),
  },
  {
    id: 'anime-10',
    sceneNumber: 10,
    label: '10 · Floating Sky Islands',
    desc: 'Cel-shaded cumulus clouds & drifting airship silhouettes',
    tag: 'Live Anime',
    skyTop: '#0369a1',
    skyMid: '#38bdf8',
    skyBot: '#bae6fd',
    accent: '#ffffff',
    particleKind: 'sky-islands',
    previewUrl: makeAnimePreviewSvg('#0369a1', '#38bdf8', '#bae6fd', '#ffffff', 'sky-islands'),
  },
  {
    id: 'anime-11',
    sceneNumber: 11,
    label: '11 · Lantern Harbor Dusk',
    desc: 'Warm floating sky lanterns ascending over dark coastal water',
    tag: 'Live Anime',
    skyTop: '#0f172a',
    skyMid: '#4c1d95',
    skyBot: '#c2410c',
    accent: '#fbbf24',
    particleKind: 'harbor-lanterns',
    previewUrl: makeAnimePreviewSvg('#0f172a', '#4c1d95', '#c2410c', '#fbbf24', 'harbor-lanterns'),
  },
  {
    id: 'anime-12',
    sceneNumber: 12,
    label: '12 · Bioluminescent Abyss',
    desc: 'Luminous azure sea sprites & caustic light beams underwater',
    tag: 'Live Anime',
    skyTop: '#042f2e',
    skyMid: '#0f172a',
    skyBot: '#020617',
    accent: '#22d3ee',
    particleKind: 'abyss',
    previewUrl: makeAnimePreviewSvg('#042f2e', '#0f172a', '#020617', '#22d3ee', 'abyss'),
  },
  {
    id: 'anime-13',
    sceneNumber: 13,
    label: '13 · Maple Shrine Autumn',
    desc: 'Crimson momiji leaves swirling across golden temple afternoon',
    tag: 'Live Anime',
    skyTop: '#450a0a',
    skyMid: '#b91c1c',
    skyBot: '#f59e0b',
    accent: '#fca5a5',
    particleKind: 'maple',
    previewUrl: makeAnimePreviewSvg('#450a0a', '#b91c1c', '#f59e0b', '#fca5a5', 'maple'),
  },
  {
    id: 'anime-14',
    sceneNumber: 14,
    label: '14 · Cherry Moon Torii',
    desc: 'Giant harvest moon behind lakeside torii & fluttering petals',
    tag: 'Live Anime',
    skyTop: '#090d16',
    skyMid: '#3b0764',
    skyBot: '#831843',
    accent: '#fde047',
    particleKind: 'cherry-moon',
    previewUrl: makeAnimePreviewSvg('#090d16', '#3b0764', '#831843', '#fde047', 'cherry-moon'),
  },
  {
    id: 'anime-15',
    sceneNumber: 15,
    label: '15 · Golden Classroom Rain',
    desc: 'Late-afternoon sunbeams cutting through gentle rain droplets',
    tag: 'Live Anime',
    skyTop: '#1e293b',
    skyMid: '#0e7490',
    skyBot: '#fbbf24',
    accent: '#fef3c7',
    particleKind: 'golden-rain',
    previewUrl: makeAnimePreviewSvg('#1e293b', '#0e7490', '#fbbf24', '#fef3c7', 'golden-rain'),
  },
  {
    id: 'anime-16',
    sceneNumber: 16,
    label: '16 · Aurora Glacier Peak',
    desc: 'Silk northern lights curving above sharp anime snow peaks',
    tag: 'Live Anime',
    skyTop: '#020617',
    skyMid: '#064e3b',
    skyBot: '#0f172a',
    accent: '#6ee7b7',
    particleKind: 'aurora-peak',
    previewUrl: makeAnimePreviewSvg('#020617', '#064e3b', '#0f172a', '#6ee7b7', 'aurora-peak'),
  },
  {
    id: 'anime-17',
    sceneNumber: 17,
    label: '17 · Moonlit Samurai Reeds',
    desc: 'Silver susuki grass ripples in wind under crisp crescent moon',
    tag: 'Live Anime',
    skyTop: '#020617',
    skyMid: '#1e293b',
    skyBot: '#334155',
    accent: '#e2e8f0',
    particleKind: 'samurai-reeds',
    previewUrl: makeAnimePreviewSvg('#020617', '#1e293b', '#334155', '#e2e8f0', 'samurai-reeds'),
  },
  {
    id: 'anime-18',
    sceneNumber: 18,
    label: '18 · Cyber Shinjuku Express',
    desc: 'Elevated bullet train crossing sunset viaduct bokeh',
    tag: 'Live Anime',
    skyTop: '#0f172a',
    skyMid: '#6d28d9',
    skyBot: '#ec4899',
    accent: '#67e8f9',
    particleKind: 'bullet-train',
    previewUrl: makeAnimePreviewSvg('#0f172a', '#6d28d9', '#ec4899', '#67e8f9', 'bullet-train'),
  },
  {
    id: 'anime-19',
    sceneNumber: 19,
    label: '19 · Crystal Alchemy Night',
    desc: 'Floating geometric crystal prisms & stardust above obsidian ruins',
    tag: 'Live Anime',
    skyTop: '#030712',
    skyMid: '#1e1b4b',
    skyBot: '#0e7490',
    accent: '#7dd3fc',
    particleKind: 'crystal-runes',
    previewUrl: makeAnimePreviewSvg('#030712', '#1e1b4b', '#0e7490', '#7dd3fc', 'crystal-runes'),
  },
  {
    id: 'anime-20',
    sceneNumber: 20,
    label: '20 · Solstice Starlight Gate',
    desc: 'Ancient stone arch opening onto swirling pastel nebula sky',
    tag: 'Live Anime',
    skyTop: '#090d16',
    skyMid: '#4c1d95',
    skyBot: '#0f766e',
    accent: '#f0abfc',
    particleKind: 'starlight-gate',
    previewUrl: makeAnimePreviewSvg('#090d16', '#4c1d95', '#0f766e', '#f0abfc', 'starlight-gate'),
  },
];

export type WallpaperShufflePool = 'all' | 'normal' | 'live-anime' | 'unique-and-curated';
export type WallpaperShuffleIntervalSec = 0 | 15 | 30 | 60 | 300 | 900 | 1800 | 3600;

export interface WallpaperShuffleConfig {
  enabled: boolean;
  intervalSec: WallpaperShuffleIntervalSec;
  pool: WallpaperShufflePool;
}

export const WALLPAPER_SHUFFLE_KEY = 'catalyst_wallpaper_shuffle_v1';

export const DEFAULT_WALLPAPER_SHUFFLE: WallpaperShuffleConfig = {
  enabled: false,
  intervalSec: 60,
  pool: 'all',
};

export const WALLPAPER_SHUFFLE_INTERVALS: {
  sec: WallpaperShuffleIntervalSec;
  label: string;
}[] = [
  { sec: 0, label: 'Off' },
  { sec: 15, label: '15s' },
  { sec: 30, label: '30s' },
  { sec: 60, label: '1m' },
  { sec: 300, label: '5m' },
  { sec: 900, label: '15m' },
  { sec: 1800, label: '30m' },
  { sec: 3600, label: '1h' },
];

export function loadWallpaperShuffleConfig(): WallpaperShuffleConfig {
  if (typeof window === 'undefined') return DEFAULT_WALLPAPER_SHUFFLE;
  try {
    const raw = window.localStorage.getItem(WALLPAPER_SHUFFLE_KEY);
    if (!raw) return DEFAULT_WALLPAPER_SHUFFLE;
    return { ...DEFAULT_WALLPAPER_SHUFFLE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_WALLPAPER_SHUFFLE;
  }
}

export function saveWallpaperShuffleConfig(cfg: WallpaperShuffleConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WALLPAPER_SHUFFLE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function isNormalWallpaperId(id: string): id is NormalWallpaperId {
  return id.startsWith('normal-');
}

export function isLiveAnimeWallpaperId(id: string): id is LiveAnimeWallpaperId {
  return id.startsWith('anime-');
}

export function getNormalWallpaper(id: string): NormalWallpaperDef | undefined {
  return NORMAL_OS_WALLPAPERS.find((w) => w.id === id);
}

export function getLiveAnimeWallpaper(id: string): LiveAnimeWallpaperDef | undefined {
  return LIVE_ANIME_WALLPAPERS.find((w) => w.id === id);
}
