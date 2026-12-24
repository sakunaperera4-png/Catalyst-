import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Flame, Snowflake, Sparkles, Zap } from 'lucide-react';
import {
  CHARGING_ANIMATION_STYLES,
  DEFAULT_CHARGING_CONFIG,
  type ChargingAnimationConfig,
  type ChargingAnimationStyle,
  type ChargingDurationSec,
} from '../data/osEffects';

interface SamsungChargingOverlayProps {
  open: boolean;
  batteryPct: number;
  config?: ChargingAnimationConfig;
  onChangeConfig?: (patch: Partial<ChargingAnimationConfig>) => void;
  wattageLabel?: string;
  onDismiss: () => void;
}

interface ChargeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  colorIdx: number;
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

function fmtCountdown(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const SamsungChargingOverlay: React.FC<SamsungChargingOverlayProps> = ({
  open,
  batteryPct,
  config = DEFAULT_CHARGING_CONFIG,
  onChangeConfig,
  wattageLabel,
  onDismiss,
}) => {
  const activeStyle: ChargingAnimationStyle = config.style || 'plasma-vortex';
  const durationSec: ChargingDurationSec = config.durationSec ?? 60;
  const [secondsLeft, setSecondsLeft] = useState<number>(durationSec);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<ChargeParticle[]>([]);

  const styleMeta = useMemo(
    () =>
      CHARGING_ANIMATION_STYLES.find((s) => s.id === activeStyle) ||
      CHARGING_ANIMATION_STYLES[0],
    [activeStyle]
  );

  // Reset countdown whenever overlay opens or duration changes
  useEffect(() => {
    if (!open) return;
    setSecondsLeft(durationSec);
  }, [open, durationSec]);

  // Auto-dismiss countdown + Escape key handler
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onDismiss]);

  useEffect(() => {
    if (!open || durationSec === 0) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          onDismiss();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [open, durationSec, onDismiss]);

  // Fullscreen Bottom Single-Point Charging Stream Canvas
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const count = activeStyle === 'cryo-snowfall' ? 78 : 64;
    particlesRef.current = Array.from({ length: count }, (_, idx) => ({
      x: 0.5 + (Math.random() - 0.5) * 0.02,
      y: 0.45 + Math.random() * 0.57,
      vx: (Math.random() - 0.5) * 0.0024,
      vy: 0.0032 + Math.random() * 0.0044,
      r: Math.random(),
      alpha: 0.45 + Math.random() * 0.52,
      phase: Math.random() * Math.PI * 2,
      colorIdx: idx,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(320, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(240, Math.floor(window.innerHeight * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const rgb1 = hexToRgb(styleMeta.primaryColor);
    const rgb2 = hexToRgb(styleMeta.secondaryColor);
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
      if (now - lastDraw < 26) return;
      lastDraw = now;

      const t = (now - startTime) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Single-point bottom USB-C emitter halo
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.8);
      const portRadius = Math.min(w, h) * (0.1 + pulse * 0.035);
      const portGrad = ctx.createRadialGradient(w * 0.5, h, 4, w * 0.5, h, portRadius * 1.9);
      portGrad.addColorStop(0, `rgba(255, 255, 255, ${0.72 + pulse * 0.22})`);
      portGrad.addColorStop(0.35, `rgba(${rgb1[0]}, ${rgb1[1]}, ${rgb1[2]}, 0.58)`);
      portGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = portGrad;
      ctx.beginPath();
      ctx.arc(w * 0.5, h, portRadius * 1.9, Math.PI, Math.PI * 2);
      ctx.fill();

      for (const p of particlesRef.current) {
        const travelUp = Math.max(0, 1 - p.y);
        const speedMult = activeStyle === 'emerald-surge' ? 1.45 : activeStyle === 'cryo-snowfall' ? 0.92 : 1.15;
        p.y -= p.vy * speedMult;
        p.x +=
          p.vx * (0.5 + travelUp * 1.45) +
          Math.sin(t * 2.1 + p.phase) * (activeStyle === 'cryo-snowfall' ? 0.0005 : 0.00028);

        // Respawn strictly at one single point at bottom-center (0.5, 1.01)
        if (p.y < 0.34 || p.x < 0.12 || p.x > 0.88) {
          p.y = 1.01 + Math.random() * 0.04;
          p.x = 0.5 + (Math.random() - 0.5) * 0.015;
          p.vx = (Math.random() - 0.5) * 0.0022;
          p.vy = 0.0032 + Math.random() * 0.0044;
        }

        const cx = p.x * w;
        const cy = p.y * h;
        const fade = Math.min(1, Math.max(0, (p.y - 0.34) / 0.22));
        const [r, g, b] =
          activeStyle === 'prism-wave'
            ? prismPalette[p.colorIdx % prismPalette.length]
            : p.colorIdx % 2 === 0
            ? rgb1
            : rgb2;

        const baseSize =
          activeStyle === 'cryo-snowfall'
            ? (4.2 + p.r * 7.5)
            : activeStyle === 'emerald-surge'
            ? (2.4 + p.r * 4.8)
            : (3 + p.r * 5.8);

        if (activeStyle === 'emerald-surge') {
          // Elongated high-speed upward charge streak
          const len = baseSize * 3.8;
          const streakGrad = ctx.createLinearGradient(cx, cy - len, cx, cy + len);
          streakGrad.addColorStop(0, `rgba(255, 255, 255, ${p.alpha * fade})`);
          streakGrad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${p.alpha * 0.8 * fade})`);
          streakGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.strokeStyle = streakGrad;
          ctx.lineWidth = baseSize * 0.72;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx, cy - len * 0.4);
          ctx.lineTo(cx, cy + len * 0.6);
          ctx.stroke();
        } else {
          const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseSize * 1.6);
          grad.addColorStop(0, `rgba(255, 255, 255, ${p.alpha * fade})`);
          grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${p.alpha * 0.76 * fade})`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, baseSize * 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [open, activeStyle, styleMeta.primaryColor, styleMeta.secondaryColor]);

  const pct = Math.max(1, Math.min(100, batteryPct));
  const ringCircumference = 2 * Math.PI * 108;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          onClick={onDismiss}
          role="dialog"
          aria-label="Fast Charging Animations"
          className="fixed inset-0 z-[95] bg-black/95 flex flex-col items-center justify-center overflow-hidden select-none cursor-pointer"
        >
          {/* Ambient Style-Matched Radial Backdrop */}
          <div
            className="pointer-events-none absolute inset-0 transition-colors duration-500"
            style={{
              background:
                activeStyle === 'prism-wave'
                  ? 'radial-gradient(circle at 50% 50%, rgba(244,114,182,0.24) 0%, rgba(56,189,248,0.16) 28%, rgba(0,0,0,0.98) 68%)'
                  : `radial-gradient(circle at 50% 52%, ${styleMeta.primaryColor}40 0%, ${styleMeta.secondaryColor}14 30%, rgba(0,0,0,0.98) 68%)`,
            }}
          />

          {/* Bottom One-Place Rising Charging Particle Canvas */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full"
          />

          {/* Pure Display Status Readout (zero buttons — configure in Settings) */}
          <div className="pointer-events-none relative z-20 w-full max-w-2xl px-4 pt-6 flex items-center justify-center text-[11.5px] font-medium text-white/65 tracking-wide">
            <span className="tabular-nums">
              {styleMeta.name}
              {durationSec === 0 ? ' · Until Dismissed' : ` · ${fmtCountdown(secondsLeft)}`}
            </span>
          </div>

          {/* Center Charging Stage — 5 Distinct Animations */}
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4">
            <motion.div
              key={activeStyle}
              initial={{ scale: 0.84, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="relative w-60 h-60 sm:w-72 sm:h-72 flex items-center justify-center"
            >
              {/* 1. PLASMA VORTEX */}
              {activeStyle === 'plasma-vortex' && (
                <>
                  <div
                    className="samsung-ring-glow absolute inset-0 rounded-full border-[5px] border-purple-500/90"
                    style={{
                      boxShadow:
                        '0 0 44px rgba(168,85,247,0.85), inset 0 0 28px rgba(147,51,234,0.6)',
                    }}
                  />
                  <div
                    className="absolute inset-3 rounded-full border-[3px] border-fuchsia-400/75"
                    style={{ boxShadow: 'inset 0 0 20px rgba(232,121,249,0.55)' }}
                  />
                </>
              )}

              {/* 2. EMERALD HYPER-CHARGE */}
              {activeStyle === 'emerald-surge' && (
                <>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 rounded-full border-[5px] border-dashed border-emerald-400/90"
                    style={{ boxShadow: '0 0 36px rgba(16,185,129,0.75)' }}
                  />
                  <motion.div
                    animate={{ rotate: -360 }}
                    transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-3.5 rounded-full border-[3px] border-dotted border-sky-400/80"
                  />
                  <svg
                    viewBox="0 0 240 240"
                    className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                  >
                    <circle
                      cx="120"
                      cy="120"
                      r="108"
                      fill="none"
                      stroke="rgba(16,185,129,0.18)"
                      strokeWidth="6"
                    />
                    <circle
                      cx="120"
                      cy="120"
                      r="108"
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringCircumference * (1 - pct / 100)}
                    />
                  </svg>
                </>
              )}

              {/* 3. CRYO SNOW-ORBITAL */}
              {activeStyle === 'cryo-snowfall' && (
                <>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 rounded-full border-[4px] border-sky-200/85"
                    style={{
                      boxShadow:
                        '0 0 42px rgba(125,211,252,0.85), inset 0 0 28px rgba(255,255,255,0.45)',
                    }}
                  />
                  <motion.div
                    animate={{ scale: [0.96, 1.04, 0.96], opacity: [0.55, 0.9, 0.55] }}
                    transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute inset-4 rounded-full border-2 border-white/60 bg-sky-300/10 backdrop-blur-sm"
                  />
                </>
              )}

              {/* 4. SOLAR MAG-PULSE */}
              {activeStyle === 'solar-ripple' && (
                <>
                  {[0, 0.65, 1.3].map((delay) => (
                    <motion.div
                      key={delay}
                      initial={{ scale: 0.78, opacity: 0.85 }}
                      animate={{ scale: 1.34, opacity: 0 }}
                      transition={{
                        duration: 2.1,
                        delay,
                        repeat: Infinity,
                        ease: 'easeOut',
                      }}
                      className="absolute inset-2 rounded-full border-[3px] border-amber-400"
                      style={{ boxShadow: '0 0 28px rgba(245,158,11,0.75)' }}
                    />
                  ))}
                  <div
                    className="absolute inset-3 rounded-full border-[4px] border-amber-300/90"
                    style={{ boxShadow: '0 0 36px rgba(251,191,36,0.75)' }}
                  />
                </>
              )}

              {/* 5. IRIDESCENT FLUID WAVE */}
              {activeStyle === 'prism-wave' && (
                <div className="absolute inset-2 rounded-full overflow-hidden border-[3px] border-white/55 shadow-[0_0_46px_rgba(244,114,182,0.65)] bg-slate-950/75">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                    className="absolute -inset-6 opacity-80"
                    style={{
                      top: `${100 - pct}%`,
                      background:
                        'conic-gradient(from 0deg, #f472b6, #a855f7, #38bdf8, #6ee7b7, #fde047, #f472b6)',
                      borderRadius: '42%',
                    }}
                  />
                  <div className="absolute inset-2 rounded-full bg-black/45 backdrop-blur-md" />
                </div>
              )}

              {/* Center Readout */}
              <div className="relative z-10 flex flex-col items-center text-center px-4">
                {activeStyle === 'cryo-snowfall' ? (
                  <Snowflake className="w-7 h-7 text-sky-200 mb-1" />
                ) : activeStyle === 'prism-wave' ? (
                  <Sparkles className="w-7 h-7 text-pink-200 mb-1" />
                ) : activeStyle === 'solar-ripple' ? (
                  <Flame className="w-7 h-7 text-amber-300 mb-1" />
                ) : (
                  <Zap
                    className="w-7 h-7 mb-1"
                    style={{ color: styleMeta.secondaryColor, fill: styleMeta.secondaryColor }}
                  />
                )}
                <div className="text-5xl sm:text-6xl font-display font-semibold text-white tracking-tight tabular-nums">
                  {pct}%
                </div>
                <div
                  className="mt-1.5 text-[10px] font-bold tracking-[0.2em] uppercase"
                  style={{ color: styleMeta.secondaryColor }}
                >
                  {wattageLabel || styleMeta.wattageLabel}
                </div>
              </div>
            </motion.div>
          </div>

          {/* Clean Hint Footer (no buttons on charging screen) */}
          <div className="pointer-events-none relative z-20 w-full max-w-2xl px-4 pb-6 flex flex-col items-center gap-1">
            <div className="text-[11px] text-white/45">
              Tap anywhere or press Esc to close · Customize style &amp; timer in Settings
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
