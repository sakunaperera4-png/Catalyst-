import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  Crown,
  Download,
  Eye,
  EyeOff,
  Heart,
  Mic,
  MoreHorizontal,
  Palette,
  PanelRight,
  Pause,
  PictureInPicture2,
  Play,
  Power,
  Repeat,
  Repeat1,
  Search,
  Settings,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Star,
  User,
  Video,
  Volume1,
  Volume2,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import {
  ASSETS,
  type EqPreset,
  type MoodTag,
  type MusicThemeId,
  type Track,
} from '../data/musicData';
import { searchYouTubeDirect } from '../utils/extensionYtClient';
import { ElasticScrubber } from './ElasticScrubber';
import { EqualizerPanel } from './EqualizerPanel';
import type { NavSection } from './Sidebar';
import { LibraryViews } from './views/LibraryViews';

export type RepeatMode = 'off' | 'all' | 'one';

interface MainStageProps {
  activeNav: NavSection;
  onSwitchNav: (nav: NavSection) => void;
  heroTitle: string;
  heroSubtitle: string;
  heroImage: string;
  following: boolean;
  onToggleFollow: () => void;
  notificationsOn: boolean;
  onToggleNotifications: () => void;
  onDownloadAll: () => void;
  onClearDownloads: () => void;
  allTracks: Track[];
  tracks: Track[];
  ytResults: Track[];
  isSearchingYt: boolean;
  activeTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  volume: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  downloadProgress: Record<string, number>;
  compactMode: boolean;
  offlineOnly: boolean;
  onToggleOfflineOnly: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchFocus: () => void;
  onVoiceSearch: () => void;
  onSelectTrack: (track: Track) => void;
  onAddToQueue: (track: Track) => void;
  onOpenPopup: (track: Track) => void;
  onStartShufflePlay: (pool: Track[]) => void;
  onTogglePlay: () => void;
  onStopPlayback: () => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleLike: (trackId: string) => void;
  onToggleFavourite: (trackId: string) => void;
  onDownloadTrack: (
    trackId: string,
    qualityLabel?: '128kbps' | '256kbps' | '320kbps' | 'WAV Lossless'
  ) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onOpenFloatingPopup: () => void;
  showYtVideoPreview: boolean;
  onToggleYtVideoPreview: () => void;
  hideMusicPopup?: boolean;
  onToggleHideMusicPopup?: () => void;
  onEnterStandby: () => void;
  onOpenShortcuts: () => void;
  onOpenInBrowser?: (url: string) => void;
  onUploadAudioFiles: (files: FileList) => void;
  customPlaylists: { name: string; trackIds: string[] }[];
  onOpenCreateList: () => void;
  recentHistory: Track[];
  sectionLabel: string;
  onPlayPool: (pool: Track[], label?: string) => void;
  onSelectArtist: (artistName: string, autoPlay?: boolean) => void;
  selectedArtistName: string;
  eqPreset: EqPreset;
  eqBands: number[];
  eqPreampDb: number;
  bassBoost: boolean;
  onSelectEq: (preset: EqPreset) => void;
  onChangeEqBand: (index: number, db: number) => void;
  onChangeEqPreamp: (db: number) => void;
  onToggleBassBoost: () => void;
  onResetEqFlat: () => void;
  musicTheme?: MusicThemeId;
  onChangeMusicTheme?: (theme: MusicThemeId) => void;
  currentUserName?: string;
  currentUserAvatar?: string;
  onOpenSettings?: () => void;
  rightPanelOpen?: boolean;
  onToggleRightPanel?: () => void;
}

function formatTime(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export const MainStage: React.FC<MainStageProps> = ({
  activeNav,
  onSwitchNav,
  heroTitle,
  heroSubtitle,
  heroImage,
  following,
  onToggleFollow,
  notificationsOn,
  onToggleNotifications,
  onDownloadAll,
  onClearDownloads,
  allTracks,
  tracks,
  ytResults,
  isSearchingYt,
  activeTrack,
  isPlaying,
  currentTime,
  volume,
  shuffle,
  repeatMode,
  downloadProgress,
  compactMode,
  offlineOnly,
  onToggleOfflineOnly,
  searchQuery,
  onSearchChange,
  onSearchFocus,
  onVoiceSearch,
  onSelectTrack,
  onAddToQueue,
  onOpenPopup,
  onStartShufflePlay,
  onTogglePlay,
  onStopPlayback,
  onNextTrack,
  onPrevTrack,
  onSeek,
  onVolumeChange,
  onToggleLike,
  onToggleFavourite,
  onDownloadTrack,
  onToggleShuffle,
  onCycleRepeat,
  onOpenFloatingPopup,
  showYtVideoPreview,
  onToggleYtVideoPreview,
  hideMusicPopup = false,
  onToggleHideMusicPopup,
  onEnterStandby,
  onOpenShortcuts,
  onOpenInBrowser,
  onUploadAudioFiles,
  customPlaylists,
  onOpenCreateList,
  recentHistory,
  sectionLabel,
  onPlayPool,
  onSelectArtist,
  selectedArtistName,
  eqPreset,
  eqBands,
  eqPreampDb,
  bassBoost,
  onSelectEq,
  onChangeEqBand,
  onChangeEqPreamp,
  onToggleBassBoost,
  onResetEqFlat,
  musicTheme = 'current-os',
  onChangeMusicTheme,
  currentUserName = 'Catalyst User',
  currentUserAvatar,
  onOpenSettings,
  rightPanelOpen = false,
  onToggleRightPanel,
}) => {
  const [openMenuTrackId, setOpenMenuTrackId] = useState<string | null>(null);
  const [downloadQualityMenuId, setDownloadQualityMenuId] = useState<string | null>(null);
  const [swipeTrackOffset, setSwipeTrackOffset] = useState<Record<string, number>>({});
  const [artistQuickQuery, setArtistQuickQuery] = useState('');
  const [searchingAuthor, setSearchingAuthor] = useState(false);
  const [eqOpen, setEqOpen] = useState(false);
  const [activeMoodFilter, setActiveMoodFilter] = useState<'All' | MoodTag>('All');
  const audioUploadRef = useRef<HTMLInputElement>(null);

  const uniqueAuthors = React.useMemo(() => {
    const map = new Map<string, { name: string; cover: string; tracks: Track[] }>();
    for (const t of [...allTracks, ...recentHistory, ...ytResults]) {
      const name = (t.artist || '').trim();
      if (!name) continue;
      const existing = map.get(name);
      if (existing) {
        if (!existing.tracks.some((x) => x.id === t.id)) {
          existing.tracks.push(t);
        }
      } else {
        map.set(name, { name, cover: t.cover, tracks: [t] });
      }
    }
    return Array.from(map.values());
  }, [allTracks, recentHistory, ytResults]);

  const handleQuickAuthorSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = artistQuickQuery.trim();
    if (!q) return;
    setSearchingAuthor(true);
    try {
      let items = await searchYouTubeDirect(q, 'music');
      if (items.length === 0 && window.location.protocol !== 'chrome-extension:') {
        try {
          const resp = await fetch(`/api/ytmusic/search?q=${encodeURIComponent(q)}`, {
            signal: AbortSignal.timeout(6500),
          });
          if (resp.ok) {
            const data = (await resp.json()) as { items?: typeof items };
            items = data.items || [];
          }
        } catch {
          // ignore
        }
      }
      if (items.length > 0) {
        const mapped: Track[] = items.map((item) => ({
          id: item.id,
          title: item.title,
          artist: item.artist || q,
          album: item.album,
          durationLabel: item.durationLabel,
          durationSec: item.durationSec,
          cover: item.cover,
          plays: item.plays,
          quality: 'YouTube Music',
          sizeMb: 4.5,
          auraColors: ['#2dd4bf', '#0ea5e9', '#1e293b'],
          bpm: 112,
          baseFreq: 440,
          liked: false,
          favourite: false,
          downloaded: false,
          savedOnHome: false,
          mood: 'Focus',
          year: 'YouTube',
          category: 'artist',
          youtubeId: item.youtubeId,
          lyrics: [],
        }));
        onPlayPool(mapped, items[0].artist || q);
        onSelectArtist(items[0].artist || q, false);
        setArtistQuickQuery('');
      } else {
        onSearchChange(q);
        onSearchFocus();
      }
    } finally {
      setSearchingAuthor(false);
    }
  };

  const swipeStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);
  const rowDragRef = useRef<{ id: string; startX: number } | null>(null);

  const handleSurfacePointerDown = (e: React.PointerEvent) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    longPressedRef.current = false;
  };

  const handleHeroPointerUp = (e: React.PointerEvent) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (dy > 65 && Math.abs(dx) < 55) {
      onOpenFloatingPopup();
      return;
    }
    if (Math.abs(dx) > 65 && Math.abs(dy) < 55) {
      if (dx < 0) onNextTrack();
      else onPrevTrack();
      return;
    }
    if (
      Math.abs(dx) < 10 &&
      Math.abs(dy) < 10 &&
      !(e.target as HTMLElement).closest('button')
    ) {
      onTogglePlay();
    }
  };

  const handleDockPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, input, [role="slider"]')) return;
    swipeStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    longPressedRef.current = false;

    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      onStopPlayback();
    }, 950);
  };

  const handleDockPointerUp = (e: React.PointerEvent) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (longPressedRef.current) {
      longPressedRef.current = false;
      swipeStartRef.current = null;
      return;
    }
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    if ((e.target as HTMLElement).closest('button, input, [role="slider"]')) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 65 && Math.abs(dy) < 50) {
      if (dx < 0) onNextTrack();
      else onPrevTrack();
      return;
    }
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      onTogglePlay();
    }
  };

  const isUploadedGlass = musicTheme === 'uploaded-glass';
  const stageSurfaceClass =
    isUploadedGlass
      ? 'bg-transparent'
      : musicTheme === 'velvet-obsidian'
      ? 'bg-[#1c232d]/78'
      : musicTheme === 'emerald-pulse'
      ? 'bg-[#071a21]/82'
      : '';

  const moods: ('All' | MoodTag)[] = ['All', 'Synthwave', 'Chill', 'Pop', 'Indie', 'Focus', 'Late Night'];

  return (
    <main
      className={`soundbeats-center flex-1 min-w-0 flex flex-col justify-between p-4 lg:px-6 lg:pt-4 ${
        isUploadedGlass ? 'pb-2' : 'pb-4'
      } gap-3 h-full transition-colors duration-300 ${
        isUploadedGlass ? 'overflow-visible' : 'overflow-hidden'
      } ${stageSurfaceClass}`}
    >
      {/* Top Frosted Music Studio Bar (User + Centered Search + Theme Center Switcher + Controls) */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2.5 shrink-0 ${
          isUploadedGlass
            ? 'px-4 py-2 rounded-[22px] bg-white/[0.06] border border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
            : 'px-3 py-2 rounded-[20px] bg-white/[0.06] border border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
        }`}
      >
        {/* Left: Profile Chip + Quick Actions */}
        <div className="flex items-center gap-2.5 text-[12px] text-white/75">
          <div className="flex items-center gap-2.5 pr-1">
            <img
              src={currentUserAvatar || ASSETS.avatarPopVocalist}
              alt={currentUserName}
              className={`rounded-full object-cover border border-white/30 ${
                isUploadedGlass ? 'w-8 h-8' : 'w-7 h-7'
              }`}
              referrerPolicy="no-referrer"
            />
            <div className="hidden sm:block leading-tight">
              <div className="text-[12px] font-bold text-white truncate max-w-[120px]">
                {currentUserName}
              </div>
              <div className="text-[10px] text-amber-300 flex items-center gap-1 font-medium">
                <span>Pro User</span>
                <Crown className="w-2.5 h-2.5" />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleOfflineOnly}
            className={`px-2.5 py-1 rounded-full text-[10.5px] font-medium transition-colors cursor-pointer ${
              offlineOnly
                ? 'bg-[#1ed760]/25 text-emerald-200 border border-emerald-300/35'
                : 'bg-white/10 text-white/75 hover:bg-white/18'
            }`}
          >
            {offlineOnly ? 'Offline On' : 'Offline'}
          </button>
          <button
            type="button"
            onClick={() => audioUploadRef.current?.click()}
            className="px-2.5 py-1 rounded-full text-[10.5px] font-medium bg-white/10 text-white/75 hover:bg-white/18 hover:text-white transition-colors cursor-pointer"
          >
            + Audio
          </button>
          <input
            ref={audioUploadRef}
            type="file"
            accept="audio/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadAudioFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
        </div>

        {/* Center: Compact Search Pill */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchFocus();
          }}
          className={`flex items-center gap-2 px-3.5 rounded-full bg-black/30 hover:bg-black/40 focus-within:bg-black/50 border border-white/14 focus-within:border-[#1ed760]/60 transition-all flex-1 min-w-[160px] ${
            isUploadedGlass ? 'h-9 max-w-[320px]' : 'h-8 max-w-[260px]'
          }`}
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search"
            aria-label="Music Studio Search"
            className="flex-1 min-w-0 bg-transparent text-[12px] text-white placeholder:text-white/55 outline-none"
          />
          <button
            type="button"
            onClick={onVoiceSearch}
            aria-label="Voice search"
            className="w-5 h-5 rounded-full flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
          >
            <Mic className="w-3 h-3" />
          </button>
          <Search className="w-3.5 h-3.5 text-white/70 shrink-0" />
        </form>

        {/* Right: Music Theme Center Selector + Queue Drawer + EQ + Video + Settings + Bell */}
        <div className="flex items-center gap-1.5">
          {onChangeMusicTheme && (
            <div
              className="flex items-center gap-0.5 p-0.5 rounded-full bg-black/30 border border-white/12"
              title="Music Theme Center"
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
                  onClick={() => onChangeMusicTheme(t.id)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition-colors cursor-pointer ${
                    musicTheme === t.id
                      ? 'bg-[#1ed760] text-slate-950'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {isUploadedGlass && onToggleRightPanel && (
            <button
              type="button"
              onClick={onToggleRightPanel}
              title="Toggle Queue & Lyrics Panel"
              className={`px-2.5 py-1 rounded-full text-[10.5px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                rightPanelOpen
                  ? 'bg-[#1ed760] text-slate-950 font-semibold'
                  : 'bg-white/10 hover:bg-white/20 text-white/85'
              }`}
            >
              <PanelRight className="w-3 h-3" />
              <span className="hidden md:inline">Lyrics</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setEqOpen((v) => !v)}
            className={`px-2 py-1 rounded-full text-[10.5px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
              eqOpen || eqPreset !== 'Casual Flat' || bassBoost
                ? 'bg-[#1ed760]/25 border border-[#1ed760]/50 text-emerald-200 font-semibold'
                : 'bg-white/10 hover:bg-white/20 text-white/85'
            }`}
            title="Open 8-Band Equalizer & Presets"
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span className="hidden md:inline">EQ</span>
          </button>
          {!isUploadedGlass && (
            <button
              type="button"
              onClick={onToggleYtVideoPreview}
              className={`px-2 py-1 rounded-full text-[10.5px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                showYtVideoPreview
                  ? 'bg-emerald-400 text-emerald-950 font-semibold'
                  : 'bg-white/10 hover:bg-white/20 text-white/85'
              }`}
            >
              <Video className="w-3 h-3" />
              <span className="hidden md:inline">Video</span>
            </button>
          )}
          {!isUploadedGlass && (
            <button
              type="button"
              onClick={onOpenShortcuts}
              className="hidden xl:inline-flex px-2 py-1 rounded-full text-[10.5px] font-medium bg-white/10 hover:bg-white/20 text-white/80 transition-colors whitespace-nowrap cursor-pointer"
            >
              Gestures
            </button>
          )}
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open OS & Theme Settings"
              title="Theme & System Settings"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/12 text-white/85 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleNotifications}
            aria-label="Toggle music notifications"
            title="Toggle notifications"
            className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              notificationsOn
                ? 'bg-[#1ed760]/25 text-emerald-200 border-[#1ed760]/45'
                : 'bg-white/10 hover:bg-white/20 border-white/12 text-white/80'
            }`}
          >
            {notificationsOn ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Distinct Interfaces per Sidebar Slot vs Concept Artist Showcase */}
      {activeNav !== 'Artist' ? (
        <LibraryViews
          activeNav={activeNav}
          tracks={allTracks}
          ytResults={ytResults}
          isSearchingYt={isSearchingYt}
          activeTrack={activeTrack}
          isPlaying={isPlaying}
          compactMode={compactMode}
          offlineOnly={offlineOnly}
          downloadProgress={downloadProgress}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          onSearchFocus={onSearchFocus}
          onVoiceSearch={onVoiceSearch}
          onSelectTrack={onSelectTrack}
          onAddToQueue={onAddToQueue}
          onOpenPopup={onOpenPopup}
          onTogglePlay={onTogglePlay}
          onToggleLike={onToggleLike}
          onToggleFavourite={onToggleFavourite}
          onDownloadTrack={onDownloadTrack}
          onDownloadAll={onDownloadAll}
          onClearDownloads={onClearDownloads}
          onStartShufflePlay={onStartShufflePlay}
          customPlaylists={customPlaylists}
          onOpenCreateList={onOpenCreateList}
          onUploadAudioClick={() => audioUploadRef.current?.click()}
          recentHistory={recentHistory}
          onSwitchNav={onSwitchNav}
          onPlayPool={onPlayPool}
          onSelectArtist={onSelectArtist}
          musicTheme={musicTheme}
          heroTitle={heroTitle}
          heroSubtitle={heroSubtitle}
          heroImage={heroImage}
          following={following}
          onToggleFollow={onToggleFollow}
          onNextTrack={onNextTrack}
          onPrevTrack={onPrevTrack}
          currentTime={currentTime}
          onSeek={onSeek}
          activeMoodFilter={activeMoodFilter}
          onChangeMoodFilter={setActiveMoodFilter}
        />
      ) : (
        <>
          {/* Exact Concept Image 1 Artist Showcase Banner */}
          <motion.section
            key={heroTitle}
            initial={{ opacity: 0.85, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28 }}
            onPointerDown={handleSurfacePointerDown}
            onPointerUp={handleHeroPointerUp}
            className="relative rounded-[20px] overflow-hidden shrink-0 h-[185px] lg:h-[205px] bg-slate-950 border border-white/15 shadow-lg cursor-pointer"
          >
            <img
              src={heroImage || ASSETS.heroArtistCyan}
              alt={heroTitle}
              className="absolute inset-0 w-full h-full object-cover object-right"
              referrerPolicy="no-referrer"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(6, 12, 18, 0.92) 0%, rgba(6, 12, 18, 0.68) 48%, rgba(6, 12, 18, 0.14) 100%)',
              }}
            />

            <div className="relative z-10 h-full flex flex-col justify-end p-5 lg:p-6">
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-white/90 mb-1">
                <CheckCircle2 className="w-4 h-4 text-sky-400 fill-sky-400/20" />
                <span>Verified Artist · YouTube Music</span>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display font-extrabold tracking-tight text-white leading-none text-[32px] lg:text-[38px]">
                    {heroTitle}
                  </h2>
                  <p className="text-[12.5px] text-white/75 mt-1.5 tabular-nums">{heroSubtitle}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onToggleFollow}
                    className={`px-4 py-1.5 rounded-full text-[12.5px] font-medium border transition-colors whitespace-nowrap ${
                      following
                        ? 'bg-white/18 border-white/50 text-white'
                        : 'bg-transparent border-white/35 text-white/85 hover:bg-white/10'
                    }`}
                  >
                    {following ? 'Following' : 'Follow'}
                  </button>

                  <button
                    type="button"
                    onClick={onToggleNotifications}
                    aria-label="Toggle artist notifications"
                    className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
                      notificationsOn
                        ? 'bg-emerald-300/25 border-emerald-300/50 text-emerald-200'
                        : 'bg-white/10 border-white/30 text-white/85 hover:bg-white/18'
                    }`}
                  >
                    {notificationsOn ? (
                      <BellRing className="w-4 h-4" />
                    ) : (
                      <Bell className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onDownloadAll}
                    title="Download all tracks offline"
                    aria-label="Download all tracks offline"
                    className="w-9 h-9 rounded-full border border-white/30 bg-white/10 hover:bg-white/20 text-white/90 flex items-center justify-center transition-colors"
                  >
                    <Download className="w-4 h-4" />
                  </button>

                  {tracks.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => onPlayPool(tracks, heroTitle)}
                        className="px-3.5 py-1.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[12px] font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Play Author</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartShufflePlay(tracks)}
                        aria-label="Shuffle artist tracks"
                        title="Shuffle artist tracks"
                        className="w-9 h-9 rounded-full border border-white/30 bg-white/10 hover:bg-white/20 text-white/90 flex items-center justify-center transition-colors"
                      >
                        <Shuffle className="w-4 h-4" />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={onTogglePlay}
                    aria-label={isPlaying ? 'Pause playback' : 'Start playback'}
                    className="w-10 h-10 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-transform"
                  >
                    {isPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </motion.section>

          {/* Interactive Authors / Artists Selector & Online YouTube Author Play Bar */}
          <div className="shrink-0 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto soundbeats-scroll flex-1 min-w-0 pb-0.5">
                <button
                  type="button"
                  onClick={() => onSelectArtist('Your Artists', false)}
                  className={`px-3 py-1 rounded-full text-[11.5px] font-semibold whitespace-nowrap transition-colors ${
                    selectedArtistName === 'Your Artists'
                      ? 'bg-emerald-400 text-emerald-950'
                      : 'bg-white/12 text-white/80 hover:bg-white/20'
                  }`}
                >
                  All Authors ({uniqueAuthors.length})
                </button>
                {uniqueAuthors.map((author) => {
                  const active = selectedArtistName.toLowerCase() === author.name.toLowerCase();
                  return (
                    <div
                      key={author.name}
                      className={`flex items-center gap-1 pl-1.5 pr-2 py-0.5 rounded-full border transition-colors shrink-0 ${
                        active
                          ? 'bg-white text-slate-900 border-white font-semibold'
                          : 'bg-white/10 hover:bg-white/18 text-white/85 border-white/12'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectArtist(author.name, false)}
                        className="flex items-center gap-1.5 text-[11.5px] whitespace-nowrap"
                      >
                        <img
                          src={author.cover}
                          alt={author.name}
                          className="w-4 h-4 rounded-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <span>{author.name}</span>
                        <span className="opacity-65 text-[10px]">({author.tracks.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectArtist(author.name, true)}
                        title={`Play ${author.name}`}
                        aria-label={`Play ${author.name}`}
                        className={`w-4 h-4 rounded-full flex items-center justify-center ${
                          active ? 'bg-slate-900 text-white' : 'bg-white/20 hover:bg-emerald-400 hover:text-emerald-950 text-white'
                        }`}
                      >
                        <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleQuickAuthorSearch}
                className="flex items-center gap-1.5 h-8 px-2.5 rounded-full bg-slate-950/45 border border-white/18 focus-within:border-emerald-300/60 shrink-0"
              >
                <User className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <input
                  type="text"
                  value={artistQuickQuery}
                  onChange={(e) => setArtistQuickQuery(e.target.value)}
                  placeholder="Play any Author on YT..."
                  className="w-36 sm:w-44 bg-transparent text-[11.5px] text-white placeholder:text-white/55 outline-none"
                />
                <button
                  type="submit"
                  disabled={searchingAuthor}
                  className="px-2 py-0.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[10.5px] font-bold flex items-center gap-1"
                >
                  <Search className="w-3 h-3" />
                  <span>{searchingAuthor ? '...' : 'Play'}</span>
                </button>
              </form>
            </div>
          </div>

          {/* Artist Track List Table */}
          <section
            aria-label="Track list"
            className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll pr-1 space-y-1"
          >
            {tracks.length === 0 ? (
              <div className="rounded-2xl bg-white/8 border border-white/12 p-6 text-center space-y-3 mt-2">
                <p className="text-[13.5px] font-medium text-white/80">
                  No local or recent tracks for this author yet.
                </p>
                <p className="text-[12px] text-white/60">
                  Use "Play any Author on YT" above or search YouTube Music to stream this author immediately.
                </p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={onSearchFocus}
                    className="px-4 py-1.5 rounded-full bg-emerald-400 text-emerald-950 text-[12px] font-bold"
                  >
                    Search YouTube Music
                  </button>
                  <button
                    type="button"
                    onClick={() => audioUploadRef.current?.click()}
                    className="px-4 py-1.5 rounded-full bg-white/14 hover:bg-white/22 text-white text-[12px] font-medium"
                  >
                    + Add Local Audio
                  </button>
                </div>
              </div>
            ) : tracks.map((track, idx) => {
              const isActive = track.id === activeTrack?.id;
              const pct = downloadProgress[track.id];
              const isDownloading = typeof pct === 'number' && pct > 0 && pct < 100;
              const dragX = swipeTrackOffset[track.id] || 0;

              return (
                <div
                  key={track.id}
                  onPointerDown={(e) => {
                    if ((e.target as HTMLElement).closest('button')) return;
                    rowDragRef.current = { id: track.id, startX: e.clientX };
                  }}
                  onPointerMove={(e) => {
                    if (!rowDragRef.current || rowDragRef.current.id !== track.id) return;
                    const dx = Math.max(0, Math.min(72, e.clientX - rowDragRef.current.startX));
                    if (dx > 8) {
                      setSwipeTrackOffset((prev) => ({ ...prev, [track.id]: dx }));
                    }
                  }}
                  onPointerUp={() => {
                    if (!rowDragRef.current || rowDragRef.current.id !== track.id) return;
                    const finalDx = swipeTrackOffset[track.id] || 0;
                    rowDragRef.current = null;
                    setSwipeTrackOffset((prev) => ({ ...prev, [track.id]: 0 }));
                    if (finalDx >= 48) {
                      onDownloadTrack(track.id);
                    }
                  }}
                  onClick={() => onSelectTrack(track)}
                  style={{
                    transform: dragX ? `translateX(${dragX}px)` : undefined,
                  }}
                  className={`relative grid grid-cols-[26px_44px_1.4fr_1fr_auto] items-center gap-3 px-3 rounded-2xl transition-all cursor-pointer select-none ${
                    compactMode ? 'py-1.5 min-h-[46px]' : 'py-2 min-h-[54px]'
                  } ${
                    isActive
                      ? 'bg-white/14 border border-white/15 shadow-sm'
                      : 'hover:bg-white/9 border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-center">
                    {isActive && isPlaying ? (
                      <div className="flex items-end gap-[2.5px] h-3.5" aria-label="Playing">
                        <span className="w-[3px] h-full bg-[#6EE7B7] rounded-full eq-bar-1" />
                        <span className="w-[3px] h-full bg-[#6EE7B7] rounded-full eq-bar-2" />
                        <span className="w-[3px] h-full bg-[#6EE7B7] rounded-full eq-bar-3" />
                      </div>
                    ) : (
                      <span
                        className={`text-[12.5px] tabular-nums font-medium ${
                          isActive ? 'text-[#6EE7B7]' : 'text-white/60'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    )}
                  </div>

                  <img
                    src={track.cover}
                    alt={track.title}
                    className="w-11 h-11 rounded-[10px] object-cover shadow-sm"
                    referrerPolicy="no-referrer"
                  />

                  <div className="min-w-0">
                    <div
                      className={`truncate font-semibold leading-tight text-[13.5px] ${
                        isActive ? 'text-[#6EE7B7]' : 'text-white'
                      }`}
                    >
                      {track.title}
                    </div>
                    <div className="text-[11px] text-white/60 truncate tabular-nums mt-0.5">
                      {track.plays} · {track.quality}
                    </div>
                  </div>

                  <div className="text-[12.5px] text-white/70 truncate text-center">
                    {track.album}
                  </div>

                  <div className="flex items-center gap-1.5 justify-end relative">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLike(track.id);
                      }}
                      title={track.liked ? 'Unlike song' : 'Like song'}
                      aria-label={`Like ${track.title}`}
                      className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/12 transition-colors"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          track.liked ? 'text-rose-400 fill-rose-400' : 'text-white/50'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavourite(track.id);
                      }}
                      title={track.favourite ? 'Remove from Favorites' : 'Pin to Favorites'}
                      aria-label={`Favourite ${track.title}`}
                      className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/12 transition-colors"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          track.favourite ? 'text-amber-300 fill-amber-300' : 'text-white/50'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDownloadQualityMenuId((prev) =>
                          prev === track.id ? null : track.id
                        );
                      }}
                      title={track.downloaded ? 'Download again / Choose quality' : 'Choose quality & Download'}
                      aria-label={`Download ${track.title}`}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                        track.downloaded
                          ? 'bg-emerald-400/20 text-[#6EE7B7]'
                          : 'text-white/60 hover:text-white hover:bg-white/12'
                      }`}
                    >
                      {track.downloaded ? (
                        <Check className="w-4 h-4 stroke-[2.5]" />
                      ) : isDownloading ? (
                        <svg className="w-5 h-5 -rotate-90" viewBox="0 0 24 24">
                          <circle
                            cx="12"
                            cy="12"
                            r="9"
                            stroke="rgba(255,255,255,0.22)"
                            strokeWidth="2.5"
                            fill="none"
                          />
                          <circle
                            cx="12"
                            cy="12"
                            r="9"
                            stroke="#6EE7B7"
                            strokeWidth="2.5"
                            fill="none"
                            strokeDasharray={56.5}
                            strokeDashoffset={56.5 - (56.5 * pct) / 100}
                            strokeLinecap="round"
                          />
                        </svg>
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {downloadQualityMenuId === track.id && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-8 top-9 z-40 w-48 rounded-2xl bg-white/[0.06] backdrop-blur-2xl border border-white/20 p-1.5 shadow-2xl text-[11.5px] space-y-0.5"
                      >
                        <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/50">
                          Save Quality
                        </div>
                        {(['128kbps', '256kbps', '320kbps', 'WAV Lossless'] as const).map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => {
                              onDownloadTrack(track.id, q);
                              setDownloadQualityMenuId(null);
                            }}
                            className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-white/14 text-white flex items-center justify-between"
                          >
                            <span>{q}</span>
                            <Download className="w-3 h-3 text-emerald-300" />
                          </button>
                        ))}
                        {track.youtubeId && onOpenInBrowser && (
                          <button
                            type="button"
                            onClick={() => {
                              onOpenInBrowser(`https://www.ssyoutube.com/watch?v=${track.youtubeId}`);
                              setDownloadQualityMenuId(null);
                            }}
                            className="w-full text-left px-2.5 py-1.5 rounded-xl bg-emerald-400/15 hover:bg-emerald-400/25 text-emerald-200 font-semibold flex items-center justify-between mt-1 border border-emerald-300/25"
                          >
                            <span>ssyoutube.com Server</span>
                            <Download className="w-3 h-3 text-emerald-300" />
                          </button>
                        )}
                      </div>
                    )}

                    <span className="text-[12px] text-white/70 tabular-nums w-9 text-right">
                      {track.durationLabel}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenuTrackId((prev) => (prev === track.id ? null : track.id));
                      }}
                      aria-label={`Track actions for ${track.title}`}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-white/55 hover:text-white hover:bg-white/12 transition-colors"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    {openMenuTrackId === track.id && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-0 top-9 z-30 w-44 rounded-2xl bg-white/[0.06] backdrop-blur-2xl border border-white/20 p-1.5 shadow-2xl text-[12px]"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectTrack(track);
                            setOpenMenuTrackId(null);
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/12 text-white"
                        >
                          Play on YouTube Music
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onToggleLike(track.id);
                            setOpenMenuTrackId(null);
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/12 text-white"
                        >
                          {track.liked ? 'Remove from Liked' : 'Add to Liked Songs'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDownloadTrack(track.id);
                            setOpenMenuTrackId(null);
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/12 text-white"
                        >
                          {track.downloaded ? 'Downloaded Offline' : 'Download Offline'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectTrack(track);
                            onOpenFloatingPopup();
                            setOpenMenuTrackId(null);
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/12 text-emerald-300"
                        >
                          Open Mini Popup
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        </>
      )}

      {/* Bottom Genre Capsule Selector (Matches Uploaded Music Studio Capsule) */}
      {(activeNav === 'Home' || activeNav === 'Discover') && (
        <div className="flex justify-center shrink-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/[0.08] border border-white/14 backdrop-blur-xl shadow-lg overflow-x-auto max-w-full">
            {moods.map((mood) => {
              const active = activeMoodFilter === mood;
              return (
                <button
                  key={mood}
                  type="button"
                  onClick={() => setActiveMoodFilter(mood)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all whitespace-nowrap ${
                    active
                      ? musicTheme === 'current-os'
                        ? 'bg-white text-slate-900 shadow'
                        : 'bg-[#22c55e] text-slate-950 shadow-[0_4px_14px_rgba(34,197,94,0.4)]'
                      : 'text-white/75 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {mood}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Integrated Bottom Frosted Transport Capsule OR Floating Genre Capsule on Uploaded Home */}
      {isUploadedGlass && activeNav === 'Home' ? (
        <footer className="relative z-20 shrink-0 flex flex-col items-center gap-1.5 pt-1">
          <div className="w-full flex items-center justify-between gap-3 px-2 text-[11px] text-white/65">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-label="Toggle Shuffle"
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  shuffle ? 'bg-[#1ed760]/20 text-[#4ade80]' : 'hover:bg-white/10 text-white/70'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onCycleRepeat}
                aria-label="Cycle Repeat"
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  repeatMode !== 'off' ? 'bg-[#1ed760]/20 text-[#4ade80]' : 'hover:bg-white/10 text-white/70'
                }`}
              >
                {repeatMode === 'one' ? <Repeat1 className="w-3.5 h-3.5" /> : <Repeat className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={onOpenFloatingPopup}
                title="Floating Desktop Mini-Player"
                className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 text-white/70 hover:text-white cursor-pointer"
              >
                <PictureInPicture2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onToggleYtVideoPreview}
                title="Show/Hide Music Video Frame"
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  showYtVideoPreview ? 'bg-[#1ed760]/20 text-[#4ade80]' : 'hover:bg-white/10 text-white/70'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onVolumeChange(volume > 0 ? 0 : 0.72)}
                aria-label="Mute or unmute"
                className="text-white/70 hover:text-white cursor-pointer"
              >
                <Volume1 className="w-3.5 h-3.5" />
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(volume * 100)}
                onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
                aria-label="Volume"
                className="w-20 accent-[#1ed760] cursor-pointer h-1 rounded-full bg-white/25"
              />
              <button
                type="button"
                onClick={onEnterStandby}
                title="Ambient Night Screensaver"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white/75 flex items-center justify-center cursor-pointer"
              >
                <Power className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="lg:-mb-6 inline-flex items-center gap-1 p-1.5 rounded-full bg-[#242c35]/88 backdrop-blur-2xl border border-white/22 shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
            {moods.slice(0, 5).map((m) => {
              const active = activeMoodFilter === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setActiveMoodFilter(m)}
                  className={`px-4 py-1.5 rounded-full text-[11.5px] font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#1ed760] text-slate-950 shadow-[0_0_20px_rgba(30,215,96,0.52)] font-bold'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </footer>
      ) : (
        <footer
          onPointerDown={handleDockPointerDown}
          onPointerUp={handleDockPointerUp}
          className="soundbeats-dock rounded-[20px] px-5 pt-3.5 pb-2.5 shrink-0 flex flex-col gap-2"
        >
          <div className="flex items-center justify-between gap-4">
            {/* Left Controls: Active Mini Info + Like + Popup + Download */}
            <div className="flex items-center gap-2 min-w-[140px] max-w-[210px]">
              <img
                src={activeTrack?.cover || ASSETS.coverNeonDusk}
                alt={activeTrack?.title || 'CATALYST MUSIC'}
                className="w-9 h-9 rounded-lg object-cover shrink-0 border border-white/15 hidden sm:block"
                referrerPolicy="no-referrer"
              />
              <div className="min-w-0 hidden md:block mr-1">
                <div className="text-[12px] font-semibold text-white truncate">
                  {activeTrack?.title || 'No Track Loaded'}
                </div>
                <div className="text-[10.5px] text-white/60 truncate">
                  {activeTrack?.artist || 'Search or + Local Audio'}
                </div>
              </div>

              <button
                type="button"
                onClick={() => activeTrack && onToggleLike(activeTrack.id)}
                disabled={!activeTrack}
                aria-label={activeTrack?.liked ? 'Unlike track' : 'Like track'}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors shrink-0 disabled:opacity-40"
              >
                <Heart
                  className={`w-[17px] h-[17px] transition-colors ${
                    activeTrack?.liked ? 'text-rose-500 fill-rose-500' : 'text-white/75'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={onOpenFloatingPopup}
                title="Floating Desktop Mini-Player"
                aria-label="Open Floating Mini-Player"
                className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              >
                <PictureInPicture2 className="w-[17px] h-[17px]" />
              </button>

              <button
                type="button"
                onClick={onToggleYtVideoPreview}
                title={showYtVideoPreview ? 'Hide YouTube Video Frame' : 'Show YouTube Music Video Frame'}
                aria-label="Toggle YouTube Music Video Frame"
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                  showYtVideoPreview
                    ? 'bg-emerald-400/25 text-[#6EE7B7]'
                    : 'text-white/75 hover:text-white hover:bg-white/10'
                }`}
              >
                <Video className="w-[17px] h-[17px]" />
              </button>

              {onToggleHideMusicPopup && (
                <button
                  type="button"
                  onClick={onToggleHideMusicPopup}
                  title={hideMusicPopup ? 'Show Corner Music Video Window' : 'Hide Corner Music Video Window'}
                  aria-label="Hide or show corner YouTube Music popup"
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                    hideMusicPopup
                      ? 'bg-sky-400/25 text-sky-200'
                      : 'text-white/75 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {hideMusicPopup ? (
                    <EyeOff className="w-[17px] h-[17px]" />
                  ) : (
                    <Eye className="w-[17px] h-[17px]" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setEqOpen(true)}
                title={`Equalizer (${eqPreset})`}
                aria-label="Open 8-Band Equalizer"
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                  eqOpen || eqPreset !== 'Casual Flat' || bassBoost
                    ? 'bg-emerald-400/25 text-[#6EE7B7]'
                    : 'text-white/75 hover:text-white hover:bg-white/10'
                }`}
              >
                <SlidersHorizontal className="w-[17px] h-[17px]" />
              </button>
            </div>

            {/* Center Transport Controls */}
            <div className="flex items-center gap-3 lg:gap-4">
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-label="Toggle Shuffle"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  shuffle ? 'text-[#6EE7B7]' : 'text-white/70 hover:text-white'
                }`}
              >
                <Shuffle className="w-[17px] h-[17px]" />
              </button>

              <button
                type="button"
                onClick={onPrevTrack}
                aria-label="Previous Track"
                className="w-10 h-10 rounded-full flex items-center justify-center text-white/90 hover:text-white hover:bg-white/10 active:scale-95 transition-all"
              >
                <SkipBack className="w-5 h-5 fill-current" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-transform ${
                  isUploadedGlass
                    ? 'bg-[#1ed760] text-slate-950 shadow-[0_0_24px_rgba(30,215,96,0.45)]'
                    : 'bg-white text-slate-900'
                }`}
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={onNextTrack}
                aria-label="Next Track"
                className="w-10 h-10 rounded-full flex items-center justify-center text-white/90 hover:text-white hover:bg-white/10 active:scale-95 transition-all"
              >
                <SkipForward className="w-5 h-5 fill-current" />
              </button>

              <button
                type="button"
                onClick={onCycleRepeat}
                aria-label="Cycle Repeat Mode"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  repeatMode !== 'off' ? 'text-[#6EE7B7]' : 'text-white/70 hover:text-white'
                }`}
              >
                {repeatMode === 'one' ? (
                  <Repeat1 className="w-[17px] h-[17px]" />
                ) : (
                  <Repeat className="w-[17px] h-[17px]" />
                )}
              </button>
            </div>

            {/* Right Controls: Volume Slider + Standby Power Toggle */}
            <div className="flex items-center gap-2 min-w-[145px] justify-end">
              <button
                type="button"
                onClick={() => onVolumeChange(volume > 0 ? 0 : 0.72)}
                aria-label="Mute or unmute"
                className="text-white/75 hover:text-white transition-colors"
              >
                <Volume1 className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(volume * 100)}
                onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
                aria-label="Volume"
                className="w-20 lg:w-24 accent-white cursor-pointer h-1.5 rounded-full bg-white/25"
              />
              <Volume2 className="w-4 h-4 text-white/75 shrink-0" />

              <button
                type="button"
                onClick={onEnterStandby}
                title="Ambient Night Screensaver"
                aria-label="Enter Ambient Standby"
                className="ml-1 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors"
              >
                <Power className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {isUploadedGlass && (
            <div className="flex items-center justify-center pt-1">
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#242c36]/80 backdrop-blur-xl border border-white/16 shadow-lg">
                {moods.slice(0, 5).map((m) => {
                  const active = activeMoodFilter === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setActiveMoodFilter(m)}
                      className={`px-3.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#1ed760] text-slate-950 shadow-[0_0_14px_rgba(30,215,96,0.45)]'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Elastic Progress Scrubber */}
          <ElasticScrubber
            currentTime={currentTime}
            duration={activeTrack?.durationSec || 0}
            onSeek={onSeek}
            leftLabel={formatTime(currentTime)}
            rightLabel={activeTrack?.durationLabel || '0:00'}
          />
        </footer>
      )}

      <AnimatePresence>
        {eqOpen && (
          <EqualizerPanel
            eqPreset={eqPreset}
            eqBands={eqBands}
            eqPreampDb={eqPreampDb}
            bassBoost={bassBoost}
            onSelectPreset={onSelectEq}
            onChangeBand={onChangeEqBand}
            onChangePreamp={onChangeEqPreamp}
            onToggleBassBoost={onToggleBassBoost}
            onResetFlat={onResetEqFlat}
            onClose={() => setEqOpen(false)}
          />
        )}
      </AnimatePresence>
    </main>
  );
};
