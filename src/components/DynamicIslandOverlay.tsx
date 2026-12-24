import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  Check,
  Clock,
  Headphones,
  Laptop,
  Music2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Smartphone,
  Sparkles,
  Target,
  Watch,
  X,
} from 'lucide-react';
import {
  COMPANION_DEVICES,
  type DynamicIslandConfig,
  type NotchPlace,
  type OsNotificationItem,
} from '../data/osEffects';
import type { Track } from '../data/musicData';
import {
  getTargetProgressPct,
  type IslandChatMessage,
  type IslandHelperPrefs,
  type IslandTargetItem,
} from '../data/islandTargetHelper';
import { IslandTargetHelperPanel } from './IslandTargetHelperPanel';

interface DynamicIslandOverlayProps {
  config: DynamicIslandConfig;
  surface: 'lockscreen' | 'desktop';
  activeTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  volume?: number;
  onChangeVolume?: (v: number) => void;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeek: (sec: number) => void;
  pomoTimeLabel?: string;
  pomoRunning?: boolean;
  onOpenPomodoro?: () => void;
  latestNotif?: OsNotificationItem | null;
  onSwitchToNowBar?: () => void;
  onChangeConfig?: (patch: Partial<DynamicIslandConfig>) => void;
  mergedDevices?: string[];
  onToggleMergeDevice?: (deviceId: string) => void;
  targetHelper?: {
    target: IslandTargetItem;
    onChangeTarget: (next: IslandTargetItem) => void;
    messages: IslandChatMessage[];
    onChangeMessages: (next: IslandChatMessage[]) => void;
    prefs: IslandHelperPrefs;
    onChangePrefs: (next: IslandHelperPrefs) => void;
    activeAppLabel?: string;
    onExpandComfortView?: () => void;
    onSyncStepToPlanner?: (stepTitle: string, durationMin?: number) => void;
    onOpenZenMode?: () => void;
    onShowToast?: (msg: string) => void;
  };
}

const fmtSec = (sec: number): string => {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export const DynamicIslandOverlay: React.FC<DynamicIslandOverlayProps> = ({
  config,
  surface,
  activeTrack,
  isPlaying,
  currentTime,
  volume = 0.72,
  onChangeVolume,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onSeek,
  pomoTimeLabel,
  pomoRunning,
  onOpenPomodoro,
  latestNotif,
  onSwitchToNowBar,
  onChangeConfig,
  mergedDevices = [],
  onToggleMergeDevice,
  targetHelper,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [islandTab, setIslandTab] = useState<'helper' | 'media'>(targetHelper ? 'helper' : 'media');
  const [dragOverMerge, setDragOverMerge] = useState(false);
  const [gestureLabel, setGestureLabel] = useState<string | null>(null);
  const pillSwipeRef = useRef<{ x: number; y: number; active: boolean; consumed: boolean }>({
    x: 0,
    y: 0,
    active: false,
    consumed: false,
  });
  const gestureTimerRef = useRef<number | null>(null);
  const showGestureLabel = (txt: string) => {
    setGestureLabel(txt);
    if (gestureTimerRef.current) window.clearTimeout(gestureTimerRef.current);
    gestureTimerRef.current = window.setTimeout(() => setGestureLabel(null), 1100);
  };
  const [dragPos, setDragPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 0, y: 0 };
    try {
      const raw = window.localStorage.getItem('catalyst_dynamic_island_drag_v1');
      if (!raw) return { x: 0, y: 0 };
      const p = JSON.parse(raw) as { x?: number; y?: number };
      return {
        x: typeof p.x === 'number' ? p.x : 0,
        y: typeof p.y === 'number' ? p.y : 0,
      };
    } catch {
      return { x: 0, y: 0 };
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('catalyst_dynamic_island_drag_v1', JSON.stringify(dragPos));
    } catch {
      // ignore
    }
  }, [dragPos]);

  const dur = Math.max(1, activeTrack?.durationSec || 210);
  const pct = Math.min(100, Math.max(0, (currentTime / dur) * 100));

  const placeMode = config.placeMode || 'top-center';
  const topPosClass =
    surface === 'lockscreen'
      ? 'fixed top-4 left-1/2 -translate-x-1/2 z-[155]'
      : placeMode === 'top-left'
      ? 'fixed top-10 left-24 z-[45]'
      : placeMode === 'top-right'
      ? 'fixed top-10 right-24 z-[45]'
      : placeMode === 'bottom-center'
      ? 'fixed bottom-20 left-1/2 -translate-x-1/2 z-[45]'
      : 'fixed top-10 left-1/2 -translate-x-1/2 z-[45]';

  const durationMs =
    config.animationSpeed === 'snappy'
      ? 0.16
      : config.animationSpeed === 'gentle'
      ? 0.34
      : 0.24;

  const hasMusic = config.showMusic && Boolean(activeTrack);
  const hasTimer = config.showTimer && Boolean(pomoRunning);
  const hasNotif = config.showSystemEvents && Boolean(latestNotif);

  const renderDeviceGlyph = (kind: 'phone' | 'tablet' | 'watch' | 'buds') => {
    if (kind === 'phone') return <Smartphone className="w-3.5 h-3.5" />;
    if (kind === 'tablet') return <Laptop className="w-3.5 h-3.5" />;
    if (kind === 'watch') return <Watch className="w-3.5 h-3.5" />;
    return <Headphones className="w-3.5 h-3.5" />;
  };

  return (
    <motion.div
      data-testid="oneui-dynamic-island"
      drag
      dragMomentum={false}
      dragElastic={0.08}
      animate={{ x: dragPos.x + (config.offsetXPx || 0), y: dragPos.y, scale: config.scalePct / 100 }}
      onDragEnd={(_, info) => {
        const next = {
          x: Math.max(-520, Math.min(520, Math.round(dragPos.x + info.offset.x))),
          y: Math.max(-20, Math.min(560, Math.round(dragPos.y + info.offset.y))),
        };
        setDragPos(next);
      }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('application/x-catalyst-device')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'link';
          setDragOverMerge(true);
        }
      }}
      onDragLeave={() => setDragOverMerge(false)}
      onDrop={(e) => {
        const devId = e.dataTransfer.getData('application/x-catalyst-device');
        setDragOverMerge(false);
        if (!devId) return;
        e.preventDefault();
        if (!mergedDevices.includes(devId)) {
          onToggleMergeDevice?.(devId);
        }
      }}
      onDoubleClick={() => setDragPos({ x: 0, y: 0 })}
      title="Drag to reposition Dynamic Island (double-click to reset)"
      className={`${topPosClass} pointer-events-auto select-none cursor-grab active:cursor-grabbing`}
    >
      <AnimatePresence mode="wait">
        {!expanded ? (
          <motion.button
            key="pill-compact"
            type="button"
            onPointerDown={(e) => {
              pillSwipeRef.current = { x: e.clientX, y: e.clientY, active: true, consumed: false };
            }}
            onPointerMove={(e) => {
              const s = pillSwipeRef.current;
              if (!s.active || s.consumed) return;
              const dx = e.clientX - s.x;
              const dy = e.clientY - s.y;
              if (Math.abs(dx) >= 34 && Math.abs(dx) > Math.abs(dy)) {
                s.consumed = true;
                if (dx < 0) {
                  onNextTrack();
                  showGestureLabel('Next Track');
                } else {
                  onPrevTrack();
                  showGestureLabel('Prev Track');
                }
              } else if (dy >= 26 && Math.abs(dy) > Math.abs(dx)) {
                s.consumed = true;
                setExpanded(true);
              }
            }}
            onPointerUp={() => {
              window.setTimeout(() => {
                pillSwipeRef.current.active = false;
              }, 40);
            }}
            onWheel={(e) => {
              if (!onChangeVolume) return;
              e.preventDefault();
              const next = Math.max(0, Math.min(1, volume + (e.deltaY < 0 ? 0.05 : -0.05)));
              onChangeVolume(next);
              showGestureLabel(`Vol ${Math.round(next * 100)}%`);
            }}
            onClick={() => {
              if (pillSwipeRef.current.consumed) {
                pillSwipeRef.current.consumed = false;
                return;
              }
              setExpanded(true);
            }}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: durationMs }}
            className={`relative flex items-center justify-between gap-2.5 rounded-full bg-slate-950/95 text-white shadow-[0_12px_34px_rgba(0,0,0,0.65)] ${
              config.minimalistMode
                ? 'h-[28px] min-w-[126px] px-3'
                : 'h-[36px] min-w-[168px] max-w-[300px] px-2.5'
            } ${config.pillOutline ? 'border border-white/25' : 'border border-transparent'} ${
              dragOverMerge
                ? 'ring-2 ring-emerald-300'
                : config.ambientGlow
                ? 'ring-2 ring-emerald-400/20'
                : ''
            }`}
          >
            {config.minimalistMode ? (
              <div className="flex items-center justify-center gap-1.5 w-full">
                <span className="text-[11px] font-display font-bold tracking-wide text-white/95 whitespace-nowrap">
                  {gestureLabel || 'Catalyst 28'}
                </span>
                {mergedDevices.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-emerald-400/25 text-[9px] text-emerald-200 font-bold">
                    +{mergedDevices.length}
                  </span>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  {hasMusic && activeTrack ? (
                    <img
                      src={activeTrack.cover}
                      alt={activeTrack.title}
                      className="w-6 h-6 rounded-full object-cover border border-white/25 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : hasTimer ? (
                    <span className="w-6 h-6 rounded-full bg-amber-400/25 text-amber-300 flex items-center justify-center shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-violet-500/30 text-violet-200 flex items-center justify-center shrink-0">
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                  )}

                  <span className="text-[11.5px] font-semibold truncate max-w-[132px]">
                    {gestureLabel
                      ? gestureLabel
                      : dragOverMerge
                      ? 'Drop to Merge'
                      : hasMusic && activeTrack
                      ? activeTrack.title
                      : hasTimer
                      ? `Focus ${pomoTimeLabel}`
                      : latestNotif?.title || 'Catalyst 28'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 pr-0.5">
                  {targetHelper && (
                    <span
                      title={`1st Target: ${targetHelper.target.title}`}
                      className="px-1.5 py-0.5 rounded-full bg-emerald-400/22 text-[9px] font-mono font-bold text-emerald-200 flex items-center gap-0.5"
                    >
                      <Target className="w-2.5 h-2.5" />
                      {getTargetProgressPct(targetHelper.target)}%
                    </span>
                  )}
                  {mergedDevices.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-sky-400/25 text-[9px] font-bold text-sky-100">
                      {mergedDevices.length}D
                    </span>
                  )}
                  {hasTimer && (
                    <span className="text-[10px] font-mono text-amber-300 tabular-nums">
                      {pomoTimeLabel}
                    </span>
                  )}
                  {config.waveformMotion !== 'off' && (
                    <div className="flex items-end gap-[2px] h-3.5">
                      <span
                        className={`w-[2.5px] rounded-full bg-emerald-400 ${
                          isPlaying ? 'h-full eq-bar-1' : 'h-1.5 opacity-60'
                        }`}
                      />
                      <span
                        className={`w-[2.5px] rounded-full bg-sky-400 ${
                          isPlaying ? 'h-full eq-bar-2' : 'h-2.5 opacity-60'
                        }`}
                      />
                      <span
                        className={`w-[2.5px] rounded-full bg-fuchsia-400 ${
                          isPlaying ? 'h-full eq-bar-3' : 'h-1.5 opacity-60'
                        }`}
                      />
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.button>
        ) : (
          <motion.div
            key="pill-expanded"
            initial={{ opacity: 0, y: -6, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.94 }}
            transition={{ duration: durationMs }}
            className={`w-[348px] sm:w-[392px] space-y-2 ${
              config.ambientGlow ? 'drop-shadow-[0_18px_46px_rgba(16,185,129,0.28)]' : ''
            }`}
          >
            {/* Island Tab Switcher when 1st Target Helper is attached */}
            {targetHelper && (
              <div className="flex items-center gap-1 p-1 rounded-full bg-slate-950/90 border border-white/20 backdrop-blur-xl shadow-lg">
                <button
                  type="button"
                  onClick={() => setIslandTab('helper')}
                  className={`flex-1 py-1 px-3 rounded-full text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    islandTab === 'helper'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  <Target className="w-3 h-3" />
                  <span>1st Target AI</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIslandTab('media')}
                  className={`flex-1 py-1 px-3 rounded-full text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    islandTab === 'media'
                      ? 'bg-white/20 text-white'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  <Music2 className="w-3 h-3" />
                  <span>Media &amp; Devices</span>
                </button>
              </div>
            )}

            {/* Embedded My Island 1st Target Helper */}
            {targetHelper && islandTab === 'helper' && (
              <div className="overflow-hidden rounded-[26px] bg-slate-950/92 backdrop-blur-2xl border border-white/20 shadow-2xl">
                <IslandTargetHelperPanel
                  variant="compact"
                  target={targetHelper.target}
                  onChangeTarget={targetHelper.onChangeTarget}
                  messages={targetHelper.messages}
                  onChangeMessages={targetHelper.onChangeMessages}
                  prefs={targetHelper.prefs}
                  onChangePrefs={targetHelper.onChangePrefs}
                  nowPlayingTitle={activeTrack?.title}
                  pomoTimeLabel={pomoTimeLabel}
                  activeAppLabel={targetHelper.activeAppLabel}
                  onExpandComfortView={() => {
                    setExpanded(false);
                    targetHelper.onExpandComfortView?.();
                  }}
                  onClose={() => setExpanded(false)}
                  onSyncStepToPlanner={targetHelper.onSyncStepToPlanner}
                  onOpenZenMode={() => {
                    setExpanded(false);
                    targetHelper.onOpenZenMode?.();
                  }}
                  onShowToast={targetHelper.onShowToast}
                />
              </div>
            )}

            {/* Card 1: Music Card */}
            {(!targetHelper || islandTab === 'media') && hasMusic && activeTrack && (
              <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-slate-900/95 via-fuchsia-950/60 to-slate-950/95 border border-white/20 p-3.5 text-white shadow-2xl">
                {config.showCardHeader && (
                  <div className="flex items-center justify-between text-[10px] text-white/60 mb-2">
                    <span className="flex items-center gap-1 font-semibold uppercase tracking-wider">
                      <Music2 className="w-3 h-3 text-fuchsia-300" />
                      Catalyst 28 · Music
                    </span>
                    <div className="flex items-center gap-1.5">
                      {onSwitchToNowBar && (
                        <button
                          type="button"
                          onClick={onSwitchToNowBar}
                          className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[9.5px] text-white/80"
                        >
                          Use Now Bar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpanded(false)}
                        aria-label="Close Dynamic Island"
                        className="w-5 h-5 rounded-full bg-white/12 hover:bg-white/25 flex items-center justify-center"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <img
                    src={activeTrack.cover}
                    alt={activeTrack.title}
                    className="w-12 h-12 rounded-xl object-cover border border-white/20 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-bold truncate">{activeTrack.title}</div>
                    <div className="text-[11px] text-white/70 truncate">{activeTrack.artist}</div>
                  </div>
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      config.originalIconColors
                        ? 'bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white'
                        : 'bg-white/15 text-white'
                    }`}
                  >
                    <Music2 className="w-4 h-4" />
                  </span>
                </div>

                {/* Scrub bar */}
                <div className="mt-3 space-y-1">
                  <input
                    type="range"
                    min={0}
                    max={dur}
                    value={Math.min(dur, Math.floor(currentTime))}
                    onChange={(e) => onSeek(Number(e.target.value))}
                    aria-label="Dynamic Island music progress"
                    className="w-full h-1 accent-white cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-white/60 tabular-nums">
                    <span>{fmtSec(currentTime)}</span>
                    <span className="h-0.5 flex-1 mx-2 my-auto bg-white/15 rounded-full overflow-hidden">
                      <span
                        className="block h-full bg-white/80 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                    <span>{fmtSec(dur)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-5 mt-2">
                  <button
                    type="button"
                    onClick={onPrevTrack}
                    aria-label="Island Previous"
                    className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
                  >
                    <SkipBack className="w-4 h-4 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={onTogglePlay}
                    aria-label={isPlaying ? 'Island Pause' : 'Island Play'}
                    className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center"
                  >
                    {isPlaying ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onNextTrack}
                    aria-label="Island Next"
                    className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
                  >
                    <SkipForward className="w-4 h-4 fill-current" />
                  </button>
                </div>
              </div>
            )}

            {/* Card 2: Island Controls (Place, Minimalist, Reset Drag & Device Merge) */}
            {(!targetHelper || islandTab === 'media') && (
            <div className="rounded-[24px] bg-slate-950/95 border border-white/20 p-3 text-white shadow-xl space-y-2.5">
              {(hasTimer || hasNotif || !hasMusic) && (
                <div className="flex items-center justify-between gap-2.5 pb-2 border-b border-white/10">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 flex items-center justify-center shrink-0">
                      {hasTimer ? <Clock className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold truncate">
                        {hasTimer
                          ? `Pomodoro Focus · ${pomoTimeLabel}`
                          : latestNotif?.title || 'Catalyst 28 · Dynamic Island'}
                      </div>
                      <div className="text-[10px] text-white/65 truncate">
                        {hasTimer
                          ? 'Live session running'
                          : latestNotif?.body || 'Drag island anywhere or merge devices'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {hasTimer && onOpenPomodoro && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenPomodoro();
                          setExpanded(false);
                        }}
                        className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-[10.5px] font-bold"
                      >
                        Timer
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpanded(false)}
                      aria-label="Collapse Island"
                      className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {onToggleMergeDevice && (
                <div className="grid grid-cols-2 gap-1.5">
                  {COMPANION_DEVICES.map((dev) => {
                    const merged = mergedDevices.includes(dev.id);
                    return (
                      <button
                        key={dev.id}
                        type="button"
                        onClick={() => onToggleMergeDevice(dev.id)}
                        className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl border text-left transition-colors ${
                          merged
                            ? 'bg-emerald-400/20 border-emerald-300/50 text-white'
                            : 'bg-white/6 hover:bg-white/12 border-white/12 text-white/75'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 text-slate-950"
                          style={{ backgroundColor: dev.accent }}
                        >
                          {renderDeviceGlyph(dev.kind)}
                        </span>
                        <span className="text-[10px] font-semibold truncate flex-1">{dev.name}</span>
                        {merged && <Check className="w-3 h-3 text-emerald-300 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between gap-1.5 text-[10px]">
                {onChangeConfig && (
                  <>
                    <button
                      type="button"
                      onClick={() => onChangeConfig({ minimalistMode: !config.minimalistMode })}
                      className={`px-2.5 py-1 rounded-lg font-semibold ${
                        config.minimalistMode
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-white/10 hover:bg-white/20 text-white/85'
                      }`}
                    >
                      Minimalist: {config.minimalistMode ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const places: NotchPlace[] = ['top-center', 'top-left', 'top-right', 'bottom-center'];
                        const next = places[(places.indexOf(placeMode) + 1) % places.length];
                        setDragPos({ x: 0, y: 0 });
                        onChangeConfig({ placeMode: next });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/85 font-semibold"
                    >
                      Place: {placeMode}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setDragPos({ x: 0, y: 0 })}
                  className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

