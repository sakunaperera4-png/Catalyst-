import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  BookOpen,
  Calculator,
  Camera,
  Film,
  Globe,
  LayoutGrid,
  MousePointer2,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Settings,
  SkipBack,
  SkipForward,
  Snowflake,
  Sparkles,
  StickyNote,
  Timer,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { ASSETS, type Track } from '../data/musicData';
import type { VideoItem } from '../data/videoData';
import {
  DEFAULT_CHARGING_CONFIG,
  DEFAULT_FOCUS_SCHEDULES,
  DEFAULT_HOME_WIDGETS,
  EDGE_EFFECTS,
  LINUX_CURSORS,
  SNOW_PALETTES,
  type ChargingAnimationConfig,
  type EdgeQuality,
  type EdgeVisualizerConfig,
  type FocusScheduleRule,
  type HomeWidgetKey,
  type HomeWidgetsVisibility,
  type LinuxCursorId,
  type MagicPointerConfig,
  type OsNotificationItem,
  type SnowSettingsConfig,
} from '../data/osEffects';
import { ChargerMusicAnimationWidget } from './ChargerMusicAnimationWidget';
import { ElasticScrubber } from './ElasticScrubber';
import type { ActiveMacApp } from './MacShellBar';
import { AiAssistantBar, type AiActionPayload } from './AiAssistantBar';

export type WidgetTab = 'live' | 'widgets' | 'notifs' | 'effects' | 'cursors';

interface RightWidgetPanelProps {
  initialTab?: WidgetTab;
  activeTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  onTogglePlay: () => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
  onSeekTrack: (sec: number) => void;
  activeVideo: VideoItem | null;
  isVideoPlaying: boolean;
  onToggleVideoPlay: () => void;
  onOpenVideoForeground: () => void;
  simultaneousAudio: boolean;
  onToggleSimultaneousAudio: () => void;
  notifications: OsNotificationItem[];
  onClearNotifications: () => void;
  onMarkAllNotifsRead?: () => void;
  onDismissNotif?: (id: string) => void;
  onSnoozeNotif?: (id: string, minutes: number) => void;
  onReplyNotif?: (id: string, text: string) => void;
  focusSchedules?: FocusScheduleRule[];
  onChangeFocusSchedules?: (next: FocusScheduleRule[]) => void;
  autoCloseOnHoverOff?: boolean;
  onCancelHoverAutoClose?: () => void;
  onCatchUpSystemAlerts?: () => void;
  onOpenAlarmStudio?: () => void;
  snowEnabled: boolean;
  onToggleSnow: () => void;
  snowConfig?: SnowSettingsConfig;
  onChangeSnowConfig?: (patch: Partial<SnowSettingsConfig>) => void;
  onClearSnowPile?: () => void;
  edgeConfig: EdgeVisualizerConfig;
  onChangeEdgeConfig: (patch: Partial<EdgeVisualizerConfig>) => void;
  chargingConfig?: ChargingAnimationConfig;
  onChangeChargingConfig?: (patch: Partial<ChargingAnimationConfig>) => void;
  cursorStyle: LinuxCursorId;
  onSelectCursor: (id: LinuxCursorId) => void;
  magicPointer?: MagicPointerConfig;
  onChangeMagicPointer?: (patch: Partial<MagicPointerConfig>) => void;
  onOpenApp: (app: ActiveMacApp) => void;
  homeWidgetsVisible?: HomeWidgetsVisibility;
  onChangeHomeWidgetsVisible?: (patch: Partial<HomeWidgetsVisibility>) => void;
  onResetWidgetPlacement?: () => void;
  onExecuteAiActions: (actions: AiActionPayload[]) => void;
  onSaveAiToNotes: (title: string, body: string) => void;
  onShowToast: (msg: string) => void;
  onClose: () => void;
}

function fmtSec(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const RightWidgetPanel: React.FC<RightWidgetPanelProps> = ({
  initialTab = 'live',
  activeTrack,
  isPlaying,
  currentTime,
  onTogglePlay,
  onNextTrack,
  onPrevTrack,
  onSeekTrack,
  activeVideo,
  isVideoPlaying,
  onToggleVideoPlay,
  onOpenVideoForeground,
  simultaneousAudio,
  onToggleSimultaneousAudio,
  notifications,
  onClearNotifications,
  onMarkAllNotifsRead,
  onDismissNotif,
  onSnoozeNotif,
  onReplyNotif,
  focusSchedules = DEFAULT_FOCUS_SCHEDULES,
  onChangeFocusSchedules,
  autoCloseOnHoverOff = true,
  onCancelHoverAutoClose,
  onCatchUpSystemAlerts,
  onOpenAlarmStudio,
  snowEnabled,
  onToggleSnow,
  snowConfig,
  onChangeSnowConfig,
  onClearSnowPile,
  edgeConfig,
  onChangeEdgeConfig,
  chargingConfig = DEFAULT_CHARGING_CONFIG,
  onChangeChargingConfig,
  cursorStyle,
  onSelectCursor,
  magicPointer,
  onChangeMagicPointer,
  onOpenApp,
  homeWidgetsVisible = DEFAULT_HOME_WIDGETS,
  onChangeHomeWidgetsVisible,
  onResetWidgetPlacement,
  onExecuteAiActions,
  onSaveAiToNotes,
  onShowToast,
  onClose,
}) => {
  const [tab, setTab] = useState<WidgetTab>(initialTab);
  const [widgetFilter, setWidgetFilter] = useState('');
  const [notifCategory, setNotifCategory] = useState<'all' | OsNotificationItem['category']>('all');
  const [notifSubTab, setNotifSubTab] = useState<'history' | 'focus'>('history');
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [snoozeMenuId, setSnoozeMenuId] = useState<string | null>(null);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleStart, setNewRuleStart] = useState('09:00');
  const [newRuleEnd, setNewRuleEnd] = useState('11:00');
  const hoverOffTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    return () => {
      if (hoverOffTimerRef.current) window.clearTimeout(hoverOffTimerRef.current);
    };
  }, []);

  const widgetDirectory: Array<{
    app: ActiveMacApp;
    name: string;
    desc: string;
    count: string;
    icon: React.ReactNode;
  }> = [
    {
      app: 'calculator',
      name: 'Complex Glass Calculator',
      desc: 'Scientific, Algebra, Finance & Units',
      count: '4 modes',
      icon: <Calculator className="w-4 h-4 text-sky-300" />,
    },
    {
      app: 'notes',
      name: 'Quick Notes',
      desc: 'Offline frosted sticky notes & clips',
      count: '1 widget',
      icon: <StickyNote className="w-4 h-4 text-emerald-300" />,
    },
    {
      app: 'study',
      name: '24×7 Study Planner & Graphs',
      desc: 'Hourly table, subject & day analytics',
      count: '4 views',
      icon: <BookOpen className="w-4 h-4 text-violet-300" />,
    },
    {
      app: 'zen-ring',
      name: 'Zen Ring & Focus Timer',
      desc: 'Inline Pomodoro ring & ambient Zen stage',
      count: '2 widgets',
      icon: <Timer className="w-4 h-4 text-emerald-300" />,
    },
    {
      app: 'music',
      name: 'Catalyst Music Stream',
      desc: 'YouTube Music & synced lyrics',
      count: '3 widgets',
      icon: <Music2 className="w-4 h-4 text-cyan-300" />,
    },
    {
      app: 'video',
      name: 'Background Video Stage',
      desc: 'Dual audio playback & Class Video Vault',
      count: '2 widgets',
      icon: <Video className="w-4 h-4 text-sky-300" />,
    },
    {
      app: 'photos',
      name: 'Catalyst Photos & Camera',
      desc: 'Capture photos, gallery lightbox & wallpaper',
      count: 'Camera',
      icon: <Camera className="w-4 h-4 text-rose-300" />,
    },
    {
      app: 'browser',
      name: 'Catalyst Web Reader',
      desc: 'Distraction-free web & handoff',
      count: '1 widget',
      icon: <Globe className="w-4 h-4 text-amber-300" />,
    },
    {
      app: 'settings',
      name: 'Adaptive Clock & OS Settings',
      desc: 'Wallpaper depth clock, glass & pointer',
      count: '6 panels',
      icon: <Settings className="w-4 h-4 text-white" />,
    },
  ];

  const filteredWidgets = widgetDirectory.filter((w) => {
    const q = widgetFilter.trim().toLowerCase();
    if (!q) return true;
    return w.name.toLowerCase().includes(q) || w.desc.toLowerCase().includes(q);
  });

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-transparent"
      onClick={onClose}
    >
      <motion.aside
        initial={{ x: '100%', opacity: 0.7 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: '100%', opacity: 0.7 }}
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => {
          onCancelHoverAutoClose?.();
          if (hoverOffTimerRef.current) {
            window.clearTimeout(hoverOffTimerRef.current);
            hoverOffTimerRef.current = null;
          }
        }}
        onMouseLeave={() => {
          if (tab === 'notifs' && autoCloseOnHoverOff) {
            if (hoverOffTimerRef.current) window.clearTimeout(hoverOffTimerRef.current);
            hoverOffTimerRef.current = window.setTimeout(() => {
              onClose();
            }, 260);
          }
        }}
        className="w-full max-w-[420px] h-full pt-10 pb-4 px-3.5 sm:px-4 bg-white/[0.03] backdrop-blur-2xl border-l border-white/22 text-white flex flex-col gap-3 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div>
            <h2 className="font-display text-[15px] font-bold text-white leading-tight">
              Catalyst Live Widgets &amp; Alerts
            </h2>
            <p className="text-[11px] text-white/60">
              Live Player · Widget List · Notifications · Visualizers
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close widget drawer"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-white/10 shrink-0 text-[10.5px] font-semibold">
          {(
            [
              { id: 'live', label: 'Player' },
              { id: 'widgets', label: 'Widgets' },
              { id: 'notifs', label: `Alerts (${notifications.length})` },
              { id: 'effects', label: 'Effects' },
              { id: 'cursors', label: 'Pointer' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-1.5 px-1 rounded-xl transition-colors truncate ${
                tab === t.id
                  ? 'bg-white text-slate-950 shadow'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Quick Apps + Snow Strip */}
        <div className="grid grid-cols-3 gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenApp('calculator');
            }}
            className="py-2 px-2.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/14 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Calculator className="w-3.5 h-3.5 text-sky-300" />
            <span>Calculator</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenApp('notes');
            }}
            className="py-2 px-2.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/14 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <StickyNote className="w-3.5 h-3.5 text-emerald-300" />
            <span>Quick Notes</span>
          </button>
          <button
            type="button"
            onClick={onToggleSnow}
            className={`py-2 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              snowEnabled
                ? 'bg-sky-400/25 border-sky-300/50 text-sky-100'
                : 'bg-white/10 hover:bg-white/18 border-white/14 text-white/80'
            }`}
          >
            <Snowflake className="w-3.5 h-3.5" />
            <span>Snow: {snowEnabled ? 'On' : 'Off'}</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll pr-1 space-y-3">
          {tab === 'live' && (
            <>
              {/* Live Music Widget Player — Charger-Style Music Play Animations */}
              <div className="rounded-2xl bg-white/[0.03] backdrop-blur-md border border-white/16 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-emerald-300">
                    <Music2 className="w-3.5 h-3.5" />
                    <span>Live Music Widget</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {activeTrack && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeChargingConfig?.({
                            musicWidgetChargerFx: !chargingConfig.musicWidgetChargerFx,
                          })
                        }
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border whitespace-nowrap ${
                          chargingConfig.musicWidgetChargerFx
                            ? 'bg-purple-500/30 border-purple-300/45 text-purple-100'
                            : 'bg-white/10 border-white/15 text-white/75'
                        }`}
                      >
                        {chargingConfig.musicWidgetChargerFx ? 'Charger FX' : 'Classic'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setTab('widgets')}
                      className="px-2 py-0.5 rounded-full bg-white/12 hover:bg-white/22 text-[10.5px] font-semibold text-white flex items-center gap-1"
                    >
                      <LayoutGrid className="w-3 h-3 text-emerald-300" />
                      <span>Widget List</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenApp('music');
                      }}
                      className="text-[11px] text-white/70 hover:text-white underline"
                    >
                      Open
                    </button>
                  </div>
                </div>

                {activeTrack ? (
                  chargingConfig.musicWidgetChargerFx ? (
                    <ChargerMusicAnimationWidget
                      compact
                      activeTrack={activeTrack}
                      isPlaying={isPlaying}
                      currentTime={currentTime}
                      styleId={chargingConfig.musicWidgetStyle}
                      onChangeStyle={(style) =>
                        onChangeChargingConfig?.({ musicWidgetStyle: style })
                      }
                      onTogglePlay={onTogglePlay}
                      onPrevTrack={onPrevTrack}
                      onNextTrack={onNextTrack}
                      onSeek={onSeekTrack}
                    />
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <img
                          src={activeTrack.cover || ASSETS.coverCoastalDrive}
                          alt={activeTrack.title}
                          className="w-12 h-12 rounded-xl object-cover border border-white/20 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-bold truncate">{activeTrack.title}</div>
                          <div className="text-[11px] text-white/65 truncate">{activeTrack.artist}</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={onPrevTrack}
                            aria-label="Prev track"
                            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
                          >
                            <SkipBack className="w-3.5 h-3.5 fill-current" />
                          </button>
                          <button
                            type="button"
                            onClick={onTogglePlay}
                            aria-label={isPlaying ? 'Pause' : 'Play'}
                            className="w-9 h-9 rounded-full bg-white text-slate-950 flex items-center justify-center shadow"
                          >
                            {isPlaying ? (
                              <Pause className="w-4 h-4 fill-current" />
                            ) : (
                              <Play className="w-4 h-4 fill-current ml-0.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={onNextTrack}
                            aria-label="Next track"
                            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
                          >
                            <SkipForward className="w-3.5 h-3.5 fill-current" />
                          </button>
                        </div>
                      </div>
                      <ElasticScrubber
                        currentTime={currentTime}
                        duration={activeTrack.durationSec || 210}
                        onSeek={onSeekTrack}
                        leftLabel={fmtSec(currentTime)}
                        rightLabel={fmtSec(activeTrack.durationSec || 210)}
                        compact
                      />
                    </>
                  )
                ) : (
                  <p className="text-[12px] text-white/60">
                    No active track yet. Open Music to search YouTube Music or load local audio.
                  </p>
                )}
              </div>

              {/* Background Video Live Widget */}
              <div className="semii-carved-card rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-sky-300">
                    <Film className="w-3.5 h-3.5" />
                    <span>Background Video Player</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTab('widgets')}
                      className="px-2 py-0.5 rounded-full bg-white/12 hover:bg-white/22 text-[10.5px] font-semibold text-white flex items-center gap-1"
                    >
                      <LayoutGrid className="w-3 h-3 text-sky-300" />
                      <span>Widget List</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenVideoForeground();
                      }}
                      className="text-[11px] text-white/70 hover:text-white underline"
                    >
                      Open
                    </button>
                  </div>
                </div>

                {activeVideo ? (
                  <div className="flex items-center gap-3">
                    <img
                      src={activeVideo.thumbnail || ASSETS.scenicValleyWallpaper}
                      alt={activeVideo.title}
                      className="w-16 h-10 rounded-lg object-cover border border-white/20 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] font-semibold truncate">{activeVideo.title}</div>
                      <div className="text-[10.5px] text-white/60 truncate">
                        {isVideoPlaying ? 'Running in background' : 'Paused'} · {activeVideo.sourceKind.toUpperCase()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleVideoPlay}
                      aria-label={isVideoPlaying ? 'Pause video' : 'Play video'}
                      className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0"
                    >
                      {isVideoPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 text-[12px] text-white/65">
                    <span>No video loaded yet.</span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenVideoForeground();
                      }}
                      className="px-2.5 py-1 rounded-full bg-white/12 hover:bg-white/20 text-white text-[11px] font-semibold flex items-center gap-1"
                    >
                      <Video className="w-3 h-3" />
                      <span>Load Video</span>
                    </button>
                  </div>
                )}

                <label className="flex items-center justify-between pt-1.5 border-t border-white/10 text-[11.5px] text-white/80 cursor-pointer">
                  <span>Play Music &amp; Video Simultaneously</span>
                  <input
                    type="checkbox"
                    checked={simultaneousAudio}
                    onChange={onToggleSimultaneousAudio}
                    className="w-4 h-4 accent-emerald-400"
                  />
                </label>
              </div>

              {/* My AI Quick Bar right inside Widget Drawer */}
              <div className="pt-1">
                <AiAssistantBar
                  activeApp={null}
                  nowPlayingTitle={activeTrack ? activeTrack.title : 'Catalyst'}
                  onExecuteActions={onExecuteAiActions}
                  onSaveToNotes={onSaveAiToNotes}
                  onOpenCalculator={() => {
                    onClose();
                    onOpenApp('calculator');
                  }}
                  onShowToast={onShowToast}
                />
              </div>
            </>
          )}

          {/* Googlebook-Inspired Widget Directory List */}
          {tab === 'widgets' && (
            <div className="space-y-3">
              {onChangeHomeWidgetsVisible && (
                <div className="rounded-2xl bg-white/[0.06] border border-white/15 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-bold text-white">
                      Home Screen Widgets
                    </span>
                    <div className="flex items-center gap-1.5">
                      {onResetWidgetPlacement && (
                        <button
                          type="button"
                          onClick={onResetWidgetPlacement}
                          className="px-2 py-0.5 rounded-lg bg-sky-400/20 hover:bg-sky-400/35 border border-sky-300/35 text-[10.5px] font-semibold text-sky-100 flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset Place</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onChangeHomeWidgetsVisible({ ...DEFAULT_HOME_WIDGETS })}
                        className="px-2 py-0.5 rounded-lg bg-emerald-400/20 hover:bg-emerald-400/35 text-[10.5px] font-semibold text-emerald-100"
                      >
                        Add All
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { key: 'clock', label: 'Home Clock' },
                        { key: 'aiBar', label: 'AI Search Bar' },
                        { key: 'zenRing', label: 'Zen Ring' },
                        { key: 'workAlarms', label: 'Work Alarms' },
                        { key: 'liveMedia', label: 'Music Player' },
                        { key: 'lockFingerprint', label: 'Lock Button' },
                      ] as Array<{ key: HomeWidgetKey; label: string }>
                    ).map((hw) => {
                      const shown = homeWidgetsVisible[hw.key];
                      return (
                        <button
                          key={hw.key}
                          type="button"
                          onClick={() => onChangeHomeWidgetsVisible({ [hw.key]: !shown })}
                          className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center justify-between transition-colors ${
                            shown
                              ? 'bg-emerald-400/20 border-emerald-300/45 text-white'
                              : 'bg-white/6 border-white/12 text-white/65 hover:bg-white/12'
                          }`}
                        >
                          <span className="truncate">{hw.label}</span>
                          <span className={shown ? 'text-emerald-300' : 'text-sky-300'}>
                            {shown ? 'On' : '+ Add'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-1.5 text-[12px] font-bold text-white/90">
                  <LayoutGrid className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Widget List Directory</span>
                </div>
                <span className="text-[10.5px] text-white/55">{filteredWidgets.length} apps</span>
              </div>

              <input
                type="text"
                value={widgetFilter}
                onChange={(e) => setWidgetFilter(e.target.value)}
                placeholder="Filter widgets..."
                className="w-full h-9 px-3 rounded-xl bg-white/[0.08] border border-white/15 text-[12px] text-white placeholder:text-white/45 outline-none focus:border-emerald-300"
              />

              <div className="space-y-1.5">
                {filteredWidgets.map((w) => (
                  <button
                    key={w.app}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenApp(w.app);
                    }}
                    className="w-full rounded-2xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/14 p-3 flex items-center justify-between gap-3 text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                        {w.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-bold text-white truncate">{w.name}</div>
                        <div className="text-[10.5px] text-white/60 truncate">{w.desc}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-200 bg-emerald-400/15 px-2 py-0.5 rounded-full shrink-0">
                      {w.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* True Notification History (Grouped, Snooze, Reply) & Automatic Focus Schedules */}
          {tab === 'notifs' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5 gap-2">
                <div className="flex items-center gap-1 p-0.5 rounded-xl bg-white/10">
                  <button
                    type="button"
                    onClick={() => setNotifSubTab('history')}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold transition-colors ${
                      notifSubTab === 'history'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    History ({notifications.filter((n) => !n.snoozedUntil || n.snoozedUntil <= Date.now()).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifSubTab('focus')}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold transition-colors ${
                      notifSubTab === 'focus'
                        ? 'bg-indigo-400 text-slate-950'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    Focus Schedules ({focusSchedules.filter((r) => r.enabled).length})
                  </button>
                </div>

                {notifSubTab === 'history' && (
                  <div className="flex items-center gap-1.5">
                    {onMarkAllNotifsRead && notifications.some((n) => !n.read) && (
                      <button
                        type="button"
                        onClick={onMarkAllNotifsRead}
                        className="px-2 py-0.5 rounded-lg bg-sky-400/20 hover:bg-sky-400/35 text-sky-200 text-[10px] font-semibold"
                      >
                        Mark Read
                      </button>
                    )}
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearNotifications}
                        className="flex items-center gap-1 text-[10.5px] text-white/60 hover:text-rose-300"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Clear</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {notifSubTab === 'focus' ? (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-white/65 px-1">
                    Enabled schedules automatically activate Focus / Do Not Disturb during the selected hours and days.
                  </p>
                  {focusSchedules.map((rule) => {
                    const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
                    return (
                      <div
                        key={rule.id}
                        className="rounded-2xl bg-white/[0.08] border border-white/14 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-[12px] font-bold text-white">{rule.name}</div>
                            <div className="text-[10px] font-mono text-indigo-200/85 tabular-nums">
                              {rule.startTime} – {rule.endTime}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={rule.enabled}
                              onChange={() =>
                                onChangeFocusSchedules?.(
                                  focusSchedules.map((r) =>
                                    r.id === rule.id ? { ...r, enabled: !r.enabled } : r
                                  )
                                )
                              }
                              className="w-4 h-4 accent-indigo-400 cursor-pointer"
                              aria-label={`Toggle ${rule.name}`}
                            />
                            {!rule.id.startsWith('focus-') && (
                              <button
                                type="button"
                                onClick={() =>
                                  onChangeFocusSchedules?.(
                                    focusSchedules.filter((r) => r.id !== rule.id)
                                  )
                                }
                                className="text-white/45 hover:text-rose-300"
                                aria-label="Delete schedule"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          {dayLabels.map((lbl, idx) => {
                            const activeDay = rule.days.includes(idx);
                            return (
                              <button
                                key={`${rule.id}-d-${idx}`}
                                type="button"
                                onClick={() => {
                                  const nextDays = activeDay
                                    ? rule.days.filter((d) => d !== idx)
                                    : [...rule.days, idx].sort();
                                  onChangeFocusSchedules?.(
                                    focusSchedules.map((r) =>
                                      r.id === rule.id ? { ...r, days: nextDays } : r
                                    )
                                  );
                                }}
                                className={`w-6 h-6 rounded-md text-[10px] font-bold transition-colors ${
                                  activeDay
                                    ? 'bg-indigo-400 text-slate-950'
                                    : 'bg-white/8 text-white/50 hover:bg-white/16'
                                }`}
                              >
                                {lbl}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="text-[9.5px] text-white/45 mr-1">Mute:</span>
                          {(['system', 'study', 'media', 'ai'] as const).map((cat) => {
                            const muted = rule.mutedCategories.includes(cat);
                            return (
                              <button
                                key={`${rule.id}-c-${cat}`}
                                type="button"
                                onClick={() => {
                                  const nextCats = muted
                                    ? rule.mutedCategories.filter((c) => c !== cat)
                                    : [...rule.mutedCategories, cat];
                                  onChangeFocusSchedules?.(
                                    focusSchedules.map((r) =>
                                      r.id === rule.id
                                        ? { ...r, mutedCategories: nextCats }
                                        : r
                                    )
                                  );
                                }}
                                className={`px-2 py-0.5 rounded-md text-[9.5px] font-semibold capitalize ${
                                  muted
                                    ? 'bg-rose-400/25 text-rose-100 border border-rose-300/35'
                                    : 'bg-white/8 text-white/55'
                                }`}
                              >
                                {cat}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {/* Add Custom Schedule */}
                  <div className="rounded-2xl bg-white/[0.06] border border-white/12 p-3 space-y-2">
                    <div className="text-[11px] font-bold text-white/85">Add Focus Schedule</div>
                    <input
                      type="text"
                      value={newRuleName}
                      onChange={(e) => setNewRuleName(e.target.value)}
                      placeholder="Rule name (e.g. Reading Hour)"
                      className="w-full px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-[11.5px] text-white placeholder:text-white/45 outline-none"
                    />
                    <div className="flex items-center gap-2 text-[11px]">
                      <input
                        type="time"
                        value={newRuleStart}
                        onChange={(e) => setNewRuleStart(e.target.value)}
                        className="flex-1 px-2 py-1 rounded-lg bg-white/10 border border-white/15 text-white"
                      />
                      <span className="text-white/50">to</span>
                      <input
                        type="time"
                        value={newRuleEnd}
                        onChange={(e) => setNewRuleEnd(e.target.value)}
                        className="flex-1 px-2 py-1 rounded-lg bg-white/10 border border-white/15 text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const name = newRuleName.trim();
                        if (!name) return;
                        onChangeFocusSchedules?.([
                          ...focusSchedules,
                          {
                            id: `custom-${Date.now()}`,
                            name,
                            enabled: true,
                            startTime: newRuleStart,
                            endTime: newRuleEnd,
                            days: [1, 2, 3, 4, 5],
                            mutedCategories: ['system', 'media'],
                          },
                        ]);
                        setNewRuleName('');
                        onShowToast(`Added Focus rule "${name}"`);
                      }}
                      className="w-full py-1.5 rounded-xl bg-indigo-400 hover:bg-indigo-300 text-slate-950 font-bold text-[11px]"
                    >
                      Add Schedule
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-1 px-0.5 flex-wrap">
                    <div className="flex items-center gap-1 flex-wrap">
                      {(['all', 'system', 'study', 'media', 'ai'] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setNotifCategory(cat)}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold capitalize transition-colors ${
                            notifCategory === cat
                              ? 'bg-white text-slate-950'
                              : 'bg-white/8 text-white/70 hover:bg-white/15 hover:text-white'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      {onCatchUpSystemAlerts && (
                        <button
                          type="button"
                          onClick={onCatchUpSystemAlerts}
                          className="px-2 py-0.5 rounded-lg bg-emerald-400/20 hover:bg-emerald-400/35 text-emerald-200 text-[10px] font-semibold"
                        >
                          Catch Up
                        </button>
                      )}
                      {onOpenAlarmStudio && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenAlarmStudio();
                          }}
                          className="px-2 py-0.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/35 text-amber-200 text-[10px] font-semibold"
                        >
                          Alarms
                        </button>
                      )}
                    </div>
                  </div>

                  {(() => {
                    const nowTs = Date.now();
                    const visible = notifications.filter(
                      (n) => !n.snoozedUntil || n.snoozedUntil <= nowTs
                    );
                    const filteredNotifs =
                      notifCategory === 'all'
                        ? visible
                        : visible.filter((n) => n.category === notifCategory);
                    if (filteredNotifs.length === 0) {
                      return (
                        <div className="rounded-2xl bg-white/[0.06] border border-white/12 p-6 text-center text-[12px] text-white/60">
                          No notifications in this category. Timers, media events, alerts, and replies appear grouped here.
                        </div>
                      );
                    }
                    const grouped = filteredNotifs.reduce<Record<string, OsNotificationItem[]>>(
                      (acc, item) => {
                        if (!acc[item.category]) acc[item.category] = [];
                        acc[item.category].push(item);
                        return acc;
                      },
                      {}
                    );
                    return Object.entries(grouped).map(([cat, items]) => (
                      <div key={cat} className="space-y-1.5">
                        <div className="flex items-center justify-between px-1 pt-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-white/55">
                            {cat}
                          </span>
                          <span className="text-[9.5px] font-mono text-emerald-300/80 tabular-nums">
                            {items.filter((i) => !i.read).length} unread · {items.length}
                          </span>
                        </div>
                        {items.map((n) => (
                          <div
                            key={n.id}
                            className={`rounded-2xl border p-3 space-y-1.5 transition-colors ${
                              n.read
                                ? 'bg-white/[0.04] border-white/10'
                                : 'bg-white/[0.09] border-emerald-300/25'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {!n.read && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                                )}
                                <span className="text-[12px] font-bold text-emerald-200 truncate">
                                  {n.title}
                                </span>
                              </div>
                              <span className="text-[10px] font-mono text-white/50 shrink-0 tabular-nums">
                                {n.timestamp}
                              </span>
                            </div>
                            <p className="text-[11.5px] text-white/80 leading-snug">{n.body}</p>

                            {n.replies && n.replies.length > 0 && (
                              <div className="pl-2.5 border-l-2 border-sky-400/40 space-y-0.5 pt-0.5">
                                {n.replies.map((r, rIdx) => (
                                  <div key={rIdx} className="text-[10.5px] text-sky-100/90">
                                    <span className="font-semibold">Reply:</span> {r.text}{' '}
                                    <span className="text-white/40 font-mono">{r.at}</span>
                                  </div>
                                ))}
                              </div>
                            )}

                            <div className="flex items-center gap-1.5 pt-0.5 flex-wrap">
                              {onReplyNotif && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReplyOpenId(replyOpenId === n.id ? null : n.id);
                                    setReplyText('');
                                    setSnoozeMenuId(null);
                                  }}
                                  className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-white/85"
                                >
                                  Reply
                                </button>
                              )}
                              {onSnoozeNotif && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSnoozeMenuId(snoozeMenuId === n.id ? null : n.id);
                                    setReplyOpenId(null);
                                  }}
                                  className="px-2 py-0.5 rounded-lg bg-amber-400/18 hover:bg-amber-400/30 text-[10px] font-semibold text-amber-100"
                                >
                                  Snooze
                                </button>
                              )}
                              {onDismissNotif && (
                                <button
                                  type="button"
                                  onClick={() => onDismissNotif(n.id)}
                                  className="px-2 py-0.5 rounded-lg bg-white/8 hover:bg-rose-500/25 text-[10px] font-semibold text-white/60 hover:text-rose-100 ml-auto"
                                >
                                  Dismiss
                                </button>
                              )}
                            </div>

                            {snoozeMenuId === n.id && onSnoozeNotif && (
                              <div className="flex items-center gap-1.5 pt-1">
                                {[
                                  { label: '15m', mins: 15 },
                                  { label: '1h', mins: 60 },
                                  { label: 'Tomorrow', mins: 60 * 18 },
                                ].map((opt) => (
                                  <button
                                    key={opt.label}
                                    type="button"
                                    onClick={() => {
                                      onSnoozeNotif(n.id, opt.mins);
                                      setSnoozeMenuId(null);
                                    }}
                                    className="px-2 py-0.5 rounded-lg bg-amber-400/25 hover:bg-amber-400/40 text-amber-100 text-[10px] font-semibold"
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            )}

                            {replyOpenId === n.id && onReplyNotif && (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  if (!replyText.trim()) return;
                                  onReplyNotif(n.id, replyText.trim());
                                  setReplyText('');
                                  setReplyOpenId(null);
                                }}
                                className="flex items-center gap-1.5 pt-1"
                              >
                                <input
                                  type="text"
                                  value={replyText}
                                  onChange={(e) => setReplyText(e.target.value)}
                                  placeholder="Type quick reply…"
                                  className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-[11px] text-white outline-none focus:border-sky-300"
                                />
                                <button
                                  type="submit"
                                  className="px-2.5 py-1 rounded-lg bg-sky-400 text-slate-950 text-[10.5px] font-bold"
                                >
                                  Send
                                </button>
                              </form>
                            )}
                          </div>
                        ))}
                      </div>
                    ));
                  })()}
                </>
              )}
            </div>
          )}

          {/* Snow Palettes + 10 Music Visualizer Edge Effects */}
          {tab === 'effects' && (
            <div className="space-y-3.5">
              {snowConfig && onChangeSnowConfig && (
                <div className="rounded-2xl bg-white/[0.07] border border-white/14 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-bold flex items-center gap-1.5">
                      <Snowflake className="w-4 h-4 text-sky-300" />
                      <span>Audio-Reactive Snow Palette</span>
                    </span>
                    {onClearSnowPile && (
                      <button
                        type="button"
                        onClick={onClearSnowPile}
                        className="px-2.5 py-0.5 rounded-full bg-white/12 hover:bg-white/22 text-[10.5px] font-semibold text-white"
                      >
                        Melt Bottom Snow
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['bottom-fountain', 'top-rain'] as const).map((mode) => {
                      const active = (snowConfig.emitterMode || 'bottom-fountain') === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => onChangeSnowConfig({ emitterMode: mode })}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                            active
                              ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                              : 'bg-white/6 border-white/10 text-white/75 hover:bg-white/12'
                          }`}
                        >
                          {mode === 'bottom-fountain' ? 'Bottom One-Place' : 'Top Snowfall'}
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SNOW_PALETTES.map((pal) => {
                      const active = snowConfig.palette === pal.id;
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() =>
                            onChangeSnowConfig({
                              palette: pal.id,
                              syncWithMusicWidget: pal.id === 'music-widget',
                            })
                          }
                          className={`px-2.5 py-1.5 rounded-xl text-left text-[11px] font-semibold border flex items-center justify-between gap-1.5 ${
                            active
                              ? 'bg-sky-400/25 border-sky-300/60 text-white'
                              : 'bg-white/6 border-white/10 text-white/75 hover:bg-white/12'
                          }`}
                        >
                          <span className="truncate">{pal.name}</span>
                          <span className="flex items-center gap-0.5 shrink-0">
                            {pal.colors.slice(0, 3).map((hex, i) => (
                              <span
                                key={i}
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-white/[0.07] border border-white/14 p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-bold flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-300" />
                    <span>Edge Visualizer Controls</span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeEdgeConfig({
                        effectId: edgeConfig.effectId === 'off' ? 'firefly' : 'off',
                      })
                    }
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      edgeConfig.effectId !== 'off'
                        ? 'bg-emerald-400 text-emerald-950'
                        : 'bg-white/15 text-white/75'
                    }`}
                  >
                    {edgeConfig.effectId === 'off' ? 'Off' : 'Active'}
                  </button>
                </div>

                {/* Quality */}
                <div className="space-y-1">
                  <div className="text-[11px] text-white/65">Render Quality</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['low', 'medium', 'high'] as EdgeQuality[]).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onChangeEdgeConfig({ quality: q })}
                        className={`py-1.5 rounded-xl text-[11px] font-semibold capitalize border transition-colors ${
                          edgeConfig.quality === q
                            ? 'bg-emerald-400 text-emerald-950 border-transparent'
                            : 'bg-white/8 border-white/12 text-white/75'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Size / Thickness */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-white/70">Edge Size / Glow</span>
                    <span className="font-mono text-emerald-200">{edgeConfig.size}px</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={26}
                    value={edgeConfig.size}
                    onChange={(e) => onChangeEdgeConfig({ size: Number(e.target.value) })}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>

                {/* Color Mode & Custom Picker */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-white/70">Edge Color</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onChangeEdgeConfig({ colorMode: 'track' })}
                        className={`px-2 py-0.5 rounded-lg text-[10.5px] font-semibold ${
                          edgeConfig.colorMode === 'track'
                            ? 'bg-emerald-400 text-emerald-950'
                            : 'bg-white/10 text-white/75'
                        }`}
                      >
                        Track Aura
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeEdgeConfig({ colorMode: 'custom' })}
                        className={`px-2 py-0.5 rounded-lg text-[10.5px] font-semibold ${
                          edgeConfig.colorMode === 'custom'
                            ? 'bg-emerald-400 text-emerald-950'
                            : 'bg-white/10 text-white/75'
                        }`}
                      >
                        Custom
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {['#6ee7b7', '#38bdf8', '#a855f7', '#fb7185', '#fbbf24', '#ffffff'].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          onChangeEdgeConfig({ colorMode: 'custom', customColor: hex })
                        }
                        aria-label={`Color ${hex}`}
                        className={`w-6 h-6 rounded-full border ${
                          edgeConfig.colorMode === 'custom' &&
                          edgeConfig.customColor.toLowerCase() === hex
                            ? 'ring-2 ring-white scale-110'
                            : 'border-white/30'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <input
                      type="color"
                      value={edgeConfig.customColor}
                      onChange={(e) =>
                        onChangeEdgeConfig({ colorMode: 'custom', customColor: e.target.value })
                      }
                      aria-label="Custom edge color picker"
                      className="w-7 h-7 rounded-lg bg-transparent border-0 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* 10 Ambient & Music Effects Picker */}
              <div className="space-y-1.5">
                <div className="text-[11.5px] font-bold text-white/85 px-0.5">
                  10 Ambient &amp; Music Effects
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeEdgeConfig({ effectId: 'off' })}
                    className={`rounded-xl px-3 py-2 text-left border text-[12px] transition-colors ${
                      edgeConfig.effectId === 'off'
                        ? 'bg-white/20 border-white/45 font-bold'
                        : 'bg-white/6 border-white/10 text-white/70 hover:bg-white/12'
                    }`}
                  >
                    Off (Clean Border)
                  </button>
                  {EDGE_EFFECTS.map((eff) => {
                    const active = edgeConfig.effectId === eff.id;
                    return (
                      <button
                        key={eff.id}
                        type="button"
                        onClick={() => onChangeEdgeConfig({ effectId: eff.id })}
                        className={`rounded-xl px-3 py-2 text-left border flex items-center justify-between gap-2 transition-colors ${
                          active
                            ? 'bg-emerald-400/20 border-emerald-300/60 text-white'
                            : 'bg-white/6 border-white/10 text-white/80 hover:bg-white/12'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[12px] font-semibold truncate">{eff.name}</div>
                          <div className="text-[10.5px] text-white/60 truncate">{eff.desc}</div>
                        </div>
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/40"
                          style={{ backgroundColor: eff.defaultColor }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Googlebook Magic Pointer + 10 Linux Mouse Cursor Styles */}
          {tab === 'cursors' && (
            <div className="space-y-3">
              {magicPointer && onChangeMagicPointer && (
                <div className="rounded-2xl bg-sky-400/12 border border-sky-300/30 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-sky-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Googlebook Magic Pointer</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeMagicPointer({ enabled: !magicPointer.enabled })}
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                        magicPointer.enabled
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-white/12 text-white/75'
                      }`}
                    >
                      {magicPointer.enabled ? 'On' : 'Off'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <label className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/8 cursor-pointer">
                      <span>Trail</span>
                      <input
                        type="checkbox"
                        checked={magicPointer.trailEnabled}
                        onChange={(e) => onChangeMagicPointer({ trailEnabled: e.target.checked })}
                        className="accent-sky-400"
                      />
                    </label>
                    <label className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/8 cursor-pointer">
                      <span>Aura Glow</span>
                      <input
                        type="checkbox"
                        checked={magicPointer.glowEnabled}
                        onChange={(e) => onChangeMagicPointer({ glowEnabled: e.target.checked })}
                        className="accent-sky-400"
                      />
                    </label>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-1.5 text-[12px] font-bold text-white/90 px-0.5">
                <MousePointer2 className="w-3.5 h-3.5 text-emerald-300" />
                <span>10 Linux Desktop Cursor Styles</span>
              </div>

              <button
                type="button"
                onClick={() => onSelectCursor('default')}
                className={`w-full rounded-xl px-3 py-2.5 text-left border text-[12px] flex items-center justify-between ${
                  cursorStyle === 'default'
                    ? 'bg-emerald-400/20 border-emerald-300/60 font-bold'
                    : 'bg-white/6 border-white/10 text-white/80 hover:bg-white/12'
                }`}
              >
                <span>System Default Pointer</span>
                <span className="text-[10.5px] text-white/55">OS Native</span>
              </button>

              <div className="grid grid-cols-1 gap-1.5">
                {LINUX_CURSORS.map((cur) => {
                  const active = cursorStyle === cur.id;
                  return (
                    <button
                      key={cur.id}
                      type="button"
                      onClick={() => onSelectCursor(cur.id)}
                      className={`w-full rounded-xl px-3 py-2 text-left border flex items-center justify-between gap-2.5 transition-colors ${
                        active
                          ? 'bg-emerald-400/20 border-emerald-300/60 text-white'
                          : 'bg-white/6 border-white/10 text-white/80 hover:bg-white/12'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center border border-white/25 shrink-0"
                          style={{ backgroundColor: cur.previewBg }}
                        >
                          <MousePointer2 className="w-3.5 h-3.5 text-white" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[12px] font-semibold truncate">{cur.name}</div>
                          <div className="text-[10px] text-white/55">{cur.distro}</div>
                        </div>
                      </div>
                      {active && (
                        <span className="text-[10px] font-bold text-emerald-300">Active</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </motion.aside>
    </div>
  );
};
