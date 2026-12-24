import * as THREE from 'three';

function createEmojiSpriteTexture(char, color, glowColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 16;
  ctx.fillStyle = color;
  ctx.font = 'bold 74px "Google Sans", "Segoe UI", sans-serif';
  ctx.fillText(char, 64, 66);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBubbleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  const grad = ctx.createRadialGradient(54, 48, 8, 64, 64, 48);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.08)');
  grad.addColorStop(0.7, 'rgba(186, 230, 253, 0.22)');
  grad.addColorStop(0.92, 'rgba(244, 180, 255, 0.72)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(64, 64, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.ellipse(46, 42, 10, 6, -0.6, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFireflyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 54);
  grad.addColorStop(0.0, 'rgba(254, 249, 195, 1.0)');
  grad.addColorStop(0.28, 'rgba(190, 242, 100, 0.82)');
  grad.addColorStop(0.65, 'rgba(132, 204, 22, 0.24)');
  grad.addColorStop(1.0, 'rgba(132, 204, 22, 0.0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Floating 3D mood particles (Zzz, ♪♫ notes, ♥ hearts, ! shock, ✦ stars,
 * 🌸 cherry blossom petals, ❄ snow, 🍂 autumn leaves, fireflies, bubbles & dream halo)
 * plus a lightweight Web Audio cute sound synthesizer.
 */
export function createMoodEffects(scene) {
  const group = new THREE.Group();
  group.name = 'MochiMoodEffects';
  scene.add(group);

  let zTex = createEmojiSpriteTexture('Z', '#bae6fd', 'rgba(125, 211, 252, 0.85)');
  let zScaleMultiplier = 1.0;
  const note1Tex = createEmojiSpriteTexture('♪', '#fbcfe8', 'rgba(244, 114, 182, 0.9)');
  const note2Tex = createEmojiSpriteTexture('♫', '#fde68a', 'rgba(251, 191, 36, 0.9)');
  const heartTex = createEmojiSpriteTexture('♥', '#ff8fb1', 'rgba(255, 77, 132, 0.9)');
  const shockTex = createEmojiSpriteTexture('!', '#fef08a', 'rgba(250, 204, 21, 0.95)');
  const starTex = createEmojiSpriteTexture('✦', '#fef08a', 'rgba(250, 204, 21, 0.9)');
  const petalTex = createEmojiSpriteTexture('🌸', '#fbcfe8', 'rgba(244, 114, 182, 0.8)');
  const snowTex = createEmojiSpriteTexture('❄', '#e0f2fe', 'rgba(186, 230, 253, 0.9)');
  const leafTex = createEmojiSpriteTexture('🍂', '#fb923c', 'rgba(234, 88, 12, 0.85)');
  const bubbleTex = createBubbleTexture();
  const fireflyTex = createFireflyTexture();

  function buildSpritePool(count, textureOrFn) {
    const pool = [];
    for (let i = 0; i < count; i++) {
      const tex = typeof textureOrFn === 'function' ? textureOrFn(i) : textureOrFn;
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      group.add(sp);
      pool.push({
        sprite: sp,
        mat,
        phase: i / count,
        seed: (i * 1.6180339) % 1.0
      });
    }
    return pool;
  }

  const zParticles = buildSpritePool(6, zTex);
  const danceParticles = buildSpritePool(6, (i) => (i % 2 === 0 ? note1Tex : note2Tex));
  const heartParticles = buildSpritePool(6, heartTex);
  const starParticles = buildSpritePool(8, starTex);
  const petalParticles = buildSpritePool(8, petalTex);
  const snowParticles = buildSpritePool(10, snowTex);
  const leafParticles = buildSpritePool(8, leafTex);
  const bubbleParticles = buildSpritePool(8, bubbleTex);
  const fireflyParticles = buildSpritePool(8, fireflyTex);

  // Shock "!" sprite for scared wake-up
  const shockMat = new THREE.SpriteMaterial({
    map: shockTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  const shockSprite = new THREE.Sprite(shockMat);
  shockSprite.visible = false;
  group.add(shockSprite);

  // Overhead soft aura dream halo ring
  const haloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#fde68a'),
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const haloMesh = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.50, 36), haloMat);
  haloMesh.rotation.x = Math.PI * 0.5;
  haloMesh.visible = false;
  group.add(haloMesh);

  const activeEffects = {
    forceZzz: false,
    forceReadingZzz: false,
    forceNotes: false,
    forceHearts: false,
    forceShock: false,
    stars: false,
    petals: false,
    snow: false,
    leaves: false,
    bubbles: false,
    fireflies: false,
    halo: false
  };

  function setActiveEffects(flags = {}) {
    Object.assign(activeEffects, flags);
  }

  const creaturePos = new THREE.Vector3();
  let time = 0;
  let danceNoteTimer = 0;

  // Lightweight procedural Web Audio cute synthesizer
  let audioCtx = null;
  let soundEnabled = false;

  function ensureAudio() {
    if (!soundEnabled) return null;
    if (audioCtx && audioCtx.state === 'closed') {
      audioCtx = null;
    }
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        try {
          audioCtx = new Ctx();
        } catch (_e) {
          audioCtx = null;
        }
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function scheduleTone(ctx, freqStart, freqEnd, duration, type, gainPeak) {
    if (!ctx || ctx.state === 'closed') return;
    const fStart = Number.isFinite(freqStart) ? Math.max(40, freqStart) : 440;
    const fEnd = Number.isFinite(freqEnd) ? Math.max(40, freqEnd) : fStart;
    const dur = Math.max(0.03, Number.isFinite(duration) ? duration : 0.14);
    const peak = Math.max(0.001, Math.min(0.25, Number.isFinite(gainPeak) ? gainPeak : 0.09));
    const now = ctx.currentTime + 0.004;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fStart, now);
    osc.frequency.exponentialRampToValueAtTime(fEnd, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.015, dur * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.025);
  }

  function playTone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.09) {
    const ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => scheduleTone(ctx, freqStart, freqEnd, duration, type, gainPeak)).catch(() => {});
      return;
    }
    scheduleTone(ctx, freqStart, freqEnd, duration, type, gainPeak);
  }

  const DANCE_NOTES = [523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 1046.5, 880.0];
  let danceNoteIdx = 0;

  function playBoopSound() {
    playTone(540, 820, 0.14, 'triangle', 0.11);
  }

  function playSqueezeSound() {
    playTone(360, 580, 0.18, 'sine', 0.08);
  }

  function playScaredSound() {
    playTone(460, 1120, 0.16, 'triangle', 0.13);
    setTimeout(() => playTone(980, 620, 0.14, 'sine', 0.09), 90);
  }

  function playListenChirp() {
    playTone(620, 860, 0.10, 'sine', 0.05);
  }

  function scheduleCuteVoicePhrase(ctx, syllableCount, mood) {
    if (!ctx || ctx.state === 'closed') return;
    const count = Math.max(2, Math.min(10, Math.round(syllableCount)));
    const scaleNotes = mood === 'sleepy'
      ? [440, 493.88, 523.25, 440, 392]
      : mood === 'scared'
        ? [784, 987.77, 880, 1046.5, 932]
        : [659.25, 783.99, 880.0, 987.77, 1046.5, 880.0, 783.99];

    let offset = 0.02;
    for (let i = 0; i < count; i++) {
      const fBase = scaleNotes[(i + Math.floor(Math.random() * 2)) % scaleNotes.length];
      const dur = mood === 'sleepy' ? 0.14 : 0.088 + (i % 2) * 0.024;
      const gap = mood === 'sleepy' ? 0.17 : 0.115;
      const startTime = ctx.currentTime + offset;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'triangle';
      osc2.type = 'sine';

      const endMult = (i === count - 1) ? 1.18 : (0.94 + (i % 3) * 0.07);
      osc1.frequency.setValueAtTime(fBase, startTime);
      osc1.frequency.exponentialRampToValueAtTime(Math.max(40, fBase * endMult), startTime + dur);

      osc2.frequency.setValueAtTime(fBase * 2.0, startTime);
      osc2.frequency.exponentialRampToValueAtTime(Math.max(40, fBase * 2.0 * endMult), startTime + dur);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(0.075, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + dur + 0.025);
      osc2.stop(startTime + dur + 0.025);

      offset += gap;
    }
  }

  function playCuteVoicePhrase(syllableCount = 5, mood = 'happy') {
    const ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => scheduleCuteVoicePhrase(ctx, syllableCount, mood)).catch(() => {});
      return;
    }
    scheduleCuteVoicePhrase(ctx, syllableCount, mood);
  }

  function setSoundEnabled(val) {
    soundEnabled = Boolean(val);
    if (soundEnabled) {
      ensureAudio();
      playTone(523.25, 783.99, 0.16, 'sine', 0.08);
    }
  }

  function updateFallingPool(pool, enabled, s, speed, driftAmp, baseSize) {
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!enabled) {
        p.sprite.visible = false;
        continue;
      }
      const life = (time * speed + p.phase) % 1.0;
      const spreadX = Math.sin(p.seed * Math.PI * 2.0 + time * 1.4) * (1.25 + driftAmp * 0.4);
      const spreadZ = Math.cos(p.seed * Math.PI * 3.0) * 0.75;
      p.sprite.visible = true;
      p.sprite.position.set(
        creaturePos.x + spreadX * s,
        creaturePos.y + (1.65 - life * 2.45) * s,
        creaturePos.z + (0.2 + spreadZ) * s
      );
      const sz = baseSize * s * (0.85 + 0.25 * Math.sin(life * Math.PI));
      p.sprite.scale.set(sz, sz, 1);
      p.mat.opacity = Math.sin(life * Math.PI) * 0.85;
    }
  }

  function update(dt, {
    creatureRoot,
    creatureScale = 1.0,
    isSleeping = false,
    sleepWeight = 0.0,
    isDancing = false,
    danceWeight = 0.0,
    scaredTimer = 0.0,
    squeezeAmount = 0.0,
    isHeadPerch = false,
    readingDozingZzz = false
  }) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
    time += safeDt;

    creatureRoot.getWorldPosition(creaturePos);
    const s = creatureScale;

    // 1. Sleep / Reading-Dozing "Z z z" floating particles
    const zDrive = Math.max(
      sleepWeight > 0.25 ? sleepWeight : 0.0,
      (activeEffects.forceZzz || activeEffects.forceReadingZzz || readingDozingZzz) ? 0.88 : 0.0
    );
    for (let i = 0; i < zParticles.length; i++) {
      const p = zParticles[i];
      if (zDrive > 0.2 && scaredTimer <= 0.01) {
        const life = (time * 0.42 + p.phase) % 1.0;
        p.sprite.visible = true;
        p.sprite.position.set(
          creaturePos.x + (0.35 + Math.sin(life * 5.0 + i) * 0.14) * s,
          creaturePos.y + (0.52 + life * 1.15) * s,
          creaturePos.z + 0.25 * s
        );
        const sz = (0.16 + life * 0.20) * s * zScaleMultiplier;
        p.sprite.scale.set(sz, sz, 1);
        p.mat.opacity = Math.sin(life * Math.PI) * zDrive * 0.9;
      } else {
        p.sprite.visible = false;
      }
    }

    // 2. Dance musical notes & beat chime
    if (isDancing && soundEnabled) {
      danceNoteTimer += safeDt;
      if (danceNoteTimer >= 0.48) {
        danceNoteTimer = 0;
        const freq = DANCE_NOTES[danceNoteIdx % DANCE_NOTES.length];
        danceNoteIdx++;
        playTone(freq, freq * 1.02, 0.22, 'sine', 0.055);
      }
    } else {
      danceNoteTimer = 0.35;
    }

    const noteDrive = Math.max(danceWeight, activeEffects.forceNotes ? 0.9 : 0.0);
    for (let i = 0; i < danceParticles.length; i++) {
      const p = danceParticles[i];
      if (noteDrive > 0.08) {
        const life = (time * 0.65 + p.phase) % 1.0;
        const ang = time * 1.9 + p.phase * Math.PI * 2.0;
        p.sprite.visible = true;
        p.sprite.position.set(
          creaturePos.x + Math.cos(ang) * (1.15 + life * 0.28) * s,
          creaturePos.y + (0.25 + life * 1.25) * s,
          creaturePos.z + Math.sin(ang) * 0.55 * s
        );
        const sz = (0.22 + 0.08 * Math.sin(life * Math.PI)) * s;
        p.sprite.scale.set(sz, sz, 1);
        p.mat.opacity = Math.sin(life * Math.PI) * noteDrive * 0.92;
      } else {
        p.sprite.visible = false;
      }
    }

    // 3. Cute Hearts when Squeezed, Head-Perched, or toggled via Mood/Props
    const heartDrive = Math.max(
      squeezeAmount,
      isHeadPerch && !isSleeping && scaredTimer <= 0.01 ? 0.55 : 0.0,
      activeEffects.forceHearts ? 0.9 : 0.0
    );
    for (let i = 0; i < heartParticles.length; i++) {
      const p = heartParticles[i];
      if (heartDrive > 0.18) {
        const life = (time * 0.55 + p.phase) % 1.0;
        const side = i % 2 === 0 ? -1 : 1;
        p.sprite.visible = true;
        p.sprite.position.set(
          creaturePos.x + side * (0.48 + Math.sin(life * 4.0 + i) * 0.24) * s,
          creaturePos.y + (0.45 + life * 1.05) * s,
          creaturePos.z + 0.3 * s
        );
        const sz = (0.18 + life * 0.12) * s;
        p.sprite.scale.set(sz, sz, 1);
        p.mat.opacity = Math.sin(life * Math.PI) * Math.min(1.0, heartDrive) * 0.85;
      } else {
        p.sprite.visible = false;
      }
    }

    // 4. Scared "!" Burst above head when startled awake
    if (scaredTimer > 0.02 || activeEffects.forceShock) {
      shockSprite.visible = true;
      const pop = activeEffects.forceShock ? 1.0 : Math.min(1.0, scaredTimer * 2.2);
      const jitter = Math.sin(time * 48.0) * 0.04 * s;
      shockSprite.position.set(
        creaturePos.x + 0.38 * s + jitter,
        creaturePos.y + 1.48 * s,
        creaturePos.z + 0.22 * s
      );
      const sz = (0.44 + Math.sin(time * 24.0) * 0.05) * s;
      shockSprite.scale.set(sz, sz, 1);
      shockMat.opacity = Math.min(1.0, pop);
    } else {
      shockSprite.visible = false;
    }

    // 5. Floating Star Dust ✦
    for (let i = 0; i < starParticles.length; i++) {
      const p = starParticles[i];
      if (activeEffects.stars) {
        const life = (time * 0.5 + p.phase) % 1.0;
        const ang = time * 1.1 + p.phase * Math.PI * 2.0;
        p.sprite.visible = true;
        p.sprite.position.set(
          creaturePos.x + Math.cos(ang) * (1.2 + p.seed * 0.45) * s,
          creaturePos.y + (0.2 + life * 1.35) * s,
          creaturePos.z + Math.sin(ang) * 0.7 * s
        );
        const sz = (0.16 + 0.12 * Math.sin(time * 6.0 + i)) * s;
        p.sprite.scale.set(sz, sz, 1);
        p.mat.opacity = Math.sin(life * Math.PI) * 0.92;
      } else {
        p.sprite.visible = false;
      }
    }

    // 6. Floating Soap Bubbles ◯ (rising & wobbling)
    for (let i = 0; i < bubbleParticles.length; i++) {
      const p = bubbleParticles[i];
      if (activeEffects.bubbles) {
        const life = (time * 0.36 + p.phase) % 1.0;
        p.sprite.visible = true;
        p.sprite.position.set(
          creaturePos.x + Math.sin(time * 2.2 + p.seed * 6.28) * (0.95 + p.seed * 0.45) * s,
          creaturePos.y + (-0.45 + life * 2.2) * s,
          creaturePos.z + Math.cos(p.seed * 6.28) * 0.55 * s
        );
        const sz = (0.22 + p.seed * 0.14) * s;
        p.sprite.scale.set(sz, sz, 1);
        p.mat.opacity = Math.sin(life * Math.PI) * 0.85;
      } else {
        p.sprite.visible = false;
      }
    }

    // 7. Glowing Fireflies (pulsing warm chartreuse dots)
    for (let i = 0; i < fireflyParticles.length; i++) {
      const p = fireflyParticles[i];
      if (activeEffects.fireflies) {
        const ang = time * (0.7 + p.seed * 0.4) + p.phase * Math.PI * 2.0;
        p.sprite.visible = true;
        p.sprite.position.set(
          creaturePos.x + Math.cos(ang) * (1.1 + 0.35 * Math.sin(time + i)) * s,
          creaturePos.y + (0.1 + Math.sin(time * 1.6 + i * 1.7) * 0.65) * s,
          creaturePos.z + Math.sin(ang) * 0.8 * s
        );
        const pulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(time * 4.5 + i * 2.1));
        const sz = 0.22 * s * (0.7 + 0.5 * pulse);
        p.sprite.scale.set(sz, sz, 1);
        p.mat.opacity = pulse * 0.92;
      } else {
        p.sprite.visible = false;
      }
    }

    // 8. Falling Cherry Petals / Snowflakes / Autumn Leaves
    updateFallingPool(petalParticles, activeEffects.petals, s, 0.32, 0.55, 0.22);
    updateFallingPool(snowParticles, activeEffects.snow, s, 0.22, 0.35, 0.20);
    updateFallingPool(leafParticles, activeEffects.leaves, s, 0.28, 0.70, 0.24);

    // 9. Overhead Aura Dream Halo
    if (activeEffects.halo) {
      haloMesh.visible = true;
      haloMesh.position.set(
        creaturePos.x,
        creaturePos.y + (1.42 + Math.sin(time * 2.5) * 0.04) * s,
        creaturePos.z
      );
      haloMesh.scale.setScalar(s);
      haloMat.opacity = 0.58 + 0.22 * Math.sin(time * 3.0);
    } else {
      haloMesh.visible = false;
    }
  }

  function updateZzzAppearance(charColor, glowColor, scaleMult = 1.0) {
    zTex = createEmojiSpriteTexture('Z', charColor || '#bae6fd', glowColor || 'rgba(125, 211, 252, 0.85)');
    zScaleMultiplier = Math.max(0.5, Math.min(2.0, scaleMult || 1.0));
    for (let i = 0; i < zParticles.length; i++) {
      zParticles[i].mat.map = zTex;
      zParticles[i].mat.needsUpdate = true;
    }
  }

  return {
    group,
    setSoundEnabled,
    isSoundEnabled: () => soundEnabled,
    setActiveEffects,
    playBoopSound,
    playSqueezeSound,
    playScaredSound,
    playListenChirp,
    playCuteVoicePhrase,
    updateZzzAppearance,
    update
  };
}
