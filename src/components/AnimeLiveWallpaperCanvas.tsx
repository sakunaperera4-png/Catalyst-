import React, { useEffect, useRef } from 'react';
import {
  getLiveAnimeWallpaper,
  type LiveAnimeWallpaperId,
} from '../data/wallpapersCatalog';

interface AnimeLiveWallpaperCanvasProps {
  presetId: LiveAnimeWallpaperId;
  isPlaying: boolean;
  contained?: boolean;
}

export const AnimeLiveWallpaperCanvas: React.FC<AnimeLiveWallpaperCanvasProps> = ({
  presetId,
  isPlaying,
  contained = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scene = getLiveAnimeWallpaper(presetId);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !scene) return;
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

    const particles = Array.from({ length: 55 }, (_, idx) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0014,
      vy: 0.0005 + Math.random() * 0.0016,
      size: 2 + Math.random() * 4.5,
      phase: (idx * 0.618) % (Math.PI * 2),
      rot: Math.random() * Math.PI * 2,
    }));

    const stars = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.68,
      r: 0.6 + Math.random() * 1.5,
      twinkle: Math.random() * Math.PI * 2,
    }));

    let t = 0;
    const draw = (now: number) => {
      rafId = window.requestAnimationFrame(draw);
      if (document.hidden) return;
      if (now - lastDraw < frameIntervalMs) return;
      lastDraw = now;

      const speedMul = isPlaying ? 1.45 : 1;
      t += 0.036 * speedMul;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // 1. Anime Cel Gradient Sky
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, scene.skyTop);
      sky.addColorStop(0.56, scene.skyMid);
      sky.addColorStop(1, scene.skyBot);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // 2. Twinkling Sky Stars (night/twilight scenes)
      if (scene.particleKind !== 'sky-islands') {
        for (const s of stars) {
          const alpha = 0.22 + 0.48 * (0.5 + 0.5 * Math.sin(t * 1.7 + s.twinkle));
          ctx.fillStyle = `rgba(241, 245, 249, ${alpha})`;
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Celestial Moon / Sun / Nebula Core
      const celX = w * 0.72;
      const celY = h * (scene.particleKind === 'fuji-dawn' ? 0.42 : 0.28);
      const celR = Math.min(w, h) * 0.11;
      const halo = ctx.createRadialGradient(celX, celY, celR * 0.2, celX, celY, celR * 2.5);
      halo.addColorStop(0, scene.accent);
      halo.addColorStop(0.35, `${scene.accent}44`);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(celX, celY, celR * 2.5, 0, Math.PI * 2);
      ctx.fill();

      if (
        scene.particleKind === 'cherry-moon' ||
        scene.particleKind === 'samurai-reeds' ||
        scene.particleKind === 'ocean-train' ||
        scene.particleKind === 'meteor' ||
        scene.particleKind === 'fuji-dawn'
      ) {
        ctx.fillStyle = scene.accent;
        ctx.beginPath();
        ctx.arc(celX, celY, celR * 0.68, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Scene-Specific Anime Architecture / Horizon Elements
      if (scene.particleKind === 'aurora-peak') {
        const rib = ctx.createLinearGradient(0, h * 0.15, 0, h * 0.5);
        rib.addColorStop(0, 'rgba(0,0,0,0)');
        rib.addColorStop(0.5, 'rgba(110, 231, 183, 0.34)');
        rib.addColorStop(1, 'rgba(56, 189, 248, 0.04)');
        ctx.fillStyle = rib;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.34);
        for (let x = 0; x <= w; x += 24) {
          ctx.lineTo(x, h * 0.34 + Math.sin(x * 0.003 + t * 1.1) * 48);
        }
        ctx.lineTo(w, h * 0.54);
        ctx.lineTo(0, h * 0.54);
        ctx.closePath();
        ctx.fill();
      }

      if (scene.particleKind === 'meteor' || scene.particleKind === 'starlight-gate') {
        const mProgress = (t * 0.22) % 1;
        const mx = w * (0.15 + mProgress * 0.72);
        const my = h * (0.12 + mProgress * 0.32);
        const mGrad = ctx.createLinearGradient(mx - 140, my - 56, mx, my);
        mGrad.addColorStop(0, 'rgba(165, 243, 252, 0)');
        mGrad.addColorStop(1, scene.accent);
        ctx.strokeStyle = mGrad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(mx - 140, my - 56);
        ctx.lineTo(mx, my);
        ctx.stroke();
      }

      // Layered anime mountain / skyline silhouette
      ctx.fillStyle = 'rgba(7, 11, 22, 0.58)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      if (scene.particleKind === 'fuji-dawn') {
        ctx.lineTo(0, h * 0.76);
        ctx.lineTo(w * 0.34, h * 0.74);
        ctx.lineTo(w * 0.5, h * 0.44);
        ctx.lineTo(w * 0.66, h * 0.74);
        ctx.lineTo(w, h * 0.76);
      } else if (
        scene.particleKind === 'rain' ||
        scene.particleKind === 'cyber-holo' ||
        scene.particleKind === 'bullet-train' ||
        scene.particleKind === 'rooftop'
      ) {
        ctx.lineTo(0, h * 0.72);
        const towers = 16;
        for (let i = 0; i < towers; i++) {
          const tx = (i / towers) * w;
          const tw = w / towers;
          const th = h * (0.58 + ((i * 37) % 5) * 0.045);
          ctx.lineTo(tx, th);
          ctx.lineTo(tx + tw * 0.9, th);
        }
      } else {
        for (let x = 0; x <= w; x += 28) {
          const ridge =
            h * 0.72 -
            Math.sin(x * 0.0022 + scene.sceneNumber) * (h * 0.075) -
            Math.cos(x * 0.0055) * (h * 0.03);
          ctx.lineTo(x, ridge);
        }
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Torii Gate silhouette for Kyoto/Sakura/Maple/Moon scenes
      if (
        scene.particleKind === 'cherry-moon' ||
        scene.particleKind === 'snow-lantern' ||
        scene.particleKind === 'maple'
      ) {
        const gx = w * 0.5;
        const gy = h * 0.82;
        const gw = Math.min(w * 0.16, 170);
        const gh = Math.min(h * 0.22, 165);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(gx - gw * 0.34, gy - gh, gw * 0.09, gh);
        ctx.fillRect(gx + gw * 0.25, gy - gh, gw * 0.09, gh);
        ctx.fillRect(gx - gw * 0.54, gy - gh, gw * 1.08, gh * 0.12);
        ctx.fillRect(gx - gw * 0.44, gy - gh * 0.76, gw * 0.88, gh * 0.08);
      }

      // Ocean Train gliding silhouette
      if (scene.particleKind === 'ocean-train' || scene.particleKind === 'bullet-train') {
        const trainX = ((t * 95) % (w + 460)) - 420;
        const trainY = h * 0.79;
        ctx.fillStyle = '#030712';
        ctx.fillRect(0, trainY + 18, w, 3);
        ctx.fillRect(trainX, trainY, 360, 18);
        ctx.fillStyle = scene.accent;
        for (let win = 0; win < 10; win++) {
          ctx.fillRect(trainX + 18 + win * 34, trainY + 4, 20, 7);
        }
      }

      // Foreground valley floor
      ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 32) {
        ctx.lineTo(
          x,
          h * 0.84 + Math.sin(x * 0.003 + 1.2) * (h * 0.025)
        );
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // 5. Animated Anime Atmospheric Particles (Sakura / Rain / Fireflies / Lanterns / Snow / Runes)
      for (const p of particles) {
        if (scene.particleKind === 'rain' || scene.particleKind === 'golden-rain') {
          p.y += p.vy * 8 * speedMul;
          p.x -= 0.0009 * speedMul;
          if (p.y > 1.05) {
            p.y = -0.05;
            p.x = Math.random();
          }
          if (p.x < -0.05) p.x = 1.02;
          ctx.strokeStyle = `${scene.accent}66`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(p.x * w, p.y * h);
          ctx.lineTo(p.x * w - 4, p.y * h + p.size * 5.2);
          ctx.stroke();
        } else if (
          scene.particleKind === 'harbor-lanterns' ||
          scene.particleKind === 'firefly' ||
          scene.particleKind === 'abyss'
        ) {
          p.y -= p.vy * 0.65 * speedMul;
          p.x += Math.sin(t + p.phase) * 0.0006;
          if (p.y < -0.05) {
            p.y = 1.04;
            p.x = Math.random();
          }
          const glow = 0.45 + 0.45 * Math.sin(t * 2.2 + p.phase);
          ctx.fillStyle = scene.accent;
          ctx.globalAlpha = glow;
          ctx.beginPath();
          ctx.arc(p.x * w, p.y * h, p.size * 0.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else {
          // Sakura petals, maple leaves, snow, sky dust, crystal shards
          p.y += p.vy * (scene.particleKind === 'snow-lantern' ? 0.75 : 0.9) * speedMul;
          p.x += (Math.sin(t * 1.1 + p.phase) * 0.0007 + 0.00035) * speedMul;
          p.rot += 0.025 * speedMul;
          if (p.y > 1.05) {
            p.y = -0.05;
            p.x = Math.random();
          }
          if (p.x > 1.04) p.x = -0.02;

          ctx.save();
          ctx.translate(p.x * w, p.y * h);
          ctx.rotate(p.rot);
          ctx.fillStyle = scene.accent;
          ctx.globalAlpha = 0.72;
          if (scene.particleKind === 'crystal-runes') {
            ctx.beginPath();
            ctx.moveTo(0, -p.size);
            ctx.lineTo(p.size * 0.7, 0);
            ctx.lineTo(0, p.size);
            ctx.lineTo(-p.size * 0.7, 0);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [scene, isPlaying, contained]);

  if (!scene) return null;

  return <canvas ref={canvasRef} className="w-full h-full block" />;
};
