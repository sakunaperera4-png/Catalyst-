import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { ZEN_ANIMATIONS, hexToRgba, type ZenAnimationId } from '../data/zenMagicData';
import {
  drawProceduralZenAnimation,
  getZen1000AnimationById,
  type Zen1000AnimationDef,
} from '../data/zenAnimations1000';

interface ZenAnimationStageProps {
  animationId: ZenAnimationId | string;
  color: string;
  running?: boolean;
  size?: number;
}

const ProceduralZenCanvas: React.FC<{
  def: Zen1000AnimationDef;
  size: number;
  running: boolean;
}> = ({ def, size, running }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    const start = performance.now();

    const frame = (now: number) => {
      if (!document.hidden) {
        const elapsed = ((now - start) / 1000) * (running ? 1.35 : 0.85);
        drawProceduralZenAnimation(ctx, def, elapsed, size, size);
      }
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [def, size, running]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="pointer-events-none absolute inset-0 m-auto"
      aria-hidden="true"
    />
  );
};

/**
 * Pure SVG + Framer Motion GPU-accelerated renderer for all 100 Zen & Samurai animations.
 * Uses tailored archetypes plus deterministic hue/speed/geometry variation per ID so
 * every one of the 100 animation presets renders a distinct living visual.
 */
export const ZenAnimationStage: React.FC<ZenAnimationStageProps> = ({
  animationId,
  color,
  running = false,
  size = 152,
}) => {
  const proceduralDef =
    typeof animationId === 'string' && animationId.startsWith('z1000-')
      ? getZen1000AnimationById(animationId)
      : undefined;

  if (proceduralDef) {
    return <ProceduralZenCanvas def={proceduralDef} size={size} running={running} />;
  }

  const idx = Math.max(0, ZEN_ANIMATIONS.findIndex((a) => a.id === animationId));
  const meta = ZEN_ANIMATIONS[idx] || ZEN_ANIMATIONS[0];
  const speed = (running ? 0.65 : 1) * (0.8 + (idx % 5) * 0.14);
  const soft = hexToRgba(color, 0.34);
  const bright = hexToRgba(color, 0.82);
  const secondary = idx % 3 === 0 ? '#f8fafc' : idx % 3 === 1 ? '#fb7185' : '#fbbf24';
  const secSoft = hexToRgba(secondary, 0.45);
  const count = 4 + (idx % 7);

  const arch =
    meta.archetype ||
    (animationId.includes('lotus') || animationId.includes('sakura') || animationId.includes('petal')
      ? 'petals'
      : animationId.includes('ripple') || animationId.includes('wave')
      ? 'ripples'
      : animationId.includes('orbit') || animationId.includes('star')
      ? 'orbits'
      : animationId.includes('mandala') || animationId.includes('crystal')
      ? 'mandala'
      : animationId.includes('lantern') || animationId.includes('firefly')
      ? 'lanterns'
      : animationId.includes('bamboo')
      ? 'bamboo'
      : animationId.includes('rain')
      ? 'rain'
      : 'spiral');

  return (
    <div
      style={{ width: size, height: size }}
      className="pointer-events-none absolute inset-0 m-auto flex items-center justify-center"
      aria-hidden="true"
    >
      {arch === 'spiral' && (
        <motion.svg
          viewBox="0 0 120 120"
          className="w-full h-full opacity-75"
          animate={{ rotate: idx % 2 === 0 ? 360 : -360 }}
          transition={{ duration: 24 * speed, repeat: Infinity, ease: 'linear' }}
        >
          {Array.from({ length: 4 + (idx % 3) }).map((_, i) => {
            const r = 12 + i * 10;
            return (
              <circle
                key={i}
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke={i % 2 === 0 ? bright : secSoft}
                strokeWidth={1.6 - i * 0.12}
                strokeDasharray={`${14 + (idx % 12)} ${8 + (i * 3)}`}
                strokeLinecap="round"
              />
            );
          })}
        </motion.svg>
      )}

      {arch === 'petals' && (
        <motion.svg
          viewBox="0 0 120 120"
          className="w-full h-full opacity-78"
          animate={{ rotate: 360, scale: [0.92, 1.08, 0.92] }}
          transition={{
            rotate: { duration: 42 * speed, repeat: Infinity, ease: 'linear' },
            scale: { duration: 5.4 * speed, repeat: Infinity, ease: 'easeInOut' },
          }}
        >
          {Array.from({ length: 5 + (idx % 6) }).map((_, i, arr) => (
            <ellipse
              key={i}
              cx="60"
              cy="32"
              rx={7 + (idx % 5)}
              ry={22 + (idx % 6)}
              fill={hexToRgba(i % 2 === 0 ? color : secondary, 0.14)}
              stroke={i % 2 === 0 ? bright : secSoft}
              strokeWidth="1.1"
              transform={`rotate(${(360 / arr.length) * i} 60 60)`}
            />
          ))}
        </motion.svg>
      )}

      {arch === 'ripples' && (
        <div className="relative w-full h-full flex items-center justify-center">
          {Array.from({ length: 3 + (idx % 3) }).map((_, i, arr) => (
            <motion.span
              key={i}
              className="absolute rounded-full"
              style={{ border: `1.5px solid ${i % 2 === 0 ? bright : secSoft}` }}
              initial={{ width: 20, height: 20, opacity: 0.8 }}
              animate={{ width: size, height: size, opacity: 0 }}
              transition={{
                duration: 4.2 * speed,
                delay: (i * 4.2 * speed) / arr.length,
                repeat: Infinity,
                ease: 'easeOut',
              }}
            />
          ))}
        </div>
      )}

      {arch === 'orbits' && (
        <motion.svg
          viewBox="0 0 120 120"
          className="w-full h-full"
          animate={{ rotate: idx % 2 === 0 ? 360 : -360 }}
          transition={{ duration: 20 * speed, repeat: Infinity, ease: 'linear' }}
        >
          <circle cx="60" cy="60" r="32" fill="none" stroke={soft} strokeDasharray="3 6" />
          <circle cx="60" cy="60" r="46" fill="none" stroke={secSoft} strokeDasharray="2 7" />
          {Array.from({ length: count }).map((_, i) => {
            const ang = (360 / count) * i;
            return (
              <circle
                key={i}
                cx="60"
                cy={i % 2 === 0 ? 28 : 14}
                r={i % 2 === 0 ? 2.8 : 2.1}
                fill={i % 2 === 0 ? color : secondary}
                transform={`rotate(${ang} 60 60)`}
              />
            );
          })}
        </motion.svg>
      )}

      {arch === 'mandala' && (
        <motion.svg
          viewBox="0 0 120 120"
          className="w-full h-full opacity-75"
          animate={{ rotate: idx % 2 === 0 ? -360 : 360 }}
          transition={{ duration: 38 * speed, repeat: Infinity, ease: 'linear' }}
        >
          {Array.from({ length: 6 + (idx % 7) }).map((_, i, arr) => (
            <polygon
              key={i}
              points="60,10 69,60 60,110 51,60"
              fill="none"
              stroke={i % 2 === 0 ? bright : secSoft}
              strokeWidth="0.95"
              transform={`rotate(${(180 / arr.length) * i} 60 60)`}
            />
          ))}
          <circle cx="60" cy="60" r="24" fill={hexToRgba(color, 0.12)} stroke={color} strokeWidth="1.2" />
        </motion.svg>
      )}

      {arch === 'slash' && (
        /* Enso Brushstroke / Katana Moon Arc */
        <motion.svg
          viewBox="0 0 120 120"
          className="w-full h-full"
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 16 * speed, repeat: Infinity, ease: 'linear' }}
        >
          <path
            d="M60 12 A48 48 0 1 1 18 82"
            fill="none"
            stroke={bright}
            strokeWidth={3.8 + (idx % 3)}
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 10px ${color})` }}
          />
          <path
            d="M22 92 Q60 32 102 28"
            fill="none"
            stroke={secSoft}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </motion.svg>
      )}

      {arch === 'torii' && (
        /* Minimalist Japanese Torii Gate Silhouette with Mist Halo */
        <motion.svg
          viewBox="0 0 120 120"
          className="w-full h-full opacity-80"
          animate={{ scale: [0.96, 1.04, 0.96] }}
          transition={{ duration: 5.5 * speed, repeat: Infinity, ease: 'easeInOut' }}
        >
          <circle cx="60" cy="54" r="34" fill={hexToRgba(color, 0.14)} stroke={soft} strokeWidth="1.2" />
          <path d="M22 36 Q60 28 98 36" stroke={bright} strokeWidth="4.2" fill="none" strokeLinecap="round" />
          <line x1="28" y1="48" x2="92" y2="48" stroke={bright} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="40" y1="36" x2="36" y2="96" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="80" y1="36" x2="84" y2="96" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M20 96 Q60 88 100 96" stroke={secSoft} strokeWidth="1.4" fill="none" strokeDasharray="4 4" />
        </motion.svg>
      )}

      {arch === 'lanterns' && (
        <div className="relative w-full h-full overflow-hidden rounded-full">
          {Array.from({ length: 6 + (idx % 4) }).map((_, i) => (
            <motion.span
              key={i}
              style={{
                left: `${12 + (i * 13) % 76}%`,
                background: i % 2 === 0 ? color : '#fde68a',
                boxShadow: `0 0 14px ${color}`,
              }}
              className="absolute w-3 h-4 rounded-md opacity-80"
              initial={{ bottom: -14 }}
              animate={{ bottom: '112%', x: [0, i % 2 === 0 ? 8 : -8, 0], opacity: [0, 0.9, 0] }}
              transition={{
                duration: (4.4 + (i % 4) * 0.9) * speed,
                delay: i * 0.55,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>
      )}

      {arch === 'waves' && (
        <svg viewBox="0 0 120 120" className="w-full h-full opacity-75">
          {Array.from({ length: 3 + (idx % 2) }).map((_, i) => (
            <motion.path
              key={i}
              d={`M6 ${44 + i * 16} Q34 ${24 + i * 14} 60 ${44 + i * 16} T114 ${44 + i * 16}`}
              fill="none"
              stroke={i % 2 === 0 ? bright : secSoft}
              strokeWidth="2"
              strokeLinecap="round"
              animate={{
                d: [
                  `M6 ${44 + i * 16} Q34 ${24 + i * 14} 60 ${44 + i * 16} T114 ${44 + i * 16}`,
                  `M6 ${44 + i * 16} Q34 ${68 + i * 12} 60 ${44 + i * 16} T114 ${44 + i * 16}`,
                  `M6 ${44 + i * 16} Q34 ${24 + i * 14} 60 ${44 + i * 16} T114 ${44 + i * 16}`,
                ],
              }}
              transition={{ duration: (3.6 + i * 0.9) * speed, repeat: Infinity, ease: 'easeInOut' }}
            />
          ))}
        </svg>
      )}

      {arch === 'eclipse' && (
        <motion.div
          animate={{ rotate: 360, scale: [0.94, 1.08, 0.94] }}
          transition={{
            rotate: { duration: 18 * speed, repeat: Infinity, ease: 'linear' },
            scale: { duration: 4.8 * speed, repeat: Infinity, ease: 'easeInOut' },
          }}
          className="w-[82%] h-[82%] rounded-full"
          style={{
            background: `conic-gradient(from ${idx * 25}deg, transparent, ${bright}, transparent 42%, ${secSoft}, transparent 78%, ${soft})`,
            boxShadow: `0 0 36px ${hexToRgba(color, 0.42)}`,
            filter: 'blur(3px)',
          }}
        />
      )}

      {arch === 'bamboo' && (
        <motion.svg
          viewBox="0 0 120 120"
          className="w-full h-full opacity-78"
          animate={{ rotate: [-7, 7, -7] }}
          style={{ transformOrigin: '60px 108px' }}
          transition={{ duration: 4.8 * speed, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path d="M48 106 V16" stroke={bright} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M72 106 V28" stroke={soft} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M48 48 Q34 40 28 47 Q38 53 48 48 Z" fill={color} />
          <path d="M72 60 Q86 52 92 59 Q82 65 72 60 Z" fill={secondary} opacity="0.8" />
        </motion.svg>
      )}

      {arch === 'rain' && (
        <div className="relative w-full h-full overflow-hidden rounded-full opacity-75">
          {Array.from({ length: 10 }).map((_, i) => (
            <motion.span
              key={i}
              style={{
                left: `${10 + i * 9}%`,
                background: `linear-gradient(transparent, ${i % 3 === 0 ? secondary : color})`,
              }}
              className="absolute w-[1.8px] h-7 rounded-full"
              initial={{ top: -28 }}
              animate={{ top: '115%' }}
              transition={{
                duration: (1.4 + (i % 4) * 0.4) * speed,
                delay: i * 0.2,
                repeat: Infinity,
                ease: 'linear',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};
