import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Captions,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Film,
  GraduationCap,
  Home,
  Layers,
  Link2,
  Loader2,
  LogOut,
  Maximize2,
  Mic,
  Minimize2,
  Palette,
  PanelRight,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Send,
  Settings,
  Share2,
  SkipBack,
  SkipForward,
  Sparkles,
  Subtitles,
  ThumbsUp,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Video,
  Volume1,
  Volume2,
  X,
} from 'lucide-react';
import { ASSETS, type MusicThemeId } from '../data/musicData';
import type { VideoItem } from '../data/videoData';
import {
  loadRecentVideoIds,
  loadRecentVideos,
  saveRecentVideoIds,
  saveRecentVideos,
} from '../data/mediaRecents';
import {
  deleteClassVideo,
  listClassVideos,
  saveClassVideo,
  type ClassVideoItem,
} from '../utils/vaultStorage';
import { parseSubtitleFile, parseVideoUrl, type SubtitleCue } from '../utils/subtitleParser';
import {
  buildYouTubeEmbedUrl,
  isExtensionContext,
  parseYtEmbedMessage,
  postYtEmbedCommand,
  resolveYouTubeStreamUnified,
  searchYouTubeDirect,
  sendYtEmbedListening,
} from '../utils/extensionYtClient';
import { ElasticScrubber } from './ElasticScrubber';
import { MacWindowControls } from './MacWindowHeader';
import type { CatalystUser } from './LoginPage';

type VideoNav = 'Home' | 'Class Store' | 'Telegram' | 'Saved' | 'History';

interface VideoAppProps {
  currentUser: CatalystUser | null;
  onSignOut: () => void;
  onOpenSettings: () => void;
  onOpenStandby: () => void;
  onShowToast: (msg: string) => void;
  onPauseMusic: () => void;
  onOpenInBrowser?: (url: string) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  focusUrlSignal?: number;
  triggerSubPickerSignal?: number;
  isSplit?: boolean;
  isMaximized?: boolean;
  onClose?: () => void;
  onMinimize?: () => void;
  onToggleMaximize?: () => void;
  onSnapLeft?: () => void;
  onSnapRight?: () => void;
  initialUrlToLoad?: string | null;
  initialUrlSeq?: number;
  simultaneousAudio?: boolean;
  onToggleSimultaneousAudio?: () => void;
  musicPlaying?: boolean;
  onToggleMusicPlay?: () => void;
  hideMusicPopup?: boolean;
  onToggleHideMusicPopup?: () => void;
  onSyncLiveVideo?: (info: { video: VideoItem | null; isPlaying: boolean; togglePlay: () => void }) => void;
  transparentSubs?: boolean;
  subOpacityPct?: number;
  onChangeSubPrefs?: (patch: { subtitleTransparent?: boolean; subtitleOpacityPct?: number }) => void;
  playerTheme?: MusicThemeId;
  onChangePlayerTheme?: (theme: MusicThemeId) => void;
  mediaBlurPx?: number;
  mediaOpacityPct?: number;
}

function fmtSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export const VideoApp: React.FC<VideoAppProps> = ({
  currentUser,
  onSignOut,
  onOpenSettings,
  onOpenStandby,
  onShowToast,
  onPauseMusic,
  onOpenInBrowser,
  isFullscreen,
  onToggleFullscreen,
  focusUrlSignal = 0,
  triggerSubPickerSignal = 0,
  isSplit = false,
  isMaximized = false,
  onClose,
  onMinimize,
  onToggleMaximize,
  onSnapLeft,
  onSnapRight,
  initialUrlToLoad,
  initialUrlSeq = 0,
  simultaneousAudio = true,
  onToggleSimultaneousAudio,
  musicPlaying = false,
  onToggleMusicPlay,
  hideMusicPopup = false,
  onToggleHideMusicPopup,
  onSyncLiveVideo,
  transparentSubs: transparentSubsProp,
  subOpacityPct: subOpacityPctProp,
  onChangeSubPrefs,
  playerTheme = 'current-os',
  onChangePlayerTheme,
  mediaBlurPx = 32,
  mediaOpacityPct = 68,
}) => {
  const [videos, setVideos] = useState<VideoItem[]>(() => loadRecentVideos());
  const [activeVideoId, setActiveVideoId] = useState<string | null>(() => loadRecentVideos()[0]?.id ?? null);
  const [activeNav, setActiveNav] = useState<VideoNav>('Home');
  const [searchQuery, setSearchQuery] = useState('');
  const [ytSearchResults, setYtSearchResults] = useState<VideoItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Class Videos Link Store Point state
  const [classVideos, setClassVideos] = useState<ClassVideoItem[]>([]);
  const [classTitle, setClassTitle] = useState('');
  const [classUrl, setClassUrl] = useState('');
  const [classSubject, setClassSubject] = useState('Physics');
  const [classNotes, setClassNotes] = useState('');
  const [classFilterSubject, setClassFilterSubject] = useState('All');

  const [pasteUrl, setPasteUrl] = useState('');
  const [resolvingUrl, setResolvingUrl] = useState(false);
  const [proxyTriedIds, setProxyTriedIds] = useState<Record<string, boolean>>({});
  const [historyIds, setHistoryIds] = useState<string[]>(() => loadRecentVideoIds());

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState<number>(() => loadRecentVideos()[0]?.durationSec ?? 0);
  const [volume, setVolume] = useState(0.8);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [theaterMode, setTheaterMode] = useState(false);
  const [useDirectYtIframe, setUseDirectYtIframe] = useState(false);
  const [extDirectVideoUrl, setExtDirectVideoUrl] = useState<string | null>(null);
  const [extYtEmbedMode, setExtYtEmbedMode] = useState(false);
  const [ytEmbedMode, setYtEmbedMode] = useState<'youtube' | 'youtube-clean' | 'nocookie-clean'>('youtube');
  const [resolvingYtStream, setResolvingYtStream] = useState(false);
  const [rightSubsDrawerOpen, setRightSubsDrawerOpen] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);
  const [selectedAuthor, setSelectedAuthor] = useState<string>('All');
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [videoQuality, setVideoQuality] = useState<'360p' | '480p' | '720p' | '1080p' | 'Original' | 'Audio M4A' | 'Audio MP3'>('1080p');

  // YouTube Social & Interactive Modules (Likes + Channel Subscriptions)
  const [ytSocial, setYtSocial] = useState<{
    likedIds: Record<string, boolean>;
    likeCounts: Record<string, number>;
    subscribedChannels: Record<string, boolean>;
  }>(() => {
    try {
      const raw = window.localStorage.getItem('catalyst_yt_social_v1');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return { likedIds: {}, likeCounts: {}, subscribedChannels: {} };
  });
  useEffect(() => {
    try {
      window.localStorage.setItem('catalyst_yt_social_v1', JSON.stringify(ytSocial));
    } catch {
      // ignore
    }
  }, [ytSocial]);

  // Subtitles & Transparent Auto-Caption state
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [subOffsetSec, setSubOffsetSec] = useState(0);
  const [subSize, setSubSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [localTransparentSubs, setLocalTransparentSubs] = useState(true);
  const [localSubOpacityPct, setLocalSubOpacityPct] = useState(28);
  const transparentSubs = transparentSubsProp ?? localTransparentSubs;
  const subOpacityPct = subOpacityPctProp ?? localSubOpacityPct;
  const [fetchingAutoCc, setFetchingAutoCc] = useState(false);
  const [liveSpeechCcActive, setLiveSpeechCcActive] = useState(false);
  const speechRecRef = useRef<{ stop: () => void } | null>(null);
  const autoCcAttemptedRef = useRef<Record<string, boolean>>({});
  const [customSubtitles, setCustomSubtitles] = useState<Record<string, { name: string; cues: SubtitleCue[] }>>({});
  const [subDragOver, setSubDragOver] = useState(false);

  // Refs for players & inputs
  const htmlVideoRef = useRef<HTMLVideoElement>(null);
  const extYtIframeRef = useRef<HTMLIFrameElement>(null);
  const extVideoReqIdRef = useRef(0);
  const extTriedEmbedFallbackRef = useRef<Record<string, boolean>>({});
  const ytMirrorAttemptsRef = useRef<Record<string, number>>({});
  const ytModeAttemptsRef = useRef<Record<string, number>>({});
  const ytTriedIdsRef = useRef<Set<string>>(new Set());
  const ytEmbedConnectedRef = useRef(false);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  const playbackRateRef = useRef(playbackRate);
  playbackRateRef.current = playbackRate;
  const simultaneousAudioRef = useRef(simultaneousAudio);
  simultaneousAudioRef.current = simultaneousAudio;
  const onPauseMusicRef = useRef(onPauseMusic);
  onPauseMusicRef.current = onPauseMusic;
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const videoUploadRef = useRef<HTMLInputElement>(null);
  const subUploadRef = useRef<HTMLInputElement>(null);
  const pasteInputRef = useRef<HTMLInputElement>(null);
  const activeCueRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    saveRecentVideos(videos);
  }, [videos]);

  useEffect(() => {
    saveRecentVideoIds(historyIds);
  }, [historyIds]);

  useEffect(() => {
    const syncHandler = () => {
      setVideos(loadRecentVideos());
      setHistoryIds(loadRecentVideoIds());
    };
    window.addEventListener('catalyst-videos-updated', syncHandler);
    return () => window.removeEventListener('catalyst-videos-updated', syncHandler);
  }, []);

  useEffect(() => {
    let alive = true;
    listClassVideos().then((items) => {
      if (alive) setClassVideos(items);
    });
    return () => {
      alive = false;
    };
  }, []);

  const activeVideo = useMemo<VideoItem | null>(
    () => (activeVideoId ? videos.find((v) => v.id === activeVideoId) || videos[0] || null : videos[0] || null),
    [videos, activeVideoId]
  );

  // Active subtitle cues (uploaded file overrides built-in cues)
  const activeCues = useMemo<SubtitleCue[]>(() => {
    if (!activeVideo) return [];
    return customSubtitles[activeVideo.id]?.cues || activeVideo.subtitles || [];
  }, [customSubtitles, activeVideo]);

  const activeSubName = activeVideo
    ? customSubtitles[activeVideo.id]?.name || (activeCues.length ? 'Built-in Captions' : null)
    : null;

  const currentCue = useMemo(() => {
    if (!captionsEnabled || activeCues.length === 0) return null;
    const t = currentTime - subOffsetSec;
    return activeCues.find((c) => t >= c.start && t <= c.end) || null;
  }, [captionsEnabled, activeCues, currentTime, subOffsetSec]);

  const fetchYoutubeAutoCaptions = useCallback(
    async (vid: VideoItem, manualTrigger = false) => {
      if (!vid.youtubeId || isExtensionContext()) return;
      setFetchingAutoCc(true);
      try {
        const resp = await fetch(
          `/api/yt/captions?videoId=${encodeURIComponent(vid.youtubeId)}&lang=en`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (!resp.ok) {
          if (manualTrigger) onShowToast('No timed captions track published for this YouTube video');
          return;
        }
        const data = (await resp.json()) as {
          ok?: boolean;
          trackName?: string;
          language?: string;
          cues?: SubtitleCue[];
        };
        if (data.ok && Array.isArray(data.cues) && data.cues.length > 0) {
          setCustomSubtitles((prev) => ({
            ...prev,
            [vid.id]: {
              name: `Auto CC · ${data.trackName || data.language || 'EN'}`,
              cues: data.cues!,
            },
          }));
          setCaptionsEnabled(true);
          if (manualTrigger) {
            onShowToast(`Loaded ${data.cues.length} synced captions from YouTube`);
          }
        } else if (manualTrigger) {
          onShowToast('No YouTube CC track available — drop .srt/.vtt or use Live Voice CC');
        }
      } catch {
        if (manualTrigger) onShowToast('Could not fetch YouTube captions');
      } finally {
        setFetchingAutoCc(false);
      }
    },
    [onShowToast]
  );

  // Automatically load YouTube captions for the active video when available
  useEffect(() => {
    if (!activeVideo || activeVideo.sourceKind !== 'youtube' || !activeVideo.youtubeId) return;
    if (customSubtitles[activeVideo.id]?.cues?.length) return;
    if (activeVideo.subtitles && activeVideo.subtitles.length > 0) return;
    if (autoCcAttemptedRef.current[activeVideo.id]) return;
    autoCcAttemptedRef.current[activeVideo.id] = true;
    void fetchYoutubeAutoCaptions(activeVideo, false);
  }, [activeVideo, customSubtitles, fetchYoutubeAutoCaptions]);

  const toggleLiveSpeechCaptions = useCallback(() => {
    if (liveSpeechCcActive) {
      speechRecRef.current?.stop();
      speechRecRef.current = null;
      setLiveSpeechCcActive(false);
      return;
    }
    const SpeechRec =
      (window as unknown as {
        SpeechRecognition?: new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
          onerror: (() => void) | null;
          onend: (() => void) | null;
          start: () => void;
          stop: () => void;
        };
        webkitSpeechRecognition?: new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
          onerror: (() => void) | null;
          onend: (() => void) | null;
          start: () => void;
          stop: () => void;
        };
      }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: never }).webkitSpeechRecognition;

    if (!SpeechRec || !activeVideo) {
      onShowToast('Live speech captioning is not supported in this browser');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';
      rec.onresult = (ev) => {
        const idx = ev.results.length - 1;
        const text = ev.results[idx]?.[0]?.transcript?.trim();
        if (!text) return;
        const startT = Math.max(0, currentTime);
        setCustomSubtitles((prev) => {
          const existing = prev[activeVideo.id]?.cues || [];
          const cueId = idx + 100000;
          const nextCue: SubtitleCue = {
            id: cueId,
            start: startT,
            end: startT + 4.5,
            text,
          };
          const trimmed =
            existing.length > 0 && existing[existing.length - 1].id === cueId
              ? [...existing.slice(0, -1), nextCue]
              : [...existing, nextCue];
          return {
            ...prev,
            [activeVideo.id]: { name: 'Live Voice Auto CC', cues: trimmed },
          };
        });
        setCaptionsEnabled(true);
      };
      rec.onerror = () => setLiveSpeechCcActive(false);
      rec.onend = () => setLiveSpeechCcActive(false);
      rec.start();
      speechRecRef.current = rec;
      setLiveSpeechCcActive(true);
      onShowToast('Live auto-captioning started');
    } catch {
      onShowToast('Microphone permission required for Live Voice Auto CC');
    }
  }, [activeVideo, currentTime, liveSpeechCcActive, onShowToast]);

  // Respond to Mac Dock signals
  useEffect(() => {
    if (focusUrlSignal > 0) {
      setActiveNav('Home');
      window.setTimeout(() => pasteInputRef.current?.focus(), 100);
    }
  }, [focusUrlSignal]);

  useEffect(() => {
    if (triggerSubPickerSignal > 0) {
      setActiveNav('Home');
      subUploadRef.current?.click();
    }
  }, [triggerSubPickerSignal]);

  useEffect(() => {
    if (!initialUrlToLoad) return;
    const parsed = parseVideoUrl(initialUrlToLoad);
    if (parsed?.kind === 'youtube') {
      const vid: VideoItem = {
        id: `yt-link-${parsed.youtubeId}`,
        sourceKind: 'youtube',
        youtubeId: parsed.youtubeId,
        title: parsed.titleHint,
        channel: 'YouTube Link',
        views: 'Browser Handoff',
        durationSec: 240,
        durationLabel: 'YT',
        thumbnail: `https://i.ytimg.com/vi/${parsed.youtubeId}/hqdefault.jpg`,
        category: 'Trending',
        bookmarked: true,
      };
      setVideos((prev) => (prev.some((x) => x.id === vid.id) ? prev : [vid, ...prev]));
      setActiveNav('Home');
      setActiveVideoId(vid.id);
      setIsPlaying(true);
      return;
    }

    try {
      const u = new URL(/^https?:\/\//i.test(initialUrlToLoad) ? initialUrlToLoad : `https://${initialUrlToLoad}`);
      const host = u.hostname.toLowerCase();
      if (host.includes('youtube.com') || host.includes('youtu.be')) {
        const q = u.searchParams.get('search_query') || u.searchParams.get('q') || '';
        setActiveNav('Home');
        if (q) setSearchQuery(q);
      } else if (host.includes('t.me') || host.includes('telegram.me') || host.includes('telegram.dog')) {
        setActiveNav('Telegram');
        setPasteUrl(initialUrlToLoad);
      }
    } catch {
      // ignore non-URL handoffs
    }
  }, [initialUrlToLoad, initialUrlSeq]);

  // Auto-scroll active subtitle line in right panel
  useEffect(() => {
    if (activeCueRef.current) {
      activeCueRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [currentCue?.id]);

  // Live YouTube Video Search
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setYtSearchResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    const ctrl = new AbortController();
    setIsSearching(true);
    const timer = window.setTimeout(async () => {
      const timeoutId = window.setTimeout(() => ctrl.abort(), 7500);
      try {
        let rawItems: Array<{
          id: string;
          youtubeId: string;
          title: string;
          artist: string;
          durationLabel: string;
          durationSec: number;
          cover: string;
          plays: string;
        }> = [];

        if (isExtensionContext()) {
          rawItems = await searchYouTubeDirect(q, 'video');
        } else {
          try {
            const resp = await fetch(`/api/ytvideo/search?q=${encodeURIComponent(q)}`, {
              signal: ctrl.signal,
            });
            if (!resp.ok) throw new Error('Video search failed');
            const data = (await resp.json()) as { items?: typeof rawItems };
            rawItems = data.items || [];
          } catch {
            if (typeof navigator !== 'undefined' && navigator.onLine) {
              rawItems = await searchYouTubeDirect(q, 'video');
            }
          }
        }

        if (cancelled) return;
        const mapped: VideoItem[] = rawItems.map((item) => ({
          id: `ytv-${item.youtubeId}`,
          sourceKind: 'youtube',
          youtubeId: item.youtubeId,
          title: item.title,
          channel: item.artist,
          views: item.plays,
          durationSec: item.durationSec || 240,
          durationLabel: item.durationLabel || '4:00',
          thumbnail: item.cover,
          category: 'Trending',
        }));
        setYtSearchResults(mapped);
      } catch {
        if (!cancelled) setYtSearchResults([]);
      } finally {
        clearTimeout(timeoutId);
        if (!cancelled) setIsSearching(false);
      }
    }, 340);

    return () => {
      cancelled = true;
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const searchAndSwitchMirror = useCallback(
    async (targetVideoId: string, badYtId: string, title: string): Promise<boolean> => {
      const attempts = ytMirrorAttemptsRef.current[targetVideoId] || 0;
      if (attempts >= 4) {
        onShowToast('No alternate YouTube mirror found — try Switch Mode or another search result');
        return false;
      }
      ytMirrorAttemptsRef.current[targetVideoId] = attempts + 1;
      ytTriedIdsRef.current.add(badYtId);
      onShowToast('Switching to playable mirror inside player...');

      const queries = [
        `${title} official audio`,
        `${title} lyric video`,
        `${title} full video`,
        `${title} live`,
      ];
      const q = queries[attempts % queries.length];

      try {
        let items: Array<{ youtubeId: string }> = [];
        if (!isExtensionContext()) {
          const resp = await fetch(`/api/ytvideo/search?q=${encodeURIComponent(q)}`, {
            signal: AbortSignal.timeout(6500),
          });
          if (resp.ok) {
            const data = (await resp.json()) as { items?: Array<{ youtubeId: string }> };
            items = data.items || [];
          }
        }
        if (items.length === 0) {
          items = await searchYouTubeDirect(q, 'video');
        }
        const alt = items.find(
          (x) => x.youtubeId && !ytTriedIdsRef.current.has(x.youtubeId)
        )?.youtubeId;
        if (alt) {
          ytTriedIdsRef.current.add(alt);
          ytEmbedConnectedRef.current = false;
          setYtEmbedMode('youtube');
          setVideos((prev) =>
            prev.map((v) => (v.id === targetVideoId ? { ...v, youtubeId: alt } : v))
          );
          return true;
        }
      } catch {
        // ignore network errors
      }
      return false;
    },
    [onShowToast]
  );

  const switchToPlayableMirror = useCallback(
    async (targetVideoId: string, badYtId: string, title: string, reasonToast?: string) => {
      const modeStep = ytModeAttemptsRef.current[badYtId] || 0;
      if (modeStep === 0) {
        ytModeAttemptsRef.current[badYtId] = 1;
        ytEmbedConnectedRef.current = false;
        setYtEmbedMode('youtube-clean');
        if (reasonToast) onShowToast(reasonToast);
        return;
      }
      if (modeStep === 1) {
        ytModeAttemptsRef.current[badYtId] = 2;
        ytEmbedConnectedRef.current = false;
        setYtEmbedMode('nocookie-clean');
        if (reasonToast) onShowToast(reasonToast);
        return;
      }
      await searchAndSwitchMirror(targetVideoId, badYtId, title);
    },
    [onShowToast, searchAndSwitchMirror]
  );

  // Mount & manage YouTube Video Player: resolve direct/proxied HTML5 MP4 stream first (zero Error 152/153/154), falling back to compliant multi-mode YouTube embed iframe
  useEffect(() => {
    if (!activeVideo || activeVideo.sourceKind !== 'youtube' || !activeVideo.youtubeId) {
      setResolvingYtStream(false);
      setExtDirectVideoUrl(null);
      setExtYtEmbedMode(false);
      setUseDirectYtIframe(false);
      return;
    }

    const videoId = activeVideo.youtubeId;
    let cancelled = false;
    const reqId = ++extVideoReqIdRef.current;
    ytEmbedConnectedRef.current = false;
    setYtEmbedMode('youtube');

    const startEmbedFallback = () => {
      if (cancelled || extVideoReqIdRef.current !== reqId) return;
      setExtDirectVideoUrl(null);
      setUseDirectYtIframe(true);
      setExtYtEmbedMode(true);
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setResolvingYtStream(false);
      setUseDirectYtIframe(false);
      setExtDirectVideoUrl(null);
      setExtYtEmbedMode(false);
      onShowToast('Offline mode: open local MP4/WebM videos or connect internet for YouTube');
      return () => {
        cancelled = true;
      };
    }

    if (extTriedEmbedFallbackRef.current[videoId]) {
      setResolvingYtStream(false);
      startEmbedFallback();
      return () => {
        cancelled = true;
      };
    }

    setResolvingYtStream(true);
    setExtDirectVideoUrl(null);
    setExtYtEmbedMode(false);
    setUseDirectYtIframe(false);

    resolveYouTubeStreamUnified(
      videoId,
      'video',
      videoQuality === 'Original' || videoQuality.startsWith('Audio') ? '1080p' : videoQuality
    )
      .then((res) => {
        if (cancelled || extVideoReqIdRef.current !== reqId) return;
        setResolvingYtStream(false);
        if (res?.streamUrl) {
          setExtDirectVideoUrl(res.streamUrl);
          setExtYtEmbedMode(false);
          setUseDirectYtIframe(false);
          if (res.durationSec > 0) setDuration(Math.round(res.durationSec));
          if (!simultaneousAudio) onPauseMusic();
        } else {
          startEmbedFallback();
        }
      })
      .catch(() => {
        if (cancelled || extVideoReqIdRef.current !== reqId) return;
        setResolvingYtStream(false);
        startEmbedFallback();
      });

    return () => {
      cancelled = true;
    };
  }, [activeVideo?.id, activeVideo?.sourceKind, activeVideo?.youtubeId]);

  // Listen to postMessage events from compliant YouTube embed iframe + poll widget handshake + 3.8s Error 152-4 stall watchdog
  useEffect(() => {
    if ((!extYtEmbedMode && !useDirectYtIframe) || activeVideo?.sourceKind !== 'youtube' || !activeVideo.youtubeId) {
      return;
    }
    if (ytEmbedMode !== 'youtube') {
      // Clean embed modes omit enablejsapi/origin so Error 152-4 cannot trigger from JSAPI origin checks
      return;
    }
    const targetVideoId = activeVideo.id;
    const targetYtId = activeVideo.youtubeId;
    const targetTitle = activeVideo.title;

    const handshakeInterval = window.setInterval(() => {
      if (ytEmbedConnectedRef.current || !extYtIframeRef.current) {
        clearInterval(handshakeInterval);
        return;
      }
      sendYtEmbedListening(extYtIframeRef.current, 2);
    }, 550);

    const stallWatchdog = window.setTimeout(() => {
      if (!ytEmbedConnectedRef.current) {
        void switchToPlayableMirror(
          targetVideoId,
          targetYtId,
          targetTitle,
          'Switching to clean YouTube embed...'
        );
      }
    }, 3800);

    const handleMessage = async (ev: MessageEvent) => {
      const parsed = parseYtEmbedMessage(ev, extYtIframeRef.current);
      if (!parsed) return;
      ytEmbedConnectedRef.current = true;

      if (parsed.type === 'onReady') {
        postYtEmbedCommand(extYtIframeRef.current, 'setVolume', [Math.round(volumeRef.current * 100)]);
        postYtEmbedCommand(extYtIframeRef.current, 'setPlaybackRate', [playbackRateRef.current]);
        if (isPlayingRef.current) {
          postYtEmbedCommand(extYtIframeRef.current, 'playVideo');
        }
      } else if (parsed.type === 'infoDelivery' || parsed.type === 'onStateChange') {
        if (typeof parsed.currentTime === 'number') {
          setCurrentTime(Math.floor(parsed.currentTime));
        }
        if (typeof parsed.duration === 'number' && parsed.duration > 5) {
          setDuration(Math.round(parsed.duration));
        }
        if (parsed.playerState === 1) {
          setIsPlaying(true);
          if (!simultaneousAudioRef.current) onPauseMusicRef.current();
        } else if (parsed.playerState === 2 || parsed.playerState === 0) {
          setIsPlaying(false);
        }
      } else if (
        parsed.type === 'onError' &&
        (parsed.errorCode === 101 ||
          parsed.errorCode === 150 ||
          parsed.errorCode === 152 ||
          parsed.errorCode === 153 ||
          parsed.errorCode === 154 ||
          parsed.errorCode === 100 ||
          parsed.errorCode === 5)
      ) {
        await switchToPlayableMirror(
          targetVideoId,
          targetYtId,
          targetTitle,
          'Switching YouTube embed mode...'
        );
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      clearInterval(handshakeInterval);
      clearTimeout(stallWatchdog);
      window.removeEventListener('message', handleMessage);
    };
  }, [
    extYtEmbedMode,
    useDirectYtIframe,
    ytEmbedMode,
    activeVideo?.id,
    activeVideo?.sourceKind,
    activeVideo?.youtubeId,
    activeVideo?.title,
    switchToPlayableMirror,
  ]);

  // Increment timer for Drive preview subtitles
  useEffect(() => {
    if (!isPlaying || !activeVideo || activeVideo.sourceKind !== 'drive') return;
    const id = window.setInterval(() => {
      setCurrentTime((prev) => (prev + 1 < duration ? prev + 1 : 0));
    }, 500);
    return () => clearInterval(id);
  }, [isPlaying, activeVideo?.sourceKind, duration]);

  // Sync volume & playback rate across HTML5 video and iframe embed
  useEffect(() => {
    if (htmlVideoRef.current) {
      htmlVideoRef.current.volume = volume;
      htmlVideoRef.current.playbackRate = playbackRate;
    }
    if ((extYtEmbedMode || useDirectYtIframe) && extYtIframeRef.current) {
      postYtEmbedCommand(extYtIframeRef.current, 'setVolume', [Math.round(volume * 100)]);
      postYtEmbedCommand(extYtIframeRef.current, 'setPlaybackRate', [playbackRate]);
    }
  }, [volume, playbackRate, extYtEmbedMode, useDirectYtIframe]);

  const selectVideo = useCallback(
    (vid: VideoItem) => {
      if (!simultaneousAudio) onPauseMusic();
      setVideos((prev) => (prev.some((x) => x.id === vid.id) ? prev : [vid, ...prev]));
      setHistoryIds((prev) => [vid.id, ...prev.filter((x) => x !== vid.id)].slice(0, 16));
      setActiveVideoId(vid.id);
      setCurrentTime(0);
      setDuration(vid.durationSec || 240);
      setIsPlaying(true);
    },
    [onPauseMusic, simultaneousAudio]
  );

  const handleTogglePlay = useCallback(() => {
    if (!activeVideo) {
      videoUploadRef.current?.click();
      return;
    }
    if (
      activeVideo.sourceKind === 'local' ||
      activeVideo.sourceKind === 'direct' ||
      (activeVideo.sourceKind === 'telegram' && Boolean(activeVideo.videoUrl)) ||
      (activeVideo.sourceKind === 'youtube' && Boolean(extDirectVideoUrl))
    ) {
      const el = htmlVideoRef.current;
      if (!el) return;
      if (el.paused) {
        if (!simultaneousAudio) onPauseMusic();
        el.play().catch(() => {});
        setIsPlaying(true);
      } else {
        el.pause();
        setIsPlaying(false);
      }
      return;
    }

    if (activeVideo.sourceKind === 'youtube' && (extYtEmbedMode || useDirectYtIframe) && extYtIframeRef.current) {
      if (isPlaying) {
        postYtEmbedCommand(extYtIframeRef.current, 'pauseVideo');
        setIsPlaying(false);
      } else {
        if (!simultaneousAudio) onPauseMusic();
        postYtEmbedCommand(extYtIframeRef.current, 'playVideo');
        setIsPlaying(true);
      }
      return;
    }

    setIsPlaying((v) => !v);
  }, [activeVideo, extDirectVideoUrl, extYtEmbedMode, useDirectYtIframe, isPlaying, onPauseMusic, simultaneousAudio]);

  const togglePlayRef = useRef(handleTogglePlay);
  useEffect(() => {
    togglePlayRef.current = handleTogglePlay;
  }, [handleTogglePlay]);

  useEffect(() => {
    onSyncLiveVideo?.({
      video: activeVideo,
      isPlaying,
      togglePlay: () => togglePlayRef.current(),
    });
  }, [activeVideo, isPlaying, onSyncLiveVideo]);

  const triggerBrowserFileDownload = (href: string, filename: string) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const openSsYoutubeServer = useCallback(
    (ytId: string) => {
      const target = `https://www.ssyoutube.com/watch?v=${ytId}`;
      if (onOpenInBrowser) {
        onOpenInBrowser(target);
        onShowToast('Opened ssyoutube.com Download Server inside Catalyst Browser');
      } else {
        window.location.assign(`/api/yt/download?videoId=${encodeURIComponent(ytId)}&fallback=ssyoutube`);
      }
    },
    [onOpenInBrowser, onShowToast]
  );

  const handleDownloadActiveVideo = async (
    quality: '360p' | '480p' | '720p' | '1080p' | 'Original' | 'Audio M4A' | 'Audio MP3'
  ) => {
    if (!activeVideo) return;
    setVideoQuality(quality);
    setDownloadMenuOpen(false);
    const safeName =
      activeVideo.title.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 60) || 'catalyst-video';
    const isAudioMode = quality.startsWith('Audio');
    const ext = quality === 'Audio MP3' ? 'mp3' : isAudioMode ? 'm4a' : 'mp4';
    const fileLabel = `${safeName}_${quality.replace(/\s+/g, '-')}.${ext}`;

    if (activeVideo.sourceKind === 'local' && activeVideo.videoUrl) {
      triggerBrowserFileDownload(activeVideo.videoUrl, fileLabel);
      onShowToast(`Saved ${fileLabel} to device`);
      return;
    }

    if ((activeVideo.sourceKind === 'direct' || activeVideo.sourceKind === 'telegram') && activeVideo.videoUrl) {
      triggerBrowserFileDownload(
        `/api/media/download?url=${encodeURIComponent(activeVideo.videoUrl)}&filename=${encodeURIComponent(fileLabel)}`,
        fileLabel
      );
      onShowToast(`Downloading ${fileLabel} (${quality})`);
      return;
    }

    if (activeVideo.sourceKind === 'drive' && activeVideo.driveId) {
      const driveDirect = `https://drive.google.com/uc?export=download&id=${activeVideo.driveId}`;
      triggerBrowserFileDownload(
        `/api/media/download?url=${encodeURIComponent(driveDirect)}&filename=${encodeURIComponent(fileLabel)}`,
        fileLabel
      );
      onShowToast(`Downloading Google Drive video ${fileLabel}`);
      return;
    }

    if (activeVideo.sourceKind === 'youtube' && activeVideo.youtubeId) {
      onShowToast(`Preparing ${quality} download for "${activeVideo.title}"...`);
      const apiQuality =
        quality === 'Audio MP3'
          ? 'audio-mp3'
          : quality === 'Audio M4A'
          ? 'audio-m4a'
          : quality === 'Original'
          ? '1080p'
          : quality;
      const apiKind = isAudioMode ? 'audio' : 'video';

      if (!isExtensionContext()) {
        try {
          const resp = await fetch(
            `/api/yt/resolve-download?videoId=${encodeURIComponent(activeVideo.youtubeId)}&quality=${encodeURIComponent(apiQuality)}&kind=${apiKind}`,
            { signal: AbortSignal.timeout(7500) }
          );
          if (resp.ok) {
            const data = (await resp.json()) as {
              ok?: boolean;
              directUrl?: string;
              filename?: string;
            };
            if (data.ok && data.directUrl) {
              const outName = data.filename || fileLabel;
              triggerBrowserFileDownload(
                `/api/yt/download?videoId=${encodeURIComponent(activeVideo.youtubeId)}&quality=${encodeURIComponent(apiQuality)}`,
                outName
              );
              onShowToast(`Saving ${outName} to device`);
              return;
            }
          }
        } catch {
          // fall through to ssyoutube server
        }
        // Automatically launch ssyoutube.com download server in Catalyst Browser when direct fetch isn't available
        openSsYoutubeServer(activeVideo.youtubeId);
        return;
      } else {
        const directRes = await resolveYouTubeStreamUnified(
          activeVideo.youtubeId,
          apiKind,
          apiQuality
        );
        if (directRes?.streamUrl) {
          triggerBrowserFileDownload(directRes.streamUrl, fileLabel);
          onShowToast(`Downloading ${fileLabel}`);
          return;
        }
      }
    }

    // Fallback: Save a self-contained portable Catalyst Video Card (.html) to device + bookmark
    setVideos((prev) =>
      prev.map((v) => (v.id === activeVideo.id ? { ...v, bookmarked: true } : v))
    );
    const embedSrc =
      activeVideo.youtubeId
        ? `https://www.youtube.com/embed/${activeVideo.youtubeId}?autoplay=1`
        : activeVideo.embedUrl || activeVideo.videoUrl || '';
    const htmlCard = `<!doctype html><html lang="en"><head><meta charset="utf-8"/><title>${activeVideo.title} — Catalyst webOS</title><style>body{margin:0;background:#07131a;color:#fff;font-family:system-ui,sans-serif;display:flex;flex-direction:column;height:100vh}header{padding:12px 18px;background:rgba(255,255,255,.08);display:flex;justify-content:space-between;align-items:center}iframe{flex:1;width:100%;border:0}</style></head><body><header><strong>${activeVideo.title}</strong><span>Catalyst webOS · ${quality}</span></header>${embedSrc ? `<iframe src="${embedSrc}" allowfullscreen allow="autoplay; encrypted-media"></iframe>` : ''}</body></html>`;
    const blobUrl = URL.createObjectURL(new Blob([htmlCard], { type: 'text/html' }));
    triggerBrowserFileDownload(blobUrl, `${safeName}_${quality}_catalyst.html`);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
    onShowToast(`Saved portable Catalyst video player card (${safeName}) to device & Saved`);
  };

  const handleSeek = useCallback(
    (sec: number) => {
      if (!activeVideo) return;
      const clamped = Math.max(0, Math.min(duration, sec));
      setCurrentTime(clamped);
      if (
        (activeVideo.sourceKind === 'local' ||
          activeVideo.sourceKind === 'direct' ||
          (activeVideo.sourceKind === 'telegram' && Boolean(activeVideo.videoUrl)) ||
          (activeVideo.sourceKind === 'youtube' && Boolean(extDirectVideoUrl))) &&
        htmlVideoRef.current
      ) {
        htmlVideoRef.current.currentTime = clamped;
      } else if (activeVideo.sourceKind === 'youtube' && (extYtEmbedMode || useDirectYtIframe) && extYtIframeRef.current) {
        postYtEmbedCommand(extYtIframeRef.current, 'seekTo', [clamped, true]);
      }
    },
    [activeVideo, duration, extDirectVideoUrl, extYtEmbedMode, useDirectYtIframe]
  );

  const handleNextVideo = useCallback(() => {
    if (videos.length === 0 || !activeVideo) return;
    const idx = videos.findIndex((v) => v.id === activeVideo.id);
    const next = videos[(idx + 1) % videos.length];
    if (next) selectVideo(next);
  }, [videos, activeVideo, selectVideo]);

  const handlePrevVideo = useCallback(() => {
    if (videos.length === 0 || !activeVideo) return;
    const idx = videos.findIndex((v) => v.id === activeVideo.id);
    const prev = videos[(idx - 1 + videos.length) % videos.length];
    if (prev) selectVideo(prev);
  }, [videos, activeVideo, selectVideo]);

  useEffect(() => {
    const onShortcutCmd = (ev: Event) => {
      const detail = (ev as CustomEvent<{
        action: 'togglePlay' | 'seekBy' | 'next' | 'prev' | 'volumeBy' | 'toggleMute' | 'toggleFullscreen';
        value?: number;
      }>).detail;
      if (!detail) return;
      if (detail.action === 'togglePlay') handleTogglePlay();
      else if (detail.action === 'seekBy') handleSeek(currentTime + (detail.value ?? 10));
      else if (detail.action === 'next') handleNextVideo();
      else if (detail.action === 'prev') handlePrevVideo();
      else if (detail.action === 'volumeBy') {
        setVolume((v) => Math.max(0, Math.min(1, Number((v + (detail.value ?? 0)).toFixed(2)))));
      } else if (detail.action === 'toggleMute') {
        setVolume((v) => (v > 0 ? 0 : 0.8));
      } else if (detail.action === 'toggleFullscreen') {
        const el = stageContainerRef.current;
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else if (el?.requestFullscreen) el.requestFullscreen().catch(() => {});
      }
    };
    window.addEventListener('catalyst-video-command', onShortcutCmd);
    return () => window.removeEventListener('catalyst-video-command', onShortcutCmd);
  }, [handleTogglePlay, handleSeek, handleNextVideo, handlePrevVideo, currentTime]);

  // Paste & Play YouTube, Google Drive, Vimeo, Dailymotion, or ANY Web/Direct Video Link
  const handlePlayPastedUrl = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseVideoUrl(pasteUrl);
    if (!parsed) {
      onShowToast('Paste a valid YouTube, Drive, Vimeo, social, or direct MP4/WebM link');
      return;
    }

    if (parsed.kind === 'youtube') {
      const newVid: VideoItem = {
        id: `yt-link-${parsed.youtubeId}`,
        sourceKind: 'youtube',
        youtubeId: parsed.youtubeId,
        title: parsed.titleHint,
        channel: 'YouTube Link',
        views: 'Pasted URL',
        durationSec: 240,
        durationLabel: 'YT',
        thumbnail: `https://i.ytimg.com/vi/${parsed.youtubeId}/hqdefault.jpg`,
        category: 'Trending',
        bookmarked: true,
      };
      selectVideo(newVid);
      onShowToast('Playing YouTube video link');
      setPasteUrl('');
      return;
    }

    if (parsed.kind === 'drive') {
      const newVid: VideoItem = {
        id: `drive-${parsed.driveId}`,
        sourceKind: 'drive',
        driveId: parsed.driveId,
        embedUrl: parsed.embedUrl,
        title: parsed.titleHint,
        channel: 'Google Drive',
        views: 'Drive Stream',
        durationSec: 1800,
        durationLabel: 'DRIVE',
        thumbnail: ASSETS.coverCoastalDrive,
        category: 'Drive',
        bookmarked: true,
      };
      selectVideo(newVid);
      onShowToast('Loaded Google Drive video');
      setPasteUrl('');
      return;
    }

    if (parsed.kind === 'telegram') {
      let resolvedStreamUrl: string | undefined;
      let resolvedTitle = parsed.titleHint;
      let resolvedThumb = ASSETS.coverNeonDusk;
      if (!isExtensionContext()) {
        setResolvingUrl(true);
        try {
          const resp = await fetch(`/api/media/resolve?url=${encodeURIComponent(parsed.url)}`, {
            signal: AbortSignal.timeout(7000),
          });
          if (resp.ok) {
            const info = (await resp.json()) as {
              kind?: string;
              videoUrl?: string;
              title?: string;
              thumbnail?: string | null;
            };
            if (info.kind === 'direct' && info.videoUrl) {
              resolvedStreamUrl = info.videoUrl;
            }
            if (info.title) resolvedTitle = info.title;
            if (info.thumbnail) resolvedThumb = info.thumbnail;
          }
        } catch {
          // fallback cleanly to Telegram official embed widget
        } finally {
          setResolvingUrl(false);
        }
      }

      const newVid: VideoItem = {
        id: `tg-${parsed.channel}-${parsed.postId}`,
        sourceKind: 'telegram',
        telegramUrl: parsed.url,
        videoUrl: resolvedStreamUrl,
        embedUrl: parsed.embedUrl,
        title: resolvedTitle,
        channel: 'Telegram Video',
        views: resolvedStreamUrl ? 'Direct Stream' : 'Telegram Embed',
        durationSec: 300,
        durationLabel: 'TG',
        thumbnail: resolvedThumb,
        category: 'Trending',
        bookmarked: true,
      };
      selectVideo(newVid);
      onShowToast(
        resolvedStreamUrl
          ? 'Streaming Telegram video directly in player'
          : 'Loaded Telegram video embed player'
      );
      setPasteUrl('');
      return;
    }

    if (parsed.kind === 'embed') {
      const newVid: VideoItem = {
        id: `embed-${Date.now()}`,
        sourceKind: 'embed',
        embedUrl: parsed.embedUrl,
        title: parsed.titleHint,
        channel: parsed.provider,
        views: 'Embedded Stream',
        durationSec: 300,
        durationLabel: parsed.provider.toUpperCase().slice(0, 6),
        thumbnail: ASSETS.coverNeonDusk,
        category: 'Trending',
        bookmarked: true,
      };
      selectVideo(newVid);
      onShowToast(`Playing ${parsed.provider} video`);
      setPasteUrl('');
      return;
    }

    // Direct media file (.mp4, .webm, .mov, .m4v, .m3u8) vs general web page requiring stream extraction
    if (parsed.isDirectMediaFile) {
      const newVid: VideoItem = {
        id: `direct-${Date.now()}`,
        sourceKind: 'direct',
        videoUrl: parsed.url,
        title: parsed.titleHint,
        channel: 'Direct Video Link',
        views: 'HTML5 Stream',
        durationSec: 300,
        durationLabel: 'MP4',
        thumbnail: ASSETS.coverNeonDusk,
        category: 'Trending',
        bookmarked: true,
      };
      selectVideo(newVid);
      onShowToast('Playing direct video link');
      setPasteUrl('');
      return;
    }

    if (!isExtensionContext()) {
      setResolvingUrl(true);
      try {
        const resp = await fetch(`/api/media/resolve?url=${encodeURIComponent(parsed.url)}`, {
          signal: AbortSignal.timeout(7000),
        });
      if (resp.ok) {
        const info = (await resp.json()) as {
          kind: 'direct' | 'youtube' | 'embed';
          videoUrl?: string;
          youtubeId?: string;
          embedUrl?: string;
          title?: string;
          thumbnail?: string | null;
        };
        if (info.kind === 'youtube' && info.youtubeId) {
          selectVideo({
            id: `yt-link-${info.youtubeId}`,
            sourceKind: 'youtube',
            youtubeId: info.youtubeId,
            title: info.title || parsed.titleHint,
            channel: 'Web Video',
            views: 'Extracted',
            durationSec: 240,
            durationLabel: 'YT',
            thumbnail: info.thumbnail || `https://i.ytimg.com/vi/${info.youtubeId}/hqdefault.jpg`,
            category: 'Trending',
            bookmarked: true,
          });
        } else if (info.kind === 'direct' && info.videoUrl) {
          selectVideo({
            id: `direct-${Date.now()}`,
            sourceKind: 'direct',
            videoUrl: info.videoUrl,
            title: info.title || parsed.titleHint,
            channel: 'Web Video Stream',
            views: 'Resolved',
            durationSec: 300,
            durationLabel: 'WEB',
            thumbnail: info.thumbnail || ASSETS.coverNeonDusk,
            category: 'Trending',
            bookmarked: true,
          });
        } else {
          selectVideo({
            id: `embed-${Date.now()}`,
            sourceKind: 'embed',
            embedUrl: info.embedUrl || parsed.url,
            title: info.title || parsed.titleHint,
            channel: 'Web Embed',
            views: 'Web Frame',
            durationSec: 300,
            durationLabel: 'WEB',
            thumbnail: info.thumbnail || ASSETS.coverNeonDusk,
            category: 'Trending',
            bookmarked: true,
          });
        }
        onShowToast('Loaded web video source');
        setPasteUrl('');
        return;
      }
      } catch {
        // fallback to direct video/embed attempt
      } finally {
        setResolvingUrl(false);
      }
    }

    selectVideo({
      id: `direct-${Date.now()}`,
      sourceKind: 'direct',
      videoUrl: parsed.url,
      title: parsed.titleHint,
      channel: 'Direct Video Link',
      views: 'HTML5 Stream',
      durationSec: 300,
      durationLabel: 'URL',
      thumbnail: ASSETS.coverNeonDusk,
      category: 'Trending',
      bookmarked: true,
    });
    onShowToast('Playing pasted video link');
    setPasteUrl('');
  };

  // Upload local video files (.mp4, .webm, .mov, .mkv)
  const handleUploadLocalVideos = (files: FileList) => {
    const added: VideoItem[] = [];
    Array.from(files).forEach((file, i) => {
      const url = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      added.push({
        id: `local-vid-${Date.now()}-${i}`,
        sourceKind: 'local',
        videoUrl: url,
        title: cleanName,
        channel: 'Local Mac / PC File',
        views: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        durationSec: 300,
        durationLabel: 'LOCAL',
        thumbnail: ASSETS.scenicValleyWallpaper,
        category: 'Local',
        bookmarked: true,
      });
    });

    if (added.length > 0) {
      setVideos((prev) => [...added, ...prev]);
      selectVideo(added[0]);
      onShowToast(`Loaded local video: ${added[0].title}`);
    }
  };

  // Upload local subtitle files (.srt, .vtt, .ass, .ssa)
  const handleUploadSubtitleFile = async (file: File) => {
    if (!activeVideo) {
      onShowToast('Load or play a video first, then attach subtitles');
      return;
    }
    try {
      const text = await file.text();
      const cues = parseSubtitleFile(text, file.name);
      if (cues.length === 0) {
        onShowToast('No subtitle cues found in file (.srt, .vtt, .ass supported)');
        return;
      }
      setCustomSubtitles((prev) => ({
        ...prev,
        [activeVideo.id]: { name: file.name, cues },
      }));
      setCaptionsEnabled(true);
      onShowToast(`Loaded ${cues.length} subtitle cues from ${file.name}`);
    } catch {
      onShowToast('Failed to read subtitle file');
    }
  };

  const toggleBookmark = (id: string) => {
    setVideos((prev) =>
      prev.map((v) => (v.id === id ? { ...v, bookmarked: !v.bookmarked } : v))
    );
  };

  const handleRemoveVideo = (id: string) => {
    setVideos((prev) => {
      const next = prev.filter((v) => v.id !== id);
      if (activeVideoId === id) {
        setActiveVideoId(next[0]?.id ?? null);
      }
      return next;
    });
    setHistoryIds((prev) => prev.filter((x) => x !== id));
    onShowToast('Removed video from Home collection');
  };

  const handleAddToCollection = (vid: VideoItem) => {
    setVideos((prev) => {
      if (prev.some((x) => x.id === vid.id)) return prev;
      return [{ ...vid, bookmarked: true }, ...prev];
    });
    onShowToast(`Added "${vid.title}" to Home Video collection`);
  };

  const handleSaveClassVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawUrl = classUrl.trim();
    if (!rawUrl) {
      onShowToast('Enter a class video link first');
      return;
    }
    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const parsed = parseVideoUrl(normalized);
    const item: ClassVideoItem = {
      id: `cv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: classTitle.trim() || parsed?.titleHint || 'Class Recording',
      url: normalized,
      subject: classSubject || 'General',
      notes: classNotes.trim() || undefined,
      thumbnail:
        parsed?.kind === 'youtube'
          ? `https://i.ytimg.com/vi/${parsed.youtubeId}/hqdefault.jpg`
          : undefined,
      createdAt: Date.now(),
      addedAt: Date.now(),
    };
    const next = await saveClassVideo(item);
    setClassVideos(next);
    setClassTitle('');
    setClassUrl('');
    setClassNotes('');
    onShowToast(`Saved "${item.title}" to Class Videos Store Point`);
  };

  const handlePlayClassVideo = (item: ClassVideoItem) => {
    const parsed = parseVideoUrl(item.url);
    if (parsed?.kind === 'youtube') {
      selectVideo({
        id: `yt-class-${parsed.youtubeId}`,
        sourceKind: 'youtube',
        youtubeId: parsed.youtubeId,
        title: item.title,
        channel: item.subject,
        views: 'Class Store',
        durationSec: 600,
        durationLabel: 'CLASS',
        thumbnail: item.thumbnail || `https://i.ytimg.com/vi/${parsed.youtubeId}/hqdefault.jpg`,
        category: 'Trending',
        bookmarked: true,
      });
    } else if (parsed?.kind === 'drive') {
      selectVideo({
        id: `drive-class-${parsed.driveId}`,
        sourceKind: 'drive',
        driveId: parsed.driveId,
        embedUrl: parsed.embedUrl,
        title: item.title,
        channel: item.subject,
        views: 'Class Drive',
        durationSec: 1800,
        durationLabel: 'CLASS',
        thumbnail: ASSETS.coverCoastalDrive,
        category: 'Drive',
        bookmarked: true,
      });
    } else if (parsed?.kind === 'telegram') {
      selectVideo({
        id: `tg-class-${item.id}`,
        sourceKind: 'telegram',
        telegramUrl: parsed.url,
        embedUrl: parsed.embedUrl,
        title: item.title,
        channel: item.subject || 'Telegram',
        views: 'Telegram Class',
        durationSec: 600,
        durationLabel: 'TG',
        thumbnail: item.thumbnail || ASSETS.coverNeonDusk,
        category: 'Cinema',
        bookmarked: true,
      });
    } else if (parsed?.kind === 'embed') {
      selectVideo({
        id: `embed-class-${item.id}`,
        sourceKind: 'embed',
        embedUrl: parsed.embedUrl,
        title: item.title,
        channel: item.subject,
        views: 'Class Embed',
        durationSec: 600,
        durationLabel: 'CLASS',
        thumbnail: ASSETS.coverNeonDusk,
        category: 'Cinema',
        bookmarked: true,
      });
    } else {
      selectVideo({
        id: `direct-class-${item.id}`,
        sourceKind: 'direct',
        videoUrl: item.url,
        title: item.title,
        channel: item.subject,
        views: 'Class Stream',
        durationSec: 600,
        durationLabel: 'CLASS',
        thumbnail: ASSETS.coverNeonDusk,
        category: 'Cinema',
        bookmarked: true,
      });
    }
    onShowToast(`Playing Class Video: ${item.title}`);
  };

  const uniqueAuthors = useMemo(() => {
    const set = new Set<string>();
    for (const v of videos) {
      const ch = v.channel?.trim();
      if (ch) set.add(ch);
    }
    return Array.from(set).slice(0, 14);
  }, [videos]);

  const displayedList = useMemo(() => {
    if (searchQuery.trim().length >= 2 && ytSearchResults.length > 0) {
      return ytSearchResults;
    }
    let list = videos;
    if (activeNav === 'Telegram') {
      list = videos.filter(
        (v) =>
          v.sourceKind === 'telegram' ||
          v.channel.toLowerCase().includes('telegram') ||
          v.title.toLowerCase().includes('telegram')
      );
    } else if (activeNav === 'History') {
      list = historyIds
        .map((id) => videos.find((v) => v.id === id))
        .filter((v): v is VideoItem => Boolean(v));
    } else if (activeNav === 'Saved') {
      list = videos.filter((v) => v.bookmarked);
    }
    if (selectedAuthor !== 'All') {
      list = list.filter((v) => v.channel === selectedAuthor);
    }
    return list;
  }, [activeNav, videos, ytSearchResults, searchQuery, historyIds, selectedAuthor]);

  const navItems: { id: VideoNav; icon: React.ReactNode }[] = [
    { id: 'Home', icon: <Home className="w-4 h-4" /> },
    { id: 'Class Store', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'Telegram', icon: <Send className="w-4 h-4" /> },
    { id: 'Saved', icon: <Bookmark className="w-4 h-4" /> },
    { id: 'History', icon: <Clock className="w-4 h-4" /> },
  ];

  const isUploadedGlass = playerTheme === 'uploaded-glass';
  const videoGlassAlpha = Math.max(0.08, Math.min(1, mediaOpacityPct / 100));
  const videoShellBg = isUploadedGlass
    ? `rgba(28, 35, 45, ${videoGlassAlpha.toFixed(2)})`
    : playerTheme === 'velvet-obsidian'
    ? `rgba(25, 32, 42, ${videoGlassAlpha.toFixed(2)})`
    : playerTheme === 'emerald-pulse'
    ? `rgba(7, 26, 33, ${videoGlassAlpha.toFixed(2)})`
    : `rgba(15, 23, 36, ${Math.min(0.95, videoGlassAlpha * 0.72).toFixed(2)})`;

  return (
    <div
      style={{
        backgroundColor: videoShellBg,
        backdropFilter: `blur(${mediaBlurPx}px) saturate(1.4)`,
        WebkitBackdropFilter: `blur(${mediaBlurPx}px) saturate(1.4)`,
      }}
      className={`soundbeats-shell relative z-10 w-full ${
        isMaximized || isSplit ? 'max-w-none' : isUploadedGlass ? 'max-w-[1260px]' : 'max-w-[1380px]'
      } h-full max-h-[840px] flex flex-col ${
        isUploadedGlass && !isMaximized && !isSplit
          ? 'overflow-hidden lg:overflow-visible !border-white/22 !rounded-[32px] shadow-[0_32px_90px_rgba(0,0,0,0.58)]'
          : isUploadedGlass
          ? 'overflow-hidden !border-white/22 !rounded-[28px]'
          : 'overflow-hidden'
      }`}
    >
      {onClose && onMinimize && onToggleMaximize && (
        <MacWindowControls
          title="CATALYST VIDEO"
          subtitle={activeVideo?.title || 'Class Links & Video Studio'}
          isMaximized={isMaximized}
          onClose={onClose}
          onMinimize={onMinimize}
          onToggleMaximize={onToggleMaximize}
          onSnapLeft={onSnapLeft}
          onSnapRight={onSnapRight}
        />
      )}
      <div
        className={`flex-1 min-h-0 flex ${
          isUploadedGlass && !isMaximized && !isSplit ? 'overflow-hidden lg:overflow-visible' : 'overflow-hidden'
        }`}
      >
      {/* Hidden File Pickers */}
      <input
        ref={videoUploadRef}
        type="file"
        accept="video/*,.mkv,.mp4,.webm,.mov"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleUploadLocalVideos(e.target.files);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={subUploadRef}
        type="file"
        accept=".srt,.vtt,.ass,.ssa,.sub,text/vtt,application/x-subrip"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            handleUploadSubtitleFile(f);
            e.target.value = '';
          }
        }}
      />

      {/* Column 1: Left Frosted Video Sidebar OR Detached Uploaded Glass Nav Pod */}
      {!isSplit && isUploadedGlass ? (
        <aside className="relative z-20 shrink-0 flex flex-col justify-center pl-2 lg:pl-0 lg:-ml-6 py-4 select-none">
          <div
            style={{
              backgroundColor: `rgba(42, 50, 60, ${Math.min(0.95, Math.max(0.14, (mediaOpacityPct + 10) / 100)).toFixed(2)})`,
              backdropFilter: `blur(${Math.max(0, mediaBlurPx - 4)}px) saturate(1.4)`,
              WebkitBackdropFilter: `blur(${Math.max(0, mediaBlurPx - 4)}px) saturate(1.4)`,
            }}
            className="w-[172px] rounded-[24px] border border-white/22 shadow-[0_24px_60px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.22)] p-2.5 flex flex-col gap-1.5"
          >
            <nav className="space-y-1" aria-label="Uploaded video navigation">
              {navItems.map((item) => {
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveNav(item.id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-full text-[12.5px] transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white/22 text-white font-semibold shadow-[0_6px_18px_rgba(0,0,0,0.22)] border border-white/25'
                        : 'text-white/75 hover:text-white hover:bg-white/10 font-medium border border-transparent'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        active ? 'bg-white text-slate-900 shadow-sm' : 'bg-white/10 text-white/75'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="truncate">{item.id}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-1.5 mt-0.5 border-t border-white/12 flex items-center justify-between px-1">
              <button
                type="button"
                onClick={() => videoUploadRef.current?.click()}
                title="Add Local Video"
                className="w-7 h-7 rounded-full bg-white/8 hover:bg-white/18 text-emerald-300 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => subUploadRef.current?.click()}
                title="Load Local Subtitles"
                className="w-7 h-7 rounded-full bg-white/8 hover:bg-white/18 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <Subtitles className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheaterMode((v) => !v)}
                title={theaterMode ? 'Standard Stage' : 'Theater Mode'}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  theaterMode ? 'bg-[#1ed760] text-slate-950' : 'bg-white/8 hover:bg-white/18 text-white/75 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onToggleFullscreen}
                title={isFullscreen ? 'Window' : 'Fullscreen'}
                className="w-7 h-7 rounded-full bg-white/8 hover:bg-white/18 text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </aside>
      ) : !isSplit ? (
      <aside
        className={`soundbeats-sidebar w-[228px] lg:w-[244px] shrink-0 flex flex-col justify-between p-5 h-full overflow-y-auto soundbeats-scroll transition-all duration-300 ${
          playerTheme === 'velvet-obsidian'
            ? 'bg-[#19202a]/70 border-r border-white/12'
            : playerTheme === 'emerald-pulse'
            ? 'bg-[#06181e]/75 border-r border-emerald-300/15'
            : ''
        }`}
      >
        <div>
          <div className="flex items-baseline justify-between mb-3.5 px-1 gap-2">
            <h1 className="font-display text-[20px] font-extrabold tracking-tight text-white leading-none whitespace-nowrap">
              CATALYST VIDEO
            </h1>
            <span className="text-[11px] font-medium text-emerald-200 whitespace-nowrap shrink-0">
              YT · Class
            </span>
          </div>

          {/* Live YouTube Video Search */}
          <div className="flex items-center gap-1.5 h-9 px-3 mb-5 rounded-full bg-white/15 hover:bg-white/20 focus-within:bg-white/25 border border-white/15 focus-within:border-white/40 transition-all">
            <Search className="w-3.5 h-3.5 text-white/65 shrink-0 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search YouTube..."
              aria-label="Search YouTube videos"
              className="flex-1 min-w-0 bg-transparent text-[12.5px] text-white placeholder:text-white/60 outline-none"
            />
            {isSearching && <Loader2 className="w-3.5 h-3.5 text-emerald-300 animate-spin shrink-0" />}
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear video search"
                className="w-5 h-5 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/15 shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Navigation */}
          <nav
            className={`space-y-1 mb-5 ${
              playerTheme === 'uploaded-glass'
                ? 'p-2 rounded-[20px] bg-white/[0.06] border border-white/12'
                : ''
            }`}
            aria-label="Video navigation"
          >
            {navItems.map((item) => {
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-[13.5px] transition-all whitespace-nowrap ${
                    playerTheme === 'uploaded-glass' ? 'rounded-full' : 'rounded-xl'
                  } ${
                    active
                      ? playerTheme === 'uploaded-glass'
                        ? 'bg-white/22 text-white font-semibold shadow-sm border border-white/25'
                        : 'bg-white/20 text-white font-semibold shadow-sm border border-white/15'
                      : 'text-white/75 hover:text-white hover:bg-white/10 font-medium'
                  }`}
                >
                  <span className={active ? 'text-white' : 'text-white/70'}>{item.icon}</span>
                  <span>{item.id}</span>
                </button>
              );
            })}
          </nav>

          {/* Local Media & Subtitles Actions */}
          <div className="space-y-1 pt-2 border-t border-white/12">
            <button
              type="button"
              onClick={() => videoUploadRef.current?.click()}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium text-white/80 hover:text-white hover:bg-white/12 transition-all whitespace-nowrap"
            >
              <Upload className="w-4 h-4 text-emerald-300" />
              <span>Add Local Video</span>
            </button>
            <button
              type="button"
              onClick={() => subUploadRef.current?.click()}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium text-white/80 hover:text-white hover:bg-white/12 transition-all whitespace-nowrap"
            >
              <Subtitles className="w-4 h-4 text-emerald-300" />
              <span>Load Local Subtitles</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium text-white/75 hover:text-white hover:bg-white/10 transition-all whitespace-nowrap"
            >
              <Settings className="w-4 h-4 text-white/70" />
              <span>Settings</span>
            </button>
          </div>
        </div>

        {/* Bottom Actions + User */}
        <div className="pt-4 mt-3 border-t border-white/12 space-y-2.5">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setTheaterMode((v) => !v)}
              className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white/85 transition-colors"
            >
              <Film className="w-3.5 h-3.5" />
              <span>{theaterMode ? 'Standard' : 'Theater'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white/85 transition-colors"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isFullscreen ? 'Window' : 'Fullscreen'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 px-1">
            <img
              src={currentUser?.avatarUrl || ASSETS.avatarPopVocalist}
              alt={currentUser?.name || 'Catalyst User'}
              className="w-9 h-9 rounded-full object-cover border border-white/30 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-semibold text-white truncate">
                {currentUser?.name || 'Catalyst User'}
              </div>
              <div className="text-[10.5px] text-white/65 truncate">
                {activeCues.length > 0 ? `${activeCues.length} sub cues` : 'Video Studio'}
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>
      ) : null}

      {/* Column 2: Center Video Player Stage + Paste Link Bar + Video Library */}
      <main
        className={`soundbeats-center flex-1 min-w-0 flex flex-col justify-between p-4 lg:px-6 lg:pt-4 ${
          isUploadedGlass ? 'pb-2 overflow-visible bg-transparent' : 'pb-4 overflow-hidden'
        } gap-3 h-full transition-colors duration-300 ${
          playerTheme === 'velvet-obsidian'
            ? 'bg-[#1c232d]/78'
            : playerTheme === 'emerald-pulse'
            ? 'bg-[#071a21]/82'
            : ''
        }`}
      >
        {isUploadedGlass ? (
          <div className="space-y-2 shrink-0">
            {/* Uploaded Studio Top Header */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2 rounded-[22px] bg-white/[0.06] border border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
              <div className="flex items-center gap-2.5">
                <img
                  src={currentUser?.avatarUrl || ASSETS.avatarPopVocalist}
                  alt={currentUser?.name || 'Catalyst User'}
                  className="w-8 h-8 rounded-full object-cover border border-white/30"
                  referrerPolicy="no-referrer"
                />
                <div className="hidden sm:block leading-tight">
                  <div className="text-[12px] font-bold text-white truncate max-w-[120px]">
                    {currentUser?.name || 'Catalyst User'}
                  </div>
                  <div className="text-[10px] text-amber-300 flex items-center gap-1 font-medium">
                    <span>Pro User</span>
                    <Crown className="w-2.5 h-2.5" />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => subUploadRef.current?.click()}
                  className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/18 text-[10.5px] font-medium text-white/85 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Subtitles className="w-3 h-3 text-[#1ed760]" />
                  <span>+ Sub</span>
                </button>
              </div>

              {/* Centered Smoked Pill Search */}
              <div className="flex items-center gap-2 h-9 px-3.5 rounded-full bg-black/30 hover:bg-black/40 focus-within:bg-black/50 border border-white/14 focus-within:border-[#1ed760]/60 transition-all flex-1 max-w-[300px] min-w-[150px]">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search YouTube..."
                  aria-label="Search YouTube videos"
                  className="flex-1 min-w-0 bg-transparent text-[12px] text-white placeholder:text-white/55 outline-none"
                />
                {isSearching ? (
                  <Loader2 className="w-3.5 h-3.5 text-[#1ed760] animate-spin shrink-0" />
                ) : (
                  <Search className="w-3.5 h-3.5 text-white/70 shrink-0" />
                )}
              </div>

              {/* Right Theme Center + Subs Drawer + Hide Music + Settings */}
              <div className="flex items-center gap-1.5">
                {onChangePlayerTheme && (
                  <div
                    className="flex items-center gap-0.5 p-0.5 rounded-full bg-black/30 border border-white/12"
                    title="Video Theme Center"
                  >
                    <Palette className="w-3 h-3 text-[#1ed760] ml-1.5 mr-0.5 hidden sm:block" />
                    {(
                      [
                        { id: 'current-os', label: 'OS' },
                        { id: 'uploaded-glass', label: 'Uploaded' },
                        { id: 'velvet-obsidian', label: 'Velvet' },
                        { id: 'emerald-pulse', label: 'Emerald' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onChangePlayerTheme(t.id)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition-colors cursor-pointer ${
                          playerTheme === t.id
                            ? 'bg-[#1ed760] text-slate-950'
                            : 'text-white/70 hover:text-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                )}
                {!isSplit && (
                  <button
                    type="button"
                    onClick={() => setRightSubsDrawerOpen((v) => !v)}
                    title="Toggle Up Next & Subtitles Panel"
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                      rightSubsDrawerOpen
                        ? 'bg-[#1ed760] text-slate-950 font-semibold'
                        : 'bg-white/10 hover:bg-white/20 text-white/85'
                    }`}
                  >
                    <PanelRight className="w-3 h-3" />
                    <span className="hidden md:inline">Subs</span>
                  </button>
                )}
                {onToggleHideMusicPopup && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!hideMusicPopup && musicPlaying) onPauseMusic();
                      onToggleHideMusicPopup();
                    }}
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-medium transition-colors cursor-pointer ${
                      hideMusicPopup
                        ? 'bg-[#1ed760]/25 text-emerald-200 border border-[#1ed760]/40'
                        : 'bg-white/10 hover:bg-white/20 text-white/85'
                    }`}
                  >
                    {hideMusicPopup ? 'Show Music' : 'Hide Music'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenSettings}
                  aria-label="Open Theme Center & Settings"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/12 text-white/85 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Compact Smoked Link Resolver Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <form
                onSubmit={handlePlayPastedUrl}
                className="flex-1 min-w-[240px] flex items-center gap-2 h-9 px-3 rounded-full bg-black/28 border border-white/14 focus-within:border-[#1ed760]/60 transition-colors"
              >
                <Link2 className="w-3.5 h-3.5 text-[#1ed760] shrink-0" />
                <input
                  ref={pasteInputRef}
                  type="text"
                  value={pasteUrl}
                  onChange={(e) => setPasteUrl(e.target.value)}
                  placeholder="Paste YouTube, Telegram (t.me/...), Drive, or .mp4 link..."
                  aria-label="Paste video URL"
                  className="flex-1 min-w-0 bg-transparent text-[12px] text-white placeholder:text-white/50 outline-none"
                />
                {pasteUrl && (
                  <button
                    type="button"
                    onClick={() => setPasteUrl('')}
                    className="w-5 h-5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 flex items-center justify-center shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="submit"
                  disabled={resolvingUrl}
                  className="px-3 h-6 rounded-full bg-[#1ed760] hover:bg-[#4ade80] disabled:opacity-60 text-slate-950 text-[11px] font-bold transition-colors shrink-0 whitespace-nowrap flex items-center gap-1 cursor-pointer"
                >
                  {resolvingUrl && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{resolvingUrl ? 'Resolving...' : 'Play Link'}</span>
                </button>
              </form>

              {onToggleMusicPlay && (
                <button
                  type="button"
                  onClick={onToggleMusicPlay}
                  className={`h-9 px-3 rounded-full border text-[11px] font-semibold flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
                    musicPlaying
                      ? 'bg-sky-400/20 border-sky-300/45 text-sky-100'
                      : 'bg-white/8 hover:bg-white/15 border-white/14 text-white/80'
                  }`}
                >
                  {musicPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{musicPlaying ? 'Music On' : 'Music Off'}</span>
                </button>
              )}

              {onToggleSimultaneousAudio && (
                <button
                  type="button"
                  onClick={onToggleSimultaneousAudio}
                  className={`h-9 px-3 rounded-full border text-[11px] font-semibold transition-colors shrink-0 cursor-pointer ${
                    simultaneousAudio
                      ? 'bg-[#1ed760]/18 border-[#1ed760]/35 text-emerald-200'
                      : 'bg-white/8 border-white/14 text-white/65'
                  }`}
                >
                  Mix: {simultaneousAudio ? 'On' : 'Off'}
                </button>
              )}
            </div>
          </div>
        ) : (
        /* Top Paste Link Bar (YouTube / Google Drive / Direct Video URL) + Theme Toggle */
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <form
            onSubmit={handlePlayPastedUrl}
            className="flex-1 min-w-[260px] flex items-center gap-2 h-10 px-3 rounded-2xl bg-slate-950/45 border border-white/20 focus-within:border-emerald-300/70 transition-colors"
          >
            <Link2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <input
              ref={pasteInputRef}
              type="text"
              value={pasteUrl}
              onChange={(e) => setPasteUrl(e.target.value)}
              placeholder="Paste YouTube, Telegram (t.me/...), Drive, or .mp4/.webm link..."
              aria-label="Paste video URL"
              className="flex-1 min-w-0 bg-transparent text-[12.5px] text-white placeholder:text-white/55 outline-none"
            />
            {pasteUrl && (
              <button
                type="button"
                onClick={() => setPasteUrl('')}
                className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/20 text-white/80 flex items-center justify-center shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              disabled={resolvingUrl}
              className="px-3 h-7 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-emerald-950 text-[11.5px] font-bold transition-colors shrink-0 whitespace-nowrap flex items-center gap-1"
            >
              {resolvingUrl && <Loader2 className="w-3 h-3 animate-spin" />}
              <span>{resolvingUrl ? 'Resolving...' : 'Play Any Link'}</span>
            </button>
          </form>

          <button
            type="button"
            onClick={() => subUploadRef.current?.click()}
            className="h-10 px-3 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/18 text-[12px] font-semibold text-white flex items-center gap-1.5 transition-colors shrink-0 whitespace-nowrap"
          >
            <Subtitles className="w-4 h-4 text-emerald-300" />
            <span>+ Local Sub (.srt/.vtt)</span>
          </button>

          {onToggleHideMusicPopup && (
            <button
              type="button"
              onClick={() => {
                if (!hideMusicPopup && musicPlaying) {
                  onPauseMusic();
                }
                onToggleHideMusicPopup();
              }}
              title={
                hideMusicPopup
                  ? 'Show floating music player popup'
                  : 'Hide music popup & mute background music while watching video'
              }
              className={`h-10 px-3 rounded-2xl border text-[12px] font-semibold flex items-center gap-1.5 transition-colors shrink-0 whitespace-nowrap ${
                hideMusicPopup
                  ? 'bg-emerald-400/22 border-emerald-300/45 text-emerald-100'
                  : 'bg-white/12 hover:bg-white/20 border-white/18 text-white'
              }`}
            >
              <span>{hideMusicPopup ? 'Show Music' : 'Hide Music'}</span>
            </button>
          )}

          {onToggleMusicPlay && (
            <button
              type="button"
              onClick={onToggleMusicPlay}
              title={musicPlaying ? 'Pause background Music' : 'Resume background Music'}
              className={`h-10 px-3 rounded-2xl border text-[12px] font-semibold flex items-center gap-1.5 transition-colors shrink-0 whitespace-nowrap ${
                musicPlaying
                  ? 'bg-sky-400/22 border-sky-300/45 text-sky-100'
                  : 'bg-white/10 hover:bg-white/18 border-white/18 text-white/80'
              }`}
            >
              {musicPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{musicPlaying ? 'Music On' : 'Music Off'}</span>
            </button>
          )}

          {onToggleSimultaneousAudio && (
            <button
              type="button"
              onClick={onToggleSimultaneousAudio}
              title="Allow or block Music + Video playing together"
              className={`h-10 px-2.5 rounded-2xl border text-[11px] font-semibold transition-colors shrink-0 whitespace-nowrap ${
                simultaneousAudio
                  ? 'bg-emerald-400/18 border-emerald-300/35 text-emerald-200'
                  : 'bg-white/10 border-white/15 text-white/65'
              }`}
            >
              Mix: {simultaneousAudio ? 'On' : 'Off'}
            </button>
          )}

          {onChangePlayerTheme && (
            <div className="inline-flex items-center gap-0.5 p-1 rounded-full bg-black/25 border border-white/14 shrink-0" title="Video Theme Center">
              {(
                [
                  { id: 'current-os', label: 'OS' },
                  { id: 'uploaded-glass', label: 'Uploaded' },
                  { id: 'velvet-obsidian', label: 'Velvet' },
                  { id: 'emerald-pulse', label: 'Emerald' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangePlayerTheme(t.id)}
                  className={`px-2 py-1 rounded-full text-[10px] font-semibold transition-colors cursor-pointer ${
                    playerTheme === t.id
                      ? 'bg-[#1ed760] text-slate-950'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>
        )}

        {/* Main Scrollable Stage: Real Video Player + Video Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll pr-1 space-y-3.5">
          {/* Uploaded Glass 2-Column Top Spotlight Wrapper */}
          <div
            className={
              isUploadedGlass && !theaterMode && !isSplit
                ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch'
                : ''
            }
          >
          <div className={isUploadedGlass && !theaterMode && !isSplit ? 'lg:col-span-8 flex flex-col' : ''}>
          {/* Active 16:9 Playable Video Stage (supports subtitle drag-and-drop!) */}
          <div
            ref={stageContainerRef}
            onDragOver={(e) => {
              e.preventDefault();
              setSubDragOver(true);
            }}
            onDragLeave={() => setSubDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setSubDragOver(false);
              const file = e.dataTransfer.files?.[0];
              if (!file) return;
              if (/\.(srt|vtt|ass|ssa|sub)$/i.test(file.name)) {
                handleUploadSubtitleFile(file);
              } else if (file.type.startsWith('video/')) {
                handleUploadLocalVideos(e.dataTransfer.files);
              }
            }}
            className={`relative w-full rounded-[24px] overflow-hidden bg-black border shadow-2xl transition-all ${
              subDragOver ? 'border-[#1ed760] ring-2 ring-[#1ed760]/40' : 'border-white/20'
            } ${theaterMode ? 'aspect-[16/9]' : isUploadedGlass ? 'h-[265px] lg:h-[300px]' : 'h-[260px] lg:h-[315px]'}`}
          >
            {/* 1. YouTube Real Video Player: direct/proxied HTML5 <video> stream (zero Error 153/154 on Web & Extension) -> fallback to persistent enablejsapi=1 YouTube embed */}
            {activeVideo?.sourceKind === 'youtube' && resolvingYtStream && !extDirectVideoUrl && (
              <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950/90 text-white gap-2.5">
                <Loader2 className="w-8 h-8 text-emerald-300 animate-spin" />
                <div className="text-[12.5px] font-medium text-white/80">
                  Loading YouTube stream...
                </div>
              </div>
            )}
            {activeVideo?.sourceKind === 'youtube' && extDirectVideoUrl ? (
              <video
                ref={htmlVideoRef}
                key={`ext-yt-vid-${activeVideo.id}-${extDirectVideoUrl}`}
                src={extDirectVideoUrl}
                autoPlay
                playsInline
                controls
                onError={() => {
                  if (activeVideo.youtubeId) {
                    extTriedEmbedFallbackRef.current[activeVideo.youtubeId] = true;
                  }
                  setExtDirectVideoUrl(null);
                  setExtYtEmbedMode(true);
                  onShowToast('Switching to YouTube embedded video player...');
                }}
                onPlay={() => {
                  if (!simultaneousAudio) onPauseMusic();
                  setIsPlaying(true);
                }}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => {
                  e.currentTarget.volume = volume;
                  e.currentTarget.playbackRate = playbackRate;
                  if (e.currentTarget.duration > 0) {
                    setDuration(Math.round(e.currentTarget.duration));
                  }
                }}
                className="w-full h-full object-contain bg-black"
              />
            ) : activeVideo?.sourceKind === 'youtube' && !isOnline ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-950/92 via-teal-950/45 to-slate-950/92">
                <Video className="w-10 h-10 text-emerald-300/75 mb-3" />
                <div className="font-display text-[17px] font-bold text-white">
                  Offline Mode — YouTube Paused
                </div>
                <p className="text-[12.5px] text-white/65 max-w-md mt-1">
                  Online streams resume automatically when reconnected. Your local videos, docs, notes, and Zen Ring continue working smoothly offline.
                </p>
              </div>
            ) : activeVideo?.sourceKind === 'youtube' && (extYtEmbedMode || useDirectYtIframe) && activeVideo.youtubeId ? (
              <iframe
                ref={extYtIframeRef}
                key={`yt-direct-${activeVideo.youtubeId}-${ytEmbedMode}`}
                src={buildYouTubeEmbedUrl(activeVideo.youtubeId, {
                  host: ytEmbedMode === 'nocookie-clean' ? 'nocookie' : 'youtube',
                  autoplay: true,
                  enableJsApi: ytEmbedMode === 'youtube',
                  cleanMode: ytEmbedMode !== 'youtube',
                })}
                title={activeVideo.title}
                referrerPolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                onLoad={() => {
                  if (ytEmbedMode !== 'youtube') return;
                  ytEmbedConnectedRef.current = false;
                  sendYtEmbedListening(extYtIframeRef.current, 2);
                  window.setTimeout(() => {
                    sendYtEmbedListening(extYtIframeRef.current, 2);
                    postYtEmbedCommand(extYtIframeRef.current, 'setVolume', [Math.round(volumeRef.current * 100)]);
                    postYtEmbedCommand(extYtIframeRef.current, 'setPlaybackRate', [playbackRateRef.current]);
                    if (!isPlayingRef.current) {
                      postYtEmbedCommand(extYtIframeRef.current, 'pauseVideo');
                    }
                  }, 420);
                }}
                className="w-full h-full border-0 bg-black"
              />
            ) : null}

            {/* Empty Video Stage when no recent or local video is loaded */}
            {!activeVideo && (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-950/90 via-teal-950/50 to-slate-950/90">
                <Video className="w-10 h-10 text-emerald-300/80 mb-3" />
                <div className="font-display text-[17px] font-bold text-white">
                  No Recent Video Loaded
                </div>
                <p className="text-[12.5px] text-white/65 max-w-md mt-1 mb-4">
                  Search YouTube on the left, paste a YouTube / Google Drive link above, or drop a local video file (.mp4, .webm, .mov).
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => videoUploadRef.current?.click()}
                    className="px-4 py-2 rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[12px] font-bold transition-colors"
                  >
                    Open Local Video
                  </button>
                  <button
                    type="button"
                    onClick={() => pasteInputRef.current?.focus()}
                    className="px-4 py-2 rounded-full bg-white/14 hover:bg-white/22 text-white text-[12px] font-medium transition-colors"
                  >
                    Paste YT / Drive Link
                  </button>
                </div>
              </div>
            )}

            {/* 2. Google Drive, Telegram Embed Fallback, or Embedded Video Player */}
            {(activeVideo?.sourceKind === 'drive' ||
              activeVideo?.sourceKind === 'embed' ||
              (activeVideo?.sourceKind === 'telegram' && !activeVideo.videoUrl)) &&
              activeVideo.embedUrl &&
              (isOnline ? (
                <iframe
                  key={activeVideo.id}
                  src={activeVideo.embedUrl}
                  title={activeVideo.title}
                  allow="autoplay; fullscreen; encrypted-media"
                  allowFullScreen
                  className="w-full h-full border-0 bg-black"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-950/92 via-teal-950/45 to-slate-950/92">
                  <Video className="w-10 h-10 text-emerald-300/75 mb-3" />
                  <div className="font-display text-[17px] font-bold text-white">
                    Offline Mode — Embedded Stream Paused
                  </div>
                  <p className="text-[12.5px] text-white/65 max-w-md mt-1">
                    Connect to the internet to resume this stream, or open a local video file.
                  </p>
                </div>
              ))}

            {/* 3. Local File, Direct MP4/WebM, or Resolved Telegram Video Player */}
            {(activeVideo?.sourceKind === 'local' ||
              activeVideo?.sourceKind === 'direct' ||
              (activeVideo?.sourceKind === 'telegram' && Boolean(activeVideo.videoUrl))) &&
              activeVideo.videoUrl && (
                <video
                  ref={htmlVideoRef}
                  key={`${activeVideo.id}-${proxyTriedIds[activeVideo.id] ? 'proxy' : 'direct'}`}
                  src={
                    proxyTriedIds[activeVideo.id] &&
                    (activeVideo.sourceKind === 'direct' || activeVideo.sourceKind === 'telegram')
                      ? `/api/media/proxy?url=${encodeURIComponent(activeVideo.videoUrl)}`
                      : activeVideo.videoUrl
                  }
                  autoPlay
                  playsInline
                  controls
                  onError={() => {
                    if (
                      (activeVideo.sourceKind === 'direct' || activeVideo.sourceKind === 'telegram') &&
                      activeVideo.videoUrl &&
                      !proxyTriedIds[activeVideo.id]
                    ) {
                      setProxyTriedIds((prev) => ({ ...prev, [activeVideo.id]: true }));
                      onShowToast('Retrying stream through Catalyst proxy...');
                    } else if (activeVideo.sourceKind === 'telegram' && activeVideo.embedUrl) {
                      setVideos((prev) =>
                        prev.map((v) =>
                          v.id === activeVideo.id ? { ...v, videoUrl: undefined } : v
                        )
                      );
                      onShowToast('Switched to Telegram embed player');
                    } else {
                      onShowToast('Video stream could not play in browser — try another link or local file');
                    }
                  }}
                  onPlay={() => {
                    if (!simultaneousAudio) onPauseMusic();
                    setIsPlaying(true);
                  }}
                  onPause={() => setIsPlaying(false)}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  onLoadedMetadata={(e) => {
                    if (e.currentTarget.duration > 0) {
                      setDuration(Math.round(e.currentTarget.duration));
                    }
                  }}
                  className="w-full h-full object-contain bg-black"
                />
              )}

            {/* Live Synced Local / Auto Subtitle Overlay (Supports Transparent Mode!) */}
            {captionsEnabled && currentCue && (
              <div
                style={{
                  backgroundColor: transparentSubs
                    ? `rgba(2, 6, 23, ${Math.min(0.85, Math.max(0.05, subOpacityPct / 100)).toFixed(2)})`
                    : 'rgba(2, 6, 23, 0.84)',
                }}
                className={`pointer-events-none absolute bottom-11 left-1/2 -translate-x-1/2 z-20 max-w-[88%] px-3.5 py-1.5 rounded-xl backdrop-blur-md text-center shadow-xl ${
                  transparentSubs ? 'border border-white/25' : 'border border-white/15'
                }`}
              >
                <p
                  className={`font-semibold text-white leading-snug whitespace-pre-line drop-shadow-[0_2px_6px_rgba(0,0,0,0.92)] ${
                    subSize === 'sm'
                      ? 'text-[12px]'
                      : subSize === 'lg'
                      ? 'text-[17px]'
                      : 'text-[14.5px]'
                  }`}
                >
                  {currentCue.text}
                </p>
              </div>
            )}

            {subDragOver && (
              <div className="absolute inset-0 z-30 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-white">
                <Subtitles className="w-9 h-9 text-emerald-300 mb-2" />
                <div className="text-sm font-bold">Drop Video or Subtitle File (.srt / .vtt / .ass)</div>
              </div>
            )}
          </div>
          </div>

          {/* Right Spotlight Column (Verified Channel + Quick Saved Videos) on Uploaded Glass Concept */}
          {isUploadedGlass && !theaterMode && !isSplit && (
            <div className="lg:col-span-4 flex flex-col gap-3">
              {/* Verified Channel Spotlight Card */}
              <div className="relative rounded-[24px] overflow-hidden min-h-[155px] border border-white/18 bg-slate-900 shadow-[0_18px_46px_rgba(0,0,0,0.42)] p-4 flex flex-col justify-end">
                <img
                  src={activeVideo?.thumbnail || ASSETS.scenicValleyWallpaper}
                  alt={activeVideo?.channel || 'Verified Channel'}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = ASSETS.scenicValleyWallpaper;
                  }}
                  className="absolute inset-0 w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#08131f]/94 via-[#0f263e]/45 to-sky-400/10" />
                <div className="relative z-10 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-300 mb-0.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 fill-sky-400/20" />
                      <span>Verified Channel</span>
                    </div>
                    <div className="font-display text-[19px] font-extrabold text-white leading-tight truncate">
                      {activeVideo?.channel || 'Catalyst Video Studio'}
                    </div>
                    <div className="text-[11px] text-white/75 truncate mt-0.5">
                      {activeVideo ? `${activeVideo.views} · ${activeVideo.durationLabel}` : 'Ready to stream any link'}
                    </div>
                  </div>
                  {activeVideo && (
                    <button
                      type="button"
                      onClick={() => {
                        const ch = activeVideo.channel || 'Creator';
                        const isSub = Boolean(ytSocial.subscribedChannels[ch]);
                        setYtSocial((prev) => ({
                          ...prev,
                          subscribedChannels: { ...prev.subscribedChannels, [ch]: !isSub },
                        }));
                        onShowToast(!isSub ? `Subscribed to ${ch}` : `Unsubscribed from ${ch}`);
                      }}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors shrink-0 cursor-pointer ${
                        ytSocial.subscribedChannels[activeVideo.channel || 'Creator']
                          ? 'bg-[#1ed760] text-slate-950 border-[#1ed760]'
                          : 'bg-black/30 border-[#1ed760]/65 text-[#4ade80] hover:bg-[#1ed760]/15'
                      }`}
                    >
                      {ytSocial.subscribedChannels[activeVideo.channel || 'Creator'] ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>
              </div>

              {/* Compact Saved / Up Next Mini-List */}
              <div className="flex-1 min-h-[125px] rounded-[24px] bg-white/[0.06] border border-white/14 p-3.5 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-[14.5px] font-bold text-white">Saved &amp; Queue</h3>
                  <button
                    type="button"
                    onClick={() => setActiveNav('Saved')}
                    className="text-[11px] text-white/65 hover:text-white tabular-nums cursor-pointer"
                  >
                    {videos.filter((v) => v.bookmarked).length} Saved
                  </button>
                </div>
                <div className="space-y-1.5 overflow-y-auto max-h-[96px] soundbeats-scroll pr-1">
                  {videos.slice(0, 3).map((vid) => {
                    const isCurrent = vid.id === activeVideo?.id;
                    return (
                      <div
                        key={`ug-mini-${vid.id}`}
                        onClick={() => selectVideo(vid)}
                        className={`rounded-xl px-2 py-1.5 flex items-center gap-2.5 cursor-pointer transition-colors ${
                          isCurrent ? 'bg-white/16 border border-white/14' : 'hover:bg-white/10'
                        }`}
                      >
                        <img
                          src={vid.thumbnail}
                          alt={vid.title}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = ASSETS.scenicValleyWallpaper;
                          }}
                          className="w-10 h-7 rounded-lg object-cover shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0 flex-1">
                          <div className={`text-[11.5px] font-semibold truncate ${isCurrent ? 'text-[#4ade80]' : 'text-white'}`}>
                            {vid.title}
                          </div>
                          <div className="text-[10px] text-white/55 truncate">{vid.channel}</div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleBookmark(vid.id);
                          }}
                          aria-label="Bookmark video"
                          className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${vid.bookmarked ? 'text-[#1ed760] fill-[#1ed760]' : 'text-white/40'}`} />
                        </button>
                      </div>
                    );
                  })}
                  {videos.length === 0 && (
                    <div className="text-[11.5px] text-white/55 text-center py-4">
                      Paste a link or search above to populate your Video Studio.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          </div>

          {/* Active Video Metadata Strip */}
          {activeVideo && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-[17px] font-bold text-white truncate">
                  {activeVideo.title}
                </h2>
                <div className="flex items-center gap-2 text-[12px] text-white/70 mt-0.5">
                  <span>{activeVideo.channel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="uppercase">{activeVideo.sourceKind}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeVideo.views}</span>
                  {activeSubName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-300 truncate">{activeSubName}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="relative flex flex-wrap items-center gap-2 shrink-0">
                {activeVideo.sourceKind === 'youtube' && activeVideo.youtubeId && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        ytEmbedConnectedRef.current = false;
                        setExtYtEmbedMode(true);
                        setUseDirectYtIframe(true);
                        setExtDirectVideoUrl(null);
                        setYtEmbedMode((prev) =>
                          prev === 'youtube'
                            ? 'youtube-clean'
                            : prev === 'youtube-clean'
                            ? 'nocookie-clean'
                            : 'youtube'
                        );
                        onShowToast('Switched YouTube embed mode inside player');
                      }}
                      title="Toggle between clean embed and standard player if you see Error 152-4"
                      className="px-2.5 py-1.5 rounded-full bg-white/12 hover:bg-white/22 border border-white/18 text-white text-[11.5px] font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <RotateCw className="w-3 h-3 text-emerald-300" />
                      <span>Fix Embed ({ytEmbedMode === 'youtube' ? 'Std' : ytEmbedMode === 'youtube-clean' ? 'Clean' : 'Alt'})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void searchAndSwitchMirror(
                          activeVideo.id,
                          activeVideo.youtubeId!,
                          activeVideo.title
                        );
                      }}
                      title="Find another playable YouTube upload inside this tab"
                      className="px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white/90 text-[11.5px] font-medium transition-colors"
                    >
                      Switch Mirror
                    </button>
                  </>
                )}
                <div className="relative flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDownloadMenuOpen((v) => !v)}
                    className="px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/22 border border-white/18 text-white text-[12px] font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Download ({videoQuality})</span>
                    <ChevronDown className="w-3 h-3 opacity-75" />
                  </button>
                  {activeVideo.sourceKind === 'youtube' && activeVideo.youtubeId && (
                    <button
                      type="button"
                      onClick={() => openSsYoutubeServer(activeVideo.youtubeId!)}
                      title="Open direct ssyoutube.com download server in Catalyst Browser"
                      className="px-2.5 py-1.5 rounded-full bg-emerald-400/20 hover:bg-emerald-400/35 border border-emerald-300/40 text-emerald-200 text-[11.5px] font-semibold flex items-center gap-1 transition-colors"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>ssyoutube.com</span>
                    </button>
                  )}
                  {downloadMenuOpen && (
                    <div className="absolute right-0 bottom-10 z-30 w-52 rounded-2xl bg-slate-950/92 backdrop-blur-2xl border border-white/20 p-1.5 shadow-2xl space-y-0.5 text-[11.5px]">
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/50">
                        Select Video / Audio Quality
                      </div>
                      {(['360p', '480p', '720p', '1080p', 'Original', 'Audio M4A', 'Audio MP3'] as const).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => handleDownloadActiveVideo(q)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-xl flex items-center justify-between transition-colors ${
                            videoQuality === q
                              ? 'bg-emerald-400/20 text-emerald-200 font-semibold'
                              : 'text-white/85 hover:bg-white/12'
                          }`}
                        >
                          <span>{q}</span>
                          {videoQuality === q && <Check className="w-3 h-3" />}
                        </button>
                      ))}
                      {activeVideo.sourceKind === 'youtube' && activeVideo.youtubeId && (
                        <button
                          type="button"
                          onClick={() => {
                            setDownloadMenuOpen(false);
                            openSsYoutubeServer(activeVideo.youtubeId!);
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-xl bg-emerald-400/20 hover:bg-emerald-400/30 text-emerald-200 font-semibold flex items-center justify-between mt-1 border border-emerald-300/30"
                        >
                          <span>ssyoutube.com Server</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const isLiked = Boolean(ytSocial.likedIds[activeVideo.id]);
                    setYtSocial((prev) => ({
                      ...prev,
                      likedIds: { ...prev.likedIds, [activeVideo.id]: !isLiked },
                      likeCounts: {
                        ...prev.likeCounts,
                        [activeVideo.id]: Math.max(
                          0,
                          (prev.likeCounts[activeVideo.id] ?? 128) + (isLiked ? -1 : 1)
                        ),
                      },
                    }));
                    onShowToast(!isLiked ? 'Liked video' : 'Removed like');
                  }}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border flex items-center gap-1.5 transition-colors ${
                    ytSocial.likedIds[activeVideo.id]
                      ? 'bg-sky-400/25 border-sky-300/55 text-sky-200'
                      : 'bg-white/10 border-white/20 text-white/85 hover:bg-white/18'
                  }`}
                >
                  <ThumbsUp
                    className={`w-3.5 h-3.5 ${ytSocial.likedIds[activeVideo.id] ? 'fill-sky-300 text-sky-300' : ''}`}
                  />
                  <span className="tabular-nums">
                    {ytSocial.likeCounts[activeVideo.id] ?? 128}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const ch = activeVideo.channel || 'Creator';
                    const isSub = Boolean(ytSocial.subscribedChannels[ch]);
                    setYtSocial((prev) => ({
                      ...prev,
                      subscribedChannels: { ...prev.subscribedChannels, [ch]: !isSub },
                    }));
                    onShowToast(!isSub ? `Subscribed to ${ch}` : `Unsubscribed from ${ch}`);
                  }}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border flex items-center gap-1.5 transition-colors ${
                    ytSocial.subscribedChannels[activeVideo.channel || 'Creator']
                      ? 'bg-white text-slate-950 border-white'
                      : 'bg-rose-500/25 border-rose-400/50 text-rose-100 hover:bg-rose-500/35'
                  }`}
                >
                  {ytSocial.subscribedChannels[activeVideo.channel || 'Creator'] ? (
                    <UserCheck className="w-3.5 h-3.5" />
                  ) : (
                    <UserPlus className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {ytSocial.subscribedChannels[activeVideo.channel || 'Creator'] ? 'Subscribed' : 'Subscribe'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const shareUrl = activeVideo.youtubeId
                      ? `https://www.youtube.com/watch?v=${activeVideo.youtubeId}`
                      : activeVideo.videoUrl || window.location.href;
                    void navigator.clipboard?.writeText(shareUrl);
                    onShowToast('Video link copied to clipboard');
                  }}
                  title="Copy shareable video link"
                  className="px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/18 text-white/90 text-[12px] font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Share</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleBookmark(activeVideo.id)}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-medium border flex items-center gap-1.5 transition-colors ${
                    activeVideo.bookmarked
                      ? 'bg-emerald-400/20 border-emerald-300/50 text-emerald-200'
                      : 'bg-white/10 border-white/20 text-white/80 hover:bg-white/18'
                  }`}
                >
                  {activeVideo.bookmarked ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>{activeVideo.bookmarked ? 'Saved' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const el = stageContainerRef.current;
                    if (el?.requestFullscreen) el.requestFullscreen().catch(() => {});
                  }}
                  className="px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/22 text-white text-[12px] font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Stage Full</span>
                </button>
              </div>
            </div>
          )}

          {/* Class Videos Store Point OR Video Library / Search Results Grid */}
          {activeNav === 'Class Store' && !(searchQuery.trim().length >= 2 && ytSearchResults.length > 0) ? (
            <div className="space-y-3.5">
              <form
                onSubmit={handleSaveClassVideo}
                className="rounded-[20px] bg-white/10 border border-white/16 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-white">
                    <GraduationCap className="w-4 h-4 text-emerald-300" />
                    <span>Class Videos Link Store Point</span>
                  </div>
                  <span className="text-[11px] text-white/60 tabular-nums">
                    {classVideos.length} saved classes
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={classTitle}
                    onChange={(e) => setClassTitle(e.target.value)}
                    placeholder="Lecture title (e.g. Wave Optics #4)"
                    className="h-9 px-3 rounded-xl bg-slate-950/50 border border-white/15 text-[12px] text-white placeholder:text-white/45 outline-none focus:border-emerald-300"
                  />
                  <input
                    type="text"
                    value={classUrl}
                    onChange={(e) => setClassUrl(e.target.value)}
                    placeholder="Class URL (YouTube, Drive, Zoom, MP4)..."
                    className="h-9 px-3 rounded-xl bg-slate-950/50 border border-white/15 text-[12px] text-white placeholder:text-white/45 outline-none focus:border-emerald-300 sm:col-span-2"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={classSubject}
                    onChange={(e) => setClassSubject(e.target.value)}
                    aria-label="Class subject"
                    className="h-9 px-3 rounded-xl bg-slate-950/60 border border-white/15 text-[12px] text-white outline-none"
                  >
                    {['Physics', 'Chemistry', 'Biology', 'Math', 'Computer Science', 'Recorded Class', 'Other'].map((s) => (
                      <option key={s} value={s} className="bg-slate-900">
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={classNotes}
                    onChange={(e) => setClassNotes(e.target.value)}
                    placeholder="Optional notes or timestamp..."
                    className="flex-1 min-w-[160px] h-9 px-3 rounded-xl bg-slate-950/50 border border-white/15 text-[12px] text-white placeholder:text-white/45 outline-none"
                  />
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[12px] font-bold flex items-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Save Class Video</span>
                  </button>
                </div>
              </form>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 soundbeats-scroll">
                {['All', ...Array.from(new Set(classVideos.map((c) => c.subject)))].map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setClassFilterSubject(subj)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                      classFilterSubject === subj
                        ? 'bg-emerald-400 text-emerald-950'
                        : 'bg-white/10 text-white/80 hover:bg-white/18'
                    }`}
                  >
                    {subj}
                  </button>
                ))}
              </div>

              {classVideos.filter((c) => classFilterSubject === 'All' || c.subject === classFilterSubject).length === 0 ? (
                <div className="rounded-2xl bg-white/8 border border-white/12 p-6 text-center text-[12.5px] text-white/65">
                  Store your class lecture YouTube, Drive, or recording URLs here for permanent one-click playback.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {classVideos
                    .filter((c) => classFilterSubject === 'All' || c.subject === classFilterSubject)
                    .map((item) => {
                      const parsed = parseVideoUrl(item.url);
                      return (
                        <div
                          key={item.id}
                          className="rounded-2xl bg-white/10 hover:bg-white/14 border border-white/14 p-3 flex items-start gap-3 transition-colors"
                        >
                          <img
                            src={item.thumbnail || ASSETS.coverCoastalDrive}
                            alt={item.title}
                            className="w-20 h-14 rounded-xl object-cover shrink-0 bg-slate-900"
                            referrerPolicy="no-referrer"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-[10.5px] font-semibold text-emerald-300 uppercase tracking-wider">
                              {item.subject}
                            </div>
                            <div className="text-[13px] font-bold text-white truncate">{item.title}</div>
                            {item.notes && (
                              <div className="text-[11px] text-white/65 line-clamp-1 mt-0.5">{item.notes}</div>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5 mt-2">
                              <button
                                type="button"
                                onClick={() => handlePlayClassVideo(item)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-400 text-emerald-950 text-[11px] font-bold flex items-center gap-1"
                              >
                                <Play className="w-3 h-3 fill-current" />
                                <span>Play</span>
                              </button>
                              {parsed?.kind === 'youtube' && (
                                <button
                                  type="button"
                                  onClick={() => openSsYoutubeServer(parsed.youtubeId)}
                                  className="px-2 py-1 rounded-lg bg-white/12 hover:bg-white/22 text-white text-[11px] font-medium flex items-center gap-1"
                                >
                                  <Download className="w-3 h-3 text-emerald-300" />
                                  <span>Download</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(item.url).catch(() => {});
                                  onShowToast('Copied class video link');
                                }}
                                title="Copy Link"
                                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/75"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const next = await deleteClassVideo(item.id);
                                  setClassVideos(next);
                                  onShowToast('Removed class link');
                                }}
                                title="Remove Class Link"
                                className="p-1.5 rounded-lg bg-white/10 hover:bg-rose-500/30 text-white/70 hover:text-rose-200"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          ) : (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-0.5">
              <h3 className="font-display text-[14.5px] font-semibold text-white">
                {searchQuery.trim().length >= 2 && ytSearchResults.length > 0
                  ? `YouTube Results for "${searchQuery.trim()}"`
                  : selectedAuthor !== 'All'
                  ? `${selectedAuthor} · ${activeNav}`
                  : `${activeNav} Videos`}
              </h3>
              <div className="flex items-center gap-2">
                {activeNav === 'Home' && videos.length > 0 && !(searchQuery.trim().length >= 2 && ytSearchResults.length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setVideos([]);
                      setActiveVideoId(null);
                      onShowToast('Cleared Home video collection');
                    }}
                    className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-rose-500/30 text-[11px] font-medium text-white/80 hover:text-rose-100 transition-colors"
                  >
                    Clear Home
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => pasteInputRef.current?.focus()}
                  className="px-2.5 py-1 rounded-full bg-emerald-400/20 hover:bg-emerald-400/35 border border-emerald-300/35 text-emerald-200 text-[11px] font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Video</span>
                </button>
                {displayedList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const first = displayedList[0];
                      if (first) selectVideo(first);
                    }}
                    className="px-3 py-1 rounded-full bg-white text-slate-900 text-[11px] font-bold flex items-center gap-1 hover:scale-105 transition-transform"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Play All</span>
                  </button>
                )}
                <span className="text-[11.5px] text-white/60 tabular-nums">
                  {displayedList.length} videos
                </span>
              </div>
            </div>

            {uniqueAuthors.length > 0 && !(searchQuery.trim().length >= 2 && ytSearchResults.length > 0) && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-1 soundbeats-scroll">
                <button
                  type="button"
                  onClick={() => setSelectedAuthor('All')}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    selectedAuthor === 'All'
                      ? 'bg-emerald-400 text-emerald-950'
                      : 'bg-white/10 text-white/80 hover:bg-white/18'
                  }`}
                >
                  All Authors
                </button>
                {uniqueAuthors.map((author) => (
                  <button
                    key={author}
                    type="button"
                    onClick={() => setSelectedAuthor((prev) => (prev === author ? 'All' : author))}
                    className={`px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors ${
                      selectedAuthor === author
                        ? 'bg-white text-slate-900 font-semibold'
                        : 'bg-white/10 text-white/80 hover:bg-white/18'
                    }`}
                  >
                    {author}
                  </button>
                ))}
              </div>
            )}

            {displayedList.length === 0 ? (
              <div className="rounded-2xl bg-white/8 border border-white/12 p-5 text-center space-y-2">
                <p className="text-[13px] text-white/75">
                  {activeNav === 'Telegram'
                    ? 'Paste any public Telegram video link (t.me/channel/123) in the top bar or load a downloaded Telegram MP4/MKV file.'
                    : 'No videos in this collection yet. Search YouTube, paste a link (YouTube, Telegram, Drive), or add a local video.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => videoUploadRef.current?.click()}
                    className="px-3.5 py-1.5 rounded-full bg-emerald-400 text-emerald-950 text-[12px] font-bold"
                  >
                    Choose Local / Telegram File
                  </button>
                  <button
                    type="button"
                    onClick={() => subUploadRef.current?.click()}
                    className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[12px] font-medium"
                  >
                    Load Local Sub (.srt/.vtt)
                  </button>
                  <button
                    type="button"
                    onClick={() => pasteInputRef.current?.focus()}
                    className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[12px] font-medium"
                  >
                    Paste Telegram / YT Link
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {displayedList.map((vid) => {
                  const isCurrent = vid.id === activeVideo?.id;
                  const isInCollection = videos.some((v) => v.id === vid.id);
                  return (
                    <div
                      key={vid.id}
                      onClick={() => selectVideo(vid)}
                      className={`group rounded-2xl p-2 border cursor-pointer transition-all ${
                        isCurrent
                          ? 'bg-white/18 border-emerald-300/50 shadow-md'
                          : 'bg-white/8 hover:bg-white/14 border-white/10'
                      }`}
                    >
                      <div className="relative aspect-video rounded-xl overflow-hidden mb-2 bg-slate-900">
                        <img
                          src={vid.thumbnail}
                          alt={vid.title}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = ASSETS.scenicValleyWallpaper;
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {!isInCollection ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddToCollection(vid);
                              }}
                              title="Add to Home Video collection"
                              className="w-7 h-7 rounded-full bg-emerald-400 text-emerald-950 flex items-center justify-center shadow"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveVideo(vid.id);
                              }}
                              title="Remove from Home collection"
                              className="w-7 h-7 rounded-full bg-slate-950/80 hover:bg-rose-500 text-white flex items-center justify-center shadow"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-mono text-white tabular-nums">
                          {vid.durationLabel}
                        </div>
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                          <div className="w-9 h-9 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg">
                            <Play className="w-4 h-4 fill-current ml-0.5" />
                          </div>
                        </div>
                      </div>
                      <div
                        className={`text-[12.5px] font-semibold line-clamp-1 ${
                          isCurrent ? 'text-[#6EE7B7]' : 'text-white'
                        }`}
                      >
                        {vid.title}
                      </div>
                      <div className="text-[11px] text-white/60 truncate mt-0.5">
                        {vid.channel} · {vid.views}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          )}
        </div>

        {/* Bottom Frosted Transport Capsule + Floating Category Capsule on Uploaded Glass */}
        <footer
          className={
            isUploadedGlass
              ? 'relative z-20 shrink-0 flex flex-col gap-2 pt-1'
              : 'soundbeats-dock rounded-[20px] px-5 pt-3 pb-2.5 shrink-0 flex flex-col gap-2'
          }
        >
          <div
            className={
              isUploadedGlass
                ? 'rounded-[20px] bg-white/[0.06] border border-white/12 px-4 py-2 flex flex-col gap-1.5'
                : 'flex flex-col gap-2'
            }
          >
          <div className="flex items-center justify-between gap-3">
            {/* Left: Captions + Speed */}
            <div className="flex items-center gap-2 min-w-[155px]">
              <button
                type="button"
                onClick={() => setCaptionsEnabled((v) => !v)}
                aria-label="Toggle Subtitles"
                className={`px-2.5 h-8 rounded-full flex items-center gap-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer ${
                  captionsEnabled
                    ? 'bg-[#1ed760]/22 text-[#4ade80] border border-[#1ed760]/45'
                    : 'bg-white/10 text-white/70 hover:text-white'
                }`}
              >
                <Captions className="w-4 h-4" />
                <span>CC</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const rates = [0.75, 1, 1.25, 1.5, 2];
                  const next = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
                  setPlaybackRate(next);
                  onShowToast(`Playback speed: ${next}x`);
                }}
                className="px-2.5 h-8 rounded-full bg-white/10 hover:bg-white/20 text-[11.5px] font-mono text-white/85 transition-colors tabular-nums cursor-pointer"
              >
                {playbackRate}x
              </button>

              <button
                type="button"
                onClick={() => setSubSize((s) => (s === 'sm' ? 'md' : s === 'md' ? 'lg' : 'sm'))}
                title="Cycle subtitle size"
                className="px-2 h-8 rounded-full bg-white/10 hover:bg-white/20 text-[11px] text-white/80 hidden sm:flex items-center cursor-pointer"
              >
                A{subSize === 'sm' ? '-' : subSize === 'lg' ? '+' : ''}
              </button>
            </div>

            {/* Center Video Transport */}
            <div className="flex items-center gap-2.5 lg:gap-3.5">
              <button
                type="button"
                onClick={handlePrevVideo}
                aria-label="Previous Video"
                className="w-9 h-9 rounded-full flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>
              <button
                type="button"
                onClick={() => handleSeek(currentTime - 10)}
                aria-label="Rewind 10 seconds"
                className="w-8 h-8 rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'Pause Video' : 'Play Video'}
                className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-transform cursor-pointer ${
                  isUploadedGlass
                    ? 'bg-[#1ed760] text-slate-950 shadow-[0_0_24px_rgba(30,215,96,0.55)]'
                    : 'bg-white text-slate-900'
                }`}
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => handleSeek(currentTime + 10)}
                aria-label="Forward 10 seconds"
                className="w-8 h-8 rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextVideo}
                aria-label="Next Video"
                className="w-9 h-9 rounded-full flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>
            </div>

            {/* Right: Volume + Standby */}
            <div className="flex items-center gap-2 min-w-[140px] justify-end">
              <button
                type="button"
                onClick={() => setVolume(volume > 0 ? 0 : 0.8)}
                aria-label="Mute or unmute"
                className="text-white/75 hover:text-white cursor-pointer"
              >
                <Volume1 className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(volume * 100)}
                onChange={(e) => setVolume(Number(e.target.value) / 100)}
                aria-label="Video Volume"
                className={`w-20 cursor-pointer h-1.5 rounded-full bg-white/25 ${
                  isUploadedGlass ? 'accent-[#1ed760]' : 'accent-white'
                }`}
              />
              <Volume2 className="w-4 h-4 text-white/75 shrink-0" />
            </div>
          </div>

          <ElasticScrubber
            currentTime={currentTime}
            duration={duration}
            onSeek={handleSeek}
            leftLabel={fmtSec(currentTime)}
            rightLabel={fmtSec(duration)}
          />
          </div>

          {isUploadedGlass && (
            <div className="flex justify-center">
              <div className="lg:-mb-6 inline-flex items-center gap-1 p-1.5 rounded-full bg-[#242c35]/88 backdrop-blur-2xl border border-white/22 shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
                {navItems.map((item) => {
                  const active = activeNav === item.id;
                  return (
                    <button
                      key={`ug-bot-${item.id}`}
                      type="button"
                      onClick={() => setActiveNav(item.id)}
                      className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#1ed760] text-slate-950 shadow-[0_0_20px_rgba(30,215,96,0.52)] font-bold'
                          : 'text-white/80 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {item.id}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </footer>
      </main>

      {/* Column 3: Right Video Queue + Mint-Green Synced Subtitles Card */}
      {!isSplit && (!isUploadedGlass || rightSubsDrawerOpen) && (
      <aside className="hidden lg:flex w-[275px] xl:w-[300px] shrink-0 flex-col gap-3.5 p-4 pl-3 h-full border-l border-white/12 bg-slate-900/10 overflow-hidden">
        {/* Up Next Queue */}
        <div className="shrink-0">
          <div className="flex items-center justify-between mb-2 px-0.5">
            <h3 className="font-display text-[16px] font-semibold text-white">Up Next</h3>
            <button
              type="button"
              onClick={() => videoUploadRef.current?.click()}
              className="text-[11px] text-emerald-300 hover:text-emerald-200 transition-colors"
            >
              + Video File
            </button>
          </div>
          <div className="space-y-1.5 max-h-[210px] overflow-y-auto soundbeats-scroll pr-1">
            {videos.length === 0 ? (
              <div className="rounded-xl bg-white/6 border border-white/10 p-3 text-[11.5px] text-white/60 text-center">
                Your watched YouTube, Drive, and local videos appear here.
              </div>
            ) : (
              videos.slice(0, 6).map((vid) => {
                const isCurrent = vid.id === activeVideo?.id;
              return (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => selectVideo(vid)}
                  className={`w-full flex items-center gap-2.5 p-1.5 rounded-xl text-left transition-colors ${
                    isCurrent ? 'bg-white/18' : 'hover:bg-white/10'
                  }`}
                >
                  <img
                    src={vid.thumbnail}
                    alt={vid.title}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = ASSETS.scenicValleyWallpaper;
                    }}
                    className="w-12 h-8 rounded-lg object-cover shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-[12px] font-semibold truncate ${
                        isCurrent ? 'text-emerald-300' : 'text-white'
                      }`}
                    >
                      {vid.title}
                    </div>
                    <div className="text-[10.5px] text-white/60 truncate">
                      {vid.channel} · {vid.durationLabel}
                    </div>
                  </div>
                </button>
              );
            }))}
          </div>
        </div>

        {/* Transparent Glass / Signature Mint Synced Subtitles Card */}
        <div
          style={
            transparentSubs
              ? {
                  backgroundColor: `rgba(8, 15, 28, ${Math.min(0.84, Math.max(0.06, subOpacityPct / 100)).toFixed(2)})`,
                }
              : undefined
          }
          className={`${
            transparentSubs
              ? 'backdrop-blur-2xl border border-white/20 shadow-[0_14px_38px_rgba(0,0,0,0.3)]'
              : 'soundbeats-lyrics-card'
          } flex-1 min-h-0 rounded-[22px] p-4 flex flex-col overflow-hidden transition-colors`}
        >
          <div className="flex items-center justify-between gap-1.5 mb-2 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Subtitles className={`w-4 h-4 shrink-0 ${transparentSubs ? 'text-emerald-300' : 'text-emerald-950'}`} />
              <span className={`font-display text-[15px] font-bold truncate ${transparentSubs ? 'text-white' : 'text-emerald-950'}`}>
                Subtitles
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const next = !transparentSubs;
                  setLocalTransparentSubs(next);
                  onChangeSubPrefs?.({ subtitleTransparent: next });
                }}
                title={transparentSubs ? 'Transparent Glass On (Click for Mint)' : 'Solid Mint (Click for Transparent)'}
                className={`p-1 rounded-full transition-colors ${
                  transparentSubs
                    ? 'bg-emerald-400/25 text-emerald-200 hover:bg-emerald-400/40'
                    : 'bg-emerald-950/15 text-emerald-950 hover:bg-emerald-950/25'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
              </button>
              {activeVideo?.youtubeId ? (
                <button
                  type="button"
                  onClick={() => activeVideo && void fetchYoutubeAutoCaptions(activeVideo, true)}
                  disabled={fetchingAutoCc}
                  title="Auto-load captions from YouTube video"
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 transition-colors ${
                    transparentSubs
                      ? 'bg-sky-400/25 hover:bg-sky-400/40 text-sky-100'
                      : 'bg-emerald-950/20 hover:bg-emerald-950/30 text-emerald-950'
                  }`}
                >
                  {fetchingAutoCc ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <Captions className="w-2.5 h-2.5" />}
                  <span>Auto CC</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={toggleLiveSpeechCaptions}
                  title="Generate live automatic captions"
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 transition-colors ${
                    liveSpeechCcActive
                      ? 'bg-rose-500 text-white'
                      : transparentSubs
                      ? 'bg-sky-400/25 text-sky-100 hover:bg-sky-400/40'
                      : 'bg-emerald-950/20 text-emerald-950'
                  }`}
                >
                  <Mic className="w-2.5 h-2.5" />
                  <span>{liveSpeechCcActive ? 'Live' : 'Auto CC'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => subUploadRef.current?.click()}
                className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold transition-colors ${
                  transparentSubs
                    ? 'bg-white/15 hover:bg-white/25 text-white'
                    : 'bg-emerald-950 text-emerald-100 hover:bg-emerald-900'
                }`}
              >
                + File
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 mb-2 text-[10px] shrink-0">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSubOffsetSec((v) => Number((v - 0.5).toFixed(1)))}
                title="Subtitle delay -0.5s"
                className={`px-1.5 py-0.5 rounded font-mono font-semibold ${
                  transparentSubs
                    ? 'bg-white/12 hover:bg-white/22 text-white'
                    : 'bg-emerald-950/15 hover:bg-emerald-950/25 text-emerald-950'
                }`}
              >
                -0.5s
              </button>
              <button
                type="button"
                onClick={() => setSubOffsetSec((v) => Number((v + 0.5).toFixed(1)))}
                title="Subtitle delay +0.5s"
                className={`px-1.5 py-0.5 rounded font-mono font-semibold ${
                  transparentSubs
                    ? 'bg-white/12 hover:bg-white/22 text-white'
                    : 'bg-emerald-950/15 hover:bg-emerald-950/25 text-emerald-950'
                }`}
              >
                +0.5s
              </button>
            </div>
            {transparentSubs && (
              <label className="flex items-center gap-1.5 text-white/75 flex-1 justify-end max-w-[130px]">
                <span className="font-mono shrink-0">{subOpacityPct}%</span>
                <input
                  type="range"
                  min={8}
                  max={82}
                  value={subOpacityPct}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setLocalSubOpacityPct(next);
                    onChangeSubPrefs?.({ subtitleOpacityPct: next });
                  }}
                  aria-label="Subtitle glass opacity"
                  className="w-16 accent-emerald-400 cursor-pointer"
                />
              </label>
            )}
          </div>

          {subOffsetSec !== 0 && (
            <div
              className={`text-[10.5px] font-mono mb-1.5 flex items-center justify-between ${
                transparentSubs ? 'text-white/75' : 'text-emerald-950/75'
              }`}
            >
              <span>Sync offset: {subOffsetSec > 0 ? `+${subOffsetSec}` : subOffsetSec}s</span>
              <button
                type="button"
                onClick={() => setSubOffsetSec(0)}
                className="underline hover:no-underline"
              >
                Reset
              </button>
            </div>
          )}

          <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-2 pr-1">
            {activeCues.length === 0 ? (
              <div
                className={`h-full flex flex-col items-center justify-center text-center px-2 gap-2.5 ${
                  transparentSubs ? 'text-white/80' : 'text-emerald-950/80'
                }`}
              >
                <Sparkles className={`w-6 h-6 ${transparentSubs ? 'text-emerald-300' : ''}`} />
                <p className="text-[12.5px] font-medium leading-snug">
                  {fetchingAutoCc
                    ? 'Fetching synced YouTube captions...'
                    : 'Auto-captions appear automatically when available, or drop a .srt / .vtt / .ass file.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {activeVideo?.youtubeId && (
                    <button
                      type="button"
                      onClick={() => activeVideo && void fetchYoutubeAutoCaptions(activeVideo, true)}
                      className="px-3 py-1.5 rounded-full bg-sky-400 text-slate-950 text-[11px] font-bold"
                    >
                      Load YT Auto CC
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => subUploadRef.current?.click()}
                    className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold ${
                      transparentSubs
                        ? 'bg-white/18 text-white hover:bg-white/28'
                        : 'bg-emerald-950 text-emerald-100'
                    }`}
                  >
                    Choose File
                  </button>
                </div>
              </div>
            ) : (
              activeCues.map((cue) => {
                const isActive = currentCue?.id === cue.id;
                return (
                  <button
                    key={cue.id}
                    ref={isActive ? activeCueRef : undefined}
                    type="button"
                    onClick={() => handleSeek(cue.start)}
                    className={`w-full text-left rounded-xl px-2.5 py-1.5 transition-all ${
                      isActive
                        ? transparentSubs
                          ? 'bg-emerald-400/22 text-emerald-200 font-bold shadow-sm border border-emerald-300/35'
                          : 'bg-emerald-950/20 text-emerald-950 font-bold shadow-sm'
                        : transparentSubs
                        ? 'text-white/75 hover:bg-white/10 hover:text-white'
                        : 'text-emerald-950/70 hover:bg-emerald-950/10 hover:text-emerald-950'
                    }`}
                  >
                    <div className="text-[10px] font-mono opacity-65 tabular-nums">
                      {fmtSec(cue.start)}
                    </div>
                    <div className="text-[13px] leading-snug">{cue.text}</div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </aside>
      )}
      </div>
    </div>
  );
};
