import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  Droplets,
  Eye,
  EyeOff,
  Home,
  Maximize2,
  Pause,
  Play,
  Power,
  RotateCcw,
  SlidersHorizontal,
  Timer,
} from 'lucide-react';
import { type Track, type WallpaperPreset } from '../data/musicData';
import { LiveWallpaper } from './LiveWallpaper';

export interface PrecisionScreensaverPrefs {
  showWaterRipples: boolean;
  blurPx: number;
  use24Hour: boolean;
  heartbeatGlow: boolean;
  accentColor: string;
}

const PRECISION_PREFS_KEY = 'catalyst_precision_screensaver_prefs_v1';

export const DEFAULT_PRECISION_PREFS: PrecisionScreensaverPrefs = {
  showWaterRipples: true,
  blurPx: 22,
  use24Hour: false,
  heartbeatGlow: true,
  accentColor: '#38bdf8',
};

export function loadPrecisionPrefs(): PrecisionScreensaverPrefs {
  if (typeof window === 'undefined') return DEFAULT_PRECISION_PREFS;
  try {
    const raw = window.localStorage.getItem(PRECISION_PREFS_KEY);
    if (!raw) return DEFAULT_PRECISION_PREFS;
    return { ...DEFAULT_PRECISION_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PRECISION_PREFS;
  }
}

export function savePrecisionPrefs(prefs: PrecisionScreensaverPrefs): void {
  try {
    window.localStorage.setItem(PRECISION_PREFS_KEY, JSON.stringify(prefs));
    window.dispatchEvent(new Event('catalyst-precision-prefs-updated'));
  } catch {
    // ignore storage errors
  }
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { r: 56, g: 189, b: 248 };
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return { r: 56, g: 189, b: 248 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  speed: number;
  lineWidth: number;
}

export const WaterRipplesCanvas: React.FC<{
  enabled: boolean;
  accentColor?: string;
  className?: string;
}> = ({ enabled, accentColor = '#6ee7b7', className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ripplesRef = useRef<Ripple[]>([]);
  const lastMoveRef = useRef<number>(0);
  const rgbRef = useRef(hexToRgb(accentColor));

  useEffect(() => {
    rgbRef.current = hexToRgb(accentColor);
  }, [accentColor]);

  const spawnRipple = useCallback((x: number, y: number, strong = false) => {
    const list = ripplesRef.current;
    if (list.length > 36) list.shift();
    list.push({
      x,
      y,
      radius: strong ? 10 : 6,
      maxRadius: strong ? 230 : 150,
      alpha: strong ? 0.52 : 0.34,
      speed: strong ? 2.15 : 1.55,
      lineWidth: strong ? 1.85 : 1.25,
    });
    if (strong) {
      list.push({
        x,
        y,
        radius: 2,
        maxRadius: 165,
        alpha: 0.4,
        speed: 1.75,
        lineWidth: 1.1,
      });
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!enabled) {
      ripplesRef.current = [];
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let rafId = 0;
    let ambientTimer = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveRef.current < 85) return;
      lastMoveRef.current = now;
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        spawnRipple(e.clientX - rect.left, e.clientY - rect.top, false);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        spawnRipple(e.clientX - rect.left, e.clientY - rect.top, true);
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    const rect0 = canvas.getBoundingClientRect();
    spawnRipple((rect0.width || 600) * 0.34, (rect0.height || 400) * 0.5, true);
    ambientTimer = window.setInterval(() => {
      if (document.hidden) return;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width || 800;
      const h = rect.height || 500;
      spawnRipple(w * (0.16 + Math.random() * 0.68), h * (0.18 + Math.random() * 0.64), Math.random() > 0.45);
    }, 2200);

    let lastRippleFrame = 0;
    const frame = (now: number) => {
      rafId = window.requestAnimationFrame(frame);
      if (document.hidden) return;
      if (now - lastRippleFrame < 35) return;
      lastRippleFrame = now;

      const rect = canvas.getBoundingClientRect();
      const w = rect.width || canvas.width;
      const h = rect.height || canvas.height;
      ctx.clearRect(0, 0, w, h);

      const { r: cr, g: cg, b: cb } = rgbRef.current;
      const list = ripplesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const rp = list[i];
        rp.radius += rp.speed * 1.8;
        const progress = rp.radius / rp.maxRadius;
        const fade = Math.max(0, rp.alpha * (1 - progress));
        if (fade <= 0.01 || rp.radius >= rp.maxRadius) {
          list.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(224, 242, 254, ${fade.toFixed(3)})`;
        ctx.lineWidth = rp.lineWidth;
        ctx.stroke();

        if (rp.radius > 16) {
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.radius - 7, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${(fade * 0.5).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.75, rp.lineWidth * 0.65);
          ctx.stroke();
        }
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(ambientTimer);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [enabled, spawnRipple]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  );
};

interface PrecisionScreensaverStageProps {
  wallpaperPreset?: WallpaperPreset;
  customWallpaperUrl?: string | null;
  customWallpaperType?: 'image' | 'video' | null;
  brightnessDim?: number;
  activeTrack?: Track | null;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  onPrevTrack?: () => void;
  onNextTrack?: () => void;
  mode?: 'app' | 'screensaver' | 'home-backdrop';
  isHomeScreensaver?: boolean;
  onToggleHomeScreensaver?: () => void;
  onOpenFullscreenScreensaver?: () => void;
  onWake?: () => void;
  onShowToast?: (msg: string) => void;
}

const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DAYS_FULL = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const ACCENT_SWATCHES = ['#38bdf8', '#6ee7b7', '#ffffff', '#a78bfa', '#fbbf24', '#fb7185'];

export const PrecisionScreensaverStage: React.FC<PrecisionScreensaverStageProps> = ({
  wallpaperPreset = 'sequoia-forest',
  customWallpaperUrl = null,
  customWallpaperType = null,
  brightnessDim = 10,
  activeTrack = null,
  isPlaying = false,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  mode = 'app',
  isHomeScreensaver = false,
  onToggleHomeScreensaver,
  onOpenFullscreenScreensaver,
  onWake,
  onShowToast,
}) => {
  const [prefs, setPrefs] = useState<PrecisionScreensaverPrefs>(() => loadPrecisionPrefs());
  const [clockMode, setClockMode] = useState<'clock' | 'timer'>('clock');
  const [timerDurationSec, setTimerDurationSec] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRemainingRef = useRef<number>(25 * 60);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStateRef = useRef<{ dragging: boolean; startX: number; startY: number; origX: number; origY: number }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const rootRef = useRef<HTMLDivElement | null>(null);
  const outerDialRef = useRef<HTMLDivElement | null>(null);
  const innerDialRef = useRef<HTMLDivElement | null>(null);
  const secNumberRefs = useRef<Array<HTMLDivElement | null>>([]);
  const minNumberRefs = useRef<Array<HTMLDivElement | null>>([]);
  const hourElRef = useRef<HTMLDivElement | null>(null);
  const ampmElRef = useRef<HTMLSpanElement | null>(null);
  const minElRef = useRef<HTMLDivElement | null>(null);
  const secElRef = useRef<HTMLSpanElement | null>(null);
  const dateElRef = useRef<HTMLDivElement | null>(null);
  const dayElRef = useRef<HTMLDivElement | null>(null);
  const heartbeatGlowRef = useRef<HTMLDivElement | null>(null);
  const minCapsuleRef = useRef<HTMLDivElement | null>(null);
  const secCapsuleRef = useRef<HTMLDivElement | null>(null);

  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const clockModeRef = useRef(clockMode);
  clockModeRef.current = clockMode;
  const timerRunningRef = useRef(timerRunning);
  timerRunningRef.current = timerRunning;
  const timerDurationRef = useRef(timerDurationSec);
  timerDurationRef.current = timerDurationSec;

  useEffect(() => {
    const syncPrefs = () => setPrefs(loadPrecisionPrefs());
    window.addEventListener('catalyst-precision-prefs-updated', syncPrefs);
    return () => window.removeEventListener('catalyst-precision-prefs-updated', syncPrefs);
  }, []);

  const updatePrefs = (patch: Partial<PrecisionScreensaverPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePrecisionPrefs(next);
      return next;
    });
  };

  // Smooth 60fps Precision Material Clock animation loop (direct DOM transform for dual rings & capsule masks)
  useEffect(() => {
    let rafId = 0;
    let lastTs: number | null = null;

    const angularDistFromRight = (deg: number) => {
      const d = (((deg - 90) % 360) + 540) % 360 - 180;
      return Math.abs(d);
    };

    let lastClockFrame = 0;
    const frame = (ts: number) => {
      rafId = window.requestAnimationFrame(frame);
      if (document.hidden) {
        lastTs = ts;
        return;
      }
      if (ts - lastClockFrame < 42) return;
      lastClockFrame = ts;

      const dt = lastTs !== null ? (ts - lastTs) / 1000 : 0;
      lastTs = ts;

      const curPrefs = prefsRef.current;
      const rgb = hexToRgb(curPrefs.accentColor);

      let h = 0;
      let m = 0;
      let s = 0;
      let ms = 0;
      let ampm = '';
      let dateStr = '';
      let dayStr = '';

      if (clockModeRef.current === 'timer') {
        if (timerRunningRef.current && timerRemainingRef.current > 0) {
          timerRemainingRef.current = Math.max(0, timerRemainingRef.current - dt);
          if (timerRemainingRef.current === 0) {
            timerRunningRef.current = false;
            setTimerRunning(false);
            onShowToast?.('Precision Focus Timer Complete!');
          }
        }
        const total = Math.ceil(timerRemainingRef.current);
        h = Math.floor(total / 3600);
        m = Math.floor((total % 3600) / 60);
        s = total % 60;
        ms = (timerRemainingRef.current % 1) * 1000;
        ampm = timerRunningRef.current ? 'RUN' : 'PAUSE';
        dateStr = `${Math.round(timerDurationRef.current / 60)} MIN SESSION`;
        dayStr = 'FOCUS TIMER';
      } else {
        const now = new Date();
        h = now.getHours();
        m = now.getMinutes();
        s = now.getSeconds();
        ms = now.getMilliseconds();
        if (!curPrefs.use24Hour) {
          ampm = h >= 12 ? 'PM' : 'AM';
          h = h % 12 || 12;
        }
        dateStr = `${now.getDate()} ${MONTHS_SHORT[now.getMonth()]} ${now.getFullYear()}`;
        dayStr = DAYS_FULL[now.getDay()];
      }

      const pad2 = (n: number) => String(n).padStart(2, '0');
      if (hourElRef.current) hourElRef.current.textContent = pad2(h);
      if (minElRef.current) minElRef.current.textContent = pad2(m);
      if (secElRef.current) secElRef.current.textContent = pad2(s);
      if (ampmElRef.current) ampmElRef.current.textContent = ampm;
      if (dateElRef.current) dateElRef.current.textContent = dateStr;
      if (dayElRef.current) dayElRef.current.textContent = dayStr;

      const exactSec = s + ms / 1000;
      const secRot = 90 - exactSec * 6;
      if (outerDialRef.current) {
        outerDialRef.current.style.transform = `rotate(${secRot}deg)`;
      }

      const minFrac = clockModeRef.current === 'timer' ? 0 : s === 59 ? Math.min(1, ms / 1000) : 0;
      const minRot = 90 - (m + minFrac) * 6;
      if (innerDialRef.current) {
        innerDialRef.current.style.transform = `rotate(${minRot}deg)`;
      }

      for (let i = 0; i < 60; i++) {
        const sEl = secNumberRefs.current[i];
        if (sEl) {
          const totalRot = i * 6 + secRot;
          sEl.style.transform = `rotate(${-totalRot}deg)`;
          const dist = angularDistFromRight(totalRot);
          const baseOp = i === s ? 1 : i % 5 === 0 ? 0.95 : 0.35;
          const capsuleMask = dist < 10 ? 0 : dist < 16 ? (dist - 10) / 6 : 1;
          sEl.style.textShadow = i === s ? `0 0 12px ${curPrefs.accentColor}` : '';
          sEl.style.color = i === s ? '#ffffff' : 'rgba(255,255,255,0.82)';
          sEl.style.opacity = String(baseOp * capsuleMask);
        }

        const mEl = minNumberRefs.current[i];
        if (mEl) {
          const totalRot = i * 6 + minRot;
          mEl.style.transform = `rotate(${-totalRot}deg)`;
          const dist = angularDistFromRight(totalRot);
          const baseOp = i === m ? 1 : i % 5 === 0 ? 0.95 : 0.32;
          const capsuleMask = dist < 14 ? 0 : dist < 20 ? (dist - 14) / 6 : 1;
          mEl.style.textShadow = i === m ? `0 0 12px ${curPrefs.accentColor}` : '';
          mEl.style.color = i === m ? '#ffffff' : 'rgba(255,255,255,0.78)';
          mEl.style.opacity = String(baseOp * capsuleMask);
        }
      }

      // Heartbeat "lub-dub" subtle glow on capsules & ambient background
      if (curPrefs.heartbeatGlow) {
        const periodMs = 60000 / 68;
        const phase = (ts % periodMs) / periodMs;
        const lub = Math.exp(-Math.pow((phase - 0.08) / 0.045, 2));
        const dub = 0.72 * Math.exp(-Math.pow((phase - 0.24) / 0.055, 2));
        const pulse = Math.min(1, Math.max(lub, dub));
        const strength = 0.55 * pulse;

        if (heartbeatGlowRef.current) {
          heartbeatGlowRef.current.style.opacity = String(strength);
          heartbeatGlowRef.current.style.background = `radial-gradient(circle at 28% 50%, rgba(${rgb.r},${rgb.g},${rgb.b},${(
            0.38 * strength
          ).toFixed(3)}) 0%, rgba(${rgb.r},${rgb.g},${rgb.b},${(0.12 * strength).toFixed(3)}) 40%, transparent 72%)`;
        }
        if (minCapsuleRef.current) {
          minCapsuleRef.current.style.boxShadow = `0 0 ${16 + pulse * 24}px rgba(${rgb.r},${rgb.g},${rgb.b},${(
            0.2 + strength * 0.45
          ).toFixed(3)})`;
        }
        if (secCapsuleRef.current) {
          secCapsuleRef.current.style.boxShadow = `0 0 ${16 + pulse * 22}px rgba(${rgb.r},${rgb.g},${rgb.b},${(
            0.24 + strength * 0.5
          ).toFixed(3)})`;
        }
      } else {
        if (heartbeatGlowRef.current) heartbeatGlowRef.current.style.opacity = '0';
        if (minCapsuleRef.current) minCapsuleRef.current.style.boxShadow = '0 0 20px rgba(255,255,255,0.22)';
        if (secCapsuleRef.current) secCapsuleRef.current.style.boxShadow = '0 0 20px rgba(255,255,255,0.26)';
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [onShowToast]);

  // Drag-to-reposition handlers for clock stage
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragStateRef.current.dragging) return;
      setDragOffset({
        x: dragStateRef.current.origX + (e.clientX - dragStateRef.current.startX),
        y: dragStateRef.current.origY + (e.clientY - dragStateRef.current.startY),
      });
    };
    const onUp = () => {
      dragStateRef.current.dragging = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleTriggerFullscreen = () => {
    if (onOpenFullscreenScreensaver) {
      onOpenFullscreenScreensaver();
      return;
    }
    const target = rootRef.current || document.documentElement;
    if (!document.fullscreenElement && target?.requestFullscreen) {
      target.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Shared 620px / 460px Precision Material Dual Orbital Stage JSX
  const renderPrecisionOrbitalClock = (interactive = true) => (
    <div
      style={{
        transform: interactive ? `translate(${dragOffset.x}px, ${dragOffset.y}px)` : undefined,
      }}
      onPointerDown={(e) => {
        if (!interactive) return;
        if ((e.target as HTMLElement).closest('button')) return;
        dragStateRef.current = {
          dragging: true,
          startX: e.clientX,
          startY: e.clientY,
          origX: dragOffset.x,
          origY: dragOffset.y,
        };
      }}
      className={`relative z-20 flex items-center ${
        interactive ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'
      }`}
    >
      <div className="flex flex-col md:flex-row items-center gap-6 md:gap-16 origin-center md:origin-left scale-[0.58] sm:scale-[0.76] md:scale-[0.9] xl:scale-100 transition-transform">
        {/* CLOCK UNIT (exact 620px outer / 460px inner left-pivoted dial geometry) */}
        <div
          onClick={() => {
            if (interactive && clockMode === 'timer') {
              setTimerRunning((r) => !r);
            }
          }}
          className="relative w-[380px] sm:w-[410px] h-[620px] flex items-center"
          title={interactive && clockMode === 'timer' ? 'Click to Play / Pause Timer' : 'Drag to reposition clock'}
        >
          {/* Left Axis Pivot */}
          <div className="absolute top-1/2 left-0 -translate-y-1/2">
            {/* Outer Seconds Dial (620px) */}
            <div
              ref={outerDialRef}
              className="absolute rounded-full w-[620px] h-[620px] -mt-[310px] -ml-[310px] border border-white/12 pointer-events-none will-change-transform"
            >
              {Array.from({ length: 60 }, (_, i) => {
                const isMajor = i % 5 === 0;
                const baseRot = i * 6;
                return (
                  <div
                    key={i}
                    className="absolute inset-0 pointer-events-none"
                    style={{ transform: `rotate(${baseRot}deg)` }}
                  >
                    <div
                      className={`absolute left-1/2 top-0 -translate-x-1/2 rounded-full ${
                        isMajor ? 'w-[2px] h-[16px] bg-white/90' : 'w-[1px] h-[8px] bg-white/32'
                      }`}
                    />
                    <div
                      ref={(el) => {
                        secNumberRefs.current[i] = el;
                      }}
                      className="absolute left-1/2 top-[22px] -ml-[15px] w-[30px] text-center font-mono text-[11px] font-semibold leading-none will-change-transform"
                    >
                      {String(i).padStart(2, '0')}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Inner Minutes Dial (460px) */}
            <div
              ref={innerDialRef}
              className="absolute rounded-full w-[460px] h-[460px] -mt-[230px] -ml-[230px] border border-white/14 pointer-events-none will-change-transform opacity-95"
            >
              {Array.from({ length: 60 }, (_, i) => {
                const isMajor = i % 5 === 0;
                const baseRot = i * 6;
                return (
                  <div
                    key={i}
                    className="absolute inset-0 pointer-events-none"
                    style={{ transform: `rotate(${baseRot}deg)` }}
                  >
                    <div
                      className={`absolute left-1/2 top-0 -translate-x-1/2 rounded-full ${
                        isMajor ? 'w-[2px] h-[14px] bg-white/85' : 'w-[1px] h-[7px] bg-white/25'
                      }`}
                    />
                    <div
                      ref={(el) => {
                        minNumberRefs.current[i] = el;
                      }}
                      className="absolute left-1/2 top-[20px] -ml-[15px] w-[30px] text-center font-mono text-[11px] font-semibold leading-none will-change-transform"
                    >
                      {String(i).padStart(2, '0')}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* HOUR DISPLAY */}
          <div className="absolute left-[16px] flex items-baseline gap-2 pointer-events-none z-30">
            <div
              ref={hourElRef}
              className="font-display font-light tracking-tight leading-none tabular-nums text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)]"
              style={{ fontSize: '116px' }}
            >
              00
            </div>
            <span
              ref={ampmElRef}
              className="text-[11px] font-mono font-semibold text-white/75 uppercase tracking-widest"
            />
          </div>

          {/* MINUTE CAPSULE (aligned on inner minute ring at r = 230px) */}
          <div
            ref={minCapsuleRef}
            className="absolute left-[230px] -translate-x-1/2 flex items-center justify-center border border-white/90 rounded-full px-3.5 py-1.5 bg-white/[0.06] backdrop-blur-xl pointer-events-none z-30 transition-shadow duration-75"
          >
            <div
              ref={minElRef}
              className="font-display font-light leading-none tabular-nums text-white"
              style={{ fontSize: '44px' }}
            >
              00
            </div>
          </div>

          {/* SECOND CAPSULE (aligned on outer seconds ring at r = 310px) */}
          <div
            ref={secCapsuleRef}
            className="absolute left-[310px] -translate-x-1/2 flex items-center justify-center border border-white/90 rounded-full px-2.5 py-1 bg-white/[0.06] backdrop-blur-xl pointer-events-none z-30 transition-shadow duration-75"
          >
            <span
              ref={secElRef}
              className="font-mono text-xl font-medium leading-none tabular-nums text-white"
            >
              00
            </span>
          </div>

          {/* Timer Quick Play / Reset controls */}
          {interactive && clockMode === 'timer' && (
            <div className="absolute left-[230px] -translate-x-1/2 top-[362px] flex items-center gap-2 z-30">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setTimerRunning((v) => !v);
                }}
                aria-label={timerRunning ? 'Pause Timer' : 'Start Timer'}
                className="p-2.5 rounded-full bg-white/15 hover:bg-white/30 border border-white/35 text-white backdrop-blur-md shadow-lg transition-colors"
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setTimerRunning(false);
                  timerRemainingRef.current = timerDurationSec;
                }}
                aria-label="Reset Timer"
                className="p-2.5 rounded-full bg-white/15 hover:bg-white/30 border border-white/35 text-white backdrop-blur-md shadow-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* RIGHT SIDE: DATE & DAY (no music controls) */}
        <div className="flex flex-col items-center md:items-start gap-3 z-20 select-none text-center md:text-left">
          <div className="drop-shadow-[0_4px_15px_rgba(0,0,0,0.85)]">
            <div
              ref={dateElRef}
              className="tracking-[0.35em] text-white/82 uppercase font-mono text-[13px]"
            >
              -- --- ----
            </div>
            <div
              ref={dayElRef}
              className="font-display font-light tracking-[0.25em] uppercase text-white text-[26px] mt-1"
            >
              -------
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Home Screensaver Backdrop Mode (blurred live device background + hideable water ripples + rebuilt Precision Orbital Clock)
  if (mode === 'home-backdrop') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[12] overflow-hidden select-none flex items-center justify-start pl-4 sm:pl-12">
        {/* Blurred active device background */}
        <div
          aria-hidden="true"
          className="absolute inset-0 transition-all duration-500"
          style={{
            backdropFilter: `blur(${prefs.blurPx}px) saturate(1.16)`,
            WebkitBackdropFilter: `blur(${prefs.blurPx}px) saturate(1.16)`,
            background:
              'radial-gradient(circle at 30% 50%, rgba(10,16,30,0.22) 0%, rgba(4,7,16,0.48) 100%)',
          }}
        />
        {/* Heartbeat glow */}
        <div
          ref={heartbeatGlowRef}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none transition-opacity duration-75"
          style={{ opacity: 0 }}
        />
        {/* Toggleable Water Ripples */}
        <WaterRipplesCanvas enabled={prefs.showWaterRipples} accentColor={prefs.accentColor} className="z-[2]" />

        {/* Rebuilt Precision Dual Orbital Clock */}
        {renderPrecisionOrbitalClock(false)}
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      onClick={() => {
        if (mode === 'screensaver' && hudHidden) {
          setHudHidden(false);
        }
      }}
      className="relative w-full h-full overflow-hidden flex items-center justify-start pl-4 sm:pl-12 select-none text-white bg-[#030508]"
    >
      {/* 1. Active Device Background (synced live with system wallpaper) */}
      <LiveWallpaper
        contained
        preset={wallpaperPreset}
        customWallpaperUrl={customWallpaperUrl}
        customWallpaperType={customWallpaperType}
        activeTrack={activeTrack}
        isPlaying={isPlaying}
        brightnessDim={brightnessDim}
      />

      {/* 2. Blurred Device Background Frosted Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2] transition-all duration-300"
        style={{
          backdropFilter: `blur(${prefs.blurPx}px) saturate(1.18)`,
          WebkitBackdropFilter: `blur(${prefs.blurPx}px) saturate(1.18)`,
          background:
            'radial-gradient(circle at 32% 50%, rgba(10,16,30,0.24) 0%, rgba(3,5,12,0.56) 100%)',
        }}
      />

      {/* 3. Heartbeat Pulse Glow Layer */}
      <div
        ref={heartbeatGlowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3] transition-opacity duration-75"
        style={{ opacity: 0 }}
      />

      {/* 4. Toggleable Water Ripples Canvas Layer */}
      <WaterRipplesCanvas
        enabled={prefs.showWaterRipples}
        accentColor={prefs.accentColor}
        className="z-[4]"
      />

      {/* 5. Top Floating Controls */}
      {!hudHidden && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute top-4 inset-x-4 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none"
        >
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-950/65 backdrop-blur-2xl border border-white/20 shadow-2xl">
            <span className="px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-widest text-sky-200 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-sky-300" />
              <span>Precision Screensaver</span>
            </span>

            <button
              type="button"
              onClick={() => updatePrefs({ showWaterRipples: !prefs.showWaterRipples })}
              aria-label={prefs.showWaterRipples ? 'Hide Water Ripples' : 'Show Water Ripples'}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
                prefs.showWaterRipples
                  ? 'bg-sky-400/25 border-sky-300/45 text-sky-100'
                  : 'bg-white/10 border-white/18 text-white/70 hover:text-white'
              }`}
            >
              <Droplets className="w-3.5 h-3.5" />
              <span>{prefs.showWaterRipples ? 'Ripples: On' : 'Ripples: Hidden'}</span>
            </button>

            <button
              type="button"
              onClick={() => updatePrefs({ use24Hour: !prefs.use24Hour })}
              className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-semibold whitespace-nowrap"
            >
              {prefs.use24Hour ? '24H' : '12H'}
            </button>

            <button
              type="button"
              onClick={() => setClockMode((m) => (m === 'clock' ? 'timer' : 'clock'))}
              className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                clockMode === 'timer'
                  ? 'bg-amber-400/28 border-amber-300/50 text-amber-100'
                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-white/85'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              <span>{clockMode === 'timer' ? 'Timer' : 'Clock'}</span>
            </button>

            <button
              type="button"
              onClick={() => setControlsOpen((v) => !v)}
              className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                controlsOpen
                  ? 'bg-white/24 border-white/40 text-white'
                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-white/85'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Studio · Blur {prefs.blurPx}px</span>
            </button>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {onToggleHomeScreensaver && (
              <button
                type="button"
                onClick={onToggleHomeScreensaver}
                className={`px-3 py-1.5 rounded-full border text-[11px] font-bold flex items-center gap-1.5 backdrop-blur-2xl shadow-xl transition-colors whitespace-nowrap ${
                  isHomeScreensaver
                    ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                    : 'bg-slate-950/65 hover:bg-slate-900/85 border-white/22 text-white'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                <span>{isHomeScreensaver ? 'Home Screensaver: Active' : 'Set as Home Screensaver'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleTriggerFullscreen}
              className="px-3 py-1.5 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 text-[11.5px] font-extrabold flex items-center gap-1.5 shadow-xl transition-colors whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>{mode === 'screensaver' ? 'Native Fullscreen' : 'Open Full Screen'}</span>
            </button>

            {(dragOffset.x !== 0 || dragOffset.y !== 0) && (
              <button
                type="button"
                onClick={() => setDragOffset({ x: 0, y: 0 })}
                title="Reset clock position"
                className="p-2 rounded-full bg-slate-950/60 hover:bg-slate-900/85 backdrop-blur-2xl border border-white/20 text-white/80 hover:text-white shadow-xl"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setHudHidden(true)}
              title="Zen mode — hide controls"
              className="p-2 rounded-full bg-slate-950/60 hover:bg-slate-900/85 backdrop-blur-2xl border border-white/20 text-white/80 hover:text-white shadow-xl"
            >
              <EyeOff className="w-3.5 h-3.5" />
            </button>

            {onWake && (
              <button
                type="button"
                onClick={onWake}
                className="px-3.5 py-1.5 rounded-full bg-white hover:bg-emerald-100 text-slate-950 text-[11.5px] font-extrabold flex items-center gap-1.5 shadow-xl transition-colors whitespace-nowrap"
              >
                <Power className="w-3.5 h-3.5" />
                <span>Wake</span>
              </button>
            )}
          </div>
        </div>
      )}

      {hudHidden && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setHudHidden(false);
          }}
          className="absolute bottom-5 right-5 z-30 px-3 py-1.5 rounded-full bg-slate-950/60 hover:bg-slate-900/85 backdrop-blur-xl border border-white/20 text-[11px] font-semibold text-white/80 hover:text-white flex items-center gap-1.5 opacity-60 hover:opacity-100 transition-opacity"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Show Controls</span>
        </button>
      )}

      {/* 6. Precision Studio Drawer (Device Blur, Ripples, Heartbeat Glow, Color Accent, Focus Timer) */}
      {!hudHidden && controlsOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute top-16 left-4 z-30 w-72 rounded-2xl bg-slate-950/80 backdrop-blur-2xl border border-white/22 p-4 text-white shadow-2xl space-y-3.5"
        >
          <div>
            <div className="flex items-center justify-between text-[11.5px] font-bold mb-1.5">
              <span>Device Background Blur</span>
              <span className="font-mono text-sky-300 tabular-nums">{prefs.blurPx}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={44}
              value={prefs.blurPx}
              onChange={(e) => updatePrefs({ blurPx: Number(e.target.value) })}
              aria-label="Precision screensaver background blur"
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/12">
            <span className="text-[11.5px] font-semibold text-white/85">Water Ripples</span>
            <button
              type="button"
              onClick={() => updatePrefs({ showWaterRipples: !prefs.showWaterRipples })}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                prefs.showWaterRipples
                  ? 'bg-sky-400 text-slate-950'
                  : 'bg-white/12 text-white/75 hover:bg-white/20'
              }`}
            >
              {prefs.showWaterRipples ? 'Shown' : 'Hidden'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/12">
            <span className="text-[11.5px] font-semibold text-white/85">Heartbeat Capsule Glow</span>
            <button
              type="button"
              onClick={() => updatePrefs({ heartbeatGlow: !prefs.heartbeatGlow })}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                prefs.heartbeatGlow
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-white/12 text-white/75 hover:bg-white/20'
              }`}
            >
              {prefs.heartbeatGlow ? 'On' : 'Off'}
            </button>
          </div>

          <div className="pt-2 border-t border-white/12 space-y-1.5">
            <div className="text-[11px] font-semibold text-white/75">Orbital Glow Accent</div>
            <div className="flex items-center gap-2">
              {ACCENT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => updatePrefs({ accentColor: hex })}
                  aria-label={`Select accent ${hex}`}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    prefs.accentColor.toLowerCase() === hex ? 'border-white scale-110' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {clockMode === 'timer' && (
            <div className="pt-2 border-t border-white/12 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-white/75">
                <span>Focus Preset</span>
                <span className="font-mono text-amber-200 tabular-nums">
                  {Math.round(timerDurationSec / 60)} min
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                {[15, 25, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerDurationSec(m * 60);
                      timerRemainingRef.current = m * 60;
                    }}
                    className={`py-1 rounded-lg font-semibold ${
                      timerDurationSec === m * 60
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTimerRunning((v) => !v)}
                  className="flex-1 py-1.5 rounded-xl bg-emerald-400 text-slate-950 text-[11.5px] font-bold flex items-center justify-center gap-1"
                >
                  {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{timerRunning ? 'Pause' : 'Start Timer'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    timerRemainingRef.current = timerDurationSec;
                  }}
                  aria-label="Reset Focus Timer"
                  className="p-1.5 rounded-xl bg-white/12 hover:bg-white/20 text-white"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 7. Main Precision Material Dual Orbital Stage */}
      {renderPrecisionOrbitalClock(true)}

      {mode === 'screensaver' && !hudHidden && (
        <div className="pointer-events-none absolute bottom-4 right-5 z-20 text-[11px] font-mono text-white/55 tracking-wide">
          Press Esc or click Wake to return · Drag clock to move
        </div>
      )}
    </div>
  );
};
