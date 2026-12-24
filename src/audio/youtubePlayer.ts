import {
  buildYouTubeEmbedUrl,
  isExtensionContext,
  parseYtEmbedMessage,
  postYtEmbedCommand,
  sendYtEmbedListening,
} from '../utils/extensionYtClient';

/**
 * YouTube IFrame Player controller for smooth, reliable YouTube Music playback
 * with persistent player reuse, spurious-pause protection, and live time sync.
 */

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          height?: string | number;
          width?: string | number;
          videoId?: string;
          host?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (ev: { target: YTPlayerInstance }) => void;
            onStateChange?: (ev: { data: number; target: YTPlayerInstance }) => void;
            onError?: (ev: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  loadVideoById: (
    opts: { videoId: string; startSeconds?: number } | string,
    startSeconds?: number
  ) => void;
  cueVideoById: (videoId: string, startSeconds?: number) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (vol: number) => void;
  unMute: () => void;
  isMuted: () => boolean;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
  getIframe?: () => HTMLIFrameElement;
}

export type YtMusicEmbedMode = 'youtube' | 'nocookie';

class YouTubeMusicController {
  private player: YTPlayerInstance | null = null;
  private iframeEl: HTMLIFrameElement | null = null;
  private hostEl: HTMLElement | null = null;
  private embedMode: YtMusicEmbedMode = 'youtube';
  private ready = false;
  private loadingPromise: Promise<void> | null = null;
  private currentVideoId: string | null = null;
  private lastKnownState = -1;
  private lastKnownTime = 0;
  private lastKnownDuration = 0;
  private msgCleanup: (() => void) | null = null;
  private pollTimer: number | null = null;
  private mountToken = 0;

  // State protection & synchronization guards
  private desiredPlaying = false;
  private pendingStartSec = 0;
  private pendingVolume01 = 0.72;
  private switchingTrack = false;
  private hasEverPlayedCurrentVideo = false;
  private trackSwitchGraceUntil = 0;
  private lastSeekAt = 0;

  public onEnded?: () => void;
  public onError?: (code: number) => void;
  public onReadyPlayState?: (playing: boolean) => void;
  public onDurationKnown?: (duration: number) => void;
  public onTimeUpdate?: (currentSec: number) => void;

  private loadApi(): Promise<void> {
    if (typeof window === 'undefined') return Promise.resolve();
    if (window.YT?.Player) return Promise.resolve();
    if (typeof navigator !== 'undefined' && (!navigator.onLine || isExtensionContext())) {
      return Promise.resolve();
    }
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = new Promise<void>((resolve) => {
      if (window.YT?.Player) {
        resolve();
        return;
      }

      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        try {
          if (prevReady) prevReady();
        } catch {
          // ignore
        }
        resolve();
      };

      const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
      if (!existing) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        tag.onerror = () => resolve();
        document.head.appendChild(tag);
      }

      const poll = window.setInterval(() => {
        if (window.YT?.Player) {
          window.clearInterval(poll);
          resolve();
        }
      }, 120);

      window.setTimeout(() => {
        window.clearInterval(poll);
        resolve();
      }, 3000);
    });
    return this.loadingPromise;
  }

  public mount(hostEl: HTMLElement): void {
    this.hostEl = hostEl;
    void this.loadApi();
  }

  public isCleanEmbedMode(): boolean {
    return false;
  }

  public getEmbedMode(): YtMusicEmbedMode {
    return this.embedMode;
  }

  private startTimeTicker(token: number) {
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.pollTimer = window.setInterval(() => {
      if (this.mountToken !== token) return;
      if (this.lastKnownState === 1 && this.desiredPlaying) {
        const t = this.getCurrentTime();
        if (Number.isFinite(t) && t >= 0) {
          this.lastKnownTime = t;
          this.onTimeUpdate?.(t);
        }
      }
    }, 250);
  }

  private teardownIframe() {
    this.mountToken++;
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.msgCleanup) {
      this.msgCleanup();
      this.msgCleanup = null;
    }
    try {
      this.player?.destroy?.();
    } catch {
      // ignore
    }
    this.player = null;
    this.iframeEl = null;
    this.ready = false;
    this.lastKnownState = -1;
    this.lastKnownTime = 0;
    this.lastKnownDuration = 0;
    this.hasEverPlayedCurrentVideo = false;
  }

  private applyDesiredStateToPlayer(target: YTPlayerInstance) {
    try {
      const vol = Math.round(Math.max(0, Math.min(1, this.pendingVolume01)) * 100);
      if (vol > 0 && target.isMuted?.()) {
        target.unMute();
      }
      target.setVolume(vol);
      if (this.pendingStartSec > 1) {
        target.seekTo(this.pendingStartSec, true);
      }
      if (this.desiredPlaying) {
        target.playVideo();
      } else {
        target.pauseVideo();
      }
    } catch {
      // ignore transient YT errors
    }
  }

  private resetTrackTimingGuards(startSec: number) {
    const safeStart = Math.max(0, startSec);
    this.pendingStartSec = safeStart;
    this.lastKnownTime = safeStart;
    this.lastKnownDuration = 0;
    this.hasEverPlayedCurrentVideo = false;
    this.trackSwitchGraceUntil = Date.now() + 2600;
  }

  private mountForVideo(
    videoId: string,
    startSec: number,
    volume01: number,
    mode: YtMusicEmbedMode
  ): void {
    if (!this.hostEl) return;
    this.teardownIframe();

    const token = ++this.mountToken;
    this.embedMode = mode;
    this.currentVideoId = videoId;
    this.pendingVolume01 = volume01;
    this.resetTrackTimingGuards(startSec);

    this.hostEl.innerHTML = '';
    const useYtConstructor = Boolean(
      window.YT?.Player && !isExtensionContext() && (typeof navigator === 'undefined' || navigator.onLine)
    );

    if (useYtConstructor && window.YT?.Player) {
      const slotEl = document.createElement('div');
      slotEl.id = `semii-yt-music-${token}`;
      slotEl.style.width = '100%';
      slotEl.style.height = '100%';
      this.hostEl.appendChild(slotEl);

      try {
        this.player = new window.YT.Player(slotEl, {
          width: '100%',
          height: '100%',
          videoId,
          host: mode === 'nocookie' ? 'https://www.youtube-nocookie.com' : 'https://www.youtube.com',
          playerVars: {
            autoplay: this.desiredPlaying ? 1 : 0,
            controls: 1,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            enablejsapi: 1,
            origin: window.location.origin,
            start: startSec > 1 ? Math.floor(startSec) : 0,
          },
          events: {
            onReady: (ev) => {
              if (this.mountToken !== token) return;
              this.ready = true;
              this.switchingTrack = false;
              this.iframeEl = ev.target.getIframe?.() || (slotEl.querySelector('iframe') as HTMLIFrameElement | null);
              this.applyDesiredStateToPlayer(ev.target);
            },
            onStateChange: (ev) => {
              if (this.mountToken !== token) return;
              if (ev.data === 1) {
                try {
                  const dur = ev.target.getDuration();
                  if (dur > 5) {
                    this.lastKnownDuration = Math.round(dur);
                    this.onDurationKnown?.(this.lastKnownDuration);
                  }
                } catch {
                  // ignore
                }
              }
              this.handlePlayerStateTransition(ev.data, token);
            },
            onError: (ev) => {
              if (this.mountToken !== token) return;
              this.switchingTrack = false;
              this.onError?.(ev.data);
            },
          },
        });
        this.iframeEl = slotEl.querySelector('iframe') as HTMLIFrameElement | null;
        this.startTimeTicker(token);
        return;
      } catch {
        this.hostEl.innerHTML = '';
        this.player = null;
      }
    }

    // Immediate raw iframe + postMessage bridge fallback (zero delay even before YT script arrives)
    const host = mode === 'nocookie' ? 'nocookie' : 'youtube';
    let url = buildYouTubeEmbedUrl(videoId, {
      host,
      autoplay: this.desiredPlaying,
      enableJsApi: true,
      cleanMode: false,
    });
    if (startSec > 1) {
      url += `&start=${Math.floor(startSec)}`;
    }

    const iframeEl = document.createElement('iframe');
    iframeEl.id = `semii-yt-music-${token}`;
    iframeEl.style.width = '100%';
    iframeEl.style.height = '100%';
    iframeEl.style.border = '0';
    iframeEl.referrerPolicy = 'strict-origin-when-cross-origin';
    iframeEl.allow =
      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframeEl.allowFullscreen = true;
    iframeEl.title = 'Catalyst YouTube Music Audio Engine';
    iframeEl.src = url;
    this.hostEl.appendChild(iframeEl);
    this.iframeEl = iframeEl;

    let connected = false;
    const handshakeTimer = window.setInterval(() => {
      if (connected || this.mountToken !== token || this.iframeEl !== iframeEl) {
        window.clearInterval(handshakeTimer);
        return;
      }
      sendYtEmbedListening(iframeEl, 1);
    }, 300);

    const onWindowMessage = (ev: MessageEvent) => {
      if (this.mountToken !== token || this.iframeEl !== iframeEl) return;
      const parsed = parseYtEmbedMessage(ev, iframeEl);
      if (!parsed) return;
      connected = true;

      if (parsed.type === 'onReady') {
        this.ready = true;
        this.switchingTrack = false;
        const vol = Math.round(Math.max(0, Math.min(1, this.pendingVolume01)) * 100);
        if (vol > 0) postYtEmbedCommand(iframeEl, 'unMute');
        postYtEmbedCommand(iframeEl, 'setVolume', [vol]);
        if (this.pendingStartSec > 1) {
          postYtEmbedCommand(iframeEl, 'seekTo', [this.pendingStartSec, true]);
        }
        postYtEmbedCommand(iframeEl, this.desiredPlaying ? 'playVideo' : 'pauseVideo');
      } else if (parsed.type === 'infoDelivery' || parsed.type === 'onStateChange') {
        if (typeof parsed.currentTime === 'number' && Number.isFinite(parsed.currentTime)) {
          // Reject stale outgoing-track timestamps during switch grace window
          const inSwitchGrace = Date.now() < this.trackSwitchGraceUntil;
          if (!inSwitchGrace || parsed.currentTime <= this.pendingStartSec + 6) {
            this.lastKnownTime = parsed.currentTime;
            this.onTimeUpdate?.(parsed.currentTime);
          }
        }
        if (typeof parsed.duration === 'number' && parsed.duration > 5) {
          this.lastKnownDuration = Math.round(parsed.duration);
          this.onDurationKnown?.(this.lastKnownDuration);
        }
        if (typeof parsed.playerState === 'number') {
          this.handlePlayerStateTransition(parsed.playerState, token);
        }
      } else if (parsed.type === 'onError' && typeof parsed.errorCode === 'number') {
        this.onError?.(parsed.errorCode);
      }
    };

    window.addEventListener('message', onWindowMessage);
    this.msgCleanup = () => {
      window.clearInterval(handshakeTimer);
      window.removeEventListener('message', onWindowMessage);
    };
    this.startTimeTicker(token);
  }

  private handlePlayerStateTransition(state: number, token: number) {
    if (this.mountToken !== token) return;
    const prev = this.lastKnownState;
    this.lastKnownState = state;

    if (state === 0) {
      // Ignore false ENDED during track switch grace if track hasn't even started
      if (Date.now() < this.trackSwitchGraceUntil && !this.hasEverPlayedCurrentVideo) {
        return;
      }
      this.switchingTrack = false;
      this.desiredPlaying = false;
      this.onEnded?.();
      return;
    }

    if (state === 1) {
      this.switchingTrack = false;
      this.hasEverPlayedCurrentVideo = true;
      if (!this.desiredPlaying) {
        this.pause();
        return;
      }
      if (prev !== 1) {
        this.onReadyPlayState?.(true);
      }
      return;
    }

    if (state === 2) {
      // Ignore synthetic pause events fired during buffering/loading/track switch/seek
      const withinGrace =
        this.switchingTrack ||
        !this.hasEverPlayedCurrentVideo ||
        Date.now() < this.trackSwitchGraceUntil ||
        Date.now() - this.lastSeekAt < 1200;
      if (!withinGrace && prev !== 2) {
        this.desiredPlaying = false;
        this.onReadyPlayState?.(false);
      }
    }
  }

  public async switchModeAndPlay(
    videoId: string,
    startSec = 0,
    volume01 = 0.72
  ): Promise<YtMusicEmbedMode | null> {
    if (!this.hostEl) return null;
    if (this.embedMode === 'nocookie') return null;
    this.desiredPlaying = true;
    this.mountForVideo(videoId, startSec, volume01, 'nocookie');
    return 'nocookie';
  }

  public playVideo(videoId: string, startSec = 0, volume01 = 0.72, forceReload = false) {
    this.desiredPlaying = true;
    this.pendingVolume01 = volume01;

    // Case 1: Same track — resume or seek synchronously inside click gesture
    if (!forceReload && this.currentVideoId === videoId && (this.player || this.iframeEl)) {
      this.pendingStartSec = startSec;
      const volPct = Math.round(Math.max(0, Math.min(1, volume01)) * 100);
      if (this.player && this.ready) {
        try {
          if (volume01 > 0 && this.player.isMuted?.()) {
            this.player.unMute();
          }
          this.player.setVolume(volPct);
          if (startSec > 0 && Math.abs((this.player.getCurrentTime() || 0) - startSec) > 1.5) {
            this.lastSeekAt = Date.now();
            this.player.seekTo(startSec, true);
          }
          this.player.playVideo();
          return;
        } catch {
          // fall through to postMessage
        }
      }
      if (this.iframeEl) {
        if (volPct > 0) postYtEmbedCommand(this.iframeEl, 'unMute');
        postYtEmbedCommand(this.iframeEl, 'setVolume', [volPct]);
        if (startSec > 0) {
          this.lastSeekAt = Date.now();
          postYtEmbedCommand(this.iframeEl, 'seekTo', [startSec, true]);
        }
        postYtEmbedCommand(this.iframeEl, 'playVideo');
        return;
      }
    }

    // Case 2: Different track while YT.Player is alive — reuse existing player with zero lag
    if (!forceReload && this.player && this.ready) {
      try {
        this.switchingTrack = true;
        this.currentVideoId = videoId;
        this.resetTrackTimingGuards(startSec);
        const volPct = Math.round(Math.max(0, Math.min(1, volume01)) * 100);
        if (volPct > 0 && this.player.isMuted?.()) {
          this.player.unMute();
        }
        this.player.setVolume(volPct);
        this.player.loadVideoById({ videoId, startSeconds: Math.max(0, startSec) });
        this.player.playVideo();
        return;
      } catch {
        this.switchingTrack = false;
      }
    }

    // Case 2b: Different track while raw postMessage iframe is alive — reuse iframe smoothly!
    if (!forceReload && this.iframeEl && this.ready) {
      this.switchingTrack = true;
      this.currentVideoId = videoId;
      this.resetTrackTimingGuards(startSec);
      const volPct = Math.round(Math.max(0, Math.min(1, volume01)) * 100);
      if (volPct > 0) postYtEmbedCommand(this.iframeEl, 'unMute');
      postYtEmbedCommand(this.iframeEl, 'setVolume', [volPct]);
      postYtEmbedCommand(this.iframeEl, 'loadVideoById', [{ videoId, startSeconds: Math.max(0, startSec) }]);
      postYtEmbedCommand(this.iframeEl, 'playVideo');
      return;
    }

    // Case 3: First mount or forced reload
    this.switchingTrack = false;
    this.mountForVideo(videoId, startSec, volume01, this.embedMode || 'youtube');
  }

  public pause() {
    this.desiredPlaying = false;
    if (this.player && this.ready) {
      try {
        this.player.pauseVideo();
      } catch {
        // ignore
      }
    }
    if (this.iframeEl) {
      postYtEmbedCommand(this.iframeEl, 'pauseVideo');
    }
  }

  public stop() {
    this.desiredPlaying = false;
    this.lastKnownTime = 0;
    this.hasEverPlayedCurrentVideo = false;
    if (this.player && this.ready) {
      try {
        this.player.stopVideo();
      } catch {
        // ignore
      }
    }
    if (this.iframeEl) {
      postYtEmbedCommand(this.iframeEl, 'stopVideo');
    }
  }

  public seekTo(sec: number) {
    const safeSec = Math.max(0, sec);
    this.lastSeekAt = Date.now();
    this.lastKnownTime = safeSec;
    this.pendingStartSec = safeSec;
    if (this.player && this.ready) {
      try {
        this.player.seekTo(safeSec, true);
      } catch {
        // ignore
      }
    }
    if (this.iframeEl) {
      postYtEmbedCommand(this.iframeEl, 'seekTo', [safeSec, true]);
    }
  }

  public setVolume(vol01: number) {
    const clamped = Math.max(0, Math.min(1, vol01));
    this.pendingVolume01 = clamped;
    const pct = Math.round(clamped * 100);
    if (this.player && this.ready) {
      try {
        if (clamped > 0 && this.player.isMuted?.()) {
          this.player.unMute();
        }
        this.player.setVolume(pct);
      } catch {
        // ignore
      }
    }
    if (this.iframeEl) {
      if (clamped > 0) postYtEmbedCommand(this.iframeEl, 'unMute');
      postYtEmbedCommand(this.iframeEl, 'setVolume', [pct]);
    }
  }

  public isActivelyPlaying(): boolean {
    return this.lastKnownState === 1;
  }

  public isBuffering(): boolean {
    return this.lastKnownState === 3;
  }

  public getCurrentTime(): number {
    if (this.player && this.ready) {
      try {
        const t = this.player.getCurrentTime();
        if (typeof t === 'number' && Number.isFinite(t) && t >= 0) {
          if (Date.now() >= this.trackSwitchGraceUntil || t <= this.pendingStartSec + 6) {
            this.lastKnownTime = t;
            return t;
          }
        }
      } catch {
        // fallback below
      }
    }
    return this.lastKnownTime || 0;
  }

  public getDuration(): number {
    if (this.player && this.ready) {
      try {
        const d = this.player.getDuration();
        if (typeof d === 'number' && Number.isFinite(d) && d > 0) {
          return d;
        }
      } catch {
        // fallback
      }
    }
    return this.lastKnownDuration || 0;
  }
}

export const ytMusicController = new YouTubeMusicController();
