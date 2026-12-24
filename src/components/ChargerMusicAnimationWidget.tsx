import React, { useEffect, useMemo, useRef } from 'react';
import { motion } from 'motion/react';
import { Pause, Play, SkipBack, SkipForward, Snowflake, Sparkles, Zap } from 'lucide-react';
import { ASSETS, type Track } from '../data/musicData';
import {
  CHARGING_ANIMATION_STYLES,
  type ChargingAnimationStyle,
} from '../data/osEffects';
import { audioEngine } from '../audio/synthAudioEngine';
import { ElasticScrubber } from './ElasticScrubber';

interface ChargerMusicAnimationWidgetProps {
  activeTrack: Track;
  isPlaying: boolean;
  currentTime: number;
  styleId: ChargingAnimationStyle;
  onChangeStyle?: (style: ChargingAnimationStyle) => void;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeek: (sec: number) => void;
  recentTracks?: Track[];
  onSelectTrack?: (track: Track) => void;
  compact?: boolean;
}

interface StreamParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  colorIdx: number;
}

function fmtTime(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, 'f').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [168, 85, 247];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const ChargerMusicAnimationWidget: React.FC<ChargerMusicAnimationWidgetProps> = ({
  activeTrack,
  isPlaying,
  currentTime,
  styleId,
  onChangeStyle,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onSeek,
  recentTracks = [],
  onSelectTrack,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<StreamParticle[]>([]);
  const bassEnvRef = useRef(0.18);

  const styleMeta = useMemo(
    () => CHARGING_ANIMATION_STYLES.find((s) => s.id === styleId) || CHARGING_ANIMATION_STYLES[0],
    [styleId]
  );

  const durationSec = Math.max(1, activeTrack.durationSec || 210);
  const progressRatio = Math.min(1, Math.max(0, currentTime / durationSec));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const count = compact ? 32 : 46;
    if (particlesRef.current.length !== count) {
      particlesRef.current = Array.from({ length: count }, (_, idx) => ({
        x: 0.5 + (Math.random() - 0.5) * 0.03,
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.0028,
        vy: 0.004 + Math.random() * 0.0045,
        r: Math.random(),
        alpha: 0.45 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        colorIdx: idx,
      }));
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(220, Math.floor(rect.width * dpr));
      canvas.height = Math.max(140, Math.floor(rect.height * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const rgbPrimary = hexToRgb(styleMeta.primaryColor);
    const rgbSecondary = hexToRgb(styleMeta.secondaryColor);
    const prismPalette: [number, number, number][] = [
      [244, 114, 182],
      [168, 85, 247],
      [56, 189, 248],
      [110, 231, 183],
      [253, 224, 71],
    ];

    let rafId = 0;
    let lastDraw = 0;
    const startTime = performance.now();

    const draw = (now: number) => {
      rafId = window.requestAnimationFrame(draw);
      if (document.hidden) return;
      if (now - lastDraw < 28) return;
      lastDraw = now;

      const t = (now - startTime) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const live = audioEngine.getAudioMetrics();
      const bpm = activeTrack.bpm || 114;
      const beatHz = bpm / 60;
      let rawBass = 0.08;
      if (live.hasLiveSpectrum) {
        rawBass = live.bass;
      } else if (isPlaying) {
        const beatPulse = Math.pow(0.5 + 0.5 * Math.sin(t * Math.PI * 2 * beatHz), 2.2);
        rawBass = 0.25 + beatPulse * 0.65;
      } else {
        rawBass = 0.08 + 0.03 * Math.sin(t * 0.9);
      }

      bassEnvRef.current += (rawBass - bassEnvRef.current) * (rawBass > bassEnvRef.current ? 0.36 : 0.14);
      const bass = bassEnvRef.current;

      // Single bottom-center charging port emitter halo + expanding beat pulse waves
      const portGlowR = (30 + bass * 38) * (compact ? 0.8 : 1);
      const portGrad = ctx.createRadialGradient(w * 0.5, h, 2, w * 0.5, h, portGlowR * 1.9);
      portGrad.addColorStop(0, `rgba(255, 255, 255, ${isPlaying ? 0.58 + bass * 0.35 : 0.24})`);
      portGrad.addColorStop(
        0.38,
        `rgba(${rgbPrimary[0]}, ${rgbPrimary[1]}, ${rgbPrimary[2]}, ${isPlaying ? 0.4 + bass * 0.35 : 0.16})`
      );
      portGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = portGrad;
      ctx.beginPath();
      ctx.arc(w * 0.5, h, portGlowR * 1.9, Math.PI, Math.PI * 2);
      ctx.fill();

      // Concentric beat shockwaves rising from bottom-center emitter
      for (let wave = 0; wave < 2; wave++) {
        const waveCycle = (t * (isPlaying ? 0.72 + bass * 0.6 : 0.28) + wave * 0.5) % 1;
        const waveR = Math.max(w, h) * (0.14 + waveCycle * 0.55);
        const waveAlpha = (1 - waveCycle) * (isPlaying ? 0.26 + bass * 0.22 : 0.08);
        ctx.strokeStyle = `rgba(${rgbPrimary[0]}, ${rgbPrimary[1]}, ${rgbPrimary[2]}, ${waveAlpha})`;
        ctx.lineWidth = (1.5 - waveCycle * 0.8) * (compact ? 1 : 1.25);
        ctx.beginPath();
        ctx.arc(w * 0.5, h, waveR, Math.PI, Math.PI * 2);
        ctx.stroke();
      }

      const activeCount = isPlaying ? particlesRef.current.length : Math.floor(particlesRef.current.length * 0.35);
      for (let i = 0; i < activeCount; i++) {
        const p = particlesRef.current[i];
        const speedMult = isPlaying ? 0.85 + bass * 1.6 : 0.32;
        const travelUp = Math.max(0, 1 - p.y);
        p.y -= p.vy * speedMult;
        p.x +=
          p.vx * (0.7 + bass * 1.35) * (0.35 + travelUp * 1.6) +
          Math.sin(t * (1.8 + bass * 2) + p.phase) * 0.0004;

        // Always launch from one bottom-center point
        if (p.y < -0.05 || p.x < 0.02 || p.x > 0.98) {
          p.y = 1.02;
          p.x = 0.5 + (Math.random() - 0.5) * 0.024;
          p.vx = (Math.random() - 0.5) * 0.003;
          p.vy = 0.0038 + Math.random() * 0.0044;
        }

        const cx = p.x * w;
        const cy = p.y * h;
        const fade = Math.min(1, Math.max(0, (p.y + 0.02) / 0.22));
        const [r, g, b] =
          styleId === 'prism-wave'
            ? prismPalette[p.colorIdx % prismPalette.length]
            : p.colorIdx % 2 === 0
            ? rgbPrimary
            : rgbSecondary;

        const baseRadius = (styleId === 'cryo-snowfall' ? 3.2 + p.r * 5.2 : 2.3 + p.r * 4.2) * (0.85 + bass * 0.45);
        const alpha = p.alpha * fade * (isPlaying ? 0.85 : 0.42);

        if (styleId === 'emerald-surge' && p.colorIdx % 2 === 0) {
          const streakLen = baseRadius * 3.4;
          const streakGrad = ctx.createLinearGradient(cx, cy - streakLen, cx, cy + streakLen);
          streakGrad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
          streakGrad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${alpha * 0.78})`);
          streakGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.strokeStyle = streakGrad;
          ctx.lineWidth = Math.max(1.5, baseRadius * 0.65);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx, cy - streakLen * 0.45);
          ctx.lineTo(cx, cy + streakLen * 0.55);
          ctx.stroke();
        } else {
          const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseRadius * 1.7);
          grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
          grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${alpha * 0.72})`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, baseRadius * 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [activeTrack.bpm, compact, isPlaying, styleId, styleMeta.primaryColor, styleMeta.secondaryColor]);

  const ringSize = compact ? 76 : 104;
  const strokeCircumference = 2 * Math.PI * 44;

  return (
    <div
      className={`relative overflow-hidden rounded-[22px] border border-white/18 bg-white/[0.02] backdrop-blur-md text-white ${
        compact ? 'p-3 space-y-2.5' : 'p-4 space-y-3'
      }`}
    >
      {/* Transparent Luminous Core Aura (zero dark slate backing so wallpaper shows cleanly) */}
      <div
        className="pointer-events-none absolute inset-0 opacity-75"
        style={{
          background:
            styleId === 'prism-wave'
              ? 'radial-gradient(circle at 50% 44%, rgba(244,114,182,0.18) 0%, rgba(56,189,248,0.08) 42%, rgba(0,0,0,0) 76%)'
              : `radial-gradient(circle at 50% 44%, ${styleMeta.primaryColor}24 0%, ${styleMeta.secondaryColor}0c 42%, rgba(0,0,0,0) 76%)`,
        }}
      />

      {/* Bottom One-Place Charging Particle Fountain Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full"
      />

      <div className="relative z-10 flex items-center gap-3.5">
        {/* Charger-Style Orbital Ring + Album Art Core */}
        <div
          className="relative shrink-0 flex items-center justify-center"
          style={{ width: ringSize, height: ringSize }}
        >
          {/* Outer Rotating Ring / Aura per style */}
          <motion.div
            animate={
              isPlaying
                ? {
                    rotate: styleId === 'solar-ripple' ? 0 : 360,
                    scale: styleId === 'solar-ripple' ? [1, 1.12, 1] : [1, 1.03, 1],
                  }
                : { rotate: 0, scale: 1 }
            }
            transition={{
              rotate: { duration: styleId === 'emerald-surge' ? 3.2 : 6, repeat: Infinity, ease: 'linear' },
              scale: { duration: styleId === 'solar-ripple' ? 1.8 : 2.4, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="absolute inset-0 rounded-full"
            style={{
              border:
                styleId === 'emerald-surge'
                  ? `2.5px dashed ${styleMeta.primaryColor}`
                  : styleId === 'cryo-snowfall'
                  ? `2.5px solid rgba(255,255,255,0.75)`
                  : `2.5px solid ${styleMeta.primaryColor}`,
              boxShadow: `0 0 22px ${styleMeta.primaryColor}99, inset 0 0 14px ${styleMeta.secondaryColor}55`,
            }}
          />

          {/* Circular Progress Arc */}
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
          >
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="4"
            />
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke={styleMeta.secondaryColor}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={strokeCircumference}
              strokeDashoffset={strokeCircumference * (1 - progressRatio)}
            />
          </svg>

          {/* Spinning / Breathing Album Core */}
          <motion.img
            src={activeTrack.cover || ASSETS.coverCoastalDrive}
            alt={activeTrack.title}
            animate={isPlaying ? { scale: [0.96, 1.02, 0.96] } : { scale: 0.96 }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            className="rounded-full object-cover border-2 border-white/30 shadow-lg"
            style={{
              width: compact ? 54 : 74,
              height: compact ? 54 : 74,
            }}
            referrerPolicy="no-referrer"
          />

          {/* Tiny Style Badge on Ring Edge */}
          <div
            className="absolute -bottom-1 right-1 w-5 h-5 rounded-full bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center shadow"
            title={styleMeta.name}
          >
            {styleId === 'cryo-snowfall' ? (
              <Snowflake className="w-3 h-3 text-sky-300" />
            ) : styleId === 'prism-wave' ? (
              <Sparkles className="w-3 h-3 text-pink-300" />
            ) : (
              <Zap className="w-3 h-3" style={{ color: styleMeta.primaryColor }} />
            )}
          </div>
        </div>

        {/* Track Title + Charging-Style Audio Telemetry + Transport */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[10px] font-bold uppercase tracking-wider truncate"
              style={{ color: styleMeta.secondaryColor }}
            >
              {styleMeta.shortName} · {isPlaying ? 'Audio Surge' : 'Standby'}
            </span>
            <span className="text-[10px] font-mono text-white/65 tabular-nums whitespace-nowrap shrink-0">
              {activeTrack.bpm || 112} BPM
            </span>
          </div>

          <div>
            <div className={`${compact ? 'text-[13px]' : 'text-[15px]'} font-bold text-white truncate`}>
              {activeTrack.title}
            </div>
            <div className="text-[11.5px] text-white/70 truncate">
              {activeTrack.artist} · {activeTrack.album}
            </div>
          </div>

          <div className="flex items-center gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={onPrevTrack}
              aria-label="Previous Track"
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/90 transition-colors shrink-0"
            >
              <SkipBack className="w-3.5 h-3.5 fill-current" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-9 h-9 rounded-full bg-white text-slate-950 flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-transform shrink-0"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onNextTrack}
              aria-label="Next Track"
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/90 transition-colors shrink-0"
            >
              <SkipForward className="w-3.5 h-3.5 fill-current" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive 5 Charger-Animation Music Style Switcher */}
      {onChangeStyle && (
        <div className="relative z-10 grid grid-cols-5 gap-1">
          {CHARGING_ANIMATION_STYLES.map((preset) => {
            const active = preset.id === styleId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangeStyle(preset.id)}
                title={preset.tagline}
                className={`py-1 px-1.5 rounded-lg text-[10px] font-semibold whitespace-nowrap truncate border transition-colors ${
                  active
                    ? 'bg-white text-slate-950 border-white shadow-sm'
                    : 'bg-white/8 hover:bg-white/15 border-white/12 text-white/75'
                }`}
              >
                {preset.shortName}
              </button>
            );
          })}
        </div>
      )}

      {/* Elastic Scrubber */}
      <div className="relative z-10">
        <ElasticScrubber
          currentTime={currentTime}
          duration={durationSec}
          onSeek={onSeek}
          leftLabel={fmtTime(currentTime)}
          rightLabel={fmtTime(durationSec)}
          compact={compact}
        />
      </div>

      {/* Recent Track Queue (full home screen widget mode) */}
      {!compact && recentTracks.length > 1 && onSelectTrack && (
        <div className="relative z-10 flex items-center gap-1.5 overflow-x-auto soundbeats-scroll pt-0.5">
          {recentTracks.slice(0, 5).map((item) => {
            const current = item.id === activeTrack.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTrack(item)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors border ${
                  current
                    ? 'bg-emerald-400/25 border-emerald-300/45 text-emerald-100'
                    : 'bg-white/8 border-white/12 text-white/75 hover:bg-white/16 hover:text-white'
                }`}
              >
                {item.title}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
