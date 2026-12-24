import React from 'react';
import type { Track, WallpaperPreset } from '../data/musicData';
import { MacWindowControls } from './MacWindowHeader';
import { PrecisionScreensaverStage } from './PrecisionScreensaverStage';

interface PrecisionClockAppProps {
  onShowToast: (msg: string) => void;
  wallpaperPreset?: WallpaperPreset;
  customWallpaperUrl?: string | null;
  customWallpaperType?: 'image' | 'video' | null;
  brightnessDim?: number;
  activeTrack?: Track | null;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  onPrevTrack?: () => void;
  onNextTrack?: () => void;
  isHomeScreensaver?: boolean;
  onToggleHomeScreensaver?: () => void;
  onOpenFullscreenScreensaver?: () => void;
  isSplit?: boolean;
  isMaximized?: boolean;
  onClose?: () => void;
  onMinimize?: () => void;
  onToggleMaximize?: () => void;
  onSnapLeft?: () => void;
  onSnapRight?: () => void;
}

export const PrecisionClockApp: React.FC<PrecisionClockAppProps> = ({
  onShowToast,
  wallpaperPreset = 'sequoia-forest',
  customWallpaperUrl = null,
  customWallpaperType = null,
  brightnessDim = 10,
  activeTrack = null,
  isPlaying = false,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  isHomeScreensaver = false,
  onToggleHomeScreensaver,
  onOpenFullscreenScreensaver,
  isSplit = false,
  isMaximized = false,
  onClose = () => {},
  onMinimize = () => {},
  onToggleMaximize = () => {},
  onSnapLeft,
  onSnapRight,
}) => {
  return (
    <div
      className={`soundbeats-shell relative z-10 w-full ${
        isMaximized || isSplit ? 'max-w-none' : 'max-w-[1400px]'
      } h-full max-h-[860px] flex flex-col overflow-hidden bg-slate-950/60`}
    >
      <MacWindowControls
        title="PRECISION SCREENSAVER"
        subtitle="Blurred Device Background · Dual Orbital Dials · Water Ripples · Focus Timer"
        isMaximized={isMaximized}
        onClose={onClose}
        onMinimize={onMinimize}
        onToggleMaximize={onToggleMaximize}
        onSnapLeft={onSnapLeft}
        onSnapRight={onSnapRight}
      />

      <div className="relative flex-1 min-h-0 overflow-hidden">
        <PrecisionScreensaverStage
          wallpaperPreset={wallpaperPreset}
          customWallpaperUrl={customWallpaperUrl}
          customWallpaperType={customWallpaperType}
          brightnessDim={brightnessDim}
          activeTrack={activeTrack}
          isPlaying={isPlaying}
          onTogglePlay={onTogglePlay}
          onPrevTrack={onPrevTrack}
          onNextTrack={onNextTrack}
          mode="app"
          isHomeScreensaver={isHomeScreensaver}
          onToggleHomeScreensaver={onToggleHomeScreensaver}
          onOpenFullscreenScreensaver={onOpenFullscreenScreensaver}
          onShowToast={onShowToast}
        />
      </div>
    </div>
  );
};
