import React, { useEffect } from 'react';
import { motion } from 'motion/react';

interface JapaneseZenIntroProps {
  accentColor?: string;
  samuraiMode?: boolean;
  onComplete: () => void;
  durationMs?: number;
}

/**
 * Brief Japanese Zen & Samurai Enso brushstroke intro overlay.
 * Renders a living Enso circle, subtle katana gleam, Torii horizon line,
 * and glowing kanji (禅) before fading smoothly into the workspace.
 */
export const JapaneseZenIntro: React.FC<JapaneseZenIntroProps> = ({
  accentColor = '#34d399',
  samuraiMode = true,
  onComplete,
  durationMs = 2100,
}) => {
  useEffect(() => {
    const id = window.setTimeout(onComplete, durationMs);
    return () => window.clearTimeout(id);
  }, [onComplete, durationMs]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: [1, 1, 0] }}
      transition={{ duration: durationMs / 1000, times: [0, 0.72, 1], ease: 'easeInOut' }}
      onClick={onComplete}
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#060d14]/96 backdrop-blur-3xl cursor-pointer select-none overflow-hidden"
    >
      {/* Subtle vermilion Samurai sun glow */}
      <motion.div
        initial={{ scale: 0.65, opacity: 0 }}
        animate={{ scale: [0.65, 1.15, 1.35], opacity: [0, 0.42, 0] }}
        transition={{ duration: 1.9, ease: 'easeOut' }}
        className="pointer-events-none absolute w-[360px] h-[360px] rounded-full blur-3xl"
        style={{
          background: samuraiMode
            ? 'radial-gradient(circle, rgba(244,63,94,0.45), rgba(52,211,153,0.16), transparent 70%)'
            : `radial-gradient(circle, ${accentColor}55, transparent 70%)`,
        }}
      />

      {/* Enso Brush Circle + Samurai Gleam */}
      <div className="relative w-52 h-52 flex items-center justify-center">
        <svg viewBox="0 0 180 180" className="w-full h-full">
          <motion.path
            d="M90 18 A72 72 0 1 1 28 128"
            fill="none"
            stroke={samuraiMode ? '#f8fafc' : accentColor}
            strokeWidth="7"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0.2 }}
            animate={{ pathLength: 1, opacity: 0.92 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            style={{ filter: `drop-shadow(0 0 18px ${samuraiMode ? '#fb7185' : accentColor})` }}
          />
          {samuraiMode && (
            <motion.line
              x1="14"
              y1="142"
              x2="166"
              y2="40"
              stroke="#fde68a"
              strokeWidth="1.6"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: [0, 1, 1], opacity: [0, 0.9, 0] }}
              transition={{ duration: 0.85, delay: 0.35, ease: 'easeOut' }}
            />
          )}
        </svg>

        {/* Kanji 禅 Calligraphy */}
        <motion.span
          initial={{ opacity: 0, scale: 0.82, filter: 'blur(10px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.8, delay: 0.22 }}
          className="absolute text-[68px] font-serif text-white tracking-widest"
          style={{ textShadow: `0 0 36px ${samuraiMode ? 'rgba(251,113,133,0.65)' : accentColor}` }}
        >
          禅
        </motion.span>
      </div>

      {/* Caption */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 0.82, y: 0 }}
        transition={{ duration: 0.6, delay: 0.45 }}
        className="mt-4 text-center space-y-1"
      >
        <div className="text-[12px] font-semibold uppercase tracking-[0.38em] text-white/90">
          {samuraiMode ? 'Samurai Zen · Full Edition' : 'Island 1st · Zen Mode'}
        </div>
        <div className="text-[11px] text-white/50 tracking-[0.18em]">
          {samuraiMode ? 'Still Blade · Clear Mind · Focused Week' : 'Stillness in Motion'}
        </div>
      </motion.div>
    </motion.div>
  );
};
