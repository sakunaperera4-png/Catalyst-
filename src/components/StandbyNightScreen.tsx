import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import type { Track, WallpaperPreset } from '../data/musicData';
import { PrecisionScreensaverStage } from './PrecisionScreensaverStage';

interface StandbyNightScreenProps {
  track: Track | null;
  isPlaying: boolean;
  wallpaperPreset?: WallpaperPreset;
  customWallpaperUrl?: string | null;
  customWallpaperType?: 'image' | 'video' | null;
  brightnessDim?: number;
  isHomeScreensaver?: boolean;
  onToggleHomeScreensaver?: () => void;
  onTogglePlay?: () => void;
  onPrevTrack?: () => void;
  onNextTrack?: () => void;
  onWake: () => void;
}

export const StandbyNightScreen: React.FC<StandbyNightScreenProps> = ({
  track,
  isPlaying,
  wallpaperPreset = 'sequoia-forest',
  customWallpaperUrl = null,
  customWallpaperType = null,
  brightnessDim = 10,
  isHomeScreensaver = false,
  onToggleHomeScreensaver,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onWake,
}) => {
  useEffect(() => {
    const el = document.documentElement;
    if (!document.fullscreenElement && el?.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onWake();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onWake]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      role="dialog"
      aria-label="Precision Fullscreen Screensaver"
      className="fixed inset-0 z-[85] overflow-hidden bg-slate-950"
    >
      <PrecisionScreensaverStage
        wallpaperPreset={wallpaperPreset}
        customWallpaperUrl={customWallpaperUrl}
        customWallpaperType={customWallpaperType}
        brightnessDim={brightnessDim}
        activeTrack={track}
        isPlaying={isPlaying}
        onTogglePlay={onTogglePlay}
        onPrevTrack={onPrevTrack}
        onNextTrack={onNextTrack}
        mode="screensaver"
        isHomeScreensaver={isHomeScreensaver}
        onToggleHomeScreensaver={onToggleHomeScreensaver}
        onWake={onWake}
      />
    </motion.div>
  );
};
