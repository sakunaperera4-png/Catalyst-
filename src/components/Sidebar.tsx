import React from 'react';
import {
  Compass,
  Disc3,
  Download,
  Heart,
  Home,
  ImagePlus,
  LayoutGrid,
  ListPlus,
  LogOut,
  Maximize2,
  Mic,
  Minimize2,
  Search,
  Settings,
  User,
  X,
} from 'lucide-react';
import { ASSETS, type MusicThemeId } from '../data/musicData';
import type { CatalystUser } from './LoginPage';

export type NavSection =
  | 'Home'
  | 'Discover'
  | 'Browse'
  | 'Liked songs'
  | 'Radio'
  | 'Albums'
  | 'Songs'
  | 'Artist'
  | 'Favourites'
  | 'Downloads'
  | 'My music';

interface SidebarProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchFocus: () => void;
  onVoiceSearch: () => void;
  isListeningVoice: boolean;
  onOpenCreateList: () => void;
  onOpenSettings: () => void;
  onOpenWallpaperUpload: () => void;
  compactMode: boolean;
  onToggleCompactMode: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  offlineCacheMb: number;
  downloadedCount: number;
  currentUser: CatalystUser | null;
  onSignOut: () => void;
  musicTheme?: MusicThemeId;
  mediaBlurPx?: number;
  mediaOpacityPct?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeNav,
  onSelectNav,
  searchQuery,
  onSearchChange,
  onSearchFocus,
  onVoiceSearch,
  isListeningVoice,
  onOpenCreateList,
  onOpenSettings,
  onOpenWallpaperUpload,
  compactMode,
  onToggleCompactMode,
  isFullscreen,
  onToggleFullscreen,
  offlineCacheMb,
  downloadedCount,
  currentUser,
  onSignOut,
  musicTheme = 'current-os',
  mediaBlurPx = 32,
  mediaOpacityPct = 68,
}) => {
  const primaryNav: { id: NavSection; icon: React.ReactNode }[] = [
    { id: 'Home', icon: <Home className="w-4 h-4" /> },
    { id: 'Discover', icon: <Compass className="w-4 h-4" /> },
    { id: 'Liked songs', icon: <Heart className="w-4 h-4" /> },
  ];

  const libraryNav: { id: NavSection; icon: React.ReactNode }[] = [
    { id: 'Albums', icon: <Disc3 className="w-4 h-4" /> },
    { id: 'Artist', icon: <User className="w-4 h-4" /> },
    { id: 'Downloads', icon: <Download className="w-4 h-4" /> },
  ];

  const isUploadedGlass = musicTheme === 'uploaded-glass';
  const isStudioTheme =
    musicTheme === 'uploaded-glass' ||
    musicTheme === 'velvet-obsidian' ||
    musicTheme === 'emerald-pulse';
  const sidebarSurface =
    musicTheme === 'uploaded-glass'
      ? 'my-3.5 ml-3.5 rounded-[24px] bg-[#2a313a]/62 backdrop-blur-2xl border border-white/16 shadow-[0_20px_50px_rgba(0,0,0,0.42)] !h-[calc(100%-28px)]'
      : musicTheme === 'velvet-obsidian'
      ? 'bg-[#19202a]/70 border-r border-white/12'
      : musicTheme === 'emerald-pulse'
      ? 'bg-[#06181e]/75 border-r border-emerald-300/15'
      : '';

  const activePillStyle =
    musicTheme === 'uploaded-glass'
      ? 'bg-white/22 text-white font-semibold shadow-[0_6px_18px_rgba(0,0,0,0.22)] border border-white/25 rounded-full'
      : musicTheme === 'velvet-obsidian'
      ? 'bg-white/18 text-white font-semibold shadow-[0_6px_18px_rgba(34,197,94,0.18)] border border-emerald-400/35 rounded-full'
      : musicTheme === 'emerald-pulse'
      ? 'bg-emerald-400/20 text-emerald-50 font-semibold shadow-[0_6px_18px_rgba(16,185,129,0.22)] border border-emerald-300/40 rounded-full'
      : 'bg-white/20 text-white font-semibold shadow-sm border border-white/18 rounded-xl';

  const inactivePillStyle = isStudioTheme
    ? 'text-white/75 hover:text-white hover:bg-white/10 font-medium rounded-full'
    : 'text-white/75 hover:text-white hover:bg-white/10 font-medium rounded-xl';

  if (isUploadedGlass) {
    const compactLinks: { id: NavSection; label: string; icon: React.ReactNode }[] = [
      { id: 'Home', label: 'Home', icon: <Home className="w-3.5 h-3.5" /> },
      { id: 'Artist', label: 'Artist', icon: <User className="w-3.5 h-3.5" /> },
      { id: 'Discover', label: 'Songs', icon: <Compass className="w-3.5 h-3.5" /> },
      { id: 'Liked songs', label: 'Made for you', icon: <Heart className="w-3.5 h-3.5" /> },
      { id: 'Albums', label: 'Albums', icon: <Disc3 className="w-3.5 h-3.5" /> },
      { id: 'Downloads', label: 'Offline', icon: <Download className="w-3.5 h-3.5" /> },
    ];
    return (
      <aside className="relative z-20 shrink-0 flex flex-col justify-center pl-2 lg:pl-0 lg:-ml-6 py-4 select-none">
        <div
          style={{
            backgroundColor: `rgba(42, 50, 60, ${Math.min(0.95, Math.max(0.14, (mediaOpacityPct + 10) / 100)).toFixed(2)})`,
            backdropFilter: `blur(${Math.max(0, mediaBlurPx - 4)}px) saturate(1.4)`,
            WebkitBackdropFilter: `blur(${Math.max(0, mediaBlurPx - 4)}px) saturate(1.4)`,
          }}
          className="w-[172px] rounded-[24px] border border-white/22 shadow-[0_24px_60px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.22)] p-2.5 flex flex-col gap-1.5"
        >
          <nav className="space-y-1" aria-label="Uploaded studio navigation">
            {compactLinks.map((item) => {
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-full text-[12.5px] transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white/22 text-white font-semibold shadow-[0_6px_18px_rgba(0,0,0,0.22)] border border-white/25'
                      : 'text-white/75 hover:text-white hover:bg-white/10 font-medium border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'bg-white/10 text-white/75'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'Downloads' && downloadedCount > 0 && (
                    <span className="text-[10px] text-emerald-300 font-semibold tabular-nums pr-0.5">
                      {downloadedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="pt-1.5 mt-0.5 border-t border-white/12 flex items-center justify-between px-1">
            <button
              type="button"
              onClick={onOpenCreateList}
              title="Create new list"
              className="w-7 h-7 rounded-full bg-white/8 hover:bg-white/18 text-white/75 hover:text-white flex items-center justify-center transition-colors"
            >
              <ListPlus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleCompactMode}
              title={compactMode ? 'Comfortable View' : 'Compact View'}
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                compactMode ? 'bg-[#1ed760] text-slate-950' : 'bg-white/8 hover:bg-white/18 text-white/75 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              className="w-7 h-7 rounded-full bg-white/8 hover:bg-white/18 text-white/75 hover:text-white flex items-center justify-center transition-colors"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              title="Sign out"
              className="w-7 h-7 rounded-full bg-white/8 hover:bg-rose-500/30 text-white/75 hover:text-white flex items-center justify-center transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={`soundbeats-sidebar w-[228px] lg:w-[244px] shrink-0 flex flex-col justify-between p-5 h-full overflow-y-auto soundbeats-scroll transition-all duration-300 ${sidebarSurface}`}
    >
      <div>
        {/* Brand Header */}
        <div className="flex items-baseline justify-between mb-3.5 px-1 gap-2">
          <h1 className="font-display text-[19px] font-extrabold tracking-tight text-white leading-none whitespace-nowrap">
            CATALYST MUSIC
          </h1>
          <span className="text-[11px] font-medium text-white/65 whitespace-nowrap shrink-0">
            YT Music
          </span>
        </div>

        {/* Search Bar Pill */}
        <div className="flex items-center gap-1.5 h-9 px-3 mb-4 rounded-full bg-white/14 hover:bg-white/20 focus-within:bg-white/24 border border-white/16 focus-within:border-white/40 transition-all">
          <Search className="w-3.5 h-3.5 text-white/65 shrink-0 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={onSearchFocus}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search music..."
            aria-label="Search YouTube Music"
            className="flex-1 min-w-0 bg-transparent text-[12.5px] text-white placeholder:text-white/60 outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="w-5 h-5 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/15 shrink-0"
            >
              <X className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={onVoiceSearch}
            title="Voice Search"
            aria-label="Voice Search"
            className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors shrink-0 ${
              isListeningVoice
                ? 'bg-emerald-300 text-emerald-950'
                : 'text-white/70 hover:text-white hover:bg-white/15'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Floating Frosted Navigation Pill Container */}
        <nav
          className={`space-y-1 mb-4 ${
            isStudioTheme
              ? 'p-2 rounded-[22px] bg-white/[0.06] border border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
              : ''
          }`}
          aria-label="Primary navigation"
        >
          {primaryNav.map((item) => {
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 text-[13.5px] transition-all whitespace-nowrap ${
                  active ? activePillStyle : inactivePillStyle
                }`}
              >
                <span
                  className={
                    active && isStudioTheme
                      ? 'text-emerald-300'
                      : active
                      ? 'text-white'
                      : 'text-white/70'
                  }
                >
                  {item.icon}
                </span>
                <span>{item.id}</span>
              </button>
            );
          })}
        </nav>

        {/* Library Group */}
        <nav className="space-y-0.5 mb-5" aria-label="Library navigation">
          {libraryNav.map((item) => {
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 text-[13.5px] transition-all whitespace-nowrap ${
                  active ? activePillStyle : inactivePillStyle
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={
                      active && isStudioTheme
                        ? 'text-emerald-300'
                        : active
                        ? 'text-white'
                        : 'text-white/70'
                    }
                  >
                    {item.icon}
                  </span>
                  <span>{item.id}</span>
                </span>
                {item.id === 'Downloads' && (
                  <span className="text-[11px] text-emerald-200/90 tabular-nums">
                    {downloadedCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Utility Group (PC Desktop) */}
        <div className="space-y-0.5 pt-1 border-t border-white/10">
          <button
            type="button"
            onClick={onOpenCreateList}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13.5px] font-medium text-white/75 hover:text-white hover:bg-white/10 transition-all whitespace-nowrap"
          >
            <ListPlus className="w-4 h-4 text-white/70" />
            <span>Create new list</span>
          </button>

          <button
            type="button"
            onClick={onToggleCompactMode}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13.5px] transition-all whitespace-nowrap ${
              compactMode
                ? 'bg-emerald-300/25 text-emerald-100 font-semibold border border-emerald-200/30'
                : 'text-white/75 hover:text-white hover:bg-white/10 font-medium'
            }`}
          >
            <span className="flex items-center gap-3">
              <LayoutGrid className="w-4 h-4" />
              <span>Compact View</span>
            </span>
            {compactMode && <span className="text-[11px] text-emerald-200">On</span>}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13.5px] font-medium text-white/75 hover:text-white hover:bg-white/10 transition-all whitespace-nowrap"
          >
            <Settings className="w-4 h-4 text-white/70" />
            <span>Settings</span>
          </button>
        </div>
      </div>

      {/* Bottom User / YouTube Music Status Card */}
      <div className="pt-4 mt-3 border-t border-white/12 space-y-2.5">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onOpenWallpaperUpload}
            title="Upload or Switch Live Wallpaper"
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white/85 transition-colors"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span className="truncate">Wallpaper</span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter PC Fullscreen'}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white/85 transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
            <span className="truncate">
              {isFullscreen ? 'Window' : 'Fullscreen'}
            </span>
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
            <div className="text-[10.5px] text-white/65 truncate tabular-nums">
              {currentUser?.googleConnected
                ? 'Google Synced'
                : currentUser?.isGuest
                ? 'Guest'
                : 'Catalyst Pro'}{' '}
              · {offlineCacheMb.toFixed(1)} MB
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            title="Sign out to login screen"
            aria-label="Sign out"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
