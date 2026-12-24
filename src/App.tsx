import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, Maximize2, Minimize2, Pause, Play, RotateCw, SkipBack, SkipForward, Volume2, X } from 'lucide-react';
import {
  ASSETS,
  BUILTIN_4K_LIGHT_URLS,
  DEFAULT_EQ_BANDS,
  EQ_BANDS,
  EQ_PRESET_BANDS,
  UPLOADED_WALLPAPER_URLS,
  WALLPAPER_OPTIONS,
  resolveWallpaperPreviewSrc,
  type EqPreset,
  type LyricLine,
  type MusicThemeId,
  type Track,
  type WallpaperPreset,
} from './data/musicData';
import {
  LIVE_ANIME_WALLPAPERS,
  NORMAL_OS_WALLPAPERS,
  loadWallpaperShuffleConfig,
  saveWallpaperShuffleConfig,
  type WallpaperShuffleConfig,
} from './data/wallpapersCatalog';
import type { VideoItem } from './data/videoData';
import {
  DEFAULT_ADAPTIVE_CLOCK,
  DEFAULT_DYNAMIC_ISLAND_CONFIG,
  DEFAULT_EDGE_CONFIG,
  DEFAULT_HOME_WIDGETS,
  DEFAULT_HOME_WIDGET_POSITIONS,
  DEFAULT_MAGIC_POINTER,
  DEFAULT_NOTIFICATION_SOUND_CONFIG,
  DEFAULT_NOW_BAR_CONFIG,
  DEFAULT_ONEUI_MEDIA_PREFS,
  DEFAULT_SNOW_CONFIG,
  DEFAULT_STATUS_BAR_CONFIG,
  EDGE_EFFECTS,
  LINUX_CURSORS,
  loadChargingConfig,
  loadDockTheme,
  loadHomeClockConfig,
  loadHomeWidgetPositions,
  loadLockClockConfig,
  loadNotificationSoundConfig,
  loadSavedClockLooks,
  normalizeEdgeEffectId,
  saveChargingConfig,
  saveClockLooks,
  saveDockTheme,
  saveHomeClockConfig,
  saveHomeWidgetPositions,
  saveLockClockConfig,
  saveNotificationSoundConfig,
  type AdaptiveClockConfig,
  type ChargingAnimationConfig,
  DEFAULT_FOCUS_SCHEDULES,
  type DockThemeConfig,
  type DynamicIslandConfig,
  type EdgeVisualizerConfig,
  type FocusScheduleRule,
  type HomeWidgetPositions,
  type HomeWidgetsVisibility,
  type LinuxCursorId,
  type LivePillMode,
  type MagicPointerConfig,
  type NotificationSoundConfig,
  type NowBarConfig,
  type OneUiMediaPrefs,
  type OsNotificationItem,
  type SavedClockLook,
  type ScreensaverIdleSec,
  type SnowSettingsConfig,
  type StatusBarConfig,
} from './data/osEffects';
import { setStoredIconPack } from './components/CroppedAppIcon';
import {
  loadCustomPlaylists,
  loadRecentTrackIds,
  loadRecentTracks,
  loadRecentVideoIds,
  loadRecentVideos,
  saveCustomPlaylists,
  saveRecentTrackIds,
  saveRecentTracks,
  saveRecentVideoIds,
  saveRecentVideos,
} from './data/mediaRecents';
import { audioEngine } from './audio/synthAudioEngine';
import { ytMusicController } from './audio/youtubePlayer';
import { LiveWallpaper } from './components/LiveWallpaper';
import { EdgeEffectsOverlay } from './components/EdgeEffectsOverlay';
import { Sidebar, type NavSection } from './components/Sidebar';
import { MainStage, type RepeatMode } from './components/MainStage';
import { RightContextPanel } from './components/RightContextPanel';
import { FloatingMiniPopup } from './components/FloatingMiniPopup';
import { SearchOverlay } from './components/SearchOverlay';
import { CarSettingsDrawer } from './components/CarSettingsDrawer';
import { StandbyNightScreen } from './components/StandbyNightScreen';
import { GestureGuideModal } from './components/GestureGuideModal';
import { CatalystIntroOverlay } from './components/CatalystIntroOverlay';
import { LoginPage, type CatalystUser } from './components/LoginPage';
import { VideoApp } from './components/VideoApp';
import { PdfViewerApp } from './components/PdfViewerApp';
import { PhotosApp } from './components/PhotosApp';
import { BrowserApp } from './components/BrowserApp';
import { StudyPlannerApp } from './components/StudyPlannerApp';
import { ZenModeTaskRing } from './components/ZenModeTaskRing';
import { MochiStudioWindow } from './components/MochiStudioWindow';
import { CornerHalfRingWidget } from './components/CornerHalfRingWidget';
import { JapaneseZenIntro } from './components/JapaneseZenIntro';
import {
  loadZenMagicConfig,
  saveZenMagicConfig,
  type ZenMagicConfig,
} from './data/zenMagicData';
import { CalculatorApp } from './components/CalculatorApp';
import {
  QuickNotesApp,
  loadQuickNotes,
  saveQuickNotes,
  type QuickNoteItem,
} from './components/QuickNotesApp';
import { RightWidgetPanel, type WidgetTab } from './components/RightWidgetPanel';
import type { AiActionPayload } from './components/AiAssistantBar';
import { MacWindowControls, WindowPaneContext } from './components/MacWindowHeader';
import { MacGlassDock, MacMenuBar, type ActiveMacApp } from './components/MacShellBar';
import {
  ControlCenterPopover,
  type GlassAppearanceState,
} from './components/ControlCenterPopover';
import { applyUiButtonPalette } from './data/uiPalette';
import { GlassLockScreen } from './components/GlassLockScreen';
import { PowerControlOverlay, type PowerState } from './components/PowerControlOverlay';
import { AppStoreModal } from './components/AppStoreModal';
import { GeminiQuickPanel } from './components/GeminiQuickPanel';
import { FileExplorerModal } from './components/FileExplorerModal';
import { ClipboardHistoryModal, type ClipboardItem } from './components/ClipboardHistoryModal';
import {
  SnapLayoutOverlay,
  getSnapZoneClass,
  type WindowSnapZone,
} from './components/SnapLayoutOverlay';
import { FreeDesktopOverlay } from './components/FreeDesktopOverlay';
import { GooglebookStartMenu } from './components/GooglebookStartMenu';
import { MagicPointerOverlay } from './components/MagicPointerOverlay';
import { SettingsApp, type YtLibraryImportPayload } from './components/SettingsApp';
import { PrecisionClockApp } from './components/PrecisionClockApp';
import { NowBarOverlay } from './components/NowBarOverlay';
import { DynamicIslandOverlay } from './components/DynamicIslandOverlay';
import { IslandTargetHelperPanel } from './components/IslandTargetHelperPanel';
import {
  getTargetProgressPct,
  loadIslandChatMessages,
  loadIslandHelperPrefs,
  loadIslandTarget,
  saveIslandChatMessages,
  saveIslandHelperPrefs,
  saveIslandTarget,
  type IslandChatMessage,
  type IslandHelperPrefs,
  type IslandTargetItem,
} from './data/islandTargetHelper';
import { LeftFloatingWidgetBar } from './components/LeftFloatingWidgetBar';
import { RightInvisibleGestureStrip } from './components/RightInvisibleGestureStrip';
import { SamsungChargingOverlay } from './components/SamsungChargingOverlay';
import { useDeviceConnectivity } from './utils/deviceConnectivity';
import {
  createInternalBrowserNotification,
  installSystemNotificationCatcher,
} from './utils/notificationCatcher';
import {
  AlarmClockStudioModal,
  RingingAlarmOverlay,
} from './components/AlarmClockStudioModal';
import {
  getCustomAlarmAudioUrl,
  getNextEnabledAlarm,
  loadAlarms,
  saveAlarms,
  type CatalystAlarm,
} from './data/alarms';
import {
  grantKioskSystemPermissionsBatch,
  loadSystemPermissions,
  probeAllNativePermissions,
  requestNativePermissionForItem,
  saveSystemPermissions,
  type PermissionDecision,
  type SystemPermissionItem,
} from './data/systemPermissions';
import {
  loadCustomWebAppIcons,
  loadPinnedWebAppIds,
  saveCustomWebAppIcons,
  savePinnedWebAppIds,
} from './data/webApps';
import {
  GLASS_TINT_SWATCHES,
  loadKioskState,
  saveKioskState,
  type GlassOsModePreset,
  type KioskState,
} from './data/kioskConfig';
import {
  analyzeWallpaperForClock,
  type WallpaperClockAnalysis,
} from './utils/wallpaperClockAnalyzer';
import {
  deleteSavedLocalWallpaper,
  getActiveLocalWallpaperId,
  listSavedLocalWallpapers,
  saveLocalWallpaperFile,
  setActiveLocalWallpaperId,
  type SavedLocalWallpaperItem,
} from './utils/wallpaperStorage';
import {
  fetchLyricsDirect,
  getCachedYouTubeStream,
  isExtensionContext,
  resolveYouTubeStreamUnified,
  searchYouTubeDirect,
} from './utils/extensionYtClient';
import { OfflineIndicator } from './hooks/usePWAInstall';
import {
  GlassDesksOverview,
  type SplitRatio,
  type VirtualDesk,
} from './components/GlassDesksOverview';
import {
  formatTime12h,
  getDayOfWeekFromDateStr,
  getTodayDateStr,
  getWorkEmoji,
  loadStudyStore,
  saveStudyStore,
  timeToMinutes,
  type PomodoroSession,
  type StudyStore,
} from './data/studyTypes';

const AUTH_STORAGE_KEY = 'catalyst_music_user_v1';
const LEGACY_AUTH_STORAGE_KEY = 'semii_music_user_v1';
const APPEARANCE_STORAGE_KEY = 'catalyst_glass_appearance_v1';
const LEGACY_APPEARANCE_STORAGE_KEY = 'semii_glass_appearance_v1';
const SNOW_STORAGE_KEY = 'catalyst_snow_v1';
const LEGACY_SNOW_STORAGE_KEY = 'semii_snow_v1';
const SNOW_CONFIG_KEY = 'catalyst_snow_config_v1';
const EDGE_STORAGE_KEY = 'catalyst_edge_viz_v1';
const LEGACY_EDGE_STORAGE_KEY = 'semii_edge_viz_v1';
const CURSOR_STORAGE_KEY = 'catalyst_cursor_style_v1';
const LEGACY_CURSOR_STORAGE_KEY = 'semii_cursor_style_v1';
const SIMULTANEOUS_AV_KEY = 'catalyst_simultaneous_av_v1';
const LEGACY_SIMULTANEOUS_AV_KEY = 'semii_simultaneous_av_v1';
const NOTIFS_STORAGE_KEY = 'catalyst_notifications_v1';
const LEGACY_NOTIFS_STORAGE_KEY = 'semii_notifications_v1';
const MAGIC_POINTER_KEY = 'catalyst_magic_pointer_v1';
const LEGACY_MAGIC_POINTER_KEY = 'semii_magic_pointer_v1';
const STATUS_BAR_KEY = 'catalyst_status_bar_v1';
const LEGACY_STATUS_BAR_KEY = 'semii_status_bar_v1';
const HIDDEN_DOCK_APPS_KEY = 'catalyst_hidden_dock_apps_v1';
const LEGACY_HIDDEN_DOCK_APPS_KEY = 'semii_hidden_dock_apps_v1';
const PINNED_TASKBAR_OS_APPS_KEY = 'catalyst_taskbar_pinned_os_apps_v1';
const DEFAULT_PINNED_TASKBAR_APPS: ActiveMacApp[] = [
  'music',
  'video',
  'pdf',
  'photos',
  'browser',
  'zen-ring',
  'precision-clock',
];
const WALLPAPER_PRESET_KEY = 'catalyst_wallpaper_preset_v2';
const LEGACY_WALLPAPER_PRESET_KEY = 'semii_wallpaper_preset_v1';
const MUSIC_THEME_KEY = 'catalyst_music_theme_v1';
const EQ_CONFIG_STORAGE_KEY = 'catalyst_music_eq_v1';
const LEGACY_EQ_CONFIG_STORAGE_KEY = 'semii_music_eq_v1';
const HOME_WIDGETS_KEY = 'catalyst_home_widgets_v1';
const SCREENSAVER_IDLE_KEY = 'catalyst_screensaver_idle_v1';
const SHORTCUTS_ENABLED_KEY = 'catalyst_shortcuts_enabled_v1';
const LIVE_PILL_MODE_KEY = 'catalyst_live_pill_mode_v1';
const NOW_BAR_KEY = 'catalyst_now_bar_v1';
const DYNAMIC_ISLAND_KEY = 'catalyst_dynamic_island_v1';
const ONEUI_MEDIA_PREFS_KEY = 'catalyst_oneui_prefs_v1';
const HOME_SCREEN_APP_KEY = 'catalyst_home_screen_app_v1';
const STATUS_BAR_HIDE_BATTERY_MIGRATION_KEY = 'catalyst_status_hide_battery_v1';
const FULLSCREEN_STARTUP_KEY = 'catalyst_fullscreen_startup_v1';

type AudioDownloadQuality = '128kbps' | '256kbps' | '320kbps' | 'WAV Lossless';

function createHarmonicWavBlob(
  baseFreq: number,
  sampleRate: number,
  durationSec = 4
): Blob {
  const numChannels = 2;
  const numSamples = Math.floor(sampleRate * durationSec);
  const blockAlign = numChannels * 2;
  const dataSize = numSamples * blockAlign;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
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
  view.setUint32(40, dataSize, true);

  const f1 = baseFreq || 261.63;
  const f2 = f1 * 1.25;
  const f3 = f1 * 1.5;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const env = Math.min(1, t * 4) * Math.min(1, (durationSec - t) * 2.5);
    const l =
      0.22 *
      env *
      (Math.sin(2 * Math.PI * f1 * t) +
        0.5 * Math.sin(2 * Math.PI * f2 * t) +
        0.35 * Math.sin(2 * Math.PI * f3 * t));
    const r =
      0.22 *
      env *
      (Math.sin(2 * Math.PI * (f1 * 1.002) * t) +
        0.5 * Math.sin(2 * Math.PI * (f2 * 0.998) * t) +
        0.35 * Math.sin(2 * Math.PI * f3 * t));

    const sl = Math.max(-1, Math.min(1, l));
    const sr = Math.max(-1, Math.min(1, r));
    view.setInt16(44 + i * 4, Math.round(sl * 32767), true);
    view.setInt16(44 + i * 4 + 2, Math.round(sr * 32767), true);
  }

  return new Blob([buf], { type: 'audio/wav' });
}

const DEFAULT_APPEARANCE: GlassAppearanceState = {
  transparencyPct: 25,
  dockTransparencyPct: 18,
  blurPx: 24,
  accentColor: '#6ee7b7',
  dockMode: 'always',
  topBarMode: 'minimal',
  wifiOn: true,
  bluetoothOn: true,
  focusDnd: false,
  glassTint: 'crystal',
  glassBorderPct: 24,
  glassSaturationPct: 140,
  glassRadiusPx: 28,
  glassSpecularShine: true,
  glassHoverTilt: true,
  glassHighContrast: false,
  startMenuBlurPx: 36,
  introMode: 'apple',
  darkModeEnabled: false,
  darkModeBlurPx: 30,
  darkModeTransparencyPct: 78,
  darkModeTintColor: '#0a0c12',
  darkModeAccentColor: '#6ee7b7',
  darkModeBorderPct: 14,
  disableFloatingAnimations: false,
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<CatalystUser | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const explicitSignOut = window.localStorage.getItem('catalyst_explicit_signout_v1') === '1';
      if (explicitSignOut) return null;
      const saved =
        window.localStorage.getItem(AUTH_STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_AUTH_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as CatalystUser;
      const defaultUser: CatalystUser = {
        name: 'Sakuna Perera',
        email: 'sakunaperera4@gmail.com',
        isGuest: false,
        avatarUrl: ASSETS.avatarPopVocalist,
        googleConnected: true,
        tagline: 'Catalyst OS 28',
      };
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(defaultUser));
      return defaultUser;
    } catch {
      return null;
    }
  });
  const [tracks, setTracks] = useState<Track[]>(() => loadRecentTracks());
  const [activeTrackId, setActiveTrackId] = useState<string>(() => loadRecentTracks()[0]?.id || '');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.72);
  const [shuffle, setShuffle] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [following, setFollowing] = useState<boolean>(true);
  const [notificationsOn, setNotificationsOn] = useState<boolean>(false);
  const [usingSynthFallback, setUsingSynthFallback] = useState<boolean>(false);

  // Navigation & Artist Showcase
  const [activeNav, setActiveNav] = useState<NavSection>('Home');
  const [selectedArtistBanner, setSelectedArtistBanner] = useState<{
    name: string;
    subtitle: string;
    image: string;
  }>({
    name: 'Your Artists',
    subtitle: 'Search YouTube Music or load local audio.',
    image: ASSETS.heroArtistCyan,
  });

  // Live YouTube Music Search & Voice
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [ytResults, setYtResults] = useState<Track[]>([]);
  const [isSearchingYt, setIsSearchingYt] = useState<boolean>(false);
  const [isListeningVoice, setIsListeningVoice] = useState<boolean>(false);

  // Playlists & History
  const [customPlaylists, setCustomPlaylists] = useState<{ name: string; trackIds: string[] }[]>(
    () => loadCustomPlaylists()
  );
  const [recentHistoryIds, setRecentHistoryIds] = useState<string[]>(() => loadRecentTrackIds());
  const [createListOpen, setCreateListOpen] = useState<boolean>(false);
  const [newListName, setNewListName] = useState<string>('');

  // Live Wallpapers & Persistent Local 4K / Video Uploads
  const [wallpaperPreset, setWallpaperPreset] = useState<WallpaperPreset>(() => {
    if (typeof window === 'undefined') return 'catalyst-unique-default';
    try {
      if (getActiveLocalWallpaperId()) {
        return 'custom-upload';
      }
      const saved = window.localStorage.getItem(WALLPAPER_PRESET_KEY) as WallpaperPreset | null;
      return saved || 'catalyst-unique-default';
    } catch {
      return 'catalyst-unique-default';
    }
  });
  const [wallpaperShuffle, setWallpaperShuffle] = useState<WallpaperShuffleConfig>(() =>
    loadWallpaperShuffleConfig()
  );
  const [musicTheme, setMusicTheme] = useState<MusicThemeId>(() => {
    if (typeof window === 'undefined') return 'current-os';
    try {
      const saved = window.localStorage.getItem(MUSIC_THEME_KEY) as MusicThemeId | null;
      return saved === 'uploaded-glass' || saved === 'velvet-obsidian' || saved === 'emerald-pulse'
        ? saved
        : 'current-os';
    } catch {
      return 'current-os';
    }
  });
  const [mediaBlurPx, setMediaBlurPx] = useState<number>(() => {
    if (typeof window === 'undefined') return 32;
    try {
      const n = Number(window.localStorage.getItem('catalyst_media_blur_px'));
      return Number.isFinite(n) && n >= 0 && n <= 64 ? n : 32;
    } catch {
      return 32;
    }
  });
  const [mediaOpacityPct, setMediaOpacityPct] = useState<number>(() => {
    if (typeof window === 'undefined') return 68;
    try {
      const n = Number(window.localStorage.getItem('catalyst_media_opacity_pct'));
      return Number.isFinite(n) && n >= 10 && n <= 100 ? n : 68;
    } catch {
      return 68;
    }
  });
  const [musicRightDrawerOpen, setMusicRightDrawerOpen] = useState(false);
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState<string | null>(null);
  const [customWallpaperType, setCustomWallpaperType] = useState<'image' | 'video' | null>(null);
  const [savedLocalWallpapers, setSavedLocalWallpapers] = useState<SavedLocalWallpaperItem[]>([]);
  const [activeLocalWallpaperId, setActiveLocalWallpaperIdState] = useState<string | null>(() =>
    getActiveLocalWallpaperId()
  );

  // My Island 1st Target Helper (persisted locally + free-tier Gemini Interactions API)
  const [islandTarget, setIslandTarget] = useState<IslandTargetItem>(() => loadIslandTarget());
  const [islandChatMessages, setIslandChatMessages] = useState<IslandChatMessage[]>(() =>
    loadIslandChatMessages()
  );
  const [islandHelperPrefs, setIslandHelperPrefs] = useState<IslandHelperPrefs>(() =>
    loadIslandHelperPrefs()
  );
  const [islandHelperDrawerOpen, setIslandHelperDrawerOpen] = useState(false);

  useEffect(() => {
    saveIslandTarget(islandTarget);
  }, [islandTarget]);

  useEffect(() => {
    saveIslandChatMessages(islandChatMessages);
  }, [islandChatMessages]);

  useEffect(() => {
    saveIslandHelperPrefs(islandHelperPrefs);
  }, [islandHelperPrefs]);

  // Persistent Zen Magic Ring & 7-Day Interconnected Config
  const [zenConfig, setZenConfig] = useState<ZenMagicConfig>(() => loadZenMagicConfig());
  useEffect(() => {
    saveZenMagicConfig(zenConfig);
  }, [zenConfig]);
  const handleChangeZenConfig = useCallback((patch: Partial<ZenMagicConfig>) => {
    setZenConfig((prev) => ({ ...prev, ...patch }));
  }, []);
  const [showOsZenIntro, setShowOsZenIntro] = useState<boolean>(false);

  const handleSyncStepToPlanner = useCallback(
    (stepTitle: string, durationMin = 30) => {
      const now = new Date();
      const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate()
      ).padStart(2, '0')}`;
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
      const startTotal = now.getHours() * 60 + now.getMinutes();
      const endTotal = (startTotal + Math.max(10, durationMin)) % 1440;
      const startTime = `${String(Math.floor(startTotal / 60)).padStart(2, '0')}:${String(
        startTotal % 60
      ).padStart(2, '0')}`;
      const endTime = `${String(Math.floor(endTotal / 60)).padStart(2, '0')}:${String(
        endTotal % 60
      ).padStart(2, '0')}`;
      const lower = stepTitle.toLowerCase();
      const category = lower.includes('bio')
        ? 'biology'
        : lower.includes('chem')
        ? 'chemistry'
        : lower.includes('phys')
        ? 'physics'
        : lower.includes('mcq') || lower.includes('paper')
        ? 'mcq'
        : 'self-study';

      setStudyStore((prev) => ({
        ...prev,
        tasks: [
          ...prev.tasks,
          {
            id: `island-sync-${Date.now()}-${Math.floor(Math.random() * 999)}`,
            dateStr: todayIso,
            dayOfWeek: dayNames[now.getDay()],
            startTime,
            endTime,
            title: stepTitle,
            subjectId: `sub-${category}`,
            category,
            priority: 'high',
            completed: false,
            notifyEnabled: true,
          },
        ],
      }));
      showToast(`Synced "${stepTitle}" to Weekly Planner & Zen Ring`, 'study', '1st Target Sync');
    },
    []
  );

  // PC Desktop Options
  const [compactMode, setCompactMode] = useState<boolean>(false);
  const [offlineOnly, setOfflineOnly] = useState<boolean>(false);
  const [showYtVideoPreview, setShowYtVideoPreview] = useState<boolean>(false);
  const [videoExpanded, setVideoExpanded] = useState<boolean>(false);
  const [eqPreset, setEqPreset] = useState<EqPreset>(() => {
    if (typeof window === 'undefined') return 'Casual Flat';
    try {
      const raw =
        window.localStorage.getItem(EQ_CONFIG_STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_EQ_CONFIG_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return (parsed?.preset as EqPreset) || 'Casual Flat';
    } catch {
      return 'Casual Flat';
    }
  });
  const [eqBands, setEqBands] = useState<number[]>(() => {
    if (typeof window === 'undefined') return [...DEFAULT_EQ_BANDS];
    try {
      const raw =
        window.localStorage.getItem(EQ_CONFIG_STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_EQ_CONFIG_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed?.bands) && parsed.bands.length === EQ_BANDS.length) {
        return parsed.bands.map((n: unknown) => Math.max(-12, Math.min(12, Number(n) || 0)));
      }
      return [...DEFAULT_EQ_BANDS];
    } catch {
      return [...DEFAULT_EQ_BANDS];
    }
  });
  const [eqPreampDb, setEqPreampDb] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const raw =
        window.localStorage.getItem(EQ_CONFIG_STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_EQ_CONFIG_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return typeof parsed?.preampDb === 'number' ? Math.max(-9, Math.min(9, parsed.preampDb)) : 0;
    } catch {
      return 0;
    }
  });
  const [bassBoost, setBassBoost] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const raw =
        window.localStorage.getItem(EQ_CONFIG_STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_EQ_CONFIG_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Boolean(parsed?.bassBoost);
    } catch {
      return false;
    }
  });
  const [mediaKeysEnabled, setMediaKeysEnabled] = useState<boolean>(true);
  const [shortcutsEnabled, setShortcutsEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const raw = window.localStorage.getItem(SHORTCUTS_ENABLED_KEY);
      return raw === null ? true : raw === '1';
    } catch {
      return true;
    }
  });
  const [brightnessDim, setBrightnessDim] = useState<number>(0);
  const [sleepTimerMin, setSleepTimerMin] = useState<0 | 30 | 60>(0);
  const [fullscreenOnStartup, setFullscreenOnStartup] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const raw = window.localStorage.getItem(FULLSCREEN_STARTUP_KEY);
      return raw === null ? true : raw === '1';
    } catch {
      return true;
    }
  });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const userExitedFullscreenRef = useRef<boolean>(false);

  // Overlays, Modals & Material Screensaver Idle
  const [floatingPopupOpen, setFloatingPopupOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [standbyMode, setStandbyMode] = useState<boolean>(false);
  const [screensaverIdleSec, setScreensaverIdleSec] = useState<ScreensaverIdleSec>(() => {
    if (typeof window === 'undefined') return 180;
    try {
      const n = Number(window.localStorage.getItem(SCREENSAVER_IDLE_KEY));
      return n === 0 || n === 60 || n === 180 || n === 300 ? (n as ScreensaverIdleSec) : 180;
    } catch {
      return 180;
    }
  });
  const [gestureGuideOpen, setGestureGuideOpen] = useState<boolean>(false);

  // Catalyst Glass OS Shell, Multi-Window Desks & Split View
  const [desks, setDesks] = useState<VirtualDesk[]>([
    {
      id: 'desk-1',
      name: 'Desk 1',
      splitRatio: 'single',
      primaryApp: 'music',
      secondaryApp: 'study',
    },
    {
      id: 'desk-2',
      name: 'Study Desk',
      splitRatio: '50-50',
      primaryApp: 'pdf',
      secondaryApp: 'study',
    },
  ]);
  const [activeDeskId, setActiveDeskId] = useState<string>('desk-1');
  const [openApps, setOpenApps] = useState<ActiveMacApp[]>([]);
  const [minimizedApps, setMinimizedApps] = useState<ActiveMacApp[]>([]);
  const [recentApps, setRecentApps] = useState<ActiveMacApp[]>([
    'music',
    'video',
    'photos',
    'pdf',
    'browser',
    'zen-ring',
    'study',
    'calculator',
    'notes',
  ]);
  const [maximizedApp, setMaximizedApp] = useState<ActiveMacApp | null>(null);
  const [fullscreenNoDockApp, setFullscreenNoDockApp] = useState<ActiveMacApp | null>(null);
  const [isHomeScreensaver, setIsHomeScreensaver] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('catalyst_home_screensaver_v1') === '1';
    } catch {
      return false;
    }
  });
  const [handoffVideoUrl, setHandoffVideoUrl] = useState<string | null>(null);
  const [handoffVideoSeq, setHandoffVideoSeq] = useState(0);
  const [handoffPdfUrl, setHandoffPdfUrl] = useState<string | null>(null);
  const [handoffBrowserUrl, setHandoffBrowserUrl] = useState<string | null>(null);
  const [handoffBrowserSeq, setHandoffBrowserSeq] = useState(0);

  // Control Center, Lockscreen, Right Widget Drawer, Effects, Cursors & Notes
  const [appearance, setAppearance] = useState<GlassAppearanceState>(() => {
    if (typeof window === 'undefined') return DEFAULT_APPEARANCE;
    try {
      const saved =
        window.localStorage.getItem(APPEARANCE_STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_APPEARANCE_STORAGE_KEY);
      return saved ? { ...DEFAULT_APPEARANCE, ...JSON.parse(saved) } : DEFAULT_APPEARANCE;
    } catch {
      return DEFAULT_APPEARANCE;
    }
  });
  const [controlCenterOpen, setControlCenterOpen] = useState(false);
  const [desksOverviewOpen, setDesksOverviewOpen] = useState(false);
  const [widgetPanelOpen, setWidgetPanelOpen] = useState(false);
  const [widgetPanelTab, setWidgetPanelTab] = useState<WidgetTab>('live');
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [mochiStudioOpen, setMochiStudioOpen] = useState(false);
  const [isLocked, setIsLocked] = useState(true);
  const [hiddenDockApps, setHiddenDockApps] = useState<ActiveMacApp[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw =
        window.localStorage.getItem(HIDDEN_DOCK_APPS_KEY) ||
        window.localStorage.getItem(LEGACY_HIDDEN_DOCK_APPS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed as ActiveMacApp[]) : [];
    } catch {
      return [];
    }
  });
  const [pinnedOsApps, setPinnedOsApps] = useState<ActiveMacApp[]>(() => {
    if (typeof window === 'undefined') return DEFAULT_PINNED_TASKBAR_APPS;
    try {
      const migratedHideStudy = window.localStorage.getItem('catalyst_hide_study_taskbar_v1') === '1';
      const raw = window.localStorage.getItem(PINNED_TASKBAR_OS_APPS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const list = parsed as ActiveMacApp[];
          if (!migratedHideStudy) {
            window.localStorage.setItem('catalyst_hide_study_taskbar_v1', '1');
            return list.filter((id) => id !== 'study');
          }
          return list;
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_PINNED_TASKBAR_APPS;
  });

  const [homeWidgetsVisible, setHomeWidgetsVisible] = useState<HomeWidgetsVisibility>(() => {
    if (typeof window === 'undefined') return DEFAULT_HOME_WIDGETS;
    try {
      const raw = window.localStorage.getItem(HOME_WIDGETS_KEY);
      return raw ? { ...DEFAULT_HOME_WIDGETS, ...JSON.parse(raw) } : DEFAULT_HOME_WIDGETS;
    } catch {
      return DEFAULT_HOME_WIDGETS;
    }
  });
  const [homeWidgetPositions, setHomeWidgetPositions] = useState<HomeWidgetPositions>(() =>
    loadHomeWidgetPositions()
  );
  const [homeResetSeq, setHomeResetSeq] = useState(0);
  useEffect(() => {
    saveHomeWidgetPositions(homeWidgetPositions);
  }, [homeWidgetPositions]);

  const [notifSoundConfig, setNotifSoundConfig] = useState<NotificationSoundConfig>(() =>
    loadNotificationSoundConfig()
  );
  useEffect(() => {
    saveNotificationSoundConfig(notifSoundConfig);
  }, [notifSoundConfig]);

  // Two Independent Clocks: Home Screen vs Lock Screen
  const [clockConfig, setClockConfig] = useState<AdaptiveClockConfig>(() => loadHomeClockConfig());
  const [lockClockConfig, setLockClockConfig] = useState<AdaptiveClockConfig>(() =>
    loadLockClockConfig()
  );
  const [savedClockLooks, setSavedClockLooks] = useState<SavedClockLook[]>(() =>
    loadSavedClockLooks()
  );

  const [clockAnalysis, setClockAnalysis] = useState<WallpaperClockAnalysis>({
    suggestedColor: '#f8fafc',
    secondaryGlow: 'rgba(110, 231, 183, 0.42)',
    needsDarkScrim: false,
    foregroundCutoutUrl: null,
    topLuminance: 96,
    subjectOverlapRatio: 0.2,
  });
  const [lockClockAnalysis, setLockClockAnalysis] = useState<WallpaperClockAnalysis>({
    suggestedColor: '#f8fafc',
    secondaryGlow: 'rgba(110, 231, 183, 0.42)',
    needsDarkScrim: false,
    foregroundCutoutUrl: null,
    topLuminance: 96,
    subjectOverlapRatio: 0.2,
  });

  const [magicPointer, setMagicPointer] = useState<MagicPointerConfig>(() => {
    if (typeof window === 'undefined') return DEFAULT_MAGIC_POINTER;
    try {
      const raw =
        window.localStorage.getItem(MAGIC_POINTER_KEY) ||
        window.localStorage.getItem(LEGACY_MAGIC_POINTER_KEY);
      return raw ? { ...DEFAULT_MAGIC_POINTER, ...JSON.parse(raw) } : DEFAULT_MAGIC_POINTER;
    } catch {
      return DEFAULT_MAGIC_POINTER;
    }
  });

  const [statusBarConfig, setStatusBarConfig] = useState<StatusBarConfig>(() => {
    if (typeof window === 'undefined') return DEFAULT_STATUS_BAR_CONFIG;
    try {
      const raw =
        window.localStorage.getItem(STATUS_BAR_KEY) ||
        window.localStorage.getItem(LEGACY_STATUS_BAR_KEY);
      const parsed = raw
        ? { ...DEFAULT_STATUS_BAR_CONFIG, ...JSON.parse(raw) }
        : DEFAULT_STATUS_BAR_CONFIG;
      if (!window.localStorage.getItem(STATUS_BAR_HIDE_BATTERY_MIGRATION_KEY)) {
        window.localStorage.setItem(STATUS_BAR_HIDE_BATTERY_MIGRATION_KEY, '1');
        parsed.showBattery = false;
        parsed.showBatteryPercent = false;
      }
      return parsed;
    } catch {
      return DEFAULT_STATUS_BAR_CONFIG;
    }
  });

  const [dockTheme, setDockTheme] = useState<DockThemeConfig>(() => loadDockTheme());
  useEffect(() => {
    saveDockTheme(dockTheme);
  }, [dockTheme]);

  const [homeScreenApp, setHomeScreenApp] = useState<ActiveMacApp | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = window.localStorage.getItem(HOME_SCREEN_APP_KEY) as ActiveMacApp | null;
      return saved && saved !== 'precision-clock' ? saved : null;
    } catch {
      return null;
    }
  });

  const [snowEnabled, setSnowEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const raw =
        window.localStorage.getItem(SNOW_STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_SNOW_STORAGE_KEY);
      return raw === '1';
    } catch {
      return false;
    }
  });

  const [snowConfig, setSnowConfig] = useState<SnowSettingsConfig>(() => {
    if (typeof window === 'undefined') return DEFAULT_SNOW_CONFIG;
    try {
      const raw = window.localStorage.getItem(SNOW_CONFIG_KEY);
      return raw ? { ...DEFAULT_SNOW_CONFIG, ...JSON.parse(raw) } : DEFAULT_SNOW_CONFIG;
    } catch {
      return DEFAULT_SNOW_CONFIG;
    }
  });
  const [snowClearSignal, setSnowClearSignal] = useState(0);

  const [edgeConfig, setEdgeConfig] = useState<EdgeVisualizerConfig>(() => {
    if (typeof window === 'undefined') return DEFAULT_EDGE_CONFIG;
    try {
      const raw =
        window.localStorage.getItem(EDGE_STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_EDGE_STORAGE_KEY);
      if (!raw) return DEFAULT_EDGE_CONFIG;
      const parsed = JSON.parse(raw) as Partial<EdgeVisualizerConfig>;
      return {
        ...DEFAULT_EDGE_CONFIG,
        ...parsed,
        effectId: normalizeEdgeEffectId(parsed.effectId),
      };
    } catch {
      return DEFAULT_EDGE_CONFIG;
    }
  });

  const [cursorStyle, setCursorStyle] = useState<LinuxCursorId>(() => {
    if (typeof window === 'undefined') return 'default';
    try {
      const saved = (window.localStorage.getItem(CURSOR_STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_CURSOR_STORAGE_KEY)) as LinuxCursorId | null;
      return saved || 'default';
    } catch {
      return 'default';
    }
  });

  const [simultaneousAudio, setSimultaneousAudio] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const raw =
        window.localStorage.getItem(SIMULTANEOUS_AV_KEY) ||
        window.localStorage.getItem(LEGACY_SIMULTANEOUS_AV_KEY);
      return raw === null ? true : raw === '1';
    } catch {
      return true;
    }
  });

  const [quickNotes, setQuickNotes] = useState<QuickNoteItem[]>(() => loadQuickNotes());

  const [notifications, setNotifications] = useState<OsNotificationItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw =
        window.localStorage.getItem(NOTIFS_STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_NOTIFS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [appStoreOpen, setAppStoreOpen] = useState(false);
  const [geminiQuickOpen, setGeminiQuickOpen] = useState(false);
  const [aiRipple, setAiRipple] = useState<{ id: number; x: number; y: number } | null>(null);
  const aiRippleTimerRef = useRef<number | null>(null);
  const [fileExplorerOpen, setFileExplorerOpen] = useState(false);
  const [clipboardOpen, setClipboardOpen] = useState(false);
  const [snapOverlayOpen, setSnapOverlayOpen] = useState(false);
  const [activeSnapZone, setActiveSnapZone] = useState<WindowSnapZone>('default');
  const [clipboardItems, setClipboardItems] = useState<ClipboardItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem('catalyst_clipboard_history_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const spaceWindowsRef = useRef<
    Record<string, { openApps: ActiveMacApp[]; minimizedApps: ActiveMacApp[]; snapZone: WindowSnapZone }>
  >({});
  const [focusSchedules, setFocusSchedules] = useState<FocusScheduleRule[]>(() => {
    if (typeof window === 'undefined') return DEFAULT_FOCUS_SCHEDULES;
    try {
      const raw = window.localStorage.getItem('catalyst_focus_schedules_v1');
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_FOCUS_SCHEDULES;
    } catch {
      return DEFAULT_FOCUS_SCHEDULES;
    }
  });

  const [liveVideoInfo, setLiveVideoInfo] = useState<{
    video: VideoItem | null;
    isPlaying: boolean;
    togglePlay: () => void;
  }>({ video: null, isPlaying: false, togglePlay: () => {} });

  // One UI 17: Strictly Mutually Exclusive Live Pill (Now Bar vs Dynamic Island), Media Prefs, Battery & Torch
  const [livePillMode, setLivePillMode] = useState<LivePillMode>(() => {
    if (typeof window === 'undefined') return 'now-bar';
    try {
      const saved = window.localStorage.getItem(LIVE_PILL_MODE_KEY);
      return saved === 'none' || saved === 'now-bar' || saved === 'dynamic-island'
        ? saved
        : 'now-bar';
    } catch {
      return 'now-bar';
    }
  });

  const [nowBarConfig, setNowBarConfig] = useState<NowBarConfig>(() => {
    if (typeof window === 'undefined') return DEFAULT_NOW_BAR_CONFIG;
    try {
      const raw = window.localStorage.getItem(NOW_BAR_KEY);
      if (!raw) return DEFAULT_NOW_BAR_CONFIG;
      const parsed = JSON.parse(raw) as Partial<NowBarConfig>;
      return {
        ...DEFAULT_NOW_BAR_CONFIG,
        ...parsed,
        capsules: Array.isArray(parsed.capsules)
          ? parsed.capsules
          : DEFAULT_NOW_BAR_CONFIG.capsules,
      };
    } catch {
      return DEFAULT_NOW_BAR_CONFIG;
    }
  });

  const [dynamicIslandConfig, setDynamicIslandConfig] = useState<DynamicIslandConfig>(() => {
    if (typeof window === 'undefined') return DEFAULT_DYNAMIC_ISLAND_CONFIG;
    try {
      const raw = window.localStorage.getItem(DYNAMIC_ISLAND_KEY);
      return raw
        ? { ...DEFAULT_DYNAMIC_ISLAND_CONFIG, ...JSON.parse(raw) }
        : DEFAULT_DYNAMIC_ISLAND_CONFIG;
    } catch {
      return DEFAULT_DYNAMIC_ISLAND_CONFIG;
    }
  });

  const [oneUiPrefs, setOneUiPrefs] = useState<OneUiMediaPrefs>(() => {
    if (typeof window === 'undefined') return DEFAULT_ONEUI_MEDIA_PREFS;
    try {
      const raw = window.localStorage.getItem(ONEUI_MEDIA_PREFS_KEY);
      return raw ? { ...DEFAULT_ONEUI_MEDIA_PREFS, ...JSON.parse(raw) } : DEFAULT_ONEUI_MEDIA_PREFS;
    } catch {
      return DEFAULT_ONEUI_MEDIA_PREFS;
    }
  });

  const [batteryPct, setBatteryPct] = useState<number>(88);
  const [isCharging, setIsCharging] = useState<boolean>(false);
  const [flashlightActive, setFlashlightActive] = useState<boolean>(false);
  const [chargingAnimOpen, setChargingAnimOpen] = useState<boolean>(false);
  const [chargingConfig, setChargingConfig] = useState<ChargingAnimationConfig>(() =>
    loadChargingConfig()
  );
  const prevChargingRef = useRef<boolean | null>(null);
  const hasShownInitialChargeRef = useRef<boolean>(false);

  // 38 System Permissions + Kiosk (100) + Glass Modes + Pinned Web Apps + Alarms Studio
  const [systemPermissions, setSystemPermissions] = useState<SystemPermissionItem[]>(() =>
    loadSystemPermissions()
  );
  const [pinnedWebAppIds, setPinnedWebAppIds] = useState<string[]>(() => loadPinnedWebAppIds());
  const [customWebAppIcons, setCustomWebAppIcons] = useState<Record<string, string>>(() =>
    loadCustomWebAppIcons()
  );
  const [kioskState, setKioskState] = useState<KioskState>(() => loadKioskState());
  const [glassOsModeId, setGlassOsModeId] = useState<string>(() => {
    if (typeof window === 'undefined') return 'tahoe-liquid';
    try {
      return window.localStorage.getItem('catalyst_glass_os_mode_v1') || 'tahoe-liquid';
    } catch {
      return 'tahoe-liquid';
    }
  });
  const [alarms, setAlarms] = useState<CatalystAlarm[]>(() => loadAlarms());
  const [alarmStudioOpen, setAlarmStudioOpen] = useState<boolean>(false);
  const [ringingAlarm, setRingingAlarm] = useState<CatalystAlarm | null>(null);
  const notifHoverCloseTimerRef = useRef<number | null>(null);
  const alarmAudioElRef = useRef<HTMLAudioElement | null>(null);
  const alarmFadeTimerRef = useRef<number | null>(null);
  const alarmOscTimerRef = useRef<number | null>(null);

  // 24x7 Study Planner & Lifted Pomodoro State
  const [studyStore, setStudyStore] = useState<StudyStore>(() =>
    loadStudyStore(currentUser?.name || '')
  );
  const [pomoMode, setPomoMode] = useState<'focus' | 'short' | 'long'>('focus');
  const [pomoDurations, setPomoDurations] = useState({ focus: 25, short: 5, long: 15 });
  const [pomoSecondsLeft, setPomoSecondsLeft] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoSubjectId, setPomoSubjectId] = useState('');
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(
    () =>
      typeof window !== 'undefined' && 'Notification' in window
        ? window.Notification.permission
        : 'unsupported'
  );

  // Download progress
  const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});

  // Apple Logo Boot Screen (video intro remains removed per user preference)
  const [showIntroOverlay, setShowIntroOverlay] = useState<boolean>(true);
  const [powerState, setPowerState] = useState<PowerState>('on');
  const powerTimerRef = useRef<number | null>(null);
  const triggerPowerOff = useCallback(() => {
    setPowerState('powering-off');
    if (powerTimerRef.current) window.clearTimeout(powerTimerRef.current);
    powerTimerRef.current = window.setTimeout(() => setPowerState('off'), 2900);
  }, []);
  const handleWakeFromPower = useCallback(() => {
    if (powerTimerRef.current) {
      window.clearTimeout(powerTimerRef.current);
      powerTimerRef.current = null;
    }
    setPowerState('on');
  }, []);
  useEffect(() => {
    return () => {
      if (powerTimerRef.current) window.clearTimeout(powerTimerRef.current);
      if (aiRippleTimerRef.current) window.clearTimeout(aiRippleTimerRef.current);
    };
  }, []);
  useEffect(() => {
    try {
      window.localStorage.setItem('catalyst_clipboard_history_v1', JSON.stringify(clipboardItems));
    } catch {
      // ignore quota errors
    }
  }, [clipboardItems]);

  const handleTriggerGeminiAi = useCallback((origin: { x: number; y: number }) => {
    const id = Date.now();
    setAiRipple({ id, x: origin.x, y: origin.y });
    if (aiRippleTimerRef.current) window.clearTimeout(aiRippleTimerRef.current);
    aiRippleTimerRef.current = window.setTimeout(() => {
      setAiRipple((cur) => (cur && cur.id === id ? null : cur));
    }, 1150);
    setGeminiQuickOpen((v) => !v);
  }, []);

  const pushClipboardText = useCallback((text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const at = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setClipboardItems((prev) => {
      const filtered = prev.filter((i) => !(i.kind === 'text' && i.content === clean));
      const entry: ClipboardItem = {
        id: `cb-${Date.now()}`,
        kind: 'text',
        content: clean.slice(0, 4000),
        at,
      };
      return [entry, ...filtered].slice(0, 40);
    });
  }, []);

  // Capture copy / cut text & pasted images automatically into Clipboard History
  useEffect(() => {
    const onCopyOrCut = () => {
      const sel = window.getSelection?.()?.toString() || '';
      if (sel.trim()) pushClipboardText(sel);
    };
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file && file.size <= 300 * 1024) {
            const reader = new FileReader();
            reader.onload = () => {
              const at = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              const entry: ClipboardItem = {
                id: `cb-img-${Date.now()}`,
                kind: 'image',
                content: String(reader.result || ''),
                at,
              };
              setClipboardItems((prev) => [entry, ...prev].slice(0, 40));
            };
            reader.readAsDataURL(file);
          }
        }
      }
    };
    document.addEventListener('copy', onCopyOrCut);
    document.addEventListener('cut', onCopyOrCut);
    document.addEventListener('paste', onPaste);
    return () => {
      document.removeEventListener('copy', onCopyOrCut);
      document.removeEventListener('cut', onCopyOrCut);
      document.removeEventListener('paste', onPaste);
    };
  }, [pushClipboardText]);

  // True per-Space Virtual Desktop switching (saves & restores openApps, minimizedApps, snapZone)
  const handleSwitchSpace = useCallback(
    (targetId: string) => {
      if (targetId === activeDeskId) return;
      spaceWindowsRef.current[activeDeskId] = {
        openApps: [...openApps],
        minimizedApps: [...minimizedApps],
        snapZone: activeSnapZone,
      };
      setActiveDeskId(targetId);
      const saved = spaceWindowsRef.current[targetId];
      if (saved) {
        setOpenApps(saved.openApps);
        setMinimizedApps(saved.minimizedApps);
        setActiveSnapZone(saved.snapZone);
      } else {
        setOpenApps([]);
        setMinimizedApps([]);
        setActiveSnapZone('default');
      }
    },
    [activeDeskId, openApps, minimizedApps, activeSnapZone]
  );

  const handleAddSpace = useCallback(() => {
    const nextNum = desks.length + 1;
    const newId = `desk-${Date.now()}`;
    setDesks((prev) => [
      ...prev,
      { id: newId, name: `Space ${nextNum}`, splitRatio: 'single', primaryApp: 'music', secondaryApp: null },
    ]);
  }, [desks.length]);

  // Global hotkeys: Alt+V / Ctrl+Shift+V (Clipboard), Alt+Z (Snap Grid), Alt+1..9 & Ctrl+Alt+Arrows (Spaces)
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        setClipboardOpen((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        setClipboardOpen((v) => !v);
      } else if (e.altKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        setSnapOverlayOpen((v) => !v);
      } else if (e.altKey && !e.ctrlKey && !e.metaKey && /^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (desks[idx]) {
          e.preventDefault();
          handleSwitchSpace(desks[idx].id);
        }
      } else if (e.ctrlKey && e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        const curIdx = desks.findIndex((d) => d.id === activeDeskId);
        if (curIdx >= 0 && desks.length > 1) {
          const nextIdx =
            e.key === 'ArrowRight'
              ? (curIdx + 1) % desks.length
              : (curIdx - 1 + desks.length) % desks.length;
          handleSwitchSpace(desks[nextIdx].id);
        }
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [desks, activeDeskId, handleSwitchSpace]);

  useEffect(() => {
    try {
      window.localStorage.setItem('catalyst_focus_schedules_v1', JSON.stringify(focusSchedules));
    } catch {
      // ignore storage errors
    }
  }, [focusSchedules]);

  // Automatic Focus Schedule evaluator & snoozed notification resurfacer (runs every 30s)
  const autoFocusActiveRef = useRef(false);
  useEffect(() => {
    const checkSchedules = () => {
      const now = new Date();
      const day = now.getDay();
      const curMin = now.getHours() * 60 + now.getMinutes();
      const matched = focusSchedules.some((rule) => {
        if (!rule.enabled || !rule.days.includes(day)) return false;
        const [sh, sm] = rule.startTime.split(':').map(Number);
        const [eh, em] = rule.endTime.split(':').map(Number);
        if ([sh, sm, eh, em].some((v) => Number.isNaN(v))) return false;
        const startM = sh * 60 + sm;
        const endM = eh * 60 + em;
        return startM <= endM
          ? curMin >= startM && curMin < endM
          : curMin >= startM || curMin < endM;
      });
      if (matched && !autoFocusActiveRef.current) {
        autoFocusActiveRef.current = true;
        setAppearance((prev) => (prev.focusDnd ? prev : { ...prev, focusDnd: true }));
      } else if (!matched && autoFocusActiveRef.current) {
        autoFocusActiveRef.current = false;
        setAppearance((prev) => (prev.focusDnd ? { ...prev, focusDnd: false } : prev));
      }

      // Surface any snoozed notifications whose timer expired
      const nowTs = Date.now();
      setNotifications((prev) => {
        let changed = false;
        const next = prev.map((n) => {
          if (n.snoozedUntil && n.snoozedUntil <= nowTs) {
            changed = true;
            return { ...n, snoozedUntil: undefined, read: false };
          }
          return n;
        });
        return changed ? next : prev;
      });
    };
    checkSchedules();
    const timer = window.setInterval(checkSchedules, 30000);
    return () => window.clearInterval(timer);
  }, [focusSchedules]);

  const handleMarkAllNotifsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => (n.read ? n : { ...n, read: true })));
  }, []);
  const handleDismissNotif = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);
  const handleSnoozeNotif = useCallback((id: string, minutes: number) => {
    const until = Date.now() + minutes * 60 * 1000;
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, snoozedUntil: until, read: true } : n))
    );
  }, []);
  const handleReplyNotif = useCallback((id: string, text: string) => {
    const at = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === id
          ? { ...n, read: true, replies: [...(n.replies || []), { text, at }] }
          : n
      )
    );
  }, []);
  const [volumeHudVisible, setVolumeHudVisible] = useState<boolean>(false);
  const [playPulseIcon, setPlayPulseIcon] = useState<'play' | 'pause' | null>(null);
  const [toastAlert, setToastAlert] = useState<{
    title: string;
    body: string;
    category: OsNotificationItem['category'];
  } | null>(null);

  const ytHostRef = useRef<HTMLDivElement>(null);
  const ytDirectAudioRef = useRef<HTMLAudioElement>(null);
  const [ytDirectAudioUrl, setYtDirectAudioUrl] = useState<string | null>(null);
  const ytDirectActiveRef = useRef<boolean>(false);
  const ytDirectTrackIdRef = useRef<string | null>(null);
  const ytIframeTrackIdRef = useRef<string | null>(null);
  const failedDirectStreamIdsRef = useRef<Set<string>>(new Set());
  const ytAudioReqIdRef = useRef<number>(0);
  const ytPendingStartSecRef = useRef<number>(0);
  const userPausedRef = useRef<boolean>(false);
  const volumeHudTimeoutRef = useRef<number | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const pulseTimeoutRef = useRef<number | null>(null);
  const tapTimestampsRef = useRef<number[]>([]);
  const rightDragRef = useRef<{ startY: number; startVol: number } | null>(null);

  const activeTrack = useMemo<Track | null>(
    () => tracks.find((t) => t.id === activeTrackId) || tracks[0] || null,
    [tracks, activeTrackId]
  );

  const recommendedTrack = useMemo<Track | null>(
    () => tracks.find((t) => t.id !== activeTrack?.id) || tracks[0] || null,
    [tracks, activeTrack]
  );

  const recentHistory = useMemo(
    () =>
      recentHistoryIds
        .map((id) => tracks.find((t) => t.id === id))
        .filter((t): t is Track => Boolean(t)),
    [recentHistoryIds, tracks]
  );

  const sidePanelTracks = useMemo(() => {
    if (ytResults.length === 0) return tracks;
    const seen = new Set(ytResults.map((t) => t.id));
    return [...ytResults, ...tracks.filter((t) => !seen.has(t.id))];
  }, [ytResults, tracks]);

  const studyTimeLabel = useMemo(() => {
    const sessMins = studyStore.pomodoroSessions.reduce((acc, s) => acc + (s.durationMin || 25), 0);
    const taskMins = studyStore.tasks.filter((t) => t.completed).length * 20;
    const totalMins = Math.max(45, sessMins + taskMins);
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return `${h}h ${m}m`;
  }, [studyStore.pomodoroSessions, studyStore.tasks]);

  const notifSoundConfigRef = useRef(notifSoundConfig);
  notifSoundConfigRef.current = notifSoundConfig;
  const focusDndRef = useRef(appearance.focusDnd);
  focusDndRef.current = appearance.focusDnd;
  const lastNotifChimeAtRef = useRef(0);

  const showToast = useCallback(
    (
      msg: string,
      category: OsNotificationItem['category'] = 'system',
      title = 'Catalyst Notification'
    ) => {
      setToastAlert({ title, body: msg, category });
      const entry: OsNotificationItem = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        body: msg,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        category,
      };
      setNotifications((prev) => {
        if (prev[0] && prev[0].body === msg && prev[0].title === title) return prev;
        return [entry, ...prev].slice(0, 30);
      });
      const cfg = notifSoundConfigRef.current;
      const nowMs = Date.now();
      if (cfg.enabled && !focusDndRef.current && nowMs - lastNotifChimeAtRef.current >= 250) {
        lastNotifChimeAtRef.current = nowMs;
        audioEngine.playNotificationChime(cfg.tone, cfg.volumePct / 100);
      }
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = window.setTimeout(() => setToastAlert(null), 3200);
    },
    []
  );

  const handleResetWidgetPlacement = useCallback(() => {
    setHomeWidgetPositions(DEFAULT_HOME_WIDGET_POSITIONS);
    setHomeWidgetsVisible(DEFAULT_HOME_WIDGETS);
    setHomeResetSeq((n) => n + 1);
    showToast('Reset Home Screen widget placement & restored widgets', 'system', 'Home Widgets');
  }, [showToast]);

  const handleTestNotificationSound = useCallback(() => {
    const cfg = notifSoundConfigRef.current;
    audioEngine.playNotificationChime(cfg.tone, cfg.volumePct / 100);
    setToastAlert({
      title: 'Notification Sound',
      body: `Playing "${cfg.tone}" chime at ${cfg.volumePct}%`,
      category: 'system',
    });
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => setToastAlert(null), 2600);
  }, []);

  const handleChangeDockTheme = useCallback(
    (cfg: DockThemeConfig) => {
      setDockTheme(cfg);
      showToast(
        cfg.imageUrl ? 'Taskbar theme updated' : 'Taskbar theme removed',
        'system',
        'Taskbar'
      );
    },
    [showToast]
  );

  const connectivity = useDeviceConnectivity({
    wifiOn: appearance.wifiOn,
    bluetoothOn: appearance.bluetoothOn,
    onChangeWifiOn: (next) => setAppearance((prev) => ({ ...prev, wifiOn: next })),
    onChangeBluetoothOn: (next) => setAppearance((prev) => ({ ...prev, bluetoothOn: next })),
    onShowToast: (msg, title) => showToast(msg, 'system', title || 'Connectivity'),
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('catalyst_home_screensaver_v1', isHomeScreensaver ? '1' : '0');
    } catch {
      // ignore
    }
  }, [isHomeScreensaver]);

  useEffect(() => {
    try {
      if (homeScreenApp) {
        window.localStorage.setItem(HOME_SCREEN_APP_KEY, homeScreenApp);
      } else {
        window.localStorage.removeItem(HOME_SCREEN_APP_KEY);
      }
    } catch {
      // ignore
    }
  }, [homeScreenApp]);

  const openFullscreenScreensaver = useCallback(() => {
    setFullscreenNoDockApp(null);
    setStandbyMode(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);

  const handleChangeHomeScreenApp = useCallback(
    (app: ActiveMacApp | null) => {
      if (app === 'precision-clock') {
        setHomeScreenApp(null);
        openFullscreenScreensaver();
        return;
      }
      setHomeScreenApp(app);
      if (app) {
        showToast(`${app.toUpperCase()} set as Home Screen`, 'system', 'Home Screen');
      } else {
        showToast('Restored Default Frosted Desktop Home Screen', 'system', 'Home Screen');
      }
    },
    [openFullscreenScreensaver, showToast]
  );

  // Catch-all System Notification bridge (Browser Notification API, BroadcastChannel, SW, postMessage, Network)
  useEffect(() => {
    const cleanup = installSystemNotificationCatcher((captured) => {
      showToast(captured.body || captured.title, captured.category, captured.title);
    });
    return cleanup;
  }, [showToast]);

  const handleChangeLivePillMode = useCallback(
    (mode: LivePillMode) => {
      setLivePillMode(mode);
      showToast(
        mode === 'now-bar'
          ? 'Samsung Now Bar activated (Dynamic Island stopped)'
          : mode === 'dynamic-island'
          ? 'iOS Dynamic Island activated (Now Bar stopped)'
          : 'Live activity pill disabled',
        'system',
        'One UI 17'
      );
    },
    [showToast]
  );

  const handleUpdateOneUiPrefs = useCallback((patch: Partial<OneUiMediaPrefs>) => {
    if (patch.iconPack) {
      setStoredIconPack(patch.iconPack);
    }
    setOneUiPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const activeDesk = useMemo(
    () => desks.find((d) => d.id === activeDeskId) || desks[0],
    [desks, activeDeskId]
  );

  const visiblePrimaryApp =
    activeDesk.primaryApp &&
    openApps.includes(activeDesk.primaryApp) &&
    !minimizedApps.includes(activeDesk.primaryApp)
      ? activeDesk.primaryApp
      : null;

  const visibleSecondaryApp =
    activeDesk.splitRatio !== 'single' &&
    activeDesk.secondaryApp &&
    openApps.includes(activeDesk.secondaryApp) &&
    !minimizedApps.includes(activeDesk.secondaryApp) &&
    activeDesk.secondaryApp !== visiblePrimaryApp
      ? activeDesk.secondaryApp
      : null;

  const activeApp: ActiveMacApp | null = visiblePrimaryApp;

  const touchRecent = useCallback((app: ActiveMacApp) => {
    setRecentApps((prev) => [app, ...prev.filter((a) => a !== app)]);
    setOpenApps((prev) => (prev.includes(app) ? prev : [...prev, app]));
    setMinimizedApps((prev) => prev.filter((a) => a !== app));
  }, []);

  const handleSelectDockApp = useCallback(
    (app: ActiveMacApp) => {
      if (app === 'precision-clock') {
        openFullscreenScreensaver();
        return;
      }
      touchRecent(app);
      setFloatingPopupOpen(false);
      setFullscreenNoDockApp((cur) => (cur && cur !== app ? null : cur));
      setDesks((prev) =>
        prev.map((d) => {
          if (d.id !== activeDesk.id) return d;
          if (d.splitRatio !== 'single' && (d.primaryApp === app || d.secondaryApp === app)) {
            return d;
          }
          return { ...d, primaryApp: app };
        })
      );
    },
    [activeDesk.id, openFullscreenScreensaver, touchRecent]
  );

  const handleCloseWindow = useCallback(
    (app: ActiveMacApp) => {
      if (app === 'music') {
        setIsPlaying(false);
        audioEngine.pause();
        ytMusicController.pause();
        ytDirectAudioRef.current?.pause();
      }
      setFullscreenNoDockApp((cur) => (cur === app ? null : cur));
      setMaximizedApp((cur) => (cur === app ? null : cur));
      setMinimizedApps((prev) => prev.filter((a) => a !== app));
      setOpenApps((prev) => {
        if (!prev.includes(app) && homeScreenApp === app) {
          setHomeScreenApp(null);
        }
        const nextOpen = prev.filter((a) => a !== app);
        setDesks((ds) =>
          ds.map((d) => {
            if (d.id !== activeDesk.id) return d;
            if (d.secondaryApp === app) {
              return { ...d, splitRatio: 'single', secondaryApp: null };
            }
            if (d.primaryApp === app) {
              if (d.splitRatio !== 'single' && d.secondaryApp && nextOpen.includes(d.secondaryApp)) {
                return { ...d, primaryApp: d.secondaryApp, secondaryApp: null, splitRatio: 'single' };
              }
              const fallback = nextOpen[0] || app;
              return { ...d, primaryApp: fallback };
            }
            return d;
          })
        );
        return nextOpen;
      });
      showToast(`Closed ${app.toUpperCase()}`);
    },
    [activeDesk.id, homeScreenApp, showToast]
  );

  const handleMinimizeWindow = useCallback(
    (app: ActiveMacApp) => {
      setMinimizedApps((prev) => (prev.includes(app) ? prev : [...prev, app]));
      setFullscreenNoDockApp((cur) => (cur === app ? null : cur));
      setMaximizedApp((cur) => (cur === app ? null : cur));
      showToast(`Minimized ${app.toUpperCase()} to Dock`);
    },
    [showToast]
  );

  const handleToggleMaximizeWindow = useCallback(
    (app: ActiveMacApp) => {
      setFullscreenNoDockApp((cur) => (cur === app ? null : cur));
      setDesks((prev) =>
        prev.map((d) =>
          d.id === activeDesk.id && d.splitRatio !== 'single'
            ? { ...d, splitRatio: 'single', primaryApp: app }
            : d
        )
      );
      setMaximizedApp((cur) => (cur === app ? null : app));
    },
    [activeDesk.id]
  );

  const handleToggleFullscreenNoDock = useCallback(
    (app: ActiveMacApp) => {
      setFullscreenNoDockApp((cur) => {
        const next = cur === app ? null : app;
        if (next) {
          setMaximizedApp(null);
          setMinimizedApps((prev) => prev.filter((a) => a !== app));
          setDesks((prev) =>
            prev.map((d) =>
              d.id === activeDesk.id
                ? { ...d, splitRatio: 'single', primaryApp: app }
                : d
            )
          );
          showToast(
            `${app.toUpperCase()} Full Screen (Dock Hidden) — Press Esc or hold Green button to exit`,
            'system',
            'Window Manager'
          );
        } else {
          showToast('Exited Full Screen & restored Dock', 'system', 'Window Manager');
        }
        return next;
      });
    },
    [activeDesk.id, showToast]
  );

  useEffect(() => {
    if (!fullscreenNoDockApp) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setFullscreenNoDockApp(null);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [fullscreenNoDockApp]);

  const handleSnapApp = useCallback(
    (app: ActiveMacApp, side: 'left' | 'right') => {
      touchRecent(app);
      setMaximizedApp(null);
      setFloatingPopupOpen(false);
      setDesks((prev) =>
        prev.map((d) => {
          if (d.id !== activeDesk.id) return d;
          const allCandidates: ActiveMacApp[] = [
            ...recentApps,
            'study',
            'pdf',
            'browser',
            'music',
            'video',
            'zen-ring',
          ];
          const otherFallback =
            allCandidates.find((x) => x !== app) || (app === 'study' ? 'pdf' : 'study');

          if (side === 'left') {
            const right =
              d.secondaryApp && d.secondaryApp !== app
                ? d.secondaryApp
                : d.primaryApp !== app
                ? d.primaryApp
                : otherFallback;
            touchRecent(right);
            return {
              ...d,
              splitRatio: d.splitRatio === 'single' ? '50-50' : d.splitRatio,
              primaryApp: app,
              secondaryApp: right,
            };
          }
          const left =
            d.primaryApp && d.primaryApp !== app
              ? d.primaryApp
              : d.secondaryApp && d.secondaryApp !== app
              ? d.secondaryApp
              : otherFallback;
          touchRecent(left);
          return {
            ...d,
            splitRatio: d.splitRatio === 'single' ? '50-50' : d.splitRatio,
            primaryApp: left,
            secondaryApp: app,
          };
        })
      );
    },
    [activeDesk.id, recentApps, touchRecent]
  );

  const handleQuickToggleSplit = useCallback(() => {
    setMaximizedApp(null);
    setDesks((prev) =>
      prev.map((d) => {
        if (d.id !== activeDesk.id) return d;
        if (d.splitRatio !== 'single') {
          return { ...d, splitRatio: 'single' };
        }
        const partner =
          d.secondaryApp && d.secondaryApp !== d.primaryApp
            ? d.secondaryApp
            : recentApps.find((x) => x !== d.primaryApp) || 'study';
        touchRecent(d.primaryApp);
        touchRecent(partner);
        return { ...d, splitRatio: '50-50', secondaryApp: partner };
      })
    );
  }, [activeDesk.id, recentApps, touchRecent]);

  // Apply live glass transparency, dock transparency, blur, tint, border, saturation, radius & accessibility modes
  useEffect(() => {
    const root = document.documentElement;
    const tint =
      GLASS_TINT_SWATCHES.find((t) => t.id === (appearance.glassTint ?? 'crystal')) ||
      GLASS_TINT_SWATCHES[0];
    root.style.setProperty('--semii-glass-alpha', String(appearance.transparencyPct / 100));
    root.style.setProperty('--semii-glass-blur', `${appearance.blurPx}px`);
    root.style.setProperty('--semii-glass-tint-rgb', tint.rgb);
    root.style.setProperty(
      '--semii-glass-border-alpha',
      String(((appearance.glassBorderPct ?? 24) / 100).toFixed(2))
    );
    root.style.setProperty(
      '--semii-glass-saturate',
      `${appearance.glassSaturationPct ?? 140}%`
    );
    root.style.setProperty('--semii-glass-radius', `${appearance.glassRadiusPx ?? 28}px`);
    root.style.setProperty(
      '--semii-glass-specular',
      appearance.glassSpecularShine === false ? '0' : '0.3'
    );
    applyUiButtonPalette(
      appearance.darkModeEnabled && appearance.darkModeAccentColor
        ? appearance.darkModeAccentColor
        : appearance.accentColor,
      root
    );
    root.style.setProperty(
      '--catalyst-dock-alpha',
      String((appearance.dockTransparencyPct ?? 22) / 100)
    );
    root.style.setProperty('--catalyst-dock-blur', `${appearance.blurPx}px`);
    root.classList.toggle('glass-no-tilt', appearance.glassHoverTilt === false);
    root.classList.toggle('glass-high-contrast', Boolean(appearance.glassHighContrast));
    root.classList.toggle('no-floating-anims', Boolean(appearance.disableFloatingAnimations));
    root.classList.toggle('catalyst-dark-ui', Boolean(appearance.darkModeEnabled));
    root.style.setProperty('--catalyst-dark-tint', appearance.darkModeTintColor || '#0a0c12');
    root.style.setProperty('--catalyst-dark-blur', `${appearance.darkModeBlurPx ?? 30}px`);
    root.style.setProperty(
      '--catalyst-dark-alpha',
      String(((appearance.darkModeTransparencyPct ?? 78) / 100).toFixed(2))
    );
    root.style.setProperty(
      '--catalyst-dark-border-alpha',
      String(((appearance.darkModeBorderPct ?? 14) / 100).toFixed(2))
    );
    root.style.setProperty(
      '--catalyst-dark-accent',
      appearance.darkModeAccentColor || appearance.accentColor || '#6ee7b7'
    );
    try {
      window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(appearance));
    } catch {
      // ignore
    }
  }, [appearance]);

  // Persist Study Store & Recent Music Library
  useEffect(() => {
    saveStudyStore(studyStore);
  }, [studyStore]);

  useEffect(() => {
    saveRecentTracks(tracks);
  }, [tracks]);

  useEffect(() => {
    saveRecentTrackIds(recentHistoryIds);
  }, [recentHistoryIds]);

  useEffect(() => {
    saveCustomPlaylists(customPlaylists);
  }, [customPlaylists]);

  useEffect(() => {
    saveQuickNotes(quickNotes);
  }, [quickNotes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SNOW_STORAGE_KEY, snowEnabled ? '1' : '0');
    } catch {
      // ignore
    }
  }, [snowEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SNOW_CONFIG_KEY, JSON.stringify(snowConfig));
    } catch {
      // ignore
    }
  }, [snowConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(EDGE_STORAGE_KEY, JSON.stringify(edgeConfig));
    } catch {
      // ignore
    }
  }, [edgeConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIMULTANEOUS_AV_KEY, simultaneousAudio ? '1' : '0');
    } catch {
      // ignore
    }
  }, [simultaneousAudio]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NOTIFS_STORAGE_KEY, JSON.stringify(notifications));
    } catch {
      // ignore
    }
  }, [notifications]);

  useEffect(() => {
    saveHomeClockConfig(clockConfig);
  }, [clockConfig]);

  useEffect(() => {
    saveLockClockConfig(lockClockConfig);
  }, [lockClockConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HOME_WIDGETS_KEY, JSON.stringify(homeWidgetsVisible));
    } catch {
      // ignore
    }
  }, [homeWidgetsVisible]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SCREENSAVER_IDLE_KEY, String(screensaverIdleSec));
    } catch {
      // ignore
    }
  }, [screensaverIdleSec]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SHORTCUTS_ENABLED_KEY, shortcutsEnabled ? '1' : '0');
    } catch {
      // ignore
    }
  }, [shortcutsEnabled]);

  useEffect(() => {
    if (!currentUser || isLocked || standbyMode || screensaverIdleSec <= 0) return;
    let timer = window.setTimeout(() => setStandbyMode(true), screensaverIdleSec * 1000);
    const resetIdle = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setStandbyMode(true), screensaverIdleSec * 1000);
    };
    window.addEventListener('pointerdown', resetIdle, { passive: true });
    window.addEventListener('keydown', resetIdle, { passive: true });
    window.addEventListener('wheel', resetIdle, { passive: true });
    window.addEventListener('touchstart', resetIdle, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', resetIdle);
      window.removeEventListener('keydown', resetIdle);
      window.removeEventListener('wheel', resetIdle);
      window.removeEventListener('touchstart', resetIdle);
    };
  }, [currentUser, isLocked, standbyMode, screensaverIdleSec]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MAGIC_POINTER_KEY, JSON.stringify(magicPointer));
    } catch {
      // ignore
    }
  }, [magicPointer]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STATUS_BAR_KEY, JSON.stringify(statusBarConfig));
    } catch {
      // ignore
    }
  }, [statusBarConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LIVE_PILL_MODE_KEY, livePillMode);
    } catch {
      // ignore
    }
  }, [livePillMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NOW_BAR_KEY, JSON.stringify(nowBarConfig));
    } catch {
      // ignore
    }
  }, [nowBarConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DYNAMIC_ISLAND_KEY, JSON.stringify(dynamicIslandConfig));
    } catch {
      // ignore
    }
  }, [dynamicIslandConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ONEUI_MEDIA_PREFS_KEY, JSON.stringify(oneUiPrefs));
    } catch {
      // ignore
    }
  }, [oneUiPrefs]);

  useEffect(() => {
    const navAny = navigator as Navigator & {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (ev: string, fn: () => void) => void;
        removeEventListener: (ev: string, fn: () => void) => void;
      }>;
    };
    if (!navAny.getBattery) return;
    let disposed = false;
    let batRef: Awaited<ReturnType<NonNullable<typeof navAny.getBattery>>> | null = null;
    const sync = () => {
      if (!batRef || disposed) return;
      const pct = Math.round(batRef.level * 100);
      setBatteryPct(pct);
      const nextCharging = Boolean(batRef.charging);
      if (prevChargingRef.current === false && nextCharging) {
        setChargingAnimOpen(true);
        showToast(`Charger connected · ${pct}% Fast Charging`, 'system', 'Power');
      }
      prevChargingRef.current = nextCharging;
      setIsCharging(nextCharging);
    };
    navAny
      .getBattery()
      .then((bat) => {
        if (disposed) return;
        batRef = bat;
        prevChargingRef.current = false;
        sync();
        bat.addEventListener('levelchange', sync);
        bat.addEventListener('chargingchange', sync);
      })
      .catch(() => {});
    return () => {
      disposed = true;
      batRef?.removeEventListener('levelchange', sync);
      batRef?.removeEventListener('chargingchange', sync);
    };
  }, [showToast]);

  useEffect(() => {
    if (currentUser && !showIntroOverlay && isCharging && !hasShownInitialChargeRef.current) {
      hasShownInitialChargeRef.current = true;
      setChargingAnimOpen(true);
    }
  }, [currentUser, showIntroOverlay, isCharging]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MUSIC_THEME_KEY, musicTheme);
    } catch {
      // ignore
    }
  }, [musicTheme]);

  useEffect(() => {
    try {
      window.localStorage.setItem('catalyst_media_blur_px', String(mediaBlurPx));
      window.localStorage.setItem('catalyst_media_opacity_pct', String(mediaOpacityPct));
    } catch {
      // ignore
    }
  }, [mediaBlurPx, mediaOpacityPct]);

  useEffect(() => {
    saveSystemPermissions(systemPermissions);
  }, [systemPermissions]);

  useEffect(() => {
    savePinnedWebAppIds(pinnedWebAppIds);
  }, [pinnedWebAppIds]);

  useEffect(() => {
    saveCustomWebAppIcons(customWebAppIcons);
  }, [customWebAppIcons]);

  useEffect(() => {
    saveKioskState(kioskState);
  }, [kioskState]);

  useEffect(() => {
    try {
      window.localStorage.setItem('catalyst_glass_os_mode_v1', glassOsModeId);
    } catch {
      // ignore
    }
  }, [glassOsModeId]);

  // Active Kiosk Mode Runtime Enforcement (WakeLock, Context Menu, Text Selection, Shortcut Guards)
  useEffect(() => {
    if (!kioskState.enabled) {
      document.body.classList.remove('select-none');
      return;
    }

    let wakeSentinel: { release: () => Promise<void> } | null = null;
    const navAny = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    const acquireWakeLock = () => {
      if (kioskState.options.kiosk_071 && navAny.wakeLock?.request) {
        navAny.wakeLock
          .request('screen')
          .then((s) => {
            wakeSentinel = s;
          })
          .catch(() => {});
      }
    };
    acquireWakeLock();

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && kioskState.options.kiosk_079) {
        acquireWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    if (kioskState.options.kiosk_022) {
      document.body.classList.add('select-none');
    } else {
      document.body.classList.remove('select-none');
    }

    const onCtx = (e: MouseEvent) => {
      if (!kioskState.options.kiosk_021) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      e.preventDefault();
    };
    document.addEventListener('contextmenu', onCtx);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase();
        if (k === 's' && kioskState.options.kiosk_023) e.preventDefault();
        if (k === 'p' && kioskState.options.kiosk_024) e.preventDefault();
        if (k === 'u' && kioskState.options.kiosk_025) e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.classList.remove('select-none');
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('contextmenu', onCtx);
      window.removeEventListener('keydown', onKeyDown);
      if (wakeSentinel && kioskState.options.kiosk_077) {
        void wakeSentinel.release().catch(() => {});
      }
    };
  }, [kioskState]);

  useEffect(() => {
    saveAlarms(alarms);
  }, [alarms]);

  useEffect(() => {
    saveChargingConfig(chargingConfig);
  }, [chargingConfig]);

  useEffect(() => {
    let active = true;
    probeAllNativePermissions(loadSystemPermissions())
      .then((updated) => {
        if (active) setSystemPermissions(updated);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(HIDDEN_DOCK_APPS_KEY, JSON.stringify(hiddenDockApps));
    } catch {
      // ignore
    }
  }, [hiddenDockApps]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PINNED_TASKBAR_OS_APPS_KEY, JSON.stringify(pinnedOsApps));
    } catch {
      // ignore
    }
  }, [pinnedOsApps]);

  const handleTogglePinOsApp = useCallback(
    (app: ActiveMacApp) => {
      setPinnedOsApps((prev) => {
        const exists = prev.includes(app);
        const next = exists ? prev.filter((a) => a !== app) : [...prev, app];
        showToast(
          exists
            ? `Unpinned ${app.toUpperCase()} from Taskbar`
            : `Pinned ${app.toUpperCase()} to Taskbar`,
          'system',
          'Taskbar'
        );
        return next;
      });
      setHiddenDockApps((prev) => prev.filter((a) => a !== app));
    },
    [showToast]
  );

  const handleHideDockApp = useCallback(
    (app: ActiveMacApp) => {
      setPinnedOsApps((prev) => prev.filter((a) => a !== app));
      setHiddenDockApps((prev) => (prev.includes(app) ? prev : [...prev, app]));
      showToast(
        `Removed ${app.toUpperCase()} from Taskbar (pin back anytime from Start Menu)`,
        'system',
        'Taskbar'
      );
    },
    [showToast]
  );

  const handleToggleHideDockApp = useCallback((app: ActiveMacApp) => {
    setPinnedOsApps((prev) =>
      prev.includes(app) ? prev.filter((a) => a !== app) : [...prev, app]
    );
    setHiddenDockApps((prev) =>
      prev.includes(app) ? prev.filter((a) => a !== app) : [...prev, app]
    );
  }, []);

  const handleRestoreAllDockApps = useCallback(() => {
    setPinnedOsApps(DEFAULT_PINNED_TASKBAR_APPS);
    setHiddenDockApps([]);
    showToast('Restored default apps to Taskbar', 'system', 'Taskbar');
  }, [showToast]);

  useEffect(() => {
    saveClockLooks(savedClockLooks);
  }, [savedClockLooks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WALLPAPER_PRESET_KEY, wallpaperPreset);
    } catch {
      // ignore
    }
  }, [wallpaperPreset]);

  useEffect(() => {
    let mounted = true;
    listSavedLocalWallpapers().then((items) => {
      if (!mounted) {
        items.forEach((it) => URL.revokeObjectURL(it.objectUrl));
        return;
      }
      setSavedLocalWallpapers(items);
      const activeId = getActiveLocalWallpaperId();
      if (activeId) {
        const found = items.find((it) => it.id === activeId);
        if (found) {
          setActiveLocalWallpaperIdState(found.id);
          setCustomWallpaperUrl(found.objectUrl);
          setCustomWallpaperType(found.kind);
          setWallpaperPreset('custom-upload');
        }
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleShuffleWallpaperNow = useCallback(() => {
    const pool =
      wallpaperShuffle.pool === 'normal'
        ? NORMAL_OS_WALLPAPERS.map((w) => w.id)
        : wallpaperShuffle.pool === 'live-anime'
        ? LIVE_ANIME_WALLPAPERS.map((w) => w.id)
        : wallpaperShuffle.pool === 'unique-and-curated'
        ? WALLPAPER_OPTIONS.filter(
            (w) => w.category === 'unique' || w.category === 'ambient'
          ).map((w) => w.id)
        : WALLPAPER_OPTIONS.map((w) => w.id);
    const candidates = pool.filter((id) => id !== wallpaperPreset);
    const source = candidates.length > 0 ? candidates : pool;
    const picked = source[Math.floor(Math.random() * source.length)] as WallpaperPreset;
    if (!picked) return;
    setActiveLocalWallpaperId(null);
    setActiveLocalWallpaperIdState(null);
    setWallpaperPreset(picked);
  }, [wallpaperShuffle.pool, wallpaperPreset]);

  useEffect(() => {
    saveWallpaperShuffleConfig(wallpaperShuffle);
  }, [wallpaperShuffle]);

  useEffect(() => {
    if (!wallpaperShuffle.enabled || wallpaperShuffle.intervalSec <= 0) return;
    const id = window.setInterval(() => {
      handleShuffleWallpaperNow();
    }, wallpaperShuffle.intervalSec * 1000);
    return () => clearInterval(id);
  }, [wallpaperShuffle.enabled, wallpaperShuffle.intervalSec, handleShuffleWallpaperNow]);

  // Wallpaper-Adaptive Depth Clock analysis (debounced to keep sliders lag-free)
  useEffect(() => {
    let cancelled = false;
    const src = resolveWallpaperPreviewSrc(
      wallpaperPreset,
      customWallpaperUrl,
      customWallpaperType
    );

    const timer = window.setTimeout(() => {
      analyzeWallpaperForClock(src, {
        horizonCutoffPct: clockConfig.horizonCutoffPct,
        edgeSensitivityPct: clockConfig.edgeSensitivityPct,
        maskShape: clockConfig.maskShape,
        depthEnabled: clockConfig.depthEnabled,
      }).then((res) => {
        if (!cancelled) setClockAnalysis(res);
      });
    }, 100);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    wallpaperPreset,
    customWallpaperUrl,
    customWallpaperType,
    clockConfig.horizonCutoffPct,
    clockConfig.edgeSensitivityPct,
    clockConfig.maskShape,
    clockConfig.depthEnabled,
  ]);

  // Independent Lock Screen Clock analysis
  useEffect(() => {
    let cancelled = false;
    const src = resolveWallpaperPreviewSrc(
      wallpaperPreset,
      customWallpaperUrl,
      customWallpaperType
    );

    const timer = window.setTimeout(() => {
      analyzeWallpaperForClock(src, {
        horizonCutoffPct: lockClockConfig.horizonCutoffPct,
        edgeSensitivityPct: lockClockConfig.edgeSensitivityPct,
        maskShape: lockClockConfig.maskShape,
        depthEnabled: lockClockConfig.depthEnabled,
      }).then((res) => {
        if (!cancelled) setLockClockAnalysis(res);
      });
    }, 100);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    wallpaperPreset,
    customWallpaperUrl,
    customWallpaperType,
    lockClockConfig.horizonCutoffPct,
    lockClockConfig.edgeSensitivityPct,
    lockClockConfig.maskShape,
    lockClockConfig.depthEnabled,
  ]);

  // Apply 10 Linux Mouse Cursor Styles globally
  useEffect(() => {
    try {
      window.localStorage.setItem(CURSOR_STORAGE_KEY, cursorStyle);
    } catch {
      // ignore
    }
    const styleId = 'catalyst-linux-cursor';
    let el = document.getElementById(styleId) as HTMLStyleElement | null;
    if (cursorStyle === 'default') {
      if (el) el.remove();
      return;
    }
    const meta = LINUX_CURSORS.find((c) => c.id === cursorStyle);
    if (!meta) return;
    if (!el) {
      el = document.createElement('style');
      el.id = styleId;
      document.head.appendChild(el);
    }
    el.textContent = `
      html, body, body * { cursor: ${meta.pointerDataUrl}, auto !important; }
      button, a, [role="button"], input[type="range"], input[type="checkbox"], select {
        cursor: ${meta.linkDataUrl}, pointer !important;
      }
      input[type="text"], input[type="search"], input[type="time"], input[type="date"], textarea {
        cursor: text !important;
      }
    `;
  }, [cursorStyle]);

  // Trigger pulse animation on .soundbeats-shell range slider value changes
  useEffect(() => {
    const timers = new WeakMap<HTMLInputElement, number>();
    const onRangeInput = (e: Event) => {
      const target = e.target;
      if (
        !(target instanceof HTMLInputElement) ||
        target.type !== 'range' ||
        !target.closest('.soundbeats-shell')
      ) {
        return;
      }
      const prevTimer = timers.get(target);
      if (prevTimer !== undefined) {
        window.clearTimeout(prevTimer);
      }
      target.classList.remove('is-range-pulsing');
      void target.offsetWidth;
      target.classList.add('is-range-pulsing');
      const nextTimer = window.setTimeout(() => {
        target.classList.remove('is-range-pulsing');
        timers.delete(target);
      }, 430);
      timers.set(target, nextTimer);
    };
    document.addEventListener('input', onRangeInput, true);
    return () => document.removeEventListener('input', onRangeInput, true);
  }, []);

  // Pointer-reactive spring hover tilt & radial glow for .soundbeats-shell containers
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let activeShell: HTMLElement | null = null;
    const resetShell = (shell: HTMLElement | null) => {
      if (!shell) return;
      shell.style.removeProperty('--shell-tilt-x');
      shell.style.removeProperty('--shell-tilt-y');
      shell.style.removeProperty('--shell-glow-x');
      shell.style.removeProperty('--shell-glow-y');
    };
    const onPointerMove = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const shell = target?.closest('.soundbeats-shell') as HTMLElement | null;
      if (!shell) {
        if (activeShell) {
          resetShell(activeShell);
          activeShell = null;
        }
        return;
      }
      if (activeShell && activeShell !== shell) {
        resetShell(activeShell);
      }
      activeShell = shell;
      const rect = shell.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const tiltY = (px - 0.5) * 2.2;
      const tiltX = (0.5 - py) * 1.8;
      shell.style.setProperty('--shell-glow-x', `${(px * 100).toFixed(1)}%`);
      shell.style.setProperty('--shell-glow-y', `${(py * 100).toFixed(1)}%`);
      shell.style.setProperty('--shell-tilt-x', `${tiltX.toFixed(2)}deg`);
      shell.style.setProperty('--shell-tilt-y', `${tiltY.toFixed(2)}deg`);
    };
    const onWindowLeave = () => {
      resetShell(activeShell);
      activeShell = null;
    };
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('blur', onWindowLeave);
    return () => {
      document.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('blur', onWindowLeave);
      resetShell(activeShell);
    };
  }, []);

  // Windows-like Task View & Virtual Desk gestures (3-finger touch swipes + Ctrl+Alt+Left/Right)
  useEffect(() => {
    if (!currentUser || isLocked) return;
    let startX = 0;
    let startY = 0;
    let trackingThreeFingers = false;

    const cycleDesk = (dir: -1 | 1) => {
      if (desks.length <= 1) return;
      const idx = desks.findIndex((d) => d.id === activeDeskId);
      const nextIdx = (idx + dir + desks.length) % desks.length;
      const nextDesk = desks[nextIdx];
      if (!nextDesk) return;
      setActiveDeskId(nextDesk.id);
      showToast(`Switched to ${nextDesk.name}`, 'system', 'Task View');
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 3) {
        trackingThreeFingers = true;
        const avgX =
          (e.touches[0].clientX + e.touches[1].clientX + e.touches[2].clientX) / 3;
        const avgY =
          (e.touches[0].clientY + e.touches[1].clientY + e.touches[2].clientY) / 3;
        startX = avgX;
        startY = avgY;
      } else {
        trackingThreeFingers = false;
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (!trackingThreeFingers || e.changedTouches.length === 0) return;
      trackingThreeFingers = false;
      const endX = e.changedTouches[0].clientX;
      const endY = e.changedTouches[0].clientY;
      const dx = endX - startX;
      const dy = endY - startY;
      if (Math.abs(dy) > 55 && Math.abs(dy) > Math.abs(dx)) {
        if (dy < 0) {
          setDesksOverviewOpen(true);
        } else if (desksOverviewOpen) {
          setDesksOverviewOpen(false);
        } else if (activeApp) {
          handleMinimizeWindow(activeApp);
        }
      } else if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy)) {
        cycleDesk(dx < 0 ? 1 : -1);
      }
    };

    const onDeskKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.altKey && e.code === 'ArrowRight') {
        e.preventDefault();
        cycleDesk(1);
      } else if (e.ctrlKey && e.altKey && e.code === 'ArrowLeft') {
        e.preventDefault();
        cycleDesk(-1);
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onDeskKey);
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onDeskKey);
    };
  }, [currentUser, isLocked, desks, activeDeskId, desksOverviewOpen, activeApp, handleMinimizeWindow, showToast]);

  const handleSaveAiToNotes = useCallback(
    (title: string, body: string) => {
      const note: QuickNoteItem = {
        id: `note-${Date.now()}`,
        title: title || 'AI Note',
        body,
        pinned: true,
        color: '#6ee7b7',
        updatedAt: new Date().toISOString(),
      };
      setQuickNotes((prev) => [note, ...prev]);
      showToast(`Saved "${note.title}" to Quick Notes`, 'ai', 'Quick Notes');
    },
    [showToast]
  );

  // Desktop Notification Helper
  const sendDesktopNotification = useCallback(
    (title: string, body: string) => {
      if (appearance.focusDnd) return;
      showToast(body, 'study', title);
      createInternalBrowserNotification(title, body);
    },
    [appearance.focusDnd, showToast]
  );

  const handleRequestNotifPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifPermission('unsupported');
      showToast('Browser Desktop Notifications unavailable — in-app alerts remain active');
      return;
    }
    try {
      const perm = await window.Notification.requestPermission();
      setNotifPermission(perm);
      showToast(
        perm === 'granted'
          ? 'Desktop notifications enabled for 24×7 Study Tasks & Pomodoro'
          : 'Notification permission dismissed — using in-app alerts'
      );
    } catch {
      showToast('Using in-app study alerts');
    }
  }, [showToast]);

  const handleCompletePomodoro = useCallback(
    (session: PomodoroSession) => {
      setStudyStore((prev) => ({
        ...prev,
        pomodoroSessions: [session, ...prev.pomodoroSessions],
        subjects:
          session.mode === 'focus' && session.subjectId
            ? prev.subjects.map((s) =>
                s.id === session.subjectId
                  ? { ...s, loggedMinutes: s.loggedMinutes + session.durationMin }
                  : s
              )
            : prev.subjects,
      }));
    },
    []
  );

  // Lifted Pomodoro Ticker
  useEffect(() => {
    if (!pomoRunning) return;
    const id = window.setInterval(() => {
      setPomoSecondsLeft((prev) => {
        if (prev <= 1) {
          setPomoRunning(false);
          const mins = pomoDurations[pomoMode];
          handleCompletePomodoro({
            id: `pom-${Date.now()}`,
            mode: pomoMode,
            durationMin: mins,
            subjectId: pomoSubjectId,
            completedAt: new Date().toISOString(),
          });
          sendDesktopNotification(
            pomoMode === 'focus' ? '🎯 ✅ Focus Block Complete!' : '☕ ✨ Break Complete!',
            `⏰ ${mins} min ${pomoMode} timer finished. Great momentum! 🔥`
          );
          const nextMode = pomoMode === 'focus' ? 'short' : 'focus';
          setPomoMode(nextMode);
          return pomoDurations[nextMode] * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [pomoRunning, pomoMode, pomoDurations, pomoSubjectId, handleCompletePomodoro, sendDesktopNotification]);

  // 24x7 Study Planner Alarm Scheduler for EVERY Work (checks every 15s)
  useEffect(() => {
    const playWorkChime = () => {
      if (appearance.focusDnd) return;
      try {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctx();
        [587.33, 739.99, 880].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          const start = ctx.currentTime + idx * 0.13;
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.44);
        });
      } catch {
        // ignore audio context errors before user gesture
      }
    };

    const checkDueTasks = () => {
      const today = getTodayDateStr();
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const todayDayName = getDayOfWeekFromDateStr(today);
      const stamp = `${today}_${hhmm}`;
      const headsUpStamp = `${today}_pre5_${hhmm}`;

      const dueStartOrCustom = studyStore.tasks.filter((t) => {
        if (t.completed || t.inboxUnscheduled) return false;
        const matchesDay = t.dateStr === today || t.dayOfWeek === todayDayName;
        if (!matchesDay) return false;
        // Fire for EVERY scheduled work at start time or custom alarm time
        const hitsStart = t.startTime === hhmm;
        const hitsCustom = Boolean(t.customAlarmEnabled && t.customAlarmTime === hhmm);
        return (hitsStart || hitsCustom) && t.notifiedKey !== stamp;
      });

      const dueHeadsUp = studyStore.tasks.filter((t) => {
        if (t.completed || t.inboxUnscheduled) return false;
        const matchesDay = t.dateStr === today || t.dayOfWeek === todayDayName;
        if (!matchesDay) return false;
        const startMin = timeToMinutes(t.startTime);
        return startMin - nowMin === 5 && t.headsUpKey !== headsUpStamp;
      });

      if (dueStartOrCustom.length > 0 || dueHeadsUp.length > 0) {
        if (dueStartOrCustom.length > 0) {
          playWorkChime();
        }

        dueStartOrCustom.forEach((task) => {
          const emoji = getWorkEmoji(task.category, task.title);
          const alarmAt =
            task.customAlarmEnabled && task.customAlarmTime === hhmm
              ? task.customAlarmTime
              : task.startTime;
          sendDesktopNotification(
            `${task.starred ? '⭐ ' : ''}⏰ ${emoji} Work Alarm: ${task.title}`,
            `🔔 Starting now (${formatTime12h(alarmAt)} – ${formatTime12h(task.endTime)}) · Stay focused! 🚀`
          );
        });

        dueHeadsUp.forEach((task) => {
          const emoji = getWorkEmoji(task.category, task.title);
          sendDesktopNotification(
            `⏳ ${emoji} Upcoming Work in 5 Min`,
            `🔔 ${task.title} starts at ${formatTime12h(task.startTime)} 📚`
          );
        });

        setStudyStore((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => ({
            ...t,
            notifiedKey: dueStartOrCustom.some((d) => d.id === t.id) ? stamp : t.notifiedKey,
            headsUpKey: dueHeadsUp.some((d) => d.id === t.id) ? headsUpStamp : t.headsUpKey,
          })),
        }));
      }
    };

    checkDueTasks();
    const id = window.setInterval(checkDueTasks, 15000);
    return () => clearInterval(id);
  }, [studyStore.tasks, sendDesktopNotification, appearance.focusDnd]);

  // Full Long-Song Alarm Audio Engine + Snooze / Dismiss + 1s Alarm Ticker
  const stopAlarmRinging = useCallback(() => {
    if (alarmFadeTimerRef.current) {
      window.clearInterval(alarmFadeTimerRef.current);
      alarmFadeTimerRef.current = null;
    }
    if (alarmOscTimerRef.current) {
      window.clearInterval(alarmOscTimerRef.current);
      alarmOscTimerRef.current = null;
    }
    if (alarmAudioElRef.current) {
      try {
        alarmAudioElRef.current.pause();
        if (alarmAudioElRef.current.src.startsWith('blob:')) {
          URL.revokeObjectURL(alarmAudioElRef.current.src);
        }
      } catch {
        // ignore
      }
      alarmAudioElRef.current = null;
    }
  }, []);

  const startAlarmRinging = useCallback(
    async (alarm: CatalystAlarm) => {
      stopAlarmRinging();
      setRingingAlarm(alarm);
      sendDesktopNotification(
        `⏰ Alarm: ${alarm.label || 'Catalyst Alarm'}`,
        `Playing ${alarm.songTitle} · Tap Dismiss or Snooze`
      );

      let audioUrl: string | null = null;
      if (alarm.songSource === 'custom-file' && alarm.customAudioId) {
        audioUrl = await getCustomAlarmAudioUrl(alarm.customAudioId).catch(() => null);
      } else if (alarm.songSource === 'library' && alarm.songId) {
        const libTrack = tracks.find((t) => t.id === alarm.songId);
        if (libTrack?.localAudioUrl) {
          audioUrl = libTrack.localAudioUrl;
        }
      }

      const fadeSec = Math.max(1, alarm.fadeInSec || 12);
      if (audioUrl) {
        try {
          const el = new Audio(audioUrl);
          el.loop = alarm.loopFullSong;
          el.volume = 0.04;
          el.currentTime = Math.max(0, alarm.startOffsetSec || 0);
          alarmAudioElRef.current = el;
          await el.play().catch(() => {});

          const startedAt = Date.now();
          alarmFadeTimerRef.current = window.setInterval(() => {
            if (!alarmAudioElRef.current) return;
            const elapsed = (Date.now() - startedAt) / 1000;
            const targetVol = Math.min(0.95, Math.max(0.05, elapsed / fadeSec));
            alarmAudioElRef.current.volume = targetVol;
            if (targetVol >= 0.95 && alarmFadeTimerRef.current) {
              window.clearInterval(alarmFadeTimerRef.current);
              alarmFadeTimerRef.current = null;
            }
          }, 250);
          return;
        } catch {
          // fallback to Web Audio chime
        }
      }

      const playChimeBurst = () => {
        try {
          const Ctx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          const ctx = new Ctx();
          [440, 554.37, 659.25, 880].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            const start = ctx.currentTime + idx * 0.22;
            gain.gain.setValueAtTime(0.001, start);
            gain.gain.exponentialRampToValueAtTime(0.16, start + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.62);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(start);
            osc.stop(start + 0.65);
          });
        } catch {
          // ignore
        }
      };

      playChimeBurst();
      alarmOscTimerRef.current = window.setInterval(playChimeBurst, 2400);
    },
    [sendDesktopNotification, stopAlarmRinging, tracks]
  );

  const handleDismissRingingAlarm = useCallback(() => {
    stopAlarmRinging();
    setRingingAlarm(null);
  }, [stopAlarmRinging]);

  const handleSnoozeRingingAlarm = useCallback(() => {
    if (!ringingAlarm) return;
    const snoozeMins = ringingAlarm.snoozeMin || 9;
    const snoozeTarget = new Date(Date.now() + snoozeMins * 60000);
    const hhmm = `${String(snoozeTarget.getHours()).padStart(2, '0')}:${String(
      snoozeTarget.getMinutes()
    ).padStart(2, '0')}`;
    const snoozed: CatalystAlarm = {
      ...ringingAlarm,
      id: `alarm-snooze-${Date.now()}`,
      time24: hhmm,
      label: `${ringingAlarm.label} (Snoozed)`,
      enabled: true,
      repeatDays: [],
      lastTriggeredKey: undefined,
    };
    setAlarms((prev) => [snoozed, ...prev]);
    stopAlarmRinging();
    setRingingAlarm(null);
    showToast(`Alarm snoozed for ${snoozeMins} minutes`, 'study', 'Alarm');
  }, [ringingAlarm, showToast, stopAlarmRinging]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      const hh = String(now.getHours()).padStart(2, '0');
      const min = String(now.getMinutes()).padStart(2, '0');
      const hhmm = `${hh}:${min}`;
      const stamp = `${yyyy}-${mm}-${dd}-${hhmm}`;
      const dayOfWeek = now.getDay();

      const due = alarms.find(
        (a) =>
          a.enabled &&
          a.time24 === hhmm &&
          a.lastTriggeredKey !== stamp &&
          (a.repeatDays.length === 0 || a.repeatDays.includes(dayOfWeek))
      );

      if (due) {
        setAlarms((prev) =>
          prev.map((a) =>
            a.id === due.id
              ? {
                  ...a,
                  lastTriggeredKey: stamp,
                  enabled: a.repeatDays.length === 0 ? false : a.enabled,
                }
              : a
          )
        );
        void startAlarmRinging(due);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [alarms, startAlarmRinging]);

  useEffect(() => () => stopAlarmRinging(), [stopAlarmRinging]);

  // System Permissions & Notifications Catch-Up Handlers
  const handleUpdatePermission = useCallback(
    (id: string, decision: PermissionDecision) => {
      setSystemPermissions((prev) =>
        prev.map((item) => (item.id === id ? { ...item, decision } : item))
      );
      if (id === 'notifications' && decision === 'allow') {
        void handleRequestNotifPermission();
      }
    },
    [handleRequestNotifPermission]
  );

  const handleRequestNativePermission = useCallback(
    async (id: string) => {
      const status = await requestNativePermissionForItem(id);
      setSystemPermissions((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                nativeStatus: status,
                decision: status === 'granted' ? 'allow' : status === 'denied' ? 'block' : item.decision,
              }
            : item
        )
      );
      showToast(
        status === 'granted'
          ? 'System permission granted'
          : status === 'denied'
          ? 'Permission denied by browser'
          : 'System prompt completed',
        'system',
        'Device Permissions'
      );
    },
    [showToast]
  );

  const handleGrantAllSupportedPermissions = useCallback(() => {
    setSystemPermissions((prev) =>
      prev.map((item) =>
        item.allowedOptions.includes('allow') ? { ...item, decision: 'allow' } : item
      )
    );
    void handleRequestNotifPermission();
    showToast('Enabled system-wide control permissions', 'system', 'Permissions');
  }, [handleRequestNotifPermission, showToast]);

  const handleTogglePinWebApp = useCallback(
    (id: string) => {
      setPinnedWebAppIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
        showToast(
          exists ? 'Unpinned web app from centered taskbar' : 'Pinned web app to centered taskbar',
          'system',
          'Taskbar'
        );
        return next;
      });
    },
    [showToast]
  );

  const handleUpdateCustomWebAppIcon = useCallback(
    (id: string, dataUrl: string | null) => {
      setCustomWebAppIcons((prev) => {
        const next = { ...prev };
        if (dataUrl) {
          next[id] = dataUrl;
        } else {
          delete next[id];
        }
        return next;
      });
    },
    []
  );

  const handleApplyGlassOsMode = useCallback(
    (mode: GlassOsModePreset) => {
      setGlassOsModeId(mode.id);
      setAppearance((prev) => ({
        ...prev,
        ...mode.appearancePatch,
      }));
      setStatusBarConfig((prev) => ({
        ...prev,
        ...mode.statusBarPatch,
      }));
      showToast(`Applied Glass Mode: ${mode.name}`, 'system', 'Glass OS');
    },
    [showToast]
  );

  const handleToggleKioskEnabled = useCallback(() => {
    setKioskState((prev) => {
      const nextEnabled = !prev.enabled;
      if (nextEnabled && prev.options.kiosk_001 && !document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else if (!nextEnabled && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
      showToast(
        nextEnabled ? 'Kiosk Mode Activated (100 policies active)' : 'Kiosk Mode Deactivated',
        'system',
        'Kiosk Mode'
      );
      return { ...prev, enabled: nextEnabled };
    });
  }, [showToast]);

  const handleToggleKioskOption = useCallback((id: string) => {
    setKioskState((prev) => ({
      ...prev,
      options: {
        ...prev.options,
        [id]: !prev.options[id],
      },
    }));
  }, []);

  const handleBulkKioskOptions = useCallback(
    (nextOptions: Record<string, boolean>) => {
      setKioskState((prev) => ({
        ...prev,
        options: nextOptions,
      }));
      showToast('Updated all 100 Kiosk policies', 'system', 'Kiosk Mode');
    },
    [showToast]
  );

  const handleGrantKioskHardwareAndFiles = useCallback(async () => {
    const res = await grantKioskSystemPermissionsBatch(systemPermissions);
    setSystemPermissions(res.updated);
    if (!appearance.wifiOn) connectivity.toggleWifi();
    if (!appearance.bluetoothOn) connectivity.toggleBluetooth();
    showToast(
      `Wi-Fi: ${res.summary.wifi} · Bluetooth: ${res.summary.bluetooth} · Files: ${res.summary.files} · WakeLock: ${res.summary.wakeLock}`,
      'system',
      'Kiosk Hardware Permissions'
    );
  }, [appearance.bluetoothOn, appearance.wifiOn, connectivity, showToast, systemPermissions]);

  const handleCatchUpSystemAlerts = useCallback(async () => {
    const probed = await probeAllNativePermissions(systemPermissions);
    setSystemPermissions(probed);
    const nextAlarmInfo = getNextEnabledAlarm(alarms);
    const activeTasks = studyStore.tasks.filter((t) => !t.completed).length;
    const summaryParts = [
      nextAlarmInfo ? `Next alarm "${nextAlarmInfo.alarm.label}" ${nextAlarmInfo.countdownLabel}` : 'No alarms queued',
      `${activeTasks} open study task${activeTasks === 1 ? '' : 's'}`,
      isCharging ? `Charging (${batteryPct}%)` : `Battery ${batteryPct}%`,
      activeTrack ? `Music: ${activeTrack.title}` : 'Music ready',
    ];
    sendDesktopNotification('System Alerts Caught Up', summaryParts.join(' · '));
  }, [
    activeTrack,
    alarms,
    batteryPct,
    isCharging,
    sendDesktopNotification,
    studyStore.tasks,
    systemPermissions,
  ]);

  const cancelNotifHoverClose = useCallback(() => {
    if (notifHoverCloseTimerRef.current) {
      window.clearTimeout(notifHoverCloseTimerRef.current);
      notifHoverCloseTimerRef.current = null;
    }
  }, []);

  const scheduleNotifHoverClose = useCallback(() => {
    if (!(statusBarConfig.autoCloseNotificationsOnHoverOff ?? true)) return;
    cancelNotifHoverClose();
    notifHoverCloseTimerRef.current = window.setTimeout(() => {
      setWidgetPanelOpen((open) => (open && widgetPanelTab === 'notifs' ? false : open));
    }, 280);
  }, [cancelNotifHoverClose, statusBarConfig.autoCloseNotificationsOnHoverOff, widgetPanelTab]);

  const showVolumeHud = useCallback(() => {
    setVolumeHudVisible(true);
    if (volumeHudTimeoutRef.current) clearTimeout(volumeHudTimeoutRef.current);
    volumeHudTimeoutRef.current = window.setTimeout(() => setVolumeHudVisible(false), 1200);
  }, []);

  const triggerPlayPulse = useCallback((state: 'play' | 'pause') => {
    setPlayPulseIcon(state);
    if (pulseTimeoutRef.current) clearTimeout(pulseTimeoutRef.current);
    pulseTimeoutRef.current = window.setTimeout(() => setPlayPulseIcon(null), 550);
  }, []);

  // Mount YouTube IFrame Player once
  useEffect(() => {
    if (ytHostRef.current) {
      ytMusicController.mount(ytHostRef.current);
    }
  }, []);

  // Sync volume & EQ across direct audio stream, YouTube IFrame, and local Web Audio engine
  useEffect(() => {
    audioEngine.setVolume(volume);
    ytMusicController.setVolume(volume);
    if (ytDirectAudioRef.current) {
      ytDirectAudioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    audioEngine.setEq(eqPreset, bassBoost, eqBands, eqPreampDb);
    try {
      window.localStorage.setItem(
        EQ_CONFIG_STORAGE_KEY,
        JSON.stringify({ preset: eqPreset, bands: eqBands, preampDb: eqPreampDb, bassBoost })
      );
    } catch {
      // ignore
    }
  }, [eqPreset, bassBoost, eqBands, eqPreampDb]);

  const handleSelectEqPreset = useCallback((preset: EqPreset) => {
    setEqPreset(preset);
    if (preset !== 'Custom') {
      const curve = EQ_PRESET_BANDS[preset];
      if (curve) setEqBands([...curve]);
    }
    showToast(`Equalizer: ${preset}`, 'media', 'Audio EQ');
  }, [showToast]);

  const handleChangeEqBand = useCallback((index: number, db: number) => {
    const clamped = Math.max(-12, Math.min(12, db));
    setEqBands((prev) => {
      const base = eqPreset === 'Custom' ? prev : EQ_PRESET_BANDS[eqPreset] || prev;
      const next = [...base];
      next[index] = clamped;
      return next;
    });
    setEqPreset('Custom');
  }, [eqPreset]);

  const handleResetEqFlat = useCallback(() => {
    setEqPreset('Casual Flat');
    setEqBands([...DEFAULT_EQ_BANDS]);
    setEqPreampDb(0);
    setBassBoost(false);
    showToast('Equalizer reset to Flat (0 dB)', 'media', 'Audio EQ');
  }, [showToast]);

  // Fetch synced lyrics from LRCLIB via server (or directly inside Chrome Extension)
  const loadLyricsForTrack = useCallback(async (track: Track) => {
    if (track.lyrics.length > 3 && !track.id.startsWith('yt-')) return;
    try {
      let lyrics: LyricLine[] = [];
      if (isExtensionContext()) {
        lyrics = await fetchLyricsDirect(track.title, track.artist);
      } else {
        try {
          const resp = await fetch(
            `/api/ytmusic/lyrics?title=${encodeURIComponent(track.title)}&artist=${encodeURIComponent(
              track.artist
            )}&duration=${track.durationSec}`
          );
          if (resp.ok) {
            const data = (await resp.json()) as { lyrics?: LyricLine[] };
            lyrics = data.lyrics || [];
          }
        } catch {
          if (typeof navigator !== 'undefined' && navigator.onLine) {
            lyrics = await fetchLyricsDirect(track.title, track.artist);
          }
        }
      }
      if (Array.isArray(lyrics) && lyrics.length > 0) {
        setTracks((prev) =>
          prev.map((t) => (t.id === track.id ? { ...t, lyrics } : t))
        );
      }
    } catch {
      // keep existing lyrics
    }
  }, []);

  // Live YouTube Music search with debounce (works in web server AND downloaded Chrome Extension)
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setYtResults([]);
      setIsSearchingYt(false);
      return;
    }

    let cancelled = false;
    const ctrl = new AbortController();
    setIsSearchingYt(true);
    const timer = window.setTimeout(async () => {
      const timeoutId = window.setTimeout(() => ctrl.abort(), 7500);
      try {
        let items: Array<{
          id: string;
          youtubeId: string;
          title: string;
          artist: string;
          album: string;
          durationLabel: string;
          durationSec: number;
          cover: string;
          plays: string;
        }> = [];

        if (isExtensionContext()) {
          items = await searchYouTubeDirect(q, 'music');
        } else {
          try {
            const resp = await fetch(`/api/ytmusic/search?q=${encodeURIComponent(q)}`, {
              signal: ctrl.signal,
            });
            if (!resp.ok) throw new Error('Search failed');
            const data = (await resp.json()) as { items?: typeof items };
            items = data.items || [];
          } catch {
            if (typeof navigator !== 'undefined' && navigator.onLine) {
              items = await searchYouTubeDirect(q, 'music');
            }
          }
        }

        if (cancelled) return;
        const mapped: Track[] = items.map((item) => ({
          id: item.id,
          youtubeId: item.youtubeId,
          title: item.title,
          artist: item.artist,
          album: item.album,
          plays: item.plays,
          durationSec: item.durationSec || 210,
          durationLabel: item.durationLabel || '3:30',
          quality: '256kbps OPUS · YT Music',
          cover: item.cover,
          auraColors: ['#0f766e', '#1e3a8a', '#0f172a'],
          bpm: 112,
          baseFreq: 261.63,
          liked: false,
          favourite: false,
          downloaded: false,
          mood: 'Synthwave',
          sizeMb: 6.5,
          category: 'discover',
          lyrics: [
            { time: 0, text: `${item.title} — ${item.artist}` },
            { time: 10, text: 'Fetching synced lyrics from YouTube Music...' },
          ],
        }));
        setYtResults(mapped);
      } catch {
        if (!cancelled) setYtResults([]);
      } finally {
        clearTimeout(timeoutId);
        if (!cancelled) setIsSearchingYt(false);
      }
    }, 340);

    return () => {
      cancelled = true;
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const artistTracks = useMemo(() => {
    const base =
      selectedArtistBanner.name === 'Your Artists'
        ? tracks
        : tracks.filter((t) =>
            t.artist.toLowerCase().includes(selectedArtistBanner.name.toLowerCase())
          );
    const list = base.length > 0 ? base : tracks;
    return offlineOnly ? list.filter((t) => t.downloaded) : list;
  }, [tracks, selectedArtistBanner.name, offlineOnly]);

  const downloadedCount = useMemo(() => tracks.filter((t) => t.downloaded).length, [tracks]);
  const offlineCacheMb = useMemo(
    () => tracks.filter((t) => t.downloaded).reduce((sum, t) => sum + t.sizeMb, 0),
    [tracks]
  );

  const startPlaybackForTrack = useCallback(
    (track: Track, startSec = 0) => {
      // Unlock Web Audio synchronously within user click so synth & attached audio never get muted
      audioEngine.unlock();
      setUsingSynthFallback(false);
      userPausedRef.current = false;
      const reqId = ++ytAudioReqIdRef.current;

      if (track.localAudioUrl || !track.youtubeId) {
        ytMusicController.pause();
        ytDirectAudioRef.current?.pause();
        ytDirectActiveRef.current = false;
        ytDirectTrackIdRef.current = null;
        ytIframeTrackIdRef.current = null;
        setYtDirectAudioUrl(null);
        audioEngine.start(track, startSec);
        return;
      }

      audioEngine.pause();

      // Case 1: Resume existing direct HTML5 YouTube audio stream cleanly without re-resolving
      if (
        ytDirectActiveRef.current &&
        ytDirectTrackIdRef.current === track.id &&
        ytDirectAudioRef.current?.src
      ) {
        ytMusicController.pause();
        if (startSec > 0 && Math.abs(ytDirectAudioRef.current.currentTime - startSec) > 1.5) {
          ytDirectAudioRef.current.currentTime = startSec;
        }
        ytDirectAudioRef.current.volume = volume;
        ytDirectAudioRef.current.play().catch(() => {
          if (ytAudioReqIdRef.current !== reqId || userPausedRef.current || !track.youtubeId) return;
          ytDirectActiveRef.current = false;
          ytDirectTrackIdRef.current = null;
          setYtDirectAudioUrl(null);
          ytIframeTrackIdRef.current = track.id;
          ytMusicController.playVideo(track.youtubeId, startSec, volume, false);
        });
        return;
      }

      // Offline fallback -> immediate Web Audio harmonic synthesizer
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        ytMusicController.pause();
        ytDirectAudioRef.current?.pause();
        ytDirectActiveRef.current = false;
        ytDirectTrackIdRef.current = null;
        setYtDirectAudioUrl(null);
        setUsingSynthFallback(true);
        audioEngine.start(track, startSec);
        return;
      }

      // Case 2: Synchronously use cached direct audio stream if already resolved and not failed
      const cachedDirect = !failedDirectStreamIdsRef.current.has(track.youtubeId)
        ? getCachedYouTubeStream(track.youtubeId, 'audio')
        : null;
      if (cachedDirect?.streamUrl) {
        ytMusicController.pause();
        ytPendingStartSecRef.current = startSec;
        ytDirectActiveRef.current = true;
        ytDirectTrackIdRef.current = track.id;
        ytIframeTrackIdRef.current = null;
        setYtDirectAudioUrl(cachedDirect.streamUrl);
        if (cachedDirect.durationSec > 10) {
          const dur = Math.round(cachedDirect.durationSec);
          setTracks((prev) =>
            prev.map((t) =>
              t.id === track.id && Math.abs(t.durationSec - dur) > 2
                ? {
                    ...t,
                    durationSec: dur,
                    durationLabel: `${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')}`,
                  }
                : t
            )
          );
        }
        return;
      }

      // Case 3: Start YouTube IFrame Player IMMEDIATELY & SYNCHRONOUSLY inside user gesture
      // (Never await a slow network fetch before playing, or browser autoplay permission expires!)
      ytDirectAudioRef.current?.pause();
      ytDirectActiveRef.current = false;
      ytDirectTrackIdRef.current = null;
      setYtDirectAudioUrl(null);
      ytIframeTrackIdRef.current = track.id;
      ytMusicController.playVideo(track.youtubeId, startSec, volume, false);
    },
    [volume]
  );

  const handleSelectTrack = useCallback(
    (track: Track) => {
      audioEngine.unlock();
      // Ensure dynamically searched YouTube Music track is added to library state
      setTracks((prev) => {
        if (prev.some((t) => t.id === track.id)) return prev;
        return [track, ...prev];
      });
      setRecentHistoryIds((prev) => [track.id, ...prev.filter((id) => id !== track.id)].slice(0, 12));
      setActiveTrackId(track.id);
      setCurrentTime(0);
      setIsPlaying(true);
      startPlaybackForTrack(track, 0);
      loadLyricsForTrack(track);
      triggerPlayPulse('play');
    },
    [startPlaybackForTrack, loadLyricsForTrack, triggerPlayPulse]
  );

  const handlePlayPool = useCallback(
    (pool: Track[], label?: string) => {
      if (pool.length === 0) {
        showToast('No tracks in this list yet');
        return;
      }
      setTracks((prev) => {
        const merged = [...pool];
        for (const t of prev) {
          if (!merged.some((m) => m.id === t.id)) merged.push(t);
        }
        return merged;
      });
      handleSelectTrack(pool[0]);
      showToast(
        label ? `Playing ${label} (${pool.length} tracks)` : `Playing ${pool.length} tracks`,
        'media',
        'Now Playing'
      );
    },
    [handleSelectTrack, showToast]
  );

  const handleSelectArtist = useCallback(
    (artistName: string, autoPlay = false) => {
      const clean = artistName.trim() || 'Your Artists';
      const matching = tracks.filter((t) =>
        t.artist.toLowerCase().includes(clean.toLowerCase())
      );
      const cover = matching[0]?.cover || ASSETS.heroArtistCyan;
      setSelectedArtistBanner({
        name: clean,
        subtitle:
          matching.length > 0
            ? `${matching.length} track${matching.length === 1 ? '' : 's'} ready to play`
            : 'Online & local artist collection',
        image: cover,
      });
      setActiveNav('Artist');
      if (autoPlay && matching.length > 0) {
        handleSelectTrack(matching[0]);
      }
    },
    [tracks, handleSelectTrack]
  );

  const handleTogglePlay = useCallback(() => {
    if (!activeTrack) {
      setSearchOpen(true);
      showToast('Search YouTube Music or add local audio to play', 'media', 'Catalyst Music');
      return;
    }
    const next = !isPlaying;
    setIsPlaying(next);
    if (next) {
      userPausedRef.current = false;
      startPlaybackForTrack(activeTrack, currentTime);
      loadLyricsForTrack(activeTrack);
      triggerPlayPulse('play');
      showToast(`Playing: ${activeTrack.title}`, 'media', 'Now Playing');
    } else {
      userPausedRef.current = true;
      ytAudioReqIdRef.current++;
      audioEngine.pause();
      ytMusicController.pause();
      ytDirectAudioRef.current?.pause();
      triggerPlayPulse('pause');
      showToast(`Paused: ${activeTrack.title}`, 'media', 'Playback Paused');
    }
  }, [activeTrack, isPlaying, currentTime, startPlaybackForTrack, loadLyricsForTrack, triggerPlayPulse, showToast]);

  const handleStopPlayback = useCallback(() => {
    userPausedRef.current = true;
    ytAudioReqIdRef.current++;
    setIsPlaying(false);
    setCurrentTime(0);
    audioEngine.stop();
    ytMusicController.stop();
    if (ytDirectAudioRef.current) {
      ytDirectAudioRef.current.pause();
      ytDirectAudioRef.current.currentTime = 0;
    }
    showToast('Playback Stopped');
  }, [showToast]);

  const handlePauseMusic = useCallback(() => {
    userPausedRef.current = true;
    ytAudioReqIdRef.current++;
    setIsPlaying(false);
    audioEngine.pause();
    ytMusicController.pause();
    ytDirectAudioRef.current?.pause();
  }, []);

  const handleNextTrack = useCallback(() => {
    if (tracks.length === 0) {
      showToast('No recent tracks in queue yet');
      return;
    }
    const idx = tracks.findIndex((t) => t.id === activeTrackId);
    const nextIdx = shuffle ? Math.floor(Math.random() * tracks.length) : (idx + 1) % tracks.length;
    const nextTrack = tracks[nextIdx] || tracks[0];
    handleSelectTrack(nextTrack);
    showToast(`Playing: ${nextTrack.title}`);
  }, [tracks, activeTrackId, shuffle, handleSelectTrack, showToast]);

  const handlePrevTrack = useCallback(() => {
    if (tracks.length === 0) {
      showToast('No recent tracks in queue yet');
      return;
    }
    if (currentTime > 4) {
      setCurrentTime(0);
      audioEngine.seek(0);
      ytMusicController.seekTo(0);
      if (ytDirectAudioRef.current) ytDirectAudioRef.current.currentTime = 0;
      return;
    }
    const idx = tracks.findIndex((t) => t.id === activeTrackId);
    const prevIdx = (idx - 1 + tracks.length) % tracks.length;
    const prevTrack = tracks[prevIdx] || tracks[0];
    handleSelectTrack(prevTrack);
    showToast(`Playing: ${prevTrack.title}`);
  }, [currentTime, tracks, activeTrackId, handleSelectTrack, showToast]);

  const handleStartShufflePlay = useCallback(
    (pool: Track[]) => {
      if (pool.length === 0) return;
      setShuffle(true);
      const pick = pool[Math.floor(Math.random() * pool.length)];
      handleSelectTrack(pick);
      showToast(`Shuffling ${pool.length} YouTube Music tracks`);
    },
    [handleSelectTrack, showToast]
  );

  const handleSeek = useCallback((sec: number) => {
    setCurrentTime(sec);
    audioEngine.seek(sec);
    ytMusicController.seekTo(sec);
    if (ytDirectActiveRef.current && ytDirectAudioRef.current) {
      ytDirectAudioRef.current.currentTime = Math.max(0, sec);
    }
  }, []);

  const handleVolumeChange = useCallback(
    (vol: number) => {
      const clamped = Math.max(0, Math.min(1, vol));
      setVolume(clamped);
      showVolumeHud();
    },
    [showVolumeHud]
  );

  // Wire YouTube IFrame callbacks (ended, embed-error auto-recovery, actual duration)
  const recoveryAttemptedRef = useRef<Record<string, number>>({});
  const triedYtMirrorIdsRef = useRef<Set<string>>(new Set());

  const findAndPlayMusicMirror = useCallback(
    async (track: Track, startSec: number): Promise<boolean> => {
      const attempts = recoveryAttemptedRef.current[track.id] || 0;
      if (attempts >= 3) return false;
      recoveryAttemptedRef.current[track.id] = attempts + 1;
      if (track.youtubeId) {
        triedYtMirrorIdsRef.current.add(track.youtubeId);
      }
      const queries = [
        `${track.title} ${track.artist} official audio`,
        `${track.title} ${track.artist} lyrics`,
        `${track.title} ${track.artist} audio`,
      ];
      const q = queries[attempts % queries.length];
      try {
        let items: Array<{ youtubeId: string }> = [];
        if (!isExtensionContext()) {
          const resp = await fetch(
            `/api/ytmusic/search?fallback=ytweb&q=${encodeURIComponent(q)}`,
            { signal: AbortSignal.timeout(6500) }
          );
          if (resp.ok) {
            const data = (await resp.json()) as { items?: Array<{ youtubeId: string }> };
            items = data.items || [];
          }
        }
        if (items.length === 0) {
          items = await searchYouTubeDirect(q, 'music');
        }
        const altId = items.find(
          (x) => x.youtubeId && !triedYtMirrorIdsRef.current.has(x.youtubeId)
        )?.youtubeId;
        if (altId) {
          triedYtMirrorIdsRef.current.add(altId);
          const updatedTrack = { ...track, youtubeId: altId };
          setTracks((prev) =>
            prev.map((t) => (t.id === track.id ? updatedTrack : t))
          );
          startPlaybackForTrack(updatedTrack, startSec);
          showToast(`Switched to playable stream for ${track.title}`, 'media', 'Now Playing');
          return true;
        }
      } catch {
        // ignore network errors
      }
      return false;
    },
    [startPlaybackForTrack, showToast]
  );

  const handleSwitchMusicModeOrMirror = useCallback(async () => {
    if (!activeTrack?.youtubeId) return;
    const switchedMode = await ytMusicController.switchModeAndPlay(
      activeTrack.youtubeId,
      currentTime,
      volume
    );
    if (switchedMode) {
      showToast(`Switched embed mode (${switchedMode}) for ${activeTrack.title}`, 'media', 'YouTube Player');
      return;
    }
    const foundMirror = await findAndPlayMusicMirror(activeTrack, currentTime);
    if (!foundMirror) {
      ytMusicController.playVideo(activeTrack.youtubeId, currentTime, volume, true);
      showToast(`Reloaded YouTube stream for ${activeTrack.title}`, 'media', 'YouTube Player');
    }
  }, [activeTrack, currentTime, volume, findAndPlayMusicMirror, showToast]);

  // Stable refs so YouTube callbacks never tear down or re-bind on every second tick
  const activeTrackRef = useRef<Track | null>(activeTrack);
  activeTrackRef.current = activeTrack;
  const currentTimeRef = useRef<number>(currentTime);
  currentTimeRef.current = currentTime;
  const volumeRef = useRef<number>(volume);
  volumeRef.current = volume;
  const repeatModeRef = useRef<RepeatMode>(repeatMode);
  repeatModeRef.current = repeatMode;
  const usingSynthFallbackRef = useRef<boolean>(usingSynthFallback);
  usingSynthFallbackRef.current = usingSynthFallback;
  const isPlayingRef = useRef<boolean>(isPlaying);
  isPlayingRef.current = isPlaying;
  const handleNextTrackRef = useRef(handleNextTrack);
  handleNextTrackRef.current = handleNextTrack;
  const handleSeekRef = useRef(handleSeek);
  handleSeekRef.current = handleSeek;
  const startPlaybackForTrackRef = useRef(startPlaybackForTrack);
  startPlaybackForTrackRef.current = startPlaybackForTrack;
  const findAndPlayMusicMirrorRef = useRef(findAndPlayMusicMirror);
  findAndPlayMusicMirrorRef.current = findAndPlayMusicMirror;
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  useEffect(() => {
    // Local file & Web Audio Synth Engine callbacks (real duration, 1:1 timing, auto-next, error fallback)
    audioEngine.onDurationKnown = (dur) => {
      const tr = activeTrackRef.current;
      if (dur > 1 && tr && Math.abs(tr.durationSec - dur) > 1) {
        setTracks((prev) =>
          prev.map((t) =>
            t.id === tr.id
              ? {
                  ...t,
                  durationSec: dur,
                  durationLabel: `${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')}`,
                }
              : t
          )
        );
      }
    };

    audioEngine.onTimeUpdate = (sec) => {
      const tr = activeTrackRef.current;
      if (!tr || !tr.localAudioUrl || !isPlayingRef.current) return;
      const floored = Math.max(0, Math.floor(sec));
      if (floored !== currentTimeRef.current) {
        setCurrentTime(floored);
      }
    };

    audioEngine.onEnded = () => {
      const tr = activeTrackRef.current;
      if (!tr || !tr.localAudioUrl) return;
      if (repeatModeRef.current === 'one') {
        handleSeekRef.current(0);
        audioEngine.start(tr, 0);
      } else {
        handleNextTrackRef.current();
      }
    };

    audioEngine.onLocalAudioError = () => {
      const tr = activeTrackRef.current;
      if (!tr || !isPlayingRef.current) return;
      setUsingSynthFallback(true);
      audioEngine.start({ ...tr, localAudioUrl: undefined }, currentTimeRef.current);
      showToastRef.current(`Audio fallback active for ${tr.title}`, 'media', 'Catalyst Music');
    };

    ytMusicController.onEnded = () => {
      const tr = activeTrackRef.current;
      if (!tr) return;
      if (repeatModeRef.current === 'one') {
        handleSeekRef.current(0);
        startPlaybackForTrackRef.current(tr, 0);
      } else {
        handleNextTrackRef.current();
      }
    };

    ytMusicController.onReadyPlayState = (ytPlaying: boolean) => {
      const tr = activeTrackRef.current;
      if (!tr || tr.localAudioUrl || !tr.youtubeId || ytDirectActiveRef.current) return;
      if (ytPlaying) {
        setUsingSynthFallback(false);
        if (userPausedRef.current) {
          ytMusicController.pause();
          return;
        }
        if (!isPlayingRef.current) setIsPlaying(true);
      } else if (isPlayingRef.current && !userPausedRef.current) {
        userPausedRef.current = true;
        setIsPlaying(false);
      }
    };

    ytMusicController.onTimeUpdate = (sec: number) => {
      const tr = activeTrackRef.current;
      if (!tr || tr.localAudioUrl || !tr.youtubeId || ytDirectActiveRef.current || usingSynthFallbackRef.current) {
        return;
      }
      const floored = Math.max(0, Math.floor(sec));
      if (floored !== currentTimeRef.current) {
        setCurrentTime(floored);
      }
    };

    ytMusicController.onError = async (code: number) => {
      const tr = activeTrackRef.current;
      if (!isPlayingRef.current || !tr) return;
      const isEmbedErr =
        code === 101 ||
        code === 150 ||
        code === 152 ||
        code === 153 ||
        code === 154 ||
        code === 100 ||
        code === 5;

      // Step 1: Switch to youtube-nocookie.com (keeps full JS API control)
      if (isEmbedErr && tr.youtubeId) {
        const switched = await ytMusicController.switchModeAndPlay(
          tr.youtubeId,
          currentTimeRef.current,
          volumeRef.current
        );
        if (switched) return;
      }

      // Step 2: Resolve direct proxy stream URL if embed refuses playback
      if (tr.youtubeId && !failedDirectStreamIdsRef.current.has(tr.youtubeId)) {
        try {
          const direct = await resolveYouTubeStreamUnified(tr.youtubeId, 'audio');
          if (direct?.streamUrl && activeTrackRef.current?.id === tr.id && isPlayingRef.current && !userPausedRef.current) {
            ytPendingStartSecRef.current = currentTimeRef.current;
            ytDirectActiveRef.current = true;
            ytDirectTrackIdRef.current = tr.id;
            ytIframeTrackIdRef.current = null;
            setYtDirectAudioUrl(direct.streamUrl);
            return;
          }
          failedDirectStreamIdsRef.current.add(tr.youtubeId);
        } catch {
          failedDirectStreamIdsRef.current.add(tr.youtubeId);
        }
      }

      // Step 3: Try playable YouTube Music mirror stream
      if (isEmbedErr) {
        const found = await findAndPlayMusicMirrorRef.current(tr, currentTimeRef.current);
        if (found) return;
      }

      // Step 4: Guaranteed audible Web Audio harmonic fallback
      if (!usingSynthFallbackRef.current) {
        setUsingSynthFallback(true);
        audioEngine.start(tr, currentTimeRef.current);
        showToastRef.current(`Playing synthesized audio fallback for ${tr.title}`, 'media', 'Catalyst Music');
      }
    };

    ytMusicController.onDurationKnown = (dur) => {
      const tr = activeTrackRef.current;
      if (dur > 10 && tr && Math.abs(tr.durationSec - dur) > 2) {
        setTracks((prev) =>
          prev.map((t) =>
            t.id === tr.id
              ? {
                  ...t,
                  durationSec: dur,
                  durationLabel: `${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')}`,
                }
              : t
          )
        );
      }
    };
  }, []);

  // Explicitly trigger .play() whenever direct HTML5 YouTube proxy URL mounts/updates
  useEffect(() => {
    const el = ytDirectAudioRef.current;
    if (!el || !ytDirectAudioUrl) return;
    el.volume = volume;
    if (!isPlaying || userPausedRef.current) {
      el.pause();
      return;
    }
    const startSec = ytPendingStartSecRef.current;
    if (startSec > 0 && el.readyState >= 1) {
      try {
        el.currentTime = startSec;
        ytPendingStartSecRef.current = 0;
      } catch {
        // will apply onLoadedMetadata
      }
    }
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        const tr = activeTrackRef.current;
        if (!tr || !tr.youtubeId || userPausedRef.current || !isPlayingRef.current) return;
        failedDirectStreamIdsRef.current.add(tr.youtubeId);
        ytDirectActiveRef.current = false;
        ytDirectTrackIdRef.current = null;
        setYtDirectAudioUrl(null);
        ytIframeTrackIdRef.current = tr.id;
        ytMusicController.playVideo(tr.youtubeId, currentTimeRef.current, volumeRef.current, false);
      });
    }
  }, [ytDirectAudioUrl, isPlaying, volume]);

  // Silent-stall watchdog: if embed stalls >4s, escalate through nocookie -> direct stream -> mirror -> audible fallback
  useEffect(() => {
    if (
      !isPlaying ||
      !activeTrack?.youtubeId ||
      activeTrack.localAudioUrl ||
      ytDirectAudioUrl ||
      usingSynthFallback
    ) {
      return;
    }
    const trackSnapshot = activeTrack;
    const timer = window.setTimeout(async () => {
      if (!isPlayingRef.current || userPausedRef.current || activeTrackRef.current?.id !== trackSnapshot.id) {
        return;
      }
      if (ytMusicController.isActivelyPlaying() || ytMusicController.isBuffering()) {
        return;
      }
      if (trackSnapshot.youtubeId && ytMusicController.getEmbedMode() === 'youtube') {
        await ytMusicController.switchModeAndPlay(
          trackSnapshot.youtubeId,
          currentTimeRef.current,
          volumeRef.current
        );
        return;
      }
      if (trackSnapshot.youtubeId && !failedDirectStreamIdsRef.current.has(trackSnapshot.youtubeId)) {
        const direct = await resolveYouTubeStreamUnified(trackSnapshot.youtubeId, 'audio');
        if (direct?.streamUrl && activeTrackRef.current?.id === trackSnapshot.id && isPlayingRef.current && !userPausedRef.current) {
          ytPendingStartSecRef.current = currentTimeRef.current;
          ytDirectActiveRef.current = true;
          ytDirectTrackIdRef.current = trackSnapshot.id;
          ytIframeTrackIdRef.current = null;
          setYtDirectAudioUrl(direct.streamUrl);
          return;
        }
        failedDirectStreamIdsRef.current.add(trackSnapshot.youtubeId);
      }
      const found = await findAndPlayMusicMirrorRef.current(trackSnapshot, currentTimeRef.current);
      if (!found && activeTrackRef.current?.id === trackSnapshot.id && isPlayingRef.current && !userPausedRef.current) {
        setUsingSynthFallback(true);
        audioEngine.start(trackSnapshot, currentTimeRef.current);
      }
    }, 4200);
    return () => clearTimeout(timer);
  }, [isPlaying, activeTrack?.id, activeTrack?.youtubeId, activeTrack?.localAudioUrl, ytDirectAudioUrl, usingSynthFallback]);

  // Accurate 1:1 playback progress & time sync across all OS controllers (no 2x timer drift)
  useEffect(() => {
    if (!isPlaying || !activeTrack) return;
    const timer = window.setInterval(() => {
      if (activeTrack.youtubeId && !activeTrack.localAudioUrl && !usingSynthFallback) {
        if (ytDirectActiveRef.current && ytDirectAudioRef.current) {
          const directSec = ytDirectAudioRef.current.currentTime;
          if (Number.isFinite(directSec)) {
            const floored = Math.max(0, Math.floor(directSec));
            if (floored !== currentTimeRef.current) {
              setCurrentTime(floored);
            }
          }
          return;
        }
        const ytTime = ytMusicController.getCurrentTime();
        if (ytTime >= 0) {
          const floored = Math.max(0, Math.floor(ytTime));
          if (floored !== currentTimeRef.current) {
            setCurrentTime(floored);
          }
        }
        return;
      }

      const engineSec = audioEngine.getCurrentTime();
      const floored = Math.max(0, Math.floor(engineSec));
      if (activeTrack.durationSec > 0 && engineSec >= activeTrack.durationSec) {
        if (repeatMode === 'one') {
          audioEngine.seek(0);
          setCurrentTime(0);
        } else {
          handleNextTrack();
        }
        return;
      }
      if (floored !== currentTimeRef.current) {
        setCurrentTime(floored);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [
    isPlaying,
    activeTrack,
    usingSynthFallback,
    repeatMode,
    handleNextTrack,
  ]);

  // Sleep Timer
  useEffect(() => {
    if (sleepTimerMin === 0) return;
    const timer = window.setTimeout(() => {
      setIsPlaying(false);
      audioEngine.pause();
      ytMusicController.pause();
      ytDirectAudioRef.current?.pause();
      setSleepTimerMin(0);
      showToast('Sleep timer finished · Playback paused');
    }, sleepTimerMin * 60 * 1000);
    return () => clearTimeout(timer);
  }, [sleepTimerMin, showToast]);

  // PC Keyboard Shortcuts & MediaSession
  useEffect(() => {
    if (!mediaKeysEnabled) return;

    if ('mediaSession' in navigator && activeTrack) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: activeTrack.title,
          artist: activeTrack.artist,
          album: activeTrack.album,
        });
        navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
        navigator.mediaSession.setActionHandler('play', () => {
          if (!isPlayingRef.current) handleTogglePlay();
        });
        navigator.mediaSession.setActionHandler('pause', () => {
          if (isPlayingRef.current) handleTogglePlay();
        });
        navigator.mediaSession.setActionHandler('stop', handleStopPlayback);
        navigator.mediaSession.setActionHandler('nexttrack', handleNextTrack);
        navigator.mediaSession.setActionHandler('previoustrack', handlePrevTrack);
        navigator.mediaSession.setActionHandler('seekto', (details) => {
          if (typeof details.seekTime === 'number') {
            handleSeek(details.seekTime);
          }
        });
      } catch {
        // ignore
      }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (!currentUser || isLocked) return;
      if (e.altKey && e.code === 'Space') {
        e.preventDefault();
        setStartMenuOpen((v) => !v);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        setIsLocked(true);
        showToast('Screen locked', 'system', 'Catalyst Lockscreen');
        return;
      }
      if (e.altKey && e.key === 'Tab') {
        e.preventDefault();
        setDesksOverviewOpen((v) => !v);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (!shortcutsEnabled) return;
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.tagName === 'SELECT' ||
          targetEl.isContentEditable)
      ) {
        return;
      }

      const keyLower = e.key.toLowerCase();
      if (keyLower === 's' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setStandbyMode(true);
        return;
      }

      const controlVideo = activeApp === 'video' || (!isPlaying && liveVideoInfo.isPlaying);
      if (controlVideo) {
        if (e.code === 'Space' || keyLower === 'k') {
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent('catalyst-video-command', { detail: { action: 'togglePlay' } })
          );
        } else if (e.shiftKey && e.code === 'ArrowRight') {
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent('catalyst-video-command', { detail: { action: 'next' } })
          );
        } else if (e.shiftKey && e.code === 'ArrowLeft') {
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent('catalyst-video-command', { detail: { action: 'prev' } })
          );
        } else if (e.code === 'ArrowRight') {
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent('catalyst-video-command', { detail: { action: 'seekBy', value: 10 } })
          );
        } else if (e.code === 'ArrowLeft') {
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent('catalyst-video-command', { detail: { action: 'seekBy', value: -10 } })
          );
        } else if (e.code === 'ArrowUp') {
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent('catalyst-video-command', { detail: { action: 'volumeBy', value: 0.06 } })
          );
        } else if (e.code === 'ArrowDown') {
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent('catalyst-video-command', { detail: { action: 'volumeBy', value: -0.06 } })
          );
        } else if (keyLower === 'm') {
          window.dispatchEvent(
            new CustomEvent('catalyst-video-command', { detail: { action: 'toggleMute' } })
          );
        } else if (keyLower === 'f') {
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent('catalyst-video-command', { detail: { action: 'toggleFullscreen' } })
          );
        }
        return;
      }

      if (e.code === 'Space' || keyLower === 'k') {
        e.preventDefault();
        handleTogglePlay();
      } else if (
        (e.shiftKey && e.code === 'ArrowRight') ||
        e.key === 'MediaTrackNext'
      ) {
        e.preventDefault();
        handleNextTrack();
      } else if (
        (e.shiftKey && e.code === 'ArrowLeft') ||
        e.key === 'MediaTrackPrevious'
      ) {
        e.preventDefault();
        handlePrevTrack();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleSeek(Math.min(activeTrack?.durationSec || 600, currentTime + 10));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleSeek(Math.max(0, currentTime - 10));
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        handleVolumeChange(volume + 0.06);
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        handleVolumeChange(volume - 0.06);
      } else if (keyLower === 'm') {
        handleVolumeChange(volume > 0 ? 0 : 0.72);
      } else if (keyLower === 'f') {
        e.preventDefault();
        setShowYtVideoPreview((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentUser,
    isLocked,
    activeApp,
    mediaKeysEnabled,
    shortcutsEnabled,
    activeTrack,
    isPlaying,
    liveVideoInfo.isPlaying,
    currentTime,
    volume,
    handleTogglePlay,
    handleNextTrack,
    handlePrevTrack,
    handleSeek,
    handleVolumeChange,
    showToast,
  ]);

  // Offline Cache + Quality Audio File Download to Device
  const handleDownloadTrack = useCallback(
    (trackId: string, qualityLabel: AudioDownloadQuality = '320kbps') => {
      const target = tracks.find((t) => t.id === trackId) || ytResults.find((t) => t.id === trackId);
      if (!target) return;
      if (downloadProgress[trackId] && downloadProgress[trackId] < 100) return;

      // Ensure track is stored in main library
      setTracks((prev) => (prev.some((t) => t.id === target.id) ? prev : [target, ...prev]));

      const triggerDeviceAudioSave = () => {
        const cleanName = target.title.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 60) || 'catalyst-track';
        if (target.localAudioUrl) {
          const a = document.createElement('a');
          a.href = target.localAudioUrl;
          a.download = `${cleanName}_${qualityLabel}.mp3`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          return;
        }
        const sampleRate =
          qualityLabel === 'WAV Lossless'
            ? 48000
            : qualityLabel === '128kbps'
            ? 22050
            : 44100;
        const wavBlob = createHarmonicWavBlob(target.baseFreq || 261.63, sampleRate, 4);
        const url = URL.createObjectURL(wavBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${cleanName}_${qualityLabel}.wav`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      };

      showToast(`Saving (${qualityLabel}): ${target.title}...`, 'media', 'Music Download');
      let progress = 18;
      setDownloadProgress((prev) => ({ ...prev, [trackId]: progress }));

      const interval = window.setInterval(() => {
        progress += 28;
        if (progress >= 100) {
          clearInterval(interval);
          setDownloadProgress((prev) => ({ ...prev, [trackId]: 100 }));
          setTracks((prev) =>
            prev.map((t) =>
              t.id === trackId ? { ...t, downloaded: true, quality: qualityLabel } : t
            )
          );
          triggerDeviceAudioSave();
          showToast(`Saved ${target.title} (${qualityLabel})`, 'media', 'Offline & Device Saved');
        } else {
          setDownloadProgress((prev) => ({ ...prev, [trackId]: progress }));
        }
      }, 110);
    },
    [tracks, ytResults, downloadProgress, showToast]
  );

  const handleDownloadAll = useCallback(() => {
    const missing = tracks.filter((t) => !t.downloaded);
    if (missing.length === 0) {
      showToast('All tracks are already saved offline');
      return;
    }
    missing.forEach((t, i) => {
      window.setTimeout(() => handleDownloadTrack(t.id), i * 160);
    });
  }, [tracks, handleDownloadTrack, showToast]);

  const handleClearDownloads = useCallback(() => {
    setTracks((prev) => prev.map((t) => ({ ...t, downloaded: false })));
    setDownloadProgress({});
    showToast('Offline cache cleared');
  }, [showToast]);

  const handleToggleLike = useCallback((trackId: string) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, liked: !t.liked } : t))
    );
  }, []);

  const handleToggleFavourite = useCallback((trackId: string) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, favourite: !t.favourite } : t))
    );
  }, []);

  // Upload & Persist Custom 4K Light / Live Video Wallpaper in IndexedDB
  const handleUploadWallpaper = useCallback(
    async (file: File) => {
      const saved = await saveLocalWallpaperFile(file);
      setSavedLocalWallpapers((prev) => [saved, ...prev]);
      setActiveLocalWallpaperIdState(saved.id);
      setCustomWallpaperUrl(saved.objectUrl);
      setCustomWallpaperType(saved.kind);
      setWallpaperPreset('custom-upload');
      showToast(`Saved ${saved.kind === 'video' ? 'Live' : '4K'} Wallpaper: ${file.name}`, 'system', 'Wallpaper Saved');
    },
    [showToast]
  );

  const handleSelectLocalWallpaper = useCallback(
    (item: SavedLocalWallpaperItem) => {
      setActiveLocalWallpaperId(item.id);
      setActiveLocalWallpaperIdState(item.id);
      setCustomWallpaperUrl(item.objectUrl);
      setCustomWallpaperType(item.kind);
      setWallpaperPreset('custom-upload');
      showToast(`Applied saved wallpaper: ${item.name}`, 'system', 'Wallpaper');
    },
    [showToast]
  );

  const handleDeleteLocalWallpaper = useCallback(
    async (id: string) => {
      const target = savedLocalWallpapers.find((w) => w.id === id);
      if (target) {
        URL.revokeObjectURL(target.objectUrl);
      }
      setSavedLocalWallpapers((prev) => prev.filter((w) => w.id !== id));
      await deleteSavedLocalWallpaper(id);
      if (activeLocalWallpaperId === id) {
        setActiveLocalWallpaperIdState(null);
        setCustomWallpaperUrl(null);
        setCustomWallpaperType(null);
        setWallpaperPreset('catalyst-unique-default');
      }
      showToast('Deleted saved local wallpaper', 'system', 'Wallpaper');
    },
    [savedLocalWallpapers, activeLocalWallpaperId, showToast]
  );

  const handleSaveClockLook = useCallback(
    (customName?: string) => {
      const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const newLook: SavedClockLook = {
        id: `look-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: customName?.trim() || `${clockConfig.stylePreset} · ${timeLabel}`,
        savedAt: new Date().toISOString(),
        config: { ...clockConfig },
        wallpaperPreset,
      };
      setSavedClockLooks((prev) => [newLook, ...prev].slice(0, 16));
      showToast(`Saved clock look "${newLook.name}"`, 'system', 'Clock Saved');
    },
    [clockConfig, wallpaperPreset, showToast]
  );

  const handleApplyClockLook = useCallback(
    (look: SavedClockLook) => {
      setClockConfig({ ...DEFAULT_ADAPTIVE_CLOCK, ...look.config });
      if (look.wallpaperPreset && look.wallpaperPreset !== 'custom-upload') {
        setActiveLocalWallpaperId(null);
        setActiveLocalWallpaperIdState(null);
        setWallpaperPreset(look.wallpaperPreset as WallpaperPreset);
      }
      showToast(`Applied saved clock "${look.name}"`, 'system', 'Clock');
    },
    [showToast]
  );

  const handleDeleteClockLook = useCallback(
    (id: string) => {
      setSavedClockLooks((prev) => prev.filter((l) => l.id !== id));
      showToast('Removed saved clock look', 'system', 'Clock');
    },
    [showToast]
  );

  // Upload Local Audio Files
  const handleUploadAudioFiles = useCallback(
    (files: FileList) => {
      const added: Track[] = [];
      Array.from(files).forEach((file, i) => {
        const url = URL.createObjectURL(file);
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
        added.push({
          id: `local-${Date.now()}-${i}`,
          title: cleanTitle,
          artist: 'Local PC Library',
          album: 'My Music',
          plays: 'Local File',
          durationSec: 210,
          durationLabel: '3:30',
          quality: 'FLAC / Local',
          cover: ASSETS.coverCoastalDrive,
          auraColors: ['#0f766e', '#1e3a8a', '#0f172a'],
          bpm: 110,
          baseFreq: 261.63,
          liked: false,
          favourite: false,
          downloaded: true,
          savedOnHome: true,
          mood: 'Chill',
          sizeMb: Math.max(3.2, Number((file.size / (1024 * 1024)).toFixed(1))),
          category: 'artist',
          localAudioUrl: url,
          lyrics: [
            { time: 0, text: `Playing local file: ${cleanTitle}` },
            { time: 20, text: 'Lossless PC desktop audio active' },
          ],
        });
      });

      if (added.length > 0) {
        setTracks((prev) => [...added, ...prev]);
        handleSelectTrack(added[0]);
        showToast(`Added ${added.length} local audio track(s)`);
      }
    },
    [handleSelectTrack, showToast]
  );

  // Voice Search
  const handleVoiceSearch = useCallback(() => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setIsListeningVoice(false);
      setSearchOpen(true);
      showToast('Type a song or artist to search YouTube Music');
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rec = new (SpeechRec as any)();
      rec.lang = 'en-US';
      setIsListeningVoice(true);
      setSearchOpen(true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      rec.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        setSearchQuery(transcript);
        setIsListeningVoice(false);
      };
      rec.onerror = () => setIsListeningVoice(false);
      rec.onend = () => setIsListeningVoice(false);
      rec.start();
    } catch {
      setIsListeningVoice(false);
    }
  }, [showToast]);

  // PC Fullscreen Toggle & Automatic Fullscreen Startup
  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      userExitedFullscreenRef.current = false;
      document.documentElement
        .requestFullscreen()
        .then(() => {
          setIsFullscreen(true);
          showToast('Full Screen Enabled', 'system', 'Display');
        })
        .catch(() => showToast('Fullscreen blocked by browser — try pressing F', 'system', 'Display'));
    } else {
      userExitedFullscreenRef.current = true;
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }, [showToast]);

  const handleToggleFullscreenStartup = useCallback(() => {
    setFullscreenOnStartup((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(FULLSCREEN_STARTUP_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      if (next) {
        userExitedFullscreenRef.current = false;
      }
      showToast(
        next ? 'Full-Screen Startup Enabled' : 'Full-Screen Startup Disabled',
        'system',
        'Display'
      );
      return next;
    });
  }, [showToast]);

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active) {
        userExitedFullscreenRef.current = true;
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Attempt fullscreen on startup immediately; if blocked by browser autoplay/gesture policy, enter on first interaction
  useEffect(() => {
    if (!fullscreenOnStartup || userExitedFullscreenRef.current || document.fullscreenElement) {
      return;
    }

    const requestFs = () => {
      if (document.fullscreenElement || userExitedFullscreenRef.current) return;
      document.documentElement.requestFullscreen?.().catch(() => {});
    };

    requestFs();

    const onFirstGesture = () => {
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
      requestFs();
    };

    window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });

    return () => {
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
    };
  }, [fullscreenOnStartup]);

  // Triple-Click shell -> Standby Night Screensaver
  const handleShellPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, [role="slider"]')) return;
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t < 650);
    recent.push(now);
    tapTimestampsRef.current = recent;
    if (recent.length >= 3) {
      tapTimestampsRef.current = [];
      setStandbyMode(true);
    }
  };

  // Right-panel vertical drag / mouse wheel -> Volume Up & Down
  const handleRightSidePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input')) return;
    rightDragRef.current = { startY: e.clientY, startVol: volume };
  };

  const handleRightSidePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!rightDragRef.current) return;
    const dy = rightDragRef.current.startY - e.clientY;
    if (Math.abs(dy) > 10) {
      handleVolumeChange(rightDragRef.current.startVol + dy / 220);
    }
  };

  const handleRightSidePointerUp = () => {
    rightDragRef.current = null;
  };

  const handleRightSideWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('.soundbeats-scroll')) return;
    handleVolumeChange(volume + (e.deltaY < 0 ? 0.04 : -0.04));
  };



  const handleLogin = useCallback(
    (user: CatalystUser) => {
      setCurrentUser(user);
      setStudyStore((prev) =>
        prev.profile.name.trim() ? prev : { ...prev, profile: { ...prev.profile, name: user.name } }
      );
      try {
        window.localStorage.removeItem('catalyst_explicit_signout_v1');
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      } catch {
        // ignore storage errors
      }
      showToast(`Welcome to Catalyst OS 28, ${user.name}`);
    },
    [showToast]
  );

  const handleUpdateUser = useCallback((patch: Partial<CatalystUser>) => {
    setCurrentUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleImportYtLibrary = useCallback(
    (payload: YtLibraryImportPayload) => {
      const items = payload.items || [];
      if (items.length === 0) return;

      const mappedTracks: Track[] = items.map((item) => ({
        id: item.id,
        youtubeId: item.youtubeId,
        title: item.title,
        artist: item.artist,
        album: item.album || payload.playlistName,
        plays: item.plays || 'YT Sync',
        durationSec: item.durationSec || 210,
        durationLabel: item.durationLabel || '3:30',
        quality: '256kbps OPUS · YT Sync',
        cover: item.cover,
        auraColors: ['#0f766e', '#1e3a8a', '#0f172a'],
        bpm: 112,
        baseFreq: 261.63,
        liked: Boolean(payload.markFavorites),
        favourite: Boolean(payload.markFavorites),
        downloaded: false,
        mood: 'Synthwave',
        sizeMb: 6.5,
        category: 'discover',
        lyrics: [
          { time: 0, text: `${item.title} — ${item.artist}` },
          { time: 8, text: `Synced from ${payload.playlistName}` },
        ],
      }));

      setTracks((prev) => {
        const existingMap = new Map(prev.map((t) => [t.id, t]));
        mappedTracks.forEach((t) => {
          const cur = existingMap.get(t.id);
          existingMap.set(
            t.id,
            cur
              ? {
                  ...cur,
                  liked: cur.liked || t.liked,
                  favourite: cur.favourite || t.favourite,
                }
              : t
          );
        });
        return Array.from(existingMap.values());
      });

      const importedIds = mappedTracks.map((t) => t.id);
      setCustomPlaylists((prev) => [
        { name: payload.playlistName || 'YouTube Synced Mix', trackIds: importedIds },
        ...prev.filter((pl) => pl.name !== payload.playlistName),
      ]);

      if (payload.markHistory) {
        setRecentHistoryIds((prev) => [...importedIds, ...prev.filter((id) => !importedIds.includes(id))].slice(0, 24));
      }

      // Sync same YouTube items into Catalyst Video library + Video history + Saved
      const mappedVideos: VideoItem[] = items.map((item) => ({
        id: `ytv-${item.youtubeId}`,
        sourceKind: 'youtube',
        youtubeId: item.youtubeId,
        title: item.title,
        channel: item.artist,
        views: item.plays || 'YT Sync',
        durationSec: item.durationSec || 210,
        durationLabel: item.durationLabel || '3:30',
        thumbnail: item.cover,
        category: 'Trending',
        bookmarked: Boolean(payload.markFavorites),
      }));
      const prevVideos = loadRecentVideos();
      const mergedMap = new Map(prevVideos.map((v) => [v.id, v]));
      mappedVideos.forEach((v) => {
        const cur = mergedMap.get(v.id);
        mergedMap.set(v.id, cur ? { ...cur, bookmarked: cur.bookmarked || v.bookmarked } : v);
      });
      saveRecentVideos(Array.from(mergedMap.values()));

      if (payload.markHistory) {
        const prevVidIds = loadRecentVideoIds();
        const nextVidIds = [
          ...mappedVideos.map((v) => v.id),
          ...prevVidIds.filter((id) => !mappedVideos.some((v) => v.id === id)),
        ].slice(0, 24);
        saveRecentVideoIds(nextVidIds);
      }

      window.dispatchEvent(new Event('catalyst-videos-updated'));
      showToast(
        `Synced ${items.length} YouTube Music & Video items ("${payload.playlistName}")`,
        'media',
        'Google / YouTube Sync'
      );
    },
    [showToast]
  );

  const handleSignOut = useCallback(() => {
    ytAudioReqIdRef.current++;
    setIsPlaying(false);
    audioEngine.pause();
    ytMusicController.pause();
    ytDirectAudioRef.current?.pause();
    setCurrentUser(null);
    try {
      window.localStorage.setItem('catalyst_explicit_signout_v1', '1');
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSyncLiveVideo = useCallback(
    (info: { video: VideoItem | null; isPlaying: boolean; togglePlay: () => void }) => {
      setLiveVideoInfo(info);
    },
    []
  );

  const executeAiActions = useCallback(
    (actions: AiActionPayload[]) => {
      const validApps: ActiveMacApp[] = [
        'music',
        'video',
        'photos',
        'pdf',
        'browser',
        'zen-ring',
        'study',
        'calculator',
        'notes',
        'precision-clock',
        'settings',
      ];

      actions.forEach((act) => {
        const type = (act.type || '').toLowerCase();
        const val = (act.value || '').trim();
        const extra = (act.extra || '').trim();

        if (type === 'open_app') {
          if (val === 'desktop') {
            setMinimizedApps(openApps);
            setMaximizedApp(null);
          } else if (validApps.includes(val as ActiveMacApp)) {
            handleSelectDockApp(val as ActiveMacApp);
          }
        } else if (type === 'split_apps') {
          const p = validApps.includes(val as ActiveMacApp) ? (val as ActiveMacApp) : null;
          const s = validApps.includes(extra as ActiveMacApp) ? (extra as ActiveMacApp) : null;
          if (p && s && p !== s) {
            touchRecent(p);
            touchRecent(s);
            setDesks((prev) =>
              prev.map((d) =>
                d.id === activeDesk.id
                  ? { ...d, splitRatio: '50-50', primaryApp: p, secondaryApp: s }
                  : d
              )
            );
          }
        } else if (type === 'play_music') {
          if (!isPlaying && activeTrack) handleTogglePlay();
        } else if (type === 'pause_music') {
          if (isPlaying) handlePauseMusic();
        } else if (type === 'next_track') {
          handleNextTrack();
        } else if (type === 'prev_track') {
          handlePrevTrack();
        } else if (type === 'play_video') {
          if (!openApps.includes('video')) handleSelectDockApp('video');
          if (!liveVideoInfo.isPlaying) liveVideoInfo.togglePlay();
        } else if (type === 'pause_video') {
          if (liveVideoInfo.isPlaying) liveVideoInfo.togglePlay();
        } else if (type === 'set_volume') {
          const n = Number(val);
          if (!Number.isNaN(n)) handleVolumeChange(n > 1 ? n / 100 : n);
        } else if (type === 'toggle_snow') {
          setSnowEnabled((prev) => (val === 'on' ? true : val === 'off' ? false : !prev));
        } else if (type === 'set_edge_effect') {
          if (val === 'next') {
            setEdgeConfig((prev) => {
              const idx = EDGE_EFFECTS.findIndex((e) => e.id === prev.effectId);
              const next = EDGE_EFFECTS[(idx + 1) % EDGE_EFFECTS.length];
              return { ...prev, effectId: next.id };
            });
          } else {
            setEdgeConfig((prev) => ({ ...prev, effectId: normalizeEdgeEffectId(val) }));
          }
        } else if (type === 'set_cursor') {
          if (val === 'default' || LINUX_CURSORS.some((c) => c.id === val)) {
            setCursorStyle(val as LinuxCursorId);
          }
        } else if (type === 'add_task' && val) {
          const startTime = /^\d{2}:\d{2}$/.test(extra) ? extra : '09:00';
          const hh = Number(startTime.slice(0, 2)) || 9;
          const endTime = `${String((hh + 1) % 24).padStart(2, '0')}:${startTime.slice(3, 5)}`;
          setStudyStore((prev) => ({
            ...prev,
            tasks: [
              ...prev.tasks,
              {
                id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                dateStr: getTodayDateStr(),
                startTime,
                endTime,
                title: val,
                subjectId: '',
                priority: 'medium',
                completed: false,
                notifyEnabled: true,
              },
            ],
          }));
          showToast(`Added "${val}" at ${startTime}`, 'study', '24×7 Study');
        } else if (type === 'add_note' && val) {
          handleSaveAiToNotes('My AI Note', val);
        } else if (type === 'lock_screen') {
          setIsLocked(true);
        } else if (type === 'open_widgets') {
          setWidgetPanelOpen(true);
        } else if (type === 'set_transparency') {
          const n = Number(val);
          if (!Number.isNaN(n)) {
            setAppearance((prev) => ({
              ...prev,
              transparencyPct: Math.max(35, Math.min(130, n)),
            }));
          }
        } else if (type === 'set_blur') {
          const n = Number(val);
          if (!Number.isNaN(n)) {
            setAppearance((prev) => ({ ...prev, blurPx: Math.max(8, Math.min(44, n)) }));
          }
        }
      });
    },
    [
      openApps,
      activeDesk.id,
      isPlaying,
      activeTrack,
      liveVideoInfo,
      handleSelectDockApp,
      touchRecent,
      handleTogglePlay,
      handlePauseMusic,
      handleNextTrack,
      handlePrevTrack,
      handleVolumeChange,
      handleSaveAiToNotes,
      showToast,
    ]
  );

  const showVisualVideoFallback =
    usingSynthFallback ||
    Boolean(activeTrack?.localAudioUrl) ||
    !activeTrack?.youtubeId ||
    Boolean(ytDirectAudioUrl);

  const pomoBadgeStr = pomoRunning
    ? `${String(Math.floor(pomoSecondsLeft / 60)).padStart(2, '0')}:${String(
        pomoSecondsLeft % 60
      ).padStart(2, '0')}`
    : null;

  const renderAppPane = (appId: ActiveMacApp, isSplitPane: boolean) => {
    const maxFlag = maximizedApp === appId;
    if (appId === 'music') {
      const isUploadedStudio = musicTheme === 'uploaded-glass';
      const musicGlassAlpha = Math.max(0.08, Math.min(1, mediaOpacityPct / 100));
      const musicShellBg = isUploadedStudio
        ? `rgba(28, 35, 45, ${musicGlassAlpha.toFixed(2)})`
        : musicTheme === 'velvet-obsidian'
        ? `rgba(25, 32, 42, ${musicGlassAlpha.toFixed(2)})`
        : musicTheme === 'emerald-pulse'
        ? `rgba(7, 26, 33, ${musicGlassAlpha.toFixed(2)})`
        : `rgba(15, 23, 36, ${Math.min(0.95, musicGlassAlpha * 0.72).toFixed(2)})`;
      return (
        <motion.div
          key="pane-music"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          onPointerDown={handleShellPointerDown}
          style={{
            backgroundColor: musicShellBg,
            backdropFilter: `blur(${mediaBlurPx}px) saturate(1.4)`,
            WebkitBackdropFilter: `blur(${mediaBlurPx}px) saturate(1.4)`,
          }}
          className={`soundbeats-shell relative z-10 w-full ${
            maxFlag || isSplitPane ? 'max-w-none' : isUploadedStudio ? 'max-w-[1260px]' : 'max-w-[1360px]'
          } h-full max-h-[840px] flex flex-col ${
            isUploadedStudio && !maxFlag && !isSplitPane
              ? 'overflow-hidden lg:overflow-visible !border-white/22 !rounded-[32px] shadow-[0_32px_90px_rgba(0,0,0,0.58)]'
              : isUploadedStudio
              ? 'overflow-hidden !border-white/22 !rounded-[28px]'
              : 'overflow-hidden'
          }`}
        >
          <MacWindowControls
            title="CATALYST MUSIC"
            subtitle={activeTrack ? `${activeTrack.title} · ${activeTrack.artist}` : 'Search or + Local Audio'}
            isMaximized={maxFlag}
            onClose={() => handleCloseWindow('music')}
            onMinimize={() => handleMinimizeWindow('music')}
            onToggleMaximize={() => handleToggleMaximizeWindow('music')}
            onSnapLeft={() => handleSnapApp('music', 'left')}
            onSnapRight={() => handleSnapApp('music', 'right')}
          />
          <div
            className={`flex-1 min-h-0 flex ${
              isUploadedStudio && !maxFlag && !isSplitPane ? 'overflow-hidden lg:overflow-visible' : 'overflow-hidden'
            }`}
          >
            {!isSplitPane && (
              <Sidebar
                activeNav={activeNav}
                onSelectNav={(nav) => {
                  setActiveNav(nav);
                  if (nav === 'Artist') {
                    setSelectedArtistBanner(
                      activeTrack
                        ? {
                            name: activeTrack.artist,
                            subtitle: activeTrack.album,
                            image: activeTrack.cover,
                          }
                        : {
                            name: 'Your Artists',
                            subtitle: 'Search YouTube Music or load local audio.',
                            image: ASSETS.heroArtistCyan,
                          }
                    );
                  }
                }}
                searchQuery={searchQuery}
                onSearchChange={(q) => {
                  setSearchQuery(q);
                  setSearchOpen(true);
                }}
                onSearchFocus={() => setSearchOpen(true)}
                onVoiceSearch={handleVoiceSearch}
                isListeningVoice={isListeningVoice}
                onOpenCreateList={() => setCreateListOpen(true)}
                onOpenSettings={() => handleSelectDockApp('settings')}
                onOpenWallpaperUpload={() => handleSelectDockApp('settings')}
                compactMode={compactMode}
                onToggleCompactMode={() => {
                  setCompactMode((v) => {
                    showToast(!v ? 'Compact Desktop View Enabled' : 'Comfortable View Restored');
                    return !v;
                  });
                }}
                isFullscreen={isFullscreen}
                onToggleFullscreen={handleToggleFullscreen}
                offlineCacheMb={offlineCacheMb}
                downloadedCount={downloadedCount}
                currentUser={currentUser}
                onSignOut={handleSignOut}
                musicTheme={musicTheme}
                mediaBlurPx={mediaBlurPx}
                mediaOpacityPct={mediaOpacityPct}
              />
            )}

            <div className="relative flex-1 min-w-0 flex">
              <MainStage
                activeNav={activeNav}
                onSwitchNav={setActiveNav}
                heroTitle={selectedArtistBanner.name}
                heroSubtitle={selectedArtistBanner.subtitle}
                heroImage={selectedArtistBanner.image}
                following={following}
                onToggleFollow={() => {
                  setFollowing((v) => !v);
                  showToast(following ? 'Unfollowed artist' : 'Following artist');
                }}
                notificationsOn={notificationsOn}
                onToggleNotifications={() => {
                  setNotificationsOn((v) => !v);
                  showToast(
                    !notificationsOn
                      ? 'Artist release notifications enabled'
                      : 'Notifications muted'
                  );
                }}
                onDownloadAll={handleDownloadAll}
                onClearDownloads={handleClearDownloads}
                allTracks={tracks}
                tracks={artistTracks}
                ytResults={ytResults}
                isSearchingYt={isSearchingYt}
                activeTrack={activeTrack}
                isPlaying={isPlaying}
                currentTime={currentTime}
                volume={volume}
                shuffle={shuffle}
                repeatMode={repeatMode}
                downloadProgress={downloadProgress}
                compactMode={compactMode}
                offlineOnly={offlineOnly}
                onToggleOfflineOnly={() => setOfflineOnly((v) => !v)}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onSearchFocus={() => setSearchOpen(true)}
                onVoiceSearch={handleVoiceSearch}
                onSelectTrack={handleSelectTrack}
                onAddToQueue={(t) => {
                  setTracks((prev) =>
                    prev.some((x) => x.id === t.id) ? prev : [...prev, t]
                  );
                  showToast(`Added "${t.title}" to Up Next`);
                }}
                onOpenPopup={(t) => {
                  handleSelectTrack(t);
                  setFloatingPopupOpen(true);
                }}
                onStartShufflePlay={handleStartShufflePlay}
                onTogglePlay={handleTogglePlay}
                onStopPlayback={handleStopPlayback}
                onNextTrack={handleNextTrack}
                onPrevTrack={handlePrevTrack}
                onSeek={handleSeek}
                onVolumeChange={handleVolumeChange}
                onToggleLike={handleToggleLike}
                onToggleFavourite={handleToggleFavourite}
                onDownloadTrack={handleDownloadTrack}
                onToggleShuffle={() => setShuffle((v) => !v)}
                onCycleRepeat={() =>
                  setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off'))
                }
                onOpenFloatingPopup={() => setFloatingPopupOpen(true)}
                showYtVideoPreview={showYtVideoPreview}
                onToggleYtVideoPreview={() => setShowYtVideoPreview((v) => !v)}
                hideMusicPopup={oneUiPrefs.hideMusicPopup}
                onToggleHideMusicPopup={() =>
                  handleUpdateOneUiPrefs({ hideMusicPopup: !oneUiPrefs.hideMusicPopup })
                }
                onEnterStandby={() => setStandbyMode(true)}
                onOpenShortcuts={() => setGestureGuideOpen(true)}
                onOpenInBrowser={(url) => {
                  setHandoffBrowserUrl(url);
                  setHandoffBrowserSeq((s) => s + 1);
                  handleSelectDockApp('browser');
                }}
                onUploadAudioFiles={handleUploadAudioFiles}
                customPlaylists={customPlaylists}
                onOpenCreateList={() => setCreateListOpen(true)}
                recentHistory={recentHistory}
                sectionLabel={`${activeNav} · CATALYST MUSIC`}
                onPlayPool={handlePlayPool}
                onSelectArtist={handleSelectArtist}
                selectedArtistName={selectedArtistBanner.name}
                eqPreset={eqPreset}
                eqBands={eqBands}
                eqPreampDb={eqPreampDb}
                bassBoost={bassBoost}
                onSelectEq={handleSelectEqPreset}
                onChangeEqBand={handleChangeEqBand}
                onChangeEqPreamp={setEqPreampDb}
                onToggleBassBoost={() => setBassBoost((v) => !v)}
                onResetEqFlat={handleResetEqFlat}
                musicTheme={musicTheme}
                onChangeMusicTheme={setMusicTheme}
                currentUserName={currentUser?.name || 'Catalyst User'}
                currentUserAvatar={currentUser?.avatarUrl}
                onOpenSettings={() => handleSelectDockApp('settings')}
                rightPanelOpen={musicRightDrawerOpen}
                onToggleRightPanel={() => setMusicRightDrawerOpen((v) => !v)}
              />

              <AnimatePresence>
                {searchOpen && (
                  <SearchOverlay
                    query={searchQuery}
                    onQueryChange={setSearchQuery}
                    localTracks={tracks}
                    ytResults={ytResults}
                    isSearchingYt={isSearchingYt}
                    onClose={() => setSearchOpen(false)}
                    onPlayNow={handleSelectTrack}
                    onOpenPopup={(t) => {
                      handleSelectTrack(t);
                      setFloatingPopupOpen(true);
                    }}
                    onDownload={handleDownloadTrack}
                    onAddToQueue={(t) => {
                      setTracks((prev) =>
                        prev.some((x) => x.id === t.id) ? prev : [...prev, t]
                      );
                      showToast(`Added "${t.title}" to Up Next`);
                    }}
                  />
                )}
              </AnimatePresence>
            </div>

            {!isSplitPane && (!isUploadedStudio || musicRightDrawerOpen) && (
              <div
                onPointerDown={handleRightSidePointerDown}
                onPointerMove={handleRightSidePointerMove}
                onPointerUp={handleRightSidePointerUp}
                onPointerCancel={handleRightSidePointerUp}
                onWheel={handleRightSideWheel}
                className="hidden lg:flex h-full border-l border-white/12 bg-slate-900/10"
              >
                <RightContextPanel
                  recommendedTrack={recommendedTrack}
                  activeTrack={activeTrack}
                  isPlaying={isPlaying}
                  currentTime={currentTime}
                  queueTracks={tracks}
                  recentHistory={recentHistory}
                  onPlayTrack={handleSelectTrack}
                  onPlayPool={handlePlayPool}
                  onSelectArtist={handleSelectArtist}
                  onToggleFavourite={handleToggleFavourite}
                  onTogglePlay={handleTogglePlay}
                  onSeek={handleSeek}
                  giantTouch={!compactMode}
                  transparentLyrics={oneUiPrefs.subtitleTransparent}
                  lyricsOpacityPct={oneUiPrefs.subtitleOpacityPct}
                  onToggleTransparentLyrics={() =>
                    handleUpdateOneUiPrefs({ subtitleTransparent: !oneUiPrefs.subtitleTransparent })
                  }
                />
              </div>
            )}
          </div>
        </motion.div>
      );
    }

    if (appId === 'video') {
      return (
        <VideoApp
          key="pane-video"
          currentUser={currentUser}
          onSignOut={handleSignOut}
          onOpenSettings={() => handleSelectDockApp('settings')}
          onOpenStandby={openFullscreenScreensaver}
          onShowToast={showToast}
          onPauseMusic={handlePauseMusic}
          onOpenInBrowser={(url) => {
            setHandoffBrowserUrl(url);
            setHandoffBrowserSeq((s) => s + 1);
            handleSelectDockApp('browser');
          }}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          isSplit={isSplitPane}
          isMaximized={maxFlag}
          onClose={() => handleCloseWindow('video')}
          onMinimize={() => handleMinimizeWindow('video')}
          onToggleMaximize={() => handleToggleMaximizeWindow('video')}
          onSnapLeft={() => handleSnapApp('video', 'left')}
          onSnapRight={() => handleSnapApp('video', 'right')}
          initialUrlToLoad={handoffVideoUrl}
          initialUrlSeq={handoffVideoSeq}
          simultaneousAudio={simultaneousAudio}
          onToggleSimultaneousAudio={() => setSimultaneousAudio((v) => !v)}
          musicPlaying={isPlaying}
          onToggleMusicPlay={handleTogglePlay}
          hideMusicPopup={oneUiPrefs.hideMusicPopup}
          onToggleHideMusicPopup={() =>
            handleUpdateOneUiPrefs({ hideMusicPopup: !oneUiPrefs.hideMusicPopup })
          }
          onSyncLiveVideo={handleSyncLiveVideo}
          transparentSubs={oneUiPrefs.subtitleTransparent}
          subOpacityPct={oneUiPrefs.subtitleOpacityPct}
          onChangeSubPrefs={handleUpdateOneUiPrefs}
          playerTheme={musicTheme}
          onChangePlayerTheme={setMusicTheme}
          mediaBlurPx={mediaBlurPx}
          mediaOpacityPct={mediaOpacityPct}
        />
      );
    }

    if (appId === 'photos') {
      return (
        <PhotosApp
          key="pane-photos"
          onUseAsWallpaper={(file) => {
            void handleUploadWallpaper(file);
          }}
          onShowToast={(m) => showToast(m, 'system', 'Catalyst Photos')}
          isSplit={isSplitPane}
          isMaximized={maxFlag}
          onClose={() => handleCloseWindow('photos')}
          onMinimize={() => handleMinimizeWindow('photos')}
          onToggleMaximize={() => handleToggleMaximizeWindow('photos')}
          onSnapLeft={() => handleSnapApp('photos', 'left')}
          onSnapRight={() => handleSnapApp('photos', 'right')}
        />
      );
    }

    if (appId === 'pdf') {
      return (
        <PdfViewerApp
          key="pane-pdf"
          currentUser={currentUser}
          isSplit={isSplitPane}
          isMaximized={maxFlag}
          onClose={() => handleCloseWindow('pdf')}
          onMinimize={() => handleMinimizeWindow('pdf')}
          onToggleMaximize={() => handleToggleMaximizeWindow('pdf')}
          onSnapLeft={() => handleSnapApp('pdf', 'left')}
          onSnapRight={() => handleSnapApp('pdf', 'right')}
          onShowToast={showToast}
          initialUrlToLoad={handoffPdfUrl}
        />
      );
    }

    if (appId === 'browser') {
      return (
        <BrowserApp
          key="pane-browser"
          isSplit={isSplitPane}
          isMaximized={maxFlag}
          onClose={() => handleCloseWindow('browser')}
          onMinimize={() => handleMinimizeWindow('browser')}
          onToggleMaximize={() => handleToggleMaximizeWindow('browser')}
          onSnapLeft={() => handleSnapApp('browser', 'left')}
          onSnapRight={() => handleSnapApp('browser', 'right')}
          onShowToast={showToast}
          onOpenInVideo={(url) => {
            setHandoffVideoUrl(url);
            setHandoffVideoSeq((s) => s + 1);
            handleSelectDockApp('video');
          }}
          onOpenInPdf={(url) => {
            setHandoffPdfUrl(url);
            handleSelectDockApp('pdf');
          }}
          initialUrlToLoad={handoffBrowserUrl}
          initialUrlSeq={handoffBrowserSeq}
        />
      );
    }

    if (appId === 'calculator') {
      return (
        <CalculatorApp
          key="pane-calculator"
          isSplit={isSplitPane}
          isMaximized={maxFlag}
          onClose={() => handleCloseWindow('calculator')}
          onMinimize={() => handleMinimizeWindow('calculator')}
          onToggleMaximize={() => handleToggleMaximizeWindow('calculator')}
          onSnapLeft={() => handleSnapApp('calculator', 'left')}
          onSnapRight={() => handleSnapApp('calculator', 'right')}
          onShowToast={(m) => showToast(m, 'system', 'Calculator')}
        />
      );
    }

    if (appId === 'notes') {
      return (
        <QuickNotesApp
          key="pane-notes"
          notes={quickNotes}
          onUpdateNotes={setQuickNotes}
          isSplit={isSplitPane}
          isMaximized={maxFlag}
          onClose={() => handleCloseWindow('notes')}
          onMinimize={() => handleMinimizeWindow('notes')}
          onToggleMaximize={() => handleToggleMaximizeWindow('notes')}
          onSnapLeft={() => handleSnapApp('notes', 'left')}
          onSnapRight={() => handleSnapApp('notes', 'right')}
          onShowToast={(m) => showToast(m, 'system', 'Quick Notes')}
        />
      );
    }

    if (appId === 'precision-clock') {
      return (
        <PrecisionClockApp
          key="pane-precision-clock"
          wallpaperPreset={wallpaperPreset}
          customWallpaperUrl={customWallpaperUrl}
          customWallpaperType={customWallpaperType}
          brightnessDim={brightnessDim}
          activeTrack={activeTrack}
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
          onPrevTrack={handlePrevTrack}
          onNextTrack={handleNextTrack}
          isHomeScreensaver={isHomeScreensaver}
          onToggleHomeScreensaver={() => setIsHomeScreensaver((v) => !v)}
          onOpenFullscreenScreensaver={openFullscreenScreensaver}
          isSplit={isSplitPane}
          isMaximized={maxFlag}
          onClose={() => handleCloseWindow('precision-clock')}
          onMinimize={() => handleMinimizeWindow('precision-clock')}
          onToggleMaximize={() => handleToggleMaximizeWindow('precision-clock')}
          onSnapLeft={() => handleSnapApp('precision-clock', 'left')}
          onSnapRight={() => handleSnapApp('precision-clock', 'right')}
          onShowToast={(m) => showToast(m, 'system', 'Precision Screensaver')}
        />
      );
    }

    if (appId === 'settings') {
      return (
        <SettingsApp
          key="pane-settings"
          currentUser={currentUser}
          onSignOut={handleSignOut}
          wallpaperPreset={wallpaperPreset}
          onSelectWallpaper={(p) => {
            if (p !== 'custom-upload') {
              setActiveLocalWallpaperId(null);
              setActiveLocalWallpaperIdState(null);
            }
            setWallpaperPreset(p);
            showToast(`Wallpaper switched to ${p}`, 'system', 'Wallpaper');
          }}
          wallpaperShuffle={wallpaperShuffle}
          onChangeWallpaperShuffle={(patch) =>
            setWallpaperShuffle((prev) => ({ ...prev, ...patch }))
          }
          onShuffleWallpaperNow={handleShuffleWallpaperNow}
          customWallpaperUrl={customWallpaperUrl}
          customWallpaperType={customWallpaperType}
          onUploadWallpaper={handleUploadWallpaper}
          onClearCustomWallpaper={() => {
            setActiveLocalWallpaperId(null);
            setActiveLocalWallpaperIdState(null);
            setCustomWallpaperUrl(null);
            setCustomWallpaperType(null);
            setWallpaperPreset('catalyst-unique-default');
            showToast('Restored Catalyst Unique OS wallpaper', 'system', 'Wallpaper');
          }}
          clockConfig={clockConfig}
          onChangeClockConfig={(patch) => setClockConfig((prev) => ({ ...prev, ...patch }))}
          lockClockConfig={lockClockConfig}
          onChangeLockClockConfig={(patch) => setLockClockConfig((prev) => ({ ...prev, ...patch }))}
          screensaverIdleSec={screensaverIdleSec}
          onChangeScreensaverIdleSec={(sec) => {
            setScreensaverIdleSec(sec);
            showToast(
              sec === 0
                ? 'Material Screensaver auto-idle disabled'
                : `Material Screensaver after ${sec / 60} min idle`,
              'system',
              'Screensaver'
            );
          }}
          onOpenScreensaver={openFullscreenScreensaver}
          clockAnalysis={clockAnalysis}
          savedClockLooks={savedClockLooks}
          onSaveClockLook={handleSaveClockLook}
          onApplyClockLook={handleApplyClockLook}
          onDeleteClockLook={handleDeleteClockLook}
          onOpenPrecisionClock={openFullscreenScreensaver}
          savedLocalWallpapers={savedLocalWallpapers}
          activeLocalWallpaperId={activeLocalWallpaperId}
          onSelectLocalWallpaper={handleSelectLocalWallpaper}
          onDeleteLocalWallpaper={handleDeleteLocalWallpaper}
          appearance={appearance}
          onChangeAppearance={(patch) => setAppearance((prev) => ({ ...prev, ...patch }))}
          homeWidgetsVisible={homeWidgetsVisible}
          onChangeHomeWidgetsVisible={(patch) =>
            setHomeWidgetsVisible((prev) => ({ ...prev, ...patch }))
          }
          zenConfig={zenConfig}
          onChangeZenConfig={handleChangeZenConfig}
          onResetWidgetPlacement={handleResetWidgetPlacement}
          shortcutsEnabled={shortcutsEnabled}
          onToggleShortcuts={() => setShortcutsEnabled((v) => !v)}
          fullscreenOnStartup={fullscreenOnStartup}
          onToggleFullscreenStartup={handleToggleFullscreenStartup}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          magicPointer={magicPointer}
          onChangeMagicPointer={(patch) => setMagicPointer((prev) => ({ ...prev, ...patch }))}
          cursorStyle={cursorStyle}
          onSelectCursor={(id) => {
            setCursorStyle(id);
            showToast(`Cursor updated: ${id}`, 'system', 'Pointer');
          }}
          snowEnabled={snowEnabled}
          onToggleSnow={() =>
            setSnowEnabled((v) => {
              const next = !v;
              showToast(next ? 'Snowfall aura enabled' : 'Snowfall aura disabled', 'system', 'Effects');
              return next;
            })
          }
          snowConfig={snowConfig}
          onChangeSnowConfig={(patch) => setSnowConfig((prev) => ({ ...prev, ...patch }))}
          onClearSnowPile={() => {
            setSnowClearSignal((n) => n + 1);
            showToast('Cleared bottom snow accumulation', 'system', 'Snow Studio');
          }}
          edgeConfig={edgeConfig}
          onChangeEdgeConfig={(patch) => setEdgeConfig((prev) => ({ ...prev, ...patch }))}
          statusBarConfig={statusBarConfig}
          onChangeStatusBarConfig={(patch) => setStatusBarConfig((prev) => ({ ...prev, ...patch }))}
          hiddenDockApps={hiddenDockApps}
          pinnedOsApps={pinnedOsApps}
          onTogglePinOsApp={handleTogglePinOsApp}
          onToggleHideDockApp={handleToggleHideDockApp}
          onRestoreAllDockApps={handleRestoreAllDockApps}
          notificationCount={notifications.length}
          onClearNotifications={() => {
            setNotifications([]);
            showToast('Cleared notification history', 'system', 'Alerts');
          }}
          notifSoundConfig={notifSoundConfig}
          onChangeNotifSoundConfig={(patch) =>
            setNotifSoundConfig((prev) => ({ ...prev, ...patch }))
          }
          onTestNotificationSound={handleTestNotificationSound}
          eqPreset={eqPreset}
          eqBands={eqBands}
          eqPreampDb={eqPreampDb}
          onSelectEq={handleSelectEqPreset}
          onChangeEqBand={handleChangeEqBand}
          onChangeEqPreamp={setEqPreampDb}
          onResetEqFlat={handleResetEqFlat}
          bassBoost={bassBoost}
          onToggleBassBoost={() => setBassBoost((v) => !v)}
          simultaneousAudio={simultaneousAudio}
          onToggleSimultaneousAudio={() => setSimultaneousAudio((v) => !v)}
          brightnessDim={brightnessDim}
          onChangeBrightnessDim={setBrightnessDim}
          sleepTimerMin={sleepTimerMin}
          onChangeSleepTimer={(m) => {
            setSleepTimerMin(m);
            showToast(m === 0 ? 'Sleep timer off' : `Sleep timer set to ${m} min`, 'media', 'Timer');
          }}
          onUpdateUser={handleUpdateUser}
          onImportYtLibrary={handleImportYtLibrary}
          livePillMode={livePillMode}
          onChangeLivePillMode={handleChangeLivePillMode}
          nowBarConfig={nowBarConfig}
          onChangeNowBarConfig={(patch) => setNowBarConfig((prev) => ({ ...prev, ...patch }))}
          dynamicIslandConfig={dynamicIslandConfig}
          onChangeDynamicIslandConfig={(patch) =>
            setDynamicIslandConfig((prev) => ({ ...prev, ...patch }))
          }
          oneUiPrefs={oneUiPrefs}
          onChangeOneUiPrefs={handleUpdateOneUiPrefs}
          systemPermissions={systemPermissions}
          onUpdatePermission={handleUpdatePermission}
          onRequestNativePermission={handleRequestNativePermission}
          onGrantAllSupportedPermissions={handleGrantAllSupportedPermissions}
          onCatchUpSystemAlerts={() => void handleCatchUpSystemAlerts()}
          alarms={alarms}
          onOpenAlarmStudio={() => setAlarmStudioOpen(true)}
          onTriggerChargingAnimation={() => setChargingAnimOpen(true)}
          chargingConfig={chargingConfig}
          onChangeChargingConfig={(patch) =>
            setChargingConfig((prev) => ({ ...prev, ...patch }))
          }
          musicTheme={musicTheme}
          onChangeMusicTheme={setMusicTheme}
          mediaBlurPx={mediaBlurPx}
          mediaOpacityPct={mediaOpacityPct}
          onChangeMediaBlurPx={setMediaBlurPx}
          onChangeMediaOpacityPct={setMediaOpacityPct}
          isHomeScreensaver={isHomeScreensaver}
          onToggleHomeScreensaver={() => setIsHomeScreensaver((v) => !v)}
          homeScreenApp={homeScreenApp}
          onChangeHomeScreenApp={handleChangeHomeScreenApp}
          dockTheme={dockTheme}
          onChangeDockTheme={handleChangeDockTheme}
          network={connectivity.network}
          wifiProfiles={connectivity.wifiProfiles}
          onSelectWifiProfile={connectivity.selectWifiProfile}
          onToggleWifi={connectivity.toggleWifi}
          onRefreshNetwork={() => void connectivity.refreshNetwork()}
          bluetoothDevices={connectivity.bluetoothDevices}
          bluetoothBusy={connectivity.bluetoothBusy}
          bluetoothStatusNote={connectivity.bluetoothStatusNote}
          onToggleBluetooth={connectivity.toggleBluetooth}
          onPairBluetoothDevice={() => void connectivity.pairBluetoothDevice()}
          onToggleBluetoothPeripheral={(id) => void connectivity.togglePeripheralConnection(id)}
          onRemoveBluetoothDevice={connectivity.removeBluetoothDevice}
          glassOsModeId={glassOsModeId}
          onApplyGlassOsMode={handleApplyGlassOsMode}
          kioskState={kioskState}
          onToggleKioskEnabled={handleToggleKioskEnabled}
          onToggleKioskOption={handleToggleKioskOption}
          onBulkKioskOptions={handleBulkKioskOptions}
          pinnedWebAppIds={pinnedWebAppIds}
          onTogglePinWebApp={handleTogglePinWebApp}
          customWebAppIcons={customWebAppIcons}
          onUpdateCustomWebAppIcon={handleUpdateCustomWebAppIcon}
          onGrantKioskHardwareAndFiles={handleGrantKioskHardwareAndFiles}
          onReplayIntro={() => setShowIntroOverlay(true)}
          isSplit={isSplitPane}
          isMaximized={maxFlag}
          onClose={() => handleCloseWindow('settings')}
          onMinimize={() => handleMinimizeWindow('settings')}
          onToggleMaximize={() => handleToggleMaximizeWindow('settings')}
          onSnapLeft={() => handleSnapApp('settings', 'left')}
          onSnapRight={() => handleSnapApp('settings', 'right')}
        />
      );
    }

    if (appId === 'zen-ring') {
      // Rendered as a borderless full-screen overlay at root level so no window chrome or borders appear.
      return null;
    }

    return (
      <StudyPlannerApp
        key="pane-study"
        store={studyStore}
        onUpdateStore={setStudyStore}
        notifPermission={notifPermission}
        onRequestNotifPermission={handleRequestNotifPermission}
        onSendTestNotification={() =>
          sendDesktopNotification('Catalyst Study Test Alert', 'Desktop notifications are working!')
        }
        onLaunchPomodoroForSubject={(subId) => {
          setPomoSubjectId(subId);
          handleSelectDockApp('zen-ring');
        }}
        onShowToast={showToast}
        isSplit={isSplitPane}
        isMaximized={maxFlag}
        onClose={() => handleCloseWindow('study')}
        onMinimize={() => handleMinimizeWindow('study')}
        onToggleMaximize={() => handleToggleMaximizeWindow('study')}
        onSnapLeft={() => handleSnapApp('study', 'left')}
        onSnapRight={() => handleSnapApp('study', 'right')}
        pomoMode={pomoMode}
        pomoDurations={pomoDurations}
        pomoSecondsLeft={pomoSecondsLeft}
        pomoRunning={pomoRunning}
        onTogglePomoRunning={() => setPomoRunning((v) => !v)}
        onResetPomoTimer={() => {
          setPomoRunning(false);
          setPomoSecondsLeft(pomoDurations[pomoMode] * 60);
        }}
        onSelectPomoPreset={(m, mins) => {
          setPomoRunning(false);
          setPomoMode(m);
          setPomoDurations((prev) => ({ ...prev, [m]: mins }));
          setPomoSecondsLeft(mins * 60);
        }}
        onOpenZenRing={() => handleSelectDockApp('zen-ring')}
        onOpenMochiStudio={() => setMochiStudioOpen(true)}
        zenConfig={zenConfig}
        onChangeZenConfig={handleChangeZenConfig}
      />
    );
  };

  return (
    <div
      className={`relative w-screen h-screen overflow-hidden flex flex-col items-center justify-center ${
        fullscreenNoDockApp
          ? 'p-0'
          : currentUser
          ? `pt-11 ${appearance.dockMode === 'always' || appearance.dockMode === 'minimal' ? 'pb-20' : 'pb-4'} px-3 sm:px-5`
          : 'p-3 sm:p-5'
      }`}
    >
      {/* Apple Logo Boot Intro (video intro remains removed) */}
      <AnimatePresence>
        {showIntroOverlay && (
          <CatalystIntroOverlay
            introMode="apple"
            userName={currentUser?.name}
            onComplete={() => setShowIntroOverlay(false)}
          />
        )}
      </AnimatePresence>

      {/* Glass Blur Animated Login Gate for Catalyst OS */}
      <AnimatePresence>
        {!currentUser && <LoginPage onLogin={handleLogin} />}
      </AnimatePresence>

      {/* 60fps Live Wallpaper Engine + Audio-Reactive Snow & 10 Modern Visualizer Edge Effects */}
      <LiveWallpaper
        preset={wallpaperPreset}
        customWallpaperUrl={customWallpaperUrl}
        customWallpaperType={customWallpaperType}
        activeTrack={activeTrack}
        isPlaying={isPlaying}
        brightnessDim={brightnessDim}
      />

      <EdgeEffectsOverlay
        snowEnabled={snowEnabled}
        snowConfig={snowConfig}
        snowClearSignal={snowClearSignal}
        edgeConfig={edgeConfig}
        isAudioActive={isPlaying || liveVideoInfo.isPlaying}
        volume={volume}
        activeTrack={activeTrack}
        musicWidgetStyle={chargingConfig.musicWidgetStyle}
        isCharging={isCharging}
        chargingStyle={chargingConfig.style}
      />

      {currentUser && !isLocked && (
        <MagicPointerOverlay
          config={magicPointer}
          isPlaying={isPlaying}
          onSaveSelectionToNotes={handleSaveAiToNotes}
          onTogglePlay={handleTogglePlay}
          onToggleSplit={handleQuickToggleSplit}
          onOpenWidgets={() => {
            setWidgetPanelTab('widgets');
            setWidgetPanelOpen(true);
          }}
          onOpenSettings={() => handleSelectDockApp('settings')}
        />
      )}

      <OfflineIndicator />

      {/* Minimalist / Classic Top Menu Bar */}
      {currentUser && !standbyMode && !isLocked && !fullscreenNoDockApp && (
        <MacMenuBar
          activeApp={activeApp}
          topBarMode={appearance.topBarMode}
          isSplitActive={Boolean(visibleSecondaryApp)}
          wifiOn={appearance.wifiOn}
          bluetoothOn={appearance.bluetoothOn}
          bluetoothConnectedCount={connectivity.bluetoothDevices.filter((d) => d.connected).length}
          networkName={connectivity.network.networkName}
          onToggleWifi={connectivity.toggleWifi}
          onToggleBluetooth={connectivity.toggleBluetooth}
          focusDnd={appearance.focusDnd}
          nowPlayingTitle={
            activeTrack ? `${activeTrack.title} · ${activeTrack.artist}` : 'Catalyst Music'
          }
          isPlaying={isPlaying}
          isVideoPlaying={liveVideoInfo.isPlaying}
          onTogglePlay={handleTogglePlay}
          onPrevTrack={handlePrevTrack}
          onNextTrack={handleNextTrack}
          onChangeVolume={handleVolumeChange}
          pomodoroBadge={pomoBadgeStr}
          nextAlarmBadge={getNextEnabledAlarm(alarms)?.countdownLabel || null}
          isAlarmRinging={Boolean(ringingAlarm)}
          onOpenAlarmStudio={() => setAlarmStudioOpen(true)}
          onTriggerChargingAnimation={() => setChargingAnimOpen(true)}
          volume={volume}
          currentUser={
            kioskState.enabled && kioskState.options.kiosk_061 && currentUser
              ? { ...currentUser, email: 'kiosk@protected' }
              : currentUser
          }
          notificationCount={notifications.length}
          widgetPanelOpen={widgetPanelOpen}
          startMenuOpen={startMenuOpen}
          statusBarConfig={statusBarConfig}
          hiddenDockApps={hiddenDockApps}
          pinnedOsApps={pinnedOsApps}
          dockMode={appearance.dockMode}
          onShowDock={() => {
            setAppearance((prev) => ({ ...prev, dockMode: 'always' }));
            showToast('Taskbar restored', 'system', 'Taskbar');
          }}
          onChangeStatusBarConfig={(patch) => setStatusBarConfig((prev) => ({ ...prev, ...patch }))}
          onSwitchApp={handleSelectDockApp}
          onOpenStartMenu={() => setStartMenuOpen((v) => !v)}
          onOpenControlCenter={() => setControlCenterOpen((v) => !v)}
          onHoverControlCenter={() => setControlCenterOpen(true)}
          onOpenDesksOverview={() => setDesksOverviewOpen((v) => !v)}
          onToggleWidgetPanel={() => {
            setWidgetPanelTab('live');
            setWidgetPanelOpen((v) => !v);
          }}
          onOpenNotificationsPanel={() => {
            cancelNotifHoverClose();
            setWidgetPanelTab('notifs');
            setWidgetPanelOpen(true);
          }}
          onHoverNotifications={() => {
            cancelNotifHoverClose();
            setWidgetPanelTab('notifs');
            setWidgetPanelOpen(true);
          }}
          onLeaveNotifications={scheduleNotifHoverClose}
          onQuickToggleSplit={handleQuickToggleSplit}
          onLockScreen={() => {
            setIsLocked(true);
            showToast('Screen locked', 'system', 'Catalyst Lockscreen');
          }}
          onPowerAction={() => setPowerState('menu')}
          onOpenIslandHelper={() => setIslandHelperDrawerOpen(true)}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
        />
      )}

      {/* Always-available tiny fullscreen pill on login screen so startup fullscreen can be toggled anytime */}
      {!currentUser && (
        <button
          type="button"
          onClick={handleToggleFullscreen}
          title={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
          aria-label={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
          className="fixed top-3 right-3 z-[65] w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-xl border border-white/25 text-white flex items-center justify-center shadow-lg transition-colors"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      )}

      {/* Flashlight Screen Glow Overlay when activated from Now Bar */}
      {flashlightActive && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[18] pointer-events-none bg-amber-50/20 mix-blend-screen"
        />
      )}

      {/* Real YouTube Music Background Engine (zero automatic popup on YT Music; video frame only if user explicitly toggles preview) */}
      {(() => {
        const ytEmbedStageActive = Boolean(
          activeTrack?.youtubeId &&
            !activeTrack.localAudioUrl &&
            !ytDirectAudioUrl &&
            !usingSynthFallback &&
            (isPlaying || showYtVideoPreview)
        );
        const stageVisible = Boolean(showYtVideoPreview);
        const dockOffset = currentUser ? 'bottom-24' : 'bottom-4';
        return (
          <div
            className={
              showYtVideoPreview
                ? `fixed ${dockOffset} right-5 z-40 rounded-2xl overflow-hidden border border-white/25 shadow-2xl bg-slate-950/90 backdrop-blur-2xl transition-all duration-300 flex flex-col ${
                    videoExpanded ? 'w-[480px] sm:w-[560px]' : 'w-[320px] sm:w-[368px]'
                  }`
                : ytEmbedStageActive
                ? 'fixed bottom-2 right-2 w-[280px] h-[160px] opacity-[0.01] pointer-events-none z-0 overflow-hidden'
                : 'fixed bottom-0 right-0 w-0 h-0 overflow-hidden pointer-events-none opacity-0'
            }
          >
            {stageVisible && (
              <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-950/80 border-b border-white/12 text-white shrink-0">
                <div className="min-w-0">
                  <div className="text-[11.5px] font-semibold truncate">
                    {activeTrack?.title || 'YouTube Music'}
                  </div>
                  <div className="text-[10px] text-white/60 truncate">
                    {activeTrack?.artist || 'Catalyst'} · {showYtVideoPreview ? 'Video' : 'YouTube Stream'}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {activeTrack?.youtubeId && (
                    <button
                      type="button"
                      onClick={() => void handleSwitchMusicModeOrMirror()}
                      title="Switch player mode or mirror inside this tab"
                      aria-label="Switch YouTube player mode or mirror"
                      className="h-6 px-2 rounded-full bg-white/10 hover:bg-emerald-400/25 text-white text-[10px] font-medium flex items-center gap-1 transition-colors"
                    >
                      <RotateCw className="w-3 h-3 text-emerald-300" />
                      <span>Fix</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!showYtVideoPreview) {
                        setShowYtVideoPreview(true);
                      } else {
                        setVideoExpanded((v) => !v);
                      }
                    }}
                    aria-label={
                      !showYtVideoPreview
                        ? 'Expand YouTube player'
                        : videoExpanded
                        ? 'Compact video size'
                        : 'Expand video size'
                    }
                    className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                  >
                    {showYtVideoPreview && videoExpanded ? (
                      <Minimize2 className="w-3 h-3" />
                    ) : (
                      <Maximize2 className="w-3 h-3" />
                    )}
                  </button>
                  {showYtVideoPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowYtVideoPreview(false);
                        setVideoExpanded(false);
                      }}
                      aria-label="Dock YouTube video preview"
                      className="w-6 h-6 rounded-full bg-white/10 hover:bg-rose-500/40 text-white flex items-center justify-center transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Direct HTML5 YouTube Audio Engine */}
            <audio
              ref={ytDirectAudioRef}
              src={ytDirectAudioUrl || undefined}
              autoPlay
              playsInline
              preload="auto"
              onLoadedMetadata={(e) => {
                e.currentTarget.volume = volume;
                if (ytPendingStartSecRef.current > 0) {
                  e.currentTarget.currentTime = ytPendingStartSecRef.current;
                  ytPendingStartSecRef.current = 0;
                }
                if (e.currentTarget.duration > 10 && activeTrack) {
                  const dur = Math.round(e.currentTarget.duration);
                  setTracks((prev) =>
                    prev.map((t) =>
                      t.id === activeTrack.id
                        ? {
                            ...t,
                            durationSec: dur,
                            durationLabel: `${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')}`,
                          }
                        : t
                    )
                  );
                }
              }}
              onPlay={() => {
                ytDirectActiveRef.current = true;
                setUsingSynthFallback(false);
                if (!userPausedRef.current && !isPlayingRef.current) {
                  setIsPlaying(true);
                }
                if (!isExtensionContext() && ytDirectAudioUrl) {
                  audioEngine.attachExternalAudioElement(ytDirectAudioRef.current, ytDirectAudioUrl);
                }
              }}
              onPause={() => {
                // Hidden <audio> emits transient pause during src swaps and seeks; OS controllers govern pause state.
              }}
              onEnded={() => {
                if (!activeTrack) return;
                if (repeatMode === 'one' && ytDirectAudioRef.current) {
                  ytDirectAudioRef.current.currentTime = 0;
                  ytDirectAudioRef.current.play().catch(() => {});
                } else {
                  handleNextTrack();
                }
              }}
              onError={async () => {
                const tr = activeTrackRef.current;
                if (!tr || !isPlayingRef.current || userPausedRef.current) return;
                if (tr.youtubeId) {
                  failedDirectStreamIdsRef.current.add(tr.youtubeId);
                }
                ytDirectActiveRef.current = false;
                ytDirectTrackIdRef.current = null;
                setYtDirectAudioUrl(null);
                if (tr.youtubeId) {
                  const foundMirror = await findAndPlayMusicMirrorRef.current(tr, currentTimeRef.current);
                  if (foundMirror) return;
                }
                setUsingSynthFallback(true);
                audioEngine.start(tr, currentTimeRef.current);
              }}
              className="hidden"
            />

            <div className={stageVisible ? 'relative w-full aspect-video bg-black' : 'w-full h-full'}>
              <div ref={ytHostRef} className="w-full h-full" />
          {showYtVideoPreview && showVisualVideoFallback && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950 overflow-hidden p-4 text-center">
              <img
                src={activeTrack?.cover || ASSETS.coverCoastalDrive}
                alt={activeTrack?.title || 'Track'}
                className="absolute inset-0 w-full h-full object-cover opacity-35 blur-md scale-110"
                referrerPolicy="no-referrer"
              />
              <div className="relative z-10 flex flex-col items-center gap-2.5">
                <img
                  src={activeTrack?.cover || ASSETS.coverCoastalDrive}
                  alt={activeTrack?.title || 'Track'}
                  className="w-16 h-16 rounded-xl object-cover shadow-xl border border-white/25"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <div className="text-[13.5px] font-bold text-white">
                    {activeTrack?.title || 'No track selected'}
                  </div>
                  <div className="text-[11px] text-white/70">
                    {activeTrack?.artist || 'Search or load local audio'}
                  </div>
                </div>
                {isPlaying && (
                  <div className="flex items-end gap-1 h-4 mt-0.5">
                    <span className="w-1 h-full bg-emerald-300 rounded-full eq-bar-1" />
                    <span className="w-1 h-full bg-emerald-300 rounded-full eq-bar-2" />
                    <span className="w-1 h-full bg-emerald-300 rounded-full eq-bar-3" />
                    <span className="w-1 h-full bg-emerald-300 rounded-full eq-bar-1" />
                  </div>
                )}
              </div>
            </div>
          )}
            </div>
          </div>
        );
      })()}

      {/* Multi-App Glass Split View Workspace + Persistent Background Video Host */}
      {currentUser && (() => {
        const hideWorkspace = floatingPopupOpen;
        const effectiveHomeApp = !visiblePrimaryApp ? homeScreenApp : null;
        const isSplitActive = Boolean(visiblePrimaryApp && visibleSecondaryApp);
        const isVideoPrimary = visiblePrimaryApp === 'video';
        const isVideoSecondary = visibleSecondaryApp === 'video';
        const isVideoVisible =
          !hideWorkspace && (isVideoPrimary || isVideoSecondary || effectiveHomeApp === 'video');
        const showDesktopCutout =
          !hideWorkspace &&
          !visiblePrimaryApp &&
          !effectiveHomeApp &&
          !isHomeScreensaver &&
          !isLocked &&
          homeWidgetsVisible.clock &&
          clockConfig.depthEnabled &&
          Boolean(clockAnalysis.foregroundCutoutUrl);

        return (
          <>
            {/* Full-Screen Viewport Depth Cutout for Home Desktop Clock (z-[15] overlaps z-10 digits, beneath z-[26] skeleton & z-30 AI/dock) */}
            {showDesktopCutout && clockAnalysis.foregroundCutoutUrl && (
              <img
                src={clockAnalysis.foregroundCutoutUrl}
                alt=""
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 w-screen h-screen object-cover z-[15]"
              />
            )}
            <div
              className={
                hideWorkspace
                  ? 'fixed w-[2px] h-[2px] opacity-0 pointer-events-none -z-20 overflow-hidden'
                  : 'flex-1 min-h-0 w-full flex items-center justify-center'
              }
            >
            <div
              className={
                isSplitActive
                  ? 'relative z-10 w-full max-w-[1440px] h-full max-h-[840px] flex flex-col lg:flex-row gap-3'
                  : 'w-full h-full flex items-center justify-center'
              }
            >
              {!hideWorkspace &&
                (visiblePrimaryApp ? (
                  <>
                    {visiblePrimaryApp !== 'video' && (
                      <WindowPaneContext.Provider
                        value={{
                          appId: visiblePrimaryApp,
                          isFullscreenNoDock: fullscreenNoDockApp === visiblePrimaryApp,
                          onToggleFullscreenNoDock: () =>
                            handleToggleFullscreenNoDock(visiblePrimaryApp),
                          isHomeScreenApp: homeScreenApp === visiblePrimaryApp,
                          onToggleHomeScreenApp: () =>
                            handleChangeHomeScreenApp(
                              homeScreenApp === visiblePrimaryApp ? null : visiblePrimaryApp
                            ),
                        }}
                      >
                        <div
                          className={
                            fullscreenNoDockApp === visiblePrimaryApp
                              ? 'fixed inset-0 z-40 w-screen h-screen flex items-center justify-center [&_.soundbeats-shell]:!max-w-none [&_.soundbeats-shell]:!max-h-none [&_.soundbeats-shell]:!h-full [&_.soundbeats-shell]:!w-full [&_.soundbeats-shell]:!rounded-none'
                              : isSplitActive
                              ? `min-w-0 h-full order-1 ${
                                  activeDesk.splitRatio === '65-35' ? 'lg:w-[64%]' : 'lg:w-1/2'
                                }`
                              : activeSnapZone !== 'default'
                              ? `${getSnapZoneClass(activeSnapZone)} flex items-center justify-center [&_.soundbeats-shell]:!max-w-none [&_.soundbeats-shell]:!max-h-none [&_.soundbeats-shell]:!w-full [&_.soundbeats-shell]:!h-full`
                              : 'w-full h-full flex items-center justify-center'
                          }
                        >
                          {renderAppPane(visiblePrimaryApp, isSplitActive)}
                        </div>
                      </WindowPaneContext.Provider>
                    )}
                    {visibleSecondaryApp && visibleSecondaryApp !== 'video' && !fullscreenNoDockApp && (
                      <WindowPaneContext.Provider
                        value={{
                          appId: visibleSecondaryApp,
                          isFullscreenNoDock: false,
                          onToggleFullscreenNoDock: () =>
                            handleToggleFullscreenNoDock(visibleSecondaryApp),
                          isHomeScreenApp: homeScreenApp === visibleSecondaryApp,
                          onToggleHomeScreenApp: () =>
                            handleChangeHomeScreenApp(
                              homeScreenApp === visibleSecondaryApp ? null : visibleSecondaryApp
                            ),
                        }}
                      >
                        <div
                          className={`min-w-0 h-full order-2 ${
                            activeDesk.splitRatio === '65-35' ? 'lg:w-[36%]' : 'lg:w-1/2'
                          }`}
                        >
                          {renderAppPane(visibleSecondaryApp, true)}
                        </div>
                      </WindowPaneContext.Provider>
                    )}
                  </>
                ) : effectiveHomeApp ? (
                  effectiveHomeApp !== 'video' && (
                    <WindowPaneContext.Provider
                      value={{
                        appId: effectiveHomeApp,
                        isFullscreenNoDock: fullscreenNoDockApp === effectiveHomeApp,
                        onToggleFullscreenNoDock: () =>
                          handleToggleFullscreenNoDock(effectiveHomeApp),
                        isHomeScreenApp: true,
                        onToggleHomeScreenApp: () => handleChangeHomeScreenApp(null),
                      }}
                    >
                      <div
                        className={
                          fullscreenNoDockApp === effectiveHomeApp
                            ? 'fixed inset-0 z-40 w-screen h-screen flex items-center justify-center [&_.soundbeats-shell]:!max-w-none [&_.soundbeats-shell]:!max-h-none [&_.soundbeats-shell]:!h-full [&_.soundbeats-shell]:!w-full [&_.soundbeats-shell]:!rounded-none'
                            : 'w-full h-full flex items-center justify-center'
                        }
                      >
                        {renderAppPane(effectiveHomeApp, false)}
                      </div>
                    </WindowPaneContext.Provider>
                  )
                ) : (
                  <FreeDesktopOverlay
                    activeTrack={activeTrack}
                    recentTracks={recentHistory.length > 0 ? recentHistory : tracks}
                    isPlaying={isPlaying}
                    isVideoPlaying={liveVideoInfo.isPlaying}
                    activeVideo={liveVideoInfo.video}
                    onToggleVideoPlay={liveVideoInfo.togglePlay}
                    currentTime={currentTime}
                    clockConfig={clockConfig}
                    clockAnalysis={clockAnalysis}
                    onTogglePlay={handleTogglePlay}
                    onNextTrack={handleNextTrack}
                    onPrevTrack={handlePrevTrack}
                    onSeek={handleSeek}
                    onSelectTrack={handleSelectTrack}
                    onOpenApp={handleSelectDockApp}
                    onOpenWidgetList={() => {
                      setWidgetPanelTab('widgets');
                      setWidgetPanelOpen(true);
                    }}
                    onLockScreen={() => {
                      setIsLocked(true);
                      showToast('Screen locked', 'system', 'Catalyst Lockscreen');
                    }}
                    savedLooks={savedClockLooks}
                    onSaveClockLook={handleSaveClockLook}
                    onApplyClockLook={handleApplyClockLook}
                    onDeleteClockLook={handleDeleteClockLook}
                    onOpenPrecisionClock={openFullscreenScreensaver}
                    onChangeClockConfig={(patch) => setClockConfig((prev) => ({ ...prev, ...patch }))}
                    onExecuteAiActions={executeAiActions}
                    onSaveAiToNotes={handleSaveAiToNotes}
                    onShowToast={(m) => showToast(m, 'ai', 'My AI')}
                    studyTasks={studyStore.tasks}
                    notifPermission={notifPermission}
                    onRequestNotifPermission={handleRequestNotifPermission}
                    onToggleStudyTask={(taskId) =>
                      setStudyStore((prev) => ({
                        ...prev,
                        tasks: prev.tasks.map((t) =>
                          t.id === taskId ? { ...t, completed: !t.completed } : t
                        ),
                      }))
                    }
                    homeWidgetsVisible={homeWidgetsVisible}
                    onChangeHomeWidgetsVisible={(patch) =>
                      setHomeWidgetsVisible((prev) => ({ ...prev, ...patch }))
                    }
                    widgetPositions={homeWidgetPositions}
                    onChangeWidgetPositions={setHomeWidgetPositions}
                    onResetWidgetPlacement={handleResetWidgetPlacement}
                    homeResetSeq={homeResetSeq}
                    batteryPct={batteryPct}
                    studyTimeLabel={studyTimeLabel}
                    wallpaperPreset={wallpaperPreset}
                    customWallpaperUrl={customWallpaperUrl}
                    customWallpaperType={customWallpaperType}
                    brightnessDim={brightnessDim}
                    isHomeScreensaver={isHomeScreensaver}
                    onToggleHomeScreensaver={() => setIsHomeScreensaver((v) => !v)}
                    onLaunchFullscreenScreensaver={openFullscreenScreensaver}
                    chargingConfig={chargingConfig}
                    onChangeChargingConfig={(patch) =>
                      setChargingConfig((prev) => ({ ...prev, ...patch }))
                    }
                    enforceHttps={kioskState.enabled && Boolean(kioskState.options.kiosk_011)}
                    allowBacktickGoogleSearch={Boolean(kioskState.options.kiosk_014)}
                    allowDirectUrl={Boolean(kioskState.options.kiosk_015)}
                    clearAfterLaunch={Boolean(kioskState.options.kiosk_064)}
                    onOpenIslandHelper={() => setIslandHelperDrawerOpen(true)}
                    islandProgressPct={getTargetProgressPct(islandTarget)}
                    onOpenZenMode={() => handleSelectDockApp('zen-ring')}
                  />
                ))}

              {(openApps.includes('video') || effectiveHomeApp === 'video') && (
                <WindowPaneContext.Provider
                  value={{
                    appId: 'video',
                    isFullscreenNoDock: fullscreenNoDockApp === 'video',
                    onToggleFullscreenNoDock: () => handleToggleFullscreenNoDock('video'),
                    isHomeScreenApp: homeScreenApp === 'video',
                    onToggleHomeScreenApp: () =>
                      handleChangeHomeScreenApp(homeScreenApp === 'video' ? null : 'video'),
                  }}
                >
                  <div
                    key="persistent-video-host"
                    className={
                      !isVideoVisible
                        ? 'fixed bottom-2 right-2 w-[320px] h-[200px] opacity-[0.001] pointer-events-none -z-20 overflow-hidden'
                        : fullscreenNoDockApp === 'video'
                        ? 'fixed inset-0 z-40 w-screen h-screen flex items-center justify-center [&_.soundbeats-shell]:!max-w-none [&_.soundbeats-shell]:!max-h-none [&_.soundbeats-shell]:!h-full [&_.soundbeats-shell]:!w-full [&_.soundbeats-shell]:!rounded-none'
                        : isSplitActive
                        ? `min-w-0 h-full ${isVideoPrimary ? 'order-1' : 'order-2'} ${
                            isVideoPrimary
                              ? activeDesk.splitRatio === '65-35'
                                ? 'lg:w-[64%]'
                                : 'lg:w-1/2'
                              : activeDesk.splitRatio === '65-35'
                              ? 'lg:w-[36%]'
                              : 'lg:w-1/2'
                          }`
                        : 'w-full h-full flex items-center justify-center'
                    }
                  >
                    <VideoApp
                      key="pane-video"
                      currentUser={currentUser}
                      onSignOut={handleSignOut}
                      onOpenSettings={() => handleSelectDockApp('settings')}
                      onOpenStandby={openFullscreenScreensaver}
                      onShowToast={(m) => showToast(m, 'media', 'Catalyst Video')}
                      onPauseMusic={handlePauseMusic}
                      onOpenInBrowser={(url) => {
                        setHandoffBrowserUrl(url);
                        setHandoffBrowserSeq((s) => s + 1);
                        handleSelectDockApp('browser');
                      }}
                      isFullscreen={isFullscreen}
                      onToggleFullscreen={handleToggleFullscreen}
                      isSplit={isSplitActive}
                      isMaximized={maximizedApp === 'video'}
                      onClose={() => handleCloseWindow('video')}
                      onMinimize={() => handleMinimizeWindow('video')}
                      onToggleMaximize={() => handleToggleMaximizeWindow('video')}
                      onSnapLeft={() => handleSnapApp('video', 'left')}
                      onSnapRight={() => handleSnapApp('video', 'right')}
                      initialUrlToLoad={handoffVideoUrl}
                      initialUrlSeq={handoffVideoSeq}
                      simultaneousAudio={simultaneousAudio}
                      onToggleSimultaneousAudio={() => setSimultaneousAudio((v) => !v)}
                      musicPlaying={isPlaying}
                      onToggleMusicPlay={handleTogglePlay}
                      hideMusicPopup={oneUiPrefs.hideMusicPopup}
                      onToggleHideMusicPopup={() =>
                        handleUpdateOneUiPrefs({ hideMusicPopup: !oneUiPrefs.hideMusicPopup })
                      }
                      onSyncLiveVideo={handleSyncLiveVideo}
                      transparentSubs={oneUiPrefs.subtitleTransparent}
                      subOpacityPct={oneUiPrefs.subtitleOpacityPct}
                      onChangeSubPrefs={handleUpdateOneUiPrefs}
                      playerTheme={musicTheme}
                      onChangePlayerTheme={setMusicTheme}
                      mediaBlurPx={mediaBlurPx}
                      mediaOpacityPct={mediaOpacityPct}
                    />
                  </div>
                </WindowPaneContext.Provider>
              )}

              {fullscreenNoDockApp && (
                <button
                  type="button"
                  onClick={() => setFullscreenNoDockApp(null)}
                  className="fixed top-2.5 left-1/2 -translate-x-1/2 z-[46] h-7 px-3 rounded-full bg-slate-950/65 hover:bg-slate-900/90 backdrop-blur-xl border border-white/25 text-white/85 hover:text-white text-[10.5px] font-semibold flex items-center gap-1.5 opacity-45 hover:opacity-100 transition-all shadow-lg"
                >
                  <Minimize2 className="w-3 h-3 text-emerald-300" />
                  <span>Exit Full Screen (Esc)</span>
                </button>
              )}
            </div>
          </div>
          </>
        );
      })()}

      {/* One UI 17 Desktop Live Activity Overlay — Strictly Mutually Exclusive (Samsung Now Bar OR iOS Dynamic Island) */}
      {currentUser && !standbyMode && !isLocked && livePillMode === 'now-bar' && nowBarConfig.enabledOnDesktop && (
        <NowBarOverlay
          config={nowBarConfig}
          surface="desktop"
          activeTrack={activeTrack}
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
          onPrevTrack={handlePrevTrack}
          onNextTrack={handleNextTrack}
          pomoTimeLabel={pomoBadgeStr || undefined}
          pomoRunning={pomoRunning}
          onOpenPomodoro={() => handleSelectDockApp('zen-ring')}
          nextTaskTitle={studyStore.tasks.find((t) => !t.completed)?.title}
          nextTaskTime={studyStore.tasks.find((t) => !t.completed)?.startTime}
          batteryPct={batteryPct}
          isCharging={isCharging}
          flashlightActive={flashlightActive}
          onToggleFlashlight={() => setFlashlightActive((v) => !v)}
          onOpenAi={() => {
            setWidgetPanelTab('live');
            setWidgetPanelOpen(true);
          }}
          onOpenMusic={() => handleSelectDockApp('music')}
          onSwitchToIsland={() => handleChangeLivePillMode('dynamic-island')}
          onChangeNowBarConfig={(patch) => setNowBarConfig((prev) => ({ ...prev, ...patch }))}
          onCloseNowBar={() => {
            setNowBarConfig((prev) => ({ ...prev, enabledOnDesktop: false }));
            showToast('Now Bar closed — reopen anytime from Control Center or Settings', 'system', 'Now Bar');
          }}
          dockHidden={appearance.dockMode !== 'always'}
        />
      )}

      {currentUser && !standbyMode && !isLocked && livePillMode === 'dynamic-island' && dynamicIslandConfig.enabledOnDesktop && (
        <DynamicIslandOverlay
          config={dynamicIslandConfig}
          surface="desktop"
          activeTrack={activeTrack}
          isPlaying={isPlaying}
          currentTime={currentTime}
          volume={volume}
          onChangeVolume={handleVolumeChange}
          onTogglePlay={handleTogglePlay}
          onPrevTrack={handlePrevTrack}
          onNextTrack={handleNextTrack}
          onSeek={handleSeek}
          pomoTimeLabel={pomoBadgeStr || undefined}
          pomoRunning={pomoRunning}
          onOpenPomodoro={() => handleSelectDockApp('zen-ring')}
          latestNotif={notifications[0] || null}
          onSwitchToNowBar={() => handleChangeLivePillMode('now-bar')}
          onChangeConfig={(patch) => setDynamicIslandConfig((prev) => ({ ...prev, ...patch }))}
          mergedDevices={statusBarConfig.mergedDevices || []}
          onToggleMergeDevice={(deviceId) =>
            setStatusBarConfig((prev) => {
              const cur = prev.mergedDevices || [];
              const exists = cur.includes(deviceId);
              const next = exists ? cur.filter((x) => x !== deviceId) : [...cur, deviceId];
              showToast(
                exists ? `Disconnected ${deviceId} from Catalyst 28 Island` : `Merged ${deviceId} into Catalyst 28 Island`,
                'system',
                'Device Merge'
              );
              return { ...prev, mergedDevices: next };
            })
          }
          targetHelper={{
            target: islandTarget,
            onChangeTarget: setIslandTarget,
            messages: islandChatMessages,
            onChangeMessages: setIslandChatMessages,
            prefs: islandHelperPrefs,
            onChangePrefs: setIslandHelperPrefs,
            activeAppLabel: visiblePrimaryApp || 'Desktop',
            onExpandComfortView: () => setIslandHelperDrawerOpen(true),
            onSyncStepToPlanner: handleSyncStepToPlanner,
            onOpenZenMode: () => handleSelectDockApp('zen-ring'),
            onShowToast: (m) => showToast(m, 'ai', '1st Target Helper'),
          }}
        />
      )}

      {/* Catalyst Frosted-Glass Floating App Dock, Left Floating Widget Bar & Right Invisible Gesture Section */}
      {currentUser && !standbyMode && !isLocked && !fullscreenNoDockApp && (
        <>
          <LeftFloatingWidgetBar
            visible={statusBarConfig.showLeftWidgetBar ?? true}
            activeTrack={activeTrack}
            isPlaying={isPlaying}
            onTogglePlay={handleTogglePlay}
            nextAlarmLabel={getNextEnabledAlarm(alarms)?.countdownLabel || null}
            onOpenAlarmStudio={() => setAlarmStudioOpen(true)}
            pomodoroBadge={pomoBadgeStr}
            onOpenPomodoro={() => handleSelectDockApp('zen-ring')}
            notificationCount={notifications.length}
            onOpenNotifications={() => {
              setWidgetPanelTab('notifs');
              setWidgetPanelOpen(true);
            }}
            grantedPermissionsCount={
              systemPermissions.filter((p) => p.decision === 'allow' || p.decision === 'automatic').length
            }
            totalPermissionsCount={systemPermissions.length}
            onOpenPermissions={() => handleSelectDockApp('settings')}
          />

          <RightInvisibleGestureStrip
            visible={statusBarConfig.showRightGestureStrip ?? true}
            volume={volume}
            onChangeVolume={handleVolumeChange}
            brightnessDim={brightnessDim}
            onChangeBrightnessDim={setBrightnessDim}
            onOpenRightPanel={() => {
              setWidgetPanelTab('notifs');
              setWidgetPanelOpen(true);
            }}
            onOpenTaskView={() => setDesksOverviewOpen(true)}
          />

          <MacGlassDock
            activeApp={visiblePrimaryApp}
            secondaryApp={visibleSecondaryApp}
            openApps={openApps}
            dockMode={appearance.dockMode}
            hiddenDockApps={hiddenDockApps}
            pinnedOsApps={pinnedOsApps}
            isMusicPlaying={isPlaying}
            isVideoPlaying={liveVideoInfo.isPlaying}
            startMenuOpen={startMenuOpen}
            onOpenStartMenu={() => setStartMenuOpen((v) => !v)}
            onSelectApp={handleSelectDockApp}
            onChangeDockMode={(mode) => {
              setAppearance((prev) => ({ ...prev, dockMode: mode }));
              if (mode === 'off') {
                showToast('Taskbar hidden — Now Bar stays accessible at bottom & restore anytime from Control Center', 'system', 'Taskbar');
              }
            }}
            onHideDockApp={handleHideDockApp}
            onRestoreAllDockApps={handleRestoreAllDockApps}
            onOpenDesksOverview={() => setDesksOverviewOpen(true)}
            onOpenControlCenter={() => setControlCenterOpen((v) => !v)}
            onLockScreen={() => {
              setIsLocked(true);
              showToast('Screen locked', 'system', 'Catalyst Lockscreen');
            }}
            onOpenStandby={openFullscreenScreensaver}
            dockTransparencyPct={appearance.dockTransparencyPct ?? 22}
            onChangeDockTransparency={(pct) =>
              setAppearance((prev) => ({ ...prev, dockTransparencyPct: pct }))
            }
            volume={volume}
            onChangeVolume={handleVolumeChange}
            brightnessDim={brightnessDim}
            onChangeBrightnessDim={setBrightnessDim}
            showNotch={statusBarConfig.showNotch}
            onToggleNotch={() =>
              setStatusBarConfig((prev) => ({ ...prev, showNotch: !prev.showNotch }))
            }
            dockTheme={dockTheme}
            onChangeDockTheme={handleChangeDockTheme}
            homeWidgetsVisible={homeWidgetsVisible}
            onChangeHomeWidgetsVisible={(patch) =>
              setHomeWidgetsVisible((prev) => ({ ...prev, ...patch }))
            }
            onResetWidgetPlacement={handleResetWidgetPlacement}
            settingIslandMinimalist={Boolean(statusBarConfig.settingIslandMinimalist)}
            onToggleSettingIslandMinimalist={() =>
              setStatusBarConfig((prev) => ({
                ...prev,
                settingIslandMinimalist: !prev.settingIslandMinimalist,
              }))
            }
            hideSettingIsland={Boolean(statusBarConfig.hideSettingIsland)}
            startMenuMacIcon={statusBarConfig.startMenuMacIcon ?? true}
            onOpenIslandHelper={() => setIslandHelperDrawerOpen(true)}
            onOpenGeminiAi={handleTriggerGeminiAi}
            onOpenAppStore={() => setAppStoreOpen(true)}
            onOpenFileExplorer={() => setFileExplorerOpen(true)}
            onOpenClipboard={() => setClipboardOpen(true)}
            onOpenSnapLayouts={() => setSnapOverlayOpen(true)}
            spaces={desks.map((d) => ({ id: d.id, name: d.name }))}
            activeSpaceId={activeDeskId}
            onSwitchSpace={handleSwitchSpace}
            onAddSpace={handleAddSpace}
            disableFloatingAnimations={Boolean(appearance.disableFloatingAnimations)}
            onToggleFloatingAnimations={() =>
              setAppearance((prev) => ({
                ...prev,
                disableFloatingAnimations: !prev.disableFloatingAnimations,
              }))
            }
          />
          {!desksOverviewOpen && (
            <button
              type="button"
              onClick={() => setDesksOverviewOpen(true)}
              onDoubleClick={() => {
                if (appearance.dockMode !== 'always') {
                  setAppearance((prev) => ({ ...prev, dockMode: 'always' }));
                }
              }}
              title="Open Task View & Multitask (double-click to restore Dock)"
              aria-label="Task View gesture bar"
              className="fixed bottom-1 left-1/2 -translate-x-1/2 z-[29] w-28 h-1.5 rounded-full bg-white/35 hover:bg-white/65 hover:w-36 transition-all shadow cursor-pointer"
            />
          )}
        </>
      )}

      {/* Draggable Floating Background Popup Player */}
      <AnimatePresence>
        {floatingPopupOpen && (
          <FloatingMiniPopup
            track={activeTrack}
            isPlaying={isPlaying}
            currentTime={currentTime}
            shuffle={shuffle}
            repeatMode={repeatMode}
            onTogglePlay={handleTogglePlay}
            onNext={handleNextTrack}
            onPrev={handlePrevTrack}
            onSeek={handleSeek}
            onToggleShuffle={() => setShuffle((v) => !v)}
            onCycleRepeat={() =>
              setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off'))
            }
            onDownloadTrack={handleDownloadTrack}
            onExpand={() => setFloatingPopupOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Centered Frosted Volume HUD Pill */}
      <AnimatePresence>
        {volumeHudVisible && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none rounded-2xl bg-slate-950/75 backdrop-blur-2xl border border-white/25 px-5 py-3.5 shadow-2xl flex items-center gap-3.5 min-w-[220px]"
          >
            <Volume2 className="w-5 h-5 text-emerald-300 shrink-0" />
            <div className="flex-1">
              <div className="flex justify-between text-[12px] font-semibold text-white mb-1.5">
                <span>Volume</span>
                <span className="tabular-nums">{Math.round(volume * 100)}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#6EE7B7] transition-all duration-75"
                  style={{ width: `${Math.round(volume * 100)}%` }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Centered Play/Pause Pulse */}
      <AnimatePresence>
        {playPulseIcon && (
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 0.95, scale: 1.05 }}
            exit={{ opacity: 0, scale: 1.25 }}
            transition={{ duration: 0.25 }}
            className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none w-16 h-16 rounded-full bg-slate-950/65 backdrop-blur-xl border border-white/25 flex items-center justify-center text-white shadow-2xl"
          >
            {playPulseIcon === 'play' ? (
              <Play className="w-7 h-7 fill-current ml-0.5" />
            ) : (
              <Pause className="w-7 h-7 fill-current" />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Glass Edge Notification Banner */}
      <AnimatePresence>
        {toastAlert && (
          <motion.div
            initial={{ opacity: 0, y: -18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.96 }}
            className="fixed top-10 right-4 z-[60] max-w-[350px] rounded-2xl bg-slate-950/55 backdrop-blur-md border border-white/25 px-3.5 py-2.5 text-white shadow-[0_18px_48px_rgba(0,0,0,0.42)] flex items-start gap-2.5 pointer-events-none"
          >
            <div className="w-7 h-7 rounded-xl bg-emerald-400/20 border border-emerald-300/35 flex items-center justify-center shrink-0 mt-0.5 text-[14px]">
              {toastAlert.category === 'study' ? (
                <span>⏰</span>
              ) : (
                <Bell className="w-3.5 h-3.5 text-emerald-300" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[11.5px] font-bold text-emerald-200 truncate">
                {toastAlert.title}
              </div>
              <div className="text-[12px] text-white/95 leading-snug break-words">
                {toastAlert.body}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create New Playlist Quick Modal */}
      <AnimatePresence>
        {createListOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-transparent backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm rounded-2xl bg-white/[0.06] backdrop-blur-2xl border border-white/20 p-5 text-white shadow-2xl space-y-4"
            >
              <h3 className="font-display text-base font-bold">Create New Playlist</h3>
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="e.g., Sunset Synth Mix"
                className="w-full px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-white/50 outline-none focus:border-emerald-300"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateListOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-white/10 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const name = newListName.trim() || 'My Desktop Mix';
                    setCustomPlaylists((prev) => [
                      ...prev,
                      { name, trackIds: activeTrack ? [activeTrack.id] : [] },
                    ]);
                    setNewListName('');
                    setCreateListOpen(false);
                    setActiveNav('Home');
                    showToast(`Created playlist "${name}"`);
                  }}
                  className="px-4 py-1.5 rounded-xl bg-emerald-400 text-emerald-950 text-xs font-semibold"
                >
                  Create
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modals & Drawers */}
      <AnimatePresence>
        {settingsOpen && (
          <CarSettingsDrawer
            wallpaperPreset={wallpaperPreset}
            onSelectWallpaper={setWallpaperPreset}
            hasCustomWallpaper={Boolean(customWallpaperUrl)}
            onUploadWallpaper={handleUploadWallpaper}
            onClearCustomWallpaper={() => {
              setActiveLocalWallpaperId(null);
              setActiveLocalWallpaperIdState(null);
              setCustomWallpaperUrl(null);
              setCustomWallpaperType(null);
              setWallpaperPreset('catalyst-unique-default');
              showToast('Restored Catalyst Unique OS wallpaper');
            }}
            compactMode={compactMode}
            onToggleCompactMode={() => setCompactMode((v) => !v)}
            showYtVideoPreview={showYtVideoPreview}
            onToggleYtVideoPreview={() => setShowYtVideoPreview((v) => !v)}
            eqPreset={eqPreset}
            eqBands={eqBands}
            eqPreampDb={eqPreampDb}
            onSelectEq={handleSelectEqPreset}
            onChangeEqBand={handleChangeEqBand}
            onChangeEqPreamp={setEqPreampDb}
            onResetEqFlat={handleResetEqFlat}
            bassBoost={bassBoost}
            onToggleBassBoost={() => setBassBoost((v) => !v)}
            offlineOnly={offlineOnly}
            onToggleOfflineOnly={() => setOfflineOnly((v) => !v)}
            mediaKeysEnabled={mediaKeysEnabled}
            onToggleMediaKeys={() => setMediaKeysEnabled((v) => !v)}
            brightnessDim={brightnessDim}
            onChangeBrightnessDim={setBrightnessDim}
            sleepTimerMin={sleepTimerMin}
            onChangeSleepTimer={(m) => {
              setSleepTimerMin(m);
              showToast(m === 0 ? 'Sleep timer off' : `Sleep timer set to ${m} min`);
            }}
            onToggleFullscreen={handleToggleFullscreen}
            onClose={() => setSettingsOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {gestureGuideOpen && (
          <GestureGuideModal
            onClose={() => setGestureGuideOpen(false)}
            onTestVolumeHud={showVolumeHud}
            onTestStop={handleStopPlayback}
            onTestStandby={() => setStandbyMode(true)}
            onTestPopup={() => setFloatingPopupOpen(true)}
            onTestDownloadCurrent={() => activeTrack && handleDownloadTrack(activeTrack.id)}
            onTestNextTrack={handleNextTrack}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {standbyMode && (
          <StandbyNightScreen
            track={activeTrack}
            isPlaying={isPlaying}
            wallpaperPreset={wallpaperPreset}
            customWallpaperUrl={customWallpaperUrl}
            customWallpaperType={customWallpaperType}
            brightnessDim={brightnessDim}
            isHomeScreensaver={isHomeScreensaver}
            onToggleHomeScreensaver={() => setIsHomeScreensaver((v) => !v)}
            onPrevTrack={handlePrevTrack}
            onNextTrack={handleNextTrack}
            onTogglePlay={handleTogglePlay}
            onWake={() => {
              setStandbyMode(false);
              if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => {});
              }
              showToast('Catalyst OS Awake');
            }}
          />
        )}
      </AnimatePresence>

      {/* Control Center & Glass Settings Popover */}
      <AnimatePresence>
        {controlCenterOpen && (
          <ControlCenterPopover
            appearance={appearance}
            onChangeAppearance={(patch) =>
              setAppearance((prev) => ({ ...prev, ...patch }))
            }
            volume={volume}
            onChangeVolume={handleVolumeChange}
            brightnessDim={brightnessDim}
            onChangeBrightnessDim={setBrightnessDim}
            wallpaperPreset={wallpaperPreset}
            onSelectWallpaper={(p) => {
              if (p !== 'custom-upload') {
                setActiveLocalWallpaperId(null);
                setActiveLocalWallpaperIdState(null);
              }
              setWallpaperPreset(p);
              showToast(`Wallpaper switched to ${p}`, 'system', 'Wallpaper');
            }}
            wallpaperShuffle={wallpaperShuffle}
            onChangeWallpaperShuffle={(patch) =>
              setWallpaperShuffle((prev) => ({ ...prev, ...patch }))
            }
            onShuffleWallpaperNow={handleShuffleWallpaperNow}
            onOpenStandby={openFullscreenScreensaver}
            onOpenLockScreen={() => setIsLocked(true)}
            onOpenDesksSplit={() => setDesksOverviewOpen(true)}
            onOpenFullSettings={() => handleSelectDockApp('settings')}
            onOpenPrecisionClock={openFullscreenScreensaver}
            onOpenAlarmStudio={() => setAlarmStudioOpen(true)}
            onTriggerChargingAnimation={() => setChargingAnimOpen(true)}
            chargingConfig={chargingConfig}
            onChangeChargingConfig={(patch) =>
              setChargingConfig((prev) => ({ ...prev, ...patch }))
            }
            statusBarConfig={statusBarConfig}
            onChangeStatusBarConfig={(patch) => setStatusBarConfig((prev) => ({ ...prev, ...patch }))}
            nowBarConfig={nowBarConfig}
            onChangeNowBarConfig={(patch) => setNowBarConfig((prev) => ({ ...prev, ...patch }))}
            activeTrack={activeTrack}
            isPlaying={isPlaying}
            onTogglePlay={handleTogglePlay}
            onPrevTrack={handlePrevTrack}
            onNextTrack={handleNextTrack}
            batteryPct={batteryPct}
            network={connectivity.network}
            wifiProfiles={connectivity.wifiProfiles}
            onSelectWifiProfile={connectivity.selectWifiProfile}
            onToggleWifi={connectivity.toggleWifi}
            onRefreshNetwork={() => void connectivity.refreshNetwork()}
            bluetoothDevices={connectivity.bluetoothDevices}
            bluetoothBusy={connectivity.bluetoothBusy}
            bluetoothStatusNote={connectivity.bluetoothStatusNote}
            onToggleBluetooth={connectivity.toggleBluetooth}
            onPairBluetoothDevice={() => void connectivity.pairBluetoothDevice()}
            onToggleBluetoothPeripheral={(id) => void connectivity.togglePeripheralConnection(id)}
            onRemoveBluetoothDevice={connectivity.removeBluetoothDevice}
            isHomeScreensaver={isHomeScreensaver}
            onToggleHomeScreensaver={() => setIsHomeScreensaver((v) => !v)}
            homeScreenApp={homeScreenApp}
            onChangeHomeScreenApp={handleChangeHomeScreenApp}
            dockTheme={dockTheme}
            onChangeDockTheme={handleChangeDockTheme}
            glassOsModeId={glassOsModeId}
            onApplyGlassOsMode={handleApplyGlassOsMode}
            kioskEnabled={kioskState.enabled}
            onToggleKioskMode={handleToggleKioskEnabled}
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
            onClose={() => setControlCenterOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Start Menu */}
      <AnimatePresence>
        {startMenuOpen && currentUser && !isLocked && (
          <GooglebookStartMenu
            currentUserName={currentUser.name}
            activeApp={activeApp}
            pinnedOsApps={pinnedOsApps}
            onTogglePinOsApp={handleTogglePinOsApp}
            pinnedWebAppIds={pinnedWebAppIds}
            onTogglePinWebApp={handleTogglePinWebApp}
            customWebAppIcons={customWebAppIcons}
            onUpdateCustomWebAppIcon={handleUpdateCustomWebAppIcon}
            startMenuBlurPx={appearance.startMenuBlurPx ?? 36}
            onChangeStartMenuBlur={(px) =>
              setAppearance((prev) => ({ ...prev, startMenuBlurPx: px }))
            }
            darkModeEnabled={Boolean(appearance.darkModeEnabled)}
            darkModeTintColor={appearance.darkModeTintColor || '#0a0c12'}
            enforceHttps={kioskState.enabled && Boolean(kioskState.options.kiosk_011)}
            onShowToast={(m) => showToast(m, 'system', 'Web Apps')}
            onSelectApp={handleSelectDockApp}
            onAskAi={(q) => {
              setWidgetPanelTab('live');
              setWidgetPanelOpen(true);
              showToast(`Ask My AI inside Widgets: "${q}"`, 'ai', 'My AI');
            }}
            onOpenWidgets={() => {
              setWidgetPanelTab('widgets');
              setWidgetPanelOpen(true);
            }}
            onOpenMochiStudio={() => setMochiStudioOpen(true)}
            onToggleSplit={handleQuickToggleSplit}
            onOpenTaskView={() => setDesksOverviewOpen(true)}
            onLockScreen={() => {
              setIsLocked(true);
              showToast('Screen locked', 'system', 'Catalyst Lockscreen');
            }}
            onPowerAction={() => setPowerState('menu')}
            onClose={() => setStartMenuOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Right-Corner Live Widget List, Background Video, Alerts, Snow Studio, Effects & Linux Cursors Drawer */}
      <AnimatePresence>
        {widgetPanelOpen && (
          <RightWidgetPanel
            initialTab={widgetPanelTab}
            activeTrack={activeTrack}
            isPlaying={isPlaying}
            currentTime={currentTime}
            onTogglePlay={handleTogglePlay}
            onNextTrack={handleNextTrack}
            onPrevTrack={handlePrevTrack}
            onSeekTrack={handleSeek}
            activeVideo={liveVideoInfo.video}
            isVideoPlaying={liveVideoInfo.isPlaying}
            onToggleVideoPlay={() => {
              if (!openApps.includes('video')) handleSelectDockApp('video');
              liveVideoInfo.togglePlay();
            }}
            onOpenVideoForeground={() => handleSelectDockApp('video')}
            simultaneousAudio={simultaneousAudio}
            onToggleSimultaneousAudio={() => setSimultaneousAudio((v) => !v)}
            notifications={notifications}
            onClearNotifications={() => setNotifications([])}
            onMarkAllNotifsRead={handleMarkAllNotifsRead}
            onDismissNotif={handleDismissNotif}
            onSnoozeNotif={handleSnoozeNotif}
            onReplyNotif={handleReplyNotif}
            focusSchedules={focusSchedules}
            onChangeFocusSchedules={setFocusSchedules}
            autoCloseOnHoverOff={statusBarConfig.autoCloseNotificationsOnHoverOff ?? true}
            onCancelHoverAutoClose={cancelNotifHoverClose}
            onCatchUpSystemAlerts={() => void handleCatchUpSystemAlerts()}
            onOpenAlarmStudio={() => setAlarmStudioOpen(true)}
            snowEnabled={snowEnabled}
            onToggleSnow={() =>
              setSnowEnabled((v) => {
                const next = !v;
                showToast(next ? 'Snowfall aura enabled' : 'Snowfall aura disabled', 'system', 'Effects');
                return next;
              })
            }
            snowConfig={snowConfig}
            onChangeSnowConfig={(patch) => setSnowConfig((prev) => ({ ...prev, ...patch }))}
            onClearSnowPile={() => {
              setSnowClearSignal((n) => n + 1);
              showToast('Cleared bottom snow accumulation', 'system', 'Snow Studio');
            }}
            edgeConfig={edgeConfig}
            onChangeEdgeConfig={(patch) => setEdgeConfig((prev) => ({ ...prev, ...patch }))}
            chargingConfig={chargingConfig}
            onChangeChargingConfig={(patch) =>
              setChargingConfig((prev) => ({ ...prev, ...patch }))
            }
            cursorStyle={cursorStyle}
            onSelectCursor={(id) => {
              setCursorStyle(id);
              showToast(`Cursor style: ${id}`, 'system', 'Pointer');
            }}
            magicPointer={magicPointer}
            onChangeMagicPointer={(patch) => setMagicPointer((prev) => ({ ...prev, ...patch }))}
            onOpenApp={handleSelectDockApp}
            homeWidgetsVisible={homeWidgetsVisible}
            onChangeHomeWidgetsVisible={(patch) =>
              setHomeWidgetsVisible((prev) => ({ ...prev, ...patch }))
            }
            onResetWidgetPlacement={handleResetWidgetPlacement}
            onExecuteAiActions={executeAiActions}
            onSaveAiToNotes={handleSaveAiToNotes}
            onShowToast={(m) => showToast(m, 'ai', 'My AI')}
            onClose={() => setWidgetPanelOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Glass Desks & Recent Apps Split View Overview */}
      <AnimatePresence>
        {desksOverviewOpen && (
          <GlassDesksOverview
            desks={desks}
            activeDeskId={activeDesk.id}
            openApps={openApps}
            recentApps={recentApps}
            appSubtitles={{
              music: activeTrack
                ? `${activeTrack.title} · ${activeTrack.artist}`
                : 'No recent track loaded',
              video: liveVideoInfo.video
                ? `${liveVideoInfo.video.title}${liveVideoInfo.isPlaying ? ' · Playing' : ''}`
                : 'YouTube · Class Store · Subtitles',
              photos: 'Camera · Upload · Gallery',
              pdf: 'Document Store · PDF Reader & Notes',
              browser: 'Web Search · ssyoutube · Glass Reader',
              study: `${studyStore.tasks.length} tasks · ${studyStore.subjects.length} subjects`,
              calculator: 'Scientific · Finance · Units · Health',
              notes: `${quickNotes.length} offline glass notes`,
              'precision-clock': 'Dual Orbital Dials · Focus · Fluids',
              'zen-ring': 'Island 1st Discipline · Zen Task Ring',
              settings: 'Dual Clocks · Snow · Effects · Homepage',
            }}
            onSelectDesk={(deskId) => setActiveDeskId(deskId)}
            onAddDesk={() => {
              const id = `desk-${Date.now()}`;
              setDesks((prev) => [
                ...prev,
                {
                  id,
                  name: `Desk ${prev.length + 1}`,
                  splitRatio: '50-50',
                  primaryApp: 'browser',
                  secondaryApp: 'study',
                },
              ]);
              setActiveDeskId(id);
            }}
            onRemoveDesk={(deskId) => {
              setDesks((prev) => {
                const rest = prev.filter((d) => d.id !== deskId);
                if (activeDeskId === deskId && rest[0]) setActiveDeskId(rest[0].id);
                return rest.length > 0 ? rest : prev;
              });
            }}
            onSetSplitLayout={(ratio: SplitRatio) => {
              setMaximizedApp(null);
              setDesks((prev) =>
                prev.map((d) => {
                  if (d.id !== activeDesk.id) return d;
                  const partner =
                    d.secondaryApp && d.secondaryApp !== d.primaryApp
                      ? d.secondaryApp
                      : recentApps.find((x) => x !== d.primaryApp) || 'study';
                  if (ratio !== 'single') {
                    touchRecent(d.primaryApp);
                    touchRecent(partner);
                  }
                  return { ...d, splitRatio: ratio, secondaryApp: partner };
                })
              );
            }}
            onSwapSplitPanes={() => {
              setDesks((prev) =>
                prev.map((d) =>
                  d.id === activeDesk.id && d.secondaryApp
                    ? { ...d, primaryApp: d.secondaryApp, secondaryApp: d.primaryApp }
                    : d
                )
              );
            }}
            onOpenAppFull={(app) => {
              touchRecent(app);
              setDesks((prev) =>
                prev.map((d) =>
                  d.id === activeDesk.id ? { ...d, splitRatio: 'single', primaryApp: app } : d
                )
              );
            }}
            onSnapAppLeft={(app) => handleSnapApp(app, 'left')}
            onSnapAppRight={(app) => handleSnapApp(app, 'right')}
            onCloseApp={handleCloseWindow}
            onCloseOverview={() => setDesksOverviewOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Independent Glass Lockscreen (Separate Clock Style, Complications & Mutually Exclusive Now Bar / Dynamic Island) */}
      <AnimatePresence>
        {isLocked && currentUser && (
          <GlassLockScreen
            wallpaperPreset={wallpaperPreset}
            wallpaperUrl={customWallpaperUrl}
            customWallpaperType={customWallpaperType}
            clockConfig={lockClockConfig}
            clockAnalysis={lockClockAnalysis}
            activeTrack={activeTrack}
            isPlaying={isPlaying}
            onTogglePlay={handleTogglePlay}
            activeVideo={liveVideoInfo.video}
            isVideoPlaying={liveVideoInfo.isPlaying}
            onToggleVideoPlay={liveVideoInfo.togglePlay}
            savedLooks={savedClockLooks}
            onSaveClockLook={handleSaveClockLook}
            onApplyClockLook={handleApplyClockLook}
            onDeleteClockLook={handleDeleteClockLook}
            onOpenPrecisionClock={() => {
              setIsLocked(false);
              openFullscreenScreensaver();
            }}
            onChangeClockConfig={(patch) => setLockClockConfig((prev) => ({ ...prev, ...patch }))}
            batteryPct={batteryPct}
            studyTimeLabel={studyTimeLabel}
            livePillMode={livePillMode}
            nowBarConfig={nowBarConfig}
            dynamicIslandConfig={dynamicIslandConfig}
            currentTime={currentTime}
            onPrevTrack={handlePrevTrack}
            onNextTrack={handleNextTrack}
            onSeekTrack={handleSeek}
            onSwitchLivePillMode={handleChangeLivePillMode}
            pomoTimeLabel={pomoBadgeStr || undefined}
            pomoRunning={pomoRunning}
            onUnlock={() => {
              setIsLocked(false);
              showToast('Unlocked Catalyst OS', 'system', 'Welcome Back');
            }}
          />
        )}
      </AnimatePresence>

      {/* Alarm Clocks with Full Long Songs Studio + Ringing Overlay + Samsung Charging Animation */}
      <AlarmClockStudioModal
        open={alarmStudioOpen}
        alarms={alarms}
        tracks={tracks}
        onSaveAlarms={setAlarms}
        onTestAlarm={(alarm) => void startAlarmRinging(alarm)}
        onClose={() => setAlarmStudioOpen(false)}
      />

      <RingingAlarmOverlay
        alarm={ringingAlarm}
        onSnooze={handleSnoozeRingingAlarm}
        onDismiss={handleDismissRingingAlarm}
      />

      <SamsungChargingOverlay
        open={chargingAnimOpen}
        batteryPct={batteryPct}
        config={chargingConfig}
        onChangeConfig={(patch) =>
          setChargingConfig((prev) => ({ ...prev, ...patch }))
        }
        onDismiss={() => setChargingAnimOpen(false)}
      />

      {/* Comfortable Full-Height My Island 1st Target Helper Side Drawer */}
      <AnimatePresence>
        {currentUser && !standbyMode && !isLocked && islandHelperDrawerOpen && (
          <motion.aside
            initial={{ x: '100%', opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.5 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="fixed top-9 right-2 bottom-2 z-[70] w-[calc(100vw-16px)] sm:w-[410px] rounded-[26px] overflow-hidden bg-slate-950/92 backdrop-blur-2xl border border-white/22 shadow-[-18px_0_60px_rgba(0,0,0,0.6)]"
          >
            <IslandTargetHelperPanel
              variant="drawer"
              target={islandTarget}
              onChangeTarget={setIslandTarget}
              messages={islandChatMessages}
              onChangeMessages={setIslandChatMessages}
              prefs={islandHelperPrefs}
              onChangePrefs={setIslandHelperPrefs}
              nowPlayingTitle={activeTrack?.title}
              pomoTimeLabel={pomoBadgeStr || undefined}
              activeAppLabel={visiblePrimaryApp || 'Desktop'}
              onClose={() => setIslandHelperDrawerOpen(false)}
              onSyncStepToPlanner={handleSyncStepToPlanner}
              onOpenZenMode={() => {
                setIslandHelperDrawerOpen(false);
                handleSelectDockApp('zen-ring');
              }}
              onShowToast={(m) => showToast(m, 'ai', '1st Target Helper')}
            />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Persistent Transparent Left-Corner Half-Ring Widget (Visible Across ALL Apps) */}
      {currentUser &&
        !standbyMode &&
        !isLocked &&
        !(
          visiblePrimaryApp === 'zen-ring' ||
          (openApps.includes('zen-ring') && !minimizedApps.includes('zen-ring'))
        ) && (
          <CornerHalfRingWidget
            store={studyStore}
            onUpdateStore={setStudyStore}
            zenConfig={zenConfig}
            onChangeZenConfig={handleChangeZenConfig}
            onOpenZenMode={() => handleSelectDockApp('zen-ring')}
            onShowToast={(m) => showToast(m, 'study', 'Zen Half-Ring')}
          />
        )}

      {/* Samurai startup intro disabled by user preference; Apple-style boot opens Lock Screen first */}
      {showOsZenIntro && (
        <JapaneseZenIntro
          samuraiMode={zenConfig.samuraiMode}
          onComplete={() => setShowOsZenIntro(false)}
        />
      )}

      {/* Borderless Full-Screen Zen Mode Task Ring (Directly over Blurred Active Wallpaper) */}
      <AnimatePresence>
        {currentUser &&
          !standbyMode &&
          !isLocked &&
          (visiblePrimaryApp === 'zen-ring' ||
            (openApps.includes('zen-ring') && !minimizedApps.includes('zen-ring'))) && (
            <ZenModeTaskRing
              store={studyStore}
              onUpdateStore={setStudyStore}
              zenConfig={zenConfig}
              onChangeZenConfig={handleChangeZenConfig}
              wallpaperPreset={wallpaperPreset}
              customWallpaperUrl={customWallpaperUrl}
              customWallpaperType={customWallpaperType}
              activeTrack={activeTrack}
              isPlaying={isPlaying}
              brightnessDim={brightnessDim}
              onOpenMochiStudio={() => setMochiStudioOpen(true)}
              onClose={() => handleCloseWindow('zen-ring')}
              onShowToast={(m) => showToast(m, 'study', 'Zen Mode Ring')}
            />
          )}
      </AnimatePresence>

      {/* Dedicated 360° Mochi Studio OS Window */}
      <AnimatePresence>
        {mochiStudioOpen && currentUser && !standbyMode && !isLocked && (
          <MochiStudioWindow
            store={studyStore}
            onClose={() => setMochiStudioOpen(false)}
            onShowToast={(m) => showToast(m, 'study', 'Mochi Studio')}
          />
        )}
      </AnimatePresence>
      {/* Live Floating Music Widget (shown automatically while playing outside Music app) */}
      <AnimatePresence>
        {isPlaying &&
          activeTrack &&
          currentUser &&
          !isLocked &&
          visiblePrimaryApp !== 'music' &&
          powerState === 'on' && (
            <motion.div
              key="floating-music-widget"
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={{ duration: 0.22 }}
              className={`fixed bottom-24 ${
                geminiQuickOpen ? 'left-4' : 'right-4'
              } z-[35] flex items-center gap-2 rounded-2xl bg-slate-950/78 backdrop-blur-2xl border border-white/18 px-2.5 py-2 shadow-2xl text-white max-w-[300px]`}
            >
              <button
                type="button"
                onClick={() => handleSelectDockApp('music')}
                className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
              >
                <img
                  src={activeTrack.cover || ASSETS.coverNeonDusk}
                  alt=""
                  className="w-9 h-9 rounded-xl object-cover shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold truncate">{activeTrack.title}</div>
                  <div className="text-[10.5px] text-white/65 truncate">{activeTrack.artist}</div>
                </div>
              </button>
              <button
                type="button"
                onClick={handlePrevTrack}
                aria-label="Previous track"
                className="w-6 h-6 rounded-full hover:bg-white/15 flex items-center justify-center shrink-0 cursor-pointer text-white/80"
              >
                <SkipBack className="w-3 h-3 fill-current" />
              </button>
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label="Pause"
                className="w-7 h-7 rounded-full bg-white text-slate-950 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5 fill-current" />
              </button>
              <button
                type="button"
                onClick={handleNextTrack}
                aria-label="Next track"
                className="w-6 h-6 rounded-full hover:bg-white/15 flex items-center justify-center shrink-0 cursor-pointer text-white/80"
              >
                <SkipForward className="w-3 h-3 fill-current" />
              </button>
            </motion.div>
          )}
      </AnimatePresence>

      {/* Power Menu, Apple Logo Power-Off Outro & Sleep Mode */}
      <PowerControlOverlay
        state={powerState}
        onSelectPowerOff={triggerPowerOff}
        onSelectSleep={() => setPowerState('sleeping')}
        onWakeOrCancel={handleWakeFromPower}
      />

      {/* Gemini AI Quick Panel near Setting Island */}
      {geminiQuickOpen && currentUser && !isLocked && powerState === 'on' && (
        <GeminiQuickPanel
          onClose={() => setGeminiQuickOpen(false)}
          onExecuteActions={executeAiActions}
          onSaveToNotes={handleSaveAiToNotes}
          activeAppLabel={visiblePrimaryApp || 'desktop'}
        />
      )}

      {/* App Store & Sandboxed Plugin Manager */}
      {appStoreOpen && (
        <AppStoreModal
          onClose={() => setAppStoreOpen(false)}
          onShowToast={(msg) => showToast(msg, 'system', 'App Store')}
        />
      )}

      {/* File Explorer & Trash / Recycle Bin */}
      {fileExplorerOpen && (
        <FileExplorerModal
          onClose={() => setFileExplorerOpen(false)}
          onShowToast={(msg) => showToast(msg, 'system', 'Files')}
        />
      )}

      {/* System Clipboard History (Alt+V / Ctrl+Shift+V) */}
      {clipboardOpen && (
        <ClipboardHistoryModal
          items={clipboardItems}
          onCopy={(item) => {
            if (item.kind === 'text' && navigator.clipboard?.writeText) {
              navigator.clipboard.writeText(item.content).catch(() => {});
            }
            showToast('Copied to clipboard', 'system', 'Clipboard');
          }}
          onAddManual={pushClipboardText}
          onTogglePin={(id) =>
            setClipboardItems((prev) =>
              prev.map((i) => (i.id === id ? { ...i, pinned: !i.pinned } : i))
            )
          }
          onDelete={(id) => setClipboardItems((prev) => prev.filter((i) => i.id !== id))}
          onClearUnpinned={() => setClipboardItems((prev) => prev.filter((i) => i.pinned))}
          onClose={() => setClipboardOpen(false)}
        />
      )}

      {/* Snap Layouts & Quarter-Screen Tiling Grid (Alt+Z) */}
      {snapOverlayOpen && (
        <SnapLayoutOverlay
          activeZone={activeSnapZone}
          activeAppLabel={visiblePrimaryApp || 'Desktop'}
          onSelectZone={(zone) => {
            setActiveSnapZone(zone);
            showToast(`Snapped window: ${zone}`, 'system', 'Snap Layouts');
          }}
          onClose={() => setSnapOverlayOpen(false)}
        />
      )}

      {/* Full-Dashboard Magic Ripple triggered when clicking Round Gemini AI Button */}
      {aiRipple && (
        <div
          key={aiRipple.id}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[54] overflow-hidden"
        >
          {[0, 120, 240].map((delayMs, idx) => (
            <span
              key={idx}
              className="ai-magic-ripple-ring absolute rounded-full"
              style={{
                left: aiRipple.x,
                top: aiRipple.y,
                width: '120vmax',
                height: '120vmax',
                animationDelay: `${delayMs}ms`,
                border:
                  idx === 0
                    ? '2px solid rgba(125, 211, 252, 0.72)'
                    : idx === 1
                    ? '2px solid rgba(192, 132, 252, 0.58)'
                    : '1.5px solid rgba(110, 231, 183, 0.48)',
                background:
                  idx === 0
                    ? 'radial-gradient(circle, rgba(56,189,248,0.18) 0%, rgba(168,85,247,0.08) 38%, transparent 70%)'
                    : 'transparent',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
