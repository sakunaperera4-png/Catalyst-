import React, { useEffect, useRef } from 'react';
import {
  ASSETS,
  BUILTIN_4K_LIGHT_URLS,
  UPLOADED_WALLPAPER_URLS,
  type Track,
  type WallpaperPreset,
} from '../data/musicData';
import {
  getNormalWallpaper,
  isLiveAnimeWallpaperId,
  isNormalWallpaperId,
  UNIQUE_DEFAULT_WALLPAPER,
} from '../data/wallpapersCatalog';
import { AnimeLiveWallpaperCanvas } from './AnimeLiveWallpaperCanvas';

interface LiveWallpaperProps {
  preset: WallpaperPreset;
  customWallpaperUrl: string | null;
  customWallpaperType: 'image' | 'video' | null;
  activeTrack: Track | null;
  isPlaying: boolean;
  brightnessDim: number; // 0 to 65 (%)
  contained?: boolean;
}

export const LiveWallpaper: React.FC<LiveWallpaperProps> = ({
  preset,
  customWallpaperUrl,
  customWallpaperType,
  activeTrack,
  isPlaying,
  brightnessDim,
  contained = false,
}) => {
  const [c1, c2, c3] = activeTrack?.auraColors || ['#0f766e', '#1e3a8a', '#0f172a'];
  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const isCanvasLive = preset === 'live-aurora-wave' || preset === 'live-rain-glass';
  const isLiveAnime = isLiveAnimeWallpaperId(preset);
  const normalDef = isNormalWallpaperId(preset) ? getNormalWallpaper(preset) : undefined;
  const uploadedUrl =
    UPLOADED_WALLPAPER_URLS[preset as keyof typeof UPLOADED_WALLPAPER_URLS] || null;
  const isLoadingUserCustom = preset === 'custom-upload' && !customWallpaperUrl;

  useEffect(() => {
    if (!isCanvasLive) return;
    const canvas = liveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;
    const frameIntervalMs = 42;
    const resize = () => {
      if (contained && canvas.parentElement) {
        canvas.width = canvas.parentElement.clientWidth || 480;
        canvas.height = canvas.parentElement.clientHeight || 320;
      } else {
        const scale = 0.75;
        canvas.width = Math.max(320, Math.floor(window.innerWidth * scale));
        canvas.height = Math.max(240, Math.floor(window.innerHeight * scale));
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const drops = Array.from({ length: 72 }, () => ({
      x: Math.random() * (canvas.width || 960),
      y: Math.random() * (canvas.height || 640),
      len: 12 + Math.random() * 20,
      spd: 4.5 + Math.random() * 6.5,
      alpha: 0.14 + Math.random() * 0.28,
    }));

    const stars = Array.from({ length: 50 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.65,
      r: 0.7 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    }));

    let t = 0;
    const draw = (now: number) => {
      rafId = window.requestAnimationFrame(draw);
      if (document.hidden) return;
      if (now - lastDraw < frameIntervalMs) return;
      lastDraw = now;

      t += isPlaying ? 0.044 : 0.024;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (preset === 'live-aurora-wave') {
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#040b18');
        bg.addColorStop(0.55, '#071b2b');
        bg.addColorStop(1, '#020617');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        for (const s of stars) {
          const a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.8 + s.phase));
          ctx.fillStyle = `rgba(226, 232, 240, ${a})`;
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
          ctx.fill();
        }

        const ribbons = [
          { base: 0.34, amp: 52, col1: 'rgba(52, 211, 153, 0.36)', col2: 'rgba(56, 189, 248, 0.04)' },
          { base: 0.44, amp: 66, col1: 'rgba(56, 189, 248, 0.30)', col2: 'rgba(168, 85, 247, 0.04)' },
          { base: 0.28, amp: 40, col1: 'rgba(167, 139, 250, 0.24)', col2: 'rgba(52, 211, 153, 0.03)' },
        ];
        ribbons.forEach((rb, idx) => {
          const grad = ctx.createLinearGradient(0, h * (rb.base - 0.15), 0, h * (rb.base + 0.28));
          grad.addColorStop(0, rb.col2);
          grad.addColorStop(0.45, rb.col1);
          grad.addColorStop(1, rb.col2);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, h * rb.base);
          for (let x = 0; x <= w; x += 36) {
            const y =
              h * rb.base +
              Math.sin(x * 0.0032 + t * (1 + idx * 0.25) + idx) * rb.amp +
              Math.cos(x * 0.0056 - t * 0.8) * (rb.amp * 0.4);
            ctx.lineTo(x, y);
          }
          ctx.lineTo(w, h * (rb.base + 0.26));
          ctx.lineTo(0, h * (rb.base + 0.26));
          ctx.closePath();
          ctx.fill();
        });
      } else {
        // live-rain-glass
        const bg = ctx.createLinearGradient(0, 0, w * 0.4, h);
        bg.addColorStop(0, '#0c1f2e');
        bg.addColorStop(0.5, '#133146');
        bg.addColorStop(1, '#08131d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        const bokeh = [
          { cx: 0.22, cy: 0.28, r: 0.16, col: 'rgba(125, 211, 252, 0.16)' },
          { cx: 0.76, cy: 0.36, r: 0.2, col: 'rgba(110, 231, 183, 0.14)' },
          { cx: 0.54, cy: 0.72, r: 0.18, col: 'rgba(56, 189, 248, 0.14)' },
        ];
        for (const b of bokeh) {
          const rad = Math.min(w, h) * b.r;
          const g = ctx.createRadialGradient(b.cx * w, b.cy * h, 0, b.cx * w, b.cy * h, rad);
          g.addColorStop(0, b.col);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(b.cx * w, b.cy * h, rad, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.lineCap = 'round';
        for (const d of drops) {
          d.y += d.spd * (isPlaying ? 1.6 : 1.3);
          d.x -= 0.9;
          if (d.y > h + 30) {
            d.y = -30;
            d.x = Math.random() * w;
          }
          if (d.x < -20) d.x = w + 10;
          ctx.strokeStyle = `rgba(186, 230, 253, ${d.alpha})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - 2.4, d.y + d.len);
          ctx.stroke();
        }
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isCanvasLive, preset, isPlaying, contained]);

  return (
    <div
      className={`${
        contained ? 'absolute' : 'fixed'
      } inset-0 z-0 overflow-hidden pointer-events-none select-none bg-slate-950`}
    >
      {/* Unique OS Default / Curated 4K Depth Wallpapers */}
      {uploadedUrl && (
        <>
          <img
            src={uploadedUrl}
            alt="Catalyst OS Wallpaper"
            className="w-full h-full object-cover transform-gpu transition-opacity duration-500"
          />
          <div
            className={`absolute inset-0 transition-opacity duration-1000 ${
              isPlaying ? 'opacity-26' : 'opacity-14'
            }`}
            style={{
              background:
                'radial-gradient(circle at 50% 45%, rgba(16, 185, 129, 0.14), transparent 60%), linear-gradient(180deg, rgba(2, 6, 23, 0.12) 0%, rgba(2, 6, 23, 0.28) 100%)',
            }}
          />
        </>
      )}

      {/* 20 OS-Level Normal Wallpapers */}
      {normalDef && (
        <>
          <img
            src={normalDef.imageUrl}
            alt={normalDef.label}
            className="w-full h-full object-cover transform-gpu transition-opacity duration-500"
          />
          <div
            className={`absolute inset-0 transition-opacity duration-1000 ${
              isPlaying ? 'opacity-22' : 'opacity-10'
            }`}
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.10), transparent 65%)',
            }}
          />
        </>
      )}

      {/* 20 OS-Level 60fps Live Anime Wallpapers */}
      {isLiveAnime && (
        <AnimeLiveWallpaperCanvas
          presetId={preset}
          isPlaying={isPlaying}
          contained={contained}
        />
      )}

      {/* Smooth loading layer while user-selected custom wallpaper hydrates from IndexedDB */}
      {isLoadingUserCustom && (
        <div className="absolute inset-0">
          <img
            src={UNIQUE_DEFAULT_WALLPAPER.imageUrl}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover opacity-55 blur-xl scale-105"
          />
          <div className="absolute inset-0 bg-slate-950/35 backdrop-blur-md" />
        </div>
      )}

      {/* Custom Uploaded 4K Light Photo / GIF / Live Video Wallpaper */}
      {preset === 'custom-upload' && customWallpaperUrl && (
        <>
          {customWallpaperType === 'video' ? (
            <video
              key={customWallpaperUrl}
              src={customWallpaperUrl}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover transition-opacity duration-700"
            />
          ) : (
            <img
              src={customWallpaperUrl}
              alt="Custom 4K wallpaper"
              className="w-full h-full object-cover transition-opacity duration-500"
              referrerPolicy="no-referrer"
            />
          )}
        </>
      )}

      {/* 4K Light Silk Daylight */}
      {preset === 'light-silk-4k' && (
        <img
          src={BUILTIN_4K_LIGHT_URLS.silk}
          alt="4K Daylight Silk light wallpaper"
          className="w-full h-full object-cover"
        />
      )}

      {/* 4K Alpine Crest Light */}
      {preset === 'light-meadow-4k' && (
        <img
          src={BUILTIN_4K_LIGHT_URLS.meadow}
          alt="4K Alpine Crest light wallpaper"
          className="w-full h-full object-cover"
        />
      )}

      {/* Real-time 60fps Live Aurora / Rain Wallpapers */}
      {isCanvasLive && <canvas ref={liveCanvasRef} className="w-full h-full block" />}

      {/* Liquid Glass Prism Wallpaper */}
      {preset === 'glass-prism' && (
        <>
          <img
            src={ASSETS.glassWallpaper}
            alt="Translucent liquid glass refraction wallpaper"
            className="w-full h-full object-cover transform-gpu"
            referrerPolicy="no-referrer"
          />
          <div
            className={`absolute inset-0 transition-opacity duration-1000 ${
              isPlaying ? 'opacity-45' : 'opacity-28'
            }`}
            style={{
              background:
                'radial-gradient(circle at 28% 24%, rgba(165, 243, 252, 0.22), transparent 46%), radial-gradient(circle at 72% 70%, rgba(110, 231, 183, 0.2), transparent 52%), linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(6, 24, 34, 0.24) 100%)',
            }}
          />
        </>
      )}

      {/* Fallback Scenic Valley Casual */}
      {preset === 'scenic-valley' && (
        <>
          <img
            src={ASSETS.scenicValleyWallpaper}
            alt="Scenic twilight mountain valley and calm lake"
            className="w-full h-full object-cover transform-gpu"
            referrerPolicy="no-referrer"
          />
          <div
            className={`absolute inset-0 transition-opacity duration-1000 ${
              isPlaying ? 'opacity-30' : 'opacity-15'
            }`}
            style={{
              background:
                'radial-gradient(circle at 60% 78%, rgba(110, 231, 183, 0.22), transparent 52%), linear-gradient(180deg, rgba(15, 32, 46, 0.12) 0%, rgba(10, 24, 34, 0.26) 100%)',
            }}
          />
        </>
      )}

      {/* Soft Floating Teal Spheres (60fps Low-CPU Ambient Orbs) */}
      {preset === 'teal-spheres' && (
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, #0d2a34 0%, #164e63 45%, #0f172a 100%)',
          }}
        >
          <div
            className={`absolute -top-20 -left-16 w-[44vw] h-[44vw] rounded-full blur-3xl animate-orb-a transition-transform duration-1000 ${
              isPlaying ? 'opacity-65 scale-105' : 'opacity-45 scale-100'
            }`}
            style={{ background: 'radial-gradient(circle, rgba(94, 234, 212, 0.45), rgba(15, 118, 110, 0.08))' }}
          />
          <div
            className={`absolute bottom-[-10vh] right-[-8vw] w-[48vw] h-[48vw] rounded-full blur-3xl animate-orb-b transition-transform duration-1000 ${
              isPlaying ? 'opacity-60 scale-105' : 'opacity-40 scale-100'
            }`}
            style={{ background: 'radial-gradient(circle, rgba(134, 213, 168, 0.42), rgba(14, 116, 144, 0.08))' }}
          />
          <div
            className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[28vw] h-[28vw] rounded-full blur-3xl opacity-35"
            style={{ background: 'radial-gradient(circle, rgba(186, 230, 253, 0.35), transparent)' }}
          />
        </div>
      )}

      {/* Dynamic Album Aura */}
      {preset === 'album-aura' && (
        <div
          className="absolute inset-0 transition-all duration-1000"
          style={{
            background: `radial-gradient(circle at 22% 28%, ${c1}cc 0%, transparent 56%), radial-gradient(circle at 78% 72%, ${c2}cc 0%, transparent 58%), ${c3}`,
          }}
        >
          <div
            className={`absolute inset-0 animate-orb-a opacity-45 blur-3xl ${
              isPlaying ? 'scale-110' : 'scale-100'
            }`}
            style={{
              background: `radial-gradient(circle at 65% 30%, ${c2}88, transparent 50%)`,
            }}
          />
        </div>
      )}

      {/* Night Drive Minimal */}
      {preset === 'night-drive' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 20%, rgba(20, 42, 52, 0.55) 0%, rgba(6, 10, 16, 0.96) 70%, #030712 100%)',
          }}
        />
      )}

      {/* Brightness Dimmer Overlay */}
      {brightnessDim > 0 && (
        <div
          className="absolute inset-0 bg-black transition-opacity duration-300"
          style={{ opacity: Math.min(0.75, brightnessDim / 100) }}
        />
      )}
    </div>
  );
};

