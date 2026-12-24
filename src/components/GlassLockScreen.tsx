import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Pause, Play, Snowflake } from 'lucide-react';
import { ASSETS, type Track, type WallpaperPreset } from '../data/musicData';
import type { VideoItem } from '../data/videoData';
import { GIVEN_SYSTEM_ICONS } from '../data/appIcons';
import {
  DEFAULT_ADAPTIVE_CLOCK,
  DEFAULT_DYNAMIC_ISLAND_CONFIG,
  DEFAULT_NOW_BAR_CONFIG,
  type AdaptiveClockConfig,
  type DynamicIslandConfig,
  type LivePillMode,
  type NowBarConfig,
  type SavedClockLook,
} from '../data/osEffects';
import type { WallpaperClockAnalysis } from '../utils/wallpaperClockAnalyzer';
import { AdaptiveDepthClock } from './AdaptiveDepthClock';
import { LiveWallpaper } from './LiveWallpaper';
import { NowBarOverlay } from './NowBarOverlay';
import { DynamicIslandOverlay } from './DynamicIslandOverlay';
import { AppleLogo } from './AppleLogo';

interface GlassLockScreenProps {
  wallpaperPreset?: WallpaperPreset;
  wallpaperUrl?: string | null;
  customWallpaperType?: 'image' | 'video' | null;
  clockConfig?: AdaptiveClockConfig;
  clockAnalysis?: WallpaperClockAnalysis;
  activeTrack?: Track | null;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  activeVideo?: VideoItem | null;
  isVideoPlaying?: boolean;
  onToggleVideoPlay?: () => void;
  savedLooks?: SavedClockLook[];
  onSaveClockLook?: (name?: string) => void;
  onApplyClockLook?: (look: SavedClockLook) => void;
  onDeleteClockLook?: (id: string) => void;
  onOpenPrecisionClock?: () => void;
  onChangeClockConfig?: (patch: Partial<AdaptiveClockConfig>) => void;
  batteryPct?: number;
  studyTimeLabel?: string;
  livePillMode?: LivePillMode;
  nowBarConfig?: NowBarConfig;
  dynamicIslandConfig?: DynamicIslandConfig;
  currentTime?: number;
  onPrevTrack?: () => void;
  onNextTrack?: () => void;
  onSeekTrack?: (sec: number) => void;
  onSwitchLivePillMode?: (mode: LivePillMode) => void;
  pomoTimeLabel?: string;
  pomoRunning?: boolean;
  onUnlock: () => void;
}

const FALLBACK_ANALYSIS: WallpaperClockAnalysis = {
  suggestedColor: '#f8fafc',
  secondaryGlow: 'rgba(110, 231, 183, 0.4)',
  needsDarkScrim: false,
  foregroundCutoutUrl: null,
  topLuminance: 96,
  subjectOverlapRatio: 0,
};

export const GlassLockScreen: React.FC<GlassLockScreenProps> = ({
  wallpaperPreset = 'scenic-valley',
  wallpaperUrl = null,
  customWallpaperType = null,
  clockConfig = DEFAULT_ADAPTIVE_CLOCK,
  clockAnalysis = FALLBACK_ANALYSIS,
  activeTrack = null,
  isPlaying = false,
  onTogglePlay,
  activeVideo = null,
  isVideoPlaying = false,
  onToggleVideoPlay,
  savedLooks = [],
  onSaveClockLook,
  onApplyClockLook,
  onDeleteClockLook,
  onOpenPrecisionClock,
  onChangeClockConfig,
  batteryPct = 88,
  studyTimeLabel = '2h 14m',
  livePillMode = 'now-bar',
  nowBarConfig = DEFAULT_NOW_BAR_CONFIG,
  dynamicIslandConfig = DEFAULT_DYNAMIC_ISLAND_CONFIG,
  currentTime = 0,
  onPrevTrack = () => {},
  onNextTrack = () => {},
  onSeekTrack = () => {},
  onSwitchLivePillMode,
  pomoTimeLabel,
  pomoRunning,
  onUnlock,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [unlocking, setUnlocking] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const triggerFingerprintUnlock = useCallback(() => {
    if (unlocking) return;
    setUnlocking(true);
    timerRef.current = window.setTimeout(() => {
      onUnlock();
    }, 640);
  }, [unlocking, onUnlock]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        triggerFingerprintUnlock();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerFingerprintUnlock]);

  const snowBurstVectors = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const angle = (i / 18) * Math.PI * 2;
        const dist = 85 + (i % 3) * 42;
        return {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist,
          size: 12 + (i % 3) * 4,
          delay: (i % 4) * 0.035,
        };
      }),
    []
  );

  const somethingPlaying = isPlaying || isVideoPlaying;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 1 }}
      animate={
        unlocking
          ? { opacity: [1, 0.98, 0.88], scale: [1, 1.01, 1.028] }
          : { opacity: 1, scale: 1 }
      }
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: unlocking ? 0.62 : 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 overflow-hidden flex flex-col items-center justify-between py-12 px-6 select-none bg-black"
    >
      {/* Subtle persistent CatalystOS badge on dark top margin */}
      <div className="relative z-20 flex items-center gap-2 text-white/75 text-[12px] font-medium tracking-[0.08em] pt-1">
        <AppleLogo className="w-3.5 h-4 fill-white/80" />
        <span>CatalystOS</span>
      </div>
      {/* Home Screen Copy Wallpaper (Sharp/Clear, Taskbar/Dock Hidden) */}
      <LiveWallpaper
        preset={wallpaperPreset}
        customWallpaperUrl={wallpaperUrl}
        customWallpaperType={customWallpaperType}
        activeTrack={activeTrack}
        isPlaying={isPlaying}
        brightnessDim={0}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-slate-950/40"
      />
      {unlocking && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[12] bg-[radial-gradient(circle_at_50%_72%,rgba(186,230,253,0.34)_0%,rgba(110,231,183,0.16)_38%,transparent_72%)] semii-unlock-glass-pulse"
        />
      )}

      {/* Full-Screen Depth Cutout Layer overlapping lower clock digits cleanly */}
      {clockConfig.depthEnabled && clockAnalysis.foregroundCutoutUrl && (
        <img
          src={clockAnalysis.foregroundCutoutUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 w-screen h-screen object-cover z-[15]"
        />
      )}

      {/* Home Screen Style Wallpaper-Adaptive Depth Clock */}
      <motion.div
        animate={
          unlocking
            ? { scale: [1, 1.032, 1.055], opacity: [1, 1, 0.72] }
            : { scale: 1, opacity: 1 }
        }
        transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-[680px] pt-6 sm:pt-10 overflow-visible"
      >
        <AdaptiveDepthClock
          now={now}
          config={clockConfig}
          analysis={clockAnalysis}
          renderCutoutLayer={false}
          batteryPct={batteryPct}
          studyTimeLabel={studyTimeLabel}
          savedLooks={savedLooks}
          onSaveLook={onSaveClockLook}
          onApplyLook={onApplyClockLook}
          onDeleteLook={onDeleteClockLook}
          onOpenPrecisionClock={onOpenPrecisionClock}
          onChangeConfig={onChangeClockConfig}
        />
      </motion.div>

      {/* Strictly Mutually Exclusive Lockscreen Live Pill: Now Bar OR Dynamic Island (never both!) */}
      {livePillMode === 'dynamic-island' && dynamicIslandConfig.enabledOnLockscreen && (
        <DynamicIslandOverlay
          config={dynamicIslandConfig}
          surface="lockscreen"
          activeTrack={activeTrack}
          isPlaying={isPlaying}
          currentTime={currentTime}
          onTogglePlay={() => onTogglePlay?.()}
          onPrevTrack={onPrevTrack}
          onNextTrack={onNextTrack}
          onSeek={onSeekTrack}
          pomoTimeLabel={pomoTimeLabel}
          pomoRunning={pomoRunning}
          onSwitchToNowBar={onSwitchLivePillMode ? () => onSwitchLivePillMode('now-bar') : undefined}
        />
      )}

      {livePillMode === 'now-bar' && nowBarConfig.enabledOnLockscreen && (
        <NowBarOverlay
          config={nowBarConfig}
          surface="lockscreen"
          activeTrack={activeTrack}
          isPlaying={isPlaying}
          onTogglePlay={() => onTogglePlay?.()}
          onPrevTrack={onPrevTrack}
          onNextTrack={onNextTrack}
          pomoTimeLabel={pomoTimeLabel}
          pomoRunning={pomoRunning}
          batteryPct={batteryPct}
          onSwitchToIsland={
            onSwitchLivePillMode ? () => onSwitchLivePillMode('dynamic-island') : undefined
          }
        />
      )}

      {/* Live Playing Pill ONLY when media is actively playing and no Now Bar handles it */}
      <div className="relative z-30 flex flex-col items-center gap-6 w-full max-w-[420px]">
        {somethingPlaying && livePillMode === 'none' && (
          <div className="semii-carved-card w-full rounded-2xl px-4 py-3 flex items-center gap-3 text-white shadow-2xl">
            <img
              src={
                isPlaying && activeTrack
                  ? activeTrack.cover || ASSETS.coverCoastalDrive
                  : activeVideo?.thumbnail || ASSETS.scenicValleyWallpaper
              }
              alt=""
              className="w-10 h-10 rounded-xl object-cover border border-white/20 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-bold truncate">
                {isPlaying && activeTrack ? activeTrack.title : activeVideo?.title || 'Media'}
              </div>
              <div className="text-[11px] text-white/65 truncate">
                {isPlaying && activeTrack ? activeTrack.artist : 'Background Video'}
              </div>
            </div>
            <button
              type="button"
              onClick={isPlaying ? onTogglePlay : onToggleVideoPlay}
              aria-label={somethingPlaying ? 'Pause' : 'Play'}
              className="w-9 h-9 rounded-full bg-white text-slate-950 flex items-center justify-center shrink-0 shadow"
            >
              {somethingPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
          </div>
        )}

        {/* Fingerprint Unlock (Zero idle scan animation; Water Ripple + Aura of Snow on unlock) */}
        <div className="relative flex items-center justify-center pb-4">
          {unlocking && (
            <>
              {/* Expanding Water Ripple Waves */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute w-20 h-20 rounded-full border-2 border-cyan-200/80 shadow-[0_0_24px_rgba(125,211,252,0.75)] semii-unlock-wave-1"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute w-20 h-20 rounded-full border-2 border-emerald-200/75 shadow-[0_0_28px_rgba(110,231,183,0.7)] semii-unlock-wave-2"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute w-20 h-20 rounded-full border border-white/70 semii-unlock-wave-3"
              />

              {/* Aura of Snow Halo & Snowflake Particle Burst */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute w-56 h-56 rounded-full bg-[radial-gradient(circle,rgba(186,230,253,0.55)_0%,rgba(110,231,183,0.28)_45%,transparent_72%)] blur-xl semii-unlock-snow-aura"
              />
              {snowBurstVectors.map((v, idx) => (
                <motion.span
                  key={idx}
                  aria-hidden="true"
                  initial={{ x: 0, y: 0, scale: 0.3, opacity: 0.95 }}
                  animate={{ x: v.x, y: v.y, scale: 1.15, opacity: 0 }}
                  transition={{ duration: 0.62, delay: v.delay, ease: 'easeOut' }}
                  className="pointer-events-none absolute text-sky-100 drop-shadow-[0_0_10px_rgba(186,230,253,0.95)]"
                >
                  <Snowflake style={{ width: v.size, height: v.size }} />
                </motion.span>
              ))}
            </>
          )}

          <motion.button
            type="button"
            onClick={triggerFingerprintUnlock}
            whileHover={{ scale: 1.09 }}
            whileTap={{ scale: 0.92 }}
            animate={
              unlocking
                ? { scale: [1, 1.22, 0.92], opacity: [1, 1, 0.25] }
                : { scale: 1 }
            }
            transition={{ duration: 0.52, ease: 'easeOut' }}
            aria-label="Unlock with fingerprint"
            className="relative z-10 p-0 m-0 bg-transparent border-0 outline-none cursor-pointer flex items-center justify-center"
          >
            <img
              src={GIVEN_SYSTEM_ICONS.fingerprint}
              alt=""
              draggable={false}
              className={`w-16 h-16 sm:w-[70px] sm:h-[70px] object-contain invert transition-all duration-300 ${
                unlocking
                  ? 'drop-shadow-[0_0_28px_rgba(186,230,253,1)] brightness-125'
                  : 'opacity-90 drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)] hover:opacity-100'
              }`}
            />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};
