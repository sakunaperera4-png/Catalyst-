import type { AdaptiveClockMaskShape } from '../data/osEffects';

export interface WallpaperClockAnalysis {
  suggestedColor: string;
  secondaryGlow: string;
  needsDarkScrim: boolean;
  foregroundCutoutUrl: string | null;
  topLuminance: number;
  subjectOverlapRatio: number;
  subjectPeakPct?: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b]
    .map((c) => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0'))
    .join('')}`;
}

function colorDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11);
}

/**
 * Generates a clean geometric depth silhouette when no static image pixels
 * are available (e.g. Live 60fps canvas or video wallpapers with geometric mask).
 */
function buildGeometricFallbackCutout(
  maskShape: AdaptiveClockMaskShape,
  horizonCutoffPct: number
): string | null {
  if (maskShape === 'none' || maskShape === 'auto-depth' || typeof document === 'undefined') {
    return null;
  }
  const w = 640;
  const h = 400;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const horizonY = Math.floor((clamp(horizonCutoffPct, 25, 82) / 100) * h);
  const grad = ctx.createLinearGradient(0, horizonY - 60, 0, h);
  grad.addColorStop(0, 'rgba(15, 36, 52, 0.72)');
  grad.addColorStop(1, 'rgba(7, 19, 30, 0.92)');
  ctx.fillStyle = grad;
  ctx.beginPath();

  if (maskShape === 'mountain-arc') {
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const normX = (x / w) * 2 - 1;
      const ridgeY =
        horizonY - Math.cos(normX * 1.45) * h * 0.18 - Math.sin(normX * 4.2) * h * 0.035;
      ctx.lineTo(x, ridgeY);
    }
    ctx.lineTo(w, h);
  } else if (maskShape === 'circle-frame') {
    ctx.ellipse(w * 0.5, horizonY, w * 0.24, h * 0.34, 0, 0, Math.PI * 2);
  } else {
    const rw = w * 0.68;
    const rx = (w - rw) / 2;
    const ry = horizonY - h * 0.08;
    ctx.roundRect(rx, ry, rw, h - ry + 20, 28);
  }

  ctx.closePath();
  ctx.fill();
  return canvas.toDataURL('image/png');
}

export async function analyzeWallpaperForClock(
  imageSrc: string | null,
  options: {
    horizonCutoffPct: number;
    edgeSensitivityPct: number;
    maskShape: AdaptiveClockMaskShape;
    depthEnabled: boolean;
  }
): Promise<WallpaperClockAnalysis> {
  const safeHorizon = Number.isFinite(options.horizonCutoffPct)
    ? clamp(options.horizonCutoffPct, 25, 82)
    : 48;
  const safeSensitivity = Number.isFinite(options.edgeSensitivityPct)
    ? clamp(options.edgeSensitivityPct, 10, 95)
    : 56;

  const fallback: WallpaperClockAnalysis = {
    suggestedColor: '#f8fafc',
    secondaryGlow: 'rgba(110, 231, 183, 0.42)',
    needsDarkScrim: false,
    foregroundCutoutUrl: options.depthEnabled
      ? buildGeometricFallbackCutout(options.maskShape, safeHorizon)
      : null,
    topLuminance: 96,
    subjectOverlapRatio: 0.24,
    subjectPeakPct: safeHorizon,
  };

  if (!imageSrc || typeof window === 'undefined' || imageSrc.startsWith('data:image/svg+xml')) {
    return fallback;
  }

  const loadImage = (useCrossOrigin: boolean): Promise<HTMLImageElement | null> =>
    new Promise((resolve) => {
      const img = new Image();
      if (
        useCrossOrigin &&
        !imageSrc.startsWith('data:') &&
        !imageSrc.startsWith('blob:') &&
        !imageSrc.startsWith('chrome-extension:')
      ) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = imageSrc;
    });

  let img = await loadImage(true);
  if (!img) {
    // Retry without crossOrigin in case server lacks CORS headers (still gets basic fallback cleanly)
    img = await loadImage(false);
  }
  if (!img) {
    return fallback;
  }

  try {
    const natW = img.naturalWidth || 1600;
    const natH = img.naturalHeight || 1000;
    const aspect = natW > 0 && natH > 0 ? natW / natH : 16 / 10;

    // Preserve exact aspect ratio so `object-cover` aligns 1:1 with LiveWallpaper
    const maxDim = 720;
    const w = aspect >= 1 ? maxDim : Math.max(240, Math.round(maxDim * aspect));
    const h = aspect >= 1 ? Math.max(240, Math.round(maxDim / aspect)) : maxDim;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return fallback;

    ctx.drawImage(img, 0, 0, w, h);
    const srcData = ctx.getImageData(0, 0, w, h);
    const px = srcData.data;

    // 1) Sample 3 upper sky zones (left, center, right in top 18%) so clouds + sunset sky don't collide
    const skyBandY = Math.max(10, Math.floor(h * 0.18));
    const zoneAcc = [
      { r: 0, g: 0, b: 0, lum: 0, n: 0 },
      { r: 0, g: 0, b: 0, lum: 0, n: 0 },
      { r: 0, g: 0, b: 0, lum: 0, n: 0 },
    ];

    for (let y = 0; y < skyBandY; y++) {
      for (let x = 0; x < w; x += 2) {
        const idx = (y * w + x) * 4;
        const r = px[idx];
        const g = px[idx + 1];
        const b = px[idx + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const zone = x < w * 0.33 ? 0 : x < w * 0.66 ? 1 : 2;
        zoneAcc[zone].r += r;
        zoneAcc[zone].g += g;
        zoneAcc[zone].b += b;
        zoneAcc[zone].lum += lum;
        zoneAcc[zone].n++;
      }
    }

    const skyZones = zoneAcc.map((z) =>
      z.n > 0
        ? { r: z.r / z.n, g: z.g / z.n, b: z.b / z.n, lum: z.lum / z.n }
        : { r: 120, g: 155, b: 185, lum: 145 }
    );

    const totalSkyN = zoneAcc[0].n + zoneAcc[1].n + zoneAcc[2].n;
    const avgR = totalSkyN > 0 ? (zoneAcc[0].r + zoneAcc[1].r + zoneAcc[2].r) / totalSkyN : 120;
    const avgG = totalSkyN > 0 ? (zoneAcc[0].g + zoneAcc[1].g + zoneAcc[2].g) / totalSkyN : 155;
    const avgB = totalSkyN > 0 ? (zoneAcc[0].b + zoneAcc[1].b + zoneAcc[2].b) / totalSkyN : 185;
    const topLuminance =
      totalSkyN > 0 ? (zoneAcc[0].lum + zoneAcc[1].lum + zoneAcc[2].lum) / totalSkyN : 120;

    // Auto-adapt crisp legible contrast pigment tinted by wallpaper hue
    const needsDarkScrim = topLuminance > 152;
    const suggestedColor = needsDarkScrim
      ? rgbToHex(Math.max(10, avgR * 0.14), Math.max(20, avgG * 0.2), Math.max(34, avgB * 0.26))
      : rgbToHex(
          Math.min(255, 226 + avgR * 0.12),
          Math.min(255, 234 + avgG * 0.12),
          Math.min(255, 242 + avgB * 0.12)
        );
    const secondaryGlow = `rgba(${Math.round(clamp(avgR * 0.75 + 64, 40, 230))}, ${Math.round(
      clamp(avgG * 0.75 + 84, 60, 240)
    )}, ${Math.round(clamp(avgB * 0.75 + 94, 80, 255))}, 0.45)`;

    if (!options.depthEnabled || options.maskShape === 'none') {
      return {
        suggestedColor,
        secondaryGlow,
        needsDarkScrim,
        foregroundCutoutUrl: null,
        topLuminance,
        subjectOverlapRatio: 0,
        subjectPeakPct: safeHorizon,
      };
    }

    // 2) Build crisp foreground cutout mask
    const alphaRaw = new Uint8Array(w * h);
    const sensitivity = safeSensitivity / 100;
    const horizonY = Math.floor((safeHorizon / 100) * h);

    if (options.maskShape === 'auto-depth') {
      // Bottom-up connected silhouette scan: avoids floating clouds in upper sky covering the clock
      const candidate = new Uint8Array(w * h);
      const ridgeFloorY = Math.floor(h * 0.12);
      const baseAnchorY = Math.min(h - 1, Math.floor(horizonY + h * 0.08));
      const colorThreshold = 42 - sensitivity * 20;

      for (let y = ridgeFloorY; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (y >= baseAnchorY) {
            candidate[y * w + x] = 1;
            continue;
          }
          const idx = (y * w + x) * 4;
          const r = px[idx];
          const g = px[idx + 1];
          const b = px[idx + 2];

          // Compare pixel against its nearest local upper-sky color sample
          let minSkyDist = 999;
          for (let k = 0; k < 3; k++) {
            const d = colorDist(r, g, b, skyZones[k].r, skyZones[k].g, skyZones[k].b);
            if (d < minSkyDist) minSkyDist = d;
          }

          // Local vertical edge boost (detects sharp ridge crests / foreground outlines)
          const upIdx = (Math.max(0, y - 2) * w + x) * 4;
          const edgeDelta = colorDist(r, g, b, px[upIdx], px[upIdx + 1], px[upIdx + 2]);
          const yProgress = clamp((y - ridgeFloorY) / Math.max(1, baseAnchorY - ridgeFloorY), 0, 1);

          if (minSkyDist + edgeDelta * 0.45 + yProgress * 16 > colorThreshold) {
            candidate[y * w + x] = 1;
          }
        }
      }

      // Connected flood-fill upward from baseAnchorY so ONLY peaks/subjects connected to foreground remain
      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;

      for (let x = 0; x < w; x++) {
        const startPos = baseAnchorY * w + x;
        visited[startPos] = 1;
        alphaRaw[startPos] = 255;
        queue[tail++] = startPos;
      }

      while (head < tail) {
        const pos = queue[head++];
        const cx = pos % w;
        const cy = (pos - cx) / w;

        // Explore 4-connected neighbors (upward/sideways/downward)
        if (cy > ridgeFloorY) {
          const up = pos - w;
          if (!visited[up] && candidate[up]) {
            visited[up] = 1;
            alphaRaw[up] = 255;
            queue[tail++] = up;
          }
        }
        if (cx > 0) {
          const left = pos - 1;
          if (!visited[left] && candidate[left]) {
            visited[left] = 1;
            alphaRaw[left] = 255;
            queue[tail++] = left;
          }
        }
        if (cx < w - 1) {
          const right = pos + 1;
          if (!visited[right] && candidate[right]) {
            visited[right] = 1;
            alphaRaw[right] = 255;
            queue[tail++] = right;
          }
        }
        if (cy < h - 1) {
          const down = pos + w;
          if (!visited[down] && candidate[down]) {
            visited[down] = 1;
            alphaRaw[down] = 255;
            queue[tail++] = down;
          }
        }
      }
    } else {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let keepAlpha = 0;
          if (options.maskShape === 'mountain-arc') {
            const normX = (x / w) * 2 - 1;
            const ridgeY =
              horizonY - Math.cos(normX * 1.45) * h * 0.18 - Math.sin(normX * 4.2) * h * 0.035;
            if (y >= ridgeY) {
              keepAlpha = clamp((y - ridgeY) * 24, 0, 255);
            }
          } else if (options.maskShape === 'circle-frame') {
            const dx = (x - w * 0.5) / (w * 0.24);
            const dy = (y - horizonY) / (h * 0.34);
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist <= 1) {
              keepAlpha = clamp((1 - dist) * 420, 0, 255);
            }
          } else if (options.maskShape === 'rounded-card') {
            const inX = Math.abs(x - w * 0.5) < w * 0.34;
            if (inX && y >= horizonY - h * 0.08) {
              keepAlpha = 255;
            }
          }
          alphaRaw[y * w + x] = Math.round(keepAlpha);
        }
      }
    }

    // 3) Smooth 3x3 anti-alias feathering + write output PNG
    const outCanvas = document.createElement('canvas');
    outCanvas.width = w;
    outCanvas.height = h;
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) {
      return { ...fallback, suggestedColor, secondaryGlow, needsDarkScrim, topLuminance };
    }

    const outImg = outCtx.createImageData(w, h);
    const outPx = outImg.data;
    let keptPixels = 0;
    let minForegroundY = h;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        const centerA = alphaRaw[p];
        let finalA = centerA;

        // Feather only boundary pixels
        if (y > 0 && y < h - 1 && x > 0 && x < w - 1) {
          const sum =
            centerA * 2 +
            alphaRaw[p - 1] +
            alphaRaw[p + 1] +
            alphaRaw[p - w] +
            alphaRaw[p + w] +
            alphaRaw[p - w - 1] +
            alphaRaw[p - w + 1] +
            alphaRaw[p + w - 1] +
            alphaRaw[p + w + 1];
          finalA = Math.round(sum / 10);
        }

        const idx = p * 4;
        if (finalA > 8) {
          outPx[idx] = px[idx];
          outPx[idx + 1] = px[idx + 1];
          outPx[idx + 2] = px[idx + 2];
          outPx[idx + 3] = finalA;
          keptPixels++;
          if (x > w * 0.2 && x < w * 0.8 && finalA > 140 && y < minForegroundY) {
            minForegroundY = y;
          }
        } else {
          outPx[idx + 3] = 0;
        }
      }
    }

    outCtx.putImageData(outImg, 0, 0);
    const cutoutUrl = keptPixels > w * 10 ? outCanvas.toDataURL('image/png') : null;
    const subjectPeakPct = Math.round((minForegroundY / h) * 100);

    return {
      suggestedColor,
      secondaryGlow,
      needsDarkScrim,
      foregroundCutoutUrl: cutoutUrl,
      topLuminance,
      subjectOverlapRatio: keptPixels / (w * h),
      subjectPeakPct,
    };
  } catch {
    return fallback;
  }
}
