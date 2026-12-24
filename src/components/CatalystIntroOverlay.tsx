import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Volume2, VolumeX } from 'lucide-react';
import { AppleLogo } from './AppleLogo';

export type IntroMode = 'apple' | 'video' | 'apple-then-video';

export const INTRO_VIDEO_SRC = '/assets/aistudio/gemini_generated_video_2d46e6aa_5eeab7e2.mp4';

interface CatalystIntroOverlayProps {
  onComplete: () => void;
  userName?: string;
  introMode?: IntroMode;
}

const APPLE_DURATION_MS = 4600;
const REDUCED_DURATION_MS = 1800;
const RIPPLE_TRANSITION_MS = 1050;

export const CatalystIntroOverlay: React.FC<CatalystIntroOverlayProps> = ({
  onComplete,
  introMode = 'apple',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const completedRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [phase, setPhase] = useState<'apple' | 'video' | 'ripple'>(() =>
    introMode === 'video' ? 'video' : 'apple'
  );
  const [muted, setMuted] = useState(true);

  const finishWithRipple = useCallback(() => {
    if (completedRef.current) return;
    if (prefersReducedMotion) {
      completedRef.current = true;
      onComplete();
      return;
    }
    setPhase((prev) => (prev === 'ripple' ? prev : 'ripple'));
  }, [onComplete, prefersReducedMotion]);

  const dismissImmediately = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    if (phase !== 'ripple') return;
    const t = window.setTimeout(() => {
      dismissImmediately();
    }, RIPPLE_TRANSITION_MS);
    return () => window.clearTimeout(t);
  }, [phase, dismissImmediately]);

  useEffect(() => {
    if (phase !== 'apple') return;
    const duration = prefersReducedMotion ? REDUCED_DURATION_MS : APPLE_DURATION_MS;
    const timer = window.setTimeout(() => {
      if (introMode === 'apple-then-video') {
        setPhase('video');
      } else {
        finishWithRipple();
      }
    }, duration);
    return () => window.clearTimeout(timer);
  }, [phase, introMode, prefersReducedMotion, finishWithRipple]);

  useEffect(() => {
    if (phase !== 'video') return;
    const vid = videoRef.current;
    if (vid) {
      vid.currentTime = 0;
      const playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Graceful fallback if autoplay is blocked
        });
      }
    }
    const safety = window.setTimeout(finishWithRipple, 16000);
    return () => window.clearTimeout(safety);
  }, [phase, finishWithRipple]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        finishWithRipple();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finishWithRipple]);

  const appleBarDurationSec =
    (prefersReducedMotion ? REDUCED_DURATION_MS : APPLE_DURATION_MS - 250) / 1000;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="CatalystOS Boot Intro"
      initial={{ opacity: 1 }}
      animate={{ opacity: phase === 'ripple' ? 0 : 1 }}
      transition={{
        duration: phase === 'ripple' ? 0.9 : 0.3,
        ease: [0.22, 1, 0.36, 1],
      }}
      onClick={finishWithRipple}
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-black select-none cursor-pointer overflow-hidden"
    >
      <AnimatePresence mode="wait">
        {phase === 'apple' && (
          <motion.div
            key="intro-apple"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.04, filter: 'blur(8px)' }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center gap-8"
          >
            <AppleLogo className="w-[78px] h-[94px] sm:w-[88px] sm:h-[106px] fill-white" />

            <div className="flex flex-col items-center gap-3.5">
              <div className="w-48 sm:w-56 h-[4px] rounded-full bg-white/20 overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: appleBarDurationSec, ease: [0.35, 0.1, 0.25, 1] }}
                  style={{ transformOrigin: 'left center' }}
                  className="w-full h-full rounded-full bg-white"
                />
              </div>
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.8 }}
                transition={{ duration: 0.45, delay: 0.28 }}
                className="text-[12.5px] tracking-[0.2em] font-medium text-white/80"
              >
                CatalystOS
              </motion.span>
            </div>
          </motion.div>
        )}

        {/* Compact borderless video intro on pure black — zero margin, zero card wrapper */}
        {phase === 'video' && (
          <motion.div
            key="intro-video"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.05, filter: 'blur(12px)' }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 m-0 p-0 bg-black flex items-center justify-center"
          >
            <video
              ref={videoRef}
              src={INTRO_VIDEO_SRC}
              autoPlay
              playsInline
              muted={muted}
              preload="auto"
              onEnded={finishWithRipple}
              onError={finishWithRipple}
              className="m-0 p-0 w-[300px] sm:w-[400px] max-w-full h-auto block object-cover bg-black"
            />

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMuted((m) => !m);
              }}
              aria-label={muted ? 'Unmute intro video' : 'Mute intro video'}
              className="fixed bottom-6 right-6 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Smooth Water-Ripple Transition when intro ends */}
      <AnimatePresence>
        {phase === 'ripple' && (
          <motion.div
            key="intro-water-ripple"
            initial={{ opacity: 0.95 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 1.0, ease: 'easeOut' }}
            className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden"
          >
            {[0, 0.14, 0.28, 0.42].map((delay, idx) => (
              <motion.span
                key={idx}
                initial={{ scale: 0.12, opacity: 0.85 }}
                animate={{ scale: 4.8, opacity: 0 }}
                transition={{ duration: 1.0, delay, ease: [0.16, 1, 0.3, 1] }}
                className="absolute w-72 h-72 rounded-full border-2 border-amber-200/75"
                style={{
                  boxShadow:
                    idx % 2 === 0
                      ? '0 0 42px rgba(251, 191, 36, 0.42), inset 0 0 28px rgba(186, 230, 253, 0.32)'
                      : '0 0 46px rgba(125, 211, 252, 0.42), inset 0 0 26px rgba(255, 255, 255, 0.22)',
                }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
