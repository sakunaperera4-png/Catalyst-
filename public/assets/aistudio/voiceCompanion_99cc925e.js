/**
 * Real-time Microphone Sound & Speech Companion for Mochi-Puff.
 * Uses Web Audio API AnalyserNode for instant voice/sound activity detection
 * plus optional Web Speech API recognition to pick context-aware cute replies.
 */
export function createVoiceCompanion() {
  let isActive = false;
  let isRequesting = false;
  let stream = null;
  let audioCtx = null;
  let analyser = null;
  let sourceNode = null;
  let timeDomainData = null;
  let recognition = null;

  let noiseFloor = 0.015;
  let currentLevel = 0.0;
  let userSpeaking = false;
  let speechHeardFrames = 0;
  let silenceTimer = 0.0;
  let replyCooldown = 0.0;
  let lastTranscript = '';
  let lastTranscriptTime = 0.0;

  let statusCallback = null;
  let replyCallback = null;
  let listeningCallback = null;

  const GENERAL_REPLIES = [
    { text: 'Hewwo~! Mochi heard you! *wiggles fluff*', syllables: 6, mood: 'happy' },
    { text: 'Ehehe~ tell Mochi more!!', syllables: 5, mood: 'happy' },
    { text: 'Mew mew~ that sounds super cute!', syllables: 6, mood: 'happy' },
    { text: 'Chirp! Mochi is listening closely~', syllables: 6, mood: 'happy' },
    { text: 'Yayaya~! *happy marshmallow bounce*', syllables: 6, mood: 'happy' },
    { text: 'Puff-puff! You have the nicest voice ♥', syllables: 7, mood: 'happy' }
  ];
  let generalIdx = 0;

  function pickCuteReply(transcript, state = {}) {
    const clean = (transcript || '').toLowerCase().trim();

    if (state.isSleeping || state.sleepWeight > 0.25) {
      return { text: 'Mmh... wah?! Who woke sleepy Mochi?!', syllables: 7, mood: 'scared', wakeScared: true };
    }

    if (clean) {
      if (/\b(good\s*morning|gum\s*moring|morning)\b/.test(clean)) {
        return { text: 'Gum moring~! Did you sleep well? *wiggles fluff*', syllables: 8, mood: 'happy' };
      }
      if (/\b(hi|hello|hey|hewwo|yo)\b/.test(clean)) {
        return { text: 'Hewwo bestie!! So happy you talked to me!', syllables: 7, mood: 'happy' };
      }
      if (/\b(cute|adorable|fluffy|soft|sweet|pretty|love)\b/.test(clean)) {
        return { text: 'Ehehe~ Mochi is blushing so pink! ♥', syllables: 7, mood: 'happy' };
      }
      if (/\b(study|read|book|homework|work|learn|write)\b/.test(clean)) {
        return { text: 'Ooh let us study together! Fighting~!', syllables: 7, mood: 'happy' };
      }
      if (/\b(sleep|tired|sleepy|nap|night|bed)\b/.test(clean)) {
        return { text: 'Yaaawn~ Mochi is getting cozy eepy too...', syllables: 7, mood: 'sleepy' };
      }
      if (/\b(dance|music|sing|party|vibe|happy)\b/.test(clean)) {
        return { text: 'Wiggle wiggle! Dance time with Mochi~ ♪', syllables: 7, mood: 'happy' };
      }
      if (/\b(squeeze|squish|hug|pet|cuddle)\b/.test(clean)) {
        return { text: 'Squiiish me gently~ soft like mochi!', syllables: 6, mood: 'happy' };
      }
      if (/\b(name|who are you|what are you)\b/.test(clean)) {
        return { text: "I'm Mochi-Puff! Your tiny fluffy buddy!", syllables: 7, mood: 'happy' };
      }
      if (/\b(bye|goodbye|see you|later)\b/.test(clean)) {
        return { text: 'Bye-bye~ come squish Mochi again soon! ♥', syllables: 7, mood: 'happy' };
      }
    }

    if (state.isStudying) {
      return { text: 'Shhh... reading with you! You got this~', syllables: 6, mood: 'happy' };
    }
    if (state.isDancing) {
      return { text: 'La-la-la! Sing with Mochi~ ♫', syllables: 6, mood: 'happy' };
    }
    if (state.isSqueezing) {
      return { text: 'Squiiish~ ehehe that tickles!!', syllables: 5, mood: 'happy' };
    }
    if (state.isHeadPerch) {
      return { text: 'Comfy on your head~! Say more!', syllables: 6, mood: 'happy' };
    }

    const pick = GENERAL_REPLIES[generalIdx % GENERAL_REPLIES.length];
    generalIdx++;
    return pick;
  }

  function startSpeechRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;

    try {
      recognition = new SpeechRec();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res[0] ? res[0].transcript : '';
          if (text) {
            lastTranscript = text;
            lastTranscriptTime = performance.now() * 0.001;
          }
        }
      };

      recognition.onerror = () => {};
      recognition.onend = () => {
        if (isActive) {
          try {
            recognition.start();
          } catch (_e) {
            // Ignore restart race
          }
        }
      };
      recognition.start();
    } catch (_e) {
      recognition = null;
    }
  }

  async function start() {
    if (isActive || isRequesting) return isActive;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (statusCallback) statusCallback(false, 'Microphone unavailable in this browser');
      return false;
    }

    isRequesting = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });

      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) {
        throw new Error('Web Audio API unavailable');
      }
      if (audioCtx && audioCtx.state !== 'closed') {
        try {
          await audioCtx.close();
        } catch (_e) {}
      }
      audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      sourceNode = audioCtx.createMediaStreamSource(stream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.45;
      sourceNode.connect(analyser);
      timeDomainData = new Uint8Array(analyser.fftSize);

      noiseFloor = 0.015;
      userSpeaking = false;
      speechHeardFrames = 0;
      silenceTimer = 0.0;
      replyCooldown = 1.05;
      lastTranscript = '';
      isActive = true;

      startSpeechRecognition();
      if (statusCallback) statusCallback(true, 'Listening for your voice... speak to Mochi!');
      return true;
    } catch (_err) {
      stop();
      if (statusCallback) statusCallback(false, 'Microphone permission denied or unavailable');
      return false;
    } finally {
      isRequesting = false;
    }
  }

  function stop() {
    isActive = false;
    userSpeaking = false;
    speechHeardFrames = 0;
    silenceTimer = 0.0;
    currentLevel = 0.0;

    if (recognition) {
      try {
        recognition.onend = null;
        recognition.stop();
      } catch (_e) {
        // Ignore
      }
      recognition = null;
    }
    if (sourceNode) {
      try {
        sourceNode.disconnect();
      } catch (_e) {
        // Ignore
      }
      sourceNode = null;
    }
    if (audioCtx) {
      try {
        if (audioCtx.state !== 'closed') {
          audioCtx.close().catch(() => {});
        }
      } catch (_e) {
        // Ignore
      }
      audioCtx = null;
    }
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    analyser = null;
    timeDomainData = null;

    if (listeningCallback) listeningCallback(false, 0);
    if (statusCallback) statusCallback(false, 'Voice Mic OFF');
  }

  function update(dt, state = {}) {
    if (!isActive || !analyser || !timeDomainData) return;

    const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
    if (replyCooldown > 0.0) {
      replyCooldown = Math.max(0.0, replyCooldown - safeDt);
    }

    analyser.getByteTimeDomainData(timeDomainData);
    let sumSq = 0;
    for (let i = 0; i < timeDomainData.length; i++) {
      const v = (timeDomainData[i] - 128) / 128.0;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / timeDomainData.length);
    currentLevel = currentLevel * 0.6 + rms * 0.4;

    // Adaptive ambient noise floor when quiet
    if (!userSpeaking && rms < noiseFloor * 1.8) {
      noiseFloor = noiseFloor * 0.96 + rms * 0.04;
    }
    const triggerThreshold = Math.max(0.022, noiseFloor * 2.2);

    if (replyCooldown <= 0.0 && rms > triggerThreshold) {
      speechHeardFrames++;
      silenceTimer = 0.0;
      if (!userSpeaking && speechHeardFrames >= 3) {
        userSpeaking = true;
        if (listeningCallback) listeningCallback(true, currentLevel);
      }
    } else if (userSpeaking) {
      silenceTimer += safeDt;
      if (silenceTimer >= 0.45) {
        userSpeaking = false;
        speechHeardFrames = 0;
        silenceTimer = 0.0;
        if (listeningCallback) listeningCallback(false, 0);

        const nowSec = performance.now() * 0.001;
        const freshTranscript = (nowSec - lastTranscriptTime < 3.5) ? lastTranscript : '';
        lastTranscript = '';
        const reply = pickCuteReply(freshTranscript, state);
        replyCooldown = Math.max(1.2, reply.syllables * 0.14 + 0.55);
        if (replyCallback) {
          replyCallback(reply);
        }
      }
    } else {
      speechHeardFrames = Math.max(0, speechHeardFrames - 1);
    }
  }

  return {
    start,
    stop,
    isActive: () => isActive,
    isUserSpeaking: () => userSpeaking,
    getLevel: () => currentLevel,
    onStatusChange: (cb) => { statusCallback = cb; },
    onReply: (cb) => { replyCallback = cb; },
    onListeningState: (cb) => { listeningCallback = cb; },
    update
  };
}
