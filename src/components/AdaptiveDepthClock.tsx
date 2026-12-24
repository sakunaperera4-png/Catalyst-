import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  CloudMoon,
  Clock,
  Layers,
  Move,
  Pencil,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_ADAPTIVE_CLOCK,
  UPLOADED_CLOCK_PRESETS,
  type AdaptiveClockConfig,
  type SavedClockLook,
} from '../data/osEffects';
import type { WallpaperClockAnalysis } from '../utils/wallpaperClockAnalyzer';

interface AdaptiveDepthClockProps {
  now: Date;
  config: AdaptiveClockConfig;
  analysis: WallpaperClockAnalysis;
  compact?: boolean;
  wallpaperPreviewUrl?: string | null;
  customBackgroundNode?: React.ReactNode;
  /**
   * When false, the parent viewport renders the full-screen foreground cutout
   * layer so object-cover coordinates align 1:1 with LiveWallpaper.
   */
  renderCutoutLayer?: boolean;
  interactive?: boolean;
  batteryPct?: number;
  studyTimeLabel?: string;
  savedLooks?: SavedClockLook[];
  onSaveLook?: (name?: string) => void;
  onApplyLook?: (look: SavedClockLook) => void;
  onDeleteLook?: (id: string) => void;
  onOpenPrecisionClock?: () => void;
  onChangeConfig?: (patch: Partial<AdaptiveClockConfig>) => void;
}

type DragHandleMode =
  | 'move'
  | 'area-nw'
  | 'area-ne'
  | 'area-sw'
  | 'area-se'
  | 'area-n'
  | 'area-s'
  | 'area-w'
  | 'area-e'
  | 'pad-x-l'
  | 'pad-x-r'
  | 'pad-y-t'
  | 'pad-y-b'
  | 'num-size'
  | 'digit-gap'
  | 'date-gap';

const QUICK_COLOR_SWATCHES = [
  '#f8fafc',
  '#38bdf8',
  '#f472b6',
  '#fde68a',
  '#6ee7b7',
  '#0f172a',
];

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function finiteNum(v: unknown, fallback: number, min: number, max: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? clamp(n, min, max) : fallback;
}

export const AdaptiveDepthClock: React.FC<AdaptiveDepthClockProps> = ({
  now,
  config: rawConfig,
  analysis,
  compact = false,
  wallpaperPreviewUrl,
  customBackgroundNode,
  renderCutoutLayer = true,
  interactive = true,
  batteryPct = 88,
  studyTimeLabel = '4 h 49 min',
  savedLooks = [],
  onSaveLook,
  onApplyLook,
  onDeleteLook,
  onOpenPrecisionClock,
  onChangeConfig,
}) => {
  const [ledSubMode, setLedSubMode] = useState<'clock' | 'alarm' | 'timer' | 'stopwatch'>('clock');
  const [swSeconds, setSwSeconds] = useState(0);
  const [swRunning, setSwRunning] = useState(false);

  useEffect(() => {
    if (!swRunning) return;
    const id = window.setInterval(() => setSwSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [swRunning]);

  // Always merge & sanitize defaults so legacy/corrupt saved configs never produce NaN CSS values
  const merged = { ...DEFAULT_ADAPTIVE_CLOCK, ...(rawConfig || {}) };
  const config: AdaptiveClockConfig = {
    ...merged,
    weight: finiteNum(merged.weight, DEFAULT_ADAPTIVE_CLOCK.weight, 100, 800),
    scalePct: finiteNum(merged.scalePct, DEFAULT_ADAPTIVE_CLOCK.scalePct, 50, 200),
    verticalStretchPct: finiteNum(
      merged.verticalStretchPct,
      DEFAULT_ADAPTIVE_CLOCK.verticalStretchPct,
      95,
      165
    ),
    verticalOffsetPx: finiteNum(
      merged.verticalOffsetPx,
      DEFAULT_ADAPTIVE_CLOCK.verticalOffsetPx,
      -160,
      260
    ),
    offsetXPx: finiteNum(merged.offsetXPx, DEFAULT_ADAPTIVE_CLOCK.offsetXPx, -340, 340),
    areaWidthPct: finiteNum(merged.areaWidthPct, DEFAULT_ADAPTIVE_CLOCK.areaWidthPct, 32, 100),
    areaHeightPx: finiteNum(merged.areaHeightPx, DEFAULT_ADAPTIVE_CLOCK.areaHeightPx, 120, 380),
    numberPaddingX: finiteNum(
      merged.numberPaddingX,
      DEFAULT_ADAPTIVE_CLOCK.numberPaddingX,
      0,
      80
    ),
    numberPaddingY: finiteNum(
      merged.numberPaddingY,
      DEFAULT_ADAPTIVE_CLOCK.numberPaddingY,
      0,
      60
    ),
    digitGapPx: finiteNum(merged.digitGapPx, DEFAULT_ADAPTIVE_CLOCK.digitGapPx, -10, 36),
    dateGapPx: finiteNum(merged.dateGapPx, DEFAULT_ADAPTIVE_CLOCK.dateGapPx, -6, 48),
    marginTopPx: finiteNum(merged.marginTopPx, DEFAULT_ADAPTIVE_CLOCK.marginTopPx, -40, 160),
    horizonCutoffPct: finiteNum(
      merged.horizonCutoffPct,
      DEFAULT_ADAPTIVE_CLOCK.horizonCutoffPct,
      25,
      82
    ),
    edgeSensitivityPct: finiteNum(
      merged.edgeSensitivityPct,
      DEFAULT_ADAPTIVE_CLOCK.edgeSensitivityPct,
      15,
      90
    ),
  };

  const [isEditing, setIsEditing] = useState(false);
  const [holdProgress, setHoldProgress] = useState(false);
  const [editorTab, setEditorTab] = useState<'font' | 'style'>('font');
  const [styleDropdownOpen, setStyleDropdownOpen] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [activeHint, setActiveHint] = useState<string | null>(null);
  const styleSignature = `${config.stylePreset}:${config.fontStyle}:${config.outlineStyle}:${config.colorMode === 'auto' ? 'auto' : 'custom'}`;
  const prevStyleSignatureRef = useRef(styleSignature);
  const [stylePulseSeq, setStylePulseSeq] = useState(0);

  useEffect(() => {
    if (prevStyleSignatureRef.current !== styleSignature) {
      prevStyleSignatureRef.current = styleSignature;
      setStylePulseSeq((n) => n + 1);
    }
  }, [styleSignature]);

  const rootRef = useRef<HTMLDivElement>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const dragSessionRef = useRef<{
    mode: DragHandleMode;
    startX: number;
    startY: number;
    initConfig: AdaptiveClockConfig;
  } | null>(null);

  const canEdit = interactive && Boolean(onChangeConfig);

  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const secondsStr = String(now.getSeconds()).padStart(2, '0');
  const hour12Num = now.getHours() % 12 || 12;
  const hour12Str = String(hour12Num).padStart(2, '0');
  const isPm = now.getHours() >= 12;
  const dateLabel = now.toLocaleDateString([], {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });

  const fontClass =
    config.fontStyle === 'tall'
      ? 'font-clock-tall'
      : config.fontStyle === 'condensed'
      ? 'font-clock-condensed'
      : config.fontStyle === 'editorial'
      ? 'font-clock-editorial'
      : config.fontStyle === 'mono'
      ? 'font-mono'
      : 'font-display';

  const resolvedColor =
    config.colorMode === 'custom'
      ? config.customColor || '#f8fafc'
      : analysis?.suggestedColor || '#f8fafc';

  const posRatio = compact ? 0.45 : 1;
  const scaleX = (compact ? 0.64 : 1) * (config.scalePct / 100);
  const scaleY = scaleX * (config.verticalStretchPct / 100);
  const areaHeightScaled = Math.round(config.areaHeightPx * (compact ? 0.65 : 1));
  const padXScaled = Math.round(config.numberPaddingX * posRatio);
  const padYScaled = Math.round(config.numberPaddingY * posRatio);
  const digitGapScaled = Math.round(config.digitGapPx * (compact ? 0.65 : 1));
  const dateGapScaled = Math.round(config.dateGapPx * (compact ? 0.65 : 1));
  const isOutline = config.outlineStyle === 'glass-outline';

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(false);
  }, []);

  // Close skeleton editor on Escape or outside click
  useEffect(() => {
    if (!isEditing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsEditing(false);
    };
    const onOutsidePointerDown = (e: PointerEvent) => {
      if (dragSessionRef.current) return;
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setIsEditing(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onOutsidePointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onOutsidePointerDown);
    };
  }, [isEditing]);

  // Pointer drag handler for Clock Area, Numbers Margins, Digit Gap, Date Gap & Clock Size
  useEffect(() => {
    if (!canEdit || !onChangeConfig) return;

    const onPointerMove = (e: PointerEvent) => {
      if (holdTimerRef.current && holdStartPosRef.current) {
        const moved = Math.hypot(
          e.clientX - holdStartPosRef.current.x,
          e.clientY - holdStartPosRef.current.y
        );
        if (moved > 8) {
          clearHoldTimer();
        }
      }

      const sess = dragSessionRef.current;
      if (!sess) return;
      e.preventDefault();

      const dx = (e.clientX - sess.startX) / posRatio;
      const dy = (e.clientY - sess.startY) / posRatio;
      const base = sess.initConfig;

      switch (sess.mode) {
        case 'move': {
          setActiveHint(`Position ${Math.round(base.offsetXPx + dx)}px, ${Math.round(base.verticalOffsetPx + dy)}px`);
          onChangeConfig({
            mode: 'manual',
            offsetXPx: Math.round(clamp(base.offsetXPx + dx, -340, 340)),
            verticalOffsetPx: Math.round(clamp(base.verticalOffsetPx + dy, -160, 260)),
          });
          return;
        }
        case 'area-w':
        case 'area-e': {
          const sign = sess.mode === 'area-e' ? 1 : -1;
          const nextW = Math.round(clamp(base.areaWidthPct + (dx * sign) / 2.6, 32, 100));
          setActiveHint(`Clock Area Width ${nextW}%`);
          onChangeConfig({ mode: 'manual', areaWidthPct: nextW });
          return;
        }
        case 'area-n': {
          const nextMarginTop = Math.round(clamp(base.marginTopPx + dy, -40, 160));
          setActiveHint(`Area Top Margin ${nextMarginTop}px`);
          onChangeConfig({ mode: 'manual', marginTopPx: nextMarginTop });
          return;
        }
        case 'area-s': {
          const nextH = Math.round(clamp(base.areaHeightPx + dy, 120, 380));
          setActiveHint(`Clock Area Height ${nextH}px`);
          onChangeConfig({ mode: 'manual', areaHeightPx: nextH });
          return;
        }
        case 'area-nw':
        case 'area-ne':
        case 'area-sw':
        case 'area-se': {
          const xSign = sess.mode.includes('e') ? 1 : -1;
          const ySign = sess.mode.includes('s') ? 1 : -1;
          const nextW = Math.round(clamp(base.areaWidthPct + (dx * xSign) / 2.8, 32, 100));
          const nextH = Math.round(clamp(base.areaHeightPx + dy * ySign, 120, 380));
          setActiveHint(`Clock Area ${nextW}% × ${nextH}px`);
          onChangeConfig({ mode: 'manual', areaWidthPct: nextW, areaHeightPx: nextH });
          return;
        }
        case 'pad-x-l':
        case 'pad-x-r': {
          const inwardSign = sess.mode === 'pad-x-l' ? 1 : -1;
          const nextPadX = Math.round(clamp(base.numberPaddingX + dx * inwardSign, 0, 80));
          setActiveHint(`Number Side Margin ${nextPadX}px`);
          onChangeConfig({ mode: 'manual', numberPaddingX: nextPadX });
          return;
        }
        case 'pad-y-t':
        case 'pad-y-b': {
          const inwardSign = sess.mode === 'pad-y-t' ? 1 : -1;
          const nextPadY = Math.round(clamp(base.numberPaddingY + dy * inwardSign, 0, 60));
          setActiveHint(`Number Vertical Margin ${nextPadY}px`);
          onChangeConfig({ mode: 'manual', numberPaddingY: nextPadY });
          return;
        }
        case 'num-size': {
          const nextScale = Math.round(clamp(base.scalePct + (dx + dy * 0.65) * 0.35, 50, 200));
          const nextStretch = Math.round(
            clamp(base.verticalStretchPct + (dy - dx * 0.25) * 0.25, 95, 165)
          );
          setActiveHint(`Clock Size ${nextScale}% · Tall ${nextStretch}%`);
          onChangeConfig({
            mode: 'manual',
            scalePct: nextScale,
            verticalStretchPct: nextStretch,
          });
          return;
        }
        case 'digit-gap': {
          const nextGap = Math.round(clamp(base.digitGapPx + dx * 0.25, -10, 36));
          setActiveHint(`Number Spacing ${nextGap}px`);
          onChangeConfig({ mode: 'manual', digitGapPx: nextGap });
          return;
        }
        case 'date-gap': {
          const nextDateGap = Math.round(clamp(base.dateGapPx + dy * 0.45, -6, 48));
          setActiveHint(`Date-to-Clock Margin ${nextDateGap}px`);
          onChangeConfig({ mode: 'manual', dateGapPx: nextDateGap });
          return;
        }
      }
    };

    const onPointerUp = () => {
      clearHoldTimer();
      dragSessionRef.current = null;
      setActiveHint(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [canEdit, onChangeConfig, posRatio, clearHoldTimer]);

  const startHoldToEdit = (e: React.PointerEvent) => {
    if (!canEdit || isEditing) return;
    if ((e.target as HTMLElement).closest('button')) return;
    holdStartPosRef.current = { x: e.clientX, y: e.clientY };
    setHoldProgress(true);
    holdTimerRef.current = window.setTimeout(() => {
      setHoldProgress(false);
      setIsEditing(true);
    }, 320);
  };

  const beginDrag = (mode: DragHandleMode) => (e: React.PointerEvent) => {
    if (!canEdit || !isEditing) return;
    e.stopPropagation();
    e.preventDefault();
    dragSessionRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      initConfig: { ...config },
    };
  };

  const translatedX = Math.round(config.offsetXPx * posRatio);
  const translatedY = Math.round(config.verticalOffsetPx * posRatio);
  const marginTopScaled = Math.round(config.marginTopPx * posRatio);

  // Outer Clock Area dots (crisp white dots with cyan halo)
  const areaDotClass =
    'absolute w-3.5 h-3.5 rounded-full bg-white border-2 border-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.95)] hover:scale-125 transition-transform touch-none';
  // Inner Numbers Margin / Size dots (emerald dots)
  const marginDotClass =
    'absolute w-3 h-3 rounded-full bg-emerald-300 border-2 border-slate-950 shadow-[0_0_10px_rgba(110,231,183,0.95)] hover:scale-125 transition-transform touch-none';

  return (
    <div
      ref={rootRef}
      className={`group/clock relative select-none flex flex-col items-center justify-center text-center overflow-visible ${
        compact ? 'w-full h-full' : 'w-full'
      }`}
    >
      {/* Optional Mini Wallpaper Backing inside Settings Preview */}
      {customBackgroundNode ? (
        customBackgroundNode
      ) : (
        wallpaperPreviewUrl && (
          <img
            src={wallpaperPreviewUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover rounded-[inherit]"
          />
        )
      )}

      {/* Positioned Area Container: uses left/top instead of transform so NO stacking context traps z-[26] behind z-[15] cutout */}
      <div
        className="relative flex flex-col items-center justify-center overflow-visible"
        style={{
          width: `${config.areaWidthPct}%`,
          minHeight: `${areaHeightScaled}px`,
          marginTop: `${marginTopScaled}px`,
          left: `${translatedX}px`,
          top: `${translatedY}px`,
        }}
      >
        {/* Dedicated Clock + Skeleton Box (isolated from floating Editor Sheet so opening Editor never stretches skeleton dots/lines) */}
        <div
          className="relative w-full flex flex-col items-center justify-center overflow-visible"
          style={{ minHeight: `${areaHeightScaled}px` }}
        >
        {/* 1. Uploaded Adaptive Clock Numbers Layer (z-10: BELOW foreground subject cutout z-[15]) */}
        <motion.div
          initial={compact ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          onPointerDown={startHoldToEdit}
          onDoubleClick={() => {
            if (canEdit) setIsEditing((v) => !v);
          }}
          style={{
            paddingLeft: `${padXScaled}px`,
            paddingRight: `${padXScaled}px`,
            paddingTop: `${padYScaled}px`,
            paddingBottom: `${padYScaled}px`,
          }}
          className={`relative z-10 w-full flex flex-col items-center justify-center ${
            canEdit && !isEditing ? 'cursor-pointer' : ''
          }`}
          title={canEdit && !isEditing ? 'Hold clock or double-click to edit skeleton & style' : undefined}
        >
          {stylePulseSeq > 0 && (
            <span
              key={`halo-${stylePulseSeq}`}
              aria-hidden="true"
              className="pointer-events-none absolute w-48 h-28 sm:w-72 sm:h-36 rounded-full blur-2xl semii-clock-style-halo"
              style={{
                background: `radial-gradient(circle, ${
                  analysis?.secondaryGlow || 'rgba(125,211,252,0.45)'
                } 0%, transparent 72%)`,
              }}
            />
          )}
          <div
            key={`style-pulse-${stylePulseSeq}`}
            className={`flex flex-col items-center ${
              stylePulseSeq > 0 ? 'semii-clock-style-pulse' : ''
            }`}
          >
          {config.stylePreset === 'led-stencil' ? (
            /* Retro LED Stencil Clock Widget (matches uploaded green dark square LED clock) */
            <div
              className={`relative rounded-[28px] bg-[#070a09]/92 backdrop-blur-2xl border border-emerald-400/25 shadow-[0_22px_60px_rgba(0,0,0,0.65)] flex flex-col items-center justify-between ${
                compact ? 'px-4 py-3 scale-90' : 'px-7 py-5 min-w-[270px] sm:min-w-[310px]'
              }`}
              style={{ transform: `scale(${scaleX})` }}
            >
              {(() => {
                const ledColor =
                  config.colorMode === 'custom' && config.customColor !== '#f8fafc'
                    ? config.customColor
                    : config.ledAccentColor || '#22c55e';
                const monthShort = now
                  .toLocaleDateString('en-US', { month: 'short' })
                  .toUpperCase();
                const dayNum = now.getDate();
                const ordinal =
                  dayNum % 10 === 1 && dayNum !== 11
                    ? 'st'
                    : dayNum % 10 === 2 && dayNum !== 12
                    ? 'nd'
                    : dayNum % 10 === 3 && dayNum !== 13
                    ? 'rd'
                    : 'th';
                const daysWindow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                const curDay = now.getDay();
                const shownDays = [
                  daysWindow[(curDay + 6) % 7],
                  daysWindow[curDay],
                  daysWindow[(curDay + 1) % 7],
                ];
                const displayPair =
                  ledSubMode === 'stopwatch'
                    ? `${String(Math.floor(swSeconds / 60)).padStart(2, '0')}:${String(
                        swSeconds % 60
                      ).padStart(2, '0')}`
                    : `${hour12Str}:${minutes}`;

                return (
                  <>
                    <div
                      className="text-[12px] font-mono font-bold tracking-[0.14em]"
                      style={{ color: ledColor, textShadow: `0 0 12px ${ledColor}66` }}
                    >
                      {monthShort} {dayNum}
                      <sup className="text-[9px] ml-0.5">{ordinal}</sup>, {now.getFullYear()}
                    </div>

                    <div className="flex items-end gap-2 my-1.5">
                      <span
                        className="font-mono font-extrabold tracking-[0.06em] tabular-nums leading-none text-[52px] sm:text-[64px]"
                        style={{
                          color: ledColor,
                          textShadow: `0 0 18px ${ledColor}88`,
                          WebkitMaskImage:
                            'repeating-linear-gradient(90deg, #000 0px, #000 18px, rgba(0,0,0,0.45) 18px, rgba(0,0,0,0.45) 19.5px)',
                        }}
                      >
                        {displayPair}
                      </span>
                      <div className="flex flex-col items-start justify-between pb-1 leading-none">
                        <div className="text-[9px] font-mono space-y-0.5">
                          <div style={{ color: !isPm ? ledColor : `${ledColor}35` }}>AM</div>
                          <div style={{ color: isPm ? ledColor : `${ledColor}35` }}>PM</div>
                        </div>
                        <span
                          className="font-mono text-[16px] font-bold tabular-nums mt-1"
                          style={{ color: ledColor }}
                        >
                          {secondsStr}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-[13px] font-mono mb-2">
                      {shownDays.map((d, idx) => (
                        <span
                          key={d}
                          style={{
                            color: idx === 1 ? ledColor : `${ledColor}42`,
                            fontWeight: idx === 1 ? 800 : 500,
                            textShadow: idx === 1 ? `0 0 10px ${ledColor}66` : 'none',
                          }}
                        >
                          {d}
                        </span>
                      ))}
                    </div>

                    {!compact && (
                      <div className="w-full pt-2 border-t border-white/10 grid grid-cols-3 gap-2 text-[10.5px] font-mono">
                        {(
                          [
                            { id: 'clock', label: 'Alarm' },
                            { id: 'timer', label: 'Timer' },
                            { id: 'stopwatch', label: swRunning ? 'Stop' : 'Stop Watch' },
                          ] as const
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (m.id === 'stopwatch') {
                                if (ledSubMode === 'stopwatch') setSwRunning((r) => !r);
                                else {
                                  setLedSubMode('stopwatch');
                                  setSwRunning(true);
                                }
                              } else {
                                setLedSubMode(m.id);
                                if (m.id === 'timer' && onOpenPrecisionClock) onOpenPrecisionClock();
                              }
                            }}
                            className="py-1 rounded-xl hover:bg-white/5 flex flex-col items-center gap-0.5 transition-colors"
                            style={{
                              color: ledSubMode === m.id ? ledColor : `${ledColor}99`,
                            }}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>{m.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          ) : config.stylePreset === 'analog-dial' ? (
            /* One UI 17 Frosted Analog 12 Dial (matches right screen of model2.png) */
            <div className="flex flex-col items-center">
              <div
                className="text-[12.5px] sm:text-[14px] font-semibold tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] mb-2"
                style={{ color: resolvedColor }}
              >
                {dateLabel}
              </div>
              {(() => {
                const dialSize = compact ? 112 : 176;
                const hDeg = ((now.getHours() % 12) + now.getMinutes() / 60) * 30;
                const mDeg = (now.getMinutes() + now.getSeconds() / 60) * 6;
                const sDeg = now.getSeconds() * 6;
                return (
                  <div
                    className="relative rounded-full bg-slate-900/35 backdrop-blur-xl border border-white/25 shadow-[0_20px_50px_rgba(0,0,0,0.42)] flex items-center justify-center"
                    style={{
                      width: `${dialSize * scaleX}px`,
                      height: `${dialSize * scaleX}px`,
                    }}
                  >
                    {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((num, idx) => {
                      const angle = ((idx * 30 - 90) * Math.PI) / 180;
                      const rad = (dialSize * scaleX) * 0.39;
                      const x = Math.cos(angle) * rad;
                      const y = Math.sin(angle) * rad;
                      return (
                        <span
                          key={num}
                          className="absolute font-display font-semibold tabular-nums"
                          style={{
                            color: resolvedColor,
                            fontSize: compact ? '10px' : '13px',
                            transform: `translate(${x}px, ${y}px)`,
                          }}
                        >
                          {num}
                        </span>
                      );
                    })}
                    {/* Hour Hand */}
                    <span
                      className="absolute bottom-1/2 left-1/2 -translate-x-1/2 rounded-full origin-bottom"
                      style={{
                        width: '3.5px',
                        height: `${dialSize * scaleX * 0.24}px`,
                        backgroundColor: resolvedColor,
                        transform: `translateX(-50%) rotate(${hDeg}deg)`,
                      }}
                    />
                    {/* Minute Hand */}
                    <span
                      className="absolute bottom-1/2 left-1/2 -translate-x-1/2 rounded-full origin-bottom"
                      style={{
                        width: '2.5px',
                        height: `${dialSize * scaleX * 0.34}px`,
                        backgroundColor: resolvedColor,
                        transform: `translateX(-50%) rotate(${mDeg}deg)`,
                      }}
                    />
                    {/* Second Hand */}
                    <span
                      className="absolute bottom-1/2 left-1/2 -translate-x-1/2 rounded-full origin-bottom bg-emerald-300"
                      style={{
                        width: '1.5px',
                        height: `${dialSize * scaleX * 0.37}px`,
                        transform: `translateX(-50%) rotate(${sDeg}deg)`,
                      }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full bg-white border border-slate-900 z-10"
                    />
                  </div>
                );
              })()}
            </div>
          ) : (
            <>
              {/* Date & Weather Line matching deer 16:00 & One UI 17 lockscreen clocks */}
              <div
                className="flex items-center justify-center gap-2 text-[12.5px] sm:text-[14px] font-semibold tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-all"
                style={{
                  color: resolvedColor,
                  marginBottom: `${dateGapScaled}px`,
                  opacity: config.stylePreset === 'hairline-depth' ? 0.92 : 0.96,
                }}
              >
                {config.stylePreset !== 'hairline-depth' && (
                  <>
                    <span>{dateLabel}</span>
                    <span aria-hidden="true" className="opacity-65">
                      ·
                    </span>
                  </>
                )}
                <span className="inline-flex items-center gap-1">
                  <CloudMoon className="w-3.5 h-3.5 opacity-90" />
                  <span className="tabular-nums">12°</span>
                </span>
              </div>

              {/* Vertically Stretched Tall Numbers (individual digits + colon with live digitGapPx) */}
              <div
                className={`${fontClass} inline-flex items-center justify-center tabular-nums leading-[0.82] transition-colors duration-200 origin-center ${
                  compact ? 'text-[64px]' : 'text-[92px] sm:text-[128px]'
                }`}
                style={{
                  gap: `${digitGapScaled}px`,
                  transform: `scale(${scaleX}, ${scaleY})`,
                  fontWeight: config.weight,
                  color: isOutline ? 'rgba(255,255,255,0.12)' : resolvedColor,
                  WebkitTextStroke: isOutline ? `2px ${resolvedColor}` : undefined,
                  textShadow:
                    config.weight <= 250
                      ? `0 6px 22px rgba(0,0,0,0.28)`
                      : isOutline
                      ? `0 10px 26px ${analysis.secondaryGlow}`
                      : `0 14px 36px rgba(0,0,0,0.34), 0 0 24px ${analysis.secondaryGlow}`,
                }}
              >
                <span>{hours[0]}</span>
                <span>{hours[1]}</span>
                <span className="-mx-0.5 -translate-y-[0.05em] opacity-90">:</span>
                <span>{minutes[0]}</span>
                <span>{minutes[1]}</span>
              </div>
            </>
          )}
          </div>

          {/* One UI 17 Circular Lock/Home Complication Gauges (Battery % + Daily Screen/Study Time) */}
          {!compact && config.showComplications === true && (
            <div className="mt-4 flex items-center justify-center gap-2.5">
              {/* Battery Circular Ring Pill */}
              <div className="h-[46px] px-3 rounded-2xl bg-slate-950/38 backdrop-blur-md border border-white/18 flex items-center gap-2 text-white shadow-lg">
                <div className="relative w-8 h-8 flex items-center justify-center">
                  <svg viewBox="0 0 36 36" className="w-8 h-8 -rotate-90">
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="3.5"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#6ee7b7"
                      strokeWidth="3.5"
                      strokeDasharray={`${Math.round((88 * batteryPct) / 100)} 100`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-[9.5px] font-bold tabular-nums">{batteryPct}</span>
                </div>
              </div>

              {/* Screen / Study Time Pill */}
              <div className="h-[46px] px-3.5 rounded-2xl bg-slate-950/38 backdrop-blur-md border border-white/18 flex items-center gap-2.5 text-white shadow-lg">
                <div className="text-left leading-tight">
                  <div className="text-[9.5px] text-white/70">Screen time</div>
                  <div className="text-[12px] font-bold tabular-nums">{studyTimeLabel}</div>
                </div>
                <svg viewBox="0 0 36 36" className="w-7 h-7 -rotate-90 shrink-0">
                  <circle
                    cx="18"
                    cy="18"
                    r="13"
                    fill="none"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="4"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="13"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="4"
                    strokeDasharray="58 100"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          )}
        </motion.div>

        {/* Quick Edit trigger on hover (z-[24] above cutout) */}
        {canEdit && !isEditing && (
          <div className="absolute -top-2 right-1 z-[24] opacity-0 group-hover/clock:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsEditing(true);
              }}
              className="px-2.5 py-1 rounded-full bg-slate-950/78 hover:bg-slate-900 backdrop-blur-xl border border-white/25 text-[10.5px] font-semibold text-white flex items-center gap-1 shadow-lg"
            >
              <Pencil className="w-2.5 h-2.5 text-emerald-300" />
              <span>Hold Clock to Edit</span>
            </button>
          </div>
        )}

        {/* Long-press anticipation wireframe flash */}
        {holdProgress && !isEditing && (
          <div className="pointer-events-none absolute inset-0 z-[24] rounded-2xl border-2 border-dotted border-sky-300/85 animate-pulse" />
        )}

        {/* 2. DOTS & LINES SKELETON EDITOR (z-[26]: ALWAYS ABOVE foreground cutout z-[15]) */}
        {canEdit && isEditing && onChangeConfig && (
          <>
            {/* OUTER WIREFRAME: Clock Area Boundary Box */}
            <div className="absolute inset-0 z-[26] pointer-events-none rounded-2xl border border-dashed border-sky-300/90 bg-sky-400/[0.04]">
              {/* White One UI 8 Corner L-Brackets */}
              <span className="absolute -top-[2px] -left-[2px] w-4 h-4 border-t-[2.5px] border-l-[2.5px] border-white rounded-tl-xl" />
              <span className="absolute -top-[2px] -right-[2px] w-4 h-4 border-t-[2.5px] border-r-[2.5px] border-white rounded-tr-xl" />
              <span className="absolute -bottom-[2px] -left-[2px] w-4 h-4 border-b-[2.5px] border-l-[2.5px] border-white rounded-bl-xl" />
              <span className="absolute -bottom-[2px] -right-[2px] w-4 h-4 border-b-[2.5px] border-r-[2.5px] border-white rounded-br-xl" />

              {/* Full Center Axis Dashed Lines (Crosshair) */}
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 border-l border-dotted border-white/50" />
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-dotted border-white/50" />

              {/* Live HUD Readout along Top Dashed Line */}
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-slate-950/92 border border-sky-300/50 text-[10px] font-mono text-sky-100 whitespace-nowrap shadow-xl">
                {activeHint ||
                  `Area ${config.areaWidthPct}%×${config.areaHeightPx}px · Size ${config.scalePct}% · Margins ${config.numberPaddingX}/${config.numberPaddingY}px · Gap ${config.digitGapPx}px`}
              </div>

              {/* Margin Shading Gutters connecting Outer Area Box -> Inner Numbers Frame */}
              <div
                className="relative w-full h-full"
                style={{
                  paddingLeft: `${padXScaled}px`,
                  paddingRight: `${padXScaled}px`,
                  paddingTop: `${padYScaled}px`,
                  paddingBottom: `${padYScaled}px`,
                }}
              >
                {/* Margin Indicator Connector Lines (Dots & Lines between Outer Area and Inner Numbers Frame) */}
                {padXScaled > 4 && (
                  <>
                    <div
                      style={{ width: `${padXScaled}px` }}
                      className="absolute left-0 top-1/2 -translate-y-1/2 border-t border-dashed border-emerald-300/80"
                    />
                    <div
                      style={{ width: `${padXScaled}px` }}
                      className="absolute right-0 top-1/2 -translate-y-1/2 border-t border-dashed border-emerald-300/80"
                    />
                  </>
                )}
                {padYScaled > 4 && (
                  <>
                    <div
                      style={{ height: `${padYScaled}px` }}
                      className="absolute top-0 left-1/2 -translate-x-1/2 border-l border-dashed border-emerald-300/80"
                    />
                    <div
                      style={{ height: `${padYScaled}px` }}
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 border-l border-dashed border-emerald-300/80"
                    />
                  </>
                )}

                {/* INNER WIREFRAME: Numbers Margins & Size Frame (draggable to move) */}
                <div
                  onPointerDown={beginDrag('move')}
                  className="pointer-events-auto relative w-full h-full rounded-xl border border-dotted border-emerald-300/95 bg-emerald-400/[0.05] cursor-move touch-none flex flex-col items-center justify-center"
                >
                  {/* Date-to-Clock Gap Horizontal Line + Draggable Dot */}
                  <div
                    onPointerDown={beginDrag('date-gap')}
                    title="Drag up/down to adjust margin between Date and Numbers"
                    className="absolute top-[22%] inset-x-3 border-t border-dotted border-amber-300/75 cursor-ns-resize flex justify-end"
                  >
                    <span className="w-2.5 h-2.5 -mt-1.5 rounded-full bg-amber-300 border border-slate-950 shadow-[0_0_8px_rgba(252,211,77,0.9)]" />
                  </div>

                  {/* Digit Spacing Center Vertical Line + Draggable Dot */}
                  <div
                    onPointerDown={beginDrag('digit-gap')}
                    title="Drag left/right to adjust digit spacing margin"
                    className="absolute bottom-1 top-[26%] left-1/2 -translate-x-1/2 border-l border-dotted border-amber-300/80 cursor-ew-resize flex items-end justify-center"
                  >
                    <span className="w-3 h-3 -ml-1.5 rounded-full bg-amber-300 border-2 border-slate-950 shadow-[0_0_10px_rgba(252,211,77,0.95)]" />
                  </div>

                  {/* Subtle Move Center Dot */}
                  <div className="pointer-events-none flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950/60 text-[9px] font-mono text-white/75 opacity-80">
                    <Move className="w-2.5 h-2.5 text-emerald-300" />
                    <span>Drag</span>
                  </div>

                  {/* Inner Numbers Frame Dots: Left/Right/Top/Bottom Margins + Bottom-Right Clock Size/Stretch Dot */}
                  <button
                    type="button"
                    aria-label="Drag left number margin"
                    title="Drag to change left/right Number Margin"
                    onPointerDown={beginDrag('pad-x-l')}
                    className={`${marginDotClass} top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize`}
                  />
                  <button
                    type="button"
                    aria-label="Drag right number margin"
                    title="Drag to change left/right Number Margin"
                    onPointerDown={beginDrag('pad-x-r')}
                    className={`${marginDotClass} top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize`}
                  />
                  <button
                    type="button"
                    aria-label="Drag top number margin"
                    title="Drag to change top/bottom Number Margin"
                    onPointerDown={beginDrag('pad-y-t')}
                    className={`${marginDotClass} -top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize`}
                  />
                  <button
                    type="button"
                    aria-label="Drag bottom number margin"
                    title="Drag to change top/bottom Number Margin"
                    onPointerDown={beginDrag('pad-y-b')}
                    className={`${marginDotClass} -bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize`}
                  />
                  <button
                    type="button"
                    aria-label="Drag clock number size and height stretch"
                    title="Drag diagonally for Clock Size & Height Stretch"
                    onPointerDown={beginDrag('num-size')}
                    className="absolute -bottom-2 -right-2 w-4 h-4 rounded-full bg-emerald-400 border-2 border-white shadow-[0_0_12px_rgba(110,231,183,1)] hover:scale-125 transition-transform cursor-nwse-resize touch-none"
                  />
                </div>
              </div>

              {/* 8 Draggable Dots on OUTER Clock Area Boundary Box */}
              <button
                type="button"
                aria-label="Resize clock area top-left"
                title="Resize Clock Area"
                onPointerDown={beginDrag('area-nw')}
                className={`${areaDotClass} -top-1.5 -left-1.5 cursor-nwse-resize pointer-events-auto`}
              />
              <button
                type="button"
                aria-label="Resize clock area top-right"
                title="Resize Clock Area"
                onPointerDown={beginDrag('area-ne')}
                className={`${areaDotClass} -top-1.5 -right-1.5 cursor-nesw-resize pointer-events-auto`}
              />
              <button
                type="button"
                aria-label="Resize clock area bottom-left"
                title="Resize Clock Area"
                onPointerDown={beginDrag('area-sw')}
                className={`${areaDotClass} -bottom-1.5 -left-1.5 cursor-nesw-resize pointer-events-auto`}
              />
              <button
                type="button"
                aria-label="Resize clock area bottom-right"
                title="Resize Clock Area"
                onPointerDown={beginDrag('area-se')}
                className={`${areaDotClass} -bottom-1.5 -right-1.5 cursor-nwse-resize pointer-events-auto`}
              />
              <button
                type="button"
                aria-label="Adjust area top margin"
                title="Drag Area Top Margin"
                onPointerDown={beginDrag('area-n')}
                className={`${areaDotClass} -top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize pointer-events-auto`}
              />
              <button
                type="button"
                aria-label="Adjust clock area height"
                title="Drag Clock Area Height"
                onPointerDown={beginDrag('area-s')}
                className={`${areaDotClass} -bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize pointer-events-auto`}
              />
              <button
                type="button"
                aria-label="Resize clock area width left"
                title="Drag Clock Area Width"
                onPointerDown={beginDrag('area-w')}
                className={`${areaDotClass} top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize pointer-events-auto`}
              />
              <button
                type="button"
                aria-label="Resize clock area width right"
                title="Drag Clock Area Width"
                onPointerDown={beginDrag('area-e')}
                className={`${areaDotClass} top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize pointer-events-auto`}
              />
            </div>
          </>
        )}
        </div>

        {/* Enlarged One UI 8 & Material Clock Style Editor Sheet floating below Clock Box (z-[38], never stretches skeleton) */}
        {canEdit && isEditing && onChangeConfig && !compact && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-full left-1/2 -translate-x-1/2 mt-3 z-[38] w-[min(94vw,660px)] max-h-[min(56vh,460px)] overflow-y-auto soundbeats-scroll rounded-3xl bg-white/[0.04] backdrop-blur-2xl border border-white/25 p-4 sm:p-5 text-white shadow-[0_28px_75px_rgba(0,0,0,0.48)] space-y-4"
          >
                {/* Top Header: Font & colour | Style + Save Look + Precision Dial + Reset + Done */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 p-1 rounded-full bg-white/10">
                    <button
                      type="button"
                      onClick={() => setEditorTab('font')}
                      className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                        editorTab === 'font'
                          ? 'bg-white text-slate-950 shadow'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      Font &amp; colour
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorTab('style')}
                      className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                        editorTab === 'style'
                          ? 'bg-white text-slate-950 shadow'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      Style &amp; Margins
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {onSaveLook && (
                      <button
                        type="button"
                        onClick={() => {
                          onSaveLook();
                          setJustSaved(true);
                          window.setTimeout(() => setJustSaved(false), 1800);
                        }}
                        className="px-3 py-1.5 rounded-full bg-sky-400/25 hover:bg-sky-400/35 border border-sky-300/50 text-[11.5px] font-bold text-sky-100 flex items-center gap-1.5"
                        title="Save current clock style, size & dragged margins"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{justSaved ? 'Saved!' : 'Save Look'}</span>
                      </button>
                    )}
                    {onOpenPrecisionClock && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditing(false);
                          onOpenPrecisionClock();
                        }}
                        className="px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/22 border border-white/20 text-[11.5px] font-semibold text-white flex items-center gap-1.5"
                        title="Open Precision Screensaver"
                      >
                        <Clock className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Screensaver</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onChangeConfig({ ...DEFAULT_ADAPTIVE_CLOCK })}
                      className="px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[11.5px] font-semibold text-white/85 flex items-center gap-1"
                      title="Reset Uploaded Clock"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-3.5 py-1.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[12px] font-bold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Done</span>
                    </button>
                  </div>
                </div>

                {/* Enlarged Style Picker Drop-Down */}
                <div className="space-y-2">
                  {(() => {
                    const currentPreset =
                      UPLOADED_CLOCK_PRESETS.find((p) => p.id === config.stylePreset) ||
                      UPLOADED_CLOCK_PRESETS[0];
                    const curFontClass =
                      currentPreset.patch.fontStyle === 'tall'
                        ? 'font-clock-tall'
                        : currentPreset.patch.fontStyle === 'editorial'
                        ? 'font-clock-editorial'
                        : 'font-clock-condensed';
                    return (
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setStyleDropdownOpen((v) => !v)}
                          className="w-full h-14 px-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/25 flex items-center justify-between gap-3 text-left transition-colors"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span
                              className={`${curFontClass} w-12 h-10 rounded-xl bg-sky-500/25 border border-sky-300/45 flex items-center justify-center text-[22px] text-white shrink-0 leading-none`}
                              style={{ fontWeight: currentPreset.patch.weight ?? 500 }}
                            >
                              16:00
                            </span>
                            <div className="min-w-0">
                              <div className="text-[14px] font-bold text-white truncate">
                                Clock Style: {currentPreset.name}
                              </div>
                              <div className="text-[11.5px] text-white/65 truncate">
                                {currentPreset.subtitle} · Size {config.scalePct}% · Margins{' '}
                                {config.numberPaddingX}/{config.numberPaddingY}px
                              </div>
                            </div>
                          </div>
                          <ChevronDown
                            className={`w-5 h-5 text-white/80 shrink-0 transition-transform ${
                              styleDropdownOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {styleDropdownOpen && (
                          <div className="mt-2 p-2.5 rounded-2xl bg-white/[0.06] backdrop-blur-2xl border border-white/25 shadow-2xl grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {UPLOADED_CLOCK_PRESETS.map((preset) => {
                              const active = config.stylePreset === preset.id;
                              const pFontClass =
                                preset.patch.fontStyle === 'tall'
                                  ? 'font-clock-tall'
                                  : preset.patch.fontStyle === 'editorial'
                                  ? 'font-clock-editorial'
                                  : 'font-clock-condensed';
                              const previewClock =
                                preset.id === 'deer-tall'
                                  ? '16:00'
                                  : preset.id === 'hairline-depth'
                                  ? '19:39'
                                  : preset.id === 'oneui-rounded'
                                  ? '11:15'
                                  : preset.id === 'slim-tall'
                                  ? '20:38'
                                  : '12:45';
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() => {
                                    onChangeConfig({ ...preset.patch, mode: 'manual' });
                                    setStyleDropdownOpen(false);
                                  }}
                                  className={`h-20 px-4 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all ${
                                    active
                                      ? 'bg-sky-500/28 border-sky-300 text-white shadow-lg'
                                      : 'bg-white/[0.06] border-white/14 text-white/85 hover:bg-white/[0.14]'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="text-[15px] font-bold truncate">
                                      {preset.name}
                                    </div>
                                    <div className="text-[12px] text-white/65 truncate">
                                      {preset.subtitle}
                                    </div>
                                  </div>
                                  <span
                                    className={`${pFontClass} text-[28px] leading-none shrink-0 text-white`}
                                    style={{
                                      fontWeight: preset.patch.weight ?? 500,
                                      transform: `scaleY(${
                                        ((preset.patch.verticalStretchPct ?? 120) / 100) * 0.85
                                      })`,
                                    }}
                                  >
                                    {previewClock}
                                  </span>
                                </button>
                              );
                            })}
                            {onOpenPrecisionClock && (
                              <button
                                type="button"
                                onClick={() => {
                                  setStyleDropdownOpen(false);
                                  setIsEditing(false);
                                  onOpenPrecisionClock();
                                }}
                                className="h-20 px-4 rounded-2xl border border-emerald-300/45 bg-emerald-400/15 hover:bg-emerald-400/25 flex items-center justify-between gap-3 text-left transition-all"
                              >
                                <div>
                                  <div className="text-[15px] font-bold text-emerald-100">
                                    Precision Screensaver
                                  </div>
                                  <div className="text-[12px] text-emerald-200/75">
                                    Full-screen blurred clock · Water ripples · Focus timer
                                  </div>
                                </div>
                                <Clock className="w-7 h-7 text-emerald-300 shrink-0" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {editorTab === 'font' ? (
                  <div className="space-y-3.5">
                    {/* 5 Enlarged Numbered "12" Uploaded Clock Presets */}
                    <div className="flex items-center justify-between gap-2.5">
                      {UPLOADED_CLOCK_PRESETS.map((preset) => {
                        const active = config.stylePreset === preset.id;
                        const pFontClass =
                          preset.patch.fontStyle === 'tall'
                            ? 'font-clock-tall'
                            : preset.patch.fontStyle === 'editorial'
                            ? 'font-clock-editorial'
                            : 'font-clock-condensed';
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => onChangeConfig({ ...preset.patch, mode: 'manual' })}
                            title={`${preset.name} — ${preset.subtitle}`}
                            className={`relative w-14 h-14 rounded-2xl flex items-center justify-center border transition-all ${
                              active
                                ? 'bg-sky-500 border-white text-white shadow-[0_0_16px_rgba(56,189,248,0.65)] scale-105'
                                : 'bg-white/10 border-white/15 text-white/85 hover:bg-white/18'
                            }`}
                          >
                            <span
                              className={`${pFontClass} text-[25px] leading-none`}
                              style={{
                                fontWeight: preset.patch.weight ?? 500,
                                transform: `scaleY(${((preset.patch.verticalStretchPct ?? 120) / 100) * 0.88})`,
                              }}
                            >
                              12
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Thin ——●—— Bold Weight Slider */}
                    <div className="space-y-1 px-1">
                      <div className="flex items-center justify-between text-[11.5px] text-white/80 font-medium">
                        <span>Thin</span>
                        <span className="font-mono text-sky-300">Weight {config.weight}</span>
                        <span>Bold</span>
                      </div>
                      <input
                        type="range"
                        min={100}
                        max={800}
                        step={100}
                        value={config.weight}
                        onChange={(e) =>
                          onChangeConfig({ weight: Number(e.target.value), mode: 'manual' })
                        }
                        className="w-full accent-sky-400 cursor-pointer"
                      />
                    </div>

                    {/* Auto Checkmark + Color Circles + Custom Color Wheel */}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onChangeConfig({ colorMode: 'auto' })}
                        title="Adaptive Wallpaper Colour"
                        className={`w-8 h-8 rounded-full border flex items-center justify-center text-[11px] font-bold transition-transform ${
                          config.colorMode === 'auto'
                            ? 'bg-emerald-400 text-slate-950 border-white scale-110'
                            : 'bg-white/12 text-white/80 border-white/25'
                        }`}
                      >
                        {config.colorMode === 'auto' ? <Check className="w-4 h-4" /> : 'A'}
                      </button>

                      {QUICK_COLOR_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() =>
                            onChangeConfig({ colorMode: 'custom', customColor: hex, mode: 'manual' })
                          }
                          aria-label={`Color ${hex}`}
                          className={`w-7 h-7 rounded-full border transition-transform ${
                            config.colorMode === 'custom' && config.customColor === hex
                              ? 'ring-2 ring-white scale-110'
                              : 'border-white/35'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}

                      <label
                        title="Custom colour wheel"
                        className="w-8 h-8 rounded-full border border-white/40 cursor-pointer overflow-hidden shrink-0"
                        style={{
                          background:
                            'conic-gradient(#f43f5e, #fbbf24, #34d399, #38bdf8, #a855f7, #f43f5e)',
                        }}
                      >
                        <input
                          type="color"
                          value={config.customColor}
                          onChange={(e) =>
                            onChangeConfig({
                              colorMode: 'custom',
                              customColor: e.target.value,
                              mode: 'manual',
                            })
                          }
                          aria-label="Pick custom clock colour"
                          className="opacity-0 w-full h-full cursor-pointer"
                        />
                      </label>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-[12px]">
                    {/* Clock Size, Tall Stretch, Area Margins & Digit Spacing Sliders */}
                    <div className="grid grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <div className="flex justify-between text-white/80">
                          <span>Clock Size</span>
                          <span className="font-mono text-sky-300 tabular-nums">
                            {config.scalePct}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={50}
                          max={200}
                          value={config.scalePct}
                          onChange={(e) =>
                            onChangeConfig({
                              scalePct: Number(e.target.value),
                              mode: 'manual',
                            })
                          }
                          className="w-full accent-sky-400 cursor-pointer"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between text-white/80">
                          <span>Tall Stretch</span>
                          <span className="font-mono text-emerald-300 tabular-nums">
                            {config.verticalStretchPct}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={95}
                          max={165}
                          value={config.verticalStretchPct}
                          onChange={(e) =>
                            onChangeConfig({
                              verticalStretchPct: Number(e.target.value),
                              mode: 'manual',
                            })
                          }
                          className="w-full accent-emerald-400 cursor-pointer"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between text-white/80">
                          <span>Side Margin</span>
                          <span className="font-mono text-emerald-300 tabular-nums">
                            {config.numberPaddingX}px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={80}
                          value={config.numberPaddingX}
                          onChange={(e) =>
                            onChangeConfig({
                              numberPaddingX: Number(e.target.value),
                              mode: 'manual',
                            })
                          }
                          className="w-full accent-emerald-400 cursor-pointer"
                        />
                      </label>
                      <label className="space-y-1">
                        <div className="flex justify-between text-white/80">
                          <span>Digit Spacing</span>
                          <span className="font-mono text-amber-300 tabular-nums">
                            {config.digitGapPx}px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-10}
                          max={36}
                          value={config.digitGapPx}
                          onChange={(e) =>
                            onChangeConfig({
                              digitGapPx: Number(e.target.value),
                              mode: 'manual',
                            })
                          }
                          className="w-full accent-amber-300 cursor-pointer"
                        />
                      </label>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeConfig({
                            outlineStyle: isOutline ? 'filled' : 'glass-outline',
                            mode: 'manual',
                          })
                        }
                        className={`flex-1 py-2 rounded-xl font-semibold border ${
                          isOutline
                            ? 'bg-white text-slate-950 border-white'
                            : 'bg-white/10 text-white border-white/15'
                        }`}
                      >
                        {isOutline ? 'Outline Mode' : 'Solid Digits'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeConfig({
                            depthEnabled: !config.depthEnabled,
                            maskShape: !config.depthEnabled ? 'auto-depth' : config.maskShape,
                          })
                        }
                        className={`flex-1 py-2 rounded-xl font-semibold border flex items-center justify-center gap-1.5 ${
                          config.depthEnabled
                            ? 'bg-sky-400/25 border-sky-300/60 text-sky-100'
                            : 'bg-white/10 border-white/15 text-white/70'
                        }`}
                      >
                        <Layers className="w-4 h-4" />
                        <span>Depth {config.depthEnabled ? 'On' : 'Off'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Saved Clock Looks Strip */}
                {savedLooks.length > 0 && onApplyLook && (
                  <div className="pt-2 border-t border-white/12 space-y-1.5">
                    <div className="text-[11px] font-semibold text-white/70">
                      Saved Clock Looks (Style · Size · Margins)
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto soundbeats-scroll pb-0.5">
                      {savedLooks.map((look) => (
                        <div
                          key={look.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/10 border border-white/15 text-[11.5px] shrink-0"
                        >
                          <button
                            type="button"
                            onClick={() => onApplyLook(look)}
                            className="font-semibold text-white hover:text-emerald-200"
                          >
                            {look.name}
                          </button>
                          {onDeleteLook && (
                            <button
                              type="button"
                              onClick={() => onDeleteLook(look.id)}
                              aria-label={`Delete ${look.name}`}
                              className="text-white/50 hover:text-rose-300 ml-0.5"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
      </div>

      {/* Inline Cutout Layer (used in Settings compact preview; full-screen Home/Lockscreen renders viewport sibling at z-[15]) */}
      {renderCutoutLayer && config.depthEnabled && analysis?.foregroundCutoutUrl && (
        <img
          src={analysis.foregroundCutoutUrl}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none object-cover z-[15] ${
            wallpaperPreviewUrl || customBackgroundNode
              ? 'absolute inset-0 w-full h-full rounded-[inherit]'
              : 'fixed inset-0 w-screen h-screen'
          }`}
        />
      )}
    </div>
  );
};
