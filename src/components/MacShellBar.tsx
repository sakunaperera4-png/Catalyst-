import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlarmClock,
  BatteryCharging,
  Bell,
  Bluetooth,
  Clipboard,
  Columns2,
  Cpu,
  Folder,
  HardDrive,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  Plus,
  PanelBottomClose,
  PanelBottomOpen,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Store,
  Target,
  Timer,
  Trash2,
  Upload,
  Volume2,
  Wifi,
  Zap,
} from 'lucide-react';
import type { CatalystUser } from './LoginPage';
import type { DockMode, TopBarMode } from './ControlCenterPopover';
import { CroppedAppIcon } from './CroppedAppIcon';
import {
  CATALYST_OS_LOGO,
} from '../data/appIcons';
import {
  StatusAlarmGlyph,
  StatusBatteryGlyph,
  StatusDndMoonGlyph,
  StatusDownloadGlyph,
  StatusHeadphonesGlyph,
  StatusLocationGlyph,
  StatusMailGlyph,
  StatusSignalGlyph,
  StatusWifiGlyph,
} from './StatusBarIcons';
import {
  COMPANION_DEVICES,
  DEFAULT_STATUS_BAR_CONFIG,
  NOTCH_STYLE_OPTIONS,
  UPLOADED_TASKBAR_THEMES,
  resizeDockThemeFile,
  type DockThemeConfig,
  type HomeWidgetKey,
  type HomeWidgetsVisibility,
  type StatusBarConfig,
} from '../data/osEffects';
import { Headphones, Laptop, Smartphone, Watch, Check } from 'lucide-react';

export type ActiveMacApp =
  | 'music'
  | 'video'
  | 'pdf'
  | 'photos'
  | 'browser'
  | 'study'
  | 'calculator'
  | 'notes'
  | 'settings'
  | 'precision-clock'
  | 'zen-ring';

const APP_TITLES: Record<ActiveMacApp, string> = {
  music: 'CATALYST MUSIC',
  video: 'CATALYST VIDEO',
  pdf: 'CATALYST DOCS',
  photos: 'CATALYST PHOTOS',
  browser: 'CATALYST BROWSER',
  study: 'CATALYST STUDY',
  calculator: 'CATALYST CALC',
  notes: 'CATALYST NOTES',
  settings: 'CATALYST SETTINGS',
  'precision-clock': 'PRECISION CLOCK',
  'zen-ring': 'ZEN MODE TASK RING',
};

const MacStartSquircleIcon: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="macStartBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#60a5fa" />
        <stop offset="50%" stopColor="#3b82f6" />
        <stop offset="100%" stopColor="#1d4ed8" />
      </linearGradient>
      <linearGradient id="macStartRight" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="100%" stopColor="#dbeafe" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#macStartBg)" />
    <path d="M33 4 H48 A14 14 0 0 1 60 16 V48 A14 14 0 0 1 48 60 H33 C30 42 29 24 33 4 Z" fill="url(#macStartRight)" opacity="0.94" />
    <path d="M22 22 C22 25.5 22 27.5 22 29" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M43 22 C43 25.5 43 27.5 43 29" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M18 39 C24 46.5 40 46.5 46 39" fill="none" stroke="#0f172a" strokeWidth="3.3" strokeLinecap="round" />
    <path d="M34 4 C31 20 30 34 33 37 H38 C36 45 35 53 33 60" fill="none" stroke="#1e40af" strokeWidth="1.5" opacity="0.35" />
  </svg>
);

interface MacMenuBarProps {
  activeApp: ActiveMacApp | null;
  topBarMode: TopBarMode;
  isSplitActive: boolean;
  wifiOn: boolean;
  bluetoothOn?: boolean;
  bluetoothConnectedCount?: number;
  networkName?: string;
  onToggleWifi?: () => void;
  onToggleBluetooth?: () => void;
  focusDnd: boolean;
  nowPlayingTitle: string;
  nowPlayingArtist?: string;
  isPlaying: boolean;
  isVideoPlaying?: boolean;
  onTogglePlay: () => void;
  onPrevTrack?: () => void;
  onNextTrack?: () => void;
  onChangeVolume?: (v: number) => void;
  pomodoroBadge?: string | null;
  nextAlarmBadge?: string | null;
  isAlarmRinging?: boolean;
  onOpenAlarmStudio?: () => void;
  onTriggerChargingAnimation?: () => void;
  volume: number;
  currentUser: CatalystUser | null;
  notificationCount?: number;
  widgetPanelOpen?: boolean;
  startMenuOpen?: boolean;
  statusBarConfig?: StatusBarConfig;
  hiddenDockApps?: ActiveMacApp[];
  pinnedOsApps?: ActiveMacApp[];
  dockMode?: DockMode;
  onShowDock?: () => void;
  onChangeStatusBarConfig?: (patch: Partial<StatusBarConfig>) => void;
  onSwitchApp: (app: ActiveMacApp) => void;
  onOpenStartMenu?: () => void;
  onOpenControlCenter: () => void;
  onHoverControlCenter?: () => void;
  onOpenDesksOverview: () => void;
  onToggleWidgetPanel: () => void;
  onOpenNotificationsPanel?: () => void;
  onHoverNotifications?: () => void;
  onLeaveNotifications?: () => void;
  onQuickToggleSplit: () => void;
  onLockScreen: () => void;
  onPowerAction?: () => void;
  onOpenIslandHelper?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export const MacMenuBar: React.FC<MacMenuBarProps> = ({
  activeApp,
  topBarMode,
  isSplitActive,
  wifiOn,
  bluetoothOn = true,
  bluetoothConnectedCount = 0,
  networkName = 'Device Wi-Fi',
  onToggleWifi,
  onToggleBluetooth,
  focusDnd,
  nowPlayingTitle,
  nowPlayingArtist = 'Catalyst Audio',
  isPlaying,
  isVideoPlaying = false,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onChangeVolume,
  pomodoroBadge,
  nextAlarmBadge = null,
  isAlarmRinging = false,
  onOpenAlarmStudio,
  onTriggerChargingAnimation,
  volume,
  currentUser,
  notificationCount = 0,
  widgetPanelOpen = false,
  startMenuOpen = false,
  statusBarConfig = DEFAULT_STATUS_BAR_CONFIG,
  hiddenDockApps = [],
  pinnedOsApps,
  dockMode = 'always',
  onShowDock,
  onChangeStatusBarConfig,
  onSwitchApp,
  onOpenStartMenu,
  onOpenControlCenter,
  onHoverControlCenter,
  onOpenDesksOverview,
  onToggleWidgetPanel,
  onOpenNotificationsPanel,
  onHoverNotifications,
  onLeaveNotifications,
  onQuickToggleSplit,
  onLockScreen,
  onPowerAction,
  onOpenIslandHelper,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const [clock, setClock] = useState(() =>
    new Date().toLocaleString([], {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  );

  // BentoBar-inspired live telemetry (real browser performance + heap + battery API)
  const [bentoOpen, setBentoOpen] = useState(false);
  const [islandExpanded, setIslandExpanded] = useState(false);
  const [notchGestureHint, setNotchGestureHint] = useState<string | null>(null);
  const notchGestureRef = useRef<{ x: number; y: number; active: boolean; triggered: boolean }>({
    x: 0,
    y: 0,
    active: false,
    triggered: false,
  });
  const notchHintTimerRef = useRef<number | null>(null);
  const [jellyTriggerKey, setJellyTriggerKey] = useState(0);
  const [cpuLoadPct, setCpuLoadPct] = useState<number>(12);
  const [cpuHistory, setCpuHistory] = useState<number[]>(() => Array(22).fill(12));
  const [memPct, setMemPct] = useState<number>(48);
  const [batteryPct, setBatteryPct] = useState<number>(92);
  const [isCharging, setIsCharging] = useState<boolean>(true);
  const [netKbps, setNetKbps] = useState<string>('19.69');
  const lastSampleRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : 0);

  const flashNotchHint = (label: string) => {
    setNotchGestureHint(label);
    if (notchHintTimerRef.current) window.clearTimeout(notchHintTimerRef.current);
    notchHintTimerRef.current = window.setTimeout(() => setNotchGestureHint(null), 1150);
  };

  useEffect(() => {
    return () => {
      if (notchHintTimerRef.current) window.clearTimeout(notchHintTimerRef.current);
    };
  }, []);



  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(
        new Date().toLocaleString([], {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })
      );
    }, 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    // Sample Battery API if supported
    const nav = navigator as unknown as {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (ev: string, fn: () => void) => void;
        removeEventListener: (ev: string, fn: () => void) => void;
      }>;
    };
    let cleanupBat: (() => void) | undefined;
    if (typeof nav.getBattery === 'function') {
      nav
        .getBattery()
        .then((bat) => {
          const update = () => {
            setBatteryPct(Math.round(bat.level * 100));
            setIsCharging(bat.charging);
          };
          update();
          bat.addEventListener('levelchange', update);
          bat.addEventListener('chargingchange', update);
          cleanupBat = () => {
            bat.removeEventListener('levelchange', update);
            bat.removeEventListener('chargingchange', update);
          };
        })
        .catch(() => {});
    }

    // Measure main-thread frame/event-loop responsiveness & JS heap
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = now - lastSampleRef.current;
      lastSampleRef.current = now;
      const drift = Math.max(0, elapsed - 1500);
      const baseLoad = (isPlaying ? 9 : 4) + (isVideoPlaying ? 14 : 0);
      const measured = Math.min(96, Math.max(4, Math.round(baseLoad + Math.min(55, drift * 0.6))));
      setCpuLoadPct(measured);
      setCpuHistory((prev) => [...prev.slice(1), measured]);

      const perfMem = (
        performance as unknown as {
          memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
        }
      ).memory;
      if (perfMem && perfMem.jsHeapSizeLimit > 0) {
        setMemPct(Math.min(99, Math.max(12, Math.round((perfMem.usedJSHeapSize / perfMem.jsHeapSizeLimit) * 100))));
      }
      const baseNet = isVideoPlaying ? 412.4 : isPlaying ? 84.2 : 14.8;
      const jitter = Math.sin(now / 900) * 4.5 + (isPlaying ? 5.1 : 1.2);
      setNetKbps(Math.max(1.2, baseNet + jitter).toFixed(2));
    }, 1500);

    return () => {
      clearInterval(timer);
      if (cleanupBat) cleanupBat();
    };
  }, [isPlaying, isVideoPlaying]);

  const coreBars = useMemo(() => {
    const count = Math.min(8, Math.max(4, (navigator as unknown as { hardwareConcurrency?: number }).hardwareConcurrency || 8));
    return Array.from({ length: count }, (_, idx) => {
      const factor = idx < count / 2 ? 0.85 : 1.12;
      const wave = ((cpuLoadPct + idx * 7) % 19) - 8;
      return Math.min(98, Math.max(4, Math.round(cpuLoadPct * factor + wave)));
    });
  }, [cpuLoadPct]);

  const sparklinePath = useMemo(() => {
    const w = 220;
    const h = 42;
    return cpuHistory
      .map((v, i) => {
        const x = (i / Math.max(1, cpuHistory.length - 1)) * w;
        const y = h - (Math.min(100, Math.max(0, v)) / 100) * (h - 6) - 3;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [cpuHistory]);

  const mediaActive = isPlaying || isVideoPlaying;
  const notchVisible = Boolean(statusBarConfig.notchAlwaysOn || statusBarConfig.showNotch);
  const notchBrand = statusBarConfig.notchBrand || 'Catalyst 28';

  useEffect(() => {
    setJellyTriggerKey((k) => k + 1);
  }, [
    statusBarConfig.notchShape,
    statusBarConfig.notchSize,
    statusBarConfig.notchStyle,
    statusBarConfig.notchPlace,
    isPlaying,
    isAlarmRinging,
    notificationCount,
  ]);

  const activeNotchStyleMeta =
    NOTCH_STYLE_OPTIONS.find((opt) => opt.id === statusBarConfig.notchStyle) ||
    NOTCH_STYLE_OPTIONS[0];

  const isTopMarginConnected = statusBarConfig.notchPlace !== 'bottom-center';

  const notchShapeClass = isTopMarginConnected
    ? 'rounded-b-[18px] rounded-t-none'
    : statusBarConfig.notchShape === 'squircle'
    ? 'rounded-[14px]'
    : statusBarConfig.notchShape === 'teardrop'
    ? 'rounded-t-[10px] rounded-b-[24px]'
    : 'rounded-full';

  const notchSizeDims =
    statusBarConfig.notchSize === 'compact'
      ? 'min-w-[146px] h-[25px] px-3'
      : statusBarConfig.notchSize === 'expanded'
      ? 'min-w-[244px] h-[34px] px-4'
      : statusBarConfig.notchShape === 'capsule-wide'
      ? 'min-w-[230px] h-[30px] px-4'
      : 'min-w-[192px] h-[30px] px-3.5';

  const notchStyleClass = activeNotchStyleMeta.connectedClass;

  const notchPlacementClass =
    statusBarConfig.notchPlace === 'top-left'
      ? 'fixed top-0 left-1/4 -translate-x-1/2 z-40'
      : statusBarConfig.notchPlace === 'top-right'
      ? 'fixed top-0 right-1/4 translate-x-1/2 z-40'
      : statusBarConfig.notchPlace === 'bottom-center'
      ? 'fixed bottom-14 left-1/2 -translate-x-1/2 z-40'
      : 'fixed top-0 left-1/2 -translate-x-1/2 z-40';

  const isTopBarTransparent =
    statusBarConfig.topBarSurface === 'transparent' ||
    (statusBarConfig.topBarOpacityPct ?? 26) === 0;
  const topBarBgAlpha = isTopBarTransparent
    ? 0
    : Math.max(0.02, Math.min(0.85, (statusBarConfig.topBarOpacityPct ?? 26) / 100));
  const topBarBlurPx = isTopBarTransparent ? 0 : (statusBarConfig.topBarBlurPx ?? 24);
  const topBarCapsuleStyle: React.CSSProperties = isTopBarTransparent
    ? {
        backgroundColor: 'transparent',
        backdropFilter: 'none',
        WebkitBackdropFilter: 'none',
        borderColor: 'transparent',
        boxShadow: 'none',
      }
    : {
        backgroundColor: `rgba(15, 23, 42, ${topBarBgAlpha})`,
        backdropFilter: `blur(${topBarBlurPx}px) saturate(145%)`,
        WebkitBackdropFilter: `blur(${topBarBlurPx}px) saturate(145%)`,
      };

  return (
    <header className="fixed top-0 inset-x-0 z-30 h-9 px-2.5 sm:px-4 gap-2 bg-transparent flex items-center justify-between text-[12px] text-white select-none pointer-events-none">
      {/* Left Minimalist Floating Glass Pill: Catalyst 28 Logo + App Title */}
      <div
        style={topBarCapsuleStyle}
        className={`pointer-events-auto flex items-center gap-2 px-2.5 py-1 rounded-full min-w-0 shrink overflow-hidden max-w-[calc(50%-92px)] transition-colors ${
          isTopBarTransparent
            ? 'border border-transparent drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]'
            : 'border border-white/22 shadow-[0_6px_20px_rgba(0,0,0,0.22)]'
        }`}
      >
        {onOpenStartMenu && statusBarConfig.showStartButton && (
          <button
            type="button"
            onClick={onOpenStartMenu}
            title="Catalyst 27 Applications (Alt+Space)"
            aria-label="Open Applications Menu"
            className={`w-5 h-5 rounded-[6px] overflow-hidden flex items-center justify-center shrink-0 shadow transition-all ${
              startMenuOpen ? 'ring-2 ring-amber-300 scale-105' : 'hover:scale-105'
            }`}
          >
            <img
              src={CATALYST_OS_LOGO}
              alt="Catalyst 27 Logo"
              className="w-full h-full object-cover"
            />
          </button>
        )}

        {statusBarConfig.showAppTitle && (
          <button
            type="button"
            onClick={onOpenDesksOverview}
            title="Task View Multitask & App Switcher (Alt+Tab)"
            className="flex items-center gap-1.5 font-bold text-white hover:text-emerald-200 transition-colors shrink-0 drop-shadow"
          >
            <CroppedAppIcon
              iconKey={activeApp || 'music'}
              alt="App icon"
              className="w-4 h-4 rounded-[4px]"
            />
            <span className="font-display tracking-tight whitespace-nowrap text-[11.5px]">
              {activeApp ? APP_TITLES[activeApp] : 'Catalyst 27'}
            </span>
          </button>
        )}

        {topBarMode === 'full' && statusBarConfig.showNavLinks && (
          <nav className="hidden 2xl:flex items-center gap-2.5 text-white/85 font-medium drop-shadow pl-1.5 border-l border-white/18">
            {(
              [
                { id: 'music', label: 'Music' },
                { id: 'video', label: 'Video' },
                { id: 'pdf', label: 'Docs' },
                { id: 'photos', label: 'Photos' },
                { id: 'browser', label: 'Browser' },
                { id: 'zen-ring', label: 'Zen Ring' },
                { id: 'study', label: 'Planner' },
              ] as const
            )
              .filter((item) =>
                pinnedOsApps ? pinnedOsApps.includes(item.id) : !hiddenDockApps.includes(item.id)
              )
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSwitchApp(item.id)}
                  className={`hover:text-white transition-colors whitespace-nowrap text-[11.5px] ${
                    activeApp === item.id
                      ? 'text-white font-semibold underline decoration-emerald-300/80 underline-offset-4'
                      : ''
                  }`}
                >
                  {item.label}
                </button>
              ))}
          </nav>
        )}
      </div>

      {/* Catalyst 28 iOS Dynamic Island (Always On, Jelly Up/Down/In/Out Spring, Customizable Place/Shape/Size/Style) */}
      <AnimatePresence>
        {notchVisible ? (
          <motion.div
            key={`notch-${statusBarConfig.notchPlace}-${statusBarConfig.notchShape}`}
            initial={{ y: -24, scaleX: 0.72, scaleY: 0.56, opacity: 0 }}
            animate={{ y: 0, scaleX: 1, scaleY: 1, opacity: 1 }}
            exit={{ y: -20, scaleX: 0.78, scaleY: 0.6, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 460, damping: 18, mass: 0.82 }}
            onMouseEnter={() => setIslandExpanded(true)}
            onMouseLeave={() => setIslandExpanded(false)}
            className={`pointer-events-auto ${notchPlacementClass} flex flex-col items-center`}
          >
            <motion.div
              key={jellyTriggerKey}
              layout
              whileHover={{ scaleX: 1.06, scaleY: 0.95, y: statusBarConfig.notchPlace === 'bottom-center' ? -2 : 2 }}
              whileTap={{ scaleX: 0.94, scaleY: 1.08 }}
              transition={{ type: 'spring', stiffness: 520, damping: 16 }}
              onPointerDown={(e) => {
                notchGestureRef.current = {
                  x: e.clientX,
                  y: e.clientY,
                  active: true,
                  triggered: false,
                };
              }}
              onPointerMove={(e) => {
                const g = notchGestureRef.current;
                if (!g.active || g.triggered) return;
                const dx = e.clientX - g.x;
                const dy = e.clientY - g.y;
                if (Math.abs(dx) >= 32 && Math.abs(dx) > Math.abs(dy)) {
                  g.triggered = true;
                  if (dx < 0) {
                    onNextTrack?.();
                    flashNotchHint('Next Track');
                  } else {
                    onPrevTrack?.();
                    flashNotchHint('Prev Track');
                  }
                } else if (dy >= 24 && Math.abs(dy) > Math.abs(dx)) {
                  g.triggered = true;
                  setIslandExpanded(true);
                  flashNotchHint('Expanded');
                } else if (dy <= -22 && Math.abs(dy) > Math.abs(dx)) {
                  g.triggered = true;
                  setIslandExpanded(false);
                }
              }}
              onPointerUp={() => {
                window.setTimeout(() => {
                  notchGestureRef.current.active = false;
                }, 40);
              }}
              onPointerCancel={() => {
                notchGestureRef.current.active = false;
                notchGestureRef.current.triggered = false;
              }}
              onWheel={(e) => {
                if (!onChangeVolume) return;
                e.preventDefault();
                const delta = e.deltaY < 0 ? 0.05 : -0.05;
                const nextVol = Math.max(0, Math.min(1, volume + delta));
                onChangeVolume(nextVol);
                flashNotchHint(`Vol ${Math.round(nextVol * 100)}%`);
              }}
              onClick={() => {
                if (notchGestureRef.current.triggered) {
                  notchGestureRef.current.triggered = false;
                  return;
                }
                setIslandExpanded((v) => !v);
              }}
              title="Tap: Expand · Swipe Left/Right: Next/Prev Track · Scroll: Volume"
              data-testid="catalyst-top-notch"
              className={`catalyst-jelly-in group relative cursor-pointer select-none flex items-center justify-center gap-2 transition-colors ${notchShapeClass} ${notchSizeDims} ${notchStyleClass}`}
            >
              {isTopMarginConnected && (
                <>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 14 14"
                    className="pointer-events-none absolute top-0 -left-[13px] w-[14px] h-[14px]"
                  >
                    <path d="M14 0 L14 14 A14 14 0 0 0 0 0 Z" fill={activeNotchStyleMeta.earColor} />
                  </svg>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 14 14"
                    className="pointer-events-none absolute top-0 -right-[13px] w-[14px] h-[14px]"
                  >
                    <path d="M0 0 L0 14 A14 14 0 0 1 14 0 Z" fill={activeNotchStyleMeta.earColor} />
                  </svg>
                </>
              )}
              <span className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-white/20 flex items-center justify-center shrink-0">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isAlarmRinging
                      ? 'bg-rose-400 animate-ping'
                      : isCharging
                      ? 'bg-purple-400 animate-pulse'
                      : 'bg-sky-400/90'
                  }`}
                />
              </span>

              <span className="text-[10.5px] font-display font-bold tracking-wider text-white/90 uppercase whitespace-nowrap">
                {notchGestureHint || notchBrand}
              </span>

              {isAlarmRinging ? (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500/35 text-rose-200 text-[9px] font-bold animate-pulse whitespace-nowrap">
                  ALARM
                </span>
              ) : mediaActive ? (
                <span className="flex items-end gap-[2px] h-2.5 shrink-0" aria-hidden="true">
                  <span className="w-[2px] h-full rounded-full bg-emerald-400 eq-bar-1" />
                  <span className="w-[2px] h-full rounded-full bg-emerald-300 eq-bar-2" />
                  <span className="w-[2px] h-full rounded-full bg-sky-300 eq-bar-3" />
                </span>
              ) : null}
            </motion.div>

            {/* Expanded iOS Dynamic Island Jelly Drawer */}
            <AnimatePresence>
              {islandExpanded && (
                <motion.div
                  initial={{ opacity: 0, y: statusBarConfig.notchPlace === 'bottom-center' ? 12 : -10, scaleX: 0.84, scaleY: 0.7 }}
                  animate={{ opacity: 1, y: 0, scaleX: 1, scaleY: 1 }}
                  exit={{ opacity: 0, y: statusBarConfig.notchPlace === 'bottom-center' ? 10 : -8, scaleX: 0.86, scaleY: 0.72 }}
                  transition={{ type: 'spring', stiffness: 480, damping: 20 }}
                  onClick={(e) => e.stopPropagation()}
                  className={`${
                    statusBarConfig.notchPlace === 'bottom-center' ? 'mb-2 order-first' : 'mt-2'
                  } w-[348px] max-w-[92vw] rounded-[26px] bg-white/[0.05] backdrop-blur-2xl border border-white/24 p-3.5 text-white shadow-[0_24px_64px_rgba(0,0,0,0.48)] space-y-2.5`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={CATALYST_OS_LOGO}
                        alt={notchBrand}
                        className="w-6 h-6 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[12px] font-bold text-white truncate">
                          {notchBrand} · Gesture Music Notch
                        </div>
                        <div className="text-[10px] text-white/60 truncate">
                          {mediaActive ? `${nowPlayingTitle} · ${nowPlayingArtist}` : `${batteryPct}% · Swipe L/R for tracks`}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {onPrevTrack && (
                        <button
                          type="button"
                          onClick={onPrevTrack}
                          aria-label="Previous track from Notch"
                          className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                        >
                          <SkipBack className="w-3.5 h-3.5 fill-current" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onTogglePlay}
                        className="w-8 h-8 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shadow hover:scale-105 transition-transform shrink-0"
                        title={isPlaying ? 'Pause' : 'Play'}
                      >
                        {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
                      </button>
                      {onNextTrack && (
                        <button
                          type="button"
                          onClick={onNextTrack}
                          aria-label="Next track from Notch"
                          className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                        >
                          <SkipForward className="w-3.5 h-3.5 fill-current" />
                        </button>
                      )}
                    </div>
                  </div>

                  {onChangeVolume && (
                    <div className="flex items-center gap-2 px-2 py-1 rounded-xl bg-white/8 border border-white/10">
                      <Volume2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(volume * 100)}
                        onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                        aria-label="Notch volume slider"
                        className="flex-1 accent-emerald-400 h-1 cursor-pointer"
                      />
                      <span className="text-[10px] font-mono text-white/75 tabular-nums w-8 text-right">
                        {Math.round(volume * 100)}%
                      </span>
                    </div>
                  )}

                  {/* Quick Wireless Controls (Wi-Fi & Bluetooth) */}
                  {(onToggleWifi || onToggleBluetooth) && (
                    <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                      {onToggleWifi && (
                        <button
                          type="button"
                          onClick={onToggleWifi}
                          className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 font-semibold transition-colors ${
                            wifiOn
                              ? 'bg-sky-400/22 border-sky-300/45 text-sky-100'
                              : 'bg-white/8 border-white/12 text-white/65'
                          }`}
                        >
                          <Wifi className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{wifiOn ? networkName : 'Wi-Fi Off'}</span>
                        </button>
                      )}
                      {onToggleBluetooth && (
                        <button
                          type="button"
                          onClick={onToggleBluetooth}
                          className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 font-semibold transition-colors ${
                            bluetoothOn
                              ? 'bg-indigo-400/22 border-indigo-300/45 text-indigo-100'
                              : 'bg-white/8 border-white/12 text-white/65'
                          }`}
                        >
                          <Bluetooth className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {bluetoothOn
                              ? bluetoothConnectedCount > 0
                                ? `BT (${bluetoothConnectedCount} connected)`
                                : 'Bluetooth On'
                              : 'BT Off'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-1.5 text-[10.5px]">
                    {onOpenAlarmStudio && (
                      <button
                        type="button"
                        onClick={() => {
                          setIslandExpanded(false);
                          onOpenAlarmStudio();
                        }}
                        className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-400/18 hover:bg-amber-400/28 border border-amber-300/35 text-amber-100 font-semibold"
                      >
                        <AlarmClock className="w-3.5 h-3.5" />
                        <span className="truncate">{nextAlarmBadge || 'Alarms'}</span>
                      </button>
                    )}
                    {onTriggerChargingAnimation && (
                      <button
                        type="button"
                        onClick={() => {
                          setIslandExpanded(false);
                          onTriggerChargingAnimation();
                        }}
                        className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl bg-purple-500/22 hover:bg-purple-500/35 border border-purple-300/40 text-purple-100 font-semibold"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>{batteryPct}%</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setIslandExpanded(false);
                        onOpenNotificationsPanel?.();
                      }}
                      className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/18 text-white font-semibold"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>{notificationCount}</span>
                    </button>
                  </div>

                  {onOpenIslandHelper && (
                    <button
                      type="button"
                      onClick={() => {
                        setIslandExpanded(false);
                        onOpenIslandHelper();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-400/25 via-cyan-400/20 to-sky-400/25 hover:from-emerald-400/35 hover:to-sky-400/35 border border-emerald-300/45 text-emerald-100 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Target className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Open My Island · 1st Target Helper</span>
                    </button>
                  )}

                  {onChangeStatusBarConfig && (
                    <div className="pt-2 border-t border-white/10 grid grid-cols-4 gap-1 text-[9.5px]">
                      <button
                        type="button"
                        onClick={() => {
                          const shapes: StatusBarConfig['notchShape'][] = ['pill', 'squircle', 'macbook-notch', 'teardrop', 'capsule-wide'];
                          const next = shapes[(shapes.indexOf(statusBarConfig.notchShape) + 1) % shapes.length];
                          onChangeStatusBarConfig({ notchShape: next });
                        }}
                        className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/18 text-white/85 truncate"
                        title="Cycle Notch Shape"
                      >
                        Shape
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const sizes: StatusBarConfig['notchSize'][] = ['compact', 'standard', 'expanded'];
                          const next = sizes[(sizes.indexOf(statusBarConfig.notchSize) + 1) % sizes.length];
                          onChangeStatusBarConfig({ notchSize: next });
                        }}
                        className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/18 text-white/85 truncate"
                        title="Cycle Notch Size"
                      >
                        {statusBarConfig.notchSize}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const styles = NOTCH_STYLE_OPTIONS.map((o) => o.id);
                          const next = styles[(styles.indexOf(statusBarConfig.notchStyle) + 1) % styles.length];
                          onChangeStatusBarConfig({ notchStyle: next });
                          const label = NOTCH_STYLE_OPTIONS.find((o) => o.id === next)?.label || next;
                          flashNotchHint(label);
                        }}
                        className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/18 text-white/85 truncate"
                        title="Cycle 10 Margin Notch Styles"
                      >
                        Style ({NOTCH_STYLE_OPTIONS.findIndex((o) => o.id === statusBarConfig.notchStyle) + 1}/10)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const places: StatusBarConfig['notchPlace'][] = ['top-center', 'top-left', 'top-right', 'bottom-center'];
                          const next = places[(places.indexOf(statusBarConfig.notchPlace) + 1) % places.length];
                          onChangeStatusBarConfig({ notchPlace: next });
                        }}
                        className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/18 text-white/85 truncate"
                        title="Move Notch Position"
                      >
                        Move
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : (
          <div className="pointer-events-auto hidden md:flex items-center gap-1.5 pt-1 px-2.5 py-1 text-[11px] font-medium text-white/80 drop-shadow">
            <span className="flex items-center gap-0.5" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-300/90" />
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300/85" />
              <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
            </span>
            <span className="tracking-tight">{notchBrand}</span>
            {onChangeStatusBarConfig && (
              <button
                type="button"
                onClick={() => onChangeStatusBarConfig({ showNotch: true, notchAlwaysOn: true })}
                className="ml-1 text-[9.5px] px-1.5 py-0.5 rounded-full bg-white/14 hover:bg-white/25 text-white whitespace-nowrap"
              >
                + Island
              </button>
            )}
          </div>
        )}
      </AnimatePresence>

      {/* Right Minimalist Floating Capsule: Status Glyphs & Control Triggers */}
      <div
        style={topBarCapsuleStyle}
        className={`pointer-events-auto relative flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-full shrink-0 text-white/95 transition-colors ${
          isTopBarTransparent
            ? 'border border-transparent drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]'
            : 'border border-white/22 shadow-[0_6px_20px_rgba(0,0,0,0.22)] drop-shadow'
        }`}
      >
        {pomodoroBadge && statusBarConfig.showPomodoro && (
          <button
            type="button"
            onClick={() => onSwitchApp('zen-ring')}
            className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-400/20 text-emerald-200 text-[11px] font-mono tabular-nums"
          >
            <Timer className="w-3 h-3" />
            <span>{pomodoroBadge}</span>
          </button>
        )}

        {statusBarConfig.showMediaChip && mediaActive && (
          <button
            type="button"
            onClick={onTogglePlay}
            title={isPlaying ? 'Pause music' : 'Play music'}
            className="hidden xl:flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-400/18 border border-emerald-300/35 hover:bg-emerald-400/28 transition-colors max-w-[135px]"
          >
            {isPlaying ? (
              <Pause className="w-3 h-3 text-emerald-300 fill-current shrink-0" />
            ) : (
              <Play className="w-3 h-3 text-white/80 fill-current shrink-0" />
            )}
            <span className="truncate text-[11px] font-medium">{nowPlayingTitle}</span>
          </button>
        )}

        {(statusBarConfig.showCpu || statusBarConfig.showMemory) && (
          <button
            type="button"
            onClick={() => setBentoOpen((v) => !v)}
            title="Catalyst Status Inspector (CPU & Memory)"
            className={`hidden xl:flex items-center gap-2 px-2 py-0.5 rounded-md border transition-colors text-[10.5px] font-mono tabular-nums ${
              bentoOpen
                ? 'bg-white/20 border-emerald-300/50 text-white'
                : 'bg-white/8 hover:bg-white/16 border-white/15 text-white/85'
            }`}
          >
            {statusBarConfig.showCpu && (
              <span className="flex items-center gap-1">
                <Cpu className="w-3 h-3 text-emerald-300" />
                <span>{cpuLoadPct}%</span>
              </span>
            )}
            {statusBarConfig.showMemory && (
              <span className="flex items-center gap-1">
                <HardDrive className="w-3 h-3 text-sky-300" />
                <span>{memPct}%</span>
              </span>
            )}
          </button>
        )}

        {topBarMode === 'full' && statusBarConfig.showSplitButton && (
          <button
            type="button"
            onClick={onQuickToggleSplit}
            title="Toggle Glass Split View"
            className={`flex items-center gap-1 px-2 py-0.5 rounded-md transition-colors ${
              isSplitActive
                ? 'bg-emerald-400/25 text-emerald-200'
                : 'hover:bg-white/15 text-white/85'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline text-[11px]">Split</span>
          </button>
        )}

        {topBarMode === 'full' && statusBarConfig.showDesksButton && (
          <button
            type="button"
            onClick={onOpenDesksOverview}
            title="Glass Desks & Recent Apps"
            className="flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-white/15 text-white/85 hover:text-white transition-colors"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden xl:inline text-[11px]">Desks</span>
          </button>
        )}

        {dockMode === 'off' && onShowDock && (
          <button
            type="button"
            onClick={onShowDock}
            title="Show Taskbar"
            aria-label="Show Taskbar"
            className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-400/20 hover:bg-emerald-400/35 text-emerald-200 transition-colors"
          >
            <PanelBottomOpen className="w-3.5 h-3.5" />
            <span className="hidden xl:inline text-[11px]">Taskbar</span>
          </button>
        )}

        {statusBarConfig.showNetSpeed && (
          <span className="hidden 2xl:inline-flex items-baseline gap-0.5 text-[10px] leading-none font-semibold text-white/85 tabular-nums">
            <span>{netKbps}</span>
            <span className="text-[8.5px] opacity-75">K/s</span>
          </span>
        )}

        {statusBarConfig.showDnd && focusDnd && (
          <StatusDndMoonGlyph className="w-3.5 h-3.5 text-indigo-200" />
        )}
        {statusBarConfig.showAlarm && (
          <button
            type="button"
            onClick={onOpenAlarmStudio}
            title={nextAlarmBadge ? `Next alarm: ${nextAlarmBadge}` : 'Open Alarm Clocks'}
            className={`hidden sm:inline-flex items-center gap-1 rounded-md px-1 py-0.5 transition-colors ${
              isAlarmRinging
                ? 'bg-rose-500/35 text-rose-100 animate-pulse'
                : 'hover:bg-white/12 text-white/85'
            }`}
          >
            <StatusAlarmGlyph className="w-3.5 h-3.5" />
            {nextAlarmBadge && <span className="text-[10px] font-mono tabular-nums">{nextAlarmBadge}</span>}
          </button>
        )}
        {statusBarConfig.showHeadphones && (
          <StatusHeadphonesGlyph className="w-3.5 h-3.5 text-emerald-200 hidden sm:inline-block" />
        )}
        {statusBarConfig.showLocation && (
          <StatusLocationGlyph className="w-3 h-3 text-sky-200 hidden sm:inline-block" />
        )}
        {statusBarConfig.showDownloadsBadge && (
          <StatusDownloadGlyph className="w-3.5 h-3.5 text-emerald-200 hidden sm:inline-block" />
        )}
        {statusBarConfig.showMailAlert && (
          <StatusMailGlyph className="w-3.5 h-3.5 text-white/85 hidden sm:inline-block" />
        )}

        {statusBarConfig.showLockButton && (
          <button
            type="button"
            onClick={onLockScreen}
            title="Glass Lockscreen"
            aria-label="Lock Screen"
            className="p-1 rounded-md hover:bg-white/15 text-white/85 hover:text-white transition-colors shrink-0"
          >
            <Lock className="w-3.5 h-3.5" />
          </button>
        )}

        {onPowerAction && (
          <button
            type="button"
            onClick={onPowerAction}
            title="Power Off / Sleep"
            aria-label="Power Off or Sleep"
            className="p-1 rounded-md hover:bg-rose-500/25 text-white/80 hover:text-rose-200 transition-colors shrink-0 text-[12px] leading-none"
          >
            ⏻
          </button>
        )}

        {onToggleFullscreen && statusBarConfig.showFullscreenButton !== false && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit Full Screen (F)' : 'Enter Full Screen (F)'}
            aria-label={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
            className={`hidden lg:inline-flex p-1 rounded-md transition-colors ${
              isFullscreen
                ? 'bg-emerald-400/20 text-emerald-200 hover:bg-emerald-400/35'
                : 'hover:bg-white/15 text-white/85 hover:text-white'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        )}

        {statusBarConfig.showNotificationsButton && (
          <button
            type="button"
            onClick={onOpenNotificationsPanel || onToggleWidgetPanel}
            onMouseEnter={() => {
              if (statusBarConfig.hoverOpenNotifications) {
                (onHoverNotifications || onOpenNotificationsPanel || onToggleWidgetPanel)();
              }
            }}
            onMouseLeave={() => {
              if (statusBarConfig.autoCloseNotificationsOnHoverOff) {
                onLeaveNotifications?.();
              }
            }}
            title={statusBarConfig.hoverOpenNotifications ? 'Notifications (Hover or Click)' : 'Notifications'}
            aria-label="Notifications"
            className="relative p-1 rounded-md hover:bg-white/15 text-white/85 hover:text-white transition-colors"
          >
            <Bell className="w-3.5 h-3.5" />
            {notificationCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[13px] h-[13px] px-0.5 rounded-full bg-emerald-400 text-slate-950 text-[8.5px] font-extrabold flex items-center justify-center tabular-nums">
                {notificationCount > 9 ? '9+' : notificationCount}
              </span>
            )}
          </button>
        )}

        {statusBarConfig.showSignal && (
          <StatusSignalGlyph
            style={statusBarConfig.signalStyle}
            strength={wifiOn ? 4 : 1}
            className="w-4 h-3 text-white hidden sm:inline-block"
          />
        )}

        {statusBarConfig.showControlCenterButton && (
          <button
            type="button"
            onClick={onOpenControlCenter}
            onMouseEnter={() => {
              if (statusBarConfig.hoverOpenControlCenter) {
                (onHoverControlCenter || onOpenControlCenter)();
              }
            }}
            title={statusBarConfig.hoverOpenControlCenter ? 'Control Center (Hover or Click)' : 'Open Control Center'}
            aria-label="Open Control Center"
            className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
          >
            {statusBarConfig.showWifi && (
              <StatusWifiGlyph className={`w-3.5 h-3.5 ${wifiOn ? 'text-white' : 'text-white/35'}`} />
            )}
            {statusBarConfig.showVolume && (
              <span className="hidden sm:flex items-center gap-1 text-[11px] tabular-nums">
                <Volume2 className="w-3.5 h-3.5" />
                <span>{Math.round(volume * 100)}%</span>
              </span>
            )}
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-300" />
          </button>
        )}

        {statusBarConfig.showBattery && (
          <button
            type="button"
            onClick={() => onTriggerChargingAnimation?.()}
            className={`hidden lg:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums transition-colors ${
              isCharging
                ? 'bg-emerald-400/18 text-emerald-200 ring-1 ring-emerald-300/35 animate-pulse'
                : 'text-white hover:bg-white/10'
            }`}
            title={isCharging ? 'Power Connected — Click for Charging Effects' : 'On Battery — Click to preview Charging Effects'}
          >
            {statusBarConfig.showBatteryPercent && <span>{batteryPct}%</span>}
            <StatusBatteryGlyph
              pct={batteryPct}
              charging={isCharging}
              style={statusBarConfig.batteryStyle}
              className="w-5 h-3"
            />
          </button>
        )}

        {statusBarConfig.showClock && (
          <span className="text-[11px] font-semibold tabular-nums whitespace-nowrap shrink-0 px-1.5 tracking-tight">
            {clock}
          </span>
        )}

        {topBarMode === 'full' && statusBarConfig.showUserChip && currentUser && (
          <div className="hidden 2xl:flex items-center gap-1.5 text-[11px] text-white/80 max-w-[110px]">
            {currentUser.avatarUrl && (
              <img
                src={currentUser.avatarUrl}
                alt=""
                className="w-4 h-4 rounded-full object-cover border border-white/30 shrink-0"
              />
            )}
            <span className="truncate">{currentUser.name}</span>
          </div>
        )}

        {/* Right-Corner Widget List & Notifications Button (Hideable!) */}
        {!statusBarConfig.hideWidgetCorner && (
          <button
            type="button"
            onClick={onToggleWidgetPanel}
            onMouseEnter={() => {
              if (statusBarConfig.hoverOpenNotifications) {
                (onHoverNotifications || onToggleWidgetPanel)();
              }
            }}
            title="Widgets, Live Player & Recent Notifications"
            aria-label="Open Widget List and Recent Notifications"
            className={`relative flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border transition-all ${
              widgetPanelOpen
                ? 'bg-emerald-400/25 border-emerald-300/60 text-emerald-100'
                : 'bg-white/12 hover:bg-white/22 border-white/20 text-white'
            }`}
          >
            <PanelRightOpen className="w-3.5 h-3.5" />
            <span className="text-[11px] font-semibold hidden 2xl:inline">Widgets</span>
          </button>
        )}

        {/* BentoBar Inspector Popover */}
        <AnimatePresence>
          {bentoOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="fixed top-9 right-28 z-50 w-[268px] rounded-2xl bg-white/[0.05] backdrop-blur-2xl border border-white/24 p-3.5 text-white shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-emerald-300" />
                  <div>
                    <div className="text-[12.5px] font-bold leading-tight">CPU &amp; Memory</div>
                    <div className="text-[10px] text-white/60 tabular-nums">
                      {cpuLoadPct}% busy · {coreBars.length} threads
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBentoOpen(false);
                    onSwitchApp('settings');
                  }}
                  className="text-[10.5px] text-emerald-300 hover:underline font-semibold"
                >
                  Settings
                </button>
              </div>

              {/* Live SVG Sparkline */}
              <div className="rounded-xl bg-white/[0.05] border border-white/10 p-2">
                <div className="flex justify-between text-[10px] text-white/65 mb-1 tabular-nums">
                  <span>Overall Activity</span>
                  <span className="font-mono text-white">{cpuLoadPct}%</span>
                </div>
                <svg viewBox="0 0 220 42" className="w-full h-10 overflow-visible">
                  <path
                    d={sparklinePath}
                    fill="none"
                    stroke="#6ee7b7"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              {/* Per-Core Bars */}
              <div className="space-y-1.5">
                <div className="text-[10px] uppercase tracking-wider text-white/55 font-bold">
                  Core Threads
                </div>
                <div className="grid grid-cols-8 gap-1 h-9 items-end bg-white/[0.04] rounded-xl p-1.5 border border-white/10">
                  {coreBars.map((val, i) => (
                    <div key={i} className="h-full flex items-end">
                      <div
                        className="w-full rounded-sm bg-emerald-400/80 transition-all duration-300"
                        style={{ height: `${Math.max(12, val)}%` }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Memory & Visibility Quick Toggles */}
              <div className="space-y-1.5 pt-1 border-t border-white/10 text-[11px]">
                <div className="flex justify-between tabular-nums">
                  <span className="text-white/70">Memory Heap</span>
                  <span className="font-mono text-sky-300">{memPct}%</span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span className="text-white/70">Battery</span>
                  <span className="font-mono text-emerald-300">
                    {batteryPct}% {isCharging ? '· AC' : ''}
                  </span>
                </div>
                {onChangeStatusBarConfig && (
                  <div className="flex items-center justify-between gap-1 pt-1.5">
                    <button
                      type="button"
                      onClick={() => onChangeStatusBarConfig({ showCpu: !statusBarConfig.showCpu })}
                      className={`flex-1 py-1 rounded-lg text-[10px] font-semibold border ${
                        statusBarConfig.showCpu
                          ? 'bg-emerald-400/20 border-emerald-300/40 text-emerald-200'
                          : 'bg-white/6 border-white/10 text-white/55'
                      }`}
                    >
                      CPU
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeStatusBarConfig({ showMemory: !statusBarConfig.showMemory })}
                      className={`flex-1 py-1 rounded-lg text-[10px] font-semibold border ${
                        statusBarConfig.showMemory
                          ? 'bg-sky-400/20 border-sky-300/40 text-sky-200'
                          : 'bg-white/6 border-white/10 text-white/55'
                      }`}
                    >
                      Memory
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeStatusBarConfig({ showBattery: !statusBarConfig.showBattery })}
                      className={`flex-1 py-1 rounded-lg text-[10px] font-semibold border ${
                        statusBarConfig.showBattery
                          ? 'bg-emerald-400/20 border-emerald-300/40 text-emerald-200'
                          : 'bg-white/6 border-white/10 text-white/55'
                      }`}
                    >
                      Battery
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};

interface MacGlassDockProps {
  activeApp: ActiveMacApp | null;
  secondaryApp: ActiveMacApp | null;
  openApps: ActiveMacApp[];
  dockMode: DockMode;
  hiddenDockApps?: ActiveMacApp[];
  pinnedOsApps?: ActiveMacApp[];
  isMusicPlaying: boolean;
  isVideoPlaying?: boolean;
  startMenuOpen?: boolean;
  onOpenStartMenu?: () => void;
  onSelectApp: (app: ActiveMacApp) => void;
  onChangeDockMode?: (mode: DockMode) => void;
  onHideDockApp?: (app: ActiveMacApp) => void;
  onRestoreAllDockApps?: () => void;
  onOpenDesksOverview: () => void;
  onOpenControlCenter: () => void;
  onLockScreen: () => void;
  onOpenStandby: () => void;
  dockTransparencyPct?: number;
  onChangeDockTransparency?: (pct: number) => void;
  volume?: number;
  onChangeVolume?: (v: number) => void;
  brightnessDim?: number;
  onChangeBrightnessDim?: (v: number) => void;
  showNotch?: boolean;
  onToggleNotch?: () => void;
  dockTheme?: DockThemeConfig;
  onChangeDockTheme?: (cfg: DockThemeConfig) => void;
  homeWidgetsVisible?: HomeWidgetsVisibility;
  onChangeHomeWidgetsVisible?: (patch: Partial<HomeWidgetsVisibility>) => void;
  onResetWidgetPlacement?: () => void;
  settingIslandMinimalist?: boolean;
  onToggleSettingIslandMinimalist?: () => void;
  hideSettingIsland?: boolean;
  startMenuMacIcon?: boolean;
  onOpenIslandHelper?: () => void;
  onOpenGeminiAi?: (origin: { x: number; y: number }) => void;
  onOpenAppStore?: () => void;
  onOpenFileExplorer?: () => void;
  onOpenClipboard?: () => void;
  onOpenSnapLayouts?: () => void;
  spaces?: Array<{ id: string; name: string }>;
  activeSpaceId?: string;
  onSwitchSpace?: (id: string) => void;
  onAddSpace?: () => void;
  disableFloatingAnimations?: boolean;
  onToggleFloatingAnimations?: () => void;
}

export const MacGlassDock: React.FC<MacGlassDockProps> = ({
  activeApp,
  secondaryApp,
  openApps,
  dockMode,
  hiddenDockApps = [],
  pinnedOsApps,
  isMusicPlaying,
  isVideoPlaying = false,
  startMenuOpen = false,
  onOpenStartMenu,
  onSelectApp,
  onChangeDockMode,
  onHideDockApp,
  onRestoreAllDockApps,
  onOpenDesksOverview,
  onOpenControlCenter,
  onLockScreen,
  onOpenStandby,
  dockTransparencyPct = 22,
  onChangeDockTransparency,
  volume = 0.72,
  onChangeVolume,
  brightnessDim = 0,
  onChangeBrightnessDim,
  showNotch = true,
  onToggleNotch,
  dockTheme,
  onChangeDockTheme,
  homeWidgetsVisible,
  onChangeHomeWidgetsVisible,
  onResetWidgetPlacement,
  settingIslandMinimalist = false,
  onToggleSettingIslandMinimalist,
  hideSettingIsland = false,
  startMenuMacIcon = true,
  onOpenIslandHelper,
  onOpenGeminiAi,
  onOpenFileExplorer,
  onOpenClipboard,
  onOpenSnapLayouts,
  spaces,
  activeSpaceId,
  onSwitchSpace,
  onAddSpace,
  disableFloatingAnimations = false,
  onToggleFloatingAnimations,
}) => {
  const [hovered, setHovered] = useState<string | null>(null);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [autoShow, setAutoShow] = useState(false);
  const [contextDockApp, setContextDockApp] = useState<string | null>(null);
  const [dockQuickPanelOpen, setDockQuickPanelOpen] = useState(false);
  const quickPanelTimerRef = useRef<number | null>(null);
  const quickPanelDraggingRef = useRef(false);
  const quickPanelHoverRef = useRef(false);
  const [holdingKey, setHoldingKey] = useState<string | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const suppressClickKeyRef = useRef<string | null>(null);
  const dockThemeInputRef = useRef<HTMLInputElement>(null);

  const scheduleQuickPanelClose = () => {
    if (quickPanelDraggingRef.current) return;
    if (quickPanelTimerRef.current !== null) window.clearTimeout(quickPanelTimerRef.current);
    quickPanelTimerRef.current = window.setTimeout(() => {
      quickPanelTimerRef.current = null;
      if (!quickPanelHoverRef.current && !quickPanelDraggingRef.current) {
        setDockQuickPanelOpen(false);
      }
    }, 260);
  };

  const cancelQuickPanelClose = () => {
    if (quickPanelTimerRef.current !== null) {
      window.clearTimeout(quickPanelTimerRef.current);
      quickPanelTimerRef.current = null;
    }
  };

  useEffect(() => {
    const onPointerUp = () => {
      if (!quickPanelDraggingRef.current) return;
      quickPanelDraggingRef.current = false;
      if (!quickPanelHoverRef.current) scheduleQuickPanelClose();
    };
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointerup', onPointerUp);
      if (quickPanelTimerRef.current !== null) window.clearTimeout(quickPanelTimerRef.current);
    };
  }, []);

  const cancelHoldRemove = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldingKey(null);
  };

  const startHoldRemove = (key: string, onRemove: () => void) => {
    cancelHoldRemove();
    setHoldingKey(key);
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      suppressClickKeyRef.current = key;
      setHoldingKey(null);
      setHovered(null);
      setHoveredLabel(null);
      onRemove();
    }, 550);
  };

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  const handleDockThemeUpload = async (file: File) => {
    if (!onChangeDockTheme) return;
    try {
      const imageUrl = await resizeDockThemeFile(file);
      onChangeDockTheme({
        imageUrl,
        name: file.name.replace(/\.[^/.]+$/, ''),
        opacityPct: dockTheme?.opacityPct ?? 72,
      });
    } catch {
      // ignore invalid image
    }
  };

  const renderDockThemeLayer = (roundedClass = 'rounded-[22px]') =>
    dockTheme?.imageUrl ? (
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden ${roundedClass}`}
      >
        <img
          src={dockTheme.imageUrl}
          alt=""
          className="w-full h-full object-cover"
          style={{ opacity: Math.max(0.15, Math.min(1, (dockTheme.opacityPct ?? 72) / 100)) }}
        />
        <span className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-white/10" />
      </span>
    ) : null;

  useEffect(() => {
    if (!contextDockApp) return;
    const close = () => setContextDockApp(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [contextDockApp]);

  if (dockMode === 'off') return null;

  if (dockMode === 'minimal') {
    return (
      <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full catalyst-dock-surface relative">
        {renderDockThemeLayer('rounded-full')}
        <div className="relative z-10 flex items-center gap-2">
          {onOpenStartMenu && (
            <button
              type="button"
              onClick={onOpenStartMenu}
              aria-label="Open Catalyst OS 28 Applications"
              className="w-8 h-8 rounded-[10px] overflow-hidden flex items-center justify-center shadow hover:scale-105 transition-transform"
            >
              {startMenuMacIcon ? (
                <MacStartSquircleIcon className="w-full h-full" />
              ) : (
                <img src={CATALYST_OS_LOGO} alt="Catalyst OS 28" loading="eager" decoding="sync" className="w-full h-full object-cover" />
              )}
            </button>
          )}
          {activeApp && (
            <button
              type="button"
              onClick={() => onSelectApp(activeApp)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/14 hover:bg-white/22 text-[11px] font-semibold text-white"
            >
              <CroppedAppIcon iconKey={activeApp} alt={APP_TITLES[activeApp]} className="w-4 h-4 rounded-[5px]" />
              <span>{APP_TITLES[activeApp].replace('CATALYST ', '')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenDesksOverview}
            title="Task View"
            className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center"
          >
            <Columns2 className="w-3.5 h-3.5" />
          </button>
          {onChangeDockMode && (
            <button
              type="button"
              onClick={() => onChangeDockMode('always')}
              title="Show Full Taskbar Island"
              className="px-2.5 py-1 rounded-full bg-emerald-400/22 hover:bg-emerald-400/35 text-emerald-200 text-[10.5px] font-semibold"
            >
              Expand
            </button>
          )}
          <button
            type="button"
            onClick={onOpenControlCenter}
            title="Control Center"
            className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  const renderDockTooltip = (id: string, label: string) =>
    hovered === id && contextDockApp !== id ? (
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-slate-950/90 backdrop-blur-xl border border-white/20 text-[11px] font-medium text-white whitespace-nowrap shadow-xl"
      >
        {label}
      </motion.div>
    ) : null;

  // Every built-in OS app in Start Menu can be pinned or unpinned on the taskbar
  const allDockApps: Array<{
    id: ActiveMacApp;
    label: string;
  }> = [
    { id: 'music', label: 'CATALYST MUSIC' },
    { id: 'video', label: 'CATALYST VIDEO' },
    { id: 'pdf', label: 'CATALYST Docs Store' },
    { id: 'photos', label: 'CATALYST Photos' },
    { id: 'browser', label: 'Catalyst Web Browser' },
    { id: 'zen-ring', label: 'Zen Ring' },
    { id: 'study', label: '24×7 Study Planner' },
    { id: 'precision-clock', label: 'Precision Screensaver' },
    { id: 'calculator', label: 'Calculator' },
    { id: 'notes', label: 'Quick Notes' },
    { id: 'settings', label: 'OS Settings' },
  ];

  const apps = pinnedOsApps
    ? allDockApps.filter((a) => pinnedOsApps.includes(a.id))
    : allDockApps.filter((a) => !hiddenDockApps.includes(a.id));

  const hiddenByAutoHide = dockMode === 'autohide' && !autoShow;

  return (
    <>
      {/* Invisible bottom-edge sensor to pop up taskbar when fully auto-hidden */}
      {dockMode === 'autohide' && hiddenByAutoHide && (
        <div
          aria-hidden="true"
          onMouseEnter={() => setAutoShow(true)}
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-[560px] max-w-[92vw] h-3.5 z-30"
        />
      )}
      <div
        onMouseEnter={() => setAutoShow(true)}
        onMouseLeave={() => {
          setAutoShow(false);
          cancelHoldRemove();
        }}
        className={`fixed bottom-2.5 left-1/2 -translate-x-1/2 z-30 px-2 flex flex-nowrap items-center justify-center gap-2 sm:gap-2.5 max-w-[98vw] whitespace-nowrap transition-all duration-200 ${
          hiddenByAutoHide
            ? 'translate-y-[calc(100%+16px)] opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100'
        }`}
      >
      {/* ISLAND 1: Single-Line Centered Taskbar Icons + Pinned Start Menu Web Apps */}
      <nav
        aria-label="App Icons Island"
        className="catalyst-dock-surface relative flex items-center flex-nowrap gap-1.5 px-2.5 py-1.5 rounded-[22px] min-w-0 max-w-[calc(98vw-260px)]"
      >
        {renderDockThemeLayer('rounded-[22px]')}

        {/* Floating single-line tooltip rendered outside horizontal scroll track so it never clips */}
        {hoveredLabel && (
          <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-40 px-2.5 py-1 rounded-lg bg-slate-950/90 backdrop-blur-xl border border-white/20 text-[11px] font-medium text-white whitespace-nowrap shadow-xl">
            {holdingKey ? 'Keep holding to remove from taskbar…' : hoveredLabel}
          </div>
        )}

        <div className="relative z-10 flex items-center flex-nowrap gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar px-0.5 py-0.5">
        {onOpenStartMenu && (
          <div className="relative flex items-center justify-center pr-1.5 mr-0.5 border-r border-white/20 shrink-0">
            <motion.button
              type="button"
              onClick={onOpenStartMenu}
              onMouseEnter={() => {
                setHovered('start-menu');
                setHoveredLabel('Catalyst OS 28 Applications (Alt+Space)');
              }}
              onMouseLeave={() => {
                setHovered(null);
                setHoveredLabel(null);
              }}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 520, damping: 24 }}
              aria-label="Open Catalyst OS 28 Applications Menu"
              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-[12px] overflow-hidden flex items-center justify-center shadow-lg shrink-0 ${
                startMenuOpen ? 'ring-2 ring-amber-300' : 'hover:ring-1 hover:ring-white/45'
              }`}
            >
              {startMenuMacIcon ? (
                <MacStartSquircleIcon className="w-full h-full" />
              ) : (
                <img
                  src={CATALYST_OS_LOGO}
                  alt="Catalyst OS 28 Start"
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
              )}
            </motion.button>
            <span
              className={`pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full transition-opacity ${
                startMenuOpen ? 'bg-amber-300 opacity-100' : 'opacity-0'
              }`}
            />
          </div>
        )}

        {apps.map((app) => {
          const isFocused = activeApp === app.id || secondaryApp === app.id;
          const isRunning =
            openApps.includes(app.id) ||
            (app.id === 'music' && isMusicPlaying) ||
            (app.id === 'video' && isVideoPlaying);
          const isHoldingThis = holdingKey === app.id;
          return (
            <div
              key={app.id}
              onContextMenu={(e) => {
                if (!onHideDockApp) return;
                e.preventDefault();
                setContextDockApp((cur) => (cur === app.id ? null : app.id));
              }}
              className="relative flex items-center justify-center shrink-0"
            >
              {contextDockApp === app.id && onHideDockApp && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="fixed bottom-[76px] left-1/2 -translate-x-1/2 z-50 w-48 rounded-xl bg-slate-950/90 backdrop-blur-2xl border border-white/25 p-1.5 shadow-2xl space-y-1 text-[11px]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onHideDockApp(app.id);
                      setContextDockApp(null);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-rose-500/25 text-rose-200 font-semibold transition-colors"
                  >
                    Remove {app.label}
                  </button>
                  {hiddenDockApps.length > 0 && onRestoreAllDockApps && (
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreAllDockApps();
                        setContextDockApp(null);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-emerald-400/20 text-emerald-200 font-semibold transition-colors"
                    >
                      Restore All ({hiddenDockApps.length})
                    </button>
                  )}
                </div>
              )}
              <div
                draggable
                onDragStart={(e) => {
                  cancelHoldRemove();
                  e.dataTransfer.setData('application/x-catalyst-app', app.id);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
              >
                <motion.button
                  type="button"
                  onPointerDown={(e) => {
                    if (!onHideDockApp || (e.pointerType === 'mouse' && e.button !== 0)) return;
                    startHoldRemove(app.id, () => onHideDockApp(app.id));
                  }}
                  onPointerUp={cancelHoldRemove}
                  onPointerLeave={() => {
                    cancelHoldRemove();
                    setHovered(null);
                    setHoveredLabel(null);
                  }}
                  onPointerCancel={cancelHoldRemove}
                  onClick={(e) => {
                    if (suppressClickKeyRef.current === app.id) {
                      e.preventDefault();
                      e.stopPropagation();
                      suppressClickKeyRef.current = null;
                      return;
                    }
                    onSelectApp(app.id);
                  }}
                  onMouseEnter={() => {
                    setHovered(app.id);
                    setHoveredLabel(
                      onHideDockApp ? `${app.label} (Hold to remove)` : app.label
                    );
                  }}
                  onMouseLeave={() => {
                    setHovered(null);
                    setHoveredLabel(null);
                  }}
                  whileHover={{ scale: 1.07 }}
                  whileTap={{ scale: 0.93 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                  aria-label={`Open ${app.label}`}
                  className={`relative flex items-center justify-center rounded-[12px] shadow-lg transition-all ${
                    isHoldingThis
                      ? 'ring-2 ring-rose-400 scale-90 opacity-75'
                      : isFocused
                      ? 'ring-2 ring-emerald-300/90 shadow-emerald-500/25'
                      : 'hover:ring-1 hover:ring-white/45'
                  }`}
                >
                  <CroppedAppIcon
                    iconKey={app.id}
                    alt={app.label}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-[12px]"
                  />
                </motion.button>
              </div>
              <span
                className={`pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full transition-opacity ${
                  isFocused
                    ? 'bg-emerald-300 opacity-100'
                    : isRunning
                    ? 'bg-white/80 opacity-85'
                    : 'opacity-0'
                }`}
              />
            </div>
          );
        })}

        </div>
      </nav>

      {/* ISLAND 2: System Controls & Quick Taskbar Setting Island (can be removed/hidden independently without affecting Apps or AI Island) */}
      {!hideSettingIsland && (
      <div
        aria-label="System Controls Island"
        onMouseEnter={() => {
          quickPanelHoverRef.current = true;
          cancelQuickPanelClose();
        }}
        onMouseLeave={() => {
          quickPanelHoverRef.current = false;
          if (dockQuickPanelOpen) scheduleQuickPanelClose();
        }}
        onPointerDown={() => {
          quickPanelDraggingRef.current = true;
          cancelQuickPanelClose();
        }}
        className={`catalyst-dock-surface relative flex items-center flex-nowrap justify-center shrink-0 transition-colors ${
          settingIslandMinimalist
            ? 'gap-0 p-1 rounded-[15px] border-white/15 shadow-md'
            : 'gap-1.5 px-2.5 py-1.5 rounded-[22px]'
        }`}
      >
        {renderDockThemeLayer(settingIslandMinimalist ? 'rounded-[15px]' : 'rounded-[22px]')}
        <AnimatePresence>
          {dockQuickPanelOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="semii-carved-card absolute bottom-[calc(100%+12px)] right-0 w-[312px] max-h-[72vh] overflow-y-auto soundbeats-scroll rounded-[22px] p-3.5 text-white shadow-2xl space-y-2.5 z-50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold tracking-tight">
                  Taskbar Setting Island
                </span>
                <div className="flex items-center gap-1.5">
                  {onToggleSettingIslandMinimalist && (
                    <button
                      type="button"
                      onClick={onToggleSettingIslandMinimalist}
                      title="Toggle Minimalist mode for only this Setting Island"
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors ${
                        settingIslandMinimalist
                          ? 'bg-emerald-400 text-emerald-950 border-emerald-200'
                          : 'bg-white/10 hover:bg-white/20 text-white/85 border-white/15'
                      }`}
                    >
                      {settingIslandMinimalist ? 'Minimal: On' : 'Minimal'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setDockQuickPanelOpen(false);
                      onOpenControlCenter();
                    }}
                    className="text-[10.5px] font-semibold text-emerald-300 hover:underline"
                  >
                    Full Panel
                  </button>
                </div>
              </div>

              {onChangeDockTransparency && (
                <label className="block space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-white/80">Taskbar Transparency</span>
                    <span className="font-mono text-emerald-300 tabular-nums">{dockTransparencyPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={85}
                    value={dockTransparencyPct}
                    onChange={(e) => onChangeDockTransparency(Number(e.target.value))}
                    className="w-full accent-emerald-300 cursor-pointer"
                  />
                </label>
              )}

              {onChangeVolume && (
                <label className="block space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-white/80">Sound</span>
                    <span className="font-mono text-sky-300 tabular-nums">{Math.round(volume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(volume * 100)}
                    onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </label>
              )}

              {onChangeBrightnessDim && (
                <label className="block space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-white/80">Display</span>
                    <span className="font-mono text-amber-300 tabular-nums">
                      {Math.round(((65 - brightnessDim) / 65) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={65}
                    value={65 - brightnessDim}
                    onChange={(e) => onChangeBrightnessDim(65 - Number(e.target.value))}
                    className="w-full accent-amber-300 cursor-pointer"
                  />
                </label>
              )}

              {onChangeDockMode && (
                <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-white/10 text-[10px] font-semibold">
                  {(
                    [
                      { id: 'always', label: 'Show' },
                      { id: 'minimal', label: 'Mini' },
                      { id: 'autohide', label: 'Auto' },
                      { id: 'off', label: 'Hide' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeDockMode(m.id)}
                      className={`py-1 rounded-lg transition-colors ${
                        dockMode === m.id
                          ? 'bg-emerald-400 text-emerald-950'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                {onToggleNotch && (
                  <button
                    type="button"
                    onClick={onToggleNotch}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/18 text-[10.5px] font-semibold"
                  >
                    <span>Notch</span>
                    <span className={showNotch ? 'text-emerald-300' : 'text-white/55'}>
                      {showNotch ? 'On' : 'Off'}
                    </span>
                  </button>
                )}
                {onToggleFloatingAnimations && (
                  <button
                    type="button"
                    onClick={onToggleFloatingAnimations}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/18 text-[10.5px] font-semibold"
                  >
                    <span>Float Anims</span>
                    <span className={!disableFloatingAnimations ? 'text-emerald-300' : 'text-amber-300'}>
                      {!disableFloatingAnimations ? 'On' : 'Off'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDockQuickPanelOpen(false);
                    onOpenDesksOverview();
                  }}
                  className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[10.5px] font-semibold text-sky-200"
                >
                  <Layers className="w-3 h-3" />
                  <span>Task View</span>
                </button>
              </div>

              {onOpenIslandHelper && (
                <button
                  type="button"
                  onClick={() => {
                    setDockQuickPanelOpen(false);
                    onOpenIslandHelper();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-400/22 via-cyan-400/18 to-sky-400/22 hover:from-emerald-400/32 hover:to-sky-400/32 border border-emerald-300/40 text-emerald-100 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Target className="w-3.5 h-3.5 text-emerald-300" />
                  <span>My Island · 1st Target Helper</span>
                </button>
              )}

              {(onOpenFileExplorer || onOpenClipboard || onOpenSnapLayouts) && (
                <div className="grid grid-cols-3 gap-1">
                  {onOpenFileExplorer && (
                    <button
                      type="button"
                      onClick={() => {
                        setDockQuickPanelOpen(false);
                        onOpenFileExplorer();
                      }}
                      className="py-1.5 px-1.5 rounded-xl bg-white/10 hover:bg-white/18 text-[10px] font-semibold flex flex-col items-center gap-0.5 text-white/90"
                    >
                      <Folder className="w-3.5 h-3.5 text-amber-300" />
                      <span>Files &amp; Bin</span>
                    </button>
                  )}
                  {onOpenClipboard && (
                    <button
                      type="button"
                      onClick={() => {
                        setDockQuickPanelOpen(false);
                        onOpenClipboard();
                      }}
                      className="py-1.5 px-1.5 rounded-xl bg-white/10 hover:bg-white/18 text-[10px] font-semibold flex flex-col items-center gap-0.5 text-white/90"
                    >
                      <Clipboard className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Clipboard</span>
                    </button>
                  )}
                  {onOpenSnapLayouts && (
                    <button
                      type="button"
                      onClick={() => {
                        setDockQuickPanelOpen(false);
                        onOpenSnapLayouts();
                      }}
                      className="py-1.5 px-1.5 rounded-xl bg-white/10 hover:bg-white/18 text-[10px] font-semibold flex flex-col items-center gap-0.5 text-white/90"
                    >
                      <LayoutGrid className="w-3.5 h-3.5 text-sky-300" />
                      <span>Snap Grid</span>
                    </button>
                  )}
                </div>
              )}

              {spaces && spaces.length > 0 && onSwitchSpace && (
                <div className="pt-2 border-t border-white/14 space-y-1.5">
                  <div className="flex items-center justify-between text-[10.5px] font-semibold text-white/75">
                    <span className="flex items-center gap-1">
                      <Layers className="w-3 h-3 text-indigo-300" />
                      <span>Virtual Desktops (Alt+1–9)</span>
                    </span>
                    {onAddSpace && (
                      <button
                        type="button"
                        onClick={onAddSpace}
                        className="px-1.5 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[9.5px] flex items-center gap-0.5"
                      >
                        <Plus className="w-2.5 h-2.5" />
                        <span>Space</span>
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    {spaces.map((sp) => {
                      const active = sp.id === activeSpaceId;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => onSwitchSpace(sp.id)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-colors ${
                            active
                              ? 'bg-indigo-400 text-slate-950'
                              : 'bg-white/8 hover:bg-white/16 text-white/80'
                          }`}
                        >
                          {sp.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Desktop Widgets & Reset Place (Moved cleanly into Setting Island) */}
              {homeWidgetsVisible && onChangeHomeWidgetsVisible && (
                <div className="pt-2 border-t border-white/14 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-white/85 flex items-center gap-1.5">
                      <LayoutGrid className="w-3.5 h-3.5 text-sky-300" />
                      <span>Desktop Widgets</span>
                    </span>
                    {onResetWidgetPlacement && (
                      <button
                        type="button"
                        onClick={onResetWidgetPlacement}
                        className="px-2 py-0.5 rounded-lg bg-sky-400/20 hover:bg-sky-400/35 border border-sky-300/35 text-[10px] font-semibold text-sky-100 flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset Place</span>
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        { key: 'clock', label: 'Home Clock' },
                        { key: 'aiBar', label: 'AI Bar' },
                        { key: 'zenRing', label: 'Zen Ring' },
                        { key: 'workAlarms', label: 'Alarms' },
                        { key: 'liveMedia', label: 'Media Card' },
                        { key: 'lockFingerprint', label: 'Lock Button' },
                      ] as Array<{ key: HomeWidgetKey; label: string }>
                    ).map((item) => {
                      const shown = homeWidgetsVisible[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => onChangeHomeWidgetsVisible({ [item.key]: !shown })}
                          className={`px-2 py-1 rounded-lg border text-[10px] font-semibold flex items-center justify-between transition-colors ${
                            shown
                              ? 'bg-emerald-400/20 border-emerald-300/45 text-white'
                              : 'bg-white/6 border-white/12 text-white/60 hover:bg-white/12'
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
                          <span className={shown ? 'text-emerald-300' : 'text-sky-300'}>
                            {shown ? 'On' : '+'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {onChangeDockTheme && (
                <div className="pt-2 border-t border-white/14 space-y-1.5">
                  <input
                    ref={dockThemeInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleDockThemeUpload(f);
                      e.target.value = '';
                    }}
                  />
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-white/85 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Taskbar Theme</span>
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => dockThemeInputRef.current?.click()}
                        className="px-2 py-1 rounded-lg bg-emerald-400/20 hover:bg-emerald-400/35 border border-emerald-300/40 text-emerald-100 font-semibold text-[10px] flex items-center gap-1 whitespace-nowrap"
                      >
                        <Upload className="w-3 h-3" />
                        <span>{dockTheme?.imageUrl ? 'Change' : 'Upload'}</span>
                      </button>
                      {dockTheme?.imageUrl && (
                        <button
                          type="button"
                          onClick={() => onChangeDockTheme({ imageUrl: null, opacityPct: 72 })}
                          title="Remove Taskbar Theme"
                          className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-300/40 text-rose-100 font-semibold text-[10px] flex items-center gap-1 whitespace-nowrap"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>
                  {dockTheme?.imageUrl && (
                    <label className="block space-y-1 text-[10.5px]">
                      <div className="flex justify-between text-white/75">
                        <span className="truncate">{dockTheme.name || 'Uploaded Theme'}</span>
                        <span className="font-mono text-emerald-300 tabular-nums">
                          {dockTheme.opacityPct}%
                        </span>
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
                        className="w-full accent-emerald-300 cursor-pointer"
                      />
                    </label>
                  )}
                  <div className="grid grid-cols-4 gap-1 pt-0.5">
                    {UPLOADED_TASKBAR_THEMES.slice(0, 8).map((preset) => {
                      const active = dockTheme?.imageUrl === preset.imageUrl;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onChangeDockTheme(
                              active
                                ? { imageUrl: null, name: undefined, opacityPct: dockTheme?.opacityPct ?? 72 }
                                : {
                                    imageUrl: preset.imageUrl,
                                    name: preset.name,
                                    opacityPct: preset.defaultOpacityPct,
                                  }
                            )
                          }
                          title={`${active ? 'Remove' : 'Apply'} ${preset.name}`}
                          className={`relative h-6 rounded-md overflow-hidden border transition-all ${
                            active
                              ? 'border-emerald-300 ring-1 ring-emerald-300 scale-105'
                              : 'border-white/20 opacity-80 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={preset.imageUrl}
                            alt={preset.name}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {!settingIslandMinimalist && (
          <div className="relative flex flex-col items-center">
            {renderDockTooltip('desks', 'Task View Multitask (Alt+Tab)')}
            <motion.button
              type="button"
              onClick={onOpenDesksOverview}
              onMouseEnter={() => setHovered('desks')}
              onMouseLeave={() => setHovered(null)}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.95 }}
              aria-label="Task View Multitask and Split View"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-[12px] bg-white/14 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center shadow"
            >
              <Columns2 className="w-4 h-4" />
            </motion.button>
          </div>
        )}

        <div className="relative flex flex-col items-center">
          {renderDockTooltip('cc', settingIslandMinimalist ? 'Taskbar Setting Island (Minimalist)' : 'Taskbar Control & Widget Island')}
          <motion.button
            type="button"
            onClick={() => setDockQuickPanelOpen((v) => !v)}
            onDoubleClick={onOpenControlCenter}
            onMouseEnter={() => setHovered('cc')}
            onMouseLeave={() => setHovered(null)}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            aria-label="Taskbar Control Panel"
            className={`${
              settingIslandMinimalist ? 'w-8 h-8 rounded-[10px]' : 'w-9 h-9 sm:w-10 sm:h-10 rounded-[12px]'
            } border text-white flex items-center justify-center shadow transition-colors ${
              dockQuickPanelOpen
                ? 'bg-emerald-400/30 border-emerald-300/70'
                : 'bg-white/14 hover:bg-white/25 border-white/20'
            }`}
          >
            <SlidersHorizontal className={settingIslandMinimalist ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          </motion.button>
        </div>

        {!settingIslandMinimalist && (
          <>
            <div className="relative flex flex-col items-center">
              {renderDockTooltip('lock', 'Glass Lockscreen')}
              <motion.button
                type="button"
                onClick={onLockScreen}
                onMouseEnter={() => setHovered('lock')}
                onMouseLeave={() => setHovered(null)}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.95 }}
                aria-label="Glass Lockscreen"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-[12px] bg-white/14 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center shadow"
              >
                <Lock className="w-4 h-4" />
              </motion.button>
            </div>

            <div className="relative flex flex-col items-center hidden sm:flex">
              {renderDockTooltip('standby', 'Night Standby Clock')}
              <motion.button
                type="button"
                onClick={onOpenStandby}
                onMouseEnter={() => setHovered('standby')}
                onMouseLeave={() => setHovered(null)}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.95 }}
                aria-label="Night Standby Clock"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-[12px] bg-white/14 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center shadow"
              >
                <Moon className="w-4 h-4" />
              </motion.button>
            </div>

            {onChangeDockMode && (
              <div className="relative flex flex-col items-center">
                {renderDockTooltip('hide-dock', 'Hide Taskbar Fully')}
                <motion.button
                  type="button"
                  onClick={() => onChangeDockMode('off')}
                  onMouseEnter={() => setHovered('hide-dock')}
                  onMouseLeave={() => setHovered(null)}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.95 }}
                  aria-label="Hide Taskbar Fully"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-[12px] bg-white/14 hover:bg-rose-500/35 border border-white/20 text-white flex items-center justify-center shadow"
                >
                  <PanelBottomClose className="w-4 h-4" />
                </motion.button>
              </div>
            )}
          </>
        )}
      </div>
      )}

      {/* ISLAND 3: Isolated Gemini AI Floating Button */}
      {onOpenGeminiAi && (
        <div
          aria-label="Gemini AI Island"
          className="catalyst-dock-surface relative flex items-center justify-center shrink-0 p-1 rounded-full border-white/25 shadow-xl ml-0.5"
        >
          {renderDockThemeLayer('rounded-full')}
          <div className="relative z-10 flex flex-col items-center">
            {renderDockTooltip('gemini', 'Ask Gemini AI')}
            <motion.button
              type="button"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                onOpenGeminiAi({
                  x: rect.left + rect.width / 2,
                  y: rect.top + rect.height / 2,
                });
              }}
              onMouseEnter={() => setHovered('gemini')}
              onMouseLeave={() => setHovered(null)}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              aria-label="Open Gemini AI Quick Panel"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full ai-magic-btn border border-white/50 text-slate-950 flex items-center justify-center shadow-lg cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
      )}
    </div>
    </>
  );
};
