import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Flame, RotateCcw, Sliders, Sparkles, X } from 'lucide-react';
import {
  DEFAULT_EQ_BANDS,
  EQ_BANDS,
  EQ_PRESETS,
  EQ_PRESET_BANDS,
  type EqPreset,
} from '../data/musicData';

interface EqualizerPanelProps {
  eqPreset: EqPreset;
  eqBands: number[];
  eqPreampDb: number;
  bassBoost: boolean;
  onSelectPreset: (preset: EqPreset) => void;
  onChangeBand: (index: number, db: number) => void;
  onChangePreamp: (db: number) => void;
  onToggleBassBoost: () => void;
  onResetFlat: () => void;
  onClose?: () => void;
  embedded?: boolean;
}

export const EqualizerPanel: React.FC<EqualizerPanelProps> = ({
  eqPreset,
  eqBands,
  eqPreampDb,
  bassBoost,
  onSelectPreset,
  onChangeBand,
  onChangePreamp,
  onToggleBassBoost,
  onResetFlat,
  onClose,
  embedded = false,
}) => {
  const effectiveBands = useMemo(() => {
    const base =
      eqPreset === 'Custom'
        ? eqBands
        : EQ_PRESET_BANDS[eqPreset] || DEFAULT_EQ_BANDS;
    return EQ_BANDS.map((_, i) => {
      let val = base[i] ?? 0;
      if (bassBoost) {
        if (i === 0) val += 4.5;
        else if (i === 1) val += 2.5;
      }
      return Math.max(-12, Math.min(12, val));
    });
  }, [eqPreset, eqBands, bassBoost]);

  const rawBands = useMemo(() => {
    const base =
      eqPreset === 'Custom'
        ? eqBands
        : EQ_PRESET_BANDS[eqPreset] || DEFAULT_EQ_BANDS;
    return EQ_BANDS.map((_, i) => Math.max(-12, Math.min(12, base[i] ?? 0)));
  }, [eqPreset, eqBands]);

  // Smooth SVG curve coordinates (width=320, height=74)
  const curveData = useMemo(() => {
    const w = 320;
    const h = 74;
    const padX = 14;
    const padY = 10;
    const usableW = w - padX * 2;
    const usableH = h - padY * 2;
    const pts = effectiveBands.map((db, idx) => {
      const x = padX + (idx / Math.max(1, effectiveBands.length - 1)) * usableW;
      const norm = (12 - db) / 24;
      const y = padY + norm * usableH;
      return { x, y };
    });

    if (pts.length === 0) return { line: '', area: '', pts: [] as Array<{ x: number; y: number }> };
    let line = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const curr = pts[i];
      const next = pts[i + 1];
      const cx = ((curr.x + next.x) / 2).toFixed(1);
      line += ` C ${cx} ${curr.y.toFixed(1)}, ${cx} ${next.y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
    }
    const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${h} L ${pts[0].x.toFixed(1)} ${h} Z`;
    return { line, area, pts };
  }, [effectiveBands]);

  const content = (
    <div className="space-y-3.5 text-white">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-400/20 border border-emerald-300/40 flex items-center justify-center text-emerald-300">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-[13.5px] font-bold text-white">
                8-Band Parametric Equalizer
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/35 text-emerald-200 text-[10px] font-semibold">
                {eqPreset}
              </span>
            </div>
            <p className="text-[10.5px] text-white/60">
              Select a studio preset or drag any frequency band slider (-12 dB to +12 dB)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleBassBoost}
            className={`h-8 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition-all ${
              bassBoost
                ? 'bg-emerald-400 text-emerald-950 border-emerald-200 shadow-[0_0_14px_rgba(110,231,183,0.35)]'
                : 'bg-white/8 border-white/15 text-white/80 hover:bg-white/15'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Bass Boost</span>
          </button>

          <button
            type="button"
            onClick={onResetFlat}
            className="h-8 px-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-white/80 flex items-center gap-1 transition-colors"
            title="Reset EQ bands to 0 dB Flat"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Flat</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Equalizer"
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Real-time Frequency Curve Visualizer */}
      <div className="rounded-2xl bg-slate-950/55 border border-white/15 px-3 py-2 relative overflow-hidden">
        <div className="flex items-center justify-between text-[9.5px] font-mono text-white/45 mb-1">
          <span>+12 dB</span>
          <span className="text-emerald-300/80 flex items-center gap-1">
            <Sparkles className="w-2.5 h-2.5" />
            <span>Live Response Curve</span>
          </span>
          <span>Preamp {eqPreampDb >= 0 ? `+${eqPreampDb}` : eqPreampDb} dB</span>
        </div>
        <svg viewBox="0 0 320 74" className="w-full h-[64px] overflow-visible">
          <defs>
            <linearGradient id="eqCurveFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6ee7b7" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {/* 0dB reference line */}
          <line
            x1="10"
            y1="37"
            x2="310"
            y2="37"
            stroke="rgba(255,255,255,0.16)"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
          {curveData.area && <path d={curveData.area} fill="url(#eqCurveFill)" />}
          {curveData.line && (
            <path
              d={curveData.line}
              fill="none"
              stroke="#6ee7b7"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          )}
          {curveData.pts.map((pt, i) => (
            <circle
              key={EQ_BANDS[i].id}
              cx={pt.x}
              cy={pt.y}
              r="3.2"
              fill="#ecfdf5"
              stroke="#10b981"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      </div>

      {/* Studio Presets Grid */}
      <div className="space-y-1.5">
        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-white/55">
          Presets
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {EQ_PRESETS.map((preset) => {
            const active = eqPreset === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border truncate transition-all ${
                  active
                    ? 'bg-emerald-400 text-emerald-950 border-emerald-200 shadow-[0_4px_14px_rgba(110,231,183,0.3)]'
                    : 'bg-white/8 border-white/12 text-white/80 hover:bg-white/15 hover:text-white'
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>
      </div>

      {/* 8 Custom Frequency Band Sliders */}
      <div className="rounded-2xl bg-slate-950/42 border border-white/14 p-3 space-y-2.5">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {EQ_BANDS.map((band, idx) => {
            const val = rawBands[idx] ?? 0;
            const formatted = val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1);
            return (
              <div
                key={band.id}
                className="rounded-xl bg-white/[0.05] border border-white/10 px-2 py-2 flex flex-col items-center gap-1.5"
              >
                <span className="font-mono text-[10.5px] font-bold text-emerald-300 tabular-nums">
                  {formatted} dB
                </span>
                <div className="h-[108px] w-full flex items-center justify-center">
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={val}
                    aria-label={`${band.label} equalizer gain`}
                    onChange={(e) => onChangeBand(idx, Number(e.target.value))}
                    className="w-[96px] -rotate-90 accent-emerald-400 cursor-pointer h-1.5 rounded-full bg-white/20"
                  />
                </div>
                <span className="font-mono text-[10px] font-semibold text-white/75">
                  {band.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Master Preamp Slider */}
        <label className="flex items-center gap-3 pt-1.5 border-t border-white/10 text-[11.5px]">
          <span className="text-white/75 font-semibold whitespace-nowrap">Master Preamp</span>
          <input
            type="range"
            min={-9}
            max={9}
            step={0.5}
            value={eqPreampDb}
            onChange={(e) => onChangePreamp(Number(e.target.value))}
            aria-label="Equalizer preamp gain"
            className="flex-1 accent-emerald-400 cursor-pointer h-1.5 rounded-full bg-white/20"
          />
          <span className="font-mono text-[11px] font-bold text-emerald-300 tabular-nums w-14 text-right">
            {eqPreampDb > 0 ? `+${eqPreampDb}` : eqPreampDb} dB
          </span>
        </label>
      </div>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.97 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="soundbeats-shell w-full max-w-2xl rounded-3xl bg-slate-900/88 backdrop-blur-2xl border border-white/22 p-5 shadow-[0_28px_72px_rgba(0,0,0,0.65)] max-h-[88vh] overflow-y-auto soundbeats-scroll"
      >
        {content}
      </div>
    </motion.div>
  );
};
