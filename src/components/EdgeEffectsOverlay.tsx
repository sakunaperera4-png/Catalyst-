import React, { useEffect, useRef } from 'react';
import type { Track } from '../data/musicData';
import {
  CHARGING_ANIMATION_STYLES,
  DEFAULT_SNOW_CONFIG,
  SNOW_PALETTES,
  normalizeEdgeEffectId,
  type ChargingAnimationStyle,
  type EdgeVisualizerConfig,
  type SnowSettingsConfig,
} from '../data/osEffects';
import { audioEngine } from '../audio/synthAudioEngine';

interface EdgeEffectsOverlayProps {
  snowEnabled: boolean;
  snowConfig?: SnowSettingsConfig;
  snowClearSignal?: number;
  edgeConfig: EdgeVisualizerConfig;
  isAudioActive: boolean;
  volume: number;
  activeTrack: Track | null;
  musicWidgetStyle?: ChargingAnimationStyle;
  isCharging?: boolean;
  chargingStyle?: ChargingAnimationStyle;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  hueShift: number;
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
  if (Number.isNaN(n)) return [110, 231, 183];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function createParticles(count: number): Particle[] {
  return Array.from({ length: count }, (_, idx) => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.0007,
    vy: 0.0005 + Math.random() * 0.0014,
    r: Math.random(), // normalized 0..1 seed
    alpha: 0.38 + Math.random() * 0.58,
    phase: Math.random() * Math.PI * 2,
    hueShift: (idx * 29) % 360,
    colorIdx: idx,
  }));
}

const PILE_COLS = 120;

export const EdgeEffectsOverlay: React.FC<EdgeEffectsOverlayProps> = ({
  snowEnabled,
  snowConfig = DEFAULT_SNOW_CONFIG,
  snowClearSignal = 0,
  edgeConfig,
  isAudioActive,
  volume,
  activeTrack,
  musicWidgetStyle = 'cryo-snowfall',
  isCharging = false,
  chargingStyle = 'plasma-vortex',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const snowRef = useRef<Particle[]>([]);
  const fxParticlesRef = useRef<Particle[]>([]);
  const chargeParticlesRef = useRef<Particle[]>([]);
  const pileRef = useRef<Float32Array>(new Float32Array(PILE_COLS));
  const envBassRef = useRef(0.15);
  const envEnergyRef = useRef(0.18);
  const effectId = normalizeEdgeEffectId(edgeConfig.effectId);

  const primaryHex =
    edgeConfig.colorMode === 'track' && activeTrack?.auraColors?.[0]
      ? activeTrack.auraColors[0]
      : edgeConfig.customColor || '#6ee7b7';
  const secondaryHex =
    edgeConfig.colorMode === 'track' && activeTrack?.auraColors?.[1]
      ? activeTrack.auraColors[1]
      : '#38bdf8';

  // Reset snow pile on explicit Clear/Melt signal
  useEffect(() => {
    if (snowClearSignal > 0) {
      pileRef.current.fill(0);
    }
  }, [snowClearSignal]);

  // Slowly melt pile if bottom pile disabled or snow disabled
  useEffect(() => {
    if (!snowEnabled || !snowConfig.bottomPileEnabled) {
      pileRef.current.fill(0);
    }
  }, [snowEnabled, snowConfig.bottomPileEnabled]);

  useEffect(() => {
    if (!snowEnabled && effectId === 'off' && !isCharging) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    if (isCharging && chargeParticlesRef.current.length === 0) {
      chargeParticlesRef.current = Array.from({ length: 28 }, (_, idx) => ({
        x: 0.5 + (Math.random() - 0.5) * 0.08,
        y: 0.8 + Math.random() * 0.22,
        vx: (Math.random() - 0.5) * 0.0014,
        vy: 0.0018 + Math.random() * 0.0026,
        r: Math.random(),
        alpha: 0.45 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        hueShift: (idx * 37) % 360,
        colorIdx: idx,
      }));
    }

    const qualityScale =
      edgeConfig.quality === 'low' ? 0.58 : edgeConfig.quality === 'medium' ? 0.8 : 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.35);

    const resize = () => {
      canvas.width = Math.max(320, Math.floor(window.innerWidth * dpr * qualityScale));
      canvas.height = Math.max(240, Math.floor(window.innerHeight * dpr * qualityScale));
    };
    resize();
    window.addEventListener('resize', resize);

    const maxSnowPool = Math.max(
      140,
      Math.round(snowConfig.baseCount * (snowConfig.audioReactive ? 2.2 : 1.15))
    );
    if (snowRef.current.length !== maxSnowPool) {
      snowRef.current = createParticles(maxSnowPool);
    }

    const fxCount =
      edgeConfig.quality === 'low' ? 32 : edgeConfig.quality === 'medium' ? 54 : 80;
    if (fxParticlesRef.current.length !== fxCount) {
      fxParticlesRef.current = createParticles(fxCount);
    }

    const [r1, g1, b1] = hexToRgb(primaryHex);
    const [r2, g2, b2] = hexToRgb(secondaryHex);

    const widgetStyleMeta =
      CHARGING_ANIMATION_STYLES.find((s) => s.id === musicWidgetStyle) ||
      CHARGING_ANIMATION_STYLES[2];
    const syncWithMusicWidget =
      snowConfig.palette === 'music-widget' || snowConfig.syncWithMusicWidget !== false;
    const prismPalette: [number, number, number][] = [
      [244, 114, 182],
      [168, 85, 247],
      [56, 189, 248],
      [110, 231, 183],
      [253, 224, 71],
    ];

    const paletteMeta =
      SNOW_PALETTES.find((p) => p.id === snowConfig.palette) || SNOW_PALETTES[0];
    const paletteColors: [number, number, number][] = syncWithMusicWidget
      ? musicWidgetStyle === 'prism-wave'
        ? prismPalette
        : [
            hexToRgb(widgetStyleMeta.primaryColor),
            hexToRgb(widgetStyleMeta.secondaryColor),
            [255, 255, 255],
          ]
      : snowConfig.palette === 'custom'
      ? [
          hexToRgb(snowConfig.customColor || '#e0f2fe'),
          hexToRgb('#ffffff'),
          hexToRgb(primaryHex),
        ]
      : snowConfig.palette === 'track-aura'
      ? [
          hexToRgb(activeTrack?.auraColors?.[0] || primaryHex),
          hexToRgb(activeTrack?.auraColors?.[1] || secondaryHex),
          [255, 255, 255],
        ]
      : paletteMeta.colors.map(hexToRgb);

    let rafId = 0;
    let lastDraw = 0;
    const frameIntervalMs = edgeConfig.quality === 'low' ? 36 : 28;
    const startTime = performance.now();

    const draw = (now: number) => {
      rafId = window.requestAnimationFrame(draw);
      if (document.hidden) return;
      if (now - lastDraw < frameIntervalMs) return;
      lastDraw = now;

      const t = (now - startTime) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      const scaleFactor = dpr * qualityScale;
      ctx.clearRect(0, 0, w, h);

      // Read live Web Audio spectrum, or synthesize smooth rhythmic envelope from active media state
      const live = audioEngine.getAudioMetrics();
      const bpm = activeTrack?.bpm || 112;
      const beatHz = bpm / 60;
      let rawBass = 0.08;
      let rawMid = 0.1;
      let rawTreble = 0.08;
      let rawEnergy = 0.1;

      if (live.hasLiveSpectrum) {
        rawBass = live.bass;
        rawMid = live.mid;
        rawTreble = live.treble;
        rawEnergy = live.energy;
      } else if (isAudioActive) {
        const beatPulse = Math.pow(0.5 + 0.5 * Math.sin(t * Math.PI * 2 * beatHz), 2.4);
        const phraseWave = 0.5 + 0.5 * Math.sin(t * 0.45);
        const volGain = 0.3 + volume * 0.7;
        rawBass = Math.min(1, (0.22 + beatPulse * 0.65) * volGain);
        rawMid = Math.min(1, (0.25 + phraseWave * 0.45) * volGain);
        rawTreble = Math.min(1, (0.18 + Math.abs(Math.cos(t * beatHz * 2)) * 0.45) * volGain);
        rawEnergy = Math.min(1, rawBass * 0.5 + rawMid * 0.3 + rawTreble * 0.2);
      } else {
        // Calm idle breathing
        rawBass = 0.06 + 0.03 * Math.sin(t * 0.7);
        rawEnergy = 0.08 + 0.04 * Math.cos(t * 0.5);
      }

      // Smooth attack / gentle release envelope
      envBassRef.current += (rawBass - envBassRef.current) * (rawBass > envBassRef.current ? 0.35 : 0.14);
      envEnergyRef.current += (rawEnergy - envEnergyRef.current) * (rawEnergy > envEnergyRef.current ? 0.32 : 0.12);

      const bass = envBassRef.current;
      const energy = envEnergyRef.current;

      // 1) Audio-Reactive Snow — Bottom One-Place Charging Fountain (default) or Top Rain
      if (snowEnabled && snowRef.current.length > 0) {
        const reactive = snowConfig.audioReactive;
        const sens = snowConfig.bassSensitivity;
        const emitterMode = snowConfig.emitterMode || 'bottom-fountain';
        // High bass -> dense fast big snowballs; calm/quiet -> fewer gentle snowballs
        const densityMultiplier = reactive
          ? isAudioActive
            ? 0.48 + bass * sens * 1.15
            : 0.45
          : 1;
        const activeSnowCount = Math.min(
          snowRef.current.length,
          Math.max(14, Math.round(snowConfig.baseCount * densityMultiplier))
        );

        const speedMultiplier = reactive
          ? isAudioActive
            ? 0.65 + bass * sens * 1.7
            : 0.55
          : 1;

        const sizeLerp = reactive
          ? isAudioActive
            ? Math.min(1, 0.18 + bass * sens * 0.72)
            : 0.16
          : 0.5;

        if (emitterMode === 'bottom-fountain') {
          // Bottom-center charging port emitter halo + beat pulse shockwaves matching Music Widget
          const nozzleR = (48 + bass * 58) * scaleFactor;
          const [nr, ng, nb] = paletteColors[0];
          const [sr, sg, sb] = paletteColors[1] || paletteColors[0];
          const nozzleGrad = ctx.createRadialGradient(
            w * 0.5,
            h,
            2 * scaleFactor,
            w * 0.5,
            h,
            nozzleR * 2.1
          );
          nozzleGrad.addColorStop(
            0,
            `rgba(255, 255, 255, ${isAudioActive ? 0.58 + bass * 0.34 : 0.28})`
          );
          nozzleGrad.addColorStop(
            0.38,
            `rgba(${nr}, ${ng}, ${nb}, ${isAudioActive ? 0.42 + bass * 0.32 : 0.18})`
          );
          nozzleGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = nozzleGrad;
          ctx.beginPath();
          ctx.arc(w * 0.5, h, nozzleR * 2.1, Math.PI, Math.PI * 2);
          ctx.fill();

          // Concentric beat shockwaves rising from bottom-center charging nozzle
          for (let wave = 0; wave < 3; wave++) {
            const waveCycle = (t * (isAudioActive ? 0.68 + bass * 0.55 : 0.26) + wave * 0.33) % 1;
            const waveR = Math.min(w, h) * (0.12 + waveCycle * 0.62);
            const waveAlpha = (1 - waveCycle) * (isAudioActive ? 0.22 + bass * 0.2 : 0.08);
            ctx.strokeStyle = `rgba(${nr}, ${ng}, ${nb}, ${waveAlpha})`;
            ctx.lineWidth = Math.max(1, (1.8 - waveCycle * 1.1) * scaleFactor);
            ctx.beginPath();
            ctx.arc(w * 0.5, h, waveR, Math.PI, Math.PI * 2);
            ctx.stroke();
          }

          for (let i = 0; i < activeSnowCount; i++) {
            const f = snowRef.current[i];
            const widgetSpeed = isAudioActive ? 0.85 + bass * 1.65 : 0.36;
            const riseBoost = snowConfig.fallSpeed * speedMultiplier * widgetSpeed * 1.95;
            const travelUp = Math.max(0, 1 - f.y); // 0 at bottom nozzle -> 1 at top
            f.y -= (Math.abs(f.vy) + 0.0016) * riseBoost;
            f.x +=
              f.vx * (1.5 + bass * 1.85) * (0.35 + travelUp * 1.85) +
              Math.sin(t * (1.8 + bass * 2.0) + f.phase) * (0.00028 + bass * 0.00045);

            // Respawn strictly at ONE tight bottom-center point matching the Music Widget
            if (f.y < -0.05 || f.x < -0.02 || f.x > 1.02 || f.y > 1.06) {
              f.y = 1.01 + Math.random() * 0.03;
              f.x = 0.5 + (Math.random() - 0.5) * 0.022;
              f.vx = (Math.random() - 0.5) * 0.0032;
              f.vy = 0.0022 + Math.random() * 0.0026;
            }

            const cx = f.x * w;
            const cy = f.y * h;
            const fadeTop = Math.min(1, Math.max(0, (f.y + 0.02) / 0.22));
            const fadeLaunch = Math.min(1, Math.max(0.3, (1.03 - f.y) / 0.05));
            const radiusBase =
              snowConfig.minSize +
              (snowConfig.maxSize - snowConfig.minSize) * (0.35 * f.r + 0.65 * sizeLerp);
            const radius =
              Math.max(1.8, radiusBase * (0.9 + bass * 0.42 + (1 - travelUp) * 0.25)) *
              scaleFactor;
            const [cr, cg, cb] =
              syncWithMusicWidget && musicWidgetStyle === 'prism-wave'
                ? prismPalette[f.colorIdx % prismPalette.length]
                : f.colorIdx % 2 === 0
                ? [nr, ng, nb]
                : [sr, sg, sb];
            const alpha =
              Math.min(0.95, f.alpha * (isAudioActive ? 0.85 : 0.5) * (0.72 + energy * 0.28)) *
              fadeTop *
              fadeLaunch;

            if (syncWithMusicWidget && musicWidgetStyle === 'emerald-surge' && f.colorIdx % 2 === 0) {
              const streakLen = radius * 3.6;
              const streakGrad = ctx.createLinearGradient(cx, cy - streakLen, cx, cy + streakLen);
              streakGrad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
              streakGrad.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, ${alpha * 0.78})`);
              streakGrad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
              ctx.strokeStyle = streakGrad;
              ctx.lineWidth = Math.max(1.4 * scaleFactor, radius * 0.65);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(cx, cy - streakLen * 0.45);
              ctx.lineTo(cx, cy + streakLen * 0.55);
              ctx.stroke();
            } else {
              const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.68);
              grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
              grad.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, ${alpha * 0.72})`);
              grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(cx, cy, radius * 1.68, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else {
          const maxPilePx = snowConfig.bottomPileEnabled
            ? snowConfig.maxPileHeightPx * scaleFactor
            : 0;
          const pile = pileRef.current;
          const colW = w / (PILE_COLS - 1);

          for (let i = 0; i < activeSnowCount; i++) {
            const f = snowRef.current[i];
            const fallBoost = snowConfig.fallSpeed * speedMultiplier;
            f.y += Math.abs(f.vy) * fallBoost;
            f.x +=
              f.vx * (0.45 + bass * 0.8) +
              Math.sin(t * (0.8 + bass * 1.6) + f.phase) * (0.0002 + bass * 0.00038);

            if (f.x > 1.03) f.x = -0.02;
            if (f.x < -0.03) f.x = 1.02;

            const colIdx = Math.max(
              0,
              Math.min(PILE_COLS - 1, Math.floor(f.x * (PILE_COLS - 1)))
            );
            const localPileH = snowConfig.bottomPileEnabled ? pile[colIdx] * scaleFactor : 0;
            const surfaceY = h - localPileH * 0.85;
            const flakeY = f.y * h;

            if (flakeY >= surfaceY || f.y > 1.02) {
              if (snowConfig.bottomPileEnabled && pile[colIdx] < snowConfig.maxPileHeightPx) {
                const deposit = (0.35 + f.r * 0.45) * (0.65 + sizeLerp * 0.85);
                pile[colIdx] = Math.min(snowConfig.maxPileHeightPx, pile[colIdx] + deposit);
                if (colIdx > 0) {
                  pile[colIdx - 1] = Math.min(
                    snowConfig.maxPileHeightPx,
                    pile[colIdx - 1] + deposit * 0.55
                  );
                }
                if (colIdx < PILE_COLS - 1) {
                  pile[colIdx + 1] = Math.min(
                    snowConfig.maxPileHeightPx,
                    pile[colIdx + 1] + deposit * 0.55
                  );
                }
              }
              f.y = -0.03;
              f.x = Math.random();
            }

            const radiusBase =
              snowConfig.minSize +
              (snowConfig.maxSize - snowConfig.minSize) * (0.3 * f.r + 0.7 * sizeLerp);
            const radius = Math.max(0.8, radiusBase) * scaleFactor;
            const [cr, cg, cb] = paletteColors[f.colorIdx % paletteColors.length];

            ctx.beginPath();
            ctx.arc(f.x * w, f.y * h, radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${Math.min(
              0.95,
              f.alpha * (0.65 + energy * 0.35)
            )})`;
            ctx.fill();

            if (radius > 3.2 * scaleFactor) {
              ctx.beginPath();
              ctx.arc(f.x * w, f.y * h, radius * 1.7, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, 0.14)`;
              ctx.fill();
            }
          }

          // Smooth lateral settling + render bottom snowbank mound
          if (snowConfig.bottomPileEnabled && maxPilePx > 0) {
            let totalHeight = 0;
            for (let c = 1; c < PILE_COLS - 1; c++) {
              const avg = (pile[c - 1] + pile[c] * 2 + pile[c + 1]) * 0.25;
              pile[c] = Math.max(0, avg - 0.0025);
              totalHeight += pile[c];
            }
            if (totalHeight > 0.5) {
              const topHex = paletteColors[0];
              const botHex = paletteColors[paletteColors.length - 1];
              const pileGrad = ctx.createLinearGradient(0, h - maxPilePx, 0, h);
              pileGrad.addColorStop(
                0,
                snowConfig.palette === 'custom'
                  ? `rgba(${topHex[0]}, ${topHex[1]}, ${topHex[2]}, 0.88)`
                  : paletteMeta.pileGradient[0]
              );
              pileGrad.addColorStop(
                1,
                snowConfig.palette === 'custom'
                  ? `rgba(${botHex[0]}, ${botHex[1]}, ${botHex[2]}, 0.55)`
                  : paletteMeta.pileGradient[1]
              );
              ctx.fillStyle = pileGrad;
              ctx.beginPath();
              ctx.moveTo(0, h);
              for (let c = 0; c < PILE_COLS; c++) {
                const px = c * colW;
                const py = h - pile[c] * scaleFactor;
                if (c === 0) {
                  ctx.lineTo(px, py);
                } else {
                  const prevX = (c - 1) * colW;
                  const prevY = h - pile[c - 1] * scaleFactor;
                  ctx.quadraticCurveTo(prevX, prevY, (prevX + px) * 0.5, (prevY + py) * 0.5);
                }
              }
              ctx.lineTo(w, h - pile[PILE_COLS - 1] * scaleFactor);
              ctx.lineTo(w, h);
              ctx.closePath();
              ctx.fill();

              // Crisp frosted top rim
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
              ctx.lineWidth = 1.2 * scaleFactor;
              ctx.beginPath();
              for (let c = 0; c < PILE_COLS; c++) {
                const px = c * colW;
                const py = h - pile[c] * scaleFactor;
                if (c === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.stroke();
            }
          }
        }
      }

      if (effectId === 'off') return;

      const reactEnergy = Math.max(0.14, energy);
      const sizeScale = Math.max(0.5, edgeConfig.size / 12) * (0.85 + bass * 0.55);

      switch (effectId) {
        case 'snowballs': {
          // Single bottom-center emitter halo + beat waves matching Music Widget
          const haloR = (46 + bass * 54) * scaleFactor;
          const [snR, snG, snB] = syncWithMusicWidget ? paletteColors[0] : [r2, g2, b2];
          const [snR2, snG2, snB2] = syncWithMusicWidget ? (paletteColors[1] || paletteColors[0]) : [r1, g1, b1];
          const baseHalo = ctx.createRadialGradient(w * 0.5, h, 2, w * 0.5, h, haloR * 2.0);
          baseHalo.addColorStop(0, `rgba(255, 255, 255, ${isAudioActive ? 0.56 + bass * 0.32 : 0.28})`);
          baseHalo.addColorStop(0.4, `rgba(${snR}, ${snG}, ${snB}, ${0.32 + reactEnergy * 0.3})`);
          baseHalo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = baseHalo;
          ctx.beginPath();
          ctx.arc(w * 0.5, h, haloR * 2.0, Math.PI, Math.PI * 2);
          ctx.fill();

          for (let wave = 0; wave < 2; wave++) {
            const waveCycle = (t * (isAudioActive ? 0.72 + bass * 0.55 : 0.28) + wave * 0.5) % 1;
            const waveR = Math.min(w, h) * (0.14 + waveCycle * 0.56);
            const waveAlpha = (1 - waveCycle) * (isAudioActive ? 0.22 + bass * 0.18 : 0.08);
            ctx.strokeStyle = `rgba(${snR}, ${snG}, ${snB}, ${waveAlpha})`;
            ctx.lineWidth = Math.max(1, (1.6 - waveCycle * 0.9) * scaleFactor);
            ctx.beginPath();
            ctx.arc(w * 0.5, h, waveR, Math.PI, Math.PI * 2);
            ctx.stroke();
          }

          for (const p of fxParticlesRef.current) {
            const travelUp = Math.max(0, 1 - p.y);
            const widgetSpeed = isAudioActive ? 0.9 + bass * 1.7 : 0.38;
            p.y -= (Math.abs(p.vy) + 0.0022) * widgetSpeed * 1.5;
            p.x +=
              p.vx * (1.45 + bass * 1.8) * (0.35 + travelUp * 1.8) +
              Math.sin(t * (1.8 + bass * 1.8) + p.phase) * (0.00035 + bass * 0.00045);
            if (p.y < -0.06 || p.x < -0.02 || p.x > 1.02 || p.y > 1.06) {
              p.y = 1.01 + Math.random() * 0.03;
              p.x = 0.5 + (Math.random() - 0.5) * 0.022;
              p.vx = (Math.random() - 0.5) * 0.0032;
              p.vy = 0.0022 + Math.random() * 0.0026;
            }
            const cx = p.x * w;
            const cy = p.y * h;
            const fadeTop = Math.min(1, Math.max(0, (p.y + 0.04) / 0.2));
            const radius = (3.4 + p.r * 6.5) * scaleFactor * sizeScale;
            const [cr, cg, cb] =
              syncWithMusicWidget && musicWidgetStyle === 'prism-wave'
                ? prismPalette[p.colorIdx % prismPalette.length]
                : p.colorIdx % 2 === 0
                ? [snR, snG, snB]
                : [snR2, snG2, snB2];
            const alpha = Math.min(0.95, p.alpha + 0.15) * fadeTop;

            if (syncWithMusicWidget && musicWidgetStyle === 'emerald-surge' && p.colorIdx % 2 === 0) {
              const streakLen = radius * 3.4;
              const streakGrad = ctx.createLinearGradient(cx, cy - streakLen, cx, cy + streakLen);
              streakGrad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
              streakGrad.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, ${alpha * 0.78})`);
              streakGrad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
              ctx.strokeStyle = streakGrad;
              ctx.lineWidth = Math.max(1.4 * scaleFactor, radius * 0.65);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(cx, cy - streakLen * 0.45);
              ctx.lineTo(cx, cy + streakLen * 0.55);
              ctx.stroke();
            } else {
              const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.45);
              grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
              grad.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, ${alpha * 0.7})`);
              grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(cx, cy, radius * 1.45, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          break;
        }

        case 'firefly': {
          for (const p of fxParticlesRef.current) {
            const wander = 0.6 + reactEnergy * 1.4;
            p.x += Math.sin(t * 0.7 + p.phase) * 0.00075 * wander + p.vx * 0.35;
            p.y += Math.cos(t * 0.55 + p.phase * 1.3) * 0.0006 * wander;
            if (p.x < -0.03) p.x = 1.03;
            if (p.x > 1.03) p.x = -0.03;
            if (p.y < -0.03) p.y = 1.03;
            if (p.y > 1.03) p.y = -0.03;

            const pulse =
              0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * (2.1 + bass * 2.5) + p.phase * 2), 2);
            const alpha = pulse * (0.42 + reactEnergy * 0.55);
            const cx = p.x * w;
            const cy = p.y * h;
            const haloR = (7 + p.r * 13) * scaleFactor * sizeScale;
            const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, haloR);
            grad.addColorStop(0, `rgba(254, 249, 195, ${alpha})`);
            grad.addColorStop(0.35, `rgba(${r1}, ${g1}, ${b1}, ${alpha * 0.58})`);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }

        case 'music-bars': {
          const barCount =
            edgeConfig.quality === 'low' ? 32 : edgeConfig.quality === 'medium' ? 48 : 64;
          const bw = w / barCount;
          const maxBarH = Math.min(h * 0.25, 130 * scaleFactor * sizeScale);
          for (let i = 0; i < barCount; i++) {
            const centerDist = Math.abs(i / barCount - 0.5) * 2;
            const bandBoost = centerDist < 0.35 ? bass : centerDist < 0.7 ? rawMid : rawTreble;
            const wave =
              0.22 +
              0.78 *
                Math.abs(
                  Math.sin(t * (isAudioActive ? 5.6 : 1.9) + i * 0.38) *
                    Math.cos(t * 2.5 - i * 0.19)
                );
            const bh = Math.max(
              4 * scaleFactor,
              maxBarH * wave * (0.35 + bandBoost * 0.85)
            );
            const x = i * bw + 1.5 * scaleFactor;
            const barW = Math.max(2 * scaleFactor, bw - 3 * scaleFactor);
            const grad = ctx.createLinearGradient(0, h, 0, h - bh);
            grad.addColorStop(0, `rgba(${r1}, ${g1}, ${b1}, 0.76)`);
            grad.addColorStop(1, `rgba(${r2}, ${g2}, ${b2}, 0.2)`);
            ctx.fillStyle = grad;
            ctx.fillRect(x, h - bh, barW, bh);
            ctx.fillStyle = 'rgba(255,255,255,0.6)';
            ctx.fillRect(x, h - bh - 3.5 * scaleFactor, barW, 2 * scaleFactor);
          }
          break;
        }

        case 'prism-sparks': {
          for (const p of fxParticlesRef.current) {
            p.x += (0.00055 + p.vx * 0.3) * (0.7 + bass * 1.4);
            p.y -= p.vy * (0.65 + reactEnergy * 1.35);
            if (p.y < -0.04) {
              p.y = 1.04;
              p.x = Math.random();
            }
            if (p.x > 1.04) p.x = -0.04;
            const hue = (p.hueShift + t * (36 + bass * 60)) % 360;
            const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 3 + p.phase));
            const s = (2.5 + p.r * 4.5) * scaleFactor * sizeScale;
            const cx = p.x * w;
            const cy = p.y * h;
            ctx.fillStyle = `hsla(${hue}, 92%, 72%, ${twinkle * (0.45 + reactEnergy * 0.5)})`;
            ctx.beginPath();
            ctx.moveTo(cx, cy - s);
            ctx.lineTo(cx + s * 0.72, cy);
            ctx.lineTo(cx, cy + s);
            ctx.lineTo(cx - s * 0.72, cy);
            ctx.closePath();
            ctx.fill();
          }
          break;
        }

        case 'ocean-waves': {
          const layers = 3;
          const step = Math.max(18, Math.floor(w / 42));
          for (let l = 0; l < layers; l++) {
            const baseH = (28 + l * 20) * scaleFactor * sizeScale * (0.7 + reactEnergy * 0.65);
            const alpha = 0.16 + l * 0.08;
            ctx.fillStyle =
              l % 2 === 0
                ? `rgba(${r1}, ${g1}, ${b1}, ${alpha})`
                : `rgba(${r2}, ${g2}, ${b2}, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(0, h);
            for (let x = 0; x <= w + step; x += step) {
              const waveY =
                Math.sin(x * 0.006 + t * (1.2 + l * 0.4 + bass * 0.8) + l * 1.5) *
                  (12 * scaleFactor * sizeScale * (0.7 + bass * 0.8)) +
                Math.cos(x * 0.012 - t * 1.1) * (6 * scaleFactor);
              ctx.lineTo(x, h - baseH + waveY);
            }
            ctx.lineTo(w, h);
            ctx.closePath();
            ctx.fill();
          }
          break;
        }

        case 'meteor-shower': {
          const count = Math.min(18, Math.max(6, Math.floor(fxParticlesRef.current.length / (3.5 - bass * 1.2))));
          for (let i = 0; i < count; i++) {
            const seed = (i * 0.6180339) % 1;
            const speed = (0.24 + (i % 4) * 0.08) * (0.7 + bass * 1.3);
            const cycle = (t * speed + seed) % 1;
            const sx = (seed * 1.3 - 0.15 + cycle * 0.85) * w;
            const sy = (-0.1 + cycle * 1.15) * h;
            const tailLen = (50 + (i % 3) * 28) * scaleFactor * sizeScale;
            const grad = ctx.createLinearGradient(sx, sy, sx - tailLen, sy - tailLen * 0.55);
            grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
            grad.addColorStop(0.35, `rgba(${r1}, ${g1}, ${b1}, ${0.5 + bass * 0.4})`);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = (1.5 + (i % 2)) * scaleFactor;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx - tailLen, sy - tailLen * 0.55);
            ctx.stroke();
          }
          break;
        }

        case 'glass-bubbles': {
          for (const p of fxParticlesRef.current) {
            p.y -= p.vy * (0.7 + reactEnergy * 1.25);
            p.x += Math.sin(t * 1.2 + p.phase) * 0.00045;
            if (p.y < -0.06) {
              p.y = 1.06;
              p.x = Math.random();
            }
            const cx = p.x * w;
            const cy = p.y * h;
            const radius = (4.5 + p.r * 9.5) * scaleFactor * sizeScale;
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${r2}, ${g2}, ${b2}, ${p.alpha * (0.12 + bass * 0.14)})`;
            ctx.fill();
            ctx.strokeStyle = `rgba(255, 255, 255, ${p.alpha * (0.35 + reactEnergy * 0.3)})`;
            ctx.lineWidth = 1.1 * scaleFactor;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(
              cx - radius * 0.34,
              cy - radius * 0.34,
              Math.max(1.2, radius * 0.18),
              0,
              Math.PI * 2
            );
            ctx.fillStyle = 'rgba(255,255,255,0.68)';
            ctx.fill();
          }
          break;
        }

        case 'aurora-ribbons': {
          const bands = 3;
          const step = Math.max(24, Math.floor(w / 32));
          for (let b = 0; b < bands; b++) {
            const baseY = h * (0.14 + b * 0.08);
            const amp = (26 + b * 14) * scaleFactor * sizeScale;
            const grad = ctx.createLinearGradient(0, baseY - amp, 0, baseY + amp * 2.2);
            grad.addColorStop(0, 'rgba(0,0,0,0)');
            grad.addColorStop(
              0.45,
              b % 2 === 0
                ? `rgba(${r1}, ${g1}, ${b1}, ${0.18 + reactEnergy * 0.24})`
                : `rgba(${r2}, ${g2}, ${b2}, ${0.16 + reactEnergy * 0.22})`
            );
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            for (let x = 0; x <= w + step; x += step) {
              const y =
                baseY + Math.sin(x * 0.004 + t * (0.55 + b * 0.2 + bass * 0.5) + b) * amp;
              ctx.lineTo(x, y);
            }
            ctx.lineTo(w, baseY + amp * 2.2);
            ctx.lineTo(0, baseY + amp * 2.2);
            ctx.closePath();
            ctx.fill();
          }
          break;
        }

        case 'cyber-rain': {
          for (const p of fxParticlesRef.current) {
            p.y += p.vy * (2.1 + bass * 3.4);
            if (p.y > 1.08) {
              p.y = -0.08;
              p.x = Math.random();
            }
            const cx = p.x * w;
            const cy = p.y * h;
            const streak = (16 + p.r * 22) * scaleFactor * sizeScale;
            const grad = ctx.createLinearGradient(cx, cy, cx, cy - streak);
            grad.addColorStop(0, `rgba(${r1}, ${g1}, ${b1}, ${Math.min(0.95, 0.78 * p.alpha)})`);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = (1.3 + p.r * 1.1) * scaleFactor;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx, cy - streak);
            ctx.stroke();
          }
          break;
        }

        case 'ember-float': {
          for (const p of fxParticlesRef.current) {
            p.y -= p.vy * (0.9 + bass * 1.6);
            p.x += Math.sin(t * 1.6 + p.phase) * 0.0009;
            if (p.y < -0.04) {
              p.y = 1.04;
              p.x = Math.random();
            }
            const cx = p.x * w;
            const cy = p.y * h;
            const flicker = 0.45 + 0.55 * Math.sin(t * (6 + bass * 5) + p.phase * 3);
            const r = (1.8 + p.r * 3.2) * scaleFactor * sizeScale;
            ctx.fillStyle = `rgba(251, 146, 60, ${p.alpha * flicker * 0.85})`;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(254, 240, 138, ${p.alpha * flicker * 0.75})`;
            ctx.beginPath();
            ctx.arc(cx, cy, r * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
      }
      // 3) Live Ambient Bottom-Edge Charging Energy Glow & Sparks (while charger is plugged in)
      if (isCharging) {
        const chMeta =
          CHARGING_ANIMATION_STYLES.find((s) => s.id === chargingStyle) ||
          CHARGING_ANIMATION_STYLES[0];
        const [cr1, cg1, cb1] = hexToRgb(chMeta.primaryColor);
        const [cr2, cg2, cb2] = hexToRgb(chMeta.secondaryColor);
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.6);
        const arcR = Math.min(w, h) * (0.14 + pulse * 0.035);
        const cGrad = ctx.createRadialGradient(w * 0.5, h, 2, w * 0.5, h, arcR * 1.6);
        cGrad.addColorStop(0, `rgba(${cr2}, ${cg2}, ${cb2}, ${0.38 + pulse * 0.16})`);
        cGrad.addColorStop(0.45, `rgba(${cr1}, ${cg1}, ${cb1}, ${0.18 + pulse * 0.1})`);
        cGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.arc(w * 0.5, h, arcR * 1.6, Math.PI, Math.PI * 2);
        ctx.fill();

        for (const p of chargeParticlesRef.current) {
          p.y -= p.vy;
          p.x += p.vx + Math.sin(t * 2.4 + p.phase) * 0.0003;
          if (p.y < 0.72 || p.x < 0.25 || p.x > 0.75) {
            p.y = 1.01 + Math.random() * 0.03;
            p.x = 0.5 + (Math.random() - 0.5) * 0.06;
          }
          const fade = Math.min(1, Math.max(0, (p.y - 0.72) / 0.18));
          const rad = (2.1 + p.r * 3.4) * scaleFactor;
          const isEven = p.colorIdx % 2 === 0;
          const [pr, pg, pb] = isEven ? [cr1, cg1, cb1] : [cr2, cg2, cb2];
          ctx.fillStyle = `rgba(${pr}, ${pg}, ${pb}, ${p.alpha * fade * 0.85})`;
          ctx.beginPath();
          ctx.arc(p.x * w, p.y * h, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, [
    snowEnabled,
    snowConfig,
    effectId,
    edgeConfig.quality,
    edgeConfig.size,
    isAudioActive,
    volume,
    activeTrack?.bpm,
    activeTrack?.auraColors,
    primaryHex,
    secondaryHex,
    musicWidgetStyle,
    isCharging,
    chargingStyle,
  ]);

  if (!snowEnabled && effectId === 'off' && !isCharging) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 w-screen h-screen z-[25]"
    />
  );
};
