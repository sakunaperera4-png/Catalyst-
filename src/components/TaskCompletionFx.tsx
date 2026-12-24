import React, { useMemo } from 'react';
import { motion } from 'motion/react';

export type TaskAnimStyle =
  | 'starburst'
  | 'lotus'
  | 'aurora'
  | 'confetti'
  | 'diamond'
  | 'fireflies'
  | 'sonic'
  | 'comet'
  | 'prism'
  | 'lantern';

export const TASK_ANIM_STYLES: TaskAnimStyle[] = [
  'starburst',
  'lotus',
  'aurora',
  'confetti',
  'diamond',
  'fireflies',
  'sonic',
  'comet',
  'prism',
  'lantern',
];

export const TASK_ANIM_LABELS: Record<TaskAnimStyle, string> = {
  starburst: 'Starburst',
  lotus: 'Lotus Bloom',
  aurora: 'Aurora Wave',
  confetti: 'Confetti Ember',
  diamond: 'Diamond Flash',
  fireflies: 'Fireflies',
  sonic: 'Sonic Ripple',
  comet: 'Comet Arc',
  prism: 'Hex Prism',
  lantern: 'Lantern Glow',
};

const CONFETTI_COLORS = [
  '#34d399',
  '#38bdf8',
  '#facc15',
  '#f472b6',
  '#a78bfa',
  '#fb923c',
  '#2dd4bf',
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Deterministically assigns one of 10 unique completion animations to each task.
 */
export function getTaskAnimStyle(taskId: string, seedIndex = 0): TaskAnimStyle {
  const idx = (hashString(taskId || 'task') + seedIndex) % TASK_ANIM_STYLES.length;
  return TASK_ANIM_STYLES[idx];
}

interface TaskCompletionBurstProps {
  taskId: string;
  taskIndex?: number;
  color: string;
  size?: number;
  className?: string;
}

/**
 * Renders a GPU-accelerated, non-blocking unique completion burst for an individual task.
 */
export const TaskCompletionBurst: React.FC<TaskCompletionBurstProps> = ({
  taskId,
  taskIndex = 0,
  color,
  size = 110,
  className = '',
}) => {
  const style = useMemo(() => getTaskAnimStyle(taskId, taskIndex), [taskId, taskIndex]);
  const r = size / 2;

  return (
    <div
      className={`pointer-events-none select-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-40 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {style === 'starburst' && (
        <>
          {Array.from({ length: 10 }).map((_, i) => {
            const ang = (i * 36 * Math.PI) / 180;
            const dist = r * 0.88;
            return (
              <motion.span
                key={i}
                initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                animate={{
                  x: Math.cos(ang) * dist,
                  y: Math.sin(ang) * dist,
                  scale: [1.2, 0.2],
                  opacity: [1, 0],
                }}
                transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1], delay: (i % 2) * 0.04 }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-1 rounded-full"
                style={{
                  backgroundColor: i % 2 === 0 ? color : '#fef08a',
                  boxShadow: `0 0 10px ${color}`,
                  rotate: `${i * 36}deg`,
                }}
              />
            );
          })}
          <motion.span
            initial={{ scale: 0.2, opacity: 0.9 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="absolute inset-4 rounded-full border-2"
            style={{ borderColor: color }}
          />
        </>
      )}

      {style === 'lotus' && (
        <>
          {Array.from({ length: 8 }).map((_, i) => {
            const ang = i * 45;
            return (
              <motion.span
                key={i}
                initial={{ scale: 0, rotate: ang - 20, opacity: 0.95 }}
                animate={{ scale: [0.2, 1.15, 0.9], rotate: ang + 18, opacity: [0.95, 0.7, 0] }}
                transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 origin-bottom rounded-full"
                style={{
                  width: size * 0.17,
                  height: size * 0.42,
                  marginTop: -size * 0.21,
                  background: `linear-gradient(to top, ${color}, #ffffffcc)`,
                  boxShadow: `0 0 12px ${color}`,
                }}
              />
            );
          })}
        </>
      )}

      {style === 'aurora' && (
        <>
          {[0, 0.12, 0.24].map((delay, i) => (
            <motion.span
              key={i}
              initial={{ scale: 0.25, opacity: 0.9, rotate: i * 40 }}
              animate={{ scale: 2.0 + i * 0.3, opacity: 0, rotate: i * 40 + 110 }}
              transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-3 rounded-full border-[2.5px]"
              style={{
                borderColor: i === 1 ? '#38bdf8' : i === 2 ? '#e879f9' : color,
                boxShadow: `0 0 14px ${color}`,
              }}
            />
          ))}
        </>
      )}

      {style === 'confetti' && (
        <>
          {Array.from({ length: 14 }).map((_, i) => {
            const ang = (i * (360 / 14) * Math.PI) / 180;
            const dist = r * (0.65 + (i % 3) * 0.18);
            const c = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
            return (
              <motion.span
                key={i}
                initial={{ x: 0, y: 0, scale: 0.6, opacity: 1, rotate: 0 }}
                animate={{
                  x: Math.cos(ang) * dist,
                  y: Math.sin(ang) * dist + 14,
                  scale: [1.1, 0.5],
                  opacity: [1, 0.9, 0],
                  rotate: (i % 2 === 0 ? 1 : -1) * 260,
                }}
                transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 ${
                  i % 3 === 0 ? 'w-2 h-2 rounded-full' : 'w-2.5 h-1.5 rounded-[2px]'
                }`}
                style={{ backgroundColor: c }}
              />
            );
          })}
        </>
      )}

      {style === 'diamond' && (
        <>
          <motion.span
            initial={{ scale: 0.2, rotate: 45, opacity: 1 }}
            animate={{ scale: 1.75, rotate: 135, opacity: 0 }}
            transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-6 border-2"
            style={{ borderColor: '#ffffff', boxShadow: `0 0 18px ${color}` }}
          />
          <motion.span
            initial={{ scale: 0.3, rotate: 0, opacity: 0.95 }}
            animate={{ scale: 1.5, rotate: 45, opacity: 0 }}
            transition={{ duration: 0.68, delay: 0.06, ease: 'easeOut' }}
            className="absolute inset-7 border-2"
            style={{ borderColor: color }}
          />
          {[0, 90].map((deg) => (
            <motion.span
              key={deg}
              initial={{ scaleX: 0.1, opacity: 1 }}
              animate={{ scaleX: 1.4, opacity: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full"
              style={{
                rotate: `${deg}deg`,
                background: `linear-gradient(90deg, transparent, ${color}, #ffffff, ${color}, transparent)`,
              }}
            />
          ))}
        </>
      )}

      {style === 'fireflies' && (
        <>
          {Array.from({ length: 8 }).map((_, i) => {
            const ang = (i * 45 * Math.PI) / 180;
            const ang2 = ang + 0.9;
            return (
              <motion.span
                key={i}
                initial={{ x: 0, y: 0, opacity: 1, scale: 0.5 }}
                animate={{
                  x: [0, Math.cos(ang) * r * 0.55, Math.cos(ang2) * r * 0.95],
                  y: [0, Math.sin(ang) * r * 0.55, Math.sin(ang2) * r * 0.95],
                  opacity: [1, 1, 0],
                  scale: [0.6, 1.35, 0.2],
                }}
                transition={{ duration: 0.98, ease: 'easeOut', delay: i * 0.025 }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full"
                style={{
                  backgroundColor: i % 2 === 0 ? '#fef08a' : color,
                  boxShadow: `0 0 10px ${i % 2 === 0 ? '#facc15' : color}`,
                }}
              />
            );
          })}
        </>
      )}

      {style === 'sonic' && (
        <>
          {[0, 0.14, 0.28, 0.4].map((delay, i) => (
            <motion.span
              key={i}
              initial={{ scale: 0.15, opacity: 0.85 }}
              animate={{ scale: 2.15, opacity: 0 }}
              transition={{ duration: 0.78, delay, ease: 'easeOut' }}
              className="absolute inset-5 rounded-full border"
              style={{ borderColor: i % 2 === 0 ? color : '#ffffffcc' }}
            />
          ))}
        </>
      )}

      {style === 'comet' && (
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          {[0, 180].map((rot, idx) => (
            <motion.path
              key={idx}
              d="M 50 12 A 38 38 0 0 1 88 50"
              fill="none"
              stroke={idx === 0 ? color : '#fde047'}
              strokeWidth="4"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 1, rotate: rot }}
              animate={{ pathLength: 1, opacity: [1, 0.9, 0], rotate: rot + 140 }}
              transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
              style={{
                transformOrigin: '50px 50px',
                filter: `drop-shadow(0 0 8px ${color})`,
              }}
            />
          ))}
        </svg>
      )}

      {style === 'prism' && (
        <>
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
            <motion.polygon
              points="50,12 83,31 83,69 50,88 17,69 17,31"
              fill="none"
              stroke={color}
              strokeWidth="3"
              initial={{ scale: 0.2, rotate: 0, opacity: 1 }}
              animate={{ scale: 1.55, rotate: 60, opacity: 0 }}
              transition={{ duration: 0.82, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: '50px 50px', filter: `drop-shadow(0 0 10px ${color})` }}
            />
            <motion.polygon
              points="50,22 74,36 74,64 50,78 26,64 26,36"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.8"
              initial={{ scale: 0.35, rotate: 30, opacity: 0.9 }}
              animate={{ scale: 1.35, rotate: -30, opacity: 0 }}
              transition={{ duration: 0.72, delay: 0.06, ease: 'easeOut' }}
              style={{ transformOrigin: '50px 50px' }}
            />
          </svg>
        </>
      )}

      {style === 'lantern' && (
        <>
          <motion.span
            initial={{ scale: 0.3, opacity: 0.85 }}
            animate={{ scale: 1.65, opacity: 0 }}
            transition={{ duration: 0.85, ease: 'easeOut' }}
            className="absolute inset-4 rounded-full"
            style={{
              background: `radial-gradient(circle, ${color}bb 0%, ${color}22 58%, transparent 100%)`,
            }}
          />
          {Array.from({ length: 7 }).map((_, i) => (
            <motion.span
              key={i}
              initial={{ x: (i - 3) * 8, y: 8, opacity: 1, scale: 0.8 }}
              animate={{
                x: (i - 3) * 14 + (i % 2 === 0 ? 5 : -5),
                y: -r * 0.95 - (i % 3) * 8,
                opacity: [1, 0.85, 0],
                scale: [1, 0.65, 0.15],
              }}
              transition={{ duration: 0.95, delay: i * 0.04, ease: 'easeOut' }}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full"
              style={{
                backgroundColor: i % 2 === 0 ? '#fde68a' : color,
                boxShadow: `0 0 10px #fde68a`,
              }}
            />
          ))}
        </>
      )}
    </div>
  );
};

interface DayCompletePomodoroFxProps {
  activeColor: string;
  burstKey: number;
}

/**
 * Celebratory Day-Finished animation orbiting and radiating from the Zen Mode Pomodoro ring.
 */
export const DayCompletePomodoroFx: React.FC<DayCompletePomodoroFxProps> = ({
  activeColor,
  burstKey,
}) => {
  return (
    <div
      key={`day-complete-${burstKey}`}
      className="pointer-events-none select-none absolute -inset-7 rounded-full z-20"
      aria-hidden="true"
    >
      {/* Continuous radiant rotating aurora halo */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 0.9, scale: 1, rotate: 360 }}
        transition={{
          opacity: { duration: 0.45 },
          scale: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
          rotate: { duration: 9, repeat: Infinity, ease: 'linear' },
        }}
        className="absolute inset-1 rounded-full"
        style={{
          background: `conic-gradient(from 0deg, ${activeColor}, #facc15, #f472b6, #38bdf8, #34d399, ${activeColor})`,
          WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px))',
          mask: 'radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px))',
          filter: 'drop-shadow(0 0 14px rgba(250, 204, 21, 0.55))',
        }}
      />

      {/* Expanding golden celebration pulse wave */}
      <motion.span
        initial={{ scale: 0.78, opacity: 0.9 }}
        animate={{ scale: 1.38, opacity: 0 }}
        transition={{ duration: 1.4, ease: 'easeOut' }}
        className="absolute inset-4 rounded-full border-2 border-amber-300/90"
      />
      <motion.span
        initial={{ scale: 0.72, opacity: 0.85 }}
        animate={{ scale: 1.25, opacity: 0 }}
        transition={{ duration: 1.25, delay: 0.16, ease: 'easeOut' }}
        className="absolute inset-6 rounded-full border-2"
        style={{ borderColor: activeColor }}
      />

      {/* Radial celebratory star confetti burst */}
      {Array.from({ length: 18 }).map((_, i) => {
        const ang = (i * 20 * Math.PI) / 180;
        const inner = 88;
        const outer = 138 + (i % 3) * 14;
        const c = i % 3 === 0 ? '#fde047' : CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        return (
          <motion.span
            key={i}
            initial={{
              x: Math.cos(ang) * inner,
              y: Math.sin(ang) * inner,
              scale: 0.3,
              opacity: 1,
            }}
            animate={{
              x: Math.cos(ang) * outer,
              y: Math.sin(ang) * outer,
              scale: [1.35, 0.7, 0.1],
              opacity: [1, 0.95, 0],
            }}
            transition={{
              duration: 1.15,
              delay: (i % 3) * 0.08,
              ease: [0.16, 1, 0.3, 1],
            }}
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 ${
              i % 2 === 0 ? 'w-2.5 h-2.5 rounded-full' : 'w-3 h-1.5 rounded-[2px]'
            }`}
            style={{
              backgroundColor: c,
              boxShadow: `0 0 10px ${c}`,
              rotate: `${i * 20}deg`,
            }}
          />
        );
      })}

      {/* Gentle orbiting celebration sparkles */}
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-0"
      >
        {[0, 90, 180, 270].map((deg) => (
          <span
            key={deg}
            className="absolute left-1/2 top-1/2 w-2 h-2 -ml-1 -mt-1 rounded-full bg-amber-200"
            style={{
              transform: `rotate(${deg}deg) translateY(-122px)`,
              boxShadow: '0 0 10px #fde047, 0 0 18px #34d399',
            }}
          />
        ))}
      </motion.div>
    </div>
  );
};

/**
 * Pure liquid-gold shimmer burst played whenever a task is finished.
 */
export const GoldenTaskFinishedFx: React.FC<{ burstKey: number; size?: number }> = ({
  burstKey,
  size = 240,
}) => (
  <div
    key={`gold-task-${burstKey}`}
    style={{ width: size, height: size }}
    className="pointer-events-none select-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-40"
    aria-hidden="true"
  >
    <motion.span
      initial={{ scale: 0.25, opacity: 0.95 }}
      animate={{ scale: 1.45, opacity: 0 }}
      transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
      className="absolute inset-4 rounded-full border-[3px]"
      style={{
        borderColor: '#fde047',
        boxShadow: '0 0 24px rgba(250,204,21,0.85), inset 0 0 18px rgba(253,224,71,0.45)',
      }}
    />
    <motion.span
      initial={{ scale: 0.15, opacity: 0.85 }}
      animate={{ scale: 1.75, opacity: 0 }}
      transition={{ duration: 1.05, delay: 0.08, ease: 'easeOut' }}
      className="absolute inset-8 rounded-full border-2"
      style={{ borderColor: '#f59e0b' }}
    />
    {Array.from({ length: 12 }).map((_, i) => {
      const ang = (i * 30 * Math.PI) / 180;
      const dist = size * 0.48;
      return (
        <motion.span
          key={i}
          initial={{ x: 0, y: 0, scale: 0.5, opacity: 1 }}
          animate={{
            x: Math.cos(ang) * dist,
            y: Math.sin(ang) * dist,
            scale: [1.3, 0.2],
            opacity: [1, 0],
          }}
          transition={{ duration: 0.88, delay: (i % 2) * 0.04, ease: [0.16, 1, 0.3, 1] }}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            width: i % 2 === 0 ? 12 : 6,
            height: i % 2 === 0 ? 3 : 6,
            background: 'linear-gradient(90deg, #fef08a, #facc15, #d97706)',
            boxShadow: '0 0 12px #facc15',
            rotate: `${i * 30}deg`,
          }}
        />
      );
    })}
  </div>
);

/**
 * Grand liquid-gold crown & starburst animation around the Pomodoro ring when a Day is finished.
 */
export const GoldenDayFinishedFx: React.FC<{ burstKey: number }> = ({ burstKey }) => (
  <div
    key={`gold-day-${burstKey}`}
    className="pointer-events-none select-none absolute -inset-10 rounded-full z-30"
    aria-hidden="true"
  >
    <motion.div
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1, rotate: 360 }}
      transition={{
        opacity: { duration: 0.4 },
        scale: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
        rotate: { duration: 8, repeat: Infinity, ease: 'linear' },
      }}
      className="absolute inset-2 rounded-full"
      style={{
        background:
          'conic-gradient(from 0deg, #fef08a, #f59e0b, #fde047, #b45309, #fef9c3, #facc15, #fef08a)',
        WebkitMask:
          'radial-gradient(farthest-side, transparent calc(100% - 6px), #000 calc(100% - 5px))',
        mask: 'radial-gradient(farthest-side, transparent calc(100% - 6px), #000 calc(100% - 5px))',
        filter: 'drop-shadow(0 0 20px rgba(250,204,21,0.8))',
      }}
    />
    {[0, 0.14].map((delay, i) => (
      <motion.span
        key={i}
        initial={{ scale: 0.68, opacity: 0.95 }}
        animate={{ scale: 1.48 + i * 0.15, opacity: 0 }}
        transition={{ duration: 1.35, delay, ease: 'easeOut' }}
        className="absolute inset-4 rounded-full border-2 border-amber-300"
      />
    ))}
    {Array.from({ length: 20 }).map((_, i) => {
      const ang = (i * 18 * Math.PI) / 180;
      const dist = 148 + (i % 3) * 16;
      return (
        <motion.span
          key={i}
          initial={{ x: Math.cos(ang) * 90, y: Math.sin(ang) * 90, scale: 0.4, opacity: 1 }}
          animate={{
            x: Math.cos(ang) * dist,
            y: Math.sin(ang) * dist,
            scale: [1.4, 0.25],
            opacity: [1, 0],
          }}
          transition={{ duration: 1.25, delay: (i % 4) * 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full"
          style={{
            background: i % 2 === 0 ? '#fef08a' : '#f59e0b',
            boxShadow: '0 0 12px #facc15',
          }}
        />
      );
    })}
  </div>
);

/**
 * Organic circular golden aurora & firework sparks across the Weekly Ring Map
 * shown ONLY when the week reaches >= 75% or is finished (never a square gold box).
 */
export const GoldenWeekFinishedFx: React.FC<{ burstKey: number }> = ({ burstKey }) => (
  <div
    key={`gold-week-${burstKey}`}
    className="pointer-events-none select-none absolute inset-0 overflow-hidden z-30"
    aria-hidden="true"
  >
    <motion.div
      initial={{ scale: 0.25, opacity: 0.7 }}
      animate={{ scale: 2.2, opacity: 0 }}
      transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full"
      style={{
        background:
          'radial-gradient(circle, rgba(254,240,138,0.45) 0%, rgba(250,204,21,0.22) 38%, rgba(245,158,11,0.06) 62%, transparent 74%)',
      }}
    />
    <motion.div
      initial={{ x: '-110%', opacity: 0.75 }}
      animate={{ x: '130%', opacity: [0.75, 0.55, 0] }}
      transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
      className="absolute inset-y-0 w-1/3"
      style={{
        background:
          'linear-gradient(105deg, transparent 0%, rgba(254,240,138,0.18) 45%, rgba(250,204,21,0.34) 50%, rgba(245,158,11,0.12) 55%, transparent 100%)',
      }}
    />
    {Array.from({ length: 24 }).map((_, i) => (
      <motion.span
        key={i}
        initial={{
          left: `${8 + ((i * 19) % 84)}%`,
          top: `${75 + (i % 3) * 8}%`,
          opacity: 1,
          scale: 0.6,
        }}
        animate={{
          top: `${12 + (i % 4) * 14}%`,
          opacity: [1, 0.9, 0],
          scale: [1.3, 0.25],
        }}
        transition={{
          duration: 1.45 + (i % 3) * 0.25,
          delay: (i % 6) * 0.07,
          ease: 'easeOut',
        }}
        className="absolute w-2 h-2 rounded-full"
        style={{
          background: i % 2 === 0 ? '#fef08a' : '#f59e0b',
          boxShadow: '0 0 12px #facc15',
        }}
      />
    ))}
  </div>
);
