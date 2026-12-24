import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlarmClock,
  Bell,
  ChevronLeft,
  ChevronRight,
  GripHorizontal,
  Pause,
  Pin,
  Play,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import type { Track } from '../data/musicData';

interface LeftFloatingWidgetBarProps {
  visible: boolean;
  activeTrack: Track | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  nextAlarmLabel: string | null;
  onOpenAlarmStudio: () => void;
  pomodoroBadge: string | null;
  onOpenPomodoro: () => void;
  notificationCount: number;
  onOpenNotifications: () => void;
  grantedPermissionsCount: number;
  totalPermissionsCount: number;
  onOpenPermissions: () => void;
}

const FLOAT_POS_STORAGE_KEY = 'catalyst_left_widget_bar_pos_v1';

export const LeftFloatingWidgetBar: React.FC<LeftFloatingWidgetBarProps> = ({
  visible,
  activeTrack,
  isPlaying,
  onTogglePlay,
  nextAlarmLabel,
  onOpenAlarmStudio,
  pomodoroBadge,
  onOpenPomodoro,
  notificationCount,
  onOpenNotifications,
  grantedPermissionsCount,
  totalPermissionsCount,
  onOpenPermissions,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [floatingMode, setFloatingMode] = useState(false);
  const [timeStr, setTimeStr] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    try {
      const raw = window.localStorage.getItem(FLOAT_POS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { x?: number; y?: number };
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          return { x: parsed.x, y: parsed.y };
        }
      }
    } catch {
      // ignore
    }
    return { x: 16, y: 120 };
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeStr(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    }, 10000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(FLOAT_POS_STORAGE_KEY, JSON.stringify(pos));
    } catch {
      // ignore
    }
  }, [pos]);

  if (!visible) return null;

  if (collapsed && !floatingMode) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        title="Expand Left Widget Bar"
        aria-label="Expand Left Widget Bar"
        className="fixed left-1.5 top-1/2 -translate-y-1/2 z-30 h-20 w-5 rounded-full bg-slate-950/55 hover:bg-slate-950/80 backdrop-blur-2xl border border-white/20 text-white/80 hover:text-white flex items-center justify-center shadow-lg transition-all"
      >
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    );
  }

  return (
    <motion.aside
      aria-label="Left Floating Widget Bar"
      drag={floatingMode}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        if (!floatingMode) return;
        setPos((prev) => ({
          x: Math.max(8, Math.min(window.innerWidth - 220, prev.x + info.offset.x)),
          y: Math.max(48, Math.min(window.innerHeight - 280, prev.y + info.offset.y)),
        }));
      }}
      style={
        floatingMode
          ? { left: pos.x, top: pos.y }
          : undefined
      }
      className={`${
        floatingMode
          ? 'fixed z-30 w-[196px]'
          : 'fixed left-2.5 top-1/2 -translate-y-1/2 z-30 w-[184px] hidden xl:flex'
      } flex flex-col gap-2 p-2.5 rounded-[22px] bg-slate-950/52 backdrop-blur-3xl border border-white/22 shadow-[0_18px_48px_rgba(0,0,0,0.45)] text-white select-none`}
    >
      {/* Bar Header: Pin vs Float + Collapse */}
      <div className="flex items-center justify-between gap-1 px-1">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/70">
          {floatingMode && <GripHorizontal className="w-3.5 h-3.5 text-emerald-300 cursor-grab" />}
          <span>Widgets</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setFloatingMode((v) => !v)}
            title={floatingMode ? 'Dock back to Left Edge' : 'Float & Drag Widget Bar'}
            className={`p-1 rounded-lg transition-colors ${
              floatingMode
                ? 'bg-emerald-400/25 text-emerald-200'
                : 'hover:bg-white/15 text-white/70'
            }`}
          >
            <Pin className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => {
              setFloatingMode(false);
              setCollapsed(true);
            }}
            title="Collapse Widget Bar"
            className="p-1 rounded-lg hover:bg-white/15 text-white/70"
          >
            <ChevronLeft className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Live Clock Widget */}
      <div className="rounded-2xl bg-white/10 border border-white/14 px-3 py-2">
        <div className="text-[20px] font-display font-extrabold leading-none tabular-nums">
          {timeStr}
        </div>
        <div className="text-[10px] text-white/65 mt-1">
          {new Date().toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
        </div>
      </div>

      {/* Alarm Clocks Widget */}
      <button
        type="button"
        onClick={onOpenAlarmStudio}
        className="rounded-2xl bg-amber-400/14 hover:bg-amber-400/22 border border-amber-300/30 px-3 py-2 text-left transition-colors"
      >
        <div className="flex items-center justify-between text-[10.5px] font-bold text-amber-200">
          <span className="flex items-center gap-1">
            <AlarmClock className="w-3.5 h-3.5" />
            <span>Alarm Clock</span>
          </span>
        </div>
        <div className="text-[11px] font-semibold text-white truncate mt-0.5">
          {nextAlarmLabel || 'Add long-song alarm'}
        </div>
      </button>

      {/* Now Playing Mini Widget */}
      <div className="rounded-2xl bg-white/10 border border-white/14 px-2.5 py-2 flex items-center gap-2">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="w-7 h-7 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shrink-0 hover:scale-105 transition-transform"
        >
          {isPlaying ? (
            <Pause className="w-3.5 h-3.5 fill-current" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold truncate">
            {activeTrack?.title || 'Ready to Play'}
          </div>
          <div className="text-[9.5px] text-white/60 truncate">
            {activeTrack?.artist || 'Catalyst Music'}
          </div>
        </div>
      </div>

      {/* Quick Chips: Pomodoro + Caught Alerts + Device Permissions */}
      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
        <button
          type="button"
          onClick={onOpenPomodoro}
          className="flex items-center gap-1 px-2 py-1.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/12 truncate"
        >
          <Timer className="w-3 h-3 text-emerald-300 shrink-0" />
          <span className="truncate font-mono">{pomodoroBadge || 'Focus'}</span>
        </button>
        <button
          type="button"
          onClick={onOpenNotifications}
          className="flex items-center gap-1 px-2 py-1.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/12 truncate"
        >
          <Bell className="w-3 h-3 text-sky-300 shrink-0" />
          <span className="truncate font-semibold">{notificationCount} Alerts</span>
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenPermissions}
        className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-emerald-400/14 hover:bg-emerald-400/22 border border-emerald-300/28 text-[10px] font-semibold text-emerald-100 transition-colors"
      >
        <span className="flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
          <span>Permissions</span>
        </span>
        <span className="font-mono tabular-nums">
          {grantedPermissionsCount}/{totalPermissionsCount}
        </span>
      </button>
    </motion.aside>
  );
};
