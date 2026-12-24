import {
  DEFAULT_EQ_BANDS,
  EQ_BANDS,
  EQ_PRESET_BANDS,
  type EqPreset,
  type Track,
} from '../data/musicData';

/**
 * 8-band Web Audio API equalizer + synthesizer fallback engine.
 * Routes uploaded local audio, same-origin YouTube audio proxy streams, and synth chords
 * through Preamp -> 8-Band BiquadFilter EQ -> Master Output.
 */
class SoundbeatsAudioEngine {
  private ctx: AudioContext | null = null;
  private preampGain: GainNode | null = null;
  private synthGain: GainNode | null = null;
  private bandFilters: BiquadFilterNode[] = [];
  private stepTimer: number | null = null;
  private stepIndex = 0;
  private isPlaying = false;
  private volume = 0.72;
  private eqPreset: EqPreset = 'Casual Flat';
  private customBands: number[] = [...DEFAULT_EQ_BANDS];
  private preampDb = 0;
  private bassBoost = false;
  private currentTrack: Track | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private attachedElements = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();
  private analyser: AnalyserNode | null = null;
  private freqBins: Uint8Array<ArrayBuffer> | null = null;

  private synthOffsetSec = 0;
  private synthStartWallMs = 0;

  public onEnded?: () => void;
  public onDurationKnown?: (durationSec: number) => void;
  public onTimeUpdate?: (currentSec: number) => void;
  public onLocalAudioError?: () => void;

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.preampGain = this.ctx.createGain();
      this.preampGain.gain.value = 1;

      this.synthGain = this.ctx.createGain();
      this.synthGain.gain.value = this.volume * 0.28;
      this.synthGain.connect(this.preampGain);

      this.bandFilters = EQ_BANDS.map((band) => {
        const filter = this.ctx!.createBiquadFilter();
        filter.type = band.type;
        filter.frequency.value = band.freq;
        if (band.type === 'peaking') {
          filter.Q.value = 1.15;
        }
        return filter;
      });

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.76;
      this.freqBins = new Uint8Array(this.analyser.frequencyBinCount);

      let prev: AudioNode = this.preampGain;
      for (const filter of this.bandFilters) {
        prev.connect(filter);
        prev = filter;
      }
      prev.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.applyEq();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  /**
   * Call synchronously inside any play/tap handler to guarantee Web Audio is unlocked.
   */
  public unlock() {
    this.ensureContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  public isAudioContextRunning(): boolean {
    return this.ctx?.state === 'running';
  }

  public getAudioMetrics(): {
    bass: number;
    mid: number;
    treble: number;
    energy: number;
    hasLiveSpectrum: boolean;
  } {
    if (!this.analyser || !this.freqBins || !this.ctx || this.ctx.state !== 'running') {
      return { bass: 0, mid: 0, treble: 0, energy: 0, hasLiveSpectrum: false };
    }
    this.analyser.getByteFrequencyData(this.freqBins);
    const len = this.freqBins.length;
    if (len === 0) {
      return { bass: 0, mid: 0, treble: 0, energy: 0, hasLiveSpectrum: false };
    }
    let bassSum = 0;
    let midSum = 0;
    let trebleSum = 0;
    const bassEnd = Math.max(2, Math.floor(len * 0.12));
    const midEnd = Math.max(bassEnd + 2, Math.floor(len * 0.45));
    for (let i = 0; i < len; i++) {
      const val = this.freqBins[i] / 255;
      if (i < bassEnd) bassSum += val;
      else if (i < midEnd) midSum += val;
      else trebleSum += val;
    }
    const bass = Math.min(1, bassSum / bassEnd);
    const mid = Math.min(1, midSum / Math.max(1, midEnd - bassEnd));
    const treble = Math.min(1, trebleSum / Math.max(1, len - midEnd));
    const energy = Math.min(1, bass * 0.52 + mid * 0.32 + treble * 0.16);
    const hasLiveSpectrum = energy > 0.015;
    return { bass, mid, treble, energy, hasLiveSpectrum };
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }
    if (this.synthGain && this.ctx) {
      this.synthGain.gain.setTargetAtTime(this.volume * 0.28, this.ctx.currentTime, 0.04);
    }
  }

  public setEq(
    preset: EqPreset,
    bassBoost: boolean,
    customBands?: number[],
    preampDb?: number
  ) {
    this.eqPreset = preset;
    this.bassBoost = bassBoost;
    if (Array.isArray(customBands) && customBands.length === EQ_BANDS.length) {
      this.customBands = customBands.map((v) => Math.max(-12, Math.min(12, Number(v) || 0)));
    }
    if (typeof preampDb === 'number' && Number.isFinite(preampDb)) {
      this.preampDb = Math.max(-9, Math.min(9, preampDb));
    }
    this.applyEq();
  }

  public getEffectiveBands(): number[] {
    const base =
      this.eqPreset === 'Custom'
        ? this.customBands
        : EQ_PRESET_BANDS[this.eqPreset] || DEFAULT_EQ_BANDS;
    return base.map((db, idx) => {
      let val = db;
      if (this.bassBoost) {
        if (idx === 0) val += 4.5;
        else if (idx === 1) val += 2.5;
      }
      return Math.max(-12, Math.min(15, val));
    });
  }

  private applyEq() {
    if (!this.ctx || this.bandFilters.length === 0 || !this.preampGain) return;
    const now = this.ctx.currentTime;
    const effective = this.getEffectiveBands();
    this.bandFilters.forEach((filter, idx) => {
      filter.gain.setTargetAtTime(effective[idx] ?? 0, now, 0.05);
    });
    const linearPreamp = Math.pow(10, this.preampDb / 20);
    this.preampGain.gain.setTargetAtTime(linearPreamp, now, 0.05);
  }

  /**
   * Safely attach an external HTMLAudioElement (e.g. YouTube audio proxy) to the 8-band Web Audio EQ.
   * Only attaches once AudioContext is strictly 'running' so a suspended context NEVER silences HTMLAudioElement!
   */
  public attachExternalAudioElement(el: HTMLAudioElement | null, streamUrl: string | null) {
    if (!el || !streamUrl || typeof window === 'undefined') return;
    const isSameOriginOrBlob =
      streamUrl.startsWith('/') ||
      streamUrl.startsWith('blob:') ||
      streamUrl.startsWith(window.location.origin);
    if (!isSameOriginOrBlob) return;

    this.ensureContext();
    if (!this.ctx || !this.preampGain) return;
    if (this.attachedElements.has(el)) return;

    const attachWhenRunning = () => {
      if (!this.ctx || !this.preampGain || this.ctx.state !== 'running') return;
      if (this.attachedElements.has(el)) return;
      try {
        const node = this.ctx.createMediaElementSource(el);
        node.connect(this.preampGain);
        this.attachedElements.set(el, node);
      } catch {
        // leave unattached so native HTMLAudioElement continues playing loudly
      }
    };

    if (this.ctx.state === 'running') {
      attachWhenRunning();
    } else {
      this.ctx.resume().then(attachWhenRunning).catch(() => {});
    }
  }

  private ensureLocalAudioEl(): HTMLAudioElement {
    if (!this.audioEl) {
      const el = new Audio();
      el.crossOrigin = 'anonymous';
      el.preload = 'auto';

      el.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(el.duration) && el.duration > 1) {
          this.onDurationKnown?.(Math.round(el.duration));
        }
      });

      el.addEventListener('timeupdate', () => {
        if (this.currentTrack?.localAudioUrl && Number.isFinite(el.currentTime)) {
          this.onTimeUpdate?.(el.currentTime);
        }
      });

      el.addEventListener('ended', () => {
        if (this.currentTrack?.localAudioUrl) {
          this.isPlaying = false;
          this.onEnded?.();
        }
      });

      el.addEventListener('error', () => {
        if (this.currentTrack?.localAudioUrl && this.isPlaying) {
          this.onLocalAudioError?.();
        }
      });

      this.audioEl = el;
    }

    if (this.ctx && this.preampGain && !this.mediaSource && !this.attachedElements.has(this.audioEl)) {
      const el = this.audioEl;
      const tryAttach = () => {
        if (!this.ctx || !this.preampGain || this.mediaSource || this.ctx.state !== 'running') return;
        try {
          this.mediaSource = this.ctx.createMediaElementSource(el);
          this.mediaSource.connect(this.preampGain);
          this.attachedElements.set(el, this.mediaSource);
        } catch {
          // native Audio still plays cleanly
        }
      };
      if (this.ctx.state === 'running') {
        tryAttach();
      } else {
        this.ctx.resume().then(tryAttach).catch(() => {});
      }
    }

    return this.audioEl;
  }

  public start(track: Track, currentTimeSec = 0) {
    this.ensureContext();
    this.stopInternal(false);
    this.currentTrack = track;
    this.isPlaying = true;
    this.synthOffsetSec = Math.max(0, currentTimeSec);
    this.synthStartWallMs = performance.now();

    if (track.localAudioUrl) {
      const el = this.ensureLocalAudioEl();
      if (el.src !== track.localAudioUrl) {
        el.src = track.localAudioUrl;
      }
      el.currentTime = Math.max(0, currentTimeSec);
      el.volume = this.volume;
      this.setVolume(this.volume);
      el.play().catch(() => {});
      return;
    }

    this.setVolume(this.volume);
    const intervalMs = Math.max(260, Math.round((60 / (track.bpm || 110)) * 1000));
    if (this.ctx && this.ctx.state !== 'running') {
      this.ctx
        .resume()
        .then(() => {
          if (this.isPlaying && this.currentTrack?.id === track.id) {
            this.playChordStep(track);
          }
        })
        .catch(() => {});
    } else {
      this.playChordStep(track);
    }

    this.stepTimer = window.setInterval(() => {
      if (this.isPlaying && this.currentTrack) {
        this.playChordStep(this.currentTrack);
      }
    }, intervalMs);
  }

  public seek(timeSec: number) {
    const safeSec = Math.max(0, timeSec);
    this.synthOffsetSec = safeSec;
    this.synthStartWallMs = performance.now();
    if (this.audioEl && this.currentTrack?.localAudioUrl) {
      try {
        this.audioEl.currentTime = safeSec;
      } catch {
        // ignore seek before metadata loaded
      }
    }
  }

  public getCurrentTime(): number {
    if (this.audioEl && this.currentTrack?.localAudioUrl) {
      return Number.isFinite(this.audioEl.currentTime) ? this.audioEl.currentTime : 0;
    }
    if (!this.isPlaying) {
      return this.synthOffsetSec;
    }
    const elapsed = (performance.now() - this.synthStartWallMs) / 1000;
    return Math.max(0, this.synthOffsetSec + elapsed);
  }

  public getDuration(): number {
    if (this.audioEl && this.currentTrack?.localAudioUrl && Number.isFinite(this.audioEl.duration)) {
      return this.audioEl.duration;
    }
    return this.currentTrack?.durationSec || 0;
  }

  public pause() {
    if (this.isPlaying && !this.currentTrack?.localAudioUrl) {
      this.synthOffsetSec = this.getCurrentTime();
    }
    this.stopInternal(false);
  }

  public stop() {
    this.synthOffsetSec = 0;
    this.stopInternal(true);
  }

  private stopInternal(resetAudio: boolean) {
    this.isPlaying = false;
    if (this.stepTimer !== null) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
      if (resetAudio) {
        this.audioEl.currentTime = 0;
      }
    }
  }

  private playChordStep(track: Track) {
    if (!this.ctx || !this.synthGain || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const step = this.stepIndex % 8;
    this.stepIndex += 1;

    const chordRoots = [1, 1.122, 0.891, 1.335];
    const chordIdx = Math.floor(step / 2) % chordRoots.length;
    const root = (track.baseFreq || 261.63) * chordRoots[chordIdx];

    if (step % 2 === 0) {
      [root, root * 1.25, root * 1.5].forEach((freq, idx) => {
        if (!this.ctx || !this.synthGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.22 : 0.11, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

        osc.connect(gain);
        gain.connect(this.synthGain);
        osc.start(now);
        osc.stop(now + 0.9);
      });
    }

    const bassOsc = this.ctx.createOscillator();
    const bassGain = this.ctx.createGain();
    bassOsc.type = 'sine';
    bassOsc.frequency.setValueAtTime(root * 0.5, now);
    bassGain.gain.setValueAtTime(0.001, now);
    bassGain.gain.exponentialRampToValueAtTime(0.28, now + 0.02);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    bassOsc.connect(bassGain);
    bassGain.connect(this.synthGain);
    bassOsc.start(now);
    bassOsc.stop(now + 0.38);
  }

  public playNotificationChime(
    tone: 'chime' | 'crystal' | 'bubble' | 'soft-bell' = 'chime',
    volume = 0.72
  ) {
    if (typeof window === 'undefined') return;
    try {
      this.ensureContext();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const peakGain = Math.max(0.02, Math.min(0.45, volume * 0.24));

      const master = ctx.createGain();
      master.gain.setValueAtTime(1, now);
      master.connect(ctx.destination);

      if (tone === 'crystal') {
        [1046.5, 1318.51, 1567.98].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          const t0 = now + i * 0.055;
          osc.frequency.setValueAtTime(freq, t0);
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(peakGain * (1 - i * 0.18), t0 + 0.014);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
          osc.connect(g);
          g.connect(master);
          osc.start(t0);
          osc.stop(t0 + 0.46);
        });
        return;
      }

      if (tone === 'bubble') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(980, now + 0.13);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peakGain * 1.15, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        osc.connect(g);
        g.connect(master);
        osc.start(now);
        osc.stop(now + 0.25);
        return;
      }

      if (tone === 'soft-bell') {
        [523.25, 783.99].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = i === 0 ? 'triangle' : 'sine';
          const t0 = now + i * 0.09;
          osc.frequency.setValueAtTime(freq, t0);
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(peakGain * (i === 0 ? 1 : 0.72), t0 + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.58);
          osc.connect(g);
          g.connect(master);
          osc.start(t0);
          osc.stop(t0 + 0.62);
        });
        return;
      }

      // Default 'chime' — two-note warm glass chord
      [
        { freq: 587.33, delay: 0, dur: 0.34, amp: 1 },
        { freq: 880, delay: 0.085, dur: 0.48, amp: 0.85 },
      ].forEach((n) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const t0 = now + n.delay;
        osc.frequency.setValueAtTime(n.freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peakGain * n.amp, t0 + 0.016);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);
        osc.connect(g);
        g.connect(master);
        osc.start(t0);
        osc.stop(t0 + n.dur + 0.04);
      });
    } catch {
      // ignore Web Audio autoplay restrictions before user gesture
    }
  }
}

export const audioEngine = new SoundbeatsAudioEngine();
