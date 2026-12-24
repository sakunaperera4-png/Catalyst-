import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Compass,
  Disc3,
  Download,
  Flame,
  HardDrive,
  Heart,
  ListMusic,
  ListPlus,
  Loader2,
  Maximize2,
  Mic,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  Radio,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  ASSETS,
  type AlbumCollection,
  type MoodTag,
  type MusicThemeId,
  type Track,
} from '../../data/musicData';
import type { NavSection } from '../Sidebar';

interface LibraryViewsProps {
  activeNav: NavSection;
  tracks: Track[];
  ytResults: Track[];
  isSearchingYt: boolean;
  activeTrack: Track | null;
  isPlaying: boolean;
  compactMode: boolean;
  offlineOnly: boolean;
  downloadProgress: Record<string, number>;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchFocus: () => void;
  onVoiceSearch: () => void;
  onSelectTrack: (track: Track) => void;
  onAddToQueue: (track: Track) => void;
  onOpenPopup: (track: Track) => void;
  onTogglePlay: () => void;
  onToggleLike: (trackId: string) => void;
  onToggleFavourite: (trackId: string) => void;
  onDownloadTrack: (trackId: string) => void;
  onDownloadAll: () => void;
  onClearDownloads: () => void;
  onStartShufflePlay: (pool: Track[]) => void;
  customPlaylists: { name: string; trackIds: string[] }[];
  onOpenCreateList: () => void;
  onUploadAudioClick: () => void;
  recentHistory: Track[];
  onSwitchNav: (nav: NavSection) => void;
  onPlayPool: (pool: Track[], label?: string) => void;
  onSelectArtist: (artistName: string, autoPlay?: boolean) => void;
  musicTheme?: MusicThemeId;
  heroTitle?: string;
  heroSubtitle?: string;
  heroImage?: string;
  following?: boolean;
  onToggleFollow?: () => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
  currentTime?: number;
  onSeek?: (sec: number) => void;
  activeMoodFilter?: 'All' | MoodTag;
  onChangeMoodFilter?: (m: 'All' | MoodTag) => void;
}

export const LibraryViews: React.FC<LibraryViewsProps> = ({
  activeNav,
  tracks,
  ytResults,
  isSearchingYt,
  activeTrack,
  isPlaying,
  compactMode,
  offlineOnly,
  downloadProgress,
  searchQuery,
  onSearchChange,
  onSearchFocus,
  onVoiceSearch,
  onSelectTrack,
  onAddToQueue,
  onOpenPopup,
  onTogglePlay,
  onToggleLike,
  onToggleFavourite,
  onDownloadTrack,
  onDownloadAll,
  onClearDownloads,
  onStartShufflePlay,
  customPlaylists,
  onOpenCreateList,
  onUploadAudioClick,
  recentHistory,
  onSwitchNav,
  onPlayPool,
  onSelectArtist,
  musicTheme = 'current-os',
  heroTitle,
  heroSubtitle,
  heroImage,
  following = false,
  onToggleFollow,
  onNextTrack,
  onPrevTrack,
  currentTime = 0,
  onSeek,
  activeMoodFilter,
  onChangeMoodFilter,
}) => {
  const [internalMood, setInternalMood] = useState<'All' | MoodTag>('All');
  const selectedMood = activeMoodFilter ?? internalMood;
  const setSelectedMood = (m: 'All' | MoodTag) => {
    setInternalMood(m);
    onChangeMoodFilter?.(m);
  };
  const [selectedAlbum, setSelectedAlbum] = useState<AlbumCollection | null>(null);
  const [radioBlend, setRadioBlend] = useState<'Familiar' | 'Balanced' | 'Discover'>('Balanced');
  const [songSort, setSongSort] = useState<'default' | 'title' | 'artist' | 'offline'>('default');
  const [likedFilter, setLikedFilter] = useState('');

  const moods: ('All' | MoodTag)[] = ['All', 'Synthwave', 'Chill', 'Pop', 'Indie', 'Focus', 'Late Night'];

  const savedHomeTracks = useMemo(
    () => tracks.filter((t) => t.savedOnHome || t.liked || t.downloaded),
    [tracks]
  );

  const inlineSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const localMatched = tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
    );
    const merged = [...ytResults];
    for (const item of localMatched) {
      if (!merged.some((m) => (m.youtubeId && m.youtubeId === item.youtubeId) || m.id === item.id)) {
        merged.push(item);
      }
    }
    return merged.slice(0, 8);
  }, [searchQuery, tracks, ytResults]);

  const likedTracks = useMemo(() => {
    const base = tracks.filter((t) => t.liked);
    if (!likedFilter.trim()) return base;
    const q = likedFilter.toLowerCase();
    return base.filter(
      (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
    );
  }, [tracks, likedFilter]);

  const favouriteTracks = useMemo(() => tracks.filter((t) => t.favourite || t.liked), [tracks]);
  const downloadedTracks = useMemo(() => tracks.filter((t) => t.downloaded), [tracks]);
  const totalCacheMb = useMemo(
    () => downloadedTracks.reduce((sum, t) => sum + t.sizeMb, 0),
    [downloadedTracks]
  );

  const sortedSongs = useMemo(() => {
    const base = offlineOnly ? tracks.filter((t) => t.downloaded) : [...tracks];
    if (songSort === 'title') return base.sort((a, b) => a.title.localeCompare(b.title));
    if (songSort === 'artist') return base.sort((a, b) => a.artist.localeCompare(b.artist));
    if (songSort === 'offline') return base.sort((a, b) => Number(b.downloaded) - Number(a.downloaded));
    return base;
  }, [tracks, offlineOnly, songSort]);

  const derivedAlbums = useMemo<AlbumCollection[]>(() => {
    const map = new Map<string, AlbumCollection>();
    for (const t of tracks) {
      const key = `${t.album}::${t.artist}`;
      const existing = map.get(key);
      if (existing) {
        existing.trackIds.push(t.id);
      } else {
        map.set(key, {
          id: `alb-${map.size + 1}`,
          title: t.album || t.title,
          artist: t.artist,
          year: t.year || 'Recent',
          cover: t.cover,
          genre: t.mood,
          trackIds: [t.id],
        });
      }
    }
    return Array.from(map.values());
  }, [tracks]);

  const renderPlayBadge = (track: Track) => {
    const active = track.id === activeTrack?.id;
    if (active && isPlaying) {
      return (
        <div className="flex items-end gap-[2px] h-3.5" aria-label="Playing">
          <span className="w-[3px] h-full bg-[#6EE7B7] rounded-full eq-bar-1" />
          <span className="w-[3px] h-full bg-[#6EE7B7] rounded-full eq-bar-2" />
          <span className="w-[3px] h-full bg-[#6EE7B7] rounded-full eq-bar-3" />
        </div>
      );
    }
    return <Play className="w-3.5 h-3.5 fill-current ml-0.5" />;
  };

  // 1. HOME VIEW — Uploaded Music Theme Center Studio + Live Search + Trending Now + Liked Songs + Recent Mix
  if (activeNav === 'Home') {
    const hasQuery = searchQuery.trim().length > 0;
    const isUploadedGlass = musicTheme === 'uploaded-glass';
    const isVelvet = musicTheme === 'velvet-obsidian';
    const isEmerald = musicTheme === 'emerald-pulse';
    const accentBgClass =
      isUploadedGlass || isVelvet || isEmerald ? 'bg-[#1ed760] text-slate-950' : 'bg-white text-slate-900';
    const accentBarStyle =
      musicTheme === 'current-os'
        ? { backgroundColor: 'var(--semii-accent, #6ee7b7)' }
        : { backgroundColor: '#1ed760' };

    const poolBase =
      recentHistory.length > 0
        ? recentHistory
        : savedHomeTracks.length > 0
        ? savedHomeTracks
        : tracks;
    const trendingPool =
      selectedMood === 'All'
        ? poolBase
        : poolBase.filter((t) => t.mood === selectedMood);

    const spotlightTrack = activeTrack || trendingPool[0] || tracks[0] || null;
    const spotlightProgress =
      spotlightTrack && spotlightTrack.durationSec > 0 && activeTrack?.id === spotlightTrack.id
        ? Math.min(100, Math.max(0, (currentTime / spotlightTrack.durationSec) * 100))
        : 32;
    const studioHeroTitle = spotlightTrack?.title || heroTitle || 'CATALYST MUSIC';
    const studioHeroArtist = spotlightTrack?.artist || heroSubtitle || 'Stream YouTube Music or Local Audio';
    const studioHeroImage = spotlightTrack?.cover || heroImage || ASSETS.heroArtistCyan;

    return (
      <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll pr-1 space-y-4">
        {/* Inline Live Search Results (Triggered from Top Center Bar or Home Search) */}
        {hasQuery && (
          <div className="rounded-[20px] bg-slate-950/55 border border-white/18 p-4 space-y-2.5 shadow-xl">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="text-[12.5px] font-semibold text-emerald-200 flex items-center gap-2">
                {isSearchingYt && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isSearchingYt
                  ? `Searching YouTube Music for "${searchQuery.trim()}"...`
                  : `${inlineSearchResults.length} results for "${searchQuery.trim()}"`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white/80"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={onSearchFocus}
                  className="text-[11.5px] font-medium text-white/85 hover:text-white flex items-center gap-1"
                >
                  <Maximize2 className="w-3 h-3" />
                  <span>Full Search</span>
                </button>
              </div>
            </div>

            {inlineSearchResults.length === 0 && !isSearchingYt ? (
              <div className="rounded-xl bg-white/6 border border-white/10 px-4 py-4 text-center text-[12.5px] text-white/65">
                No tracks matched "{searchQuery.trim()}". Try another title or artist.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {inlineSearchResults.map((track) => {
                  const isActive = track.id === activeTrack?.id;
                  return (
                    <div
                      key={track.id}
                      onClick={() => onSelectTrack(track)}
                      className={`rounded-xl p-2 border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-white/20 border-emerald-300/50'
                          : 'bg-slate-950/35 hover:bg-white/14 border-white/12'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={track.cover}
                          alt={track.title}
                          className="w-10 h-10 rounded-lg object-cover shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-[13px] font-semibold truncate ${
                              isActive ? 'text-[#6EE7B7]' : 'text-white'
                            }`}
                          >
                            {track.title}
                          </div>
                          <div className="text-[11px] text-white/65 truncate">
                            {track.artist} · {track.durationLabel}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTrack(track);
                          }}
                          title="Play Now"
                          className="w-7 h-7 rounded-full bg-white text-slate-900 flex items-center justify-center"
                        >
                          <Play className="w-3 h-3 fill-current ml-0.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenPopup(track);
                          }}
                          title="Mini Popup"
                          className="w-7 h-7 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center"
                        >
                          <PictureInPicture2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToQueue(track);
                          }}
                          title="Add to Queue"
                          className="w-7 h-7 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center"
                        >
                          <ListPlus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDownloadTrack(track.id);
                          }}
                          title="Download Offline"
                          className="w-7 h-7 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center"
                        >
                          {track.downloaded ? (
                            <Check className="w-3.5 h-3.5 text-emerald-300" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Uploaded Studio Reference Top Row: Now Playing Hero Card + Verified Artist Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Hero Playing Card (Left 8 cols) */}
          <div
            className={`lg:col-span-8 relative rounded-[24px] overflow-hidden min-h-[208px] flex flex-col justify-between p-5 lg:p-6 ${
              isUploadedGlass
                ? 'bg-[#171e26]/90 border border-white/14 shadow-[0_18px_46px_rgba(0,0,0,0.42)]'
                : 'border border-white/15 bg-slate-950 shadow-xl'
            }`}
          >
            <img
              src={studioHeroImage}
              alt={studioHeroTitle}
              style={
                isUploadedGlass
                  ? {
                      maskImage: 'linear-gradient(90deg, rgba(0,0,0,1) 24%, rgba(0,0,0,0.55) 52%, transparent 88%)',
                      WebkitMaskImage:
                        'linear-gradient(90deg, rgba(0,0,0,1) 24%, rgba(0,0,0,0.55) 52%, transparent 88%)',
                    }
                  : undefined
              }
              className={`absolute inset-y-0 left-0 h-full object-cover object-center ${
                isUploadedGlass ? 'w-[62%] opacity-90' : 'w-full opacity-80'
              }`}
              referrerPolicy="no-referrer"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: isUploadedGlass
                  ? 'linear-gradient(90deg, rgba(19,25,33,0.12) 0%, rgba(22,29,38,0.86) 44%, rgba(28,36,46,0.96) 100%)'
                  : 'linear-gradient(90deg, rgba(14,19,26,0.35) 0%, rgba(16,22,30,0.88) 42%, rgba(20,27,36,0.96) 100%)',
              }}
            />

            <div className="relative z-10 flex items-center justify-between gap-2 pl-[28%] sm:pl-[34%]">
              <div className="flex items-center gap-2">
                {onToggleFollow && (
                  <button
                    type="button"
                    onClick={onToggleFollow}
                    className={`px-3.5 py-0.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                      following
                        ? 'bg-[#1ed760]/20 border-[#1ed760]/70 text-[#4ade80]'
                        : 'bg-black/25 border-[#1ed760]/60 text-[#4ade80] hover:bg-[#1ed760]/15'
                    }`}
                  >
                    {following ? 'Following' : 'Follow'}
                  </button>
                )}
                {!isUploadedGlass && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-semibold text-white/75">
                    {spotlightTrack ? 'Now Playing' : 'Studio Ready'}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onStartShufflePlay(poolBase)}
                className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white text-[10.5px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Shuffle className="w-3 h-3" />
                <span className="hidden sm:inline">Shuffle Mix</span>
              </button>
            </div>

            <div className="relative z-10 mt-3 flex flex-col gap-3 pl-[28%] sm:pl-[34%]">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h2 className="font-display text-[26px] lg:text-[32px] font-extrabold text-white leading-none tracking-tight truncate max-w-full">
                  {studioHeroTitle}
                </h2>
                <p className="text-[12.5px] text-white/70 truncate font-medium">
                  by {studioHeroArtist}
                </p>
              </div>

              {/* Inline Reference Transport Controls */}
              <div className="flex items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onPrevTrack?.()}
                  aria-label="Previous"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white/85 hover:text-white hover:bg-white/12 transition-colors cursor-pointer"
                >
                  <SkipBack className="w-4 h-4 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (spotlightTrack && activeTrack?.id !== spotlightTrack.id) {
                      onSelectTrack(spotlightTrack);
                    } else {
                      onTogglePlay();
                    }
                  }}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  style={
                    isUploadedGlass || isVelvet || isEmerald
                      ? { backgroundColor: '#1ed760', boxShadow: '0 0 24px rgba(30,215,96,0.58)' }
                      : { backgroundColor: 'var(--semii-accent, #6ee7b7)', boxShadow: '0 0 20px rgba(110,231,183,0.45)' }
                  }
                  className="w-10 h-10 rounded-full text-slate-950 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                >
                  {isPlaying && activeTrack?.id === spotlightTrack?.id ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onNextTrack?.()}
                  aria-label="Next"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white/85 hover:text-white hover:bg-white/12 transition-colors cursor-pointer"
                >
                  <SkipForward className="w-4 h-4 fill-current" />
                </button>
              </div>

              {/* Inline Seek Bar */}
              <div
                onClick={(e) => {
                  if (!spotlightTrack || !onSeek || spotlightTrack.durationSec <= 0) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  onSeek(ratio * spotlightTrack.durationSec);
                }}
                className="relative h-1.5 rounded-full bg-white/20 cursor-pointer overflow-visible max-w-[280px]"
              >
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{ width: `${spotlightProgress}%`, ...accentBarStyle }}
                />
                <span
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white shadow-md"
                  style={{ left: `${spotlightProgress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Verified Artist Spotlight Card (Right 4 cols) */}
          <button
            type="button"
            onClick={() => {
              if (spotlightTrack?.artist) onSelectArtist(spotlightTrack.artist, false);
              else onSwitchNav('Artist');
            }}
            className="lg:col-span-4 relative rounded-[24px] overflow-hidden min-h-[208px] border border-white/18 bg-slate-900 text-left group shadow-[0_18px_46px_rgba(0,0,0,0.42)] cursor-pointer"
          >
            <img
              src={heroImage || spotlightTrack?.cover || ASSETS.avatarPopVocalist}
              alt={spotlightTrack?.artist || 'Verified Artist'}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08131f]/92 via-[#0f263e]/35 to-sky-400/10" />
            <div className="relative z-10 h-full p-5 flex flex-col justify-end">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-300 mb-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 fill-sky-400/20" />
                <span>Verified Account</span>
              </div>
              <div className="font-display text-[22px] font-extrabold text-white leading-tight truncate">
                {spotlightTrack?.artist || heroTitle || 'Catalyst Artist'}
              </div>
              <div className="text-[11.5px] text-white/75 mt-1 tabular-nums">
                {tracks.length > 0 ? `${tracks.length} Track${tracks.length === 1 ? '' : 's'} Ready` : 'Tap to explore artist'}
              </div>
            </div>
          </button>
        </div>

        {/* Uploaded Studio Reference Bottom Row: Trending Now + Liked Songs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* What's Hot · Trending Now (Left 7 cols) */}
          <div
            className={`lg:col-span-7 rounded-[24px] p-4 lg:p-5 space-y-3 ${
              isUploadedGlass
                ? 'bg-white/[0.05] border border-white/12'
                : 'bg-white/[0.06] border border-white/12'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[10.5px] font-semibold text-amber-300 flex items-center gap-1">
                  <Flame className="w-3 h-3" />
                  <span>What's Hot</span>
                </div>
                <h3 className="font-display text-[18px] font-bold text-white leading-tight">
                  Trending Now
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onSwitchNav('Discover')}
                className="px-3 py-1 rounded-full border border-[#1ed760]/60 text-[#4ade80] hover:bg-[#1ed760]/15 text-[11px] font-semibold transition-colors cursor-pointer"
              >
                Listen More ▸
              </button>
            </div>

            {trendingPool.length === 0 ? (
              <div className="rounded-2xl bg-black/25 border border-white/10 p-5 text-center space-y-2.5">
                <p className="text-[12.5px] text-white/70">
                  Search any song on YouTube Music above or upload your own audio files to fill Trending Now.
                </p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={onSearchFocus}
                    className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-bold ${accentBgClass}`}
                  >
                    Search YouTube Music
                  </button>
                  <button
                    type="button"
                    onClick={onUploadAudioClick}
                    className="px-3.5 py-1.5 rounded-full bg-white/12 hover:bg-white/20 text-white text-[11.5px] font-medium"
                  >
                    + Local Audio
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {trendingPool.slice(0, 5).map((track, idx) => {
                  const isActive = track.id === activeTrack?.id;
                  return (
                    <div
                      key={track.id}
                      onClick={() => (isActive ? onTogglePlay() : onSelectTrack(track))}
                      className={`group rounded-[18px] px-3.5 py-2.5 flex items-center gap-3 cursor-pointer border transition-all ${
                        isActive
                          ? 'bg-gradient-to-r from-white/[0.16] via-white/[0.1] to-white/[0.06] border-[#1ed760]/50 shadow-sm'
                          : isUploadedGlass
                          ? 'bg-gradient-to-r from-white/[0.09] via-white/[0.05] to-white/[0.03] hover:from-white/[0.14] hover:to-white/[0.08] border-white/[0.1]'
                          : 'bg-white/[0.04] hover:bg-white/12 border-transparent'
                      }`}
                    >
                      <span className="w-4 text-center text-[11.5px] font-bold text-white/55 tabular-nums">
                        {isActive && isPlaying ? '▶' : idx + 1}
                      </span>
                      <img
                        src={track.cover}
                        alt={track.title}
                        className="w-9 h-9 rounded-xl object-cover shrink-0 shadow-sm"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0 flex-1 grid grid-cols-1 sm:grid-cols-12 items-center gap-x-2">
                        <div
                          className={`sm:col-span-7 text-[13px] font-semibold truncate ${
                            isActive ? 'text-[#4ade80]' : 'text-white'
                          }`}
                        >
                          {track.title}
                        </div>
                        <div className="sm:col-span-5 text-[11.5px] text-white/60 truncate">
                          {track.artist}
                        </div>
                      </div>
                      <span className="text-[11.5px] text-white/65 tabular-nums hidden sm:inline">
                        {track.durationLabel}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleLike(track.id);
                        }}
                        aria-label="Like track"
                        className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            track.liked ? 'text-[#1ed760] fill-[#1ed760]' : 'text-white/45'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Liked Songs Column (Right 5 cols) */}
          <div
            className={`lg:col-span-5 rounded-[24px] p-4 lg:p-5 space-y-3 ${
              isUploadedGlass
                ? 'bg-white/[0.06] border border-white/14'
                : 'bg-white/[0.06] border border-white/12'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-[17px] font-bold text-white">Liked Songs</h3>
              <button
                type="button"
                onClick={() => onSwitchNav('Liked songs')}
                className="text-[11px] text-white/65 hover:text-white tabular-nums cursor-pointer"
              >
                You Liked {likedTracks.length} {likedTracks.length === 1 ? 'Song' : 'Songs'}
              </button>
            </div>

            {likedTracks.length === 0 ? (
              <div className="rounded-2xl bg-black/25 border border-white/10 p-5 text-center space-y-2">
                <Heart className="w-6 h-6 text-[#1ed760]/80 mx-auto" />
                <p className="text-[12px] text-white/70">
                  Tap the heart icon on any track to keep your favorites pinned right here.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {likedTracks.slice(0, 5).map((track) => {
                  const isActive = track.id === activeTrack?.id;
                  return (
                    <div
                      key={track.id}
                      onClick={() => onSelectTrack(track)}
                      className={`rounded-[14px] px-2.5 py-2 flex items-center gap-3 cursor-pointer transition-colors ${
                        isActive ? 'bg-white/16 border border-white/14' : 'hover:bg-white/10'
                      }`}
                    >
                      <img
                        src={track.cover}
                        alt={track.title}
                        className="w-9 h-9 rounded-xl object-cover shrink-0 shadow-sm"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[12.5px] font-semibold text-white truncate">
                          {track.title}
                        </div>
                        <div className="text-[11px] text-white/60 truncate">{track.artist}</div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleLike(track.id);
                        }}
                        aria-label="Unlike track"
                        className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
                      >
                        <Heart className="w-3.5 h-3.5 text-[#1ed760] fill-[#1ed760]" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Listen Again Albums from user's recent tracks */}
        {derivedAlbums.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2 px-0.5">
              <h3 className="font-display text-[15px] font-semibold text-white">
                Listen Again · Albums
              </h3>
              <button
                type="button"
                onClick={() => onSwitchNav('Albums')}
                className="text-[11.5px] text-white/65 hover:text-white transition-colors"
              >
                Explore albums
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {derivedAlbums.slice(0, 4).map((alb) => (
                <button
                  key={alb.id}
                  type="button"
                  onClick={() => {
                    const t = tracks.find((tr) => tr.id === alb.trackIds[0]);
                    if (t) onSelectTrack(t);
                  }}
                  className="group text-left rounded-2xl bg-white/8 hover:bg-white/15 border border-white/10 p-2.5 transition-all"
                >
                  <div className="relative aspect-square rounded-xl overflow-hidden mb-2">
                    <img
                      src={alb.cover}
                      alt={alb.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    </div>
                  </div>
                  <div className="text-[13px] font-semibold text-white truncate">{alb.title}</div>
                  <div className="text-[11px] text-white/60 truncate">{alb.artist}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2. DISCOVER VIEW — Editorial Release + Moods Filter + Fresh Picks Grid
  if (activeNav === 'Discover') {
    const filtered =
      selectedMood === 'All' ? tracks : tracks.filter((t) => t.mood === selectedMood);
    const spotlight = filtered[0] || tracks[0] || null;

    return (
      <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll pr-1 space-y-4">
        {/* Featured New Release Card */}
        <div className="relative rounded-[20px] overflow-hidden h-[160px] border border-white/18 bg-slate-950">
          <img
            src={spotlight?.cover || ASSETS.coverCoastalDrive}
            alt="Discover Spotlight"
            className="absolute inset-0 w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/60 to-transparent" />
          <div className="relative z-10 h-full p-5 flex flex-col justify-between">
            <div className="flex items-center gap-2 text-[11.5px] font-semibold text-emerald-300">
              <Compass className="w-4 h-4" />
              <span>Discover · Recent Mix</span>
            </div>
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-[24px] font-bold text-white leading-tight">
                  {spotlight ? spotlight.title : 'Discover New Tracks'}
                </h2>
                <p className="text-[12.5px] text-white/75">
                  {spotlight
                    ? `${spotlight.artist} · ${spotlight.album} · ${spotlight.mood}`
                    : 'Search YouTube Music or load local audio files'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => (spotlight ? onSelectTrack(spotlight) : onSearchFocus())}
                className="px-4 py-2 rounded-full bg-white text-slate-900 text-[12.5px] font-semibold flex items-center gap-1.5 shadow-lg hover:scale-105 transition-transform"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{spotlight ? 'Stream Now' : 'Search Music'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mood & Genre Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {moods.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setSelectedMood(m)}
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors ${
                selectedMood === m
                  ? 'bg-white text-slate-900 font-semibold'
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Discover Real Artist Profiles (View Profile · Follow / Add to My List · Shuffle) */}
        {(() => {
          const artistMap = new Map<string, { name: string; cover: string; tracks: Track[] }>();
          tracks.forEach((t) => {
            const name = (t.artist || '').trim();
            if (!name) return;
            const existing = artistMap.get(name);
            if (existing) existing.tracks.push(t);
            else artistMap.set(name, { name, cover: t.cover || ASSETS.coverNeonDusk, tracks: [t] });
          });
          const discoverArtists = Array.from(artistMap.values()).slice(0, 8);
          if (discoverArtists.length === 0) return null;
          return (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5">
                <h3 className="font-display text-[15px] font-bold text-white">Artists to Discover</h3>
                <span className="text-[11px] text-white/55">{discoverArtists.length} profiles</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {discoverArtists.map((art) => (
                  <div
                    key={art.name}
                    className="rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/12 p-3 flex items-center gap-3 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectArtist(art.name, false)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <img
                        src={art.cover}
                        alt={art.name}
                        className="w-11 h-11 rounded-full object-cover border border-white/20 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-bold text-white truncate">{art.name}</div>
                        <div className="text-[10.5px] text-white/60">
                          {art.tracks.length} track{art.tracks.length === 1 ? '' : 's'} · View Profile
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onStartShufflePlay(art.tracks)}
                        title={`Shuffle ${art.name}`}
                        aria-label={`Shuffle ${art.name}`}
                        className="w-7 h-7 rounded-full bg-white/12 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenCreateList()}
                        title={`Add ${art.name} to My List`}
                        aria-label={`Add ${art.name} to My List`}
                        className="w-7 h-7 rounded-full bg-emerald-400/20 hover:bg-emerald-400/35 text-emerald-200 flex items-center justify-center text-[13px] font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* 2-Column Discovery Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white/8 border border-white/12 p-6 text-center text-[13px] text-white/70">
            No recent tracks in this mood yet. Search YouTube Music or upload local songs.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filtered.map((track) => {
              const isActive = track.id === activeTrack?.id;
              return (
                <div
                  key={track.id}
                  onClick={() => onSelectTrack(track)}
                  className={`rounded-2xl p-3 border flex items-center gap-3 cursor-pointer transition-all ${
                    isActive
                      ? 'bg-white/18 border-emerald-300/40'
                      : 'bg-white/8 hover:bg-white/14 border-white/10'
                  }`}
                >
                  <img
                    src={track.cover}
                    alt={track.title}
                    className="w-14 h-14 rounded-xl object-cover shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0 flex-1">
                    <div className={`text-[14px] font-semibold truncate ${isActive ? 'text-[#6EE7B7]' : 'text-white'}`}>
                      {track.title}
                    </div>
                    <div className="text-[12px] text-white/65 truncate">
                      {track.artist} · {track.durationLabel}
                    </div>
                    <div className="text-[10.5px] text-emerald-200/80 mt-0.5">{track.mood} Mix</div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDownloadTrack(track.id);
                    }}
                    aria-label="Download"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                  >
                    {track.downloaded ? <Check className="w-4 h-4 text-[#6EE7B7]" /> : <Download className="w-3.5 h-3.5" />}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // 3. BROWSE VIEW — YouTube Music Charts + Category Tiles
  if (activeNav === 'Browse') {
    const categories = [
      { title: 'Global Top 100', sub: 'Daily YouTube Music Chart', icon: <TrendingUp className="w-5 h-5" />, color: 'from-emerald-500/30 to-teal-700/30', nav: 'Discover' as NavSection },
      { title: 'Trending Videos', sub: 'Official Music Streams', icon: <Flame className="w-5 h-5" />, color: 'from-rose-500/30 to-amber-600/30', nav: 'Discover' as NavSection },
      { title: 'Moods & Focus', sub: 'Desktop Coding & Chill', icon: <Sparkles className="w-5 h-5" />, color: 'from-sky-500/30 to-indigo-700/30', nav: 'Home' as NavSection },
      { title: 'Full Albums', sub: 'Complete LP Releases', icon: <Disc3 className="w-5 h-5" />, color: 'from-teal-500/30 to-slate-700/40', nav: 'Albums' as NavSection },
    ];

    return (
      <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll pr-1 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {categories.map((cat) => (
            <button
              key={cat.title}
              type="button"
              onClick={() => onSwitchNav(cat.nav)}
              className={`rounded-2xl p-3.5 bg-gradient-to-br ${cat.color} border border-white/15 hover:border-white/35 text-left transition-all`}
            >
              <div className="text-white mb-2">{cat.icon}</div>
              <div className="text-[13.5px] font-bold text-white leading-tight">{cat.title}</div>
              <div className="text-[11px] text-white/70 mt-0.5">{cat.sub}</div>
            </button>
          ))}
        </div>

        <div>
          <div className="flex items-center justify-between mb-2.5 px-0.5">
            <h3 className="font-display text-[17px] font-bold text-white">
              Recently Played Queue
            </h3>
            {tracks.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onPlayPool(recentHistory.length > 0 ? recentHistory : tracks, 'Recent Queue')}
                  className="px-3 py-1 rounded-full bg-white text-slate-900 text-[11.5px] font-bold flex items-center gap-1"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Play Recent</span>
                </button>
                <button
                  type="button"
                  onClick={() => onStartShufflePlay(tracks)}
                  className="px-3 py-1 rounded-full bg-white/14 hover:bg-white/22 text-white text-[11.5px] font-medium flex items-center gap-1"
                >
                  <Shuffle className="w-3 h-3" />
                  <span>Shuffle</span>
                </button>
              </div>
            )}
          </div>
          {tracks.length === 0 ? (
            <div className="rounded-2xl bg-white/8 border border-white/12 p-5 text-center text-[13px] text-white/70">
              No recent songs yet. Use Home Search to find YouTube Music tracks or add local audio.
            </div>
          ) : (
            <div className="space-y-1.5">
              {tracks.slice(0, 8).map((track, idx) => {
                const isActive = track.id === activeTrack?.id;
                return (
                  <div
                    key={track.id}
                    onClick={() => onSelectTrack(track)}
                    className={`grid grid-cols-[32px_1fr_auto] items-center gap-3 px-3 py-2 rounded-2xl cursor-pointer transition-colors ${
                      isActive ? 'bg-white/16 border border-white/15' : 'hover:bg-white/10'
                    }`}
                  >
                    <div className="text-center font-display font-bold text-[15px] text-emerald-300 tabular-nums">
                      #{idx + 1}
                    </div>
                    <div className="min-w-0">
                      <div className={`text-[13.5px] font-semibold truncate ${isActive ? 'text-[#6EE7B7]' : 'text-white'}`}>
                        {track.title}
                      </div>
                      <div className="text-[11.5px] text-white/65 truncate">
                        {track.artist} · {track.plays}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11.5px] text-white/65 tabular-nums">{track.durationLabel}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          isActive ? onTogglePlay() : onSelectTrack(track);
                        }}
                        className="w-8 h-8 rounded-full bg-white text-slate-900 flex items-center justify-center"
                      >
                        {isActive && isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. LIKED SONGS VIEW — Dedicated Liked Header + Filter + Table
  if (activeNav === 'Liked songs') {
    return (
      <div className="flex-1 min-h-0 flex flex-col gap-3.5 overflow-hidden">
        <div className="rounded-[20px] p-5 bg-gradient-to-r from-rose-500/35 via-pink-500/20 to-slate-900/50 border border-white/20 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-400 to-pink-600 flex items-center justify-center shadow-lg">
              <Heart className="w-8 h-8 text-white fill-white" />
            </div>
            <div>
              <div className="text-[11.5px] font-medium text-white/80">YouTube Music Collection</div>
              <h2 className="font-display text-[26px] font-extrabold text-white leading-tight">
                Liked Songs
              </h2>
              <div className="text-[12px] text-white/75 tabular-nums">
                {likedTracks.length} liked tracks · Synced
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={likedFilter}
              onChange={(e) => setLikedFilter(e.target.value)}
              placeholder="Filter liked..."
              className="h-9 px-3 rounded-full bg-black/25 border border-white/20 text-[12px] text-white placeholder:text-white/55 outline-none w-36"
            />
            <button
              type="button"
              onClick={() => onPlayPool(likedTracks, 'Liked Songs')}
              className="px-4 py-2 rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[12.5px] font-bold flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play All</span>
            </button>
            <button
              type="button"
              onClick={() => onStartShufflePlay(likedTracks)}
              className="px-4 py-2 rounded-full bg-white text-slate-900 text-[12.5px] font-semibold flex items-center gap-1.5"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Shuffle</span>
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-1 pr-1">
          {likedTracks.length === 0 ? (
            <div className="rounded-2xl bg-white/8 border border-white/12 p-6 text-center space-y-3 mt-2">
              <p className="text-[13.5px] font-medium text-white/80">
                No liked songs yet. Tap the heart icon on any track to add it here.
              </p>
              <button
                type="button"
                onClick={onSearchFocus}
                className="px-4 py-1.5 rounded-full bg-emerald-400 text-emerald-950 text-[12px] font-bold"
              >
                Search YouTube Music
              </button>
            </div>
          ) : (
            likedTracks.map((track, i) => {
              const isActive = track.id === activeTrack?.id;
              return (
                <div
                  key={track.id}
                  onClick={() => onSelectTrack(track)}
                  className={`grid grid-cols-[26px_44px_1fr_auto] items-center gap-3 px-3 ${
                    compactMode ? 'py-1.5' : 'py-2'
                  } rounded-2xl cursor-pointer transition-colors ${
                    isActive ? 'bg-white/16 border border-white/15' : 'hover:bg-white/10'
                  }`}
                >
                  <span className={`text-[12px] text-center tabular-nums ${isActive ? 'text-[#6EE7B7]' : 'text-white/60'}`}>
                    {i + 1}
                  </span>
                  <img src={track.cover} alt={track.title} className="w-11 h-11 rounded-xl object-cover" referrerPolicy="no-referrer" />
                  <div className="min-w-0">
                    <div className={`text-[13.5px] font-semibold truncate ${isActive ? 'text-[#6EE7B7]' : 'text-white'}`}>
                      {track.title}
                    </div>
                    <div className="text-[11.5px] text-white/65 truncate flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectArtist(track.artist, false);
                        }}
                        className="hover:text-emerald-300 hover:underline truncate"
                      >
                        {track.artist}
                      </button>
                      <span>· {track.album}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavourite(track.id);
                      }}
                      aria-label="Pin favourite"
                      className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/12"
                    >
                      <Star className={`w-4 h-4 ${track.favourite ? 'text-amber-300 fill-amber-300' : 'text-white/45'}`} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLike(track.id);
                      }}
                      className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/12"
                    >
                      <Heart className="w-4 h-4 text-rose-400 fill-rose-400" />
                    </button>
                    <span className="text-[12px] text-white/70 tabular-nums w-9 text-right">
                      {track.durationLabel}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // 5. RADIO VIEW — Radio Tuner + User Seed Mixes
  if (activeNav === 'Radio') {
    const radioStations = derivedAlbums.map((alb, idx) => ({
      id: `rad-${idx}`,
      title: `${alb.artist} Mix`,
      subtitle: `Inspired by ${alb.title}`,
      cover: alb.cover,
      trackIds: alb.trackIds,
    }));

    return (
      <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll pr-1 space-y-5">
        <div className="rounded-[20px] p-5 bg-gradient-to-br from-teal-500/25 to-slate-900/60 border border-white/18 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[12px] font-semibold text-emerald-300 mb-1">
              <Radio className="w-4 h-4" />
              <span>YouTube Music Endless Radio</span>
            </div>
            <h2 className="font-display text-[22px] font-bold text-white">
              Custom Desktop Radio Tuner
            </h2>
            <p className="text-[12px] text-white/70 mt-0.5">
              {activeTrack
                ? `Seeded from ${activeTrack.title} · ${activeTrack.artist}`
                : 'Play or search a track to seed your custom radio'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex p-1 rounded-xl bg-black/30 border border-white/15">
              {(['Familiar', 'Balanced', 'Discover'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setRadioBlend(b)}
                  className={`px-3 py-1 rounded-lg text-[11.5px] font-medium transition-colors ${
                    radioBlend === b ? 'bg-white text-slate-900' : 'text-white/70 hover:text-white'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onStartShufflePlay(tracks)}
              disabled={tracks.length === 0}
              className="px-4 py-2 rounded-xl bg-emerald-400 text-emerald-950 text-[12px] font-bold hover:bg-emerald-300 transition-colors disabled:opacity-50"
            >
              Start Radio
            </button>
          </div>
        </div>

        {radioStations.length === 0 ? (
          <div className="rounded-2xl bg-white/8 border border-white/12 p-6 text-center text-[13px] text-white/70">
            Play tracks from search or local files to generate custom radio mixes.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {radioStations.map((station) => (
              <div
                key={station.id}
                onClick={() => {
                  const first = tracks.find((t) => station.trackIds.includes(t.id)) || tracks[0];
                  if (first) onSelectTrack(first);
                }}
                className="group rounded-2xl bg-white/10 hover:bg-white/16 border border-white/15 p-3.5 flex items-center gap-3.5 cursor-pointer transition-all"
              >
                <img
                  src={station.cover}
                  alt={station.title}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 shadow"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[14.5px] font-bold text-white truncate">{station.title}</div>
                  <div className="text-[11.5px] text-white/65 line-clamp-2 mt-0.5">{station.subtitle}</div>
                </div>
                <div className="w-10 h-10 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 6. ALBUMS VIEW — Albums Grid + Interactive Album Detail View
  if (activeNav === 'Albums') {
    if (selectedAlbum) {
      const albumTracks = tracks.filter((t) => selectedAlbum.trackIds.includes(t.id));
      return (
        <div className="flex-1 min-h-0 flex flex-col gap-4 overflow-hidden">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedAlbum(null)}
              className="px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/20 text-[12px] font-medium text-white flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Albums</span>
            </button>
          </div>

          <div className="rounded-[20px] p-5 bg-white/12 border border-white/18 flex flex-wrap items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-4">
              <img
                src={selectedAlbum.cover}
                alt={selectedAlbum.title}
                className="w-20 h-20 rounded-2xl object-cover shadow-lg"
                referrerPolicy="no-referrer"
              />
              <div>
                <div className="text-[11.5px] text-emerald-300 font-semibold">
                  Album · {selectedAlbum.year} · {selectedAlbum.genre}
                </div>
                <h2 className="font-display text-[26px] font-bold text-white leading-tight">
                  {selectedAlbum.title}
                </h2>
                <p className="text-[13px] text-white/75">
                  {selectedAlbum.artist} · {albumTracks.length} tracks
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => albumTracks[0] && onSelectTrack(albumTracks[0])}
              className="px-4 py-2 rounded-full bg-white text-slate-900 text-[12.5px] font-semibold flex items-center gap-1.5"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Album</span>
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-1 pr-1">
            {albumTracks.map((track, idx) => {
              const isActive = track.id === activeTrack?.id;
              return (
                <div
                  key={track.id}
                  onClick={() => onSelectTrack(track)}
                  className={`grid grid-cols-[26px_44px_1fr_auto] items-center gap-3 px-3 py-2 rounded-2xl cursor-pointer ${
                    isActive ? 'bg-white/16 border border-white/15' : 'hover:bg-white/10'
                  }`}
                >
                  <span className={`text-center text-[12.5px] ${isActive ? 'text-[#6EE7B7]' : 'text-white/60'}`}>
                    {idx + 1}
                  </span>
                  <img src={track.cover} alt={track.title} className="w-11 h-11 rounded-xl object-cover" referrerPolicy="no-referrer" />
                  <div className="min-w-0">
                    <div className={`text-[13.5px] font-semibold truncate ${isActive ? 'text-[#6EE7B7]' : 'text-white'}`}>
                      {track.title}
                    </div>
                    <div className="text-[11px] text-white/65 truncate">{track.quality}</div>
                  </div>
                  <span className="text-[12px] text-white/70 tabular-nums">{track.durationLabel}</span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll pr-1 space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="font-display text-[20px] font-bold text-white">Recent Albums</h2>
          <span className="text-[12px] text-white/65">{derivedAlbums.length} albums</span>
        </div>

        {derivedAlbums.length === 0 ? (
          <div className="rounded-2xl bg-white/8 border border-white/12 p-6 text-center text-[13px] text-white/70">
            No albums yet. Search YouTube Music or load local audio to build your album shelf.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {derivedAlbums.map((album) => (
              <motion.div
                key={album.id}
                whileHover={{ y: -2 }}
                onClick={() => setSelectedAlbum(album)}
                className="group rounded-2xl bg-white/10 hover:bg-white/16 border border-white/14 p-3 cursor-pointer transition-colors"
              >
                <div className="relative aspect-square rounded-xl overflow-hidden mb-2.5">
                  <img
                    src={album.cover}
                    alt={album.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    referrerPolicy="no-referrer"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const first = tracks.find((t) => t.id === album.trackIds[0]);
                      if (first) onSelectTrack(first);
                    }}
                    aria-label={`Play ${album.title}`}
                    className="absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </button>
                </div>
                <div className="text-[14px] font-bold text-white truncate">{album.title}</div>
                <div className="text-[12px] text-white/65 truncate">
                  {album.artist} · {album.year}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 7. SONGS VIEW — Sortable Full Library Table
  if (activeNav === 'Songs') {
    return (
      <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 shrink-0">
          <h2 className="font-display text-[20px] font-bold text-white">All YouTube Music Songs</h2>
          <div className="flex flex-wrap items-center gap-2">
            {sortedSongs.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => onPlayPool(sortedSongs, 'All Songs')}
                  className="px-3 py-1 rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[11.5px] font-bold flex items-center gap-1"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Play All</span>
                </button>
                <button
                  type="button"
                  onClick={() => onStartShufflePlay(sortedSongs)}
                  className="px-3 py-1 rounded-full bg-white text-slate-900 text-[11.5px] font-semibold flex items-center gap-1"
                >
                  <Shuffle className="w-3 h-3" />
                  <span>Shuffle</span>
                </button>
              </>
            )}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/10 border border-white/10">
              {([
                { id: 'default', label: 'Default' },
                { id: 'title', label: 'Title' },
                { id: 'artist', label: 'Artist' },
                { id: 'offline', label: 'Offline First' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSongSort(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                    songSort === opt.id ? 'bg-white text-slate-900' : 'text-white/70 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-1 pr-1">
          {sortedSongs.length === 0 ? (
            <div className="rounded-2xl bg-white/8 border border-white/12 p-6 text-center space-y-3 mt-2">
              <p className="text-[13.5px] font-medium text-white/80">
                No songs in your library yet. Search YouTube Music or add local audio.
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
                  onClick={onUploadAudioClick}
                  className="px-4 py-1.5 rounded-full bg-white/14 hover:bg-white/22 text-white text-[12px] font-medium"
                >
                  + Add Local Audio
                </button>
              </div>
            </div>
          ) : (
            sortedSongs.map((track, idx) => {
              const isActive = track.id === activeTrack?.id;
              const pct = downloadProgress[track.id];
              return (
                <div
                  key={track.id}
                  onClick={() => onSelectTrack(track)}
                  className={`grid grid-cols-[26px_44px_1.3fr_1fr_auto] items-center gap-3 px-3 ${
                    compactMode ? 'py-1.5' : 'py-2'
                  } rounded-2xl cursor-pointer transition-colors ${
                    isActive ? 'bg-white/16 border border-white/15' : 'hover:bg-white/10'
                  }`}
                >
                  <span className={`text-center text-[12px] tabular-nums ${isActive ? 'text-[#6EE7B7]' : 'text-white/60'}`}>
                    {idx + 1}
                  </span>
                  <img src={track.cover} alt={track.title} className="w-11 h-11 rounded-xl object-cover" referrerPolicy="no-referrer" />
                  <div className="min-w-0">
                    <div className={`text-[13.5px] font-semibold truncate ${isActive ? 'text-[#6EE7B7]' : 'text-white'}`}>
                      {track.title}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectArtist(track.artist, false);
                      }}
                      className="text-[11px] text-white/65 hover:text-emerald-300 hover:underline truncate text-left max-w-full"
                    >
                      {track.artist}
                    </button>
                  </div>
                  <div className="text-[12px] text-white/65 truncate text-center">{track.album}</div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLike(track.id);
                      }}
                      aria-label="Like track"
                      className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/12"
                    >
                      <Heart className={`w-3.5 h-3.5 ${track.liked ? 'text-rose-400 fill-rose-400' : 'text-white/45'}`} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavourite(track.id);
                      }}
                      aria-label="Favourite track"
                      className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/12"
                    >
                      <Star className={`w-3.5 h-3.5 ${track.favourite ? 'text-amber-300 fill-amber-300' : 'text-white/45'}`} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDownloadTrack(track.id);
                      }}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white/75 hover:bg-white/12"
                    >
                      {track.downloaded ? (
                        <Check className="w-4 h-4 text-[#6EE7B7]" />
                      ) : typeof pct === 'number' && pct < 100 ? (
                        <span className="text-[10px] text-emerald-300">{pct}%</span>
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <span className="text-[12px] text-white/70 tabular-nums w-9 text-right">
                      {track.durationLabel}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // 8. FAVOURITES VIEW — Pinned Visual Showcase Cards
  if (activeNav === 'Favourites') {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll pr-1 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <h2 className="font-display text-[20px] font-bold text-white">Pinned Favourites</h2>
            <p className="text-[12px] text-white/65">Your top replayed YouTube Music tracks</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPlayPool(favouriteTracks, 'Favorites')}
              className="px-3.5 py-1.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[12px] font-bold flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play All</span>
            </button>
            <button
              type="button"
              onClick={() => onStartShufflePlay(favouriteTracks)}
              className="px-3.5 py-1.5 rounded-full bg-white text-slate-900 text-[12px] font-semibold flex items-center gap-1.5"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Shuffle</span>
            </button>
          </div>
        </div>

        {favouriteTracks.length === 0 ? (
          <div className="rounded-2xl bg-white/8 border border-white/12 p-6 text-center space-y-3">
            <p className="text-[13.5px] font-medium text-white/80">
              No favorites yet. Star or heart any song to pin it to Favorites.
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
                onClick={() => onSwitchNav('Home')}
                className="px-4 py-1.5 rounded-full bg-white/14 hover:bg-white/22 text-white text-[12px] font-medium"
              >
                Browse Songs
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {favouriteTracks.map((track) => {
              const isActive = track.id === activeTrack?.id;
              return (
                <div
                  key={track.id}
                  onClick={() => onSelectTrack(track)}
                  className={`group rounded-2xl p-3 border cursor-pointer transition-all ${
                    isActive
                      ? 'bg-white/18 border-emerald-300/45'
                      : 'bg-white/8 hover:bg-white/14 border-white/12'
                  }`}
                >
                  <div className="relative aspect-[16/10] rounded-xl overflow-hidden mb-2.5">
                    <img src={track.cover} alt={track.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <div className="absolute top-2 right-2 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleLike(track.id);
                        }}
                        aria-label="Toggle like"
                        className="w-7 h-7 rounded-full bg-black/55 text-rose-400 flex items-center justify-center hover:bg-black/75"
                      >
                        <Heart className={`w-3.5 h-3.5 ${track.liked ? 'fill-rose-400' : 'text-white/75'}`} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavourite(track.id);
                        }}
                        aria-label="Toggle favourite"
                        className="w-7 h-7 rounded-full bg-black/55 text-amber-300 flex items-center justify-center hover:bg-black/75"
                      >
                        <Star className={`w-3.5 h-3.5 ${track.favourite ? 'fill-amber-300' : ''}`} />
                      </button>
                    </div>
                    <div className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    </div>
                  </div>
                  <div className={`text-[13.5px] font-bold truncate ${isActive ? 'text-[#6EE7B7]' : 'text-white'}`}>
                    {track.title}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectArtist(track.artist, false);
                    }}
                    className="text-[11.5px] text-white/65 hover:text-emerald-300 hover:underline truncate text-left max-w-full"
                  >
                    {track.artist}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // 9. DOWNLOADS VIEW — Offline YouTube Music Cache Manager
  if (activeNav === 'Downloads') {
    return (
      <div className="flex-1 min-h-0 flex flex-col gap-4 overflow-hidden">
        <div className="rounded-[20px] p-5 bg-emerald-500/18 border border-emerald-300/25 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-400/25 text-emerald-200 flex items-center justify-center">
              <HardDrive className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-[20px] font-bold text-white">Offline Music Vault</h2>
              <p className="text-[12px] text-white/75 tabular-nums">
                {downloadedTracks.length} tracks cached · {totalCacheMb.toFixed(1)} MB local storage
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDownloadAll}
              className="px-3.5 py-2 rounded-full bg-emerald-400 text-emerald-950 text-[12px] font-bold hover:bg-emerald-300 transition-colors"
            >
              Download All
            </button>
            <button
              type="button"
              onClick={onClearDownloads}
              className="px-3.5 py-2 rounded-full bg-white/12 hover:bg-white/20 text-white text-[12px] font-medium flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Cache</span>
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-1.5 pr-1">
          {downloadedTracks.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-white/65 text-sm">
              No offline downloads cached yet. Click Download All to cache YouTube Music tracks.
            </div>
          ) : (
            downloadedTracks.map((track) => {
              const isActive = track.id === activeTrack?.id;
              return (
                <div
                  key={track.id}
                  onClick={() => onSelectTrack(track)}
                  className={`flex items-center justify-between gap-3 p-2.5 rounded-2xl cursor-pointer ${
                    isActive ? 'bg-white/16 border border-white/15' : 'bg-white/6 hover:bg-white/12'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={track.cover} alt={track.title} className="w-11 h-11 rounded-xl object-cover" referrerPolicy="no-referrer" />
                    <div className="min-w-0">
                      <div className={`text-[13.5px] font-semibold truncate ${isActive ? 'text-[#6EE7B7]' : 'text-white'}`}>
                        {track.title}
                      </div>
                      <div className="text-[11px] text-white/65 truncate tabular-nums">
                        {track.artist} · {track.sizeMb} MB · {track.quality}
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-400/20 text-[#6EE7B7] text-[11px] font-semibold shrink-0">
                    Offline Ready
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // 10. MY MUSIC VIEW — Custom Playlists, Local Files & Recent History
  return (
    <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll pr-1 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div>
          <h2 className="font-display text-[20px] font-bold text-white">My Music & Playlists</h2>
          <p className="text-[12px] text-white/65">Custom playlists, local audio files & play history</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onUploadAudioClick}
            className="px-3.5 py-1.5 rounded-full bg-white/14 hover:bg-white/22 text-white text-[12px] font-medium flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Local Audio</span>
          </button>
          <button
            type="button"
            onClick={onOpenCreateList}
            className="px-3.5 py-1.5 rounded-full bg-emerald-400 text-emerald-950 text-[12px] font-bold flex items-center gap-1.5"
          >
            <ListMusic className="w-3.5 h-3.5" />
            <span>New Playlist</span>
          </button>
        </div>
      </div>

      {/* Custom Playlists */}
      <div>
        <h3 className="text-[13px] font-semibold text-white/75 mb-2">Your Playlists</h3>
        {customPlaylists.length === 0 ? (
          <div className="rounded-2xl bg-white/6 border border-white/10 p-4 text-[12.5px] text-white/65">
            No custom playlists yet. Click "New Playlist" to create one.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {customPlaylists.map((pl) => (
              <div
                key={pl.name}
                onClick={() => {
                  const first = tracks.find((t) => pl.trackIds.includes(t.id)) || tracks[0];
                  if (first) onSelectTrack(first);
                }}
                className="rounded-2xl bg-white/10 hover:bg-white/16 border border-white/15 p-3.5 flex items-center justify-between cursor-pointer"
              >
                <div>
                  <div className="text-[14px] font-bold text-white">{pl.name}</div>
                  <div className="text-[11.5px] text-white/60">{pl.trackIds.length} tracks</div>
                </div>
                <Play className="w-4 h-4 text-white fill-current" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recently Played YouTube Music History */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-[13px] font-semibold text-white/75">Recently Played</h3>
          {recentHistory.length > 0 && (
            <button
              type="button"
              onClick={() => onPlayPool(recentHistory, 'Recently Played')}
              className="px-3 py-1 rounded-full bg-white text-slate-900 text-[11px] font-bold flex items-center gap-1"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Play Recent</span>
            </button>
          )}
        </div>
        {recentHistory.length === 0 ? (
          <div className="rounded-2xl bg-white/6 border border-white/10 p-4 text-[12.5px] text-white/65">
            No recently played tracks yet. Play any song from Home Search or upload local audio.
          </div>
        ) : (
          <div className="space-y-1.5">
            {recentHistory.map((track) => (
              <div
                key={`hist-${track.id}`}
                onClick={() => onSelectTrack(track)}
                className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-white/6 hover:bg-white/12 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-white truncate">{track.title}</div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectArtist(track.artist, false);
                      }}
                      className="text-[11px] text-white/65 hover:text-emerald-300 hover:underline truncate text-left max-w-full"
                    >
                      {track.artist}
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleLike(track.id);
                    }}
                    aria-label="Like track"
                    className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/12"
                  >
                    <Heart className={`w-3.5 h-3.5 ${track.liked ? 'text-rose-400 fill-rose-400' : 'text-white/45'}`} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavourite(track.id);
                    }}
                    aria-label="Favourite track"
                    className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/12"
                  >
                    <Star className={`w-3.5 h-3.5 ${track.favourite ? 'text-amber-300 fill-amber-300' : 'text-white/45'}`} />
                  </button>
                  <span className="text-[11.5px] text-white/65 tabular-nums w-9 text-right">{track.durationLabel}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
