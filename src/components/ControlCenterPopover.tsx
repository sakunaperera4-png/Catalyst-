import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Airplay,
  BatteryCharging,
  BellOff,
  Bluetooth,
  Check,
  Clock,
  Columns2,
  Home,
  Image as ImageIcon,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Palette,
  Pause,
  Play,
  RefreshCw,
  Settings,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import type { BluetoothPeripheral, NetworkTelemetry } from '../utils/deviceConnectivity';
import { WALLPAPER_OPTIONS, type Track, type WallpaperPreset } from '../data/musicData';
import {
  DEFAULT_WALLPAPER_SHUFFLE,
  WALLPAPER_SHUFFLE_INTERVALS,
  type WallpaperShuffleConfig,
  type WallpaperShuffleIntervalSec,
} from '../data/wallpapersCatalog';
import {
  CHARGING_ANIMATION_STYLES,
  COMPANION_DEVICES,
  DEFAULT_CHARGING_CONFIG,
  NOTCH_STYLE_OPTIONS,
  NOW_BAR_ANIMATIONS,
  UPLOADED_TASKBAR_THEMES,
  resizeDockThemeFile,
  type ChargingAnimationConfig,
  type DockThemeConfig,
  type NowBarAnimationId,
  type NowBarConfig,
  type StatusBarConfig,
} from '../data/osEffects';
import type { ActiveMacApp } from './MacShellBar';
import {
  GLASS_OS_MODES,
  GLASS_TINT_SWATCHES,
  type GlassOsModePreset,
  type GlassTintId,
} from '../data/kioskConfig';
import { OnlineStatusBadge, PWAInstallButton } from '../hooks/usePWAInstall';
import { DEFAULT_UI_BUTTON_COLOR, UI_BUTTON_PALETTES } from '../data/uiPalette';

export type DockMode = 'always' | 'minimal' | 'autohide' | 'off';
export type TopBarMode = 'full' | 'minimal';

export interface GlassAppearanceState {
  transparencyPct: number; // 0 - 130
  dockTransparencyPct?: number; // 4 - 85
  blurPx: number; // 8 - 44
  accentColor: string;
  dockMode: DockMode;
  topBarMode: TopBarMode;
  wifiOn: boolean;
  bluetoothOn: boolean;
  focusDnd: boolean;
  glassTint?: GlassTintId;
  glassBorderPct?: number;
  glassSaturationPct?: number;
  glassRadiusPx?: number;
  glassSpecularShine?: boolean;
  glassHoverTilt?: boolean;
  glassHighContrast?: boolean;
  startMenuBlurPx?: number; // 0 - 64
  introMode?: 'apple' | 'video' | 'apple-then-video';
  darkModeEnabled?: boolean;
  darkModeBlurPx?: number; // 0 - 64
  darkModeTransparencyPct?: number; // 10 - 96
  darkModeTintColor?: string; // hex
  darkModeAccentColor?: string; // hex
  darkModeBorderPct?: number; // 0 - 60
  disableFloatingAnimations?: boolean;
}

interface ControlCenterPopoverProps {
  appearance: GlassAppearanceState;
  onChangeAppearance: (patch: Partial<GlassAppearanceState>) => void;
  volume: number;
  onChangeVolume: (v: number) => void;
  brightnessDim: number;
  onChangeBrightnessDim: (v: number) => void;
  wallpaperPreset: WallpaperPreset;
  onSelectWallpaper: (p: WallpaperPreset) => void;
  wallpaperShuffle?: WallpaperShuffleConfig;
  onChangeWallpaperShuffle?: (patch: Partial<WallpaperShuffleConfig>) => void;
  onShuffleWallpaperNow?: () => void;
  onOpenStandby: () => void;
  onOpenLockScreen: () => void;
  onOpenDesksSplit: () => void;
  onOpenFullSettings: () => void;
  onOpenPrecisionClock?: () => void;
  onOpenAlarmStudio?: () => void;
  onTriggerChargingAnimation?: () => void;
  chargingConfig?: ChargingAnimationConfig;
  onChangeChargingConfig?: (patch: Partial<ChargingAnimationConfig>) => void;
  statusBarConfig?: StatusBarConfig;
  onChangeStatusBarConfig?: (patch: Partial<StatusBarConfig>) => void;
  nowBarConfig?: NowBarConfig;
  onChangeNowBarConfig?: (patch: Partial<NowBarConfig>) => void;
  activeTrack?: Track | null;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  onPrevTrack?: () => void;
  onNextTrack?: () => void;
  batteryPct?: number;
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
  isHomeScreensaver?: boolean;
  onToggleHomeScreensaver?: () => void;
  homeScreenApp?: ActiveMacApp | null;
  onChangeHomeScreenApp?: (app: ActiveMacApp | null) => void;
  dockTheme?: DockThemeConfig;
  onChangeDockTheme?: (cfg: DockThemeConfig) => void;
  glassOsModeId?: string;
  onApplyGlassOsMode?: (mode: GlassOsModePreset) => void;
  kioskEnabled?: boolean;
  onToggleKioskMode?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  anchor?: 'top-right' | 'dock';
  onClose: () => void;
}

type CcTab = 'controls' | 'glass' | 'accent' | 'dock' | 'wallpaper';

const ACCENT_SWATCHES = [
  { name: 'Emerald', value: '#6ee7b7' },
  { name: 'Sky', value: '#38bdf8' },
  { name: 'Indigo', value: '#818cf8' },
  { name: 'Rose', value: '#fb7185' },
  { name: 'Amber', value: '#fbbf24' },
];

export const ControlCenterPopover: React.FC<ControlCenterPopoverProps> = ({
  appearance,
  onChangeAppearance,
  volume,
  onChangeVolume,
  brightnessDim,
  onChangeBrightnessDim,
  wallpaperPreset,
  onSelectWallpaper,
  wallpaperShuffle = DEFAULT_WALLPAPER_SHUFFLE,
  onChangeWallpaperShuffle,
  onShuffleWallpaperNow,
  onOpenStandby,
  onOpenLockScreen,
  onOpenDesksSplit,
  onOpenFullSettings,
  onOpenPrecisionClock,
  onOpenAlarmStudio,
  onTriggerChargingAnimation,
  chargingConfig = DEFAULT_CHARGING_CONFIG,
  onChangeChargingConfig,
  statusBarConfig,
  onChangeStatusBarConfig,
  nowBarConfig,
  onChangeNowBarConfig,
  activeTrack = null,
  isPlaying = false,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  batteryPct = 88,
  network,
  wifiProfiles = [],
  onSelectWifiProfile,
  onToggleWifi,
  onRefreshNetwork,
  bluetoothDevices = [],
  bluetoothBusy = false,
  bluetoothStatusNote = null,
  onToggleBluetooth,
  onPairBluetoothDevice,
  onToggleBluetoothPeripheral,
  onRemoveBluetoothDevice,
  isHomeScreensaver = false,
  onToggleHomeScreensaver,
  homeScreenApp = null,
  onChangeHomeScreenApp,
  dockTheme,
  onChangeDockTheme,
  glassOsModeId = 'tahoe-liquid',
  onApplyGlassOsMode,
  kioskEnabled = false,
  onToggleKioskMode,
  isFullscreen = false,
  onToggleFullscreen,
  anchor = 'top-right',
  onClose,
}) => {
  const [tab, setTab] = useState<CcTab>('controls');
  const [wallCat, setWallCat] = useState<'all' | 'unique' | 'normal' | 'live-anime' | 'ambient'>('all');
  const [ccTheme, setCcTheme] = useState<'tahoe-liquid' | 'nava-frosted'>(() => {
    if (typeof window === 'undefined') return 'tahoe-liquid';
    const saved = window.localStorage.getItem('catalyst_cc_theme_v1');
    return saved === 'nava-frosted' ? 'nava-frosted' : 'tahoe-liquid';
  });
  const switchCcTheme = (next: 'tahoe-liquid' | 'nava-frosted') => {
    setCcTheme(next);
    try {
      window.localStorage.setItem('catalyst_cc_theme_v1', next);
    } catch {
      // ignore
    }
  };
  const [wirelessPanel, setWirelessPanel] = useState<'none' | 'wifi' | 'bt'>('none');
  const dockThemeInputRef = React.useRef<HTMLInputElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const pointerDownInsideRef = useRef<boolean>(false);
  const isHoveringRef = useRef<boolean>(false);
  const dockOpacityPct = appearance.dockTransparencyPct ?? 22;
  const connectedBtCount = bluetoothDevices.filter((d) => d.connected).length;

  const scheduleMouseOutClose = React.useCallback(() => {
    if (pointerDownInsideRef.current) return;
    if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null;
      if (!isHoveringRef.current && !pointerDownInsideRef.current) {
        onClose();
      }
    }, 260);
  }, [onClose]);

  const cancelMouseOutClose = React.useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const onPointerUp = () => {
      if (!pointerDownInsideRef.current) return;
      pointerDownInsideRef.current = false;
      if (!isHoveringRef.current) {
        scheduleMouseOutClose();
      }
    };
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointerup', onPointerUp);
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
    };
  }, [scheduleMouseOutClose]);

  const isTahoeLiquid = tab === 'controls' && ccTheme === 'tahoe-liquid';
  const isNavaFrosted = tab === 'controls' && ccTheme === 'nava-frosted';

  return (
    <div
      className={`fixed inset-0 z-50 flex bg-transparent ${
        anchor === 'dock'
          ? 'items-end justify-center pb-24 px-3'
          : 'items-start justify-end pt-10 pr-3 sm:pr-5'
      }`}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: anchor === 'dock' ? 14 : -10, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: anchor === 'dock' ? 10 : -8, scale: 0.96 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={() => {
          pointerDownInsideRef.current = true;
          cancelMouseOutClose();
        }}
        onMouseEnter={() => {
          isHoveringRef.current = true;
          cancelMouseOutClose();
        }}
        onMouseLeave={() => {
          isHoveringRef.current = false;
          scheduleMouseOutClose();
        }}
        className={`w-full rounded-[28px] p-4 sm:p-5 text-white space-y-3 transition-colors ${
          isTahoeLiquid
            ? 'max-w-[432px] bg-transparent border-0 shadow-none backdrop-blur-none'
            : isNavaFrosted
            ? 'max-w-[560px] bg-white/[0.16] backdrop-blur-3xl border border-white/40 shadow-[0_28px_80px_rgba(15,23,42,0.32)]'
            : 'max-w-[468px] semii-carved-card shadow-[0_28px_80px_rgba(0,0,0,0.58)]'
        }`}
      >
        {/* Header + Enlarged Tabs + Tahoe / Nava Theme Switcher */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 bg-white/[0.14] backdrop-blur-2xl border border-white/25 rounded-full p-1 overflow-x-auto soundbeats-scroll shadow-lg">
            {(
              [
                { id: 'controls', label: 'Controls' },
                { id: 'glass', label: 'Glass' },
                { id: 'accent', label: 'Accent' },
                { id: 'dock', label: 'Dock & Bar' },
                { id: 'wallpaper', label: 'Wallpapers' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold transition-colors whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {tab === 'controls' && (
              <div className="flex items-center bg-white/[0.14] backdrop-blur-2xl border border-white/25 rounded-full p-0.5 text-[10px] font-bold shadow">
                <button
                  type="button"
                  onClick={() => switchCcTheme('tahoe-liquid')}
                  className={`px-2 py-1 rounded-full transition-colors whitespace-nowrap ${
                    ccTheme === 'tahoe-liquid' ? 'bg-sky-400 text-slate-950' : 'text-white/80 hover:text-white'
                  }`}
                >
                  Tahoe
                </button>
                <button
                  type="button"
                  onClick={() => switchCcTheme('nava-frosted')}
                  className={`px-2 py-1 rounded-full transition-colors whitespace-nowrap ${
                    ccTheme === 'nava-frosted' ? 'bg-white text-slate-950' : 'text-white/80 hover:text-white'
                  }`}
                >
                  Nava OS
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Control Center"
              className="w-8 h-8 rounded-full bg-white/[0.14] hover:bg-white/25 backdrop-blur-2xl border border-white/25 flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* TAB 1A: NAVA OS FROSTED CONTROL CENTER LAYOUT */}
        {tab === 'controls' && ccTheme === 'nava-frosted' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Left Column: Wi-Fi + Bluetooth card & Sound/Brightness sliders card */}
              <div className="space-y-2.5">
                <div className="rounded-[22px] bg-white/[0.14] backdrop-blur-2xl border border-white/30 p-3 space-y-2.5 shadow-lg">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onToggleWifi
                          ? onToggleWifi()
                          : onChangeAppearance({ wifiOn: !appearance.wifiOn })
                      }
                      className="flex-1 flex items-center gap-2.5 text-left min-w-0"
                    >
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow ${
                          appearance.wifiOn
                            ? 'bg-blue-500 text-white'
                            : 'bg-white/20 text-white/70'
                        }`}
                      >
                        <Wifi className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-bold leading-tight">Wi-Fi</div>
                        <div className="text-[10.5px] text-white/75 truncate">
                          {appearance.wifiOn ? network?.networkName || 'Home-5G' : 'Off'}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWirelessPanel((p) => (p === 'wifi' ? 'none' : 'wifi'))}
                      className="px-2 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[10px] font-semibold"
                    >
                      Manage
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBluetooth
                          ? onToggleBluetooth()
                          : onChangeAppearance({ bluetoothOn: !appearance.bluetoothOn })
                      }
                      className="flex-1 flex items-center gap-2.5 text-left min-w-0"
                    >
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow ${
                          appearance.bluetoothOn
                            ? 'bg-blue-500 text-white'
                            : 'bg-white/20 text-white/70'
                        }`}
                      >
                        <Bluetooth className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-bold leading-tight">Bluetooth</div>
                        <div className="text-[10.5px] text-white/75 truncate">
                          {!appearance.bluetoothOn
                            ? 'Off'
                            : connectedBtCount > 0
                            ? `${connectedBtCount} On`
                            : 'On'}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWirelessPanel((p) => (p === 'bt' ? 'none' : 'bt'))}
                      className="px-2 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[10px] font-semibold"
                    >
                      Pair
                    </button>
                  </div>
                </div>

                {/* Nava OS Sound & Display Sliders Card */}
                <div className="rounded-[22px] bg-white/[0.14] backdrop-blur-2xl border border-white/30 p-3 space-y-2.5 shadow-lg">
                  <div className="flex items-center gap-2.5">
                    <Volume2 className="w-4 h-4 text-white/85 shrink-0" />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(volume * 100)}
                      onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                      aria-label="Volume"
                      className="flex-1 accent-blue-400 cursor-pointer h-1.5"
                    />
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Sun className="w-4 h-4 text-white/85 shrink-0" />
                    <input
                      type="range"
                      min={0}
                      max={65}
                      value={65 - brightnessDim}
                      onChange={(e) => onChangeBrightnessDim(65 - Number(e.target.value))}
                      aria-label="Brightness"
                      className="flex-1 accent-blue-400 cursor-pointer h-1.5"
                    />
                  </div>
                </div>
              </div>

              {/* Right Column: Focus pill + 4 quick icon circles + Green Battery Bar */}
              <div className="space-y-2.5 flex flex-col justify-between">
                <button
                  type="button"
                  onClick={() => onChangeAppearance({ focusDnd: !appearance.focusDnd })}
                  className={`w-full rounded-[20px] backdrop-blur-2xl border px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors shadow-lg ${
                    appearance.focusDnd
                      ? 'bg-indigo-400/35 border-indigo-200/60'
                      : 'bg-white/[0.14] border-white/30 hover:bg-white/[0.22]'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      appearance.focusDnd ? 'bg-white text-indigo-950' : 'bg-white/20 text-white'
                    }`}
                  >
                    <Moon className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-[12.5px] font-bold">Focus</div>
                    <div className="text-[10.5px] text-white/75">
                      {appearance.focusDnd ? 'Do Not Disturb' : 'Off'}
                    </div>
                  </div>
                </button>

                <div className="rounded-[22px] bg-white/[0.14] backdrop-blur-2xl border border-white/30 p-3 space-y-3 shadow-lg">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onChangeAppearance({ focusDnd: !appearance.focusDnd })}
                      title="Do Not Disturb"
                      className={`w-10 h-10 rounded-full flex items-center justify-center shadow transition-colors ${
                        appearance.focusDnd ? 'bg-white text-slate-950' : 'bg-white/22 hover:bg-white/35 text-white'
                      }`}
                    >
                      <Moon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenStandby();
                      }}
                      title="Night Standby"
                      className="w-10 h-10 rounded-full bg-white/22 hover:bg-white/35 text-white flex items-center justify-center shadow"
                    >
                      <Sun className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        (onOpenPrecisionClock || onOpenStandby)();
                      }}
                      title="Precision Screensaver"
                      className="w-10 h-10 rounded-full bg-white/22 hover:bg-white/35 text-white flex items-center justify-center shadow"
                    >
                      <Monitor className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenFullSettings();
                      }}
                      title="OS Settings"
                      className="w-10 h-10 rounded-full bg-white/22 hover:bg-white/35 text-white flex items-center justify-center shadow"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Nava OS Green Battery Pill Bar */}
                  <div className="flex items-center gap-2.5 rounded-full bg-white/15 border border-white/25 px-3 py-1.5">
                    <span className="text-[11px] font-bold tabular-nums text-white shrink-0">
                      {batteryPct}%
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-white/20 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-300"
                        style={{ width: `${Math.max(8, Math.min(100, batteryPct))}%` }}
                      />
                    </div>
                    <BatteryCharging className="w-4 h-4 text-emerald-300 shrink-0" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1B: macOS TAHOE 26 LIQUID GLASS CONTROL CENTER LAYOUT */}
        {tab === 'controls' && ccTheme === 'tahoe-liquid' && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              {/* Left Column: Wi-Fi Pill + (Bluetooth & AirDrop White Circles) + Focus Pill */}
              <div className="space-y-2.5">
                {/* Wi-Fi Crystal Pill */}
                <div className="rounded-full bg-white/[0.14] backdrop-blur-2xl border border-white/30 px-3 py-2 flex items-center justify-between gap-2 shadow-[0_12px_32px_rgba(0,0,0,0.22)]">
                  <button
                    type="button"
                    onClick={() =>
                      onToggleWifi
                        ? onToggleWifi()
                        : onChangeAppearance({ wifiOn: !appearance.wifiOn })
                    }
                    className="flex-1 flex items-center gap-2.5 text-left min-w-0"
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shadow shrink-0 ${
                        appearance.wifiOn
                          ? 'bg-white text-sky-600'
                          : 'bg-white/18 text-white/65'
                      }`}
                    >
                      <Wifi className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-bold leading-tight">Wi-Fi</div>
                      <div className="text-[10.5px] text-white/80 truncate">
                        {appearance.wifiOn ? network?.networkName || 'Home' : 'Off'}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWirelessPanel((p) => (p === 'wifi' ? 'none' : 'wifi'))}
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold border transition-colors shrink-0 ${
                      wirelessPanel === 'wifi'
                        ? 'bg-white text-slate-950 border-white'
                        : 'bg-white/15 hover:bg-white/28 border-white/25 text-white'
                    }`}
                  >
                    ···
                  </button>
                </div>

                {/* Bluetooth & AirDrop Tahoe White Circles */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setWirelessPanel((p) => (p === 'bt' ? 'none' : 'bt'))}
                    onDoubleClick={() =>
                      onToggleBluetooth
                        ? onToggleBluetooth()
                        : onChangeAppearance({ bluetoothOn: !appearance.bluetoothOn })
                    }
                    title={`Bluetooth: ${appearance.bluetoothOn ? 'On' : 'Off'}`}
                    className={`h-14 rounded-full backdrop-blur-2xl border flex items-center justify-center shadow-[0_10px_28px_rgba(0,0,0,0.2)] transition-all ${
                      appearance.bluetoothOn
                        ? 'bg-white text-sky-600 border-white'
                        : 'bg-white/[0.14] text-white/75 border-white/25 hover:bg-white/22'
                    }`}
                  >
                    <Bluetooth className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onChangeAppearance({ wifiOn: true, bluetoothOn: true });
                      if (onPairBluetoothDevice) setWirelessPanel('bt');
                    }}
                    title="AirDrop"
                    className={`h-14 rounded-full backdrop-blur-2xl border flex items-center justify-center shadow-[0_10px_28px_rgba(0,0,0,0.2)] transition-all ${
                      appearance.wifiOn && appearance.bluetoothOn
                        ? 'bg-white text-sky-600 border-white'
                        : 'bg-white/[0.14] text-white/75 border-white/25 hover:bg-white/22'
                    }`}
                  >
                    <Airplay className="w-5 h-5" />
                  </button>
                </div>

                {/* Focus Crystal Pill */}
                <button
                  type="button"
                  onClick={() => onChangeAppearance({ focusDnd: !appearance.focusDnd })}
                  className={`w-full rounded-full backdrop-blur-2xl border px-3 py-2 flex items-center gap-2.5 text-left shadow-[0_12px_32px_rgba(0,0,0,0.22)] transition-colors ${
                    appearance.focusDnd
                      ? 'bg-indigo-400/35 border-indigo-200/60'
                      : 'bg-white/[0.14] border-white/30 hover:bg-white/[0.22]'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      appearance.focusDnd
                        ? 'bg-white text-indigo-700'
                        : 'bg-white/18 text-white'
                    }`}
                  >
                    <Moon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-bold leading-tight">Focus</div>
                    <div className="text-[10.5px] text-white/75 truncate">
                      {appearance.focusDnd ? 'Do Not Disturb' : 'Off'}
                    </div>
                  </div>
                </button>
              </div>

              {/* Right Column: 2x2 Media Glass Tile + Stage/Mirror Circles */}
              <div className="flex flex-col gap-2.5">
                <div className="rounded-[24px] bg-white/[0.14] backdrop-blur-2xl border border-white/30 p-3 flex flex-col justify-between gap-2.5 flex-1 shadow-[0_12px_32px_rgba(0,0,0,0.22)]">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {activeTrack ? (
                      <img
                        src={activeTrack.cover}
                        alt={activeTrack.title}
                        className="w-11 h-11 rounded-xl object-cover border border-white/30 shrink-0 shadow"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-500 to-amber-400 text-white flex items-center justify-center shrink-0 font-bold text-xs shadow">
                        28
                      </div>
                    )}
                    <div className="min-w-0 flex-1 pt-0.5">
                      <div className="text-[12.5px] font-bold text-white truncate">
                        {activeTrack?.title || 'Now Playing'}
                      </div>
                      <div className="text-[10.5px] text-white/75 truncate">
                        {activeTrack?.artist || 'Catalyst Audio'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-around pt-1">
                    <button
                      type="button"
                      onClick={() => onPrevTrack?.()}
                      aria-label="Previous track"
                      className="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center"
                    >
                      <SkipBack className="w-4 h-4 fill-current" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onTogglePlay?.()}
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                      className="w-9 h-9 rounded-full hover:bg-white/25 flex items-center justify-center transition-transform hover:scale-105"
                    >
                      {isPlaying ? (
                        <Pause className="w-5 h-5 fill-current" />
                      ) : (
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNextTrack?.()}
                      aria-label="Next track"
                      className="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center"
                    >
                      <SkipForward className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                </div>

                {/* Split View & Precision Screensaver Dual Circles */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDesksSplit();
                    }}
                    title="Stage Manager / Split View"
                    className="h-12 rounded-full bg-white/[0.14] hover:bg-white/25 backdrop-blur-2xl border border-white/30 flex items-center justify-center shadow-[0_10px_28px_rgba(0,0,0,0.2)] transition-colors"
                  >
                    <Columns2 className="w-4.5 h-4.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      (onOpenPrecisionClock || onOpenStandby)();
                    }}
                    title="Precision Screensaver"
                    className="h-12 rounded-full bg-white/[0.14] hover:bg-white/25 backdrop-blur-2xl border border-white/30 flex items-center justify-center shadow-[0_10px_28px_rgba(0,0,0,0.2)] transition-colors"
                  >
                    <Clock className="w-4.5 h-4.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Inline Device Wi-Fi & Web Bluetooth Control Panel */}
            {wirelessPanel === 'wifi' && (
              <div className="rounded-[20px] bg-white/[0.06] backdrop-blur-xl border border-sky-300/35 p-3 space-y-2.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <Wifi className="w-3.5 h-3.5 text-sky-300" />
                      <span>Device Wi-Fi &amp; Network</span>
                    </div>
                    <div className="text-[10px] text-white/65">
                      {network?.online
                        ? `Online · ${network.effectiveType.toUpperCase()}${
                            network.downlinkMbps ? ` · ${network.downlinkMbps} Mbps` : ''
                          }${
                            network.measuredRttMs ? ` · ${network.measuredRttMs}ms ping` : ''
                          }`
                        : 'Offline — check device internet connection'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {onRefreshNetwork && (
                      <button
                        type="button"
                        onClick={onRefreshNetwork}
                        title="Refresh real network telemetry"
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${network?.probing ? 'animate-spin' : ''}`} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onToggleWifi
                          ? onToggleWifi()
                          : onChangeAppearance({ wifiOn: !appearance.wifiOn })
                      }
                      className={`px-2.5 py-1 rounded-lg font-bold ${
                        appearance.wifiOn ? 'bg-sky-400 text-slate-950' : 'bg-white/12 text-white/80'
                      }`}
                    >
                      {appearance.wifiOn ? 'On' : 'Off'}
                    </button>
                  </div>
                </div>

                {wifiProfiles.length > 0 && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {wifiProfiles.map((prof) => {
                      const active = (network?.networkName || '') === prof.ssid && appearance.wifiOn;
                      return (
                        <button
                          key={prof.ssid}
                          type="button"
                          onClick={() => onSelectWifiProfile?.(prof.ssid)}
                          className={`px-2.5 py-1.5 rounded-xl border text-left transition-colors ${
                            active
                              ? 'bg-sky-400/22 border-sky-300/50 text-white'
                              : 'bg-white/6 hover:bg-white/14 border-white/12 text-white/75'
                          }`}
                        >
                          <div className="font-semibold truncate">{prof.ssid}</div>
                          <div className="text-[9.5px] text-white/55 truncate">{prof.band}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {wirelessPanel === 'bt' && (
              <div className="rounded-[20px] bg-white/[0.06] backdrop-blur-xl border border-indigo-300/35 p-3 space-y-2.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <Bluetooth className="w-3.5 h-3.5 text-indigo-300" />
                      <span>Device Bluetooth</span>
                    </div>
                    <div className="text-[10px] text-white/65">
                      {connectedBtCount > 0
                        ? `${connectedBtCount} device connected via Web Bluetooth`
                        : 'Pair real nearby speakers, watches or sensors'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {onPairBluetoothDevice && (
                      <button
                        type="button"
                        onClick={onPairBluetoothDevice}
                        disabled={bluetoothBusy}
                        className="px-2.5 py-1 rounded-lg bg-indigo-400 hover:bg-indigo-300 disabled:opacity-60 text-slate-950 font-bold flex items-center gap-1"
                      >
                        {bluetoothBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                        <span>{bluetoothBusy ? 'Scanning...' : '+ Pair Device'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBluetooth
                          ? onToggleBluetooth()
                          : onChangeAppearance({ bluetoothOn: !appearance.bluetoothOn })
                      }
                      className={`px-2 py-1 rounded-lg font-bold ${
                        appearance.bluetoothOn
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-white/12 text-white/75'
                      }`}
                    >
                      {appearance.bluetoothOn ? 'On' : 'Off'}
                    </button>
                  </div>
                </div>

                {bluetoothStatusNote && (
                  <div className="px-2.5 py-1.5 rounded-xl bg-white/8 border border-white/12 text-[10px] text-white/80">
                    {bluetoothStatusNote}
                  </div>
                )}

                {bluetoothDevices.length > 0 && (
                  <div className="space-y-1 max-h-28 overflow-y-auto soundbeats-scroll">
                    {bluetoothDevices.map((dev) => (
                      <div
                        key={dev.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white/8 border border-white/12"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{dev.name}</div>
                          <div className="text-[9.5px] text-white/60">
                            {dev.connected ? 'Connected' : 'Paired'}
                            {dev.batteryPct !== null ? ` · ${dev.batteryPct}% Battery` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleBluetoothPeripheral?.(dev.id)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                              dev.connected
                                ? 'bg-emerald-400/25 text-emerald-200 border border-emerald-300/40'
                                : 'bg-white/12 hover:bg-white/22 text-white'
                            }`}
                          >
                            {dev.connected ? 'Disconnect' : 'Connect'}
                          </button>
                          {onRemoveBluetoothDevice && (
                            <button
                              type="button"
                              onClick={() => onRemoveBluetoothDevice(dev.id)}
                              aria-label={`Remove ${dev.name}`}
                              className="p-1 rounded-lg hover:bg-rose-500/30 text-white/60 hover:text-rose-200"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tahoe Display & Sound Full-Width Liquid Pill Sliders (shown in Tahoe theme; Nava already displays them above) */}
            {ccTheme === 'tahoe-liquid' && (
              <div className="space-y-2.5">
                <div className="rounded-full bg-blue-500/45 backdrop-blur-2xl border border-sky-200/35 px-4 py-2.5 space-y-1 shadow-[0_12px_30px_rgba(37,99,235,0.28)]">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-white">
                    <span>Display</span>
                    <span className="font-mono tabular-nums">
                      {Math.round(((65 - brightnessDim) / 65) * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Sun className="w-3.5 h-3.5 text-white shrink-0" />
                    <input
                      type="range"
                      min={0}
                      max={65}
                      value={65 - brightnessDim}
                      onChange={(e) => onChangeBrightnessDim(65 - Number(e.target.value))}
                      aria-label="Display Brightness"
                      className="flex-1 accent-white cursor-pointer h-1.5"
                    />
                    <Sun className="w-4 h-4 text-white shrink-0" />
                  </div>
                </div>

                <div className="rounded-full bg-blue-500/45 backdrop-blur-2xl border border-sky-200/35 px-4 py-2.5 space-y-1 shadow-[0_12px_30px_rgba(37,99,235,0.28)]">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-white">
                    <span>Sound</span>
                    <span className="font-mono tabular-nums">{Math.round(volume * 100)}%</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Volume2 className="w-3.5 h-3.5 text-white shrink-0" />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(volume * 100)}
                      onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                      aria-label="Master Volume"
                      className="flex-1 accent-white cursor-pointer h-1.5"
                    />
                    <Airplay className="w-4 h-4 text-white/90 shrink-0" />
                  </div>
                </div>

                {/* 4 Tahoe Circular Bottom Action Buttons */}
                <div className="grid grid-cols-4 gap-2.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLockScreen();
                    }}
                    title="Lockscreen"
                    className="h-14 rounded-full bg-blue-500/55 hover:bg-blue-500/75 backdrop-blur-2xl border border-sky-200/35 text-white flex items-center justify-center shadow-lg transition-colors"
                  >
                    <Lock className="w-4.5 h-4.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenStandby();
                    }}
                    title="Full Screensaver"
                    className="h-14 rounded-full bg-blue-500/55 hover:bg-blue-500/75 backdrop-blur-2xl border border-sky-200/35 text-white flex items-center justify-center shadow-lg transition-colors"
                  >
                    <Moon className="w-4.5 h-4.5" />
                  </button>
                  {onToggleHomeScreensaver ? (
                    <button
                      type="button"
                      onClick={onToggleHomeScreensaver}
                      title="Toggle Home Screensaver"
                      className={`h-14 rounded-full backdrop-blur-2xl border flex items-center justify-center shadow-lg transition-colors ${
                        isHomeScreensaver
                          ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                          : 'bg-blue-500/55 hover:bg-blue-500/75 border-sky-200/35 text-white'
                      }`}
                    >
                      <Home className="w-4.5 h-4.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenFullSettings();
                      }}
                      title="Settings"
                      className="h-14 rounded-full bg-blue-500/55 hover:bg-blue-500/75 backdrop-blur-2xl border border-sky-200/35 text-white flex items-center justify-center shadow-lg transition-colors"
                    >
                      <Settings className="w-4.5 h-4.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFullSettings();
                    }}
                    title="Catalyst OS 28 Settings"
                    className="h-14 rounded-full bg-blue-500/55 hover:bg-blue-500/75 backdrop-blur-2xl border border-sky-200/35 text-white flex items-center justify-center shadow-lg transition-colors"
                  >
                    <Settings className="w-4.5 h-4.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Quick Home Screen App + Fullscreen + Charging FX + Bottom Edit Controls */}
            {(homeScreenApp || onTriggerChargingAnimation || onToggleFullscreen) && (
              <div className="rounded-[20px] bg-white/[0.12] backdrop-blur-2xl border border-white/25 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {homeScreenApp && onChangeHomeScreenApp ? (
                    <button
                      type="button"
                      onClick={() => onChangeHomeScreenApp(null)}
                      title="Clear custom Home Screen app and return to Frosted Desktop"
                      className="px-2.5 py-1 rounded-full bg-sky-400/25 hover:bg-sky-400/40 border border-sky-300/45 text-[10.5px] font-bold text-sky-100 flex items-center gap-1"
                    >
                      <Home className="w-3 h-3" />
                      <span>Home App: {homeScreenApp} (Reset)</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-white/80 font-medium">
                      Catalyst Quick Controls
                    </span>
                  )}
                  {onToggleFullscreen && (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleFullscreen();
                        onClose();
                      }}
                      className={`px-2.5 py-1 rounded-full border text-[10.5px] font-bold flex items-center gap-1 transition-colors ${
                        isFullscreen
                          ? 'bg-emerald-400/25 border-emerald-300/50 text-emerald-100'
                          : 'bg-white/12 hover:bg-white/22 border-white/20 text-white'
                      }`}
                    >
                      {isFullscreen ? (
                        <Minimize2 className="w-3 h-3" />
                      ) : (
                        <Maximize2 className="w-3 h-3" />
                      )}
                      <span>{isFullscreen ? 'Exit Full' : 'Full Screen'}</span>
                    </button>
                  )}
                </div>
                {onTriggerChargingAnimation && (
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-1 bg-white/10 rounded-full px-1.5 py-0.5 border border-white/15">
                      {CHARGING_ANIMATION_STYLES.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onChangeChargingConfig?.({ style: preset.id })}
                          title={preset.name}
                          aria-label={preset.name}
                          className={`w-3.5 h-3.5 rounded-full transition-transform ${
                            chargingConfig.style === preset.id
                              ? 'scale-115 ring-2 ring-white'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: preset.primaryColor }}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onTriggerChargingAnimation();
                      }}
                      title="Preview Charging Animation"
                      className="px-2.5 py-1 rounded-full bg-purple-500/35 hover:bg-purple-500/50 border border-purple-300/45 text-[10.5px] font-bold text-purple-100 flex items-center gap-1 whitespace-nowrap"
                    >
                      <BatteryCharging className="w-3.5 h-3.5 text-purple-200 shrink-0" />
                      <span>Charge FX</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 text-[11px] text-white/85">
              <OnlineStatusBadge />
              {onToggleKioskMode && (
                <button
                  type="button"
                  onClick={onToggleKioskMode}
                  className={`px-2.5 py-1 rounded-full font-semibold transition-colors ${
                    kioskEnabled
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-white/14 text-white/85 hover:bg-white/22'
                  }`}
                >
                  Kiosk: {kioskEnabled ? 'On' : 'Off'}
                </button>
              )}
              {onOpenAlarmStudio && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAlarmStudio();
                  }}
                  className="px-2.5 py-1 rounded-full bg-amber-400/20 hover:bg-amber-400/32 text-amber-100 border border-amber-300/40 font-semibold transition-colors"
                >
                  Alarms
                </button>
              )}
              {statusBarConfig && onChangeStatusBarConfig && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeStatusBarConfig({
                      showNotch: !statusBarConfig.showNotch,
                      notchAlwaysOn: !statusBarConfig.showNotch,
                    })
                  }
                  className={`px-2.5 py-1 rounded-full font-semibold transition-colors ${
                    statusBarConfig.showNotch
                      ? 'bg-emerald-400/25 text-emerald-100 border border-emerald-300/40'
                      : 'bg-white/14 text-white/80 hover:bg-white/22'
                  }`}
                >
                  {statusBarConfig.notchBrand || 'Catalyst 28'}: {statusBarConfig.showNotch ? 'On' : 'Off'}
                </button>
              )}
              <PWAInstallButton compact />
              <button
                type="button"
                onClick={() => setTab('dock')}
                className="px-3.5 py-1 rounded-full bg-blue-500/55 hover:bg-blue-500/75 border border-sky-200/35 text-white font-semibold shadow transition-colors"
              >
                Edit Controls
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: Built-in Glass OS Modes, Transparency & Blur */}
        {tab === 'glass' && (
          <div className="space-y-3.5 py-1 max-h-[390px] overflow-y-auto soundbeats-scroll pr-0.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-[13px] font-bold">
                  <Sliders className="w-4 h-4 text-emerald-300" />
                  <span>Built-in OS Glass Modes</span>
                </div>
                <p className="text-[11px] text-white/65">Switch optical glass profiles or tune sliders below.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onChangeAppearance({ transparencyPct: 0, blurPx: 14, dockTransparencyPct: 4 });
                  onChangeStatusBarConfig?.({ topBarSurface: 'transparent', topBarOpacityPct: 0, topBarBlurPx: 0 });
                }}
                className="px-3 py-1.5 rounded-xl bg-sky-400/20 hover:bg-sky-400/35 border border-sky-300/45 text-[11px] font-bold text-sky-100 whitespace-nowrap shrink-0"
              >
                Full Transparent
              </button>
            </div>

            {onApplyGlassOsMode && (
              <div className="grid grid-cols-2 gap-1.5">
                {GLASS_OS_MODES.map((mode) => {
                  const active = glassOsModeId === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => onApplyGlassOsMode(mode)}
                      className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2 ${
                        active
                          ? 'bg-emerald-400/20 border-emerald-300 text-white'
                          : 'bg-white/8 hover:bg-white/14 border-white/12 text-white/85'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-lg bg-gradient-to-br ${mode.swatchGradient} border border-white/30 shrink-0`}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold truncate">{mode.name}</div>
                        <div className="text-[9.5px] text-white/60 truncate">{mode.appearancePatch.blurPx}px blur</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex justify-between text-[12px]">
                <span>Glass Opacity</span>
                <span className="font-mono tabular-nums">{appearance.transparencyPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={130}
                value={appearance.transparencyPct}
                onChange={(e) =>
                  onChangeAppearance({ transparencyPct: Number(e.target.value) })
                }
                className="w-full accent-emerald-300 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[12px]">
                <span>Taskbar Island Transparency</span>
                <span className="font-mono tabular-nums">{dockOpacityPct}%</span>
              </div>
              <input
                type="range"
                min={4}
                max={85}
                value={dockOpacityPct}
                onChange={(e) =>
                  onChangeAppearance({ dockTransparencyPct: Number(e.target.value) })
                }
                aria-label="Taskbar Transparency"
                className="w-full accent-emerald-300 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[12px]">
                <span>Backdrop Blur</span>
                <span className="font-mono tabular-nums">{appearance.blurPx}px</span>
              </div>
              <input
                type="range"
                min={8}
                max={44}
                value={appearance.blurPx}
                onChange={(e) => onChangeAppearance({ blurPx: Number(e.target.value) })}
                className="w-full accent-emerald-300 cursor-pointer"
              />
            </div>

            {/* Glass Style OS Optical Needs */}
            <div className="pt-2 border-t border-white/14 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-bold text-white">Glass Tint &amp; Optics</span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeAppearance({
                      transparencyPct: 25,
                      dockTransparencyPct: 18,
                      blurPx: 24,
                      glassTint: 'crystal',
                      glassBorderPct: 24,
                      glassSaturationPct: 140,
                      glassRadiusPx: 28,
                      glassSpecularShine: true,
                      glassHoverTilt: true,
                      glassHighContrast: false,
                    })
                  }
                  className="text-[10.5px] font-semibold text-emerald-300 hover:underline"
                >
                  Reset Glass
                </button>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {GLASS_TINT_SWATCHES.map((tint) => {
                  const active = (appearance.glassTint ?? 'crystal') === tint.id;
                  return (
                    <button
                      key={tint.id}
                      type="button"
                      onClick={() => onChangeAppearance({ glassTint: tint.id })}
                      className={`py-1.5 px-1 rounded-xl border text-[10px] font-semibold flex flex-col items-center gap-1 transition-all ${
                        active
                          ? 'bg-emerald-400/22 border-emerald-300 text-white'
                          : 'bg-white/6 hover:bg-white/12 border-white/12 text-white/75'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/40"
                        style={{ backgroundColor: tint.previewHex }}
                      />
                      <span className="truncate max-w-full">{tint.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                <label className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-white/75">Rim Border</span>
                    <span className="font-mono tabular-nums">{appearance.glassBorderPct ?? 24}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={appearance.glassBorderPct ?? 24}
                    onChange={(e) => onChangeAppearance({ glassBorderPct: Number(e.target.value) })}
                    className="w-full accent-sky-300 cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-white/75">Saturation</span>
                    <span className="font-mono tabular-nums">{appearance.glassSaturationPct ?? 140}%</span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={200}
                    value={appearance.glassSaturationPct ?? 140}
                    onChange={(e) => onChangeAppearance({ glassSaturationPct: Number(e.target.value) })}
                    className="w-full accent-sky-300 cursor-pointer"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-white/75">Corner Curvature</span>
                  <span className="font-mono tabular-nums">{appearance.glassRadiusPx ?? 28}px</span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={36}
                  value={appearance.glassRadiusPx ?? 28}
                  onChange={(e) => onChangeAppearance({ glassRadiusPx: Number(e.target.value) })}
                  className="w-full accent-emerald-300 cursor-pointer"
                />
              </label>

              <div className="grid grid-cols-3 gap-1.5 text-[10.5px]">
                <button
                  type="button"
                  onClick={() =>
                    onChangeAppearance({ glassSpecularShine: appearance.glassSpecularShine === false })
                  }
                  className={`py-1.5 px-2 rounded-xl border font-semibold transition-colors ${
                    appearance.glassSpecularShine !== false
                      ? 'bg-emerald-400/20 border-emerald-300/60 text-white'
                      : 'bg-white/6 border-white/12 text-white/65'
                  }`}
                >
                  Edge Shine
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeAppearance({ glassHoverTilt: appearance.glassHoverTilt === false })
                  }
                  className={`py-1.5 px-2 rounded-xl border font-semibold transition-colors ${
                    appearance.glassHoverTilt !== false
                      ? 'bg-emerald-400/20 border-emerald-300/60 text-white'
                      : 'bg-white/6 border-white/12 text-white/65'
                  }`}
                >
                  3D Tilt
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeAppearance({ glassHighContrast: !appearance.glassHighContrast })
                  }
                  className={`py-1.5 px-2 rounded-xl border font-semibold transition-colors ${
                    appearance.glassHighContrast
                      ? 'bg-amber-400/25 border-amber-300/65 text-amber-100'
                      : 'bg-white/6 border-white/12 text-white/65'
                  }`}
                >
                  Contrast
                </button>
              </div>
            </div>

            <div className="rounded-2xl p-3.5 soundbeats-shell text-center text-[12px] font-semibold">
              Live Frosted Glass Preview
            </div>
          </div>
        )}

        {/* TAB 3: Full UI Button Color Palette */}
        {tab === 'accent' && (
          <div className="space-y-3.5 py-1">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-[13px] font-bold">
                  <Palette className="w-4 h-4 text-emerald-300" />
                  <span>UI Button Color Palette</span>
                </div>
                <p className="text-[11.5px] text-white/65">
                  Recolors all buttons, active pills, sliders, and rings across the OS.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/18 border border-white/15 text-[10.5px] font-mono text-white cursor-pointer shrink-0">
                <input
                  type="color"
                  value={appearance.accentColor || DEFAULT_UI_BUTTON_COLOR}
                  onChange={(e) => onChangeAppearance({ accentColor: e.target.value })}
                  className="w-4 h-4 rounded cursor-pointer bg-transparent border-0 p-0"
                  aria-label="Custom UI button color"
                />
                <span>Custom</span>
              </label>
            </div>
            <div className="grid grid-cols-4 gap-2 py-1">
              {UI_BUTTON_PALETTES.map((pal) => {
                const selected =
                  (appearance.accentColor || DEFAULT_UI_BUTTON_COLOR).toLowerCase() ===
                  pal.hex.toLowerCase();
                return (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() => onChangeAppearance({ accentColor: pal.hex })}
                    title={pal.label}
                    aria-label={`UI palette ${pal.label}`}
                    className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-emerald-400/20 border-emerald-300 text-white scale-[1.03]'
                        : 'bg-white/6 hover:bg-white/12 border-white/10 text-white/75'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-full shadow border border-white/35"
                      style={{
                        background: `linear-gradient(135deg, ${pal.hoverHex}, ${pal.hex} 55%, ${pal.deepHex})`,
                      }}
                    />
                    <span className="text-[9.5px] font-medium truncate w-full text-center">
                      {pal.label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: Dock, Catalyst 28 Dynamic Island & Gestures */}
        {tab === 'dock' && (
          <div className="space-y-3.5 py-1 max-h-[380px] overflow-y-auto soundbeats-scroll pr-1">
            <div>
              <div className="text-[13px] font-bold">Taskbar Island &amp; Catalyst 28 Notch</div>
              <p className="text-[11.5px] text-white/65">
                Switch taskbar island to Show, Minimalist, Auto-hide, or Hide while Now Bar stays active.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[12px] font-semibold">Taskbar Island Mode</div>
              <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-white/10">
                {(
                  [
                    { id: 'always', label: 'Show' },
                    { id: 'minimal', label: 'Minimalist' },
                    { id: 'autohide', label: 'Auto' },
                    { id: 'off', label: 'Hide' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeAppearance({ dockMode: opt.id })}
                    className={`py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                      appearance.dockMode === opt.id
                        ? 'bg-emerald-400 text-emerald-950'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[12px] font-semibold">Top Bar Mode &amp; Surface</div>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-white/10">
                {(
                  [
                    { id: 'full', label: 'Full' },
                    { id: 'minimal', label: 'Minimal' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeAppearance({ topBarMode: opt.id })}
                    className={`py-1.5 rounded-xl text-[11.5px] font-semibold transition-colors ${
                      appearance.topBarMode === opt.id
                        ? 'bg-emerald-400 text-emerald-950'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {statusBarConfig && onChangeStatusBarConfig && (
                <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-white/10">
                  {(
                    [
                      { id: 'blurred', label: 'Blurred Glass' },
                      { id: 'transparent', label: 'Full Transparent' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeStatusBarConfig(
                          opt.id === 'transparent'
                            ? { topBarSurface: 'transparent', topBarOpacityPct: 0, topBarBlurPx: 0 }
                            : {
                                topBarSurface: 'blurred',
                                topBarOpacityPct: Math.max(12, statusBarConfig.topBarOpacityPct || 26),
                                topBarBlurPx: Math.max(12, statusBarConfig.topBarBlurPx || 24),
                              }
                        )
                      }
                      className={`py-1.5 rounded-xl text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        (statusBarConfig.topBarSurface ?? 'blurred') === opt.id
                          ? 'bg-sky-400 text-slate-950'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {statusBarConfig && onChangeStatusBarConfig && (
              <div className="grid grid-cols-2 gap-2.5 pt-0.5 text-[11px]">
                <label className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-white/75">Top Bar Opacity</span>
                    <span className="font-mono text-sky-300 tabular-nums">
                      {statusBarConfig.topBarOpacityPct ?? 26}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={statusBarConfig.topBarOpacityPct ?? 26}
                    onChange={(e) =>
                      onChangeStatusBarConfig({ topBarOpacityPct: Number(e.target.value) })
                    }
                    className="w-full accent-sky-300 cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-white/75">Top Bar Blur</span>
                    <span className="font-mono text-sky-300 tabular-nums">
                      {statusBarConfig.topBarBlurPx ?? 24}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={48}
                    value={statusBarConfig.topBarBlurPx ?? 24}
                    onChange={(e) =>
                      onChangeStatusBarConfig({ topBarBlurPx: Number(e.target.value) })
                    }
                    className="w-full accent-sky-300 cursor-pointer"
                  />
                </label>
              </div>
            )}

            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-[12px]">
                <span>Taskbar Island Opacity</span>
                <span className="font-mono text-emerald-300 tabular-nums">{dockOpacityPct}%</span>
              </div>
              <input
                type="range"
                min={4}
                max={85}
                value={dockOpacityPct}
                onChange={(e) =>
                  onChangeAppearance({ dockTransparencyPct: Number(e.target.value) })
                }
                aria-label="Taskbar Island Transparency"
                className="w-full accent-emerald-300 cursor-pointer"
              />
            </div>

            {onChangeDockTheme && (
              <div className="rounded-2xl bg-white/[0.06] border border-white/15 p-3 space-y-2.5">
                <input
                  ref={dockThemeInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    try {
                      const dataUrl = await resizeDockThemeFile(file);
                      onChangeDockTheme({
                        imageUrl: dataUrl,
                        name: file.name.replace(/\.[^.]+$/, ''),
                        opacityPct: dockTheme?.opacityPct ?? 72,
                      });
                    } catch {
                      // ignore invalid image
                    }
                  }}
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[12px] font-bold text-white">
                    <ImageIcon className="w-3.5 h-3.5 text-sky-300" />
                    <span>Taskbar Theme</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => dockThemeInputRef.current?.click()}
                      className="px-2.5 py-1 rounded-lg bg-sky-400/25 hover:bg-sky-400/40 border border-sky-300/45 text-[11px] font-semibold text-sky-100 flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{dockTheme?.imageUrl ? 'Change' : 'Upload'}</span>
                    </button>
                    {dockTheme?.imageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeDockTheme({
                            imageUrl: null,
                            name: undefined,
                            opacityPct: dockTheme.opacityPct ?? 72,
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-300/35 text-[11px] font-semibold text-rose-100 whitespace-nowrap shrink-0"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
                {dockTheme?.imageUrl && (
                  <div className="space-y-1.5">
                    <div className="h-8 rounded-xl overflow-hidden border border-white/20 relative">
                      <img
                        src={dockTheme.imageUrl}
                        alt={dockTheme.name || 'Taskbar Theme'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-white/75">
                      <span className="truncate">{dockTheme.name || 'Uploaded Theme'}</span>
                      <span className="font-mono text-sky-300 tabular-nums">{dockTheme.opacityPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={100}
                      value={dockTheme.opacityPct}
                      onChange={(e) =>
                        onChangeDockTheme({
                          ...dockTheme,
                          opacityPct: Number(e.target.value),
                        })
                      }
                      aria-label="Taskbar theme opacity"
                      className="w-full accent-sky-300 cursor-pointer"
                    />
                  </div>
                )}

                <div className="space-y-1 pt-1 border-t border-white/10">
                  <div className="text-[10.5px] font-semibold text-white/70">
                    Uploaded Taskbar Styles (Click to Apply / Remove)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {UPLOADED_TASKBAR_THEMES.map((preset) => {
                      const active = dockTheme?.imageUrl === preset.imageUrl;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onChangeDockTheme(
                              active
                                ? {
                                    imageUrl: null,
                                    name: undefined,
                                    opacityPct: dockTheme?.opacityPct ?? 72,
                                  }
                                : {
                                    imageUrl: preset.imageUrl,
                                    name: preset.name,
                                    opacityPct: preset.defaultOpacityPct,
                                  }
                            )
                          }
                          className={`relative h-9 rounded-xl overflow-hidden border text-left transition-all ${
                            active
                              ? 'border-emerald-300 ring-1 ring-emerald-300'
                              : 'border-white/18 hover:border-white/40'
                          }`}
                        >
                          <img
                            src={preset.imageUrl}
                            alt={preset.name}
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                          <div className="relative z-10 h-full px-2 flex items-center justify-between gap-1 bg-slate-950/45 text-[10px] font-semibold text-white">
                            <span className="truncate">{preset.name}</span>
                            {active && <Check className="w-3 h-3 text-emerald-300 shrink-0" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {nowBarConfig && onChangeNowBarConfig && (
              <div className="space-y-2 pt-2 border-t border-white/12">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-bold text-amber-200">Now Bar Controls</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !(
                          nowBarConfig.transparentMode ??
                          nowBarConfig.colorMode === 'transparent'
                        );
                        onChangeNowBarConfig({
                          transparentMode: next,
                          colorMode: next ? 'transparent' : 'gradient',
                        });
                      }}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors ${
                        (nowBarConfig.transparentMode ??
                        nowBarConfig.colorMode === 'transparent')
                          ? 'bg-sky-300 text-slate-950'
                          : 'bg-white/12 text-white hover:bg-white/22'
                      }`}
                    >
                      Transparent
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeNowBarConfig({ enabledOnDesktop: !nowBarConfig.enabledOnDesktop })
                      }
                      className={`px-2.5 py-0.5 rounded-lg text-[10.5px] font-bold transition-colors ${
                        nowBarConfig.enabledOnDesktop
                          ? 'bg-emerald-400 text-emerald-950'
                          : 'bg-white/15 text-white hover:bg-white/25'
                      }`}
                    >
                      {nowBarConfig.enabledOnDesktop ? 'Visible' : 'Show Now Bar'}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1 text-[10.5px]">
                  {(
                    [
                      { id: 'bottom-left', label: 'Bottom Left' },
                      { id: 'bottom-center', label: 'Center' },
                      { id: 'bottom-right', label: 'Bottom Right' },
                    ] as const
                  ).map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => onChangeNowBarConfig({ position: pos.id })}
                      className={`py-1 rounded-lg font-semibold ${
                        (nowBarConfig.position || 'bottom-left') === pos.id
                          ? 'bg-emerald-400 text-emerald-950'
                          : 'bg-white/8 text-white/75 hover:bg-white/15'
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
                <label className="space-y-1 block text-[11px]">
                  <span className="text-white/65">Now Bar &amp; Transparent Animation (25 Effects)</span>
                  <select
                    value={nowBarConfig.animationId || 'transparent-refraction'}
                    onChange={(e) =>
                      onChangeNowBarConfig({
                        animationId: e.target.value as NowBarAnimationId,
                      })
                    }
                    className="w-full rounded-lg bg-white/[0.08] backdrop-blur-md border border-white/20 px-2 py-1 text-white"
                  >
                    {NOW_BAR_ANIMATIONS.map((anim) => (
                      <option key={anim.id} value={anim.id} className="bg-slate-900 text-white">
                        {anim.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {statusBarConfig && onChangeStatusBarConfig && (
              <div className="space-y-2 pt-2 border-t border-white/12">
                <div className="text-[11.5px] font-bold text-emerald-200">
                  Catalyst 28 Notch &amp; Device Merge
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <label className="space-y-1">
                    <span className="text-white/65">Shape</span>
                    <select
                      value={statusBarConfig.notchShape}
                      onChange={(e) =>
                        onChangeStatusBarConfig({
                          notchShape: e.target.value as StatusBarConfig['notchShape'],
                        })
                      }
                      className="w-full rounded-lg bg-white/[0.08] backdrop-blur-md border border-white/20 px-2 py-1 text-white"
                    >
                      <option value="pill" className="bg-slate-900 text-white">iOS Dynamic Pill</option>
                      <option value="squircle" className="bg-slate-900 text-white">Soft Squircle</option>
                      <option value="macbook-notch" className="bg-slate-900 text-white">MacBook Top Notch</option>
                      <option value="teardrop" className="bg-slate-900 text-white">Teardrop Capsule</option>
                      <option value="capsule-wide" className="bg-slate-900 text-white">Wide Island</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-white/65">Size</span>
                    <select
                      value={statusBarConfig.notchSize}
                      onChange={(e) =>
                        onChangeStatusBarConfig({
                          notchSize: e.target.value as StatusBarConfig['notchSize'],
                        })
                      }
                      className="w-full rounded-lg bg-white/[0.08] backdrop-blur-md border border-white/20 px-2 py-1 text-white"
                    >
                      <option value="compact" className="bg-slate-900 text-white">Compact</option>
                      <option value="standard" className="bg-slate-900 text-white">Standard</option>
                      <option value="expanded" className="bg-slate-900 text-white">Expanded</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-white/65">Style</span>
                    <select
                      value={statusBarConfig.notchStyle}
                      onChange={(e) =>
                        onChangeStatusBarConfig({
                          notchStyle: e.target.value as StatusBarConfig['notchStyle'],
                        })
                      }
                      className="w-full rounded-lg bg-white/[0.08] backdrop-blur-md border border-white/20 px-2 py-1 text-white"
                    >
                      {NOTCH_STYLE_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id} className="bg-slate-900 text-white">
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-white/65">Place</span>
                    <select
                      value={statusBarConfig.notchPlace}
                      onChange={(e) =>
                        onChangeStatusBarConfig({
                          notchPlace: e.target.value as StatusBarConfig['notchPlace'],
                        })
                      }
                      className="w-full rounded-lg bg-white/[0.08] backdrop-blur-md border border-white/20 px-2 py-1 text-white"
                    >
                      <option value="top-center" className="bg-slate-900 text-white">Top Center</option>
                      <option value="top-left" className="bg-slate-900 text-white">Top Left</option>
                      <option value="top-right" className="bg-slate-900 text-white">Top Right</option>
                      <option value="bottom-center" className="bg-slate-900 text-white">Bottom Center</option>
                    </select>
                  </label>
                </div>

                <label className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/8 text-[11.5px] cursor-pointer">
                  <span>Hide Setting Island (Island 2 Only)</span>
                  <input
                    type="checkbox"
                    checked={Boolean(statusBarConfig.hideSettingIsland)}
                    onChange={(e) =>
                      onChangeStatusBarConfig({ hideSettingIsland: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-400"
                  />
                </label>

                <label className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/8 text-[11.5px] cursor-pointer">
                  <span>Minimalist Setting Island (Island 2 Only)</span>
                  <input
                    type="checkbox"
                    checked={Boolean(statusBarConfig.settingIslandMinimalist)}
                    onChange={(e) =>
                      onChangeStatusBarConfig({ settingIslandMinimalist: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-400"
                  />
                </label>

                <label className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/8 text-[11.5px] cursor-pointer">
                  <span>Minimalist Island (Catalyst 28 Pill)</span>
                  <input
                    type="checkbox"
                    checked={Boolean(statusBarConfig.islandMinimalist)}
                    onChange={(e) =>
                      onChangeStatusBarConfig({ islandMinimalist: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-400"
                  />
                </label>

                <label className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/8 text-[11.5px] cursor-pointer">
                  <span>Catalyst 28 Dynamic Island Always On</span>
                  <input
                    type="checkbox"
                    checked={statusBarConfig.notchAlwaysOn && statusBarConfig.showNotch}
                    onChange={(e) =>
                      onChangeStatusBarConfig({
                        notchAlwaysOn: e.target.checked,
                        showNotch: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-emerald-400"
                  />
                </label>

                {/* Quick Merged Devices */}
                <div className="space-y-1 px-1">
                  <div className="flex items-center justify-between text-[10.5px] text-white/65">
                    <span>Merged Devices ({(statusBarConfig.mergedDevices || []).length})</span>
                    {(statusBarConfig.mergedDevices || []).length > 0 && (
                      <button
                        type="button"
                        onClick={() => onChangeStatusBarConfig({ mergedDevices: [] })}
                        className="text-sky-300 hover:underline"
                      >
                        Unmerge All
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {COMPANION_DEVICES.map((dev) => {
                      const active = (statusBarConfig.mergedDevices || []).includes(dev.id);
                      return (
                        <button
                          key={dev.id}
                          type="button"
                          onClick={() => {
                            const cur = statusBarConfig.mergedDevices || [];
                            onChangeStatusBarConfig({
                              mergedDevices: active
                                ? cur.filter((x) => x !== dev.id)
                                : [...cur, dev.id],
                            });
                          }}
                          className={`px-2 py-1 rounded-lg border text-[10px] font-semibold truncate text-left ${
                            active
                              ? 'bg-emerald-400/20 border-emerald-300/60 text-emerald-100'
                              : 'bg-white/6 border-white/10 text-white/75 hover:bg-white/12'
                          }`}
                        >
                          {dev.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/8 text-[11.5px] cursor-pointer">
                  <span>Auto-Close Alerts on Hover Off</span>
                  <input
                    type="checkbox"
                    checked={statusBarConfig.autoCloseNotificationsOnHoverOff}
                    onChange={(e) =>
                      onChangeStatusBarConfig({
                        autoCloseNotificationsOnHoverOff: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-emerald-400"
                  />
                </label>
                <label className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/8 text-[11.5px] cursor-pointer">
                  <span>Left Floating Widget Bar</span>
                  <input
                    type="checkbox"
                    checked={statusBarConfig.showLeftWidgetBar}
                    onChange={(e) =>
                      onChangeStatusBarConfig({ showLeftWidgetBar: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-400"
                  />
                </label>
                <label className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/8 text-[11.5px] cursor-pointer">
                  <span>Right Invisible Gesture Section</span>
                  <input
                    type="checkbox"
                    checked={statusBarConfig.showRightGestureStrip}
                    onChange={(e) =>
                      onChangeStatusBarConfig({ showRightGestureStrip: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-400"
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: Unique OS + 20 Normal + 20 Live Anime Wallpapers + Shuffle */}
        {tab === 'wallpaper' && (
          <div className="space-y-3 py-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[13.5px] font-bold">
                <Sparkles className="w-4 h-4 text-emerald-300" />
                <span>OS &amp; Live Anime Wallpapers</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullSettings();
                }}
                className="text-[11.5px] font-semibold text-emerald-300 hover:underline"
              >
                Upload Local 4K...
              </button>
            </div>

            {/* Compact Shuffle Bar */}
            <div className="flex items-center justify-between gap-2 rounded-xl bg-white/8 border border-white/12 px-2.5 py-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white/85">
                <Shuffle className="w-3.5 h-3.5 text-emerald-300" />
                <span>Shuffle:</span>
              </div>
              <div className="flex items-center gap-1.5">
                <select
                  value={wallpaperShuffle.enabled ? wallpaperShuffle.intervalSec : 0}
                  onChange={(e) => {
                    const sec = Number(e.target.value) as WallpaperShuffleIntervalSec;
                    onChangeWallpaperShuffle?.({ enabled: sec > 0, intervalSec: sec });
                  }}
                  aria-label="Wallpaper shuffle interval"
                  className="rounded-lg bg-slate-900/80 border border-white/20 px-2 py-0.5 text-[11px] text-white"
                >
                  {WALLPAPER_SHUFFLE_INTERVALS.map((opt) => (
                    <option key={opt.sec} value={opt.sec}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {onShuffleWallpaperNow && (
                  <button
                    type="button"
                    onClick={onShuffleWallpaperNow}
                    className="px-2 py-0.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[10.5px] font-bold flex items-center gap-1"
                  >
                    <Shuffle className="w-3 h-3" />
                    <span>Next</span>
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1 flex-wrap">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'unique', label: 'Unique' },
                  { id: 'normal', label: '20 Normal' },
                  { id: 'live-anime', label: '20 Anime' },
                  { id: 'ambient', label: 'Ambient' },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setWallCat(c.id)}
                  className={`px-2 py-1 rounded-lg text-[10.5px] font-bold transition-colors ${
                    wallCat === c.id
                      ? 'bg-white text-slate-950'
                      : 'bg-white/10 text-white/80 hover:bg-white/18'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 max-h-[250px] overflow-y-auto soundbeats-scroll pr-0.5">
              {WALLPAPER_OPTIONS.filter(
                (w) => wallCat === 'all' || w.category === wallCat
              ).map((w) => {
                const active = wallpaperPreset === w.id;
                const tag =
                  w.category === 'unique'
                    ? 'Unique'
                    : w.category === 'normal'
                    ? 'Normal'
                    : w.category === 'live-anime'
                    ? 'Live Anime'
                    : 'Ambient';
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSelectWallpaper(w.id)}
                    className={`rounded-2xl overflow-hidden text-left border transition-colors ${
                      active
                        ? 'bg-emerald-400/20 border-emerald-300/70'
                        : 'bg-white/8 border-white/12 hover:bg-white/14'
                    }`}
                  >
                    <div className="relative h-14 w-full bg-slate-900">
                      {w.previewUrl ? (
                        <img
                          src={w.previewUrl}
                          alt={w.label}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-emerald-500/40 via-sky-500/35 to-indigo-600/40" />
                      )}
                      <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-black/55 text-[9px] font-mono text-emerald-200">
                        {tag}
                      </span>
                    </div>
                    <div className="p-2">
                      <div className="text-[12px] font-bold text-white truncate">{w.label}</div>
                      <div className="text-[10px] text-white/65 truncate mt-0.5">{w.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
