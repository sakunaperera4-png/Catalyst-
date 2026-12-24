import React, { useRef, useState } from 'react';
import {
  Bell,
  Bluetooth,
  Clock,
  Download,
  Droplets,
  Image as ImageIcon,
  LayoutGrid,
  LogOut,
  Music2,
  Palette,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  Upload,
  Volume2,
  Wifi,
} from 'lucide-react';
import { MacWindowControls } from './MacWindowHeader';
import type { CatalystUser } from './LoginPage';
import type { ActiveMacApp } from './MacShellBar';
import type { GlassAppearanceState } from './ControlCenterPopover';
import type { BluetoothPeripheral, NetworkTelemetry } from '../utils/deviceConnectivity';
import type { WallpaperClockAnalysis } from '../utils/wallpaperClockAnalyzer';
import type { SavedLocalWallpaperItem } from '../utils/wallpaperStorage';
import type { PermissionDecision, SystemPermissionItem } from '../data/systemPermissions';
import type { CatalystAlarm } from '../data/alarms';
import {
  MUSIC_THEME_OPTIONS,
  WALLPAPER_OPTIONS,
  resolveWallpaperPreviewSrc,
  type EqPreset,
  type MusicThemeId,
  type WallpaperPreset,
} from '../data/musicData';
import {
  WALLPAPER_SHUFFLE_INTERVALS,
  type WallpaperShuffleConfig,
  type WallpaperShuffleIntervalSec,
} from '../data/wallpapersCatalog';
import {
  EDGE_EFFECTS,
  LINUX_CURSORS,
  type AdaptiveClockConfig,
  type AppIconPack,
  type ChargingAnimationConfig,
  type DockThemeConfig,
  type DynamicIslandConfig,
  type EdgeEffectId,
  type EdgeVisualizerConfig,
  type HomeWidgetsVisibility,
  type LinuxCursorId,
  type LivePillMode,
  type MagicPointerConfig,
  type NotificationSoundConfig,
  type NowBarConfig,
  type OneUiMediaPrefs,
  type SavedClockLook,
  type ScreensaverIdleSec,
  type SnowSettingsConfig,
  type StatusBarConfig,
} from '../data/osEffects';
import { DEFAULT_ZEN_CONFIG, type ZenMagicConfig } from '../data/zenMagicData';
import { loadStudyStore } from '../data/studyTypes';
import {
  GLASS_TINT_SWATCHES,
  type GlassOsModePreset,
  type KioskState,
} from '../data/kioskConfig';
import { setStoredIconPack } from './CroppedAppIcon';
import {
  downloadFullOsExtensionPack,
  downloadMixedOsZenExtensionPack,
  downloadSeparateOsExtensionPack,
  downloadSeparateZenExtensionPack,
  type OfflineTaskItem,
} from '../utils/osExtensionDownload';

export interface YtLibraryImportPayload {
  playlistName: string;
  items: Array<{
    id: string;
    youtubeId: string;
    title: string;
    artist: string;
    album?: string;
    durationLabel?: string;
    durationSec?: number;
    cover: string;
    plays?: string;
  }>;
  markFavorites?: boolean;
  markHistory?: boolean;
}

function getExportTasksSnapshot(): OfflineTaskItem[] {
  try {
    const store = loadStudyStore();
    return (store.tasks || []).map((t) => {
      const [sh, sm] = (t.startTime || '09:00').split(':').map(Number);
      const [eh, em] = (t.endTime || '09:30').split(':').map(Number);
      const diff = (eh * 60 + em) - (sh * 60 + sm);
      return {
        id: t.id,
        title: t.title,
        startTime: t.startTime || '09:00',
        durationMin: diff > 0 ? diff : 30,
        completed: t.completed,
      };
    });
  } catch {
    return [];
  }
}

interface SettingsAppProps {
  currentUser: CatalystUser | null;
  onSignOut: () => void;
  wallpaperPreset: WallpaperPreset;
  onSelectWallpaper: (p: WallpaperPreset) => void;
  wallpaperShuffle?: WallpaperShuffleConfig;
  onChangeWallpaperShuffle?: (patch: Partial<WallpaperShuffleConfig>) => void;
  onShuffleWallpaperNow?: () => void;
  customWallpaperUrl: string | null;
  customWallpaperType?: 'image' | 'video' | null;
  onUploadWallpaper: (file: File) => void;
  onClearCustomWallpaper: () => void;
  clockConfig: AdaptiveClockConfig;
  onChangeClockConfig: (patch: Partial<AdaptiveClockConfig>) => void;
  lockClockConfig?: AdaptiveClockConfig;
  onChangeLockClockConfig?: (patch: Partial<AdaptiveClockConfig>) => void;
  screensaverIdleSec?: ScreensaverIdleSec;
  onChangeScreensaverIdleSec?: (sec: ScreensaverIdleSec) => void;
  onOpenScreensaver?: () => void;
  clockAnalysis: WallpaperClockAnalysis;
  savedClockLooks?: SavedClockLook[];
  onSaveClockLook?: (name?: string) => void;
  onApplyClockLook?: (look: SavedClockLook) => void;
  onDeleteClockLook?: (id: string) => void;
  onOpenPrecisionClock?: () => void;
  savedLocalWallpapers?: SavedLocalWallpaperItem[];
  activeLocalWallpaperId?: string | null;
  onSelectLocalWallpaper?: (item: SavedLocalWallpaperItem) => void;
  onDeleteLocalWallpaper?: (id: string) => void;
  appearance: GlassAppearanceState;
  onChangeAppearance: (patch: Partial<GlassAppearanceState>) => void;
  homeWidgetsVisible?: HomeWidgetsVisibility;
  onChangeHomeWidgetsVisible?: (patch: Partial<HomeWidgetsVisibility>) => void;
  zenConfig?: ZenMagicConfig;
  onChangeZenConfig?: (patch: Partial<ZenMagicConfig>) => void;
  onResetWidgetPlacement?: () => void;
  shortcutsEnabled?: boolean;
  onToggleShortcuts?: () => void;
  fullscreenOnStartup?: boolean;
  onToggleFullscreenStartup?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  magicPointer: MagicPointerConfig;
  onChangeMagicPointer: (patch: Partial<MagicPointerConfig>) => void;
  cursorStyle: LinuxCursorId;
  onSelectCursor: (id: LinuxCursorId) => void;
  snowEnabled: boolean;
  onToggleSnow: () => void;
  snowConfig?: SnowSettingsConfig;
  onChangeSnowConfig?: (patch: Partial<SnowSettingsConfig>) => void;
  onClearSnowPile?: () => void;
  edgeConfig: EdgeVisualizerConfig;
  onChangeEdgeConfig: (patch: Partial<EdgeVisualizerConfig>) => void;
  statusBarConfig: StatusBarConfig;
  onChangeStatusBarConfig: (patch: Partial<StatusBarConfig>) => void;
  hiddenDockApps?: ActiveMacApp[];
  pinnedOsApps?: ActiveMacApp[];
  onTogglePinOsApp?: (app: ActiveMacApp) => void;
  onToggleHideDockApp?: (app: ActiveMacApp) => void;
  onRestoreAllDockApps?: () => void;
  notificationCount: number;
  onClearNotifications: () => void;
  notifSoundConfig?: NotificationSoundConfig;
  onChangeNotifSoundConfig?: (patch: Partial<NotificationSoundConfig>) => void;
  onTestNotificationSound?: () => void;
  eqPreset: EqPreset;
  eqBands: number[];
  eqPreampDb: number;
  onSelectEq: (p: EqPreset) => void;
  onChangeEqBand: (index: number, db: number) => void;
  onChangeEqPreamp: (db: number) => void;
  onResetEqFlat: () => void;
  bassBoost: boolean;
  onToggleBassBoost: () => void;
  simultaneousAudio: boolean;
  onToggleSimultaneousAudio: () => void;
  brightnessDim: number;
  onChangeBrightnessDim: (v: number) => void;
  sleepTimerMin: 0 | 30 | 60;
  onChangeSleepTimer: (m: 0 | 30 | 60) => void;
  onUpdateUser?: (patch: Partial<CatalystUser>) => void;
  onImportYtLibrary?: (payload: YtLibraryImportPayload) => void;
  livePillMode?: LivePillMode;
  onChangeLivePillMode?: (mode: LivePillMode) => void;
  nowBarConfig?: NowBarConfig;
  onChangeNowBarConfig?: (patch: Partial<NowBarConfig>) => void;
  dynamicIslandConfig?: DynamicIslandConfig;
  onChangeDynamicIslandConfig?: (patch: Partial<DynamicIslandConfig>) => void;
  oneUiPrefs?: OneUiMediaPrefs;
  onChangeOneUiPrefs?: (patch: Partial<OneUiMediaPrefs>) => void;
  systemPermissions?: SystemPermissionItem[];
  onUpdatePermission?: (id: string, decision: PermissionDecision) => void;
  onRequestNativePermission?: (id: string) => void;
  onGrantAllSupportedPermissions?: () => void;
  onCatchUpSystemAlerts?: () => void;
  alarms?: CatalystAlarm[];
  onOpenAlarmStudio?: () => void;
  onTriggerChargingAnimation?: () => void;
  chargingConfig?: ChargingAnimationConfig;
  onChangeChargingConfig?: (patch: Partial<ChargingAnimationConfig>) => void;
  musicTheme?: MusicThemeId;
  onChangeMusicTheme?: (theme: MusicThemeId) => void;
  mediaBlurPx?: number;
  mediaOpacityPct?: number;
  onChangeMediaBlurPx?: (px: number) => void;
  onChangeMediaOpacityPct?: (pct: number) => void;
  isHomeScreensaver?: boolean;
  onToggleHomeScreensaver?: () => void;
  homeScreenApp?: ActiveMacApp | null;
  onChangeHomeScreenApp?: (app: ActiveMacApp | null) => void;
  dockTheme?: DockThemeConfig;
  onChangeDockTheme?: (cfg: DockThemeConfig) => void;
  network?: NetworkTelemetry;
  wifiProfiles?: Array<{ ssid: string; band: string }>;
  onSelectWifiProfile?: (ssid: string) => void;
  onToggleWifi?: () => void;
  onRefreshNetwork?: () => void;
  bluetoothDevices?: BluetoothPeripheral[];
  bluetoothBusy?: boolean;
  bluetoothStatusNote?: string | null;
  onToggleBluetooth?: () => void;
  onPairBluetoothDevice?: () => void;
  onToggleBluetoothPeripheral?: (id: string) => void;
  onRemoveBluetoothDevice?: (id: string) => void;
  glassOsModeId?: string;
  onApplyGlassOsMode?: (mode: GlassOsModePreset) => void;
  kioskState?: KioskState;
  onToggleKioskEnabled?: () => void;
  onToggleKioskOption?: (id: string) => void;
  onBulkKioskOptions?: (nextOptions: Record<string, boolean>) => void;
  pinnedWebAppIds?: string[];
  onTogglePinWebApp?: (id: string) => void;
  customWebAppIcons?: Record<string, string>;
  onUpdateCustomWebAppIcon?: (id: string, dataUrl: string | null) => void;
  onGrantKioskHardwareAndFiles?: () => Promise<void> | void;
  onReplayIntro?: () => void;
  isSplit?: boolean;
  isMaximized?: boolean;
  onClose?: () => void;
  onMinimize?: () => void;
  onToggleMaximize?: () => void;
  onSnapLeft?: () => void;
  onSnapRight?: () => void;
}

type MinTab =
  | 'theme'
  | 'accent'
  | 'wallpaper'
  | 'glass'
  | 'dock'
  | 'players'
  | 'clock'
  | 'sound'
  | 'system';

const ACCENT_COLORS = ['#7c3aed', '#6ee7b7', '#38bdf8', '#ec4899', '#f59e0b', '#10b981'];

const DOCK_OS_APPS: Array<{ id: ActiveMacApp; label: string }> = [
  { id: 'music', label: 'Music' },
  { id: 'video', label: 'Video' },
  { id: 'pdf', label: 'Docs' },
  { id: 'photos', label: 'Photos' },
  { id: 'browser', label: 'Browser' },
  { id: 'zen-ring', label: 'Zen Ring' },
  { id: 'study', label: 'Weekly Table' },
  { id: 'precision-clock', label: 'Screensaver' },
  { id: 'calculator', label: 'Calculator' },
  { id: 'notes', label: 'Notes' },
  { id: 'settings', label: 'Settings' },
];

const EQ_PRESETS_LIST: EqPreset[] = [
  'Casual Flat',
  'Warm Vocal',
  'Deep Bass',
  'Acoustic',
  'Electronic / EDM',
  'Studio Reference',
  'Rock',
  'Late Night',
];

function SegmentedPill<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: ReadonlyArray<{ id: T; label: string }>;
  onChange: (id: T) => void;
}) {
  return (
    <div className="w-full p-1 rounded-full bg-white/12 border border-white/15 grid auto-cols-fr grid-flow-col gap-1">
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={String(opt.id)}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`py-2 px-3 rounded-full text-[12.5px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
              active
                ? 'bg-[#7c5cff] text-white shadow-[0_4px_14px_rgba(124,92,255,0.42)]'
                : 'text-white/75 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function CleanToggleRow({
  label,
  hint,
  checked,
  onToggle,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <div className="min-w-0">
        <div className="text-[13.5px] font-medium text-white">{label}</div>
        {hint && <div className="text-[11.5px] text-white/55 mt-0.5">{hint}</div>}
      </div>
      <button
        type="button"
        onClick={onToggle}
        role="switch"
        aria-checked={checked}
        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
          checked ? 'bg-[#7c5cff]' : 'bg-white/20'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export const SettingsApp: React.FC<SettingsAppProps> = ({
  currentUser,
  onSignOut,
  wallpaperPreset,
  onSelectWallpaper,
  wallpaperShuffle,
  onChangeWallpaperShuffle,
  onShuffleWallpaperNow,
  customWallpaperUrl,
  onUploadWallpaper,
  onClearCustomWallpaper,
  clockConfig,
  onChangeClockConfig,
  screensaverIdleSec = 0,
  onChangeScreensaverIdleSec,
  onOpenScreensaver,
  appearance,
  onChangeAppearance,
  homeWidgetsVisible,
  onChangeHomeWidgetsVisible,
  zenConfig = DEFAULT_ZEN_CONFIG,
  onChangeZenConfig,
  onResetWidgetPlacement,
  isFullscreen = false,
  onToggleFullscreen,
  snowEnabled,
  onToggleSnow,
  edgeConfig,
  onChangeEdgeConfig,
  statusBarConfig,
  onChangeStatusBarConfig,
  hiddenDockApps = [],
  onToggleHideDockApp,
  onRestoreAllDockApps,
  notificationCount,
  onClearNotifications,
  onTestNotificationSound,
  eqPreset,
  onSelectEq,
  onResetEqFlat,
  bassBoost,
  onToggleBassBoost,
  simultaneousAudio,
  onToggleSimultaneousAudio,
  brightnessDim,
  onChangeBrightnessDim,
  sleepTimerMin,
  onChangeSleepTimer,
  livePillMode = 'dynamic-island',
  onChangeLivePillMode,
  oneUiPrefs,
  onChangeOneUiPrefs,
  onGrantAllSupportedPermissions,
  musicTheme = 'current-os',
  onChangeMusicTheme,
  mediaBlurPx = 32,
  mediaOpacityPct = 68,
  onChangeMediaBlurPx,
  onChangeMediaOpacityPct,
  isHomeScreensaver = false,
  onToggleHomeScreensaver,
  network,
  onToggleWifi,
  bluetoothDevices = [],
  onToggleBluetooth,
  kioskState,
  onToggleKioskEnabled,
  cursorStyle,
  onSelectCursor,
  isSplit = false,
  isMaximized = false,
  onClose,
  onMinimize,
  onToggleMaximize,
  onSnapLeft,
  onSnapRight,
}) => {
  const [tab, setTab] = useState<MinTab>('dock');
  const wallpaperFileRef = useRef<HTMLInputElement>(null);

  const navItems: Array<{
    id: MinTab;
    label: string;
    icon: React.ReactNode;
    chipColor: string;
  }> = [
    {
      id: 'theme',
      label: 'Theme',
      icon: <Palette className="w-3.5 h-3.5 text-white" />,
      chipColor: 'bg-[#8b7cf6]',
    },
    {
      id: 'accent',
      label: 'Accent',
      icon: <Sparkles className="w-3.5 h-3.5 text-white" />,
      chipColor: 'bg-[#e2498a]',
    },
    {
      id: 'wallpaper',
      label: 'Wallpaper',
      icon: <ImageIcon className="w-3.5 h-3.5 text-white" />,
      chipColor: 'bg-[#3b9ae8]',
    },
    {
      id: 'glass',
      label: 'Glass',
      icon: <Droplets className="w-3.5 h-3.5 text-white" />,
      chipColor: 'bg-[#5ec5cc]',
    },
    {
      id: 'dock',
      label: 'Dock & bar',
      icon: <LayoutGrid className="w-3.5 h-3.5 text-white" />,
      chipColor: 'bg-[#7d8b99]',
    },
    {
      id: 'players',
      label: 'Theme Center',
      icon: <Music2 className="w-3.5 h-3.5 text-white" />,
      chipColor: 'bg-[#22c55e]',
    },
    {
      id: 'clock',
      label: 'Clock & Zen',
      icon: <Clock className="w-3.5 h-3.5 text-white" />,
      chipColor: 'bg-[#f59e0b]',
    },
    {
      id: 'sound',
      label: 'Sound & EQ',
      icon: <Volume2 className="w-3.5 h-3.5 text-white" />,
      chipColor: 'bg-[#0ea5e9]',
    },
    {
      id: 'system',
      label: 'System',
      icon: <Sliders className="w-3.5 h-3.5 text-white" />,
      chipColor: 'bg-[#6366f1]',
    },
  ];

  return (
    <div
      className={`relative z-10 w-full ${
        isMaximized || isSplit ? 'max-w-none' : 'max-w-[960px]'
      } h-full max-h-[680px] flex flex-col overflow-hidden rounded-[26px] border border-white/20 bg-slate-900/68 backdrop-blur-3xl shadow-[0_28px_80px_rgba(0,0,0,0.52)] text-white`}
    >
      <input
        ref={wallpaperFileRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUploadWallpaper(f);
          e.target.value = '';
        }}
      />

      {onClose && onMinimize && onToggleMaximize && (
        <MacWindowControls
          title="Appearance & Settings"
          subtitle="Minimalist OS Controls"
          isMaximized={isMaximized}
          onClose={onClose}
          onMinimize={onMinimize}
          onToggleMaximize={onToggleMaximize}
          onSnapLeft={onSnapLeft}
          onSnapRight={onSnapRight}
        />
      )}

      {/* Minimalist 2-Pane Body inspired by uploaded Appearance settings */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Clean Narrow Left Sidebar */}
        <aside className="w-[196px] sm:w-[220px] shrink-0 border-r border-white/10 p-4 flex flex-col justify-between bg-white/[0.03] overflow-y-auto soundbeats-scroll">
          <div>
            <div className="px-2.5 pb-3 text-[12px] font-medium text-white/55">
              Appearance
            </div>
            <nav className="space-y-1" aria-label="Settings sections">
              {navItems.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-2xl text-[13px] transition-all cursor-pointer ${
                      active
                        ? 'bg-[#7c5cff]/25 text-white font-semibold'
                        : 'text-white/75 hover:text-white hover:bg-white/[0.06] font-medium'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 shadow-sm ${item.chipColor}`}
                    >
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 border-t border-white/10 px-2 text-[11px] text-white/50 truncate">
            {currentUser?.name || 'Catalyst User'}
          </div>
        </aside>

        {/* Uncrowded Right Pane — renders ONLY the selected section */}
        <main className="flex-1 min-w-0 overflow-y-auto soundbeats-scroll p-6 sm:p-8">
          <div className={`${tab === 'players' ? 'max-w-[660px]' : 'max-w-[520px]'} space-y-6`}>
            {tab === 'dock' && (
              <>
                <header>
                  <h2 className="font-display text-[22px] font-bold tracking-tight text-white">
                    Dock &amp; top bar
                  </h2>
                  <p className="text-[13px] text-white/60 mt-1">
                    Keep them — or remove only the setting island cleanly.
                  </p>
                </header>

                <div className="space-y-2">
                  <div className="text-[13px] font-medium text-white/85">Dock</div>
                  <SegmentedPill
                    value={appearance.dockMode}
                    options={[
                      { id: 'always', label: 'Always' },
                      { id: 'autohide', label: 'Auto-hide' },
                      { id: 'minimal', label: 'Minimal' },
                      { id: 'off', label: 'Off' },
                    ]}
                    onChange={(dockMode) => onChangeAppearance({ dockMode })}
                  />
                </div>

                <div className="space-y-2">
                  <div className="text-[13px] font-medium text-white/85">Top bar</div>
                  <SegmentedPill
                    value={appearance.topBarMode}
                    options={[
                      { id: 'full', label: 'Full' },
                      { id: 'minimal', label: 'Minimal' },
                    ]}
                    onChange={(topBarMode) => onChangeAppearance({ topBarMode })}
                  />
                </div>

                <div className="pt-2 border-t border-white/10 space-y-1">
                  <CleanToggleRow
                    label="Hide Setting Island only"
                    hint="Removes the bottom settings capsule while keeping Apps Dock & Gemini AI"
                    checked={Boolean(statusBarConfig.hideSettingIsland)}
                    onToggle={() =>
                      onChangeStatusBarConfig({
                        hideSettingIsland: !statusBarConfig.hideSettingIsland,
                      })
                    }
                  />
                  <CleanToggleRow
                    label="Minimalist Setting Island"
                    hint="Compact single-icon controls capsule"
                    checked={Boolean(statusBarConfig.settingIslandMinimalist)}
                    onToggle={() =>
                      onChangeStatusBarConfig({
                        settingIslandMinimalist: !statusBarConfig.settingIslandMinimalist,
                      })
                    }
                  />
                  <CleanToggleRow
                    label="macOS Start Menu icon"
                    hint="Use crisp macOS Finder-inspired squircle for Start"
                    checked={statusBarConfig.startMenuMacIcon ?? true}
                    onToggle={() =>
                      onChangeStatusBarConfig({
                        startMenuMacIcon: !(statusBarConfig.startMenuMacIcon ?? true),
                      })
                    }
                  />
                </div>

                {onToggleHideDockApp && (
                  <div className="pt-3 border-t border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-medium text-white/80">
                        Visible Dock Apps
                      </span>
                      {hiddenDockApps.length > 0 && onRestoreAllDockApps && (
                        <button
                          type="button"
                          onClick={onRestoreAllDockApps}
                          className="text-[11.5px] text-emerald-300 hover:underline"
                        >
                          Restore all ({hiddenDockApps.length})
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {DOCK_OS_APPS.map((app) => {
                        const hidden = hiddenDockApps.includes(app.id);
                        return (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => onToggleHideDockApp(app.id)}
                            className={`px-3 py-1.5 rounded-full text-[11.5px] font-medium transition-colors cursor-pointer ${
                              hidden
                                ? 'bg-white/[0.06] text-white/45 line-through'
                                : 'bg-white/16 text-white'
                            }`}
                          >
                            {app.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {tab === 'theme' && (
              <>
                <header>
                  <h2 className="font-display text-[22px] font-bold tracking-tight text-white">
                    Theme &amp; icon style
                  </h2>
                  <p className="text-[13px] text-white/60 mt-1">
                    Switch glass brightness, icon pack, and live island pill.
                  </p>
                </header>

                <div className="space-y-2">
                  <div className="text-[13px] font-medium text-white/85">Appearance mode</div>
                  <SegmentedPill
                    value={appearance.darkModeEnabled ? 'dark' : 'light'}
                    options={[
                      { id: 'light', label: 'Frost Glass' },
                      { id: 'dark', label: 'Dark Obsidian' },
                    ]}
                    onChange={(m) => onChangeAppearance({ darkModeEnabled: m === 'dark' })}
                  />
                </div>

                {onChangeOneUiPrefs && oneUiPrefs && (
                  <div className="space-y-2">
                    <div className="text-[13px] font-medium text-white/85">App icons</div>
                    <SegmentedPill
                      value={oneUiPrefs.iconPack}
                      options={[
                        { id: 'macos26' as AppIconPack, label: 'macOS 26' },
                        { id: 'oneui17-3d' as AppIconPack, label: '3D Glass' },
                        { id: 'classic' as AppIconPack, label: 'Classic' },
                      ]}
                      onChange={(pack) => {
                        setStoredIconPack(pack);
                        onChangeOneUiPrefs({ iconPack: pack });
                      }}
                    />
                  </div>
                )}

                {onChangeLivePillMode && (
                  <div className="space-y-2">
                    <div className="text-[13px] font-medium text-white/85">Live activity pill</div>
                    <SegmentedPill
                      value={livePillMode}
                      options={[
                        { id: 'dynamic-island', label: 'Dynamic Island' },
                        { id: 'now-bar', label: 'Now Bar' },
                        { id: 'none', label: 'Off' },
                      ]}
                      onChange={(m) => onChangeLivePillMode(m)}
                    />
                  </div>
                )}

                {onToggleFullscreen && (
                  <CleanToggleRow
                    label="Fullscreen mode"
                    hint="Expand OS workspace across the whole screen"
                    checked={isFullscreen}
                    onToggle={onToggleFullscreen}
                  />
                )}
              </>
            )}

            {tab === 'accent' && (
              <>
                <header>
                  <h2 className="font-display text-[22px] font-bold tracking-tight text-white">
                    Accent &amp; cursor
                  </h2>
                  <p className="text-[13px] text-white/60 mt-1">
                    Personalize active highlights, glass tint, and desktop pointer.
                  </p>
                </header>

                <div className="space-y-2.5">
                  <div className="text-[13px] font-medium text-white/85">Accent color</div>
                  <div className="flex items-center gap-3">
                    {ACCENT_COLORS.map((hex) => {
                      const active = appearance.accentColor.toLowerCase() === hex.toLowerCase();
                      return (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => onChangeAppearance({ accentColor: hex })}
                          style={{ backgroundColor: hex }}
                          aria-label={`Accent ${hex}`}
                          className={`w-8 h-8 rounded-full transition-transform cursor-pointer ${
                            active ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110' : 'hover:scale-105'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-[13px] font-medium text-white/85">Glass surface tint</div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {GLASS_TINT_SWATCHES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() =>
                          onChangeAppearance({
                            glassTint: sw.id,
                            darkModeTintColor: sw.previewHex,
                          })
                        }
                        style={{ backgroundColor: sw.previewHex }}
                        title={sw.label}
                        className={`w-7 h-7 rounded-full border border-white/25 transition-transform cursor-pointer ${
                          appearance.glassTint === sw.id
                            ? 'ring-2 ring-white scale-110'
                            : 'hover:scale-105'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 space-y-2">
                  <div className="text-[13px] font-medium text-white/85">Pointer style</div>
                  <div className="flex flex-wrap gap-1.5">
                    {LINUX_CURSORS.slice(0, 6).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onSelectCursor(c.id)}
                        className={`px-3 py-1.5 rounded-full text-[11.5px] font-medium transition-colors cursor-pointer ${
                          cursorStyle === c.id
                            ? 'bg-[#7c5cff] text-white'
                            : 'bg-white/10 text-white/75 hover:bg-white/18'
                        }`}
                      >
                        {c.name.replace(/^\d+\.\s*/, '')}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === 'wallpaper' && (
              <>
                <header>
                  <h2 className="font-display text-[22px] font-bold tracking-tight text-white">
                    Wallpaper
                  </h2>
                  <p className="text-[13px] text-white/60 mt-1">
                    Pick a backdrop or upload your own photo or video loop.
                  </p>
                </header>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => wallpaperFileRef.current?.click()}
                    className="h-9 px-4 rounded-full bg-[#7c5cff] hover:bg-[#8d70ff] text-white text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image / Video</span>
                  </button>
                  {customWallpaperUrl && (
                    <button
                      type="button"
                      onClick={onClearCustomWallpaper}
                      className="h-9 px-3.5 rounded-full bg-white/12 hover:bg-white/20 text-[12px] font-medium cursor-pointer"
                    >
                      Use Preset
                    </button>
                  )}
                  {onShuffleWallpaperNow && (
                    <button
                      type="button"
                      onClick={onShuffleWallpaperNow}
                      className="h-9 px-3.5 rounded-full bg-white/12 hover:bg-white/20 text-[12px] font-medium cursor-pointer"
                    >
                      Shuffle Now
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {WALLPAPER_OPTIONS.slice(0, 9).map((wp) => {
                    const active = wallpaperPreset === wp.id && !customWallpaperUrl;
                    const src = resolveWallpaperPreviewSrc(wp.id) || wp.previewUrl || '';
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => onSelectWallpaper(wp.id)}
                        className={`group relative aspect-[16/10] rounded-xl overflow-hidden border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#7c5cff] ring-2 ring-[#7c5cff]'
                            : 'border-white/15 hover:border-white/40'
                        }`}
                      >
                        {src ? (
                          <img
                            src={src}
                            alt={wp.label}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-slate-800 via-indigo-950 to-emerald-950" />
                        )}
                        <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent text-[10px] font-medium text-white truncate">
                          {wp.label}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {onChangeWallpaperShuffle && wallpaperShuffle && (
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <div className="text-[13px] font-medium text-white/85">Auto-shuffle</div>
                    <SegmentedPill
                      value={
                        wallpaperShuffle.enabled
                          ? wallpaperShuffle.intervalSec
                          : (0 as WallpaperShuffleIntervalSec)
                      }
                      options={WALLPAPER_SHUFFLE_INTERVALS.slice(0, 5).map((m) => ({
                        id: m.sec,
                        label: m.label,
                      }))}
                      onChange={(intervalSec) =>
                        onChangeWallpaperShuffle({
                          intervalSec,
                          enabled: intervalSec > 0,
                        })
                      }
                    />
                  </div>
                )}
              </>
            )}

            {tab === 'glass' && (
              <>
                <header>
                  <h2 className="font-display text-[22px] font-bold tracking-tight text-white">
                    Glass &amp; motion
                  </h2>
                  <p className="text-[13px] text-white/60 mt-1">
                    Adjust translucency, blur depth, and disable floating animations if needed.
                  </p>
                </header>

                <label className="block space-y-2">
                  <div className="flex justify-between text-[13px]">
                    <span className="font-medium text-white/85">Window glass opacity</span>
                    <span className="font-mono text-white/70 tabular-nums">
                      {appearance.transparencyPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={appearance.transparencyPct}
                    onChange={(e) =>
                      onChangeAppearance({ transparencyPct: Number(e.target.value) })
                    }
                    className="w-full accent-[#7c5cff] cursor-pointer"
                  />
                </label>

                <label className="block space-y-2">
                  <div className="flex justify-between text-[13px]">
                    <span className="font-medium text-white/85">Backdrop blur</span>
                    <span className="font-mono text-white/70 tabular-nums">
                      {appearance.blurPx}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={44}
                    value={appearance.blurPx}
                    onChange={(e) => onChangeAppearance({ blurPx: Number(e.target.value) })}
                    className="w-full accent-[#7c5cff] cursor-pointer"
                  />
                </label>

                <div className="pt-2 border-t border-white/10 space-y-1">
                  <CleanToggleRow
                    label="Floating animations"
                    hint="Smooth ambient motion across OS surfaces (turn off for zero lag)"
                    checked={!appearance.disableFloatingAnimations}
                    onToggle={() =>
                      onChangeAppearance({
                        disableFloatingAnimations: !appearance.disableFloatingAnimations,
                      })
                    }
                  />
                  <CleanToggleRow
                    label="Snowfall particles"
                    hint="Gentle ambient snow synced with music artwork"
                    checked={snowEnabled}
                    onToggle={onToggleSnow}
                  />
                  <CleanToggleRow
                    label="Edge audio visualizer"
                    hint="Subtle screen-edge pulse when music plays"
                    checked={edgeConfig.effectId !== 'off'}
                    onToggle={() =>
                      onChangeEdgeConfig({
                        effectId: edgeConfig.effectId === 'off' ? 'firefly' : 'off',
                      })
                    }
                  />
                </div>

                {edgeConfig.effectId !== 'off' && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {EDGE_EFFECTS.slice(0, 6).map((fx) => (
                      <button
                        key={fx.id}
                        type="button"
                        onClick={() => onChangeEdgeConfig({ effectId: fx.id as EdgeEffectId })}
                        className={`px-3 py-1 rounded-full text-[11px] font-medium cursor-pointer ${
                          edgeConfig.effectId === fx.id
                            ? 'bg-[#7c5cff] text-white'
                            : 'bg-white/10 text-white/70 hover:bg-white/18'
                        }`}
                      >
                        {fx.name}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {tab === 'players' && (
              <>
                <header>
                  <h2 className="font-display text-[22px] font-bold tracking-tight text-white">
                    Theme Center · Video &amp; Music
                  </h2>
                  <p className="text-[13px] text-white/60 mt-1">
                    Preview and apply spatial studio themes across both Catalyst Music and Catalyst Video.
                  </p>
                </header>

                {onChangeMusicTheme && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {MUSIC_THEME_OPTIONS.map((opt) => {
                      const active = musicTheme === opt.id;
                      const isUploaded = opt.id === 'uploaded-glass';
                      const isEmerald = opt.id === 'emerald-pulse';
                      const isVelvet = opt.id === 'velvet-obsidian';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeMusicTheme(opt.id)}
                          className={`group text-left p-3 rounded-[20px] border transition-all flex flex-col gap-2.5 cursor-pointer ${
                            active
                              ? 'bg-emerald-500/15 border-[#1ed760] shadow-[0_10px_28px_rgba(30,215,96,0.2)] text-white'
                              : 'bg-white/[0.04] border-white/12 hover:bg-white/[0.08] hover:border-white/25 text-white/85'
                          }`}
                        >
                          {/* Live Mini Studio Architecture Preview */}
                          <div
                            className={`relative h-[108px] w-full rounded-[14px] overflow-hidden border p-2 flex flex-col justify-between ${
                              isUploaded
                                ? 'bg-gradient-to-br from-[#232b35] via-[#1c232d] to-[#131922] border-white/20'
                                : isEmerald
                                ? 'bg-gradient-to-br from-[#08222a] via-[#07181f] to-[#040f14] border-emerald-400/25'
                                : isVelvet
                                ? 'bg-gradient-to-br from-[#202733] to-[#151a22] border-white/15'
                                : 'bg-gradient-to-br from-slate-800/75 via-teal-950/60 to-slate-900/80 border-white/20'
                            }`}
                          >
                            {/* Top Bar Preview */}
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="flex items-center gap-1">
                                <span className="w-3 h-3 rounded-full bg-white/30" />
                                <span className="w-8 h-1.5 rounded-full bg-white/35" />
                              </div>
                              <div className="w-16 h-2.5 rounded-full bg-black/35 border border-white/15" />
                              <div className="flex items-center gap-1">
                                <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
                                <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
                              </div>
                            </div>

                            {/* Body Preview */}
                            <div className="flex items-stretch gap-1.5 flex-1 my-1.5 min-h-0">
                              <div
                                className={`w-8 rounded-lg border border-white/15 p-1 flex flex-col gap-1 justify-center ${
                                  isUploaded ? 'bg-white/14 -ml-1 shadow-md' : 'bg-white/8'
                                }`}
                              >
                                <span className="w-full h-1.5 rounded-full bg-white/45" />
                                <span className="w-4/5 h-1 rounded-full bg-white/20" />
                                <span className="w-4/5 h-1 rounded-full bg-white/20" />
                              </div>
                              <div className="flex-1 grid grid-cols-3 gap-1.5">
                                <div className="col-span-2 rounded-lg bg-black/35 border border-white/10 p-1.5 flex flex-col justify-between">
                                  <div className="flex items-center justify-between">
                                    <span className="w-7 h-2 rounded-full border border-emerald-400/50 bg-emerald-400/10" />
                                    <span
                                      className="w-4 h-4 rounded-full shadow-sm"
                                      style={{ backgroundColor: opt.accent }}
                                    />
                                  </div>
                                  <div className="h-1 w-full rounded-full bg-white/15 overflow-hidden">
                                    <div
                                      className="h-full w-2/3 rounded-full"
                                      style={{ backgroundColor: opt.accent }}
                                    />
                                  </div>
                                </div>
                                <div className="rounded-lg bg-gradient-to-b from-sky-300/35 to-slate-900/75 border border-white/15 p-1 flex flex-col justify-end">
                                  <span className="w-5 h-1 rounded-full bg-sky-300/70 mb-0.5" />
                                  <span className="w-8 h-1.5 rounded-full bg-white/85" />
                                </div>
                              </div>
                            </div>

                            {/* Bottom Bar / Floating Pill Dock Preview */}
                            <div className="flex items-center justify-center">
                              {isUploaded ? (
                                <div className="px-2 py-0.5 rounded-full bg-white/14 border border-white/20 flex items-center gap-1.5">
                                  <span className="w-4 h-1 rounded-full bg-white/50" />
                                  <span className="w-4 h-1 rounded-full bg-white/50" />
                                  <span className="px-1.5 py-0.5 rounded-full bg-[#1ed760]" />
                                </div>
                              ) : (
                                <div className="w-full h-2 rounded-full bg-white/12 flex items-center justify-center gap-1">
                                  <span className="w-2 h-2 rounded-full bg-white/80" />
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-start justify-between gap-2 px-0.5">
                            <div className="min-w-0">
                              <div className="text-[13px] font-bold text-white flex items-center gap-2">
                                <span>{opt.label}</span>
                              </div>
                              <div className="text-[11px] text-white/60 mt-0.5 leading-snug">
                                {opt.desc}
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                active
                                  ? 'bg-[#1ed760] text-slate-950'
                                  : 'bg-white/10 text-white/65 group-hover:bg-white/18'
                              }`}
                            >
                              {active ? 'Active' : 'Apply'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Compound Glass Blur & Transparency Controls for Music & Video */}
                <div className="rounded-2xl bg-white/[0.04] border border-white/12 p-4 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[13px] font-bold text-white">
                        Music &amp; Video Glass Optics
                      </div>
                      <p className="text-[11px] text-white/55">
                        Tune compound backdrop blur and surface transparency across both players in real time.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeMediaBlurPx?.(32);
                        onChangeMediaOpacityPct?.(68);
                      }}
                      className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/18 text-[10.5px] font-medium text-white/80 cursor-pointer shrink-0"
                    >
                      Reset
                    </button>
                  </div>

                  {/* Live miniature glass preview */}
                  <div className="relative h-14 w-full rounded-xl overflow-hidden border border-white/15 bg-gradient-to-r from-indigo-900 via-teal-800 to-rose-900 flex items-center justify-center">
                    <div
                      className="px-5 py-2 rounded-xl border border-white/25 text-[11px] font-semibold text-white shadow-lg"
                      style={{
                        backgroundColor: `rgba(28, 35, 45, ${(mediaOpacityPct / 100).toFixed(2)})`,
                        backdropFilter: `blur(${mediaBlurPx}px) saturate(1.4)`,
                        WebkitBackdropFilter: `blur(${mediaBlurPx}px) saturate(1.4)`,
                      }}
                    >
                      Glass Preview · {mediaBlurPx}px Blur · {mediaOpacityPct}% Opacity
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-white/85">Compound Blur</span>
                        <span className="text-white/60 tabular-nums">{mediaBlurPx} px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={64}
                        step={1}
                        value={mediaBlurPx}
                        onChange={(e) => onChangeMediaBlurPx?.(Number(e.target.value))}
                        className="w-full accent-[#1ed760] cursor-pointer"
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-white/85">Transparency (Opacity)</span>
                        <span className="text-white/60 tabular-nums">{mediaOpacityPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        step={1}
                        value={mediaOpacityPct}
                        onChange={(e) => onChangeMediaOpacityPct?.(Number(e.target.value))}
                        className="w-full accent-[#1ed760] cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 space-y-1">
                  <CleanToggleRow
                    label="Play Music & Video together"
                    checked={simultaneousAudio}
                    onToggle={onToggleSimultaneousAudio}
                  />
                  {oneUiPrefs && onChangeOneUiPrefs && (
                    <>
                      <CleanToggleRow
                        label="Hide corner Music video popup"
                        checked={oneUiPrefs.hideMusicPopup}
                        onToggle={() =>
                          onChangeOneUiPrefs({ hideMusicPopup: !oneUiPrefs.hideMusicPopup })
                        }
                      />
                      <CleanToggleRow
                        label="Transparent subtitles"
                        checked={oneUiPrefs.subtitleTransparent}
                        onToggle={() =>
                          onChangeOneUiPrefs({
                            subtitleTransparent: !oneUiPrefs.subtitleTransparent,
                          })
                        }
                      />
                    </>
                  )}
                </div>
              </>
            )}

            {tab === 'clock' && (
              <>
                <header>
                  <h2 className="font-display text-[22px] font-bold tracking-tight text-white">
                    Clock, screensaver &amp; Zen
                  </h2>
                  <p className="text-[13px] text-white/60 mt-1">
                    Home screen clock stays locked in place. Customize its look or Zen Ring chimes.
                  </p>
                </header>

                <div className="space-y-2">
                  <div className="text-[13px] font-medium text-white/85">Screensaver idle timer</div>
                  {onChangeScreensaverIdleSec && (
                    <SegmentedPill
                      value={screensaverIdleSec}
                      options={[
                        { id: 0 as ScreensaverIdleSec, label: 'Off' },
                        { id: 60 as ScreensaverIdleSec, label: '1 min' },
                        { id: 180 as ScreensaverIdleSec, label: '3 min' },
                        { id: 300 as ScreensaverIdleSec, label: '5 min' },
                      ]}
                      onChange={onChangeScreensaverIdleSec}
                    />
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {onOpenScreensaver && (
                    <button
                      type="button"
                      onClick={onOpenScreensaver}
                      className="h-9 px-4 rounded-full bg-[#7c5cff] hover:bg-[#8d70ff] text-white text-[12px] font-semibold cursor-pointer"
                    >
                      Launch Screensaver
                    </button>
                  )}
                  {onResetWidgetPlacement && (
                    <button
                      type="button"
                      onClick={onResetWidgetPlacement}
                      className="h-9 px-4 rounded-full bg-white/12 hover:bg-white/20 text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Widgets</span>
                    </button>
                  )}
                </div>

                <div className="pt-2 border-t border-white/10 space-y-1">
                  {onToggleHomeScreensaver && (
                    <CleanToggleRow
                      label="Precision dial on Home"
                      checked={isHomeScreensaver}
                      onToggle={onToggleHomeScreensaver}
                    />
                  )}
                  {homeWidgetsVisible && onChangeHomeWidgetsVisible && (
                    <>
                      <CleanToggleRow
                        label="Show Home Clock"
                        hint="Fixed solidly above AI search bar"
                        checked={homeWidgetsVisible.clock}
                        onToggle={() =>
                          onChangeHomeWidgetsVisible({ clock: !homeWidgetsVisible.clock })
                        }
                      />
                      <CleanToggleRow
                        label="Show Home AI Bar"
                        checked={homeWidgetsVisible.aiBar}
                        onToggle={() =>
                          onChangeHomeWidgetsVisible({ aiBar: !homeWidgetsVisible.aiBar })
                        }
                      />
                    </>
                  )}
                  {onChangeZenConfig && (
                    <CleanToggleRow
                      label="Zen Ring celebration sounds"
                      checked={zenConfig.chimeOnComplete}
                      onToggle={() =>
                        onChangeZenConfig({ chimeOnComplete: !zenConfig.chimeOnComplete })
                      }
                    />
                  )}
                  <CleanToggleRow
                    label="Clock wallpaper depth layering"
                    checked={clockConfig.depthEnabled}
                    onToggle={() =>
                      onChangeClockConfig({ depthEnabled: !clockConfig.depthEnabled })
                    }
                  />
                </div>
              </>
            )}

            {tab === 'sound' && (
              <>
                <header>
                  <h2 className="font-display text-[22px] font-bold tracking-tight text-white">
                    Sound, display &amp; EQ
                  </h2>
                  <p className="text-[13px] text-white/60 mt-1">
                    Tune audio presets, bass boost, sleep timer, and screen brightness.
                  </p>
                </header>

                <label className="block space-y-2">
                  <div className="flex justify-between text-[13px]">
                    <span className="font-medium text-white/85">Screen brightness</span>
                    <span className="font-mono text-white/70 tabular-nums">
                      {Math.round(((65 - brightnessDim) / 65) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={65}
                    value={65 - brightnessDim}
                    onChange={(e) => onChangeBrightnessDim(65 - Number(e.target.value))}
                    className="w-full accent-[#7c5cff] cursor-pointer"
                  />
                </label>

                <div className="space-y-2">
                  <div className="text-[13px] font-medium text-white/85">Sleep timer</div>
                  <SegmentedPill
                    value={sleepTimerMin}
                    options={[
                      { id: 0 as 0 | 30 | 60, label: 'Off' },
                      { id: 30 as 0 | 30 | 60, label: '30 min' },
                      { id: 60 as 0 | 30 | 60, label: '60 min' },
                    ]}
                    onChange={onChangeSleepTimer}
                  />
                </div>

                <div className="space-y-2 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium text-white/85">Equalizer preset</span>
                    <button
                      type="button"
                      onClick={onResetEqFlat}
                      className="text-[11.5px] text-white/65 hover:text-white"
                    >
                      Reset Flat
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {EQ_PRESETS_LIST.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => onSelectEq(p)}
                        className={`px-3 py-1.5 rounded-full text-[11.5px] font-medium cursor-pointer ${
                          eqPreset === p
                            ? 'bg-[#7c5cff] text-white'
                            : 'bg-white/10 text-white/75 hover:bg-white/18'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <CleanToggleRow
                  label="Bass boost"
                  checked={bassBoost}
                  onToggle={onToggleBassBoost}
                />
              </>
            )}

            {tab === 'system' && (
              <>
                <header>
                  <h2 className="font-display text-[22px] font-bold tracking-tight text-white">
                    System, extensions &amp; account
                  </h2>
                  <p className="text-[13px] text-white/60 mt-1">
                    Connectivity, extension packs, and account session.
                  </p>
                </header>

                <div className="grid grid-cols-2 gap-2.5">
                  {onToggleWifi && (
                    <button
                      type="button"
                      onClick={onToggleWifi}
                      className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                        appearance.wifiOn
                          ? 'bg-[#7c5cff]/22 border-[#7c5cff]/60'
                          : 'bg-white/[0.06] border-white/12'
                      }`}
                    >
                      <Wifi className="w-4 h-4 text-sky-300 mb-1.5" />
                      <div className="text-[12.5px] font-semibold">
                        {network?.networkName || 'Wi-Fi'}
                      </div>
                      <div className="text-[11px] text-white/55">
                        {appearance.wifiOn ? 'Connected' : 'Off'}
                      </div>
                    </button>
                  )}

                  {onToggleBluetooth && (
                    <button
                      type="button"
                      onClick={onToggleBluetooth}
                      className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                        appearance.bluetoothOn
                          ? 'bg-[#7c5cff]/22 border-[#7c5cff]/60'
                          : 'bg-white/[0.06] border-white/12'
                      }`}
                    >
                      <Bluetooth className="w-4 h-4 text-indigo-300 mb-1.5" />
                      <div className="text-[12.5px] font-semibold">Bluetooth</div>
                      <div className="text-[11px] text-white/55">
                        {appearance.bluetoothOn
                          ? `${bluetoothDevices.filter((d) => d.connected).length} paired`
                          : 'Off'}
                      </div>
                    </button>
                  )}
                </div>

                {/* Chrome Extension Downloads (Separate & Mixed preserved) */}
                <div className="pt-2 border-t border-white/10 space-y-2.5">
                  <div className="text-[13px] font-medium text-white/85">
                    Browser extension packs
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        downloadSeparateOsExtensionPack(
                          getExportTasksSnapshot(),
                          appearance.accentColor || '#38bdf8'
                        )
                      }
                      className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/18 text-[11.5px] font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-sky-300" />
                      <span>OS Separate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadSeparateZenExtensionPack(
                          getExportTasksSnapshot(),
                          '#facc15'
                        )
                      }
                      className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/18 text-[11.5px] font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-amber-300" />
                      <span>Zen Separate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadMixedOsZenExtensionPack(
                          getExportTasksSnapshot(),
                          '#facc15'
                        )
                      }
                      className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/18 text-[11.5px] font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Mixed OS + Zen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadFullOsExtensionPack(
                          getExportTasksSnapshot(),
                          appearance.accentColor || '#34d399'
                        )
                      }
                      className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/18 text-[11.5px] font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-violet-300" />
                      <span>Full OS Bundle</span>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 space-y-1">
                  {onToggleKioskEnabled && kioskState && (
                    <CleanToggleRow
                      label="Kiosk protection lock"
                      checked={kioskState.enabled}
                      onToggle={onToggleKioskEnabled}
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    {onGrantAllSupportedPermissions && (
                      <button
                        type="button"
                        onClick={onGrantAllSupportedPermissions}
                        className="h-8 px-3 rounded-full bg-white/12 hover:bg-white/20 text-[11.5px] font-medium flex items-center gap-1.5 cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Permissions</span>
                      </button>
                    )}
                    {onTestNotificationSound && (
                      <button
                        type="button"
                        onClick={onTestNotificationSound}
                        className="h-8 px-3 rounded-full bg-white/12 hover:bg-white/20 text-[11.5px] font-medium flex items-center gap-1.5 cursor-pointer"
                      >
                        <Bell className="w-3.5 h-3.5 text-amber-300" />
                        <span>Test Alert ({notificationCount})</span>
                      </button>
                    )}
                    {notificationCount > 0 && (
                      <button
                        type="button"
                        onClick={onClearNotifications}
                        className="h-8 px-3 rounded-full bg-white/10 hover:bg-white/18 text-[11.5px] font-medium cursor-pointer"
                      >
                        Clear Alerts
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="ml-auto h-8 px-3.5 rounded-full bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 text-[11.5px] font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
