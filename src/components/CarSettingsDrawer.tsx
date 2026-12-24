import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  ImagePlus,
  Keyboard,
  Monitor,
  RotateCcw,
  Sliders,
  Sparkles,
  Timer,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  WALLPAPER_OPTIONS,
  type EqPreset,
  type WallpaperPreset,
} from '../data/musicData';
import { EqualizerPanel } from './EqualizerPanel';

interface CarSettingsDrawerProps {
  wallpaperPreset: WallpaperPreset;
  onSelectWallpaper: (preset: WallpaperPreset) => void;
  hasCustomWallpaper: boolean;
  onUploadWallpaper: (file: File) => void;
  onClearCustomWallpaper: () => void;
  compactMode: boolean;
  onToggleCompactMode: () => void;
  showYtVideoPreview: boolean;
  onToggleYtVideoPreview: () => void;
  eqPreset: EqPreset;
  eqBands: number[];
  eqPreampDb: number;
  onSelectEq: (preset: EqPreset) => void;
  onChangeEqBand: (index: number, db: number) => void;
  onChangeEqPreamp: (db: number) => void;
  onResetEqFlat: () => void;
  bassBoost: boolean;
  onToggleBassBoost: () => void;
  offlineOnly: boolean;
  onToggleOfflineOnly: () => void;
  mediaKeysEnabled: boolean;
  onToggleMediaKeys: () => void;
  brightnessDim: number;
  onChangeBrightnessDim: (val: number) => void;
  sleepTimerMin: 0 | 30 | 60;
  onChangeSleepTimer: (min: 0 | 30 | 60) => void;
  onToggleFullscreen: () => void;
  onClose: () => void;
}

export const CarSettingsDrawer: React.FC<CarSettingsDrawerProps> = ({
  wallpaperPreset,
  onSelectWallpaper,
  hasCustomWallpaper,
  onUploadWallpaper,
  onClearCustomWallpaper,
  compactMode,
  onToggleCompactMode,
  showYtVideoPreview,
  onToggleYtVideoPreview,
  eqPreset,
  eqBands,
  eqPreampDb,
  onSelectEq,
  onChangeEqBand,
  onChangeEqPreamp,
  onResetEqFlat,
  bassBoost,
  onToggleBassBoost,
  offlineOnly,
  onToggleOfflineOnly,
  mediaKeysEnabled,
  onToggleMediaKeys,
  brightnessDim,
  onChangeBrightnessDim,
  sleepTimerMin,
  onChangeSleepTimer,
  onToggleFullscreen,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onUploadWallpaper(files[0]);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-transparent">
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        className="w-full max-w-[440px] h-full bg-white/[0.04] backdrop-blur-2xl border-l border-white/22 p-6 text-white flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/12 shrink-0">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-emerald-300" />
            <h2 className="font-display text-lg font-bold">Desktop & YouTube Music Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto soundbeats-scroll py-4 space-y-6 pr-1">
          {/* Live Wallpaper Engine + Custom Upload */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[13px] font-semibold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-300" />
                <span>Live Wallpaper Studio</span>
              </h3>
              {hasCustomWallpaper && (
                <button
                  type="button"
                  onClick={onClearCustomWallpaper}
                  className="text-[11px] text-white/65 hover:text-white flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Default</span>
                </button>
              )}
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingFile(true);
              }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingFile(false);
                handleFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-2xl border-2 border-dashed p-4 text-center cursor-pointer transition-colors ${
                isDraggingFile
                  ? 'border-emerald-300 bg-emerald-400/15'
                  : 'border-white/25 bg-white/6 hover:bg-white/12'
              }`}
            >
              <Upload className="w-5 h-5 text-emerald-300 mx-auto mb-1.5" />
              <div className="text-[13px] font-semibold text-white">
                Upload Live Wallpaper
              </div>
              <div className="text-[11px] text-white/65 mt-0.5">
                Supports looping MP4 / WebM video, animated GIF, or JPG / PNG
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime"
                className="hidden"
                onChange={(e) => {
                  handleFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>

            {hasCustomWallpaper && (
              <button
                type="button"
                onClick={() => onSelectWallpaper('custom-upload')}
                className={`w-full rounded-xl p-3 border text-left flex items-center justify-between transition-colors ${
                  wallpaperPreset === 'custom-upload'
                    ? 'bg-emerald-400/20 border-emerald-300/60'
                    : 'bg-white/8 border-white/12 hover:bg-white/14'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <ImagePlus className="w-4 h-4 text-emerald-300" />
                  <div>
                    <div className="text-[13px] font-semibold">Custom Uploaded Wallpaper</div>
                    <div className="text-[11px] text-white/65">Active from your PC</div>
                  </div>
                </div>
                {wallpaperPreset === 'custom-upload' && (
                  <Check className="w-4 h-4 text-emerald-300" />
                )}
              </button>
            )}

            <div className="grid grid-cols-1 gap-2">
              {WALLPAPER_OPTIONS.map((opt) => {
                const active = wallpaperPreset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectWallpaper(opt.id)}
                    className={`w-full rounded-xl p-3 border text-left flex items-center justify-between transition-colors ${
                      active
                        ? 'bg-white/18 border-white/45'
                        : 'bg-white/6 border-white/10 hover:bg-white/12'
                    }`}
                  >
                    <div>
                      <div className="text-[13px] font-semibold text-white">{opt.label}</div>
                      <div className="text-[11px] text-white/65">{opt.desc}</div>
                    </div>
                    {active && <Check className="w-4 h-4 text-emerald-300 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Desktop Audio Equalizer */}
          <section className="space-y-2.5 pt-2 border-t border-white/10">
            <EqualizerPanel
              embedded
              eqPreset={eqPreset}
              eqBands={eqBands}
              eqPreampDb={eqPreampDb}
              bassBoost={bassBoost}
              onSelectPreset={onSelectEq}
              onChangeBand={onChangeEqBand}
              onChangePreamp={onChangeEqPreamp}
              onToggleBassBoost={onToggleBassBoost}
              onResetFlat={onResetEqFlat}
            />
          </section>

          {/* PC Desktop & YouTube Music Options */}
          <section className="space-y-2.5 pt-2 border-t border-white/10">
            <h3 className="text-[13px] font-semibold text-white flex items-center gap-2">
              <Monitor className="w-4 h-4 text-emerald-300" />
              <span>Desktop & YouTube Music</span>
            </h3>

            <label className="flex items-center justify-between p-3 rounded-xl bg-white/6 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Video className="w-4 h-4 text-emerald-300 shrink-0" />
                <div>
                  <div className="text-[13px] font-medium">YouTube Music Video Card</div>
                  <div className="text-[11px] text-white/60">Show floating mini YouTube video frame</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={showYtVideoPreview}
                onChange={onToggleYtVideoPreview}
                className="w-4 h-4 accent-emerald-400"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-white/6 cursor-pointer">
              <div>
                <div className="text-[13px] font-medium">Compact Desktop Density</div>
                <div className="text-[11px] text-white/60">Tighter row spacing for large libraries</div>
              </div>
              <input
                type="checkbox"
                checked={compactMode}
                onChange={onToggleCompactMode}
                className="w-4 h-4 accent-emerald-400"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-white/6 cursor-pointer">
              <div>
                <div className="text-[13px] font-medium">Offline Only Filter</div>
                <div className="text-[11px] text-white/60">Show only locally cached tracks</div>
              </div>
              <input
                type="checkbox"
                checked={offlineOnly}
                onChange={onToggleOfflineOnly}
                className="w-4 h-4 accent-emerald-400"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-white/6 cursor-pointer">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-sky-300" />
                <div>
                  <div className="text-[13px] font-medium">PC Media Keys & Shortcuts</div>
                  <div className="text-[11px] text-white/60">
                    Space, Arrows, Media keys & Ctrl+K search
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={mediaKeysEnabled}
                onChange={onToggleMediaKeys}
                className="w-4 h-4 accent-emerald-400"
              />
            </label>
          </section>

          {/* Brightness Dimmer & Sleep Timer */}
          <section className="space-y-3 pt-2 border-t border-white/10">
            <div>
              <div className="flex justify-between text-[12px] mb-1.5">
                <span className="font-medium text-white">Backdrop Dimmer</span>
                <span className="text-white/70 tabular-nums">{brightnessDim}% dim</span>
              </div>
              <input
                type="range"
                min={0}
                max={65}
                value={brightnessDim}
                onChange={(e) => onChangeBrightnessDim(Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-[12px] font-medium mb-2">
                <Timer className="w-3.5 h-3.5 text-emerald-300" />
                <span>Sleep Timer</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([0, 30, 60] as const).map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => onChangeSleepTimer(min)}
                    className={`py-1.5 rounded-xl text-[12px] font-medium border transition-colors ${
                      sleepTimerMin === min
                        ? 'bg-emerald-400/20 border-emerald-300/60 text-emerald-200'
                        : 'bg-white/8 border-white/10 text-white/75'
                    }`}
                  >
                    {min === 0 ? 'Off' : `${min} min`}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleFullscreen}
              className="w-full py-2.5 rounded-xl bg-white/12 hover:bg-white/20 text-[12.5px] font-medium transition-colors"
            >
              Toggle PC Fullscreen Mode
            </button>
          </section>
        </div>
      </motion.div>
    </div>
  );
};
