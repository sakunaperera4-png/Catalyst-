import React from 'react';
import {
  Calculator,
  Camera,
  Clock,
  Settings,
  StickyNote,
} from 'lucide-react';
import {
  CATALYST_OS_LOGO,
  GIVEN_APP_ICONS,
  ONEUI17_3D_ICONS,
  UPLOADED_TAHOE_ICONS,
} from '../data/appIcons';
import type { ActiveMacApp } from './MacShellBar';
import type { AppIconPack } from '../data/osEffects';

export type GivenIconKey = ActiveMacApp;

const CLASSIC_ICON_META: Partial<Record<GivenIconKey, { src: string; scaleClass: string }>> = {
  music: { src: GIVEN_APP_ICONS.music, scaleClass: 'scale-[1.18]' },
  video: { src: GIVEN_APP_ICONS.video, scaleClass: 'scale-[1.18]' },
  pdf: { src: GIVEN_APP_ICONS.pdf, scaleClass: 'scale-[1.18]' },
  browser: { src: GIVEN_APP_ICONS.browser, scaleClass: 'scale-[1.18]' },
  study: { src: GIVEN_APP_ICONS.study, scaleClass: 'scale-[1.12]' },
};

const ICON_PACK_KEY = 'catalyst_oneui17_icon_pack_v2';

const preloadedUrls = new Set<string>();

function preloadUrlList(urls: string[]): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  for (const url of urls) {
    if (!url || preloadedUrls.has(url)) continue;
    preloadedUrls.add(url);
    const img = new Image();
    img.decoding = 'sync';
    img.src = url;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  }
}

export function preloadAppIconPack(pack?: AppIconPack): void {
  const active = pack || getStoredIconPack();
  if (active === 'oneui17-3d') {
    preloadUrlList([CATALYST_OS_LOGO, ...Object.values(ONEUI17_3D_ICONS)]);
  } else if (active === 'classic') {
    preloadUrlList([CATALYST_OS_LOGO, ...Object.values(GIVEN_APP_ICONS)]);
  } else {
    preloadUrlList([CATALYST_OS_LOGO, ...Object.values(UPLOADED_TAHOE_ICONS)]);
  }
}

export function getStoredIconPack(): AppIconPack {
  if (typeof window === 'undefined') return 'macos26';
  try {
    const v = window.localStorage.getItem(ICON_PACK_KEY);
    if (v === 'classic' || v === 'oneui17-3d' || v === 'macos26') return v;
    return 'macos26';
  } catch {
    return 'macos26';
  }
}

let cachedPack: AppIconPack = getStoredIconPack();
const listeners = new Set<() => void>();

export function setStoredIconPack(pack: AppIconPack): void {
  cachedPack = pack;
  preloadAppIconPack(pack);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ICON_PACK_KEY, pack);
      window.dispatchEvent(new CustomEvent('catalyst-icon-pack-changed', { detail: pack }));
    } catch {
      // ignore
    }
  }
  listeners.forEach((cb) => cb());
}

function subscribeIconPack(cb: () => void): () => void {
  listeners.add(cb);
  if (typeof window === 'undefined') {
    return () => listeners.delete(cb);
  }
  const onPackChange = (ev: Event) => {
    const detail = (ev as CustomEvent<AppIconPack>).detail;
    if (detail === 'macos26' || detail === 'oneui17-3d' || detail === 'classic') {
      cachedPack = detail;
      preloadAppIconPack(detail);
      cb();
    }
  };
  window.addEventListener('catalyst-icon-pack-changed', onPackChange);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('catalyst-icon-pack-changed', onPackChange);
  };
}

function getIconPackSnapshot(): AppIconPack {
  return cachedPack;
}

if (typeof window !== 'undefined') {
  preloadAppIconPack(cachedPack);
}

interface CroppedAppIconProps {
  iconKey: GivenIconKey | 'launcher' | 'messages';
  alt: string;
  className?: string;
  iconPack?: AppIconPack;
  packOverride?: AppIconPack;
}

const MacOs26TahoeIcon: React.FC<{
  iconKey: GivenIconKey | 'launcher' | 'messages';
  alt: string;
  className: string;
}> = ({ iconKey, alt, className }) => {
  const src =
    UPLOADED_TAHOE_ICONS[iconKey as keyof typeof UPLOADED_TAHOE_ICONS] ||
    UPLOADED_TAHOE_ICONS.settings;

  // Pre-cropped 144x144 WebP squircle assets decode synchronously with zero CSS zoom overhead
  return (
    <span
      aria-label={alt}
      className={`relative block overflow-hidden shrink-0 select-none rounded-[22%] shadow-[0_6px_14px_rgba(0,0,0,0.34)] ${className}`}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        loading="eager"
        decoding="sync"
        fetchPriority="high"
        className="w-full h-full object-cover object-center pointer-events-none"
      />
    </span>
  );
};

export const CroppedAppIcon: React.FC<CroppedAppIconProps> = React.memo(({
  iconKey,
  alt,
  className = 'w-10 h-10 rounded-[13px]',
  iconPack,
  packOverride,
}) => {
  const livePack = React.useSyncExternalStore(
    subscribeIconPack,
    getIconPackSnapshot,
    () => 'macos26' as AppIconPack
  );

  const effectivePack = packOverride ?? iconPack ?? livePack;
  const oneUiSrc = ONEUI17_3D_ICONS[iconKey as keyof typeof ONEUI17_3D_ICONS];

  if (effectivePack === 'macos26') {
    return <MacOs26TahoeIcon iconKey={iconKey} alt={alt} className={className} />;
  }

  if (effectivePack === 'oneui17-3d' && oneUiSrc) {
    return (
      <span
        className={`relative flex items-center justify-center overflow-hidden shrink-0 select-none ${className}`}
      >
        <img
          src={oneUiSrc}
          alt={alt}
          draggable={false}
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          className="w-full h-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)] pointer-events-none"
        />
      </span>
    );
  }

  const meta = CLASSIC_ICON_META[iconKey as GivenIconKey];
  if (!meta) {
    const isCalc = iconKey === 'calculator';
    const isSettings = iconKey === 'settings' || iconKey === 'launcher';
    const isPrecisionClock = iconKey === 'precision-clock';
    const isPhotos = iconKey === 'photos';
    return (
      <span
        aria-label={alt}
        className={`relative flex items-center justify-center overflow-hidden shrink-0 select-none border border-white/30 shadow-inner ${
          isSettings
            ? 'bg-gradient-to-br from-slate-700 via-slate-800 to-slate-950 text-sky-200'
            : isPrecisionClock
            ? 'bg-gradient-to-br from-indigo-500 via-sky-500 to-emerald-400 text-white'
            : isPhotos
            ? 'bg-gradient-to-br from-rose-400 via-amber-400 to-emerald-400 text-slate-950'
            : isCalc
            ? 'bg-gradient-to-br from-cyan-400 via-sky-500 to-indigo-600 text-white'
            : 'bg-gradient-to-br from-emerald-300 via-teal-400 to-cyan-600 text-slate-950'
        } ${className}`}
      >
        {isSettings ? (
          <Settings className="w-[54%] h-[54%]" />
        ) : isPrecisionClock ? (
          <Clock className="w-[54%] h-[54%]" />
        ) : isPhotos ? (
          <Camera className="w-[54%] h-[54%]" />
        ) : isCalc ? (
          <Calculator className="w-[54%] h-[54%]" />
        ) : (
          <StickyNote className="w-[54%] h-[54%]" />
        )}
      </span>
    );
  }

  return (
    <span className={`relative block overflow-hidden shrink-0 select-none ${className}`}>
      <img
        src={meta.src}
        alt={alt}
        draggable={false}
        loading="eager"
        decoding="sync"
        fetchPriority="high"
        className={`w-full h-full object-cover object-center pointer-events-none ${meta.scaleClass}`}
      />
    </span>
  );
});
