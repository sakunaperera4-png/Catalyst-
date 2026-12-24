import * as THREE from 'three';

/**
 * Zero-dependency real-time Computer Vision Head-Crown & Real User Hand Tracker
 * for live AR video (`arVideo`) and fallback canvas (`arFallbackCanvas`).
 *
 * - Matches CSS `object-fit: cover` viewport cropping 1:1 so screen NDC aligns
 *   accurately across desktop, tablet, and portrait mobile screens.
 * - Uses 64x36 connected-component skin segmentation + crown contrast edge scan
 *   to keep Mochi-Puff perched accurately on top of the user's head.
 * - Tracks the user's REAL hand in the live AR video (touching, petting velocity,
 *   waking from sleep, and pinching/closing to squeeze Mochi-Puff — no 3D hand drawn).
 */
export function createVisionTracker() {
  const GW = 64;
  const GH = 36;
  const canvas = document.createElement('canvas');
  canvas.width = GW;
  canvas.height = GH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const prevLuma = new Uint8Array(GW * GH);
  const skinGrid = new Uint8Array(GW * GH);
  const visited = new Uint8Array(GW * GH);
  const queue = new Int16Array(GW * GH);
  const components = [];

  // Smoothed head-crown tracking state
  let smoothCrownX = 0.0;
  let smoothCrownY = 0.34;
  let smoothHeadScale = 0.25;
  let smoothHeadRoll = 0.0;
  let faceCenterNdcX = 0.0;
  let faceCenterNdcY = 0.0;
  let faceDetected = false;
  let faceLostFrames = 0;

  // Smoothed real user hand tracking state
  let smoothHandX = 0.45;
  let smoothHandY = 0.0;
  let prevHandX = 0.45;
  let prevHandY = 0.0;
  let handVelX = 0.0;
  let handVelY = 0.0;
  let smoothPinch = 0.0;
  let handDetected = false;
  let handTouchMochi = false;
  let handSqueeze = false;
  let handCooldown = 0;
  let handHoldTimer = 0.0;
  let prevHandCount = 0;
  let handShrinkBoost = 0.0;

  // Real-time user writing / note-taking detection state
  let writingStreak = 0;
  let writingHoldTimer = 0.0;
  let userWriting = false;

  let lastProcessTime = -1;
  let hasPrevLuma = false;

  // Tunable tracking parameters (default neutral)
  let smoothLerpFactor = 0.34;
  let writingMotionThreshold = 16;
  let amplitudeScale = 1.0;
  let mirrorOverride = null; // null = follow caller, boolean = force
  let faceLostMode = 'center'; // 'wait' | 'sleepy' | 'center' | 'scan'
  let rollMultiplier = 1.0;
  let depthScaleResponse = 1.0;

  function setTuning({
    smoothing,
    writingSens,
    amplitude,
    mirrorMode,
    lostBehavior,
    rollBoost,
    depthScaleBoost
  } = {}) {
    if (smoothing !== undefined && Number.isFinite(Number(smoothing))) {
      smoothLerpFactor = THREE.MathUtils.clamp(Number(smoothing), 0.08, 0.65);
    }
    if (writingSens !== undefined && Number.isFinite(Number(writingSens))) {
      writingMotionThreshold = Math.round(THREE.MathUtils.clamp(Number(writingSens), 8, 28));
    }
    if (amplitude !== undefined && Number.isFinite(Number(amplitude))) {
      amplitudeScale = THREE.MathUtils.clamp(Number(amplitude), 0.25, 1.85);
    }
    if (mirrorMode === 'mirror') mirrorOverride = true;
    else if (mirrorMode === 'direct') mirrorOverride = false;
    else if (mirrorMode !== undefined) mirrorOverride = null;
    if (lostBehavior) faceLostMode = lostBehavior;
    if (rollBoost !== undefined && Number.isFinite(Number(rollBoost))) {
      rollMultiplier = THREE.MathUtils.clamp(Number(rollBoost), 0.25, 2.0);
    }
    if (depthScaleBoost !== undefined && Number.isFinite(Number(depthScaleBoost))) {
      depthScaleResponse = THREE.MathUtils.clamp(Number(depthScaleBoost), 0.5, 1.8);
    }
  }

  const worldPos = new THREE.Vector3();
  const handWorldPos = new THREE.Vector3();
  const ndcVec = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();

  function isSkinPixel(r, g, b) {
    // Broad YCbCr skin-tone chrominance across fair to deep skin tones & warm/cool lighting
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    return (
      y > 32 &&
      cb >= 70 &&
      cb <= 138 &&
      cr >= 128 &&
      cr <= 185 &&
      r > g * 0.92 &&
      r > b * 1.03
    );
  }

  function drawCoverCropped(source) {
    const srcW = source.videoWidth || source.width || GW;
    const srcH = source.videoHeight || source.height || GH;
    const winW = Math.max(1, window.innerWidth);
    const winH = Math.max(1, window.innerHeight);
    const srcAspect = srcW / Math.max(1, srcH);
    const winAspect = winW / winH;

    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;

    if (srcAspect > winAspect) {
      // Source wider than viewport: object-fit: cover crops left & right
      sw = srcH * winAspect;
      sx = (srcW - sw) * 0.5;
    } else if (srcAspect < winAspect) {
      // Source taller than viewport: object-fit: cover crops top & bottom
      sh = srcW / winAspect;
      sy = (srcH - sh) * 0.5;
    }

    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, GW, GH);
  }

  function processFrame(
    time,
    source,
    {
      isMirrored: callerMirrored = true,
      isLiveCamera = false,
      camera = null,
      mochiNdcX = null,
      mochiNdcY = null
    } = {}
  ) {
    const isMirrored = mirrorOverride !== null ? mirrorOverride : callerMirrored;
    if (!source || !ctx) {
      return getState(camera);
    }

    // Run CV analysis at ~25 Hz for silky tracking with tiny CPU cost
    if (time - lastProcessTime < 0.04) {
      return getState(camera);
    }
    const dtStep = lastProcessTime > 0 ? Math.max(0.02, time - lastProcessTime) : 0.04;
    lastProcessTime = time;

    try {
      drawCoverCropped(source);
      const data = ctx.getImageData(0, 0, GW, GH).data;

      // 1. Build 64x36 skin mask and frame-to-frame luminance delta
      skinGrid.fill(0);
      visited.fill(0);

      for (let i = 0, p = 0; i < GW * GH; i++, p += 4) {
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        if (isSkinPixel(r, g, b)) {
          skinGrid[i] = 1;
        }
      }

      // 2. Connected-component clustering of skin regions (8-connected)
      components.length = 0;
      for (let y = 1; y < GH - 1; y++) {
        for (let x = 1; x < GW - 1; x++) {
          const startIdx = y * GW + x;
          if (skinGrid[startIdx] === 0 || visited[startIdx] === 1) continue;

          let qHead = 0;
          let qTail = 0;
          queue[qTail++] = startIdx;
          visited[startIdx] = 1;

          let count = 0;
          let sumX = 0;
          let sumY = 0;
          let minX = GW;
          let maxX = 0;
          let minY = GH;
          let maxY = 0;
          let motionSum = 0;

          while (qHead < qTail) {
            const idx = queue[qHead++];
            const cx = idx % GW;
            const cy = (idx / GW) | 0;

            count++;
            sumX += cx;
            sumY += cy;
            if (cx < minX) minX = cx;
            if (cx > maxX) maxX = cx;
            if (cy < minY) minY = cy;
            if (cy > maxY) maxY = cy;

            if (hasPrevLuma) {
              const p4 = idx * 4;
              const luma = (data[p4] * 77 + data[p4 + 1] * 150 + data[p4 + 2] * 29) >> 8;
              motionSum += Math.abs(luma - prevLuma[idx]);
            }

            // 8 neighbors
            for (let dy = -1; dy <= 1; dy++) {
              const ny = cy + dy;
              if (ny < 0 || ny >= GH) continue;
              for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;
                const nx = cx + dx;
                if (nx < 0 || nx >= GW) continue;
                const nIdx = ny * GW + nx;
                if (skinGrid[nIdx] === 1 && visited[nIdx] === 0) {
                  visited[nIdx] = 1;
                  queue[qTail++] = nIdx;
                }
              }
            }
          }

          if (count >= 5) {
            const avgX = sumX / count;
            const avgY = sumY / count;
            const screenAvgX = isMirrored ? GW - avgX : avgX;
            const ndcX = (screenAvgX / GW) * 2.0 - 1.0;
            const ndcY = -(avgY / GH) * 2.0 + 1.0;

            components.push({
              count,
              avgX,
              avgY,
              ndcX,
              ndcY,
              minX,
              maxX,
              minY,
              maxY,
              w: maxX - minX + 1,
              h: maxY - minY + 1,
              avgMotion: motionSum / count
            });
          }
        }
      }

      // 3. Pick best Face component (largest steady portrait blob, rejecting wide wall/background false positives)
      let faceComp = null;
      let bestFaceScore = -1;
      for (let i = 0; i < components.length; i++) {
        const c = components[i];
        if (c.count < 11) continue;
        if (c.w >= GW * 0.72 || c.h >= GH * 0.85) continue;
        const centerDist = Math.abs(c.ndcX - (faceDetected ? faceCenterNdcX : 0.0));
        const prevDist = Math.hypot(c.ndcX - faceCenterNdcX, c.ndcY - faceCenterNdcY);
        const centerWeight = Math.max(0.25, 1.15 - centerDist * 0.70);
        const continuityBonus = faceDetected ? Math.max(0.7, 1.35 - prevDist * 0.65) : 1.0;
        const portraitBand = c.avgY < GH * 0.78 ? 1.25 : 0.7;
        const aspect = c.h / Math.max(1, c.w);
        const portraitFit = aspect >= 0.60 && aspect <= 2.25 ? 1.25 : 0.75;
        const score = c.count * centerWeight * continuityBonus * portraitBand * portraitFit;
        if (score > bestFaceScore) {
          bestFaceScore = score;
          faceComp = c;
        }
      }

      if (faceComp) {
        faceCenterNdcX = faceComp.ndcX;
        faceCenterNdcY = faceComp.ndcY;

        // Compute subtle head roll from left vs right half average Y inside face box
        let leftY = 0;
        let leftC = 0;
        let rightY = 0;
        let rightC = 0;
        for (let y = faceComp.minY; y <= faceComp.maxY; y++) {
          for (let x = faceComp.minX; x <= faceComp.maxX; x++) {
            if (skinGrid[y * GW + x] === 1) {
              if (x < faceComp.avgX) {
                leftY += y;
                leftC++;
              } else {
                rightY += y;
                rightC++;
              }
            }
          }
        }

        // Scan upward from forehead (minY) across 3 columns to locate hair / head crown
        const bgP = (1 * GW + 2) * 4;
        const bgLum = (data[bgP] + data[bgP + 1] + data[bgP + 2]) / 3;
        const defaultCrownY = Math.max(1, faceComp.minY - faceComp.h * 0.36);
        let crownYSum = 0;
        let crownCols = 0;

        for (let colOff = -1; colOff <= 1; colOff++) {
          const colX = Math.round(
            THREE.MathUtils.clamp(faceComp.avgX + colOff * Math.max(1, faceComp.w * 0.16), 2, GW - 3)
          );
          let colCrownY = defaultCrownY;
          for (let y = Math.max(2, Math.round(faceComp.minY - 1)); y >= 1; y--) {
            // Skip skin pixels so a raised hand above the head doesn't get confused for hair
            if (skinGrid[y * GW + colX] === 1) continue;
            const idx = (y * GW + colX) * 4;
            const idxAbove = (Math.max(0, y - 2) * GW + colX) * 4;
            const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
            const lumAbove = (data[idxAbove] + data[idxAbove + 1] + data[idxAbove + 2]) / 3;
            const grad = Math.abs(lum - lumAbove);
            const distAboveForehead = faceComp.minY - y;
            if (distAboveForehead >= faceComp.h * 0.16 && (grad > 20 || Math.abs(lumAbove - bgLum) < 12)) {
              colCrownY = y;
              break;
            }
          }
          crownYSum += THREE.MathUtils.clamp(
            colCrownY,
            Math.max(1, faceComp.minY - faceComp.h * 0.62),
            Math.max(1, faceComp.minY - faceComp.h * 0.22)
          );
          crownCols++;
        }

        const crownY = crownYSum / Math.max(1, crownCols);
        const screenCrownX = isMirrored ? GW - faceComp.avgX : faceComp.avgX;
        const rawCrownNdcX = (screenCrownX / GW) * 2.0 - 1.0;
        const crownNdcX = THREE.MathUtils.clamp(rawCrownNdcX * amplitudeScale, -0.75, 0.75);
        // Place Mochi's bottom belly right on top of the detected head crown
        const rawCrownNdcY = -(crownY / GH) * 2.0 + 1.0 + 0.11;
        const crownNdcY = THREE.MathUtils.clamp(0.34 + (rawCrownNdcY - 0.34) * amplitudeScale, -0.25, 0.80);
        const baseScaleTarget = THREE.MathUtils.clamp((faceComp.w / GW) * 1.18, 0.20, 0.40);
        const targetScale = THREE.MathUtils.clamp(0.25 + (baseScaleTarget - 0.25) * depthScaleResponse, 0.18, 0.44);

        let targetRoll = 0.0;
        if (leftC > 3 && rightC > 3) {
          const diffY = (rightY / rightC) - (leftY / leftC);
          const rollSign = isMirrored ? -1 : 1;
          targetRoll = THREE.MathUtils.clamp(rollSign * (diffY / Math.max(4, faceComp.w)) * 0.85 * rollMultiplier, -0.42, 0.42);
        }

        smoothCrownX = THREE.MathUtils.lerp(smoothCrownX, crownNdcX, smoothLerpFactor);
        smoothCrownY = THREE.MathUtils.lerp(smoothCrownY, crownNdcY, smoothLerpFactor);
        smoothHeadScale = THREE.MathUtils.lerp(smoothHeadScale, targetScale, 0.24);
        smoothHeadRoll = THREE.MathUtils.lerp(smoothHeadRoll, targetRoll, 0.24);
        faceDetected = true;
        faceLostFrames = 0;
      } else {
        faceLostFrames++;
        if (faceLostFrames >= 18) {
          faceDetected = false;
          if (faceLostMode === 'wait') {
            smoothHeadRoll = THREE.MathUtils.lerp(smoothHeadRoll, 0.0, 0.04);
          } else if (faceLostMode === 'scan') {
            smoothCrownX = THREE.MathUtils.lerp(smoothCrownX, Math.sin(time * 1.4) * 0.26, 0.06);
            smoothCrownY = THREE.MathUtils.lerp(smoothCrownY, 0.34 + Math.cos(time * 1.1) * 0.06, 0.06);
            smoothHeadRoll = THREE.MathUtils.lerp(smoothHeadRoll, Math.sin(time * 1.4) * 0.12, 0.06);
          } else {
            smoothCrownX = THREE.MathUtils.lerp(smoothCrownX, 0.0, faceLostMode === 'sleepy' ? 0.02 : 0.06);
            smoothCrownY = THREE.MathUtils.lerp(smoothCrownY, faceLostMode === 'sleepy' ? 0.28 : 0.34, 0.05);
            smoothHeadScale = THREE.MathUtils.lerp(smoothHeadScale, 0.25, 0.04);
            smoothHeadRoll = THREE.MathUtils.lerp(smoothHeadRoll, faceLostMode === 'sleepy' ? 0.08 : 0.0, 0.04);
          }
        }
      }

      // 4. Detect user's REAL hand in live AR video (any non-face skin blob, or active hand motion near Mochi!)
      const targetMochiX = mochiNdcX !== null ? mochiNdcX : smoothCrownX;
      const targetMochiY = mochiNdcY !== null ? mochiNdcY : smoothCrownY;

      let handComp = null;
      let bestHandScore = -1;
      for (let i = 0; i < components.length; i++) {
        const c = components[i];
        if (c === faceComp) continue;
        // Prefer hand blobs closer to Mochi-Puff or moving actively
        const dMochi = Math.hypot(c.ndcX - targetMochiX, c.ndcY - targetMochiY);
        const proximityBonus = dMochi < 0.55 ? 2.4 : 1.0;
        const motionBonus = 1.0 + Math.min(1.5, c.avgMotion / 18.0);
        const score = c.count * proximityBonus * motionBonus;
        if (score > bestHandScore) {
          bestHandScore = score;
          handComp = c;
        }
      }

      // Also check for non-skin motion (e.g., dark sleeve / backlit hand / hand overlapping hair/face crown) right around Mochi
      let motionHandFound = false;
      let motionX = 0;
      let motionY = 0;
      let motionCount = 0;
      if (isLiveCamera && hasPrevLuma && !handComp) {
        const mCenterGX = Math.round(((isMirrored ? (1.0 - (targetMochiX * 0.5 + 0.5)) : (targetMochiX * 0.5 + 0.5))) * GW);
        const mCenterGY = Math.round(((-targetMochiY * 0.5 + 0.5)) * GH);
        const rX = 13;
        const rY = 10;
        for (let y = Math.max(1, mCenterGY - rY); y <= Math.min(GH - 2, mCenterGY + rY); y++) {
          for (let x = Math.max(1, mCenterGX - rX); x <= Math.min(GW - 2, mCenterGX + rX); x++) {
            // Exclude only the lower-center face interior so natural blinks/mouth don't trigger, while allowing hands approaching the crown/sides
            if (
              faceComp &&
              x > faceComp.minX + 2 &&
              x < faceComp.maxX - 2 &&
              y > faceComp.minY + faceComp.h * 0.28 &&
              y <= faceComp.maxY
            ) {
              continue;
            }
            const idx = y * GW + x;
            const p4 = idx * 4;
            const luma = (data[p4] * 77 + data[p4 + 1] * 150 + data[p4 + 2] * 29) >> 8;
            if (Math.abs(luma - prevLuma[idx]) > 22) {
              motionX += x;
              motionY += y;
              motionCount++;
            }
          }
        }
        if (motionCount >= 11) {
          motionHandFound = true;
          motionX /= motionCount;
          motionY /= motionCount;
        }
      }

      // 5. Detect localized user writing / note-taking motion in the lower half of the AR frame
      let writingSignal = false;
      if (hasPrevLuma) {
        const lowerStartY = Math.floor(GH * 0.44);
        let wMotionCount = 0;
        let wMinX = GW;
        let wMaxX = 0;

        for (let y = lowerStartY; y < GH - 2; y++) {
          for (let x = 2; x < GW - 2; x++) {
            if (
              faceComp &&
              x >= faceComp.minX - 2 &&
              x <= faceComp.maxX + 2 &&
              y >= faceComp.minY - 2 &&
              y <= faceComp.maxY + 2
            ) {
              continue;
            }
            const idx = y * GW + x;
            const p4 = idx * 4;
            const luma = (data[p4] * 77 + data[p4 + 1] * 150 + data[p4 + 2] * 29) >> 8;
            const diff = Math.abs(luma - prevLuma[idx]);
            if (diff > writingMotionThreshold && diff < 95) {
              wMotionCount++;
              if (x < wMinX) wMinX = x;
              if (x > wMaxX) wMaxX = x;
            }
          }
        }

        const wSpan = wMotionCount > 0 ? (wMaxX - wMinX + 1) : 0;
        if (wMotionCount >= 5 && wMotionCount <= 160 && wSpan > 0 && wSpan < GW * 0.48) {
          writingSignal = true;
        } else {
          for (let i = 0; i < components.length; i++) {
            const c = components[i];
            if (c === faceComp) continue;
            if (c.avgY > GH * 0.46 && c.count >= 6 && c.count <= 260 && c.avgMotion >= 4.5 && c.avgMotion <= 42) {
              writingSignal = true;
              break;
            }
          }
        }
      }

      // Store current luma for next frame motion comparison
      for (let i = 0, p = 0; i < GW * GH; i++, p += 4) {
        prevLuma[i] = (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;
      }
      hasPrevLuma = true;

      if (isLiveCamera && (handComp || motionHandFound)) {
        let hNdcX;
        let hNdcY;
        let rawCompactPinch = 0.0;

        if (handComp) {
          hNdcX = THREE.MathUtils.clamp(handComp.ndcX, -0.92, 0.92);
          hNdcY = THREE.MathUtils.clamp(handComp.ndcY, -0.88, 0.88);
          const boxArea = Math.max(6, handComp.w * handComp.h);
          const fillRatio = handComp.count / boxArea;
          const distMochi = Math.hypot(hNdcX - targetMochiX, hNdcY - targetMochiY);
          const nearBonus = distMochi < 0.48 ? 0.34 : 0.0;

          if (prevHandCount > 10 && handComp.count < prevHandCount * 0.88) {
            handShrinkBoost = Math.min(0.45, handShrinkBoost + 0.18);
          } else {
            handShrinkBoost *= 0.90;
          }
          prevHandCount = handComp.count;

          // Compact closed hand / fist / pinch / finger curl in live video
          rawCompactPinch = THREE.MathUtils.clamp(
            (fillRatio - 0.34) * 2.1 + handShrinkBoost + nearBonus,
            0.0,
            1.0
          );
          if (distMochi > 0.78) {
            rawCompactPinch *= 0.35;
          }
        } else {
          const sx = isMirrored ? GW - motionX : motionX;
          hNdcX = THREE.MathUtils.clamp((sx / GW) * 2.0 - 1.0, -0.92, 0.92);
          hNdcY = THREE.MathUtils.clamp(-(motionY / GH) * 2.0 + 1.0, -0.88, 0.88);
          rawCompactPinch = 0.46;
          prevHandCount = 0;
        }

        prevHandX = smoothHandX;
        prevHandY = smoothHandY;
        smoothHandX = THREE.MathUtils.lerp(smoothHandX, hNdcX, 0.44);
        smoothHandY = THREE.MathUtils.lerp(smoothHandY, hNdcY, 0.44);
        handVelX = (smoothHandX - prevHandX) / dtStep;
        handVelY = (smoothHandY - prevHandY) / dtStep;

        const distAfter = Math.hypot(smoothHandX - targetMochiX, smoothHandY - targetMochiY);
        const speedAfter = Math.hypot(handVelX, handVelY);
        handTouchMochi = distAfter < 0.50;

        if (handTouchMochi && speedAfter < 1.55) {
          handHoldTimer = Math.min(1.0, handHoldTimer + dtStep);
        } else if (speedAfter >= 1.85) {
          handHoldTimer = Math.max(0.0, handHoldTimer - dtStep * 2.5);
        } else {
          handHoldTimer = Math.max(0.0, handHoldTimer - dtStep * 1.2);
        }

        const holdPress = handHoldTimer >= 0.12
          ? THREE.MathUtils.clamp((handHoldTimer - 0.12) / 0.18, 0.0, 1.0) * 0.68
          : 0.0;
        const combinedPinch = THREE.MathUtils.clamp(Math.max(rawCompactPinch, rawCompactPinch * 0.55 + holdPress), 0.0, 1.0);
        smoothPinch = THREE.MathUtils.lerp(smoothPinch, combinedPinch, 0.40);

        const raisedHandCloseSqueeze = Boolean(
          handComp &&
          handComp.count >= 8 &&
          handComp.avgY < GH * 0.86 &&
          distAfter < 0.78 &&
          smoothPinch >= 0.52
        );
        handSqueeze = (handTouchMochi && (smoothPinch >= 0.36 || handHoldTimer >= 0.14)) || raisedHandCloseSqueeze;
        if (handSqueeze) {
          smoothPinch = Math.max(smoothPinch, 0.82);
        }

        handDetected = true;
        handCooldown = 8;
      } else {
        if (handCooldown > 0) {
          handCooldown--;
          handVelX *= 0.65;
          handVelY *= 0.65;
        } else {
          handDetected = false;
          handTouchMochi = false;
          handSqueeze = false;
          handHoldTimer = 0.0;
          prevHandCount = 0;
          handShrinkBoost = 0.0;
          handVelX = 0.0;
          handVelY = 0.0;
          smoothPinch = THREE.MathUtils.lerp(smoothPinch, 0.0, 0.30);
        }
      }

      const handSpeedNow = Math.hypot(handVelX, handVelY);
      if (isLiveCamera && writingSignal && !handTouchMochi && !handSqueeze && handSpeedNow < 2.8) {
        writingStreak = Math.min(12, writingStreak + 1);
      } else {
        writingStreak = Math.max(0, writingStreak - 1);
      }
      if (writingStreak >= 3) {
        writingHoldTimer = 2.4;
      } else {
        writingHoldTimer = Math.max(0.0, writingHoldTimer - dtStep);
      }
      userWriting = writingHoldTimer > 0.0;
    } catch (_e) {
      // Ignore transient frame read error
    }

    return getState(camera);
  }

  function getState(camera) {
    if (camera) {
      ndcVec.set(smoothCrownX, smoothCrownY);
      raycaster.setFromCamera(ndcVec, camera);
      worldPos.copy(raycaster.ray.origin).addScaledVector(raycaster.ray.direction, 5.4);

      ndcVec.set(smoothHandX, smoothHandY);
      raycaster.setFromCamera(ndcVec, camera);
      handWorldPos.copy(raycaster.ray.origin).addScaledVector(raycaster.ray.direction, 5.4);
    } else {
      worldPos.set(smoothCrownX * 2.2, smoothCrownY * 1.4, 0.0);
      handWorldPos.set(smoothHandX * 2.2, smoothHandY * 1.4, 0.0);
    }

    return {
      faceDetected,
      crownNdcX: smoothCrownX,
      crownNdcY: smoothCrownY,
      headWorldPos: worldPos,
      headScale: smoothHeadScale,
      headRoll: smoothHeadRoll,
      handDetected,
      handTouchMochi,
      handSqueeze,
      handNdcX: smoothHandX,
      handNdcY: smoothHandY,
      handVelX,
      handVelY,
      handWorldPos,
      pinch: smoothPinch,
      userWriting
    };
  }

  return {
    processFrame,
    getState,
    setTuning
  };
}
