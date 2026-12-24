import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Coffee,
  Flame,
  Headphones,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MacWindowControls } from './MacWindowHeader';
import {
  formatTime12h,
  getDayOfWeekFromDateStr,
  getTodayDateStr,
  type PomodoroSession,
  type StudySubject,
  type StudyTask,
} from '../data/studyTypes';

type TimerMode = 'focus' | 'short' | 'long';
type AmbienceKind = 'none' | 'brown' | 'rain';

interface PomodoroAppProps {
  subjects: StudySubject[];
  sessions: PomodoroSession[];
  onCompleteSession: (session: PomodoroSession) => void;
  onNotify: (title: string, body: string) => void;
  isSplit?: boolean;
  isMaximized?: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onSnapLeft?: () => void;
  onSnapRight?: () => void;
  // Lifted timer state from App.tsx
  mode: TimerMode;
  onChangeMode: (m: TimerMode) => void;
  durations: Record<TimerMode, number>;
  onChangeDuration: (m: TimerMode, mins: number) => void;
  secondsLeft: number;
  isRunning: boolean;
  onToggleRunning: () => void;
  onResetTimer: () => void;
  selectedSubjectId: string;
  onSelectSubjectId: (id: string) => void;
  // Optional synced Study Planner integration props
  tasks?: StudyTask[];
  currentUserName?: string;
  streakDays?: number;
  onToggleTask?: (taskId: string) => void;
  onOpenStudyPlanner?: () => void;
  onOpenZenMode?: () => void;
}

const CHART_W = 540;
const CHART_H = 180;
const PAD_L = 36;
const PAD_R = 16;
const PAD_T = 22;
const PAD_B = 26;

function buildSmoothSpline(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i === 0 ? 0 : i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2 < pts.length ? i + 2 : pts.length - 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export const PomodoroApp: React.FC<PomodoroAppProps> = ({
  subjects,
  sessions,
  onCompleteSession,
  onNotify,
  isSplit = false,
  isMaximized = false,
  onClose,
  onMinimize,
  onToggleMaximize,
  onSnapLeft,
  onSnapRight,
  mode,
  onChangeMode,
  durations,
  onChangeDuration,
  secondsLeft,
  isRunning,
  onToggleRunning,
  onResetTimer,
  selectedSubjectId,
  onSelectSubjectId,
  tasks = [],
  currentUserName = 'Scholar',
  streakDays = 1,
  onToggleTask,
  onOpenStudyPlanner,
  onOpenZenMode,
}) => {
  const [ambience, setAmbience] = useState<AmbienceKind>('none');
  const [focusFullscreen, setFocusFullscreen] = useState<boolean>(isRunning);
  const [scheduleTab, setScheduleTab] = useState<'schedule' | 'history'>('schedule');
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [mutedSlots, setMutedSlots] = useState<Record<string, boolean>>({});
  const audioCtxRef = useRef<AudioContext | null>(null);
  const noiseNodeRef = useRef<AudioNode | null>(null);
  const prevRunningRef = useRef<boolean>(isRunning);

  useEffect(() => {
    if (!prevRunningRef.current && isRunning) {
      setFocusFullscreen(true);
    }
    prevRunningRef.current = isRunning;
  }, [isRunning]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && focusFullscreen) {
        setFocusFullscreen(false);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusFullscreen]);

  const handleEnterFocusFullscreen = () => {
    setFocusFullscreen(true);
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  const handleExitFocusFullscreen = () => {
    setFocusFullscreen(false);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleToggleWithAutoFullscreen = () => {
    const willStart = !isRunning;
    onToggleRunning();
    if (willStart) {
      handleEnterFocusFullscreen();
    }
  };

  // Web Audio ambient brown noise / rain synthesizer
  useEffect(() => {
    const stopAmbience = () => {
      if (noiseNodeRef.current) {
        try {
          noiseNodeRef.current.disconnect();
        } catch {
          // ignore
        }
        noiseNodeRef.current = null;
      }
    };

    if (ambience === 'none') {
      stopAmbience();
      return;
    }

    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      stopAmbience();
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (ambience === 'brown') {
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 2.8;
        } else {
          data[i] = white * 0.25;
        }
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = ambience === 'brown' ? 320 : 1200;

      const gain = ctx.createGain();
      gain.gain.value = ambience === 'brown' ? 0.14 : 0.09;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();
      noiseNodeRef.current = gain;

      return () => {
        try {
          source.stop();
        } catch {
          // ignore
        }
        stopAmbience();
      };
    } catch {
      return undefined;
    }
  }, [ambience]);

  const totalSec = Math.max(60, durations[mode] * 60);
  const progress = Math.max(0, Math.min(1, 1 - secondsLeft / totalSec));
  const fsRadius = 136;
  const fsCircumference = 2 * Math.PI * fsRadius;
  const fsStrokeOffset = fsCircumference * (1 - progress);

  const cardRadius = 64;
  const cardCircumference = 2 * Math.PI * cardRadius;
  const cardStrokeOffset = cardCircumference * (1 - progress);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const todayStr = getTodayDateStr();
  const todayDayName = getDayOfWeekFromDateStr(todayStr);

  const todayTasks = useMemo(() => {
    return tasks
      .filter((t) => !t.inboxUnscheduled && (t.dateStr === todayStr || t.dayOfWeek === todayDayName))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [tasks, todayStr, todayDayName]);

  const activeNowTask = useMemo(() => {
    const now = new Date();
    const curMin = now.getHours() * 60 + now.getMinutes();
    return (
      todayTasks.find((t) => {
        const [sh, sm] = t.startTime.split(':').map(Number);
        const [eh, em] = t.endTime.split(':').map(Number);
        const s = sh * 60 + sm;
        const e = eh * 60 + em <= s ? (eh + 24) * 60 + em : eh * 60 + em;
        return curMin >= s && curMin < e;
      }) || todayTasks.find((t) => !t.completed)
    );
  }, [todayTasks]);

  const todayFocusMinutes = useMemo(() => {
    const todayLocale = new Date().toLocaleDateString();
    return sessions
      .filter((s) => s.mode === 'focus' && new Date(s.completedAt).toLocaleDateString() === todayLocale)
      .reduce((acc, s) => acc + s.durationMin, 0);
  }, [sessions]);

  const totalFocusMinutes = useMemo(
    () => sessions.filter((s) => s.mode === 'focus').reduce((acc, s) => acc + s.durationMin, 0),
    [sessions]
  );

  // Productivity Level / XP derived transparently from real logged focus + completed tasks
  const completedTaskCount = useMemo(() => tasks.filter((t) => t.completed).length, [tasks]);
  const totalXp = totalFocusMinutes * 10 + completedTaskCount * 40;
  const level = Math.max(1, Math.floor(totalXp / 600) + 1);
  const xpInLevel = totalXp % 600;
  const xpPct = Math.round((xpInLevel / 600) * 100);
  const rankTitle =
    level >= 15
      ? 'Productivity Sage'
      : level >= 8
      ? 'Deep Focus Scholar'
      : level >= 4
      ? 'Momentum Builder'
      : 'Focus Apprentice';

  // Developed Areas (Subject mastery bars)
  const developedAreas = useMemo(() => {
    if (subjects.length > 0) {
      return subjects.slice(0, 4).map((sub) => {
        const targetMin = Math.max(60, sub.weeklyTargetHours * 60);
        const pct = Math.min(100, Math.round((sub.loggedMinutes / targetMin) * 100));
        return {
          id: sub.id,
          name: sub.name,
          color: sub.color,
          minutes: sub.loggedMinutes,
          targetHours: sub.weeklyTargetHours,
          pct,
        };
      });
    }
    return [];
  }, [subjects]);

  // Focusing Analytics 7-day curve
  const analyticsDays = useMemo(() => {
    const out: Array<{
      label: string;
      dateStr: string;
      focusMin: number;
      breakOrPlannedMin: number;
      sessionCount: number;
    }> = [];
    const now = new Date();
    for (let offset = -6; offset <= 0; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const label = d.toLocaleDateString([], { weekday: 'short' });
      const daySessions = sessions.filter((s) => s.completedAt.slice(0, 10) === dateStr);
      const focusMin = daySessions
        .filter((s) => s.mode === 'focus')
        .reduce((acc, s) => acc + s.durationMin, 0);
      const breakMin = daySessions
        .filter((s) => s.mode !== 'focus')
        .reduce((acc, s) => acc + s.durationMin, 0);
      const doneTaskMins = tasks
        .filter((t) => t.dateStr === dateStr && t.completed && !t.isFreeTime)
        .reduce((acc, t) => {
          const [sh, sm] = t.startTime.split(':').map(Number);
          const [eh, em] = t.endTime.split(':').map(Number);
          const s = sh * 60 + sm;
          const e = eh * 60 + em <= s ? (eh + 24) * 60 + em : eh * 60 + em;
          return acc + Math.max(15, e - s);
        }, 0);
      out.push({
        label,
        dateStr,
        focusMin: focusMin + Math.round(doneTaskMins * 0.5),
        breakOrPlannedMin: Math.max(breakMin, Math.round(focusMin * 0.35)),
        sessionCount: daySessions.length,
      });
    }
    return out;
  }, [sessions, tasks]);

  const chartMax = useMemo(
    () => Math.max(60, ...analyticsDays.map((d) => Math.max(d.focusMin, d.breakOrPlannedMin))),
    [analyticsDays]
  );

  const primaryPoints = useMemo(() => {
    const innerW = CHART_W - PAD_L - PAD_R;
    const innerH = CHART_H - PAD_T - PAD_B;
    return analyticsDays.map((d, idx) => ({
      x: PAD_L + (idx / Math.max(1, analyticsDays.length - 1)) * innerW,
      y: PAD_T + innerH - (d.focusMin / chartMax) * innerH,
    }));
  }, [analyticsDays, chartMax]);

  const secondaryPoints = useMemo(() => {
    const innerW = CHART_W - PAD_L - PAD_R;
    const innerH = CHART_H - PAD_T - PAD_B;
    return analyticsDays.map((d, idx) => ({
      x: PAD_L + (idx / Math.max(1, analyticsDays.length - 1)) * innerW,
      y: PAD_T + innerH - (d.breakOrPlannedMin / chartMax) * innerH,
    }));
  }, [analyticsDays, chartMax]);

  const primaryPath = useMemo(() => buildSmoothSpline(primaryPoints), [primaryPoints]);
  const secondaryPath = useMemo(() => buildSmoothSpline(secondaryPoints), [secondaryPoints]);
  const activeTooltipIdx = hoveredDayIdx ?? analyticsDays.length - 1;
  const activePoint = primaryPoints[activeTooltipIdx];
  const activeDayData = analyticsDays[activeTooltipIdx];

  const handleLogEarly = () => {
    const elapsedMin = Math.max(1, Math.round((totalSec - secondsLeft) / 60));
    const entry: PomodoroSession = {
      id: `pom-${Date.now()}`,
      mode,
      durationMin: elapsedMin,
      subjectId: selectedSubjectId,
      completedAt: new Date().toISOString(),
    };
    onCompleteSession(entry);
    onNotify('Focus Session Logged', `Saved ${elapsedMin} min ${mode} session.`);
  };

  const applyPreset = (presetMode: TimerMode, minutes: number) => {
    onChangeMode(presetMode);
    onChangeDuration(presetMode, minutes);
  };

  const activeSubjectName =
    selectedSubjectId && subjectMap.get(selectedSubjectId)
      ? subjectMap.get(selectedSubjectId)!.name
      : mode === 'focus'
      ? 'Deep Focus Session'
      : 'Recharge Break';

  return (
    <>
      <div
        className={`soundbeats-shell relative z-10 w-full ${
          isMaximized || isSplit ? 'max-w-none' : 'max-w-[1400px]'
        } h-full max-h-[850px] flex flex-col overflow-hidden`}
      >
        <MacWindowControls
          title="CATALYST POMODORO"
          subtitle={`${timeStr} · ${mode === 'focus' ? 'Focus' : mode === 'short' ? 'Short Break' : 'Long Break'}`}
          isMaximized={isMaximized}
          onClose={onClose}
          onMinimize={onMinimize}
          onToggleMaximize={onToggleMaximize}
          onSnapLeft={onSnapLeft}
          onSnapRight={onSnapRight}
        />

        {/* Main Scrollable Glass Dashboard Canvas */}
        <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll p-3.5 sm:p-5 space-y-4">
          {/* Top Greeting & Action Bar */}
          <div className="rounded-2xl bg-slate-950/45 backdrop-blur-xl border border-white/15 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-emerald-400/20 border border-emerald-300/35 flex items-center justify-center text-emerald-300 shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <h1 className="font-display text-[17px] sm:text-[19px] font-extrabold text-white tracking-tight truncate">
                  Welcome, {currentUserName || 'Scholar'}
                </h1>
              </div>
              <p className="text-[11.5px] text-white/60 mt-0.5 pl-9">
                Your daily productivity & focus sanctuary · Synced with 24×7 Study Planner
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-200 text-[11px] font-semibold flex items-center gap-1.5 tabular-nums">
                <Flame className="w-3.5 h-3.5 text-amber-300" />
                <span>{streakDays}d Streak</span>
              </div>
              {onOpenStudyPlanner && (
                <button
                  type="button"
                  onClick={onOpenStudyPlanner}
                  className="h-8 px-3 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-white text-[11.5px] font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <CalendarDays className="w-3.5 h-3.5 text-sky-300" />
                  <span>24×7 Planner</span>
                </button>
              )}
              {onOpenZenMode && (
                <button
                  type="button"
                  onClick={onOpenZenMode}
                  className="h-8 px-3 rounded-xl bg-emerald-400/20 hover:bg-emerald-400/35 border border-emerald-300/40 text-emerald-100 text-[11.5px] font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Zen Mode</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleEnterFocusFullscreen}
                className="h-8 px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[11.5px] font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shadow"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Full Screen</span>
              </button>
            </div>
          </div>

          {/* Main Dashboard Bento Grid */}
          <div className={`grid gap-4 ${isSplit ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-12'}`}>
            {/* LEFT + CENTER STAGE (8 cols) */}
            <div className={`${isSplit ? '' : 'xl:col-span-8'} flex flex-col gap-4 min-w-0`}>
              {/* Current Level & XP Progress Banner */}
              <div className="rounded-2xl bg-slate-950/45 backdrop-blur-xl border border-white/15 p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full bg-emerald-400/15 border-2 border-emerald-400/60 flex items-center justify-center font-mono text-sm font-bold text-emerald-200 tabular-nums shrink-0">
                    L{level}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10.5px] uppercase tracking-wider text-white/55 font-semibold">
                      Current Level
                    </div>
                    <div className="font-display text-[15px] font-bold text-white truncate">
                      {rankTitle}
                    </div>
                  </div>
                </div>

                <div className="flex-1 min-w-[180px] max-w-md space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-white/65">XP Progress</span>
                    <span className="text-emerald-300 font-semibold">{xpInLevel} / 600 XP</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-sky-400 transition-all duration-500"
                      style={{ width: `${Math.max(4, xpPct)}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-5 shrink-0">
                  <div className="text-right">
                    <div className="font-mono text-lg font-bold text-white tabular-nums">
                      {sessions.length}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-white/55">Sessions</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-lg font-bold text-emerald-300 tabular-nums">
                      {(todayFocusMinutes / 60).toFixed(1)}h
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-white/55">Today Focus</div>
                  </div>
                </div>
              </div>

              {/* Middle Pair: Quick Focus Hub + Dark Featured Timer Ring */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Quick Focus Hub & Ambience (5 cols) */}
                <div className="md:col-span-5 rounded-2xl bg-slate-950/45 backdrop-blur-xl border border-white/15 p-4 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-[14.5px] font-bold text-white">Focus Hub</h2>
                      <p className="text-[11px] text-white/55">Presets, Subject & Sound</p>
                    </div>
                    <Headphones className="w-4 h-4 text-emerald-300" />
                  </div>

                  {/* Active Subject Selector */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-white/70 flex items-center gap-1.5">
                      <BookOpen className="w-3 h-3 text-emerald-300" />
                      <span>Linked Subject</span>
                    </label>
                    <select
                      value={selectedSubjectId}
                      onChange={(e) => onSelectSubjectId(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl bg-white/8 border border-white/15 text-[12px] text-white outline-none focus:border-emerald-300"
                    >
                      <option value="" className="bg-slate-900">
                        General Deep Focus
                      </option>
                      {subjects.map((sub) => (
                        <option key={sub.id} value={sub.id} className="bg-slate-900">
                          {sub.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quick Presets */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { label: '25m', mode: 'focus' as TimerMode, mins: 25 },
                      { label: '50m', mode: 'focus' as TimerMode, mins: 50 },
                      { label: '5m', mode: 'short' as TimerMode, mins: 5 },
                      { label: '15m', mode: 'long' as TimerMode, mins: 15 },
                    ].map((p) => {
                      const active = mode === p.mode && durations[p.mode] === p.mins;
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => applyPreset(p.mode, p.mins)}
                          className={`h-8 rounded-xl text-[11px] font-mono font-semibold border transition-colors ${
                            active
                              ? 'bg-emerald-400/25 border-emerald-300/60 text-emerald-200'
                              : 'bg-white/6 border-white/12 text-white/75 hover:bg-white/12'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Duration +/- & Ambience */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                    <div className="flex items-center gap-1 bg-white/6 border border-white/12 rounded-xl px-2 py-1">
                      <button
                        type="button"
                        onClick={() => onChangeDuration(mode, Math.max(1, durations[mode] - 5))}
                        aria-label="Decrease duration"
                        className="w-6 h-6 rounded-lg hover:bg-white/15 flex items-center justify-center text-white"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono text-[11.5px] font-bold text-white tabular-nums px-1">
                        {durations[mode]}m
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeDuration(mode, Math.min(120, durations[mode] + 5))}
                        aria-label="Increase duration"
                        className="w-6 h-6 rounded-lg hover:bg-white/15 flex items-center justify-center text-white"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      {(['none', 'brown', 'rain'] as const).map((kind) => (
                        <button
                          key={kind}
                          type="button"
                          onClick={() => setAmbience(kind)}
                          className={`px-2 py-1 rounded-lg text-[10.5px] font-medium capitalize border transition-colors flex items-center gap-1 ${
                            ambience === kind
                              ? 'bg-emerald-400 text-emerald-950 border-emerald-300 font-bold'
                              : 'bg-white/6 border-white/12 text-white/70 hover:bg-white/14'
                          }`}
                        >
                          {kind === 'none' ? (
                            <VolumeX className="w-3 h-3" />
                          ) : (
                            <Volume2 className="w-3 h-3" />
                          )}
                          <span>{kind === 'none' ? 'Mute' : kind}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* High-Contrast Dark Glass Featured Focus Timer Card (7 cols) */}
                <div className="md:col-span-7 rounded-2xl bg-slate-950/75 backdrop-blur-2xl border border-white/20 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.45)] flex flex-col justify-between gap-3">
                  {/* Mode Tabs */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-white/6 border border-white/10">
                      {(
                        [
                          { id: 'focus', label: 'Focus', icon: <Sparkles className="w-3 h-3" /> },
                          { id: 'short', label: 'Short', icon: <Coffee className="w-3 h-3" /> },
                          { id: 'long', label: 'Long', icon: <Clock className="w-3 h-3" /> },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => onChangeMode(tab.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all ${
                            mode === tab.id
                              ? 'bg-emerald-400 text-emerald-950 shadow'
                              : 'text-white/70 hover:text-white'
                          }`}
                        >
                          {tab.icon}
                          <span>{tab.label}</span>
                        </button>
                      ))}
                    </div>
                    <span className="text-[11px] font-medium text-emerald-300 truncate max-w-[180px]">
                      {activeNowTask ? `Next: ${activeNowTask.title}` : activeSubjectName}
                    </span>
                  </div>

                  {/* Ring + Transport */}
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="relative w-[144px] h-[144px] shrink-0 flex items-center justify-center">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 150 150">
                          <circle
                            cx="75"
                            cy="75"
                            r={cardRadius}
                            fill="none"
                            stroke="rgba(255,255,255,0.1)"
                            strokeWidth="8"
                          />
                          <circle
                            cx="75"
                            cy="75"
                            r={cardRadius}
                            fill="none"
                            stroke="var(--semii-accent, #6ee7b7)"
                            strokeWidth="8"
                            strokeLinecap="round"
                            strokeDasharray={cardCircumference}
                            strokeDashoffset={cardStrokeOffset}
                            className="transition-[stroke-dashoffset] duration-500 ease-out"
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                          <span className="font-mono text-3xl font-bold tracking-tight text-white tabular-nums">
                            {timeStr}
                          </span>
                          <span className="text-[10px] text-white/60 uppercase tracking-wider mt-0.5">
                            {isRunning ? 'Active' : 'Ready'}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1.5 min-w-0">
                        <div className="text-[10.5px] uppercase tracking-wider text-white/50 font-semibold">
                          Live Study Block
                        </div>
                        <div className="font-display text-base font-bold text-white leading-tight truncate max-w-[200px]">
                          {activeSubjectName}
                        </div>
                        <div className="flex items-center gap-2 pt-1.5">
                          <button
                            type="button"
                            onClick={handleToggleWithAutoFullscreen}
                            className="h-9 px-4 rounded-xl bg-white hover:bg-emerald-50 text-slate-950 font-display text-[12px] font-bold flex items-center gap-1.5 shadow transition-transform active:scale-95"
                          >
                            {isRunning ? (
                              <Pause className="w-3.5 h-3.5 fill-current" />
                            ) : (
                              <Play className="w-3.5 h-3.5 fill-current" />
                            )}
                            <span>{isRunning ? 'Pause' : 'Start'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={onResetTimer}
                            aria-label="Reset timer"
                            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={handleLogEarly}
                            title="Finish & Log Elapsed Minutes"
                            className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-emerald-200 text-[11.5px] font-semibold flex items-center gap-1 transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Log</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Focusing Analytics Dual-Curve SVG Chart */}
              <div className="rounded-2xl bg-slate-950/45 backdrop-blur-xl border border-white/15 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-sky-300" />
                      <h2 className="font-display text-[15px] font-bold text-white">
                        Focusing Analytics
                      </h2>
                    </div>
                    <p className="text-[11px] text-white/55">
                      Weekly focus productivity trend vs break balance (Last 7 days)
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-[11px]">
                    <span className="flex items-center gap-1.5 text-sky-200">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                      <span>Focus Min</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-rose-200">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                      <span>Recharge</span>
                    </span>
                  </div>
                </div>

                <div className="relative rounded-xl bg-slate-950/45 border border-white/10 p-2.5">
                  <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} className="w-full h-[185px] overflow-visible">
                    <defs>
                      <linearGradient id="pomoFocusGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    {[0.25, 0.5, 0.75, 1].map((f) => {
                      const y = PAD_T + (CHART_H - PAD_T - PAD_B) * (1 - f);
                      return (
                        <g key={f}>
                          <line
                            x1={PAD_L}
                            y1={y}
                            x2={CHART_W - PAD_R}
                            y2={y}
                            stroke="rgba(255,255,255,0.08)"
                            strokeDasharray="3 3"
                          />
                          <text
                            x={PAD_L - 6}
                            y={y + 3}
                            textAnchor="end"
                            fill="rgba(255,255,255,0.45)"
                            fontSize="9"
                            fontFamily="monospace"
                          >
                            {Math.round(chartMax * f)}m
                          </text>
                        </g>
                      );
                    })}

                    {/* Secondary Break / Planned Smooth Curve */}
                    <path
                      d={secondaryPath}
                      fill="none"
                      stroke="#fb7185"
                      strokeOpacity="0.6"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />

                    {/* Primary Focus Smooth Area + Line */}
                    {primaryPoints.length > 1 && (
                      <path
                        d={`${primaryPath} L ${primaryPoints[primaryPoints.length - 1].x} ${
                          CHART_H - PAD_B
                        } L ${primaryPoints[0].x} ${CHART_H - PAD_B} Z`}
                        fill="url(#pomoFocusGrad)"
                      />
                    )}
                    <path d={primaryPath} fill="none" stroke="#38bdf8" strokeWidth="2.8" />

                    {/* Hover crosshair + points */}
                    {analyticsDays.map((d, idx) => {
                      const pt = primaryPoints[idx];
                      const spt = secondaryPoints[idx];
                      const isSel = idx === activeTooltipIdx;
                      return (
                        <g
                          key={d.dateStr}
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredDayIdx(idx)}
                          onMouseLeave={() => setHoveredDayIdx(null)}
                        >
                          <rect
                            x={pt.x - 24}
                            y={PAD_T}
                            width={48}
                            height={CHART_H - PAD_T - PAD_B}
                            fill="transparent"
                          />
                          {isSel && (
                            <line
                              x1={pt.x}
                              y1={PAD_T}
                              x2={pt.x}
                              y2={CHART_H - PAD_B}
                              stroke="rgba(255,255,255,0.22)"
                              strokeDasharray="3 3"
                            />
                          )}
                          <circle
                            cx={spt.x}
                            cy={spt.y}
                            r={isSel ? 4.5 : 3}
                            fill="#fb7185"
                            stroke="#0f172a"
                            strokeWidth="1.5"
                          />
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isSel ? 5.5 : 3.5}
                            fill="#38bdf8"
                            stroke="#0f172a"
                            strokeWidth="2"
                          />
                          <text
                            x={pt.x}
                            y={CHART_H - 6}
                            textAnchor="middle"
                            fill={isSel ? '#6ee7b7' : 'rgba(255,255,255,0.58)'}
                            fontSize="10"
                            fontWeight={isSel ? '700' : '500'}
                          >
                            {d.label}
                          </text>
                        </g>
                      );
                    })}

                    {/* Floating dark callout pill above active point */}
                    {activePoint && activeDayData && (
                      <g
                        transform={`translate(${Math.min(
                          CHART_W - 135,
                          Math.max(PAD_L, activePoint.x - 60)
                        )}, ${Math.max(2, activePoint.y - 38)})`}
                      >
                        <rect
                          width="122"
                          height="30"
                          rx="8"
                          fill="#020617"
                          fillOpacity="0.92"
                          stroke="rgba(110,231,183,0.45)"
                          strokeWidth="1"
                        />
                        <text x="10" y="13" fill="#94a3b8" fontSize="8.5" fontFamily="sans-serif">
                          {activeDayData.label} · {activeDayData.sessionCount} sessions
                        </text>
                        <text
                          x="10"
                          y="24"
                          fill="#6ee7b7"
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="monospace"
                        >
                          {activeDayData.focusMin}m focused
                        </text>
                      </g>
                    )}
                  </svg>
                </div>
              </div>
            </div>

            {/* RIGHT RAIL (4 cols): Developed Areas + Upcoming Schedule & Session Log */}
            <div className={`${isSplit ? '' : 'xl:col-span-4'} flex flex-col gap-4 min-w-0`}>
              {/* Developed Areas (Subject Mastery Progress) */}
              <div className="rounded-2xl bg-slate-950/45 backdrop-blur-xl border border-white/15 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-emerald-300" />
                    <h2 className="font-display text-[14.5px] font-bold text-white">
                      Developed Areas
                    </h2>
                  </div>
                  <span className="text-[11px] font-mono text-white/55 tabular-nums">
                    {subjects.length} subjects
                  </span>
                </div>

                {developedAreas.length === 0 ? (
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center space-y-1.5">
                    <p className="text-[11.5px] text-white/65">
                      Add subjects in 24×7 Study Planner to track weekly mastery & Pomodoro allocation.
                    </p>
                    {onOpenStudyPlanner && (
                      <button
                        type="button"
                        onClick={onOpenStudyPlanner}
                        className="px-3 py-1 rounded-lg bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-[11px] font-semibold"
                      >
                        Open Study Planner
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {developedAreas.map((area) => (
                      <div key={area.id} className="space-y-1">
                        <div className="flex items-center justify-between text-[11.5px]">
                          <button
                            type="button"
                            onClick={() => onSelectSubjectId(area.id)}
                            className="font-medium text-white/90 hover:text-emerald-300 truncate text-left"
                          >
                            {area.name}
                          </button>
                          <span className="font-mono text-[11px] text-white/75 tabular-nums shrink-0">
                            {area.pct}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.max(area.pct > 0 ? 5 : 0, area.pct)}%`,
                              backgroundColor: area.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-2 border-t border-white/10 text-[11px] text-white/60 leading-relaxed">
                  Summary: Focus blocks automatically credit logged minutes toward your selected subject target.
                </div>
              </div>

              {/* Upcoming Schedule & Session History Switcher */}
              <div className="flex-1 min-h-[260px] rounded-2xl bg-slate-950/45 backdrop-blur-xl border border-white/15 p-4 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-white/8 border border-white/12">
                    <button
                      type="button"
                      onClick={() => setScheduleTab('schedule')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        scheduleTab === 'schedule'
                          ? 'bg-emerald-400 text-emerald-950'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      Today&apos;s Slots ({todayTasks.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setScheduleTab('history')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        scheduleTab === 'history'
                          ? 'bg-emerald-400 text-emerald-950'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      Session Log ({sessions.length})
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-2 pr-1">
                  {scheduleTab === 'schedule' ? (
                    todayTasks.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center px-3 py-6 gap-2 text-white/65">
                        <CalendarDays className="w-6 h-6 text-emerald-300/70" />
                        <p className="text-[12px]">
                          No scheduled study slots for today yet. Add slots in 24×7 Study Planner to launch focus blocks directly from here.
                        </p>
                      </div>
                    ) : (
                      todayTasks.map((t, idx) => {
                        const subj = t.subjectId ? subjectMap.get(t.subjectId) : undefined;
                        const muted = Boolean(mutedSlots[t.id]);
                        return (
                          <div
                            key={t.id}
                            className={`rounded-xl border p-2.5 transition-colors ${
                              idx === 0 && !t.completed
                                ? 'bg-emerald-400/12 border-emerald-300/35'
                                : 'bg-white/6 border-white/10 hover:bg-white/10'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onToggleTask && onToggleTask(t.id)}
                                  className="mt-0.5 text-emerald-300 hover:scale-110 transition-transform shrink-0"
                                >
                                  {t.completed ? (
                                    <CheckCircle2 className="w-4 h-4 fill-emerald-400/20" />
                                  ) : (
                                    <Circle className="w-4 h-4 text-white/55" />
                                  )}
                                </button>
                                <div className="min-w-0">
                                  <div className="text-[10px] font-mono text-white/60 tabular-nums">
                                    {formatTime12h(t.startTime)} · {subj ? subj.name : t.category || 'Study'}
                                  </div>
                                  <div
                                    className={`text-[12.5px] font-semibold text-white truncate ${
                                      t.completed ? 'line-through opacity-55' : ''
                                    }`}
                                  >
                                    {t.title}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMutedSlots((prev) => ({ ...prev, [t.id]: !prev[t.id] }))
                                  }
                                  title={muted ? 'Enable alert' : 'Mute alert'}
                                  className={`w-6 h-6 rounded-lg flex items-center justify-center border ${
                                    muted
                                      ? 'bg-white/5 border-white/10 text-white/35'
                                      : 'bg-emerald-400/15 border-emerald-300/30 text-emerald-200'
                                  }`}
                                >
                                  <Bell className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (t.subjectId) onSelectSubjectId(t.subjectId);
                                    if (!isRunning) onToggleRunning();
                                    handleEnterFocusFullscreen();
                                  }}
                                  className="px-2 py-1 rounded-lg bg-white text-slate-950 text-[10.5px] font-bold hover:bg-emerald-200 transition-colors"
                                >
                                  Focus
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )
                  ) : sessions.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center px-3 py-6 gap-2 text-white/65">
                      <Clock className="w-6 h-6 text-emerald-300/70" />
                      <p className="text-[12px]">
                        Complete a Pomodoro timer or click Log to record your study sessions here.
                      </p>
                    </div>
                  ) : (
                    sessions.map((s) => {
                      const subj = s.subjectId ? subjectMap.get(s.subjectId) : undefined;
                      return (
                        <div
                          key={s.id}
                          className="rounded-xl bg-white/8 border border-white/12 p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-bold text-white truncate">
                              {subj ? subj.name : s.mode === 'focus' ? 'Focus Block' : 'Break'}
                            </div>
                            <div className="text-[10.5px] text-white/55">
                              {new Date(s.completedAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                          <span className="font-mono text-[12px] font-bold text-emerald-300 tabular-nums shrink-0">
                            {s.durationMin}m
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Immersive Full Screen Focus Sanctuary Overlay */}
      {focusFullscreen && (
        <div className="fixed inset-0 z-[80] bg-slate-950/85 backdrop-blur-3xl flex flex-col items-center justify-between p-6 sm:p-10 select-none overflow-hidden">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full blur-3xl transition-opacity duration-1000 ${
              isRunning ? 'opacity-50' : 'opacity-20'
            }`}
            style={{
              background:
                'radial-gradient(circle, rgba(110, 231, 183, 0.38) 0%, rgba(56, 189, 248, 0.16) 45%, transparent 72%)',
            }}
          />

          <div className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/18 text-[11.5px] font-semibold text-emerald-200 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                <span>{activeSubjectName}</span>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/8 border border-white/12 text-[11px] font-mono text-white/75 tabular-nums">
                Today: {todayFocusMinutes}m
              </span>
            </div>

            <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white/8 border border-white/15">
              {(
                [
                  { id: 'focus', label: 'Focus' },
                  { id: 'short', label: 'Short Break' },
                  { id: 'long', label: 'Long Break' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeMode(tab.id)}
                  className={`px-3 py-1 rounded-xl text-[11.5px] font-semibold transition-colors ${
                    mode === tab.id ? 'bg-emerald-400 text-emerald-950' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-white/8 border border-white/15">
                {(['none', 'brown', 'rain'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setAmbience(kind)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium capitalize ${
                      ambience === kind ? 'bg-white text-slate-950 font-semibold' : 'text-white/75'
                    }`}
                  >
                    {kind === 'none' ? 'Mute' : kind}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleExitFocusFullscreen}
                className="px-3.5 py-1.5 rounded-xl bg-white/12 hover:bg-white/22 border border-white/20 text-white text-[12px] font-semibold flex items-center gap-1.5"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Exit Full Screen</span>
              </button>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-center my-auto">
            <div className="w-[320px] h-[320px] sm:w-[356px] sm:h-[356px] rounded-full bg-white/[0.06] backdrop-blur-2xl border border-white/20 shadow-[0_32px_90px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.28)] flex items-center justify-center">
              <svg className="w-[310px] h-[310px] sm:w-[344px] sm:h-[344px] -rotate-90" viewBox="0 0 320 320">
                <circle cx="160" cy="160" r={fsRadius} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="12" />
                <circle
                  cx="160"
                  cy="160"
                  r={fsRadius}
                  fill="none"
                  stroke="var(--semii-accent, #6ee7b7)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={fsCircumference}
                  strokeDashoffset={fsStrokeOffset}
                  className="transition-[stroke-dashoffset] duration-500 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                <span className="font-mono text-6xl sm:text-7xl font-bold tracking-tight text-white tabular-nums">
                  {timeStr}
                </span>
                <span className="text-[13.5px] font-medium text-white/75 mt-2 truncate max-w-[230px]">
                  {activeSubjectName}
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-4">
            <button
              type="button"
              onClick={onResetTimer}
              aria-label="Reset timer"
              className="w-12 h-12 rounded-full bg-white/12 hover:bg-white/22 border border-white/18 text-white flex items-center justify-center transition-colors"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onToggleRunning}
              className="h-14 px-10 rounded-full bg-white hover:bg-emerald-50 text-slate-950 font-display text-[15px] font-bold flex items-center gap-2.5 shadow-2xl hover:scale-[1.02] active:scale-95 transition-all"
            >
              {isRunning ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
              <span>{isRunning ? 'Pause Focus' : 'Start Focus'}</span>
            </button>
            <button
              type="button"
              onClick={handleLogEarly}
              className="h-12 px-5 rounded-full bg-white/12 hover:bg-white/22 border border-white/18 text-white text-[13px] font-semibold flex items-center gap-1.5 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
              <span>Log</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
