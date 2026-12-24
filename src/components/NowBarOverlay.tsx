import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronUp,
  ChevronDown,
  Clock,
  Flashlight,
  Mic,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sparkles,
  Sun,
  X,
  Zap,
  CheckCircle2,
  Palette,
} from 'lucide-react';
import {
  NOW_BAR_ANIMATIONS,
  type NowBarAnimationId,
  type NowBarCapsuleId,
  type NowBarConfig,
} from '../data/osEffects';
import type { Track } from '../data/musicData';

interface NowBarOverlayProps {
  config: NowBarConfig;
  surface: 'lockscreen' | 'desktop';
  activeTrack: Track | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  pomoTimeLabel?: string;
  pomoRunning?: boolean;
  onOpenPomodoro?: () => void;
  nextTaskTitle?: string;
  nextTaskTime?: string;
  batteryPct?: number;
  isCharging?: boolean;
  flashlightActive?: boolean;
  onToggleFlashlight?: () => void;
  onOpenAi?: () => void;
  onOpenMusic?: () => void;
  onSwitchToIsland?: () => void;
  onChangeNowBarConfig?: (patch: Partial<NowBarConfig>) => void;
  onCloseNowBar?: () => void;
  dockHidden?: boolean;
}

const GRADIENT_BG: Record<NowBarConfig['gradientPreset'], string> = {
  'teal-pink': 'linear-gradient(120deg, #0d9488 0%, #7c3aed 48%, #ec4899 100%)',
  'amber-gold': 'linear-gradient(120deg, #facc15 0%, #f59e0b 48%, #f97316 100%)',
  'midnight-indigo': 'linear-gradient(120deg, #0f172a 0%, #312e81 55%, #0ea5e9 100%)',
  'emerald-cyan': 'linear-gradient(120deg, #047857 0%, #0d9488 50%, #0284c7 100%)',
};

const NOW_BAR_COLOR_SWATCHES = [
  '#1e293b',
  '#0f766e',
  '#6d28d9',
  '#be185d',
  '#0369a1',
  '#b45309',
  '#047857',
];

const ARTISTIC_FILTER: Record<NowBarConfig['artisticStyle'], string> = {
  original: 'none',
  duotone: 'contrast(1.15) saturate(1.5) hue-rotate(-14deg)',
  noir: 'grayscale(1) contrast(1.25)',
  pixel: 'contrast(1.22) saturate(1.3) blur(0.4px)',
  cinema: 'contrast(1.12) saturate(1.28) brightness(0.92)',
};

export const NowBarOverlay: React.FC<NowBarOverlayProps> = ({
  config,
  surface,
  activeTrack,
  isPlaying,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  pomoTimeLabel,
  pomoRunning,
  onOpenPomodoro,
  nextTaskTitle,
  nextTaskTime,
  batteryPct = 88,
  isCharging = true,
  flashlightActive = false,
  onToggleFlashlight,
  onOpenAi,
  onOpenMusic,
  onSwitchToIsland,
  onChangeNowBarConfig,
  onCloseNowBar,
  dockHidden = false,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [colorPickerCardId, setColorPickerCardId] = useState<NowBarCapsuleId | 'global' | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 0, y: 0 };
    try {
      const saved = window.localStorage.getItem('catalyst_nowbar_drag_v1');
      if (saved) {
        const p = JSON.parse(saved) as { x?: number; y?: number };
        if (typeof p.x === 'number' && typeof p.y === 'number') {
          return { x: p.x, y: p.y };
        }
      }
    } catch {
      // ignore
    }
    return { x: 0, y: 0 };
  });

  const visibleCapsules = useMemo(() => {
    const enabledMap = new Map(config.capsules.map((c) => [c.id, c]));
    const items: Array<{
      id: NowBarCapsuleId;
      title: string;
      subtitle: string;
      accent: string;
      overrideColor: string;
    }> = [];

    const musicMeta = enabledMap.get('music');
    if (musicMeta?.enabled && activeTrack) {
      items.push({
        id: 'music',
        title: activeTrack.title,
        subtitle: activeTrack.artist,
        accent: '#6ee7b7',
        overrideColor: musicMeta.colorOverride,
      });
    }

    const briefMeta = enabledMap.get('now-brief');
    if (briefMeta?.enabled) {
      items.push({
        id: 'now-brief',
        title: 'Now brief',
        subtitle: nextTaskTitle
          ? `Next: ${nextTaskTitle}${nextTaskTime ? ` · ${nextTaskTime}` : ''}`
          : "Today's highlights · Catalyst AI ready",
        accent: '#38bdf8',
        overrideColor: briefMeta.colorOverride,
      });
    }

    const timerMeta = enabledMap.get('clock-timer');
    if (timerMeta?.enabled && (pomoRunning || pomoTimeLabel)) {
      items.push({
        id: 'clock-timer',
        title: pomoRunning ? `Focus Timer · ${pomoTimeLabel || '25:00'}` : 'Clock & Stopwatch',
        subtitle: pomoRunning ? 'Deep study session active' : 'Tap to launch Precision Timer',
        accent: '#fbbf24',
        overrideColor: timerMeta.colorOverride,
      });
    }

    const batMeta = enabledMap.get('battery-charging');
    if (batMeta?.enabled) {
      items.push({
        id: 'battery-charging',
        title: isCharging ? `Super Fast Charging · ${batteryPct}%` : `Battery · ${batteryPct}%`,
        subtitle: isCharging ? 'Adaptive One UI power protection' : 'Estimated 9h 20m remaining',
        accent: '#4ade80',
        overrideColor: batMeta.colorOverride,
      });
    }

    const flashMeta = enabledMap.get('flashlight');
    if (flashMeta?.enabled) {
      items.push({
        id: 'flashlight',
        title: flashlightActive ? 'Flashlight · On' : 'Flashlight · Ready',
        subtitle: flashlightActive ? 'Soft warm screen glow active' : 'Quick One UI toggle',
        accent: '#fde047',
        overrideColor: flashMeta.colorOverride,
      });
    }

    if (items.length === 0) {
      items.push({
        id: 'now-brief',
        title: 'Now brief',
        subtitle: "Today's highlights · Catalyst OS 28",
        accent: '#38bdf8',
        overrideColor: '',
      });
    }
    return items;
  }, [config.capsules, activeTrack, nextTaskTitle, nextTaskTime, pomoRunning, pomoTimeLabel, isCharging, batteryPct, flashlightActive]);

  const currentCapsule = visibleCapsules[activeIdx % visibleCapsules.length] || visibleCapsules[0];

  const isTransparentSurface =
    config.transparentMode !== false &&
    (config.colorMode === 'transparent' || config.transparentMode);

  const resolveBgStyle = (overrideColor?: string): React.CSSProperties => {
    if (overrideColor) {
      return isTransparentSurface
        ? { background: `${overrideColor}3d` }
        : { background: overrideColor };
    }
    if (config.colorMode === 'transparent' || config.transparentMode) {
      const alpha = Math.max(0.02, Math.min(0.45, (config.transparentOpacityPct ?? 12) / 100));
      return {
        background: `linear-gradient(135deg, rgba(255, 255, 255, ${alpha}) 0%, rgba(15, 23, 42, ${
          alpha * 0.85
        }) 100%)`,
      };
    }
    if (config.colorMode === 'solid') {
      return { background: config.solidColor || '#1e293b' };
    }
    if (config.colorMode === 'gradient') {
      return { background: GRADIENT_BG[config.gradientPreset] };
    }
    if (config.colorMode === 'wallpaper') {
      return { background: 'rgba(20, 28, 42, 0.72)' };
    }
    return { background: 'rgba(15, 23, 42, 0.85)' };
  };

  const handleDismissCard = (capsuleId: NowBarCapsuleId) => {
    if (!onChangeNowBarConfig) return;
    onChangeNowBarConfig({
      capsules: config.capsules.map((c) => (c.id === capsuleId ? { ...c, enabled: false } : c)),
    });
  };

  const handleChangeCardColor = (capsuleId: NowBarCapsuleId, hex: string) => {
    if (!onChangeNowBarConfig) return;
    onChangeNowBarConfig({
      capsules: config.capsules.map((c) => (c.id === capsuleId ? { ...c, colorOverride: hex } : c)),
    });
  };

  const handleCycleAnimation = () => {
    if (!onChangeNowBarConfig) return;
    const idx = NOW_BAR_ANIMATIONS.findIndex((a) => a.id === config.animationId);
    const next = NOW_BAR_ANIMATIONS[(idx + 1 + NOW_BAR_ANIMATIONS.length) % NOW_BAR_ANIMATIONS.length];
    onChangeNowBarConfig({ animationId: next.id as NowBarAnimationId });
  };

  const handleCyclePosition = () => {
    if (!onChangeNowBarConfig) return;
    const order: Array<'bottom-left' | 'bottom-center' | 'bottom-right'> = [
      'bottom-left',
      'bottom-center',
      'bottom-right',
    ];
    const cur = config.position || 'bottom-left';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    onChangeNowBarConfig({ position: next });
    setDragPos({ x: 0, y: 0 });
    try {
      window.localStorage.removeItem('catalyst_nowbar_drag_v1');
    } catch {
      // ignore
    }
  };

  // Minimalist automatically whenever Taskbar/Dock is visible on desktop
  const isMinimalistPill = surface === 'desktop' && !dockHidden;
  const animClass = `nowbar-anim-${config.animationId || 'transparent-refraction'}`;
  const currentAnimMeta =
    NOW_BAR_ANIMATIONS.find((a) => a.id === (config.animationId || 'transparent-refraction')) ||
    NOW_BAR_ANIMATIONS[0];

  const desktopPos = config.position || 'bottom-left';
  const bottomClass =
    surface === 'lockscreen'
      ? 'fixed bottom-16 left-1/2 -translate-x-1/2 z-[155] items-center'
      : desktopPos === 'bottom-left'
      ? 'fixed bottom-3 left-3 sm:left-4 z-[35] items-start'
      : desktopPos === 'bottom-right'
      ? 'fixed bottom-3 right-3 sm:right-4 z-[35] items-end'
      : dockHidden
      ? 'fixed bottom-3 left-1/2 -translate-x-1/2 z-[35] items-center'
      : 'fixed bottom-[76px] left-1/2 -translate-x-1/2 z-[35] items-center';

  const dragXMin =
    desktopPos === 'bottom-left' ? -8 : desktopPos === 'bottom-right' ? -900 : -580;
  const dragXMax =
    desktopPos === 'bottom-left' ? 900 : desktopPos === 'bottom-right' ? 8 : 580;

  return (
    <motion.div
      data-testid="oneui-now-bar"
      drag
      dragMomentum={false}
      dragElastic={0.08}
      style={{ x: dragPos.x, y: dragPos.y }}
      onDragEnd={(_, info) => {
        const maxW = typeof window !== 'undefined' ? Math.max(420, window.innerWidth - 280) : 900;
        const maxH = typeof window !== 'undefined' ? Math.max(420, window.innerHeight * 0.82) : 640;
        const next = {
          x: Math.max(Math.min(dragXMin, -8), Math.min(Math.min(dragXMax, maxW), dragPos.x + info.offset.x)),
          y: Math.max(-maxH, Math.min(48, dragPos.y + info.offset.y)),
        };
        setDragPos(next);
        try {
          window.localStorage.setItem('catalyst_nowbar_drag_v1', JSON.stringify(next));
        } catch {
          // ignore
        }
      }}
      onDoubleClick={() => {
        setDragPos({ x: 0, y: 0 });
        try {
          window.localStorage.removeItem('catalyst_nowbar_drag_v1');
        } catch {
          // ignore
        }
      }}
      title="Drag to move Now Bar anywhere (double-click to reset position)"
      className={`${bottomClass} group/nowbar flex flex-col gap-1.5 pointer-events-auto select-none cursor-grab active:cursor-grabbing`}
    >
      <div
        aria-hidden="true"
        className="opacity-0 group-hover/nowbar:opacity-90 transition-opacity px-2 py-0.5 rounded-full bg-slate-950/60 border border-white/15 text-[9px] font-semibold tracking-wider text-white/75 uppercase pointer-events-none"
      >
        Drag to move · Double-click reset
      </div>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            className={`w-[342px] sm:w-[378px] rounded-[26px] backdrop-blur-2xl border p-3 shadow-[0_24px_60px_rgba(0,0,0,0.45)] text-white space-y-2 ${
              isTransparentSurface
                ? 'bg-white/[0.08] border-white/30'
                : 'bg-slate-950/92 border-white/20'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5 px-1 pb-1.5 border-b border-white/10">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300 min-w-0">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Now Cards</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {onChangeNowBarConfig && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeNowBarConfig({
                          transparentMode: !isTransparentSurface,
                          colorMode: !isTransparentSurface ? 'transparent' : 'gradient',
                        })
                      }
                      title="Toggle Now Bar Transparent Mode"
                      className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold whitespace-nowrap transition-colors ${
                        isTransparentSurface
                          ? 'bg-emerald-400/25 border border-emerald-300/50 text-emerald-100'
                          : 'bg-white/10 hover:bg-white/20 text-white/80'
                      }`}
                    >
                      {isTransparentSurface ? 'Clear Glass' : 'Opaque'}
                    </button>
                    {surface === 'desktop' && (
                      <button
                        type="button"
                        onClick={handleCyclePosition}
                        title={`Now Bar corner: ${desktopPos} (click to cycle)`}
                        className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[9.5px] font-bold text-white/85 uppercase"
                      >
                        {desktopPos === 'bottom-left'
                          ? 'BL'
                          : desktopPos === 'bottom-right'
                          ? 'BR'
                          : 'BC'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCycleAnimation}
                      title={`Animation: ${currentAnimMeta.name} — Click to cycle all Now Bar & transparent animations`}
                      className="px-2 py-0.5 rounded-full bg-sky-400/20 hover:bg-sky-400/35 text-[9.5px] font-bold text-sky-100 whitespace-nowrap"
                    >
                      FX: {currentAnimMeta.name.split('.')[0]}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setColorPickerCardId((v) => (v === 'global' ? null : 'global'))
                      }
                      title="Change Now Bar color"
                      className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
                    >
                      <Palette className="w-3 h-3 text-amber-200" />
                    </button>
                  </>
                )}
                {onSwitchToIsland && (
                  <button
                    type="button"
                    onClick={onSwitchToIsland}
                    className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[9.5px] font-semibold text-white/80"
                    title="Switch to Dynamic Island"
                  >
                    Island
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="Collapse Now Bar"
                  className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Global Bar Color Swatches when Palette button toggled */}
            {colorPickerCardId === 'global' && onChangeNowBarConfig && (
              <div className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-xl bg-white/8 border border-white/14">
                <span className="text-[10px] font-semibold text-white/75">Bar Color:</span>
                <div className="flex items-center gap-1.5">
                  {NOW_BAR_COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        onChangeNowBarConfig({ colorMode: 'solid', solidColor: hex })
                      }
                      className="w-4 h-4 rounded-full border border-white/40 hover:scale-110 transition-transform"
                      style={{ backgroundColor: hex }}
                      aria-label={`Set bar color ${hex}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={config.solidColor}
                    onChange={(e) =>
                      onChangeNowBarConfig({ colorMode: 'solid', solidColor: e.target.value })
                    }
                    className="w-5 h-5 bg-transparent border-0 cursor-pointer"
                    aria-label="Custom bar color"
                  />
                  <button
                    type="button"
                    onClick={() => onChangeNowBarConfig({ colorMode: 'gradient' })}
                    className="px-1.5 py-0.5 rounded bg-white/15 text-[9.5px] font-semibold"
                  >
                    Grad
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-1.5 max-h-[240px] overflow-y-auto soundbeats-scroll pr-0.5">
              {visibleCapsules.map((item, idx) => (
                <div
                  key={item.id}
                  className="relative overflow-hidden rounded-2xl border border-white/15 p-2.5 space-y-2"
                  style={resolveBgStyle(item.overrideColor)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1 flex items-center gap-2.5">
                      {item.id === 'music' && activeTrack ? (
                        <img
                          src={activeTrack.cover}
                          alt={activeTrack.title}
                          className="w-9 h-9 rounded-full object-cover border border-white/25 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      ) : item.id === 'now-brief' ? (
                        <span className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-300 to-cyan-400 text-slate-950 flex items-center justify-center shrink-0">
                          <Sun className="w-4 h-4" />
                        </span>
                      ) : item.id === 'clock-timer' ? (
                        <span className="w-9 h-9 rounded-full bg-amber-400/25 border border-amber-300/40 text-amber-200 flex items-center justify-center shrink-0">
                          <Clock className="w-4 h-4" />
                        </span>
                      ) : item.id === 'battery-charging' ? (
                        <span className="w-9 h-9 rounded-full bg-emerald-400/25 border border-emerald-300/40 text-emerald-200 flex items-center justify-center shrink-0">
                          <Zap className="w-4 h-4" />
                        </span>
                      ) : (
                        <span className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                          <Flashlight className="w-4 h-4 text-amber-200" />
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveIdx(idx);
                          if (item.id === 'music') onOpenMusic?.();
                          if (item.id === 'now-brief') onOpenAi?.();
                          if (item.id === 'clock-timer') onOpenPomodoro?.();
                          if (item.id === 'flashlight') onToggleFlashlight?.();
                        }}
                        className="min-w-0 text-left"
                      >
                        <div className="text-[12.5px] font-bold text-white truncate">{item.title}</div>
                        <div className="text-[10.5px] text-white/75 truncate">{item.subtitle}</div>
                      </button>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {item.id === 'music' && (
                        <>
                          <button
                            type="button"
                            onClick={onPrevTrack}
                            aria-label="Previous"
                            className="w-6 h-6 rounded-full hover:bg-white/15 flex items-center justify-center"
                          >
                            <SkipBack className="w-3 h-3 fill-current" />
                          </button>
                          <button
                            type="button"
                            onClick={onTogglePlay}
                            aria-label={isPlaying ? 'Pause' : 'Play'}
                            className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center"
                          >
                            {isPlaying ? (
                              <Pause className="w-3.5 h-3.5 fill-current" />
                            ) : (
                              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={onNextTrack}
                            aria-label="Next"
                            className="w-6 h-6 rounded-full hover:bg-white/15 flex items-center justify-center"
                          >
                            <SkipForward className="w-3 h-3 fill-current" />
                          </button>
                        </>
                      )}

                      {onChangeNowBarConfig && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setColorPickerCardId((cur) => (cur === item.id ? null : item.id))
                            }
                            aria-label={`Change color for ${item.title}`}
                            title="Change Card Color"
                            className="w-6 h-6 rounded-full bg-black/25 hover:bg-black/45 flex items-center justify-center"
                          >
                            <Palette className="w-3 h-3 text-white/85" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDismissCard(item.id)}
                            aria-label={`Close ${item.title} card`}
                            title="Close Card"
                            className="w-6 h-6 rounded-full bg-black/25 hover:bg-rose-500/60 flex items-center justify-center"
                          >
                            <X className="w-3 h-3 text-white/85" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Per-Card Inline Color Swatches */}
                  {colorPickerCardId === item.id && onChangeNowBarConfig && (
                    <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-white/15">
                      <span className="text-[9.5px] font-semibold text-white/80">Card Color:</span>
                      <div className="flex items-center gap-1">
                        {NOW_BAR_COLOR_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => handleChangeCardColor(item.id, hex)}
                            className="w-4 h-4 rounded-full border border-white/50 hover:scale-110 transition-transform"
                            style={{ backgroundColor: hex }}
                            aria-label={`Card color ${hex}`}
                          />
                        ))}
                        <input
                          type="color"
                          value={item.overrideColor || config.solidColor}
                          onChange={(e) => handleChangeCardColor(item.id, e.target.value)}
                          className="w-5 h-5 bg-transparent border-0 cursor-pointer"
                          aria-label="Custom card color"
                        />
                        {item.overrideColor && (
                          <button
                            type="button"
                            onClick={() => handleChangeCardColor(item.id, '')}
                            className="px-1.5 py-0.5 rounded bg-black/30 text-[9px] text-white/85"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Collapsed Floating Samsung Now Bar Capsule (Bottom-Left Default + Transparent Crystal Glass) */}
      <div
        className={`relative overflow-hidden rounded-full border backdrop-blur-2xl flex items-center justify-between transition-all ${animClass} ${
          isTransparentSurface
            ? 'border-white/32 shadow-[0_8px_28px_rgba(0,0,0,0.24)]'
            : 'border-white/25 shadow-[0_14px_38px_rgba(0,0,0,0.48)]'
        } ${
          isMinimalistPill
            ? 'h-[38px] min-w-[218px] max-w-[300px] px-2.5 gap-1.5'
            : 'h-[54px] min-w-[308px] max-w-[380px] px-3 gap-2.5'
        }`}
        style={resolveBgStyle(currentCapsule.overrideColor)}
      >
        {config.colorMode === 'image' && config.imagePresetUrl && !currentCapsule.overrideColor && !isTransparentSurface && (
          <img
            src={config.imagePresetUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
            style={{ filter: ARTISTIC_FILTER[config.artisticStyle] }}
          />
        )}

        {/* Legibility Scrim */}
        {!isTransparentSurface && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                config.scrimStyle === 'reading'
                  ? `linear-gradient(90deg, rgba(2,6,23,${config.scrimPct / 100}) 0%, rgba(2,6,23,${Math.min(0.85, config.scrimPct / 100 + 0.15)}) 60%, rgba(2,6,23,${config.scrimPct / 100}) 100%)`
                  : `rgba(2, 6, 23, ${config.scrimPct / 100})`,
            }}
          />
        )}
        {isTransparentSurface && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(120deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.02) 48%, rgba(16,185,129,0.08) 100%)`,
            }}
          />
        )}

        {/* Glowing animated Now Bar bottom wave */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 inset-x-4 h-[2px] rounded-full bg-gradient-to-r from-emerald-300 via-sky-300 to-fuchsia-300 ${
            isPlaying ? 'opacity-95 animate-pulse' : isTransparentSurface ? 'opacity-65' : 'opacity-45'
          }`}
        />

        {/* Left Emblem / Album Art */}
        <button
          type="button"
          onClick={() => setActiveIdx((i) => (i + 1) % visibleCapsules.length)}
          title={isMinimalistPill ? 'Minimalist Now Bar (Taskbar active) — click to cycle' : 'Cycle Now Bar live capsules'}
          className="relative z-10 flex items-center gap-2 min-w-0 flex-1 text-left"
        >
          {currentCapsule.id === 'music' && activeTrack ? (
            <img
              src={activeTrack.cover}
              alt={activeTrack.title}
              className={`${isMinimalistPill ? 'w-6 h-6' : 'w-9 h-9'} rounded-full object-cover border border-white/30 shrink-0 shadow`}
              referrerPolicy="no-referrer"
            />
          ) : currentCapsule.id === 'now-brief' ? (
            <span className={`${isMinimalistPill ? 'w-6 h-6' : 'w-9 h-9'} rounded-full bg-gradient-to-br from-emerald-300 to-cyan-400 text-slate-950 flex items-center justify-center shrink-0 shadow`}>
              <Sun className={isMinimalistPill ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            </span>
          ) : currentCapsule.id === 'clock-timer' ? (
            <span className={`${isMinimalistPill ? 'w-6 h-6' : 'w-9 h-9'} rounded-full bg-amber-400/25 border border-amber-300/50 text-amber-200 flex items-center justify-center shrink-0`}>
              <Clock className={isMinimalistPill ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            </span>
          ) : currentCapsule.id === 'battery-charging' ? (
            <span className={`${isMinimalistPill ? 'w-6 h-6' : 'w-9 h-9'} rounded-full bg-emerald-400/25 border border-emerald-300/50 text-emerald-200 flex items-center justify-center shrink-0`}>
              <Zap className={isMinimalistPill ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            </span>
          ) : (
            <span className={`${isMinimalistPill ? 'w-6 h-6' : 'w-9 h-9'} rounded-full bg-white/15 border border-white/25 text-white flex items-center justify-center shrink-0`}>
              <CheckCircle2 className={isMinimalistPill ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            </span>
          )}

          <div className="min-w-0">
            <div className={`${isMinimalistPill ? 'text-[11px]' : 'text-[12.5px]'} font-bold text-white leading-tight truncate drop-shadow`}>
              {currentCapsule.title}
            </div>
            {!isMinimalistPill && (
              <div className="text-[10.5px] text-white/80 leading-tight truncate drop-shadow">
                {currentCapsule.subtitle}
              </div>
            )}
          </div>
        </button>

        {/* Inline Transport, Color, Expand & Close Controls */}
        <div className="relative z-10 flex items-center gap-0.5 shrink-0 text-white">
          {currentCapsule.id === 'music' ? (
            <>
              {!isMinimalistPill && (
                <button
                  type="button"
                  onClick={onPrevTrack}
                  aria-label="Now Bar Previous"
                  className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors"
                >
                  <SkipBack className="w-3.5 h-3.5 fill-current" />
                </button>
              )}
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Now Bar Pause' : 'Now Bar Play'}
                className={`${isMinimalistPill ? 'w-6 h-6' : 'w-8 h-8'} rounded-full bg-white/18 hover:bg-white/28 flex items-center justify-center transition-colors`}
              >
                {isPlaying ? (
                  <Pause className={isMinimalistPill ? 'w-3 h-3 fill-current' : 'w-4 h-4 fill-current'} />
                ) : (
                  <Play className={isMinimalistPill ? 'w-3 h-3 fill-current ml-0.5' : 'w-4 h-4 fill-current ml-0.5'} />
                )}
              </button>
              {!isMinimalistPill && (
                <button
                  type="button"
                  onClick={onNextTrack}
                  aria-label="Now Bar Next"
                  className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors"
                >
                  <SkipForward className="w-3.5 h-3.5 fill-current" />
                </button>
              )}
            </>
          ) : (
            !isMinimalistPill && (
              <button
                type="button"
                onClick={() => {
                  if (currentCapsule.id === 'now-brief') onOpenAi?.();
                  else if (currentCapsule.id === 'clock-timer') onOpenPomodoro?.();
                  else if (currentCapsule.id === 'flashlight') onToggleFlashlight?.();
                }}
                className="px-2.5 py-1 rounded-full bg-white/18 hover:bg-white/28 text-[10.5px] font-bold"
              >
                Open
              </button>
            )
          )}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? 'Collapse Now Bar Stack' : 'Expand Now Bar Stack & Colors'}
            className={`${isMinimalistPill ? 'w-6 h-6' : 'w-7 h-7'} rounded-full hover:bg-white/15 flex items-center justify-center transition-colors`}
          >
            {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
          {onCloseNowBar && (
            <button
              type="button"
              onClick={onCloseNowBar}
              aria-label="Close Now Bar"
              title="Close Now Bar"
              className={`${isMinimalistPill ? 'w-6 h-6' : 'w-7 h-7'} rounded-full hover:bg-rose-500/60 flex items-center justify-center transition-colors`}
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export const NowBarMiniIcon: React.FC<{ icon: 'mic' | 'clock' | 'flash' }> = ({ icon }) => {
  if (icon === 'mic') return <Mic className="w-3.5 h-3.5" />;
  if (icon === 'flash') return <Flashlight className="w-3.5 h-3.5" />;
  return <Clock className="w-3.5 h-3.5" />;
};

