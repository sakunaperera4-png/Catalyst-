import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  Circle,
  EyeOff,
  LayoutGrid,
  Move,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Video,
  X,
} from 'lucide-react';
import { ASSETS, type Track, type WallpaperPreset } from '../data/musicData';
import { PrecisionScreensaverStage } from './PrecisionScreensaverStage';
import type { VideoItem } from '../data/videoData';
import { GIVEN_SYSTEM_ICONS } from '../data/appIcons';
import {
  DEFAULT_ADAPTIVE_CLOCK,
  DEFAULT_CHARGING_CONFIG,
  DEFAULT_HOME_WIDGET_POSITIONS,
  DEFAULT_HOME_WIDGETS,
  type AdaptiveClockConfig,
  type ChargingAnimationConfig,
  type HomeWidgetKey,
  type HomeWidgetPositions,
  type HomeWidgetsVisibility,
  type SavedClockLook,
} from '../data/osEffects';
import {
  formatTime12h,
  getDayOfWeekFromDateStr,
  getWorkEmoji,
  timeToMinutes,
  type StudyTask,
} from '../data/studyTypes';
import type { WallpaperClockAnalysis } from '../utils/wallpaperClockAnalyzer';
import { AdaptiveDepthClock } from './AdaptiveDepthClock';
import { ChargerMusicAnimationWidget } from './ChargerMusicAnimationWidget';
import { ElasticScrubber } from './ElasticScrubber';
import { AiAssistantBar, type AiActionPayload } from './AiAssistantBar';
import { CroppedAppIcon } from './CroppedAppIcon';
import type { ActiveMacApp } from './MacShellBar';

interface HomeScreenAppItem {
  id: ActiveMacApp;
  label: string;
  x: number;
  y: number;
}

const HOME_APPS_KEY = 'catalyst_home_apps_v1';

const HOME_APP_CATALOG: Array<{ id: ActiveMacApp; label: string }> = [
  { id: 'music', label: 'Music' },
  { id: 'video', label: 'Videos' },
  { id: 'photos', label: 'Photos' },
  { id: 'pdf', label: 'Docs Store' },
  { id: 'browser', label: 'Safari Web' },
  { id: 'study', label: 'Calendar' },
  { id: 'calculator', label: 'Calculator' },
  { id: 'notes', label: 'Notes' },
  { id: 'settings', label: 'Settings' },
];

const DEFAULT_HOME_APPS: HomeScreenAppItem[] = [
  { id: 'music', label: 'Music', x: 76, y: 74 },
  { id: 'browser', label: 'Safari Web', x: 76, y: 170 },
  { id: 'study', label: 'Calendar', x: 76, y: 266 },
  { id: 'settings', label: 'Settings', x: 76, y: 362 },
];

function loadHomeApps(): HomeScreenAppItem[] {
  if (typeof window === 'undefined') return DEFAULT_HOME_APPS;
  try {
    const raw = window.localStorage.getItem(HOME_APPS_KEY);
    if (!raw) return DEFAULT_HOME_APPS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_HOME_APPS;
    // Precision Clock is strictly a Screensaver and standalone Pomodoro app is removed
    return (parsed as HomeScreenAppItem[]).filter(
      (item) => item?.id !== 'precision-clock' && (item?.id as string) !== 'pomodoro'
    );
  } catch {
    return DEFAULT_HOME_APPS;
  }
}

interface FreeDesktopOverlayProps {
  activeTrack: Track | null;
  recentTracks: Track[];
  isPlaying: boolean;
  isVideoPlaying?: boolean;
  activeVideo?: VideoItem | null;
  onToggleVideoPlay?: () => void;
  currentTime: number;
  clockConfig?: AdaptiveClockConfig;
  clockAnalysis?: WallpaperClockAnalysis;
  onTogglePlay: () => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
  onSeek: (sec: number) => void;
  onSelectTrack: (track: Track) => void;
  onOpenApp: (app: ActiveMacApp) => void;
  onOpenWidgetList: () => void;
  onLockScreen: () => void;
  savedLooks?: SavedClockLook[];
  onSaveClockLook?: (name?: string) => void;
  onApplyClockLook?: (look: SavedClockLook) => void;
  onDeleteClockLook?: (id: string) => void;
  onOpenPrecisionClock?: () => void;
  onChangeClockConfig?: (patch: Partial<AdaptiveClockConfig>) => void;
  onExecuteAiActions: (actions: AiActionPayload[]) => void;
  onSaveAiToNotes: (title: string, body: string) => void;
  onShowToast: (msg: string) => void;
  studyTasks?: StudyTask[];
  notifPermission?: NotificationPermission | 'unsupported';
  onRequestNotifPermission?: () => void;
  onToggleStudyTask?: (taskId: string) => void;
  homeWidgetsVisible?: HomeWidgetsVisibility;
  onChangeHomeWidgetsVisible?: (patch: Partial<HomeWidgetsVisibility>) => void;
  widgetPositions?: HomeWidgetPositions;
  onChangeWidgetPositions?: (next: HomeWidgetPositions) => void;
  onResetWidgetPlacement?: () => void;
  homeResetSeq?: number;
  batteryPct?: number;
  studyTimeLabel?: string;
  wallpaperPreset?: WallpaperPreset;
  customWallpaperUrl?: string | null;
  customWallpaperType?: 'image' | 'video' | null;
  brightnessDim?: number;
  isHomeScreensaver?: boolean;
  onToggleHomeScreensaver?: () => void;
  onLaunchFullscreenScreensaver?: () => void;
  chargingConfig?: ChargingAnimationConfig;
  onChangeChargingConfig?: (patch: Partial<ChargingAnimationConfig>) => void;
  enforceHttps?: boolean;
  allowBacktickGoogleSearch?: boolean;
  allowDirectUrl?: boolean;
  clearAfterLaunch?: boolean;
  onOpenIslandHelper?: () => void;
  islandProgressPct?: number;
  onOpenZenMode?: () => void;
}

const FALLBACK_ANALYSIS: WallpaperClockAnalysis = {
  suggestedColor: '#f8fafc',
  secondaryGlow: 'rgba(110, 231, 183, 0.4)',
  needsDarkScrim: false,
  foregroundCutoutUrl: null,
  topLuminance: 96,
  subjectOverlapRatio: 0,
};

function fmtTime(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const FreeDesktopOverlay: React.FC<FreeDesktopOverlayProps> = ({
  activeTrack,
  recentTracks,
  isPlaying,
  isVideoPlaying = false,
  activeVideo = null,
  onToggleVideoPlay,
  currentTime,
  clockConfig = DEFAULT_ADAPTIVE_CLOCK,
  clockAnalysis = FALLBACK_ANALYSIS,
  onTogglePlay,
  onNextTrack,
  onPrevTrack,
  onSeek,
  onSelectTrack,
  onOpenApp,
  onOpenWidgetList,
  onLockScreen,
  savedLooks = [],
  onSaveClockLook,
  onApplyClockLook,
  onDeleteClockLook,
  onOpenPrecisionClock,
  onChangeClockConfig,
  onExecuteAiActions,
  onSaveAiToNotes,
  onShowToast,
  studyTasks = [],
  notifPermission = 'default',
  onRequestNotifPermission,
  onToggleStudyTask,
  homeWidgetsVisible = DEFAULT_HOME_WIDGETS,
  onChangeHomeWidgetsVisible,
  widgetPositions = DEFAULT_HOME_WIDGET_POSITIONS,
  onChangeWidgetPositions,
  onResetWidgetPlacement,
  homeResetSeq = 0,
  batteryPct = 88,
  studyTimeLabel = '2h 14m',
  wallpaperPreset = 'sequoia-forest',
  customWallpaperUrl = null,
  customWallpaperType = null,
  brightnessDim = 0,
  isHomeScreensaver = false,
  onToggleHomeScreensaver,
  onLaunchFullscreenScreensaver,
  chargingConfig = DEFAULT_CHARGING_CONFIG,
  onChangeChargingConfig,
  enforceHttps = false,
  allowBacktickGoogleSearch = true,
  allowDirectUrl = true,
  clearAfterLaunch = true,
  onOpenIslandHelper,
  islandProgressPct,
  onOpenZenMode,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [homeApps, setHomeApps] = useState<HomeScreenAppItem[]>(() => loadHomeApps());
  const [dropActive, setDropActive] = useState(false);
  const draggingAppRef = useRef<boolean>(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setNow(new Date());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (homeResetSeq > 0) {
      setHomeApps(DEFAULT_HOME_APPS);
    }
  }, [homeResetSeq]);

  const moveWidgetBy = (key: HomeWidgetKey, dx: number, dy: number) => {
    if (!onChangeWidgetPositions) return;
    const cur = widgetPositions[key] || { x: 0, y: 0 };
    const nextX = Math.max(-420, Math.min(420, Math.round(cur.x + dx)));
    const nextY = Math.max(-240, Math.min(260, Math.round(cur.y + dy)));
    onChangeWidgetPositions({
      ...widgetPositions,
      [key]: { x: nextX, y: nextY },
    });
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(HOME_APPS_KEY, JSON.stringify(homeApps));
    } catch {
      // ignore storage errors
    }
  }, [homeApps]);

  const clampCoords = (x: number, y: number) => {
    if (typeof window === 'undefined') return { x, y };
    return {
      x: Math.max(16, Math.min(window.innerWidth - 96, Math.round(x))),
      y: Math.max(54, Math.min(window.innerHeight - 160, Math.round(y))),
    };
  };

  const addOrMoveHomeApp = (appId: ActiveMacApp, rawX?: number, rawY?: number) => {
    const meta = HOME_APP_CATALOG.find((a) => a.id === appId);
    if (!meta) return;
    setHomeApps((prev) => {
      const idx = prev.findIndex((p) => p.id === appId);
      const fallbackX = 76 + Math.floor(prev.length / 5) * 92;
      const fallbackY = 74 + (prev.length % 5) * 96;
      const pos = clampCoords(rawX ?? fallbackX, rawY ?? fallbackY);
      if (idx >= 0) {
        return prev.map((item, i) => (i === idx ? { ...item, ...pos } : item));
      }
      return [...prev, { id: appId, label: meta.label, ...pos }];
    });
    onShowToast(`Placed ${meta.label} on Home Screen — drag to reposition`);
  };

  const handleDesktopDrop = (e: React.DragEvent<HTMLDivElement>) => {
    const appId = e.dataTransfer.getData('application/x-catalyst-app') as ActiveMacApp;
    setDropActive(false);
    if (!appId) return;
    e.preventDefault();
    addOrMoveHomeApp(appId, e.clientX - 36, e.clientY - 36);
  };

  const somethingPlaying = isPlaying || isVideoPlaying;

  const todayDateStr = useMemo(
    () =>
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate()
      ).padStart(2, '0')}`,
    [now]
  );
  const todayDayName = useMemo(() => getDayOfWeekFromDateStr(todayDateStr), [todayDateStr]);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const todayWorkAlarms = useMemo(() => {
    const seen = new Set<string>();
    return studyTasks
      .filter((t) => {
        const dayMatch = t.dayOfWeek ? t.dayOfWeek === todayDayName : t.dateStr === todayDateStr;
        if (!dayMatch && t.dateStr !== todayDateStr) return false;
        if (seen.has(t.id)) return false;
        seen.add(t.id);
        return true;
      })
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [studyTasks, todayDayName, todayDateStr]);

  const pendingWorkCount = todayWorkAlarms.filter((t) => !t.completed).length;

  return (
    <div
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('application/x-catalyst-app')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
          if (!dropActive) setDropActive(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDropActive(false);
      }}
      onDrop={handleDesktopDrop}
      className={`relative w-full h-full flex items-center justify-center overflow-visible transition-colors ${
        dropActive ? 'ring-2 ring-inset ring-emerald-300/60 bg-emerald-500/[0.04]' : ''
      }`}
    >
      {/* Precision Home Screensaver Backdrop (Blurred Device Background + Water Ripples + Orbital Ring) */}
      {isHomeScreensaver && (
        <PrecisionScreensaverStage
          mode="home-backdrop"
          wallpaperPreset={wallpaperPreset}
          customWallpaperUrl={customWallpaperUrl}
          customWallpaperType={customWallpaperType}
          brightnessDim={brightnessDim}
          activeTrack={activeTrack}
          isPlaying={isPlaying}
        />
      )}

      {/* Draggable Home Screen App Icons Layer */}
      <div className="fixed inset-0 z-[18] pointer-events-none">
        {homeApps.map((item) => (
          <motion.div
            key={item.id}
            drag
            dragMomentum={false}
            initial={false}
            animate={{ x: item.x, y: item.y }}
            onDragStart={() => {
              draggingAppRef.current = true;
            }}
            onDragEnd={(_, info) => {
              const nextPos = clampCoords(item.x + info.offset.x, item.y + info.offset.y);
              setHomeApps((prev) =>
                prev.map((p) => (p.id === item.id ? { ...p, ...nextPos } : p))
              );
              window.setTimeout(() => {
                draggingAppRef.current = false;
              }, 80);
            }}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.96 }}
            style={{ position: 'fixed', left: 0, top: 0 }}
            className="pointer-events-auto group flex flex-col items-center gap-1 w-[74px] p-1.5 rounded-2xl hover:bg-white/10 transition-colors cursor-grab active:cursor-grabbing select-none"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setHomeApps((prev) => prev.filter((p) => p.id !== item.id));
              }}
              aria-label={`Remove ${item.label} from Home Screen`}
              title="Remove from Home Screen"
              className="opacity-0 group-hover:opacity-100 absolute -top-1 -right-1 z-20 w-4.5 h-4.5 rounded-full bg-slate-950/90 hover:bg-rose-500 border border-white/25 text-white flex items-center justify-center shadow transition-opacity"
            >
              <X className="w-2.5 h-2.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (draggingAppRef.current) return;
                onOpenApp(item.id);
              }}
              title={`Open ${item.label} · Drag to move anywhere`}
              className="flex flex-col items-center gap-1 focus:outline-none"
            >
              <CroppedAppIcon
                iconKey={item.id}
                alt={item.label}
                className="w-12 h-12 rounded-[14px] shadow-[0_10px_24px_rgba(0,0,0,0.38)]"
              />
              <span className="px-1.5 py-0.5 rounded-md bg-slate-950/45 backdrop-blur-sm text-[10.5px] font-semibold text-white/95 text-center leading-tight line-clamp-1 max-w-[72px] drop-shadow">
                {item.label}
              </span>
            </button>
          </motion.div>
        ))}

      </div>

      {/* Center Home Widgets Stack (every widget can drag, remove, re-add, and reset placement) */}
      <div className="relative z-20 w-full max-w-[680px] max-h-full overflow-visible flex flex-col items-center justify-center gap-3 sm:gap-3.5 px-4 py-1 select-none">
      {/* 1. Wallpaper-Adaptive Depth Clock (solid & fixed in place — cannot drag or drop) */}
      {!isHomeScreensaver && homeWidgetsVisible.clock && (
        <div className="group/hw relative w-full shrink-0 overflow-visible select-none">
          <div className="opacity-0 group-hover/hw:opacity-100 absolute top-1 right-2 z-40 flex items-center gap-1 transition-all">
            {onChangeHomeWidgetsVisible && (
              <button
                type="button"
                onClick={() => onChangeHomeWidgetsVisible({ clock: false })}
                title="Remove Home Clock widget"
                className="p-1.5 rounded-full bg-slate-950/60 hover:bg-rose-500/80 border border-white/20 text-white/75 hover:text-white transition-all"
              >
                <EyeOff className="w-3 h-3" />
              </button>
            )}
          </div>
          <AdaptiveDepthClock
            now={now}
            config={clockConfig}
            analysis={clockAnalysis}
            renderCutoutLayer={false}
            batteryPct={batteryPct}
            studyTimeLabel={studyTimeLabel}
            savedLooks={savedLooks}
            onSaveLook={onSaveClockLook}
            onApplyLook={onApplyClockLook}
            onDeleteLook={onDeleteClockLook}
            onOpenPrecisionClock={onLaunchFullscreenScreensaver || onOpenPrecisionClock}
            onChangeConfig={onChangeClockConfig}
          />
        </div>
      )}

      {/* 2. My AI Assistant Bar directly under the Clock */}
      {homeWidgetsVisible.aiBar && (
        <motion.div
          drag
          dragMomentum={false}
          initial={false}
          animate={{ x: widgetPositions.aiBar.x, y: widgetPositions.aiBar.y }}
          onDragEnd={(_, info) => moveWidgetBy('aiBar', info.offset.x, info.offset.y)}
          className="group/hw relative z-30 w-full max-w-[560px] cursor-grab active:cursor-grabbing"
        >
          <div className="opacity-0 group-hover/hw:opacity-100 absolute -top-2 -right-2 z-40 flex items-center gap-1 transition-all">
            {onChangeHomeWidgetsVisible && (
              <button
                type="button"
                onClick={() => onChangeHomeWidgetsVisible({ aiBar: false })}
                title="Remove Home AI Bar widget"
                className="p-1 rounded-full bg-white/15 hover:bg-rose-500/75 backdrop-blur-md border border-white/20 text-white/75 hover:text-white transition-all"
              >
                <EyeOff className="w-3 h-3" />
              </button>
            )}
          </div>
          <AiAssistantBar
            activeApp={null}
            nowPlayingTitle={activeTrack ? `${activeTrack.title} · ${activeTrack.artist}` : 'Catalyst Music'}
            onExecuteActions={onExecuteAiActions}
            onSaveToNotes={onSaveAiToNotes}
            onOpenCalculator={() => onOpenApp('calculator')}
            onShowToast={onShowToast}
            enforceHttps={enforceHttps}
            allowBacktickGoogleSearch={allowBacktickGoogleSearch}
            allowDirectUrl={allowDirectUrl}
            clearAfterLaunch={clearAfterLaunch}
            onOpenIslandHelper={onOpenIslandHelper}
            islandProgressPct={islandProgressPct}
          />
        </motion.div>
      )}

      {/* 2.2 Pure Free-Floating Desktop Zen Ring (Zero box, zero borders, zero texts) */}
      {!isHomeScreensaver && homeWidgetsVisible.zenRing && (() => {
        const realTasks = studyTasks.filter((t) => t.category !== 'sleep' && !t.isFreeTime);
        const nodes =
          realTasks.length > 0
            ? realTasks.map((real) => ({
                id: real.id,
                title: real.title,
                startTime: real.startTime,
                completed: real.completed,
                isReal: true,
              }))
            : Array.from({ length: 7 }, (_, i) => ({
                id: `zr-${i}`,
                title: `Focus ${i + 1}`,
                startTime: `${8 + i}:00`,
                completed: false,
                isReal: false,
              }));
        const firstOpen = Math.max(0, nodes.findIndex((n) => !n.completed));
        const total = Math.max(1, nodes.length);
        const stepDeg = 360 / total;
        const arcGap = total > 1 ? Math.min(7, stepDeg * 0.16) : 0;
        const polar = (cx: number, cy: number, r: number, deg: number) => {
          const rad = ((deg - 90) * Math.PI) / 180;
          return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
        };
        return (
          <motion.div
            drag
            dragMomentum={false}
            initial={false}
            animate={{ x: widgetPositions.zenRing?.x ?? 340, y: widgetPositions.zenRing?.y ?? -40 }}
            onDragEnd={(_, info) => moveWidgetBy('zenRing', info.offset.x, info.offset.y)}
            onDoubleClick={() => onOpenZenMode?.()}
            title="Drag anywhere · Double-click for Zen App"
            className="group/hw fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-[144px] h-[144px] bg-transparent border-0 shadow-none p-0 m-0 flex items-center justify-center cursor-grab active:cursor-grabbing"
          >
            {onChangeHomeWidgetsVisible && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeHomeWidgetsVisible({ zenRing: false });
                }}
                aria-label="Hide ring"
                className="opacity-0 group-hover/hw:opacity-100 absolute -top-2 -right-2 z-30 p-1 rounded-full bg-slate-950/60 hover:bg-rose-500/80 text-white/75 hover:text-white transition-all cursor-pointer"
              >
                <EyeOff className="w-3 h-3" />
              </button>
            )}

            {/* Rotating pure equal-part glowing arcs + dot nodes (zero text) */}
            <motion.div
              animate={{ rotate: -firstOpen * stepDeg }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              <svg viewBox="0 0 140 140" className="pointer-events-none absolute inset-0 w-full h-full overflow-visible" aria-hidden="true">
                {nodes.map((node, i) => {
                  const s = polar(70, 70, 56, i * stepDeg + arcGap / 2);
                  const e = polar(70, 70, 56, (i + 1) * stepDeg - arcGap / 2);
                  const large = stepDeg - arcGap > 180 ? 1 : 0;
                  const isActive = i === firstOpen && !node.completed;
                  const d =
                    total === 1
                      ? 'M 70 14 A 56 56 0 1 1 69.9 14'
                      : `M ${s.x} ${s.y} A 56 56 0 ${large} 1 ${e.x} ${e.y}`;
                  return (
                    <path
                      key={`arc-${node.id}`}
                      d={d}
                      fill="none"
                      stroke={node.completed ? 'var(--color-emerald-400, #34d399)' : isActive ? '#ffffff' : 'rgba(110,231,183,0.4)'}
                      strokeWidth={isActive ? 3.2 : node.completed ? 2.6 : 1.5}
                      strokeLinecap="round"
                      style={
                        isActive || node.completed
                          ? { filter: 'drop-shadow(0 0 8px var(--color-emerald-300, #6ee7b7))' }
                          : undefined
                      }
                    />
                  );
                })}
              </svg>
              {nodes.map((node, i) => {
                const rad = (((i + 0.5) * stepDeg - 90) * Math.PI) / 180;
                const x = 50 + 40 * Math.cos(rad);
                const y = 50 + 40 * Math.sin(rad);
                const isActive = i === firstOpen && !node.completed;
                return (
                  <button
                    key={node.id}
                    type="button"
                    title={`${node.title} (${node.startTime})`}
                    aria-label={node.title}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (node.isReal && onToggleStudyTask) {
                        onToggleStudyTask(node.id);
                      } else {
                        onOpenZenMode?.();
                      }
                    }}
                    style={{ left: `${x}%`, top: `${y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all cursor-pointer ${
                      isActive
                        ? 'w-3.5 h-3.5 bg-white shadow-[0_0_16px_var(--color-emerald-300,#6ee7b7)]'
                        : node.completed
                        ? 'w-2.5 h-2.5 bg-emerald-400 shadow-[0_0_10px_var(--color-emerald-400,#34d399)]'
                        : 'w-2 h-2 bg-transparent border border-emerald-200/60 hover:scale-125'
                    }`}
                  />
                );
              })}
            </motion.div>

            {/* Delicate pure spiral core */}
            <motion.svg
              viewBox="0 0 80 80"
              animate={{ rotate: 360 }}
              transition={{ duration: 34, repeat: Infinity, ease: 'linear' }}
              className="pointer-events-none w-[58px] h-[58px] opacity-75"
              aria-hidden="true"
            >
              <path
                d="M40 40 m0 -7 a7 7 0 1 1 -0.1 0 M40 40 m0 -16 a16 16 0 1 1 -0.1 0 M40 40 m0 -26 a26 26 0 1 1 -0.1 0"
                fill="none"
                stroke="var(--color-emerald-300, #6ee7b7)"
                strokeWidth="1.4"
                strokeDasharray="16 8"
                strokeLinecap="round"
              />
            </motion.svg>
          </motion.div>
        );
      })()}

      {/* 2.5 Home Screen All-Work Emoji Alarms Card */}
      {homeWidgetsVisible.workAlarms && (
      <motion.div
        drag
        dragMomentum={false}
        initial={false}
        animate={{ x: widgetPositions.workAlarms.x, y: widgetPositions.workAlarms.y }}
        onDragEnd={(_, info) => moveWidgetBy('workAlarms', info.offset.x, info.offset.y)}
        className="group/hw relative z-30 w-full max-w-[560px] rounded-[20px] bg-white/[0.03] backdrop-blur-sm border border-white/18 px-3.5 py-2.5 text-white shadow-[0_12px_32px_rgba(0,0,0,0.18)] shrink-0 space-y-2 cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[13px]" aria-hidden="true">
              ⏰
            </span>
            <span className="text-[11.5px] font-bold tracking-wide text-white/95 truncate">
              Work Alarms · {todayDayName}
            </span>
            <span className="px-1.5 py-0.5 rounded-full bg-sky-400/20 border border-sky-300/35 text-[10px] font-mono font-bold text-sky-200 tabular-nums shrink-0">
              {pendingWorkCount} active
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {notifPermission === 'default' && onRequestNotifPermission && (
              <button
                type="button"
                onClick={onRequestNotifPermission}
                className="px-2 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/32 border border-amber-300/45 text-[10.5px] font-bold text-amber-100 flex items-center gap-1 transition-colors"
              >
                <Bell className="w-3 h-3 text-amber-300" />
                <span>🔔 System Alerts</span>
              </button>
            )}
            {notifPermission === 'granted' && (
              <span className="px-2 py-0.5 rounded-lg bg-emerald-400/18 border border-emerald-300/30 text-[10px] font-semibold text-emerald-200">
                🔔 OS On
              </span>
            )}
            <button
              type="button"
              onClick={() => onOpenApp('study')}
              className="px-2.5 py-1 rounded-lg bg-sky-400/20 hover:bg-sky-400/32 border border-sky-300/40 text-[10.5px] font-bold text-sky-100 flex items-center gap-1 transition-colors"
            >
              <CalendarDays className="w-3 h-3 text-sky-300" />
              <span>Weekly Planner</span>
            </button>
            {onChangeHomeWidgetsVisible && (
              <button
                type="button"
                onClick={() => onChangeHomeWidgetsVisible({ workAlarms: false })}
                title="Hide Work Alarms widget"
                className="opacity-0 group-hover/hw:opacity-100 p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/75 hover:text-white transition-all"
              >
                <EyeOff className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {todayWorkAlarms.length === 0 ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] border border-white/10 px-2.5 py-1.5">
            <span className="text-[11px] text-white/75 truncate">
              📅 No works scheduled for {todayDayName} yet — every slot gets emoji alarms
            </span>
            <button
              type="button"
              onClick={() => onOpenApp('study')}
              className="px-2 py-0.5 rounded-lg bg-sky-400/25 hover:bg-sky-400/40 border border-sky-300/40 text-[10.5px] font-bold text-sky-100 shrink-0"
            >
              + Add Work
            </button>
          </div>
        ) : (
          <div className="max-h-[124px] overflow-y-auto soundbeats-scroll space-y-1 pr-0.5">
            {todayWorkAlarms.map((task) => {
              const emoji = getWorkEmoji(task.category, task.title);
              const sMin = timeToMinutes(task.startTime);
              const rawEnd = timeToMinutes(task.endTime);
              const eMin = rawEnd <= sMin ? 1440 : rawEnd;
              const diffToStart = sMin - nowMinutes;
              const isActive = !task.completed && nowMinutes >= sMin && nowMinutes < eMin;
              const isSoon = !task.completed && diffToStart > 0 && diffToStart <= 15;

              let statusText = '';
              let statusClass = 'bg-white/10 border-white/15 text-white/70';
              if (task.completed) {
                statusText = '✅ Done';
                statusClass = 'bg-emerald-400/20 border-emerald-300/35 text-emerald-200';
              } else if (isActive) {
                statusText = '🔔 DUE NOW';
                statusClass = 'bg-amber-400 border-amber-300 text-slate-950 font-extrabold';
              } else if (isSoon) {
                statusText = `🔔 in ${diffToStart}m`;
                statusClass = 'bg-amber-400/25 border-amber-300/50 text-amber-100';
              } else if (diffToStart > 0) {
                const h = Math.floor(diffToStart / 60);
                const m = diffToStart % 60;
                statusText = `⏳ ${h > 0 ? `${h}h ${m}m` : `${m}m`}`;
                statusClass = 'bg-sky-400/20 border-sky-300/35 text-sky-100';
              } else {
                statusText = '⏰ Passed';
              }

              return (
                <div
                  key={task.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 transition-colors ${
                    isActive
                      ? 'bg-sky-400/18 border-sky-300/45'
                      : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/10'
                  } ${task.completed ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => onToggleStudyTask?.(task.id)}
                      aria-label={`Toggle ${task.title}`}
                      className="text-sky-300 hover:text-emerald-300 shrink-0"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-white/45" />
                      )}
                    </button>
                    <span className="text-[13px] shrink-0" aria-hidden="true">
                      {emoji}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={`text-[11.5px] font-semibold truncate ${
                          task.completed ? 'line-through text-white/55' : 'text-white/95'
                        }`}
                      >
                        {task.title}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-[10px] text-white/65 tabular-nums hidden sm:inline">
                      {formatTime12h(task.startTime)}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md border text-[9.5px] font-bold whitespace-nowrap ${statusClass}`}
                    >
                      {statusText}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>
      )}

      {/* 3. Live Widget Player (Charger-Style Music Play Animations Widget or Background Video) */}
      {homeWidgetsVisible.liveMedia && (somethingPlaying || (chargingConfig.musicWidgetChargerFx && Boolean(activeTrack))) && (
        <motion.div
          drag
          dragMomentum={false}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0, x: widgetPositions.liveMedia.x }}
          style={{ y: widgetPositions.liveMedia.y }}
          onDragEnd={(_, info) => moveWidgetBy('liveMedia', info.offset.x, info.offset.y)}
          className="group/hw relative z-30 w-full rounded-[26px] bg-white/[0.03] backdrop-blur-md border border-white/18 p-4 sm:p-5 text-white shadow-[0_14px_38px_rgba(0,0,0,0.18)] shrink-0 space-y-3 cursor-grab active:cursor-grabbing"
        >
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-white/12">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              {isVideoPlaying && !isPlaying
                ? 'Running · Background Video'
                : chargingConfig.musicWidgetChargerFx
                ? isPlaying
                  ? 'Music Play · Charger FX'
                  : 'Music Charger Animation Widget'
                : 'Now Playing · Music'}
            </span>
            <div className="flex items-center gap-1.5">
              {activeTrack && !isVideoPlaying && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeChargingConfig?.({
                      musicWidgetChargerFx: !chargingConfig.musicWidgetChargerFx,
                    })
                  }
                  className={`px-2.5 py-1 rounded-xl border text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                    chargingConfig.musicWidgetChargerFx
                      ? 'bg-purple-500/30 border-purple-300/45 text-purple-100'
                      : 'bg-white/10 hover:bg-white/20 border-white/15 text-white/80'
                  }`}
                >
                  {chargingConfig.musicWidgetChargerFx ? 'Charger FX: On' : 'Classic'}
                </button>
              )}
              <button
                type="button"
                onClick={onOpenWidgetList}
                className="px-2.5 py-1 rounded-full bg-white/12 hover:bg-white/22 border border-white/18 text-[11px] font-semibold text-white flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <LayoutGrid className="w-3 h-3 text-emerald-300" />
                <span>Widget List</span>
              </button>
              {onChangeHomeWidgetsVisible && (
                <button
                  type="button"
                  onClick={() => onChangeHomeWidgetsVisible({ liveMedia: false })}
                  title="Hide Live Player widget"
                  className="opacity-0 group-hover/hw:opacity-100 p-1.5 rounded-full bg-white/12 hover:bg-white/22 text-white/75 hover:text-white transition-all"
                >
                  <EyeOff className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {activeTrack && (isPlaying || (!isVideoPlaying && chargingConfig.musicWidgetChargerFx)) ? (
            chargingConfig.musicWidgetChargerFx ? (
              <ChargerMusicAnimationWidget
                activeTrack={activeTrack}
                isPlaying={isPlaying}
                currentTime={currentTime}
                styleId={chargingConfig.musicWidgetStyle}
                onChangeStyle={(style) => onChangeChargingConfig?.({ musicWidgetStyle: style })}
                onTogglePlay={onTogglePlay}
                onPrevTrack={onPrevTrack}
                onNextTrack={onNextTrack}
                onSeek={onSeek}
                recentTracks={recentTracks}
                onSelectTrack={onSelectTrack}
              />
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-3.5">
                  <img
                    src={activeTrack.cover || ASSETS.coverCoastalDrive}
                    alt={activeTrack.title}
                    className="w-14 h-14 rounded-2xl object-cover shadow-lg border border-white/25 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-bold text-white truncate">
                      {activeTrack.title}
                    </div>
                    <div className="text-[12px] text-white/70 truncate">
                      {activeTrack.artist} · {activeTrack.album}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={onPrevTrack}
                      aria-label="Previous Track"
                      className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/90 transition-colors"
                    >
                      <SkipBack className="w-4 h-4 fill-current" />
                    </button>
                    <button
                      type="button"
                      onClick={onTogglePlay}
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                      className="w-10 h-10 rounded-full bg-white text-slate-950 flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-transform"
                    >
                      {isPlaying ? (
                        <Pause className="w-4.5 h-4.5 fill-current" />
                      ) : (
                        <Play className="w-4.5 h-4.5 fill-current ml-0.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={onNextTrack}
                      aria-label="Next Track"
                      className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/90 transition-colors"
                    >
                      <SkipForward className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                </div>

                <ElasticScrubber
                  currentTime={currentTime}
                  duration={activeTrack.durationSec || 210}
                  onSeek={onSeek}
                  leftLabel={fmtTime(currentTime)}
                  rightLabel={fmtTime(activeTrack.durationSec || 210)}
                />

                {recentTracks.length > 1 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto soundbeats-scroll pt-0.5">
                    {recentTracks.slice(0, 5).map((item) => {
                      const current = item.id === activeTrack.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectTrack(item)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors border ${
                            current
                              ? 'bg-emerald-400/25 border-emerald-300/45 text-emerald-100'
                              : 'bg-white/8 border-white/12 text-white/75 hover:bg-white/16 hover:text-white'
                          }`}
                        >
                          {item.title}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )
          ) : (
            activeVideo && (
              <div className="flex items-center gap-3.5">
                <img
                  src={activeVideo.thumbnail || ASSETS.scenicValleyWallpaper}
                  alt={activeVideo.title}
                  className="w-16 h-11 rounded-xl object-cover border border-white/25 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-bold text-white truncate">{activeVideo.title}</div>
                  <div className="text-[11.5px] text-white/70 truncate flex items-center gap-1">
                    <Video className="w-3 h-3 text-sky-300" />
                    <span>Playing in background</span>
                  </div>
                </div>
                {onToggleVideoPlay && (
                  <button
                    type="button"
                    onClick={onToggleVideoPlay}
                    aria-label={isVideoPlaying ? 'Pause Video' : 'Play Video'}
                    className="w-10 h-10 rounded-full bg-white text-slate-950 flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-transform"
                  >
                    {isVideoPlaying ? (
                      <Pause className="w-4.5 h-4.5 fill-current" />
                    ) : (
                      <Play className="w-4.5 h-4.5 fill-current ml-0.5" />
                    )}
                  </button>
                )}
              </div>
            )
          )}
        </motion.div>
      )}

      {/* 4. Floating No-Margin Fingerprint */}
      {homeWidgetsVisible.lockFingerprint && (
      <motion.div
        drag
        dragMomentum={false}
        initial={false}
        animate={{ x: widgetPositions.lockFingerprint.x, y: widgetPositions.lockFingerprint.y }}
        onDragEnd={(_, info) => moveWidgetBy('lockFingerprint', info.offset.x, info.offset.y)}
        className="group/hw relative z-30 flex items-center justify-center pt-1 pb-2 shrink-0 cursor-grab active:cursor-grabbing"
      >
        {onChangeHomeWidgetsVisible && (
          <button
            type="button"
            onClick={() => onChangeHomeWidgetsVisible({ lockFingerprint: false })}
            title="Remove Fingerprint lock widget"
            className="opacity-0 group-hover/hw:opacity-100 absolute -right-8 p-1 rounded-full bg-slate-950/65 hover:bg-rose-500/80 border border-white/20 text-white/70 hover:text-white transition-all"
          >
            <EyeOff className="w-3 h-3" />
          </button>
        )}
        <motion.button
          type="button"
          onClick={onLockScreen}
          aria-label="Lock screen with fingerprint"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          className="relative cursor-pointer p-0 m-0 bg-transparent border-0 shadow-none focus:outline-none"
        >
          <img
            src={GIVEN_SYSTEM_ICONS.fingerprint}
            alt=""
            draggable={false}
            className="w-14 h-14 object-contain invert opacity-85 hover:opacity-100 drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-opacity"
          />
        </motion.button>
      </motion.div>
      )}
      </div>
    </div>
  );
};
