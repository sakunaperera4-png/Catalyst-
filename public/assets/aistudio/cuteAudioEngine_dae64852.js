// cuteAudioEngine.js — Web Audio API Real-Time Cute Voice Changer (OLA Pitch Shifter),
// Soundboard Recorder, Chimes, and Multi-Band Lip-Sync Audio Analyzer for Mochi-Puff

import { CUTE_VOICE_PHRASES, VOICE_CHANGER_PRESETS } from './optionsData.js';

export function createCuteAudioEngine() {
  let audioCtx = null;
  let micStream = null;
  let micSource = null;
  let voiceChangerActive = false;
  let monitorEnabled = false; // "Hear Yourself" toggle, off by default to prevent speaker feedback
  let analyser = null;
  let dataArray = null;

  // Real-time DSP Pitch Shifter + Formant + Flutter + Ring Modulator
  let pitchShifterNode = null;
  let formantFilter1 = null;
  let formantFilter2 = null;
  let monitorGain = null;
  let masterEffectGain = null;
  let destStreamNode = null;
  let soundboardGain = null;

  // Pre-allocated OLA Pitch Shifter Ring Buffer (Zero-GC in audio callback)
  const RING_SIZE = 4096;
  const RING_MASK = RING_SIZE - 1;
  const GRAIN_SIZE = 1024;
  const ringBuffer = new Float32Array(RING_SIZE);
  let writeIdx = 0;
  let readPhaseA = 0.0;
  let readPhaseB = 0.5;
  let flutterPhase = 0.0;
  let robotPhase = 0.0;

  // Soundboard & Recording
  let mediaRecorder = null;
  let recordedChunks = [];
  let isRecording = false;
  let recordWithEffect = true;
  let soundboardClips = [];
  const decodedBufferCache = new Map();
  let currentPlayingSource = null;
  let currentSynthTimer = null;

  // Voice changer parameters
  let currentPitch = 1.6;
  let currentFormant = 1.4;
  let currentFlutter = 0.15;
  let currentRobotMod = 0.0;
  let customPitch = 1.45;
  let customFormant = 1.3;
  let customFlutter = 0.2;
  let currentPresetId = null; // Starts neutral (no built-in preset highlighted)
  let noiseGateLevel = 0.04;
  let lipGain = 2.9;
  let lipAttackSmooth = 24.0;
  let lipReleaseSmooth = 24.0;

  let onClipsChangeCallback = null;

  // Multi-band Lip-sync analysis state
  let liveAudioLevel = 0.0;
  let bassLevel = 0.0;
  let midLevel = 0.0;
  let highFrequencyLevel = 0.0;
  let mouthAperture = 0.0;
  let mouthShake = 0.0;
  let estimatedPitchBias = 0.0;

  // Lightweight IndexedDB store for recorded audio blobs (avoids localStorage quota overflow)
  const IDB_NAME = 'mochi_soundboard_idb';
  const IDB_STORE = 'clip_audio';

  function openAudioIDB() {
    return new Promise((resolve) => {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_e) {
        resolve(null);
      }
    });
  }

  async function saveClipAudioToIDB(clipId, dataUrl) {
    if (!clipId || !dataUrl) return;
    const db = await openAudioIDB();
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dataUrl, clipId);
    } catch (_e) {}
  }

  async function loadClipAudioFromIDB(clipId) {
    const db = await openAudioIDB();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(clipId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_e) {
        resolve(null);
      }
    });
  }

  async function deleteClipAudioFromIDB(clipId) {
    const db = await openAudioIDB();
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(clipId);
    } catch (_e) {}
  }

  function initAudioContext() {
    if (audioCtx && audioCtx.state === 'closed') {
      audioCtx = null;
      analyser = null;
      dataArray = null;
      pitchShifterNode = null;
      formantFilter1 = null;
      formantFilter2 = null;
      monitorGain = null;
      masterEffectGain = null;
      destStreamNode = null;
      soundboardGain = null;
      micSource = null;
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

  async function ensureAudioReady() {
    const ctx = initAudioContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch (_e) {
        return ctx;
      }
    }
    return ctx;
  }

  function hydrateRecordedClipsFromIDB() {
    const recorded = soundboardClips.filter((c) => c.type === 'recording' && !c.dataUrl);
    if (!recorded.length) return;
    Promise.all(
      recorded.map(async (c) => {
        const stored = await loadClipAudioFromIDB(c.id);
        if (stored) {
          c.dataUrl = stored;
        }
      })
    ).then(() => {
      if (onClipsChangeCallback) onClipsChangeCallback(soundboardClips);
    }).catch(() => {});
  }

  function initDefaultClips() {
    const saved = localStorage.getItem('mochi_soundboard_clips');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          soundboardClips = parsed;
          // Migrate any legacy inline dataUrls into IndexedDB quietly
          soundboardClips.forEach((c) => {
            if (c.type === 'recording' && c.dataUrl) {
              saveClipAudioToIDB(c.id, c.dataUrl);
            }
          });
          hydrateRecordedClipsFromIDB();
          return;
        }
      } catch (_e) {
        // Fall back to built-ins
      }
    }

    soundboardClips = [
      { id: 'clip_1', nameEn: 'Gum Moring~!', nameSi: 'සුබ උදෑසනක්~!', type: 'synth', phraseId: 1, hotkey: '1', loop: false },
      { id: 'clip_2', nameEn: 'Hewwo Bestie!', nameSi: 'හෙලෝ හොඳම යාළුවේ!', type: 'synth', phraseId: 2, hotkey: '2', loop: false },
      { id: 'clip_3', nameEn: 'Yaaawn Cozy Nap...', nameSi: 'ඈනුමක්... නිදිමතයි', type: 'synth', phraseId: 21, hotkey: '3', loop: false },
      { id: 'clip_4', nameEn: 'Good Job Studying!', nameSi: 'හොඳින් පාඩම් කළා!', type: 'synth', phraseId: 11, hotkey: '4', loop: false },
      { id: 'clip_5', nameEn: 'Mochi Loves You ♥', nameSi: 'මම ආදරෙයි ♥', type: 'synth', phraseId: 32, hotkey: '5', loop: false },
      { id: 'clip_6', nameEn: 'Marshmallow Purr', nameSi: 'සතුටු කෙඳිරිය', type: 'synth', phraseId: 67, hotkey: '6', loop: false },
      { id: 'clip_7', nameEn: 'Study Break Chime', nameSi: 'පාඩම් විවේක නාදය', type: 'synth', phraseId: 20, hotkey: '7', loop: false },
      { id: 'clip_8', nameEn: 'Startle Wake Gasp!', nameSi: 'බියෙන් ගැස්සීම!', type: 'synth', phraseId: 51, hotkey: '8', loop: false },
      { id: 'clip_9', nameEn: 'Sweet Dreams Zzz...', nameSi: 'සුවබර නින්දක් Zzz...', type: 'synth', phraseId: 99, hotkey: '9', loop: false }
    ];
    saveClipsToStorage();
  }

  function saveClipsToStorage() {
    try {
      const serializable = soundboardClips.map((c) => ({
        id: c.id,
        nameEn: c.nameEn,
        nameSi: c.nameSi,
        type: c.type,
        phraseId: c.phraseId,
        hotkey: c.hotkey,
        loop: c.loop,
        hasRecordedAudio: Boolean(c.dataUrl || c.hasRecordedAudio),
        duration: c.duration || 0
      }));
      localStorage.setItem('mochi_soundboard_clips', JSON.stringify(serializable));
    } catch (_e) {
      // storage quota or private mode
    }
  }

  function readRingLinear(idxFloat) {
    const wrapped = ((idxFloat % RING_SIZE) + RING_SIZE) % RING_SIZE;
    const i0 = wrapped | 0;
    const i1 = (i0 + 1) & RING_MASK;
    const frac = wrapped - i0;
    return ringBuffer[i0] * (1.0 - frac) + ringBuffer[i1] * frac;
  }

  function setupPitchShifterGraph() {
    const ctx = initAudioContext();
    if (!ctx) return;

    if (!analyser) {
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.45;
      dataArray = new Uint8Array(analyser.frequencyBinCount);
    }

    if (!soundboardGain) {
      soundboardGain = ctx.createGain();
      soundboardGain.gain.value = 1.0;
      soundboardGain.connect(analyser);
      soundboardGain.connect(ctx.destination);
    }

    if (!pitchShifterNode) {
      formantFilter2 = ctx.createBiquadFilter();
      formantFilter2.type = 'highpass';
      formantFilter2.frequency.value = 140;

      formantFilter1 = ctx.createBiquadFilter();
      formantFilter1.type = 'peaking';
      formantFilter1.frequency.value = 2600;
      formantFilter1.Q.value = 1.8;
      formantFilter1.gain.value = 7.5;

      // Real-time dual-phasor OLA pitch shifter (works cleanly without external Worklet files)
      pitchShifterNode = ctx.createScriptProcessor(1024, 1, 1);
      const sr = ctx.sampleRate || 48000;
      const phasorFreq = sr / GRAIN_SIZE; // grain cycling rate

      pitchShifterNode.onaudioprocess = (ev) => {
        if (!ev.inputBuffer || !ev.outputBuffer || ev.inputBuffer.numberOfChannels === 0 || ev.outputBuffer.numberOfChannels === 0) {
          return;
        }
        const input = ev.inputBuffer.getChannelData(0);
        const output = ev.outputBuffer.getChannelData(0);
        const len = Math.min(input.length, output.length);

        const pitch = voiceChangerActive && Number.isFinite(currentPitch) ? currentPitch : 1.0;
        const flutterAmt = voiceChangerActive && Number.isFinite(currentFlutter) ? currentFlutter : 0.0;
        const robotAmt = voiceChangerActive && Number.isFinite(currentRobotMod) ? currentRobotMod : 0.0;

        for (let i = 0; i < len; i++) {
          const sample = Number.isFinite(input[i]) ? input[i] : 0.0;
          ringBuffer[writeIdx] = sample;

          if (Math.abs(pitch - 1.0) < 0.03 && flutterAmt < 0.02 && robotAmt < 0.02) {
            output[i] = sample;
            writeIdx = (writeIdx + 1) & RING_MASK;
            continue;
          }

          // Modulate pitch subtly with bird-like flutter LFO
          flutterPhase += (2.0 * Math.PI * 8.5) / sr;
          if (flutterPhase > Math.PI * 2.0) flutterPhase -= Math.PI * 2.0;
          const vibrato = 1.0 + Math.sin(flutterPhase) * flutterAmt * 0.09;
          const effPitch = Math.max(0.5, Math.min(2.5, pitch * vibrato));

          // Phase increment proportional to (1 - pitch) / GRAIN_SIZE
          const deltaPhase = ((1.0 - effPitch) * phasorFreq) / sr;
          readPhaseA = (readPhaseA + deltaPhase + 10.0) % 1.0;
          readPhaseB = (readPhaseA + 0.5) % 1.0;

          const winA = 1.0 - Math.abs(2.0 * readPhaseA - 1.0);
          const winB = 1.0 - Math.abs(2.0 * readPhaseB - 1.0);

          const offsetA = readPhaseA * GRAIN_SIZE;
          const offsetB = readPhaseB * GRAIN_SIZE;

          const sA = readRingLinear(writeIdx - offsetA);
          const sB = readRingLinear(writeIdx - offsetB);
          let mixed = sA * winA + sB * winB;

          // Subtle chirpy AM flutter
          if (flutterAmt > 0.05) {
            mixed *= 1.0 - flutterAmt * 0.18 * (0.5 + 0.5 * Math.sin(flutterPhase * 1.5));
          }

          // Optional Mini Robot Ring Modulator
          if (robotAmt > 0.02) {
            robotPhase += (2.0 * Math.PI * 62.0) / sr;
            if (robotPhase > Math.PI * 2.0) robotPhase -= Math.PI * 2.0;
            const ring = Math.sin(robotPhase);
            mixed = mixed * (1.0 - robotAmt * 0.65) + (mixed * ring) * (robotAmt * 0.85);
          }

          output[i] = Number.isFinite(mixed) ? Math.max(-0.98, Math.min(0.98, mixed)) : 0.0;
          writeIdx = (writeIdx + 1) & RING_MASK;
        }
      };

      masterEffectGain = ctx.createGain();
      masterEffectGain.gain.value = 1.0;

      monitorGain = ctx.createGain();
      monitorGain.gain.value = monitorEnabled ? 0.9 : 0.0;

      formantFilter2.connect(pitchShifterNode);
      pitchShifterNode.connect(formantFilter1);
      formantFilter1.connect(masterEffectGain);

      masterEffectGain.connect(analyser);
      masterEffectGain.connect(monitorGain);
      monitorGain.connect(ctx.destination);
    }
  }

  function hasLiveMicTrack(stream) {
    if (!stream) return false;
    const tracks = stream.getAudioTracks();
    return tracks.length > 0 && tracks.some((t) => t.readyState === 'live');
  }

  function connectMicToGraph(stream) {
    const ctx = initAudioContext();
    if (!ctx || !stream) return;

    setupPitchShifterGraph();

    if (micSource) {
      try {
        micSource.disconnect();
      } catch (_e) {}
      micSource = null;
    }

    micSource = ctx.createMediaStreamSource(stream);
    micSource.connect(formantFilter2);
    applyVoiceParameters();
  }

  function applyVoiceParameters() {
    if (!audioCtx || audioCtx.state === 'closed') return;
    const now = audioCtx.currentTime;

    if (formantFilter1) {
      const targetFreq = 1650 + (currentFormant - 0.6) * 1450;
      formantFilter1.frequency.setTargetAtTime(Math.max(800, Math.min(5200, targetFreq)), now, 0.04);
      const gainDb = (currentFormant - 1.0) * 11.0;
      formantFilter1.gain.setTargetAtTime(Math.max(-6.0, Math.min(14.0, gainDb)), now, 0.04);
    }

    if (monitorGain) {
      monitorGain.gain.setTargetAtTime(voiceChangerActive && monitorEnabled ? 0.9 : 0.0, now, 0.04);
    }
  }

  async function startVoiceChanger() {
    const ctx = await ensureAudioReady();
    if (!ctx) return false;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return false;
    }

    try {
      if (!hasLiveMicTrack(micStream)) {
        if (micStream) {
          micStream.getTracks().forEach((t) => t.stop());
          micStream = null;
          micSource = null;
        }
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
        });
      }
      connectMicToGraph(micStream);
      voiceChangerActive = true;
      applyVoiceParameters();
      return true;
    } catch (_e) {
      voiceChangerActive = false;
      return false;
    }
  }

  function stopVoiceChanger() {
    voiceChangerActive = false;
    if (monitorGain && audioCtx) {
      monitorGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.04);
    }
  }

  function setMonitorEnabled(val) {
    monitorEnabled = Boolean(val);
    if (monitorGain && audioCtx) {
      monitorGain.gain.setTargetAtTime(voiceChangerActive && monitorEnabled ? 0.9 : 0.0, audioCtx.currentTime, 0.04);
    }
  }

  function setPitch(val, fromUser = true) {
    currentPitch = Math.max(0.5, Math.min(2.5, Number(val) || 1.0));
    if (fromUser) {
      customPitch = currentPitch;
      currentPresetId = 'custom_mix';
      currentRobotMod = 0.0;
    }
    applyVoiceParameters();
  }

  function setFormant(val, fromUser = true) {
    currentFormant = Math.max(0.6, Math.min(2.2, Number(val) || 1.0));
    if (fromUser) {
      customFormant = currentFormant;
      currentPresetId = 'custom_mix';
      currentRobotMod = 0.0;
    }
    applyVoiceParameters();
  }

  function setFlutter(val, fromUser = true) {
    currentFlutter = Math.max(0.0, Math.min(1.0, Number(val) || 0.0));
    if (fromUser) {
      customFlutter = currentFlutter;
      currentPresetId = 'custom_mix';
      currentRobotMod = 0.0;
    }
    applyVoiceParameters();
  }

  function setNoiseGate(val) {
    noiseGateLevel = Math.max(0.008, Math.min(0.25, Number(val) || 0.04));
  }

  function setAudioReactivityTuning({ gain, noiseGate, attackSmooth, releaseSmooth } = {}) {
    if (gain !== undefined && Number.isFinite(Number(gain))) {
      lipGain = Math.max(0.9, Math.min(7.5, Number(gain)));
    }
    if (noiseGate !== undefined && Number.isFinite(Number(noiseGate))) {
      setNoiseGate(noiseGate);
    }
    if (attackSmooth !== undefined && Number.isFinite(Number(attackSmooth))) {
      lipAttackSmooth = Math.max(4.0, Math.min(48.0, Number(attackSmooth)));
    }
    if (releaseSmooth !== undefined && Number.isFinite(Number(releaseSmooth))) {
      lipReleaseSmooth = Math.max(2.0, Math.min(48.0, Number(releaseSmooth)));
    }
  }

  function applyPreset(presetId) {
    if (!presetId) {
      currentPresetId = null;
      currentPitch = 1.6;
      currentFormant = 1.4;
      currentFlutter = 0.15;
      currentRobotMod = 0.0;
      applyVoiceParameters();
      return null;
    }
    const found = VOICE_CHANGER_PRESETS.find((p) => p.id === presetId) || VOICE_CHANGER_PRESETS[0];
    currentPresetId = found.id;
    if (found.id === 'custom_mix') {
      currentPitch = customPitch;
      currentFormant = customFormant;
      currentFlutter = customFlutter;
      currentRobotMod = 0.0;
    } else {
      currentPitch = found.pitch;
      currentFormant = found.formant;
      currentFlutter = found.flutter;
      currentRobotMod = found.robotMod || 0.0;
    }
    applyVoiceParameters();
    return found;
  }

  function playProceduralPhrase(phraseId, onFinish) {
    const ctx = initAudioContext();
    if (!ctx) return null;
    setupPitchShifterGraph();

    const phrase = CUTE_VOICE_PHRASES.find((p) => p.id === Number(phraseId)) || CUTE_VOICE_PHRASES[0];
    const syllableCount = phrase.syllables || 7;
    const mood = phrase.mood || 'happy';

    const basePitchFactor = Number.isFinite(currentPitch) ? currentPitch : 1.6;
    const scaleNotes = mood === 'sleepy'
      ? [440, 493.88, 523.25, 440, 392]
      : mood === 'scared'
        ? [784, 987.77, 880, 1046.5, 932]
        : [659.25, 783.99, 880.0, 987.77, 1046.5, 880.0, 783.99];

    const stepDur = mood === 'sleepy' ? 0.18 : 0.125;
    const totalDuration = syllableCount * stepDur + 0.12;

    const schedulePhraseNotes = () => {
      if (!audioCtx || audioCtx.state === 'closed' || !soundboardGain) return;
      let offset = 0.03;
      for (let i = 0; i < syllableCount; i++) {
        const fBase = Math.max(80, scaleNotes[(i + Math.floor(Math.random() * 2)) % scaleNotes.length] * Math.max(0.65, Math.min(1.85, basePitchFactor * 0.72)));
        const dur = (mood === 'sleepy' ? 0.15 : 0.09) + (i % 2) * 0.025;
        const startTime = audioCtx.currentTime + offset;

        const osc1 = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        const oscSub = audioCtx.createOscillator();
        const noteGain = audioCtx.createGain();

        osc1.type = currentRobotMod > 0.2 ? 'sawtooth' : 'triangle';
        osc2.type = 'sine';
        oscSub.type = 'triangle';

        const endMult = (i === syllableCount - 1) ? 1.15 : (0.95 + (i % 3) * 0.08);
        osc1.frequency.setValueAtTime(fBase, startTime);
        osc1.frequency.exponentialRampToValueAtTime(Math.max(40, fBase * endMult), startTime + dur);

        osc2.frequency.setValueAtTime(fBase * (currentFormant > 1.2 ? 2.15 : 2.0), startTime);
        osc2.frequency.exponentialRampToValueAtTime(Math.max(40, fBase * 2.0 * endMult), startTime + dur);

        oscSub.frequency.setValueAtTime(Math.max(40, fBase * 0.5), startTime);

        noteGain.gain.setValueAtTime(0.0001, startTime);
        noteGain.gain.linearRampToValueAtTime(0.11, startTime + 0.015);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

        osc1.connect(noteGain);
        osc2.connect(noteGain);
        oscSub.connect(noteGain);

        noteGain.connect(soundboardGain);

        osc1.start(startTime);
        osc2.start(startTime);
        oscSub.start(startTime);
        osc1.stop(startTime + dur + 0.025);
        osc2.stop(startTime + dur + 0.025);
        oscSub.stop(startTime + dur + 0.025);

        offset += stepDur;
      }
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(schedulePhraseNotes).catch(() => {});
    } else {
      schedulePhraseNotes();
    }

    if (currentSynthTimer) {
      clearTimeout(currentSynthTimer);
      currentSynthTimer = null;
    }
    if (onFinish) {
      currentSynthTimer = setTimeout(() => {
        currentSynthTimer = null;
        onFinish();
      }, totalDuration * 1000);
    }

    return { phrase, duration: totalDuration };
  }

  function playChime(type = 'boop') {
    const ctx = initAudioContext();
    if (!ctx) return;
    setupPitchShifterGraph();

    const freqs = type === 'study_break'
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : type === 'wake_alert'
        ? [880, 1174.66, 1760]
        : type === 'squeeze'
          ? [380, 560, 480]
          : type === 'sneeze'
            ? [700, 1200, 420]
            : type === 'snore'
              ? [180, 150]
              : [659.25, 880.0, 1318.5];

    const scheduleChime = () => {
      if (!audioCtx || audioCtx.state === 'closed' || !soundboardGain) return;
      const now = audioCtx.currentTime + 0.005;
      for (let i = 0; i < freqs.length; i++) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = (type === 'squeeze' || type === 'snore') ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(Math.max(40, freqs[i]), now + i * 0.06);

        const peak = type === 'snore' ? 0.05 : 0.095;
        gain.gain.setValueAtTime(0.0001, now + i * 0.06);
        gain.gain.linearRampToValueAtTime(peak, now + i * 0.06 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.35);

        osc.connect(gain);
        gain.connect(soundboardGain);

        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.38);
      }
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(scheduleChime).catch(() => {});
    } else {
      scheduleChime();
    }
  }

  async function decodeDataUrlBuffer(clip) {
    if (decodedBufferCache.has(clip.id)) {
      return decodedBufferCache.get(clip.id);
    }
    const ctx = await ensureAudioReady();
    if (!ctx) return null;
    if (!clip.dataUrl && clip.hasRecordedAudio) {
      clip.dataUrl = await loadClipAudioFromIDB(clip.id);
    }
    if (!clip.dataUrl) return null;
    try {
      const resp = await fetch(clip.dataUrl);
      const arrBuf = await resp.arrayBuffer();
      const audioBuf = await ctx.decodeAudioData(arrBuf);
      decodedBufferCache.set(clip.id, audioBuf);
      return audioBuf;
    } catch (_e) {
      return null;
    }
  }

  function audioBufferToWavBlob(audioBuffer) {
    const numChannels = Math.min(2, audioBuffer.numberOfChannels || 1);
    const sampleRate = audioBuffer.sampleRate || 44100;
    const length = audioBuffer.length;
    const bytesPerSample = 2;
    const blockAlign = numChannels * bytesPerSample;
    const dataByteLength = length * blockAlign;
    const buffer = new ArrayBuffer(44 + dataByteLength);
    const view = new DataView(buffer);

    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataByteLength, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataByteLength, true);

    const channels = [];
    for (let ch = 0; ch < numChannels; ch++) {
      channels.push(audioBuffer.getChannelData(ch));
    }

    let offset = 44;
    for (let i = 0; i < length; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const sample = Math.max(-1, Math.min(1, channels[ch][i] || 0));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        offset += 2;
      }
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  async function downloadClipAsWav(clipId) {
    const clip = soundboardClips.find((c) => c.id === clipId);
    if (!clip) return false;
    const audioBuf = await decodeDataUrlBuffer(clip);
    if (!audioBuf) return false;
    const wavBlob = audioBufferToWavBlob(audioBuf);
    const url = URL.createObjectURL(wavBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(clip.nameEn || 'mochi_voice').replace(/[^a-zA-Z0-9_-]+/g, '_')}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  }

  function stopSoundboardPlayback() {
    if (currentSynthTimer) {
      clearTimeout(currentSynthTimer);
      currentSynthTimer = null;
    }
    if (currentPlayingSource) {
      try {
        currentPlayingSource.onended = null;
        if (currentPlayingSource.stop) currentPlayingSource.stop();
        if (currentPlayingSource.disconnect) currentPlayingSource.disconnect();
      } catch (_e) {}
      currentPlayingSource = null;
    }
  }

  async function playSoundboardClip(clipId, onFinish) {
    const clip = soundboardClips.find((c) => c.id === clipId);
    if (!clip) return null;

    stopSoundboardPlayback();

    if (clip.type === 'synth') {
      const res = playProceduralPhrase(clip.phraseId || 1, () => {
        if (clip.loop) {
          playSoundboardClip(clipId, onFinish);
        } else if (onFinish) {
          onFinish();
        }
      });
      return res;
    }

    const ctx = await ensureAudioReady();
    if (!ctx) return null;
    setupPitchShifterGraph();

    const audioBuf = await decodeDataUrlBuffer(clip);
    if (audioBuf && soundboardGain) {
      const src = ctx.createBufferSource();
      src.buffer = audioBuf;
      src.loop = Boolean(clip.loop);
      src.connect(soundboardGain);
      src.onended = () => {
        if (currentPlayingSource === src) {
          currentPlayingSource = null;
        }
        if (!src.loop && onFinish) {
          onFinish();
        }
      };
      currentPlayingSource = src;
      src.start(0);
      return { clip, duration: audioBuf.duration || clip.duration || 2.0 };
    }
    return null;
  }

  function setRecordWithEffect(val) {
    recordWithEffect = Boolean(val);
  }

  async function startRecording(withVoiceEffect = recordWithEffect) {
    if (isRecording) return false;
    const ctx = await ensureAudioReady();
    if (!ctx) return false;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return false;
    }

    recordWithEffect = Boolean(withVoiceEffect);

    try {
      if (!hasLiveMicTrack(micStream)) {
        if (micStream) {
          micStream.getTracks().forEach((t) => t.stop());
          micStream = null;
          micSource = null;
        }
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
        });
      }

      if (!micSource) {
        connectMicToGraph(micStream);
      }

      let recordStream = micStream;
      if (recordWithEffect && masterEffectGain) {
        if (!destStreamNode) {
          destStreamNode = ctx.createMediaStreamDestination();
          masterEffectGain.connect(destStreamNode);
        }
        recordStream = destStreamNode.stream;
      }

      recordedChunks = [];
      mediaRecorder = new MediaRecorder(recordStream);
      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunks.push(e.data);
        }
      };
      mediaRecorder.start(100);
      isRecording = true;
      return true;
    } catch (_e) {
      isRecording = false;
      return false;
    }
  }

  function findNextHotkey() {
    const used = new Set(soundboardClips.map((c) => c.hotkey).filter(Boolean));
    for (let n = 1; n <= 9; n++) {
      if (!used.has(String(n))) return String(n);
    }
    return null;
  }

  function stopRecording(customName = '') {
    return new Promise((resolve) => {
      if (!mediaRecorder || !isRecording) {
        resolve(null);
        return;
      }

      mediaRecorder.onstop = () => {
        isRecording = false;
        const mime = mediaRecorder.mimeType || 'audio/webm';
        const blob = new Blob(recordedChunks, { type: mime });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64Url = reader.result;
          const nextIndex = soundboardClips.length + 1;
          const trimmed = String(customName || '').trim();
          const newId = `clip_rec_${Date.now()}`;
          const assignedKey = findNextHotkey();
          const newClip = {
            id: newId,
            nameEn: trimmed || `Recorded Voice ${nextIndex}`,
            nameSi: trimmed || `පටිගත කළ හඬ ${nextIndex}`,
            type: 'recording',
            hotkey: assignedKey,
            loop: false,
            hasRecordedAudio: true,
            dataUrl: base64Url,
            duration: Math.max(1, Math.round(blob.size / 16000))
          };
          await saveClipAudioToIDB(newId, base64Url);
          soundboardClips.push(newClip);
          saveClipsToStorage();
          resolve(newClip);
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorder.stop();
    });
  }

  function deleteClip(clipId) {
    decodedBufferCache.delete(clipId);
    deleteClipAudioFromIDB(clipId);
    soundboardClips = soundboardClips.filter((c) => c.id !== clipId);
    saveClipsToStorage();
  }

  function toggleClipLoop(clipId) {
    const clip = soundboardClips.find((c) => c.id === clipId);
    if (clip) {
      clip.loop = !clip.loop;
      saveClipsToStorage();
      return clip.loop;
    }
    return false;
  }

  function updateLipSync(dt) {
    if (!analyser || !dataArray) {
      liveAudioLevel = 0.0;
      bassLevel = 0.0;
      midLevel = 0.0;
      highFrequencyLevel = 0.0;
      mouthAperture = 0.0;
      mouthShake = 0.0;
      return {
        liveAudioLevel: 0,
        bassLevel: 0,
        midLevel: 0,
        highFrequencyLevel: 0,
        mouthAperture: 0,
        mouthShake: 0
      };
    }

    analyser.getByteFrequencyData(dataArray);

    const len = dataArray.length;
    const bassEnd = Math.max(1, Math.floor(len * 0.18));
    const midEnd = Math.max(bassEnd + 1, Math.floor(len * 0.45));

    let sum = 0;
    let bassSum = 0;
    let midSum = 0;
    let highSum = 0;

    for (let i = 0; i < len; i++) {
      const v = dataArray[i];
      sum += v;
      if (i < bassEnd) bassSum += v;
      else if (i < midEnd) midSum += v;
      else highSum += v;
    }

    const avg = sum / (len * 255.0);
    bassLevel = bassSum / (bassEnd * 255.0);
    midLevel = midSum / ((midEnd - bassEnd) * 255.0);
    highFrequencyLevel = highSum / (Math.max(1, len - midEnd) * 255.0);

    const targetAperture = Math.max(0.0, Math.min(1.0, (avg - noiseGateLevel) * lipGain));
    const smoothRate = targetAperture > mouthAperture ? lipAttackSmooth : lipReleaseSmooth;
    mouthAperture += (targetAperture - mouthAperture) * Math.min(1.0, dt * smoothRate);
    mouthShake = mouthAperture > 0.08 ? (Math.random() - 0.5) * mouthAperture * 1.45 : 0.0;
    liveAudioLevel = avg;
    const rawBias = Math.max(-1.0, Math.min(1.0, (highFrequencyLevel - bassLevel) * 4.5));
    estimatedPitchBias += (rawBias - estimatedPitchBias) * Math.min(1.0, dt * 8.0);

    return {
      liveAudioLevel,
      bassLevel,
      midLevel,
      highFrequencyLevel,
      mouthAperture,
      mouthShake,
      estimatedPitchBias
    };
  }

  initDefaultClips();

  return {
    initAudioContext,
    startVoiceChanger,
    stopVoiceChanger,
    isVoiceChangerActive: () => voiceChangerActive,
    setMonitorEnabled,
    isMonitorEnabled: () => monitorEnabled,
    setRecordWithEffect,
    isRecordWithEffect: () => recordWithEffect,
    setPitch,
    setFormant,
    setFlutter,
    setNoiseGate,
    setAudioReactivityTuning,
    getPitch: () => currentPitch,
    getFormant: () => currentFormant,
    getFlutter: () => currentFlutter,
    applyPreset,
    getPresetId: () => currentPresetId,
    playProceduralPhrase,
    playChime,
    playSoundboardClip,
    stopSoundboardPlayback,
    startRecording,
    stopRecording,
    isRecording: () => isRecording,
    getClips: () => soundboardClips,
    onClipsLoaded: (cb) => {
      onClipsChangeCallback = cb;
    },
    deleteClip,
    toggleClipLoop,
    downloadClipAsWav,
    updateLipSync
  };
}
