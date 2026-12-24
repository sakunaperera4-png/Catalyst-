import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BarChart3,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  List,
  Map as MapIcon,
  Maximize2,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  Power,
  RotateCcw,
  Settings,
  Sparkles,
  Trophy,
  Volume2,
  Wind,
  X,
} from 'lucide-react';
import { LiveWallpaper } from './LiveWallpaper';
import { ZenAnimationStage } from './ZenAnimationStage';
import { ZenWeeklySuite } from './ZenWeeklySuite';
import { JapaneseZenIntro } from './JapaneseZenIntro';
import {
  DayCompletePomodoroFx,
  GoldenDayFinishedFx,
  GoldenTaskFinishedFx,
  GoldenWeekFinishedFx,
  TASK_ANIM_LABELS,
  TaskCompletionBurst,
  getTaskAnimStyle,
} from './TaskCompletionFx';
import { ZEN_1000_ANIMATIONS } from '../data/zenAnimations1000';
import { POWER_ARTWORK } from '../data/powerArtwork';
import { getMergedMapTasks } from '../data/mapHistoryArchive';
import {
  STUDY_GAME_SKILLS,
  TIER_META,
  computeStudyGameMetrics,
  loadStudyGameState,
  type StudySkillDef,
} from '../data/studyGameData';
import type { Track, WallpaperPreset } from '../data/musicData';
import {
  DAYS_OF_WEEK,
  SUGGESTED_WEEK_SLOTS,
  createSuggestedTaskForDay,
  getWeekDatesForRef,
  type DayOfWeekName,
  type StudyCategoryId,
  type StudyStore,
  type StudyTask,
} from '../data/studyTypes';
import {
  DEFAULT_DAY_COLORS,
  DayMagicalLogo,
  ZEN_ANIMATIONS,
  ZEN_DAY_THEMES,
  ZEN_FEATURE_CATALOG,
  ZEN_MUSIC_TRACKS,
  ZEN_QUOTES,
  ZEN_SEVEN_COLOR_SWATCHES,
  getDayTheme,
  getEqualArcSegmentPath,
  getTodayDayOfWeek,
  hexToRgba,
  zenAudioEngine,
  type AmbientSoundId,
  type BreathPattern,
  type ZenMagicConfig,
} from '../data/zenMagicData';
import { downloadZenRingSingleFileHtml } from '../utils/notchCompanionDownload';
import {
  downloadMixedOsZenExtensionPack,
  downloadSeparateOsExtensionPack,
  downloadSeparateZenExtensionPack,
} from '../utils/osExtensionDownload';

interface ZenModeTaskRingProps {
  store: StudyStore;
  onUpdateStore: React.Dispatch<React.SetStateAction<StudyStore>>;
  zenConfig: ZenMagicConfig;
  onChangeZenConfig: (patch: Partial<ZenMagicConfig>) => void;
  wallpaperPreset?: WallpaperPreset;
  customWallpaperUrl?: string | null;
  customWallpaperType?: 'image' | 'video' | null;
  activeTrack?: Track | null;
  isPlaying?: boolean;
  brightnessDim?: number;
  initialScreensaver?: boolean;
  onOpenMochiStudio?: () => void;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

function parseMinutes(hhmm?: string): number | null {
  if (!hhmm) return null;
  const match = hhmm.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
}

function getDurationMin(task: StudyTask): number {
  const s = parseMinutes(task.startTime);
  const e = parseMinutes(task.endTime);
  if (s !== null && e !== null && e > s) {
    return Math.min(180, Math.max(5, e - s));
  }
  return 25;
}

function addMinutesToHHMM(hhmm: string, deltaMin: number): string {
  const base = parseMinutes(hhmm) ?? 9 * 60;
  const total = (base + deltaMin + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function fmtMMSS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

const SUBJECT_OPTIONS: Array<{ id: StudyCategoryId; label: string }> = [
  { id: 'physics', label: 'Physics' },
  { id: 'chemistry', label: 'Chemistry' },
  { id: 'biology', label: 'Biology' },
  { id: 'mcq', label: 'MCQ / Paper' },
  { id: 'recall', label: 'Active Recall' },
  { id: 'self-study', label: 'Self Study' },
];

const BREATH_LABELS: Record<BreathPattern, string[]> = {
  off: [],
  'calm-4-4': ['Inhale · 4s', 'Exhale · 4s'],
  'box-4-4-4-4': ['Inhale · 4s', 'Hold · 4s', 'Exhale · 4s', 'Rest · 4s'],
  'relax-4-7-8': ['Inhale · 4s', 'Hold · 7s', 'Exhale · 8s'],
};

const TOTAL_ZEN_FEATURES = ZEN_FEATURE_CATALOG.reduce((s, g) => s + g.count, 0);

export const ZenModeTaskRing: React.FC<ZenModeTaskRingProps> = ({
  store,
  onUpdateStore,
  zenConfig,
  onChangeZenConfig,
  wallpaperPreset = 'sequoia-forest',
  customWallpaperUrl = null,
  customWallpaperType = null,
  activeTrack = null,
  isPlaying = false,
  brightnessDim = 0,
  initialScreensaver = false,
  onOpenMochiStudio,
  onClose,
  onShowToast,
}) => {
  const todayDay = getTodayDayOfWeek();
  const todayStr = getTodayStr();

  const [viewMode, setViewMode] = useState<'ring' | 'map' | 'list' | 'analytics' | 'monthly' | 'skills'>('ring');
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const [selectedDay, setSelectedDay] = useState<DayOfWeekName>(todayDay);
  const [screensaverMode, setScreensaverMode] = useState<boolean>(initialScreensaver);
  const [showIntro, setShowIntro] = useState<boolean>(() => Boolean(zenConfig.zenIntroEnabled));
  const [studioOpen, setStudioOpen] = useState<boolean>(false);
  const [studioTab, setStudioTab] = useState<'animations' | 'colors' | 'sound' | 'features'>('animations');
  const [musicMenuOpen, setMusicMenuOpen] = useState<boolean>(false);
  const [addTaskOpen, setAddTaskOpen] = useState<boolean>(false);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [customMinutesOverride, setCustomMinutesOverride] = useState<number | null>(null);
  const [editingPomoTime, setEditingPomoTime] = useState<boolean>(false);
  const [pomoDraftMin, setPomoDraftMin] = useState<string>('25');
  const [rippleKey, setRippleKey] = useState(0);
  const [taskBurst, setTaskBurst] = useState<{ taskId: string; taskIndex: number; key: number } | null>(null);
  const [dayCompleteBurstKey, setDayCompleteBurstKey] = useState(0);
  const [goldTaskBurstKey, setGoldTaskBurstKey] = useState(0);
  const [goldDayBurstKey, setGoldDayBurstKey] = useState(0);
  const [goldWeekBurstKey, setGoldWeekBurstKey] = useState(0);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [breathPhase, setBreathPhase] = useState(0);
  const [skillBannerKey, setSkillBannerKey] = useState(0);
  const [skillBannerVisible, setSkillBannerVisible] = useState(false);
  const [skillBannerTitle, setSkillBannerTitle] = useState<'Completed Skill Power-Up' | 'Powering Up Skill'>('Powering Up Skill');
  const dayInitRef = React.useRef(false);
  const skillBannerTimerRef = React.useRef<number | null>(null);

  // Add task modal state
  const [newTitle, setNewTitle] = useState<string>('');
  const [newStartTime, setNewStartTime] = useState<string>(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  const [newDuration, setNewDuration] = useState<number>(25);
  const [newCategory, setNewCategory] = useState<StudyCategoryId>('physics');

  // Viewed week range + tasks (synchronized across Weekly Map, Dot List, Donuts & Monthly views)
  const viewedWeekInfo = useMemo(() => {
    const now = new Date();
    const dow = (now.getDay() + 6) % 7; // Mon=0
    const monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(now.getDate() - dow + weekOffset * 7);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const startIso = iso(monday);
    const endIso = iso(sunday);
    const label = `${monday.toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${sunday.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}`;
    const tasks = (store.tasks || []).filter((t) => {
      if (t.inboxUnscheduled) return false;
      const wKey = t.weekKey || (t.dateStr ? getWeekDatesForRef(t.dateStr)[0].dateStr : '');
      if (wKey) return wKey === startIso;
      return weekOffset === 0;
    });
    return {
      startIso,
      endIso,
      refDateStr: startIso,
      rangeLabel: label,
      tasks,
    };
  }, [store.tasks, weekOffset]);

  // Live clock
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Rotate zen quotes every 28s
  useEffect(() => {
    if (!zenConfig.showFocusQuote) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setQuoteIdx((q) => (q + 1) % ZEN_QUOTES.length);
    }, 28000);
    return () => window.clearInterval(id);
  }, [zenConfig.showFocusQuote]);

  // Breathing pacer ticker
  useEffect(() => {
    const phases = BREATH_LABELS[zenConfig.breathPattern];
    if (phases.length === 0) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setBreathPhase((p) => (p + 1) % phases.length);
    }, zenConfig.breathPattern === 'relax-4-7-8' ? 5600 : 4000);
    return () => window.clearInterval(id);
  }, [zenConfig.breathPattern]);

  // Sync Web Audio ambient sound with config
  useEffect(() => {
    zenAudioEngine.setAmbient(zenConfig.ambientSound, zenConfig.ambientVolume);
    return () => {
      zenAudioEngine.stopAmbient();
    };
  }, [zenConfig.ambientSound, zenConfig.ambientVolume]);

  // Automatically pick a random animation from all 1,000+ live & classic FX
  const pickRandomZenAnimation = useCallback(() => {
    const useClassic = Math.random() < 0.14 && ZEN_ANIMATIONS.length > 0;
    if (useClassic) {
      const pick = ZEN_ANIMATIONS[Math.floor(Math.random() * ZEN_ANIMATIONS.length)];
      onChangeZenConfig({ activeAnimation: pick.id });
    } else {
      const pick = ZEN_1000_ANIMATIONS[Math.floor(Math.random() * ZEN_1000_ANIMATIONS.length)];
      onChangeZenConfig({ activeAnimation: pick.id });
    }
  }, [onChangeZenConfig]);

  // Randomize animation automatically when switching days
  useEffect(() => {
    if (!dayInitRef.current) {
      dayInitRef.current = true;
      return;
    }
    pickRandomZenAnimation();
  }, [selectedDay, pickRandomZenAnimation]);

  useEffect(() => {
    return () => {
      if (skillBannerTimerRef.current) {
        window.clearTimeout(skillBannerTimerRef.current);
      }
    };
  }, []);

  // Active Day theme & color (7-day interconnected color system)
  const dayTheme = getDayTheme(selectedDay);
  const activeColor = zenConfig.useSevenDayColors
    ? zenConfig.dayColors[selectedDay] || dayTheme.defaultColor
    : '#6ee7b7';

  // Daily tasks strictly synced with viewed week in Weekly Planner
  const syncedTasks = useMemo(() => {
    return viewedWeekInfo.tasks
      .filter(
        (t) =>
          (t.dayOfWeek === selectedDay ||
            (t.dateStr && getWeekDatesForRef(viewedWeekInfo.refDateStr).find((w) => w.dayName === selectedDay)?.dateStr === t.dateStr)) &&
          t.category !== 'sleep' &&
          !t.isFreeTime &&
          !t.inboxUnscheduled
      )
      .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
  }, [viewedWeekInfo.tasks, viewedWeekInfo.refDateStr, selectedDay]);

  // Real synced tasks only — blank weeks stay genuinely blank (users can add suggested-only items)
  const ringNodes = useMemo(
    () => syncedTasks as Array<StudyTask & { isPlaceholder?: boolean }>,
    [syncedTasks]
  );

  const activeNodeIndex = useMemo(() => {
    const idx = ringNodes.findIndex((n) => !n.completed);
    return idx >= 0 ? idx : 0;
  }, [ringNodes]);

  const activeTask = ringNodes[activeNodeIndex];
  const allComplete = useMemo(
    () => ringNodes.length > 0 && ringNodes.every((n) => n.completed),
    [ringNodes]
  );
  const completedCount = ringNodes.filter((n) => n.completed).length;

  // Weekly completion percentage synced strictly to viewed week
  const weekPct = useMemo(() => {
    const pool = viewedWeekInfo.tasks.filter((t) => t.category !== 'sleep' && !t.isFreeTime && !t.inboxUnscheduled);
    if (pool.length === 0) return 0;
    return Math.round((pool.filter((t) => t.completed).length / pool.length) * 100);
  }, [viewedWeekInfo.tasks]);

  const dayPct = useMemo(() => {
    if (ringNodes.length === 0) return 0;
    return Math.round((completedCount / ringNodes.length) * 100);
  }, [ringNodes.length, completedCount]);

  // Live Study Game skill metrics for auto-showing ongoing / completed power-up card
  const studySkillSummary = useMemo(() => {
    const gs = loadStudyGameState();
    const merged = getMergedMapTasks(store.tasks || []);
    const metrics = computeStudyGameMetrics(store, merged, gs);
    const unlockedSet = new Set(gs.unlockedSkillIds);
    const nextSkill: StudySkillDef =
      STUDY_GAME_SKILLS.find((s) => !unlockedSet.has(s.id)) ||
      STUDY_GAME_SKILLS[STUDY_GAME_SKILLS.length - 1];
    return { metrics, nextSkill, unlockedCount: gs.unlockedSkillIds.length };
  }, [store, completedCount]);

  // Pomodoro state tied to active task duration (defaults to 25m on blank day)
  const activeTotalSec = useMemo(() => {
    const mins =
      customMinutesOverride ??
      (zenConfig.autoSyncDuration && activeTask ? getDurationMin(activeTask) : 25);
    return Math.max(60, mins * 60);
  }, [activeTask, customMinutesOverride, zenConfig.autoSyncDuration]);

  const [remainingSec, setRemainingSec] = useState<number>(activeTotalSec);
  const [pomoRunning, setPomoRunning] = useState<boolean>(false);

  useEffect(() => {
    setRemainingSec(activeTotalSec);
  }, [activeTask?.id, activeTotalSec]);

  const applyCustomMinutes = useCallback((mins: number) => {
    const clamped = Math.max(1, Math.min(180, Math.round(mins)));
    setCustomMinutesOverride(clamped);
    setPomoRunning(false);
    setRemainingSec(clamped * 60);
    setPomoDraftMin(String(clamped));
  }, []);

  const stepPomoMinutes = useCallback(
    (delta: number) => {
      const currentMin = Math.max(1, Math.round(remainingSec / 60));
      applyCustomMinutes(currentMin + delta);
    },
    [remainingSec, applyCustomMinutes]
  );

  const completeTaskByNode = useCallback(
    (node: StudyTask & { isPlaceholder?: boolean }, advanceByTimer = false) => {
      if (!node) return;
      const markingDone = advanceByTimer ? true : !node.completed;
      const nodeIdx = Math.max(0, ringNodes.findIndex((r) => r.id === node.id));
      const dayDoneAfter = ringNodes.filter((r) => (r.id === node.id ? markingDone : r.completed)).length;
      const dayPctAfter = ringNodes.length > 0 ? Math.round((dayDoneAfter / ringNodes.length) * 100) : 0;
      const willCompleteDay =
        markingDone &&
        ringNodes.length > 0 &&
        dayDoneAfter === ringNodes.length;

      const weekPool = viewedWeekInfo.tasks.filter(
        (t) => t.category !== 'sleep' && !t.isFreeTime && !t.inboxUnscheduled
      );
      const weekDoneAfter = weekPool.filter((t) => (t.id === node.id ? markingDone : t.completed)).length;
      const weekPctAfter = weekPool.length > 0 ? Math.round((weekDoneAfter / weekPool.length) * 100) : 0;
      const willCompleteWeek =
        markingDone &&
        weekPool.length > 0 &&
        weekDoneAfter === weekPool.length;

      if (zenConfig.chimeOnComplete && markingDone) {
        zenAudioEngine.playChime();
      }
      if (zenConfig.showCompletionRipples && markingDone) {
        setRippleKey((k) => k + 1);
        setTaskBurst({ taskId: node.id, taskIndex: nodeIdx, key: Date.now() });
        pickRandomZenAnimation();
        if (dayPctAfter >= 75 || weekPctAfter >= 75) {
          setGoldTaskBurstKey((k) => k + 1);
        }
      }
      if (markingDone && (willCompleteDay || dayPctAfter >= 75)) {
        if (willCompleteDay) setDayCompleteBurstKey((k) => k + 1);
        setGoldDayBurstKey((k) => k + 1);
      }
      if (markingDone && (willCompleteWeek || weekPctAfter >= 75)) {
        setGoldWeekBurstKey((k) => k + 1);
      }

      onUpdateStore((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === node.id ? { ...t, completed: markingDone } : t
        ),
      }));

      if (markingDone) {
        onChangeZenConfig({
          sessionsCompletedToday: (zenConfig.sessionsCompletedToday || 0) + 1,
        });
        // Auto-show the ongoing/completed skill power-up card WITHOUT stopping Pomodoro
        setSkillBannerTitle(willCompleteDay ? 'Completed Skill Power-Up' : 'Powering Up Skill');
        setSkillBannerKey((k) => k + 1);
        setSkillBannerVisible(true);
        if (skillBannerTimerRef.current) window.clearTimeout(skillBannerTimerRef.current);
        skillBannerTimerRef.current = window.setTimeout(() => {
          setSkillBannerVisible(false);
        }, 7000);
      }
      setCustomMinutesOverride(null);
      if (willCompleteDay) {
        onShowToast(`${selectedDay} Complete! Pomodoro keeps flowing into your next power-up.`);
      } else if (advanceByTimer) {
        onShowToast(`Completed "${node.title}" — ${TASK_ANIM_LABELS[getTaskAnimStyle(node.id, nodeIdx)]}`);
      } else if (markingDone) {
        onShowToast(`Done "${node.title}" · ${TASK_ANIM_LABELS[getTaskAnimStyle(node.id, nodeIdx)]}`);
      } else {
        onShowToast(`Synced with ${selectedDay} in Weekly Planner`);
      }
    },
    [
      ringNodes,
      viewedWeekInfo.tasks,
      onUpdateStore,
      onShowToast,
      onChangeZenConfig,
      pickRandomZenAnimation,
      selectedDay,
      zenConfig.chimeOnComplete,
      zenConfig.showCompletionRipples,
      zenConfig.sessionsCompletedToday,
    ]
  );

  // Countdown tick
  useEffect(() => {
    if (!pomoRunning || !activeTask) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          completeTaskByNode(activeTask, true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomoRunning, activeTask, completeTaskByNode]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setScreensaverMode((v) => !v);
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setAddTaskOpen((v) => !v);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setViewMode((v) => (v === 'ring' ? 'map' : 'ring'));
      } else if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        setStudioOpen((v) => !v);
      } else if (e.key === 'Escape') {
        if (addTaskOpen) setAddTaskOpen(false);
        else if (studioOpen) setStudioOpen(false);
        else if (screensaverMode) setScreensaverMode(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [addTaskOpen, studioOpen, screensaverMode, onClose]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const dur = Math.max(5, Math.min(180, Number(newDuration) || 25));
    const endTime = addMinutesToHHMM(newStartTime || '09:00', dur);
    const targetDateStr =
      getWeekDatesForRef(viewedWeekInfo.refDateStr).find((w) => w.dayName === selectedDay)?.dateStr ||
      viewedWeekInfo.refDateStr;
    const created: StudyTask = {
      id: `zen-${Date.now()}`,
      title: newTitle.trim(),
      startTime: newStartTime || '09:00',
      endTime,
      completed: false,
      dateStr: targetDateStr,
      dayOfWeek: selectedDay,
      category: newCategory,
      subjectId: `sub-${newCategory}`,
      priority: 'medium',
      notifyEnabled: true,
      oneWeekOnly: true,
      weekKey: viewedWeekInfo.startIso,
    };
    onUpdateStore((prev) => ({
      ...prev,
      tasks: [...prev.tasks, created],
    }));
    setNewTitle('');
    setAddTaskOpen(false);
    onShowToast(`Added "${created.title}" to ${selectedDay} (${dur}m)`);
  };

  const handleResetDayRing = () => {
    onUpdateStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        const wKey = t.weekKey || (t.dateStr ? getWeekDatesForRef(t.dateStr)[0].dateStr : '');
        return wKey === viewedWeekInfo.startIso && t.dayOfWeek === selectedDay
          ? { ...t, completed: false }
          : t;
      }),
    }));
    onShowToast(`Reset ${selectedDay} ring progress`);
  };

  const handleAddSuggestedSlot = (template: (typeof SUGGESTED_WEEK_SLOTS)[number]) => {
    const task = createSuggestedTaskForDay(template, selectedDay, viewedWeekInfo.refDateStr);
    onUpdateStore((prev) => ({ ...prev, tasks: [...prev.tasks, task] }));
    onShowToast(`Added suggested "${template.title}" to ${selectedDay}`);
  };

  const nodeCount = Math.max(1, ringNodes.length);
  const angleStep = 360 / nodeCount;
  const ringRotationDeg = ringNodes.length > 0 ? -activeNodeIndex * angleStep : 0;

  const progressRatio = activeTotalSec > 0 ? Math.min(1, Math.max(0, 1 - remainingSec / activeTotalSec)) : 0;
  const pomoRadius = 88;
  const pomoCircumference = 2 * Math.PI * pomoRadius;
  const pomoStrokeOffset = pomoCircumference * (1 - progressRatio);

  const timeFormatted = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateFormatted = now.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const breathLabels = BREATH_LABELS[zenConfig.breathPattern];
  const currentBreathText = breathLabels[breathPhase % Math.max(1, breathLabels.length)] || '';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="fixed inset-0 z-[120] overflow-hidden select-none text-white flex flex-col justify-between"
    >
      {/* Full-bleed blurred active desktop wallpaper */}
      {showIntro && (
        <JapaneseZenIntro
          accentColor={activeColor}
          samuraiMode={zenConfig.samuraiMode}
          onComplete={() => setShowIntro(false)}
        />
      )}
      <div className="pointer-events-none absolute inset-0 -z-20 scale-105">
        <LiveWallpaper
          preset={wallpaperPreset}
          customWallpaperUrl={customWallpaperUrl}
          customWallpaperType={customWallpaperType}
          activeTrack={activeTrack}
          isPlaying={isPlaying}
          brightnessDim={zenConfig.nightDimMode ? Math.max(38, brightnessDim) : Math.max(12, brightnessDim)}
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 saturate-150 transition-all duration-700"
        style={{
          backdropFilter: `blur(${zenConfig.blurStrengthPx}px)`,
          WebkitBackdropFilter: `blur(${zenConfig.blurStrengthPx}px)`,
          background: zenConfig.wallpaperTintGlow
            ? `radial-gradient(circle at 50% 48%, ${hexToRgba(activeColor, 0.22)} 0%, rgba(7,16,24,0.44) 48%, rgba(2,6,12,${
                zenConfig.nightDimMode ? 0.84 : 0.7
              }) 100%)`
            : `rgba(4, 10, 18, ${zenConfig.nightDimMode ? 0.76 : 0.56})`,
        }}
      />

      {/* Top Navigation Bar (Hidden completely in Screensaver mode) */}
      <AnimatePresence>
        {!screensaverMode && (
          <motion.header
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.28 }}
            className="relative z-20 flex items-start justify-between gap-3 px-5 sm:px-8 pt-5"
          >
            {/* Left: Day Magical Logo + Discipline Badge + View Switcher */}
            <div className="flex items-center gap-2 flex-wrap">
              <div
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full backdrop-blur-xl text-[11px] font-semibold tracking-[0.12em] uppercase"
                style={{
                  backgroundColor: hexToRgba(activeColor, 0.14),
                  color: activeColor,
                }}
              >
                {zenConfig.showMagicLogo && (
                  <DayMagicalLogo day={selectedDay} color={activeColor} size={18} />
                )}
                <span className="hidden sm:inline">{selectedDay} · {dayTheme.sigilName}</span>
                <span className="sm:hidden">{dayTheme.short}</span>
              </div>

              <div className="inline-flex items-center rounded-full bg-white/[0.08] backdrop-blur-xl p-0.5 flex-wrap">
                {(
                  [
                    { id: 'ring', label: 'Ring', icon: <Sparkles className="w-3 h-3" /> },
                    { id: 'map', label: 'Map', icon: <MapIcon className="w-3 h-3" /> },
                    { id: 'list', label: 'List', icon: <List className="w-3 h-3" /> },
                    { id: 'analytics', label: 'Donuts', icon: <BarChart3 className="w-3 h-3" /> },
                    { id: 'monthly', label: 'Monthly', icon: <Calendar className="w-3 h-3" /> },
                    { id: 'skills', label: 'Skills', icon: <Trophy className="w-3 h-3 text-amber-300" /> },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setViewMode(item.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                      viewMode === item.id ? 'bg-white/22 text-white shadow' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
                {onOpenMochiStudio && (
                  <button
                    type="button"
                    onClick={onOpenMochiStudio}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer text-emerald-200 hover:text-white hover:bg-emerald-400/20"
                    title="Open Mochi Studio (360°)"
                  >
                    <span className="w-2 h-2 rounded-full bg-gradient-to-br from-emerald-300 to-sky-300 shrink-0" />
                    <span>Mochi</span>
                  </button>
                )}
              </div>
            </div>

            {/* Center: Live Clock */}
            {zenConfig.showClock && (
              <div className="hidden lg:block absolute left-1/2 -translate-x-1/2 top-4 text-center pointer-events-none">
                <div className="text-[40px] font-light tracking-[-0.03em] tabular-nums leading-none text-white/95 drop-shadow-[0_6px_24px_rgba(0,0,0,0.42)]">
                  {timeFormatted}
                </div>
                <div className="mt-1 text-[10.5px] font-medium tracking-[0.08em] text-white/60">
                  {dateFormatted}
                </div>
              </div>
            )}

            {/* Right: Minimal Essential Controls (secondary tools tucked inside Settings) */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAddTaskOpen(true)}
                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/18 backdrop-blur-xl text-[11.5px] font-medium text-white flex items-center gap-1.5 cursor-pointer"
                title="Add task (N)"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Add Task</span>
              </button>
              <button
                type="button"
                onClick={() => setStudioOpen((v) => !v)}
                className="px-3 py-1.5 rounded-full backdrop-blur-xl text-[11.5px] font-medium flex items-center gap-1.5 cursor-pointer border border-white/12"
                style={{
                  backgroundColor: hexToRgba(activeColor, studioOpen ? 0.36 : 0.2),
                  color: '#fff',
                }}
                title="Settings, Music, Intro, Screensaver & Zen Tools (Z)"
              >
                <Settings className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Settings</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full bg-white/10 hover:bg-rose-500/50 backdrop-blur-xl text-white/80 hover:text-white cursor-pointer"
                title="Exit Zen Mode (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      {/* Main Content Stage: Daily Magical Ring OR Interconnected Weekly Ring Map */}
      <main className="relative flex-1 flex flex-col items-center justify-center px-4 overflow-y-auto soundbeats-scroll">
        <AnimatePresence mode="wait">
          {viewMode !== 'ring' && !screensaverMode ? (
            <motion.div
              key={`zen-suite-${viewMode}`}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.28 }}
              className="w-full max-w-[1080px] max-h-full flex flex-col gap-3 py-3 overflow-hidden"
            >
              {/* Compact Week Navigation Strip for Map / List / Donuts */}
              {viewMode !== 'monthly' && viewMode !== 'skills' && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="text-[12px] font-medium text-white/75">
                    {viewedWeekInfo.rangeLabel} ·{' '}
                    <span className="text-emerald-300">
                      {weekOffset === 0 ? 'Current Week' : `${weekOffset > 0 ? '+' : ''}${weekOffset}w`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWeekOffset((w) => w - 1)}
                      className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/18 text-[11px] font-medium text-white flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> Prev Week
                    </button>
                    <button
                      type="button"
                      onClick={() => setWeekOffset(0)}
                      className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/18 text-[11px] font-semibold text-emerald-200 cursor-pointer"
                    >
                      This Week
                    </button>
                    <button
                      type="button"
                      onClick={() => setWeekOffset((w) => w + 1)}
                      className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/18 text-[11px] font-medium text-white flex items-center gap-1 cursor-pointer"
                    >
                      Next Week <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <ZenWeeklySuite
                store={store}
                onUpdateStore={onUpdateStore}
                viewedWeekTasks={viewedWeekInfo.tasks}
                viewedWeekOffset={weekOffset}
                viewedWeekRangeLabel={viewedWeekInfo.rangeLabel}
                onPrevWeek={() => setWeekOffset((w) => w - 1)}
                onNextWeek={() => setWeekOffset((w) => w + 1)}
                onTodayWeek={() => setWeekOffset(0)}
                zenConfig={zenConfig}
                onChangeZenConfig={onChangeZenConfig}
                onShowToast={onShowToast}
                forcedTab={viewMode}
                hideHeader
                hideTabBar
                onSelectDayForRing={(d) => {
                  setSelectedDay(d);
                  setViewMode('ring');
                  onShowToast(`Opened ${d} Magical Ring`);
                }}
                onOpenMochiStudio={onOpenMochiStudio}
              />
            </motion.div>
          ) : (
            <motion.div
              key="daily-ring"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center justify-center w-full"
            >
              {screensaverMode && zenConfig.showClock && (
                <div className="mb-2 text-[52px] font-extralight tracking-[-0.04em] tabular-nums leading-none text-white/90">
                  {timeFormatted}
                </div>
              )}

              {/* Ethereal "Zen Magician" Now Work on Top (12 o'clock) */}
              <div className="relative z-20 mb-4 flex flex-col items-center text-center">
                <div
                  className="text-[10px] font-semibold uppercase tracking-[0.28em] mb-1"
                  style={{ color: hexToRgba(activeColor, 0.92) }}
                >
                  {ringNodes.length === 0
                    ? 'Blank Week · Suggested Only'
                    : allComplete
                    ? 'Day Complete · All Tasks Finished'
                    : 'Now Work · Click Top Node to Tick'}
                </div>
                <AnimatePresence mode="wait">
                  {activeTask ? (
                    <motion.h2
                      key={activeTask.id + '-' + activeTask.title}
                      initial={{ opacity: 0, y: 10, filter: 'blur(8px)', scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)', scale: 1 }}
                      exit={{ opacity: 0, y: -10, filter: 'blur(8px)', scale: 1.03 }}
                      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      className="text-[22px] sm:text-[30px] font-light tracking-[0.04em] text-white/96 cursor-pointer hover:opacity-85"
                      onClick={() => completeTaskByNode(activeTask)}
                      style={{
                        textShadow: `0 0 28px ${hexToRgba(activeColor, 0.6)}, 0 4px 16px rgba(0,0,0,0.45)`,
                      }}
                    >
                      {activeTask.title}
                    </motion.h2>
                  ) : (
                    <motion.div
                      key={`blank-${viewedWeekInfo.startIso}-${selectedDay}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="flex flex-col items-center gap-2"
                    >
                      <h2 className="text-[20px] sm:text-[26px] font-light tracking-[0.04em] text-white/85">
                        {selectedDay} is Blank
                      </h2>
                      {!screensaverMode && (
                        <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-lg">
                          {SUGGESTED_WEEK_SLOTS.slice(0, 3).map((tpl) => (
                            <button
                              key={tpl.key}
                              type="button"
                              onClick={() => handleAddSuggestedSlot(tpl)}
                              className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-emerald-400/25 border border-white/18 text-[10.5px] font-medium text-white/85 hover:text-white cursor-pointer transition-colors"
                            >
                              + {tpl.title.split('—')[0].trim()} ({tpl.startTime})
                            </button>
                          ))}
                          {weekOffset === 0 && (
                            <button
                              type="button"
                              onClick={() => setWeekOffset(-1)}
                              className="px-2.5 py-1 rounded-full bg-amber-400/18 hover:bg-amber-400/30 border border-amber-300/40 text-[10.5px] font-semibold text-amber-100 cursor-pointer transition-colors"
                            >
                              ← View Prev Week
                            </button>
                          )}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
                {currentBreathText && !screensaverMode && (
                  <motion.div
                    key={currentBreathText}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.78 }}
                    className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-white/75"
                  >
                    <Wind className="w-3 h-3" style={{ color: activeColor }} />
                    <span>{currentBreathText}</span>
                  </motion.div>
                )}
              </div>

              {/* Circular Task Ring + Middle Dream Core (Random 1,000+ Animations) */}
              <div className="relative w-[min(436px,82vw)] aspect-square flex items-center justify-center">
                {/* Completion Ripple Burst */}
                {zenConfig.showCompletionRipples && rippleKey > 0 && (
                  <motion.span
                    key={rippleKey}
                    initial={{ scale: 0.45, opacity: 0.7 }}
                    animate={{ scale: 1.35, opacity: 0 }}
                    transition={{ duration: 0.9, ease: 'easeOut' }}
                    style={{ borderColor: activeColor }}
                    className="pointer-events-none absolute inset-6 rounded-full border-2"
                  />
                )}

                {/* Soft luminous top halo beacon */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 w-28 h-28 rounded-full blur-3xl opacity-45"
                  style={{ backgroundColor: activeColor }}
                />

                {/* Rotating Ring Wrapper */}
                <motion.div
                  animate={{ rotate: ringRotationDeg }}
                  transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0"
                >
                  <svg viewBox="0 0 400 400" className="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true">
                    {/* Optional Outer Weekly Completion % Arc */}
                    {zenConfig.showWeekPctArc && (
                      <>
                        <circle
                          cx="200"
                          cy="200"
                          r="186"
                          fill="none"
                          stroke="rgba(255,255,255,0.08)"
                          strokeWidth="1.5"
                        />
                        <circle
                          cx="200"
                          cy="200"
                          r="186"
                          fill="none"
                          stroke={hexToRgba(activeColor, 0.48)}
                          strokeWidth="2"
                          strokeDasharray={2 * Math.PI * 186}
                          strokeDashoffset={2 * Math.PI * 186 * (1 - weekPct / 100)}
                          strokeLinecap="round"
                          transform="rotate(-90 200 200)"
                        />
                      </>
                    )}
                    {/* Dynamic N-equal-part segmented arcs matching ALL tasks (1,2,3,4,5,7,8,...) */}
                    {ringNodes.length === 0 && (
                      <circle
                        cx="200"
                        cy="200"
                        r="164"
                        fill="none"
                        stroke="rgba(255,255,255,0.18)"
                        strokeWidth="2.2"
                        strokeDasharray="6 8"
                      />
                    )}
                    {ringNodes.map((segNode, segIdx) => {
                      const dPath = getEqualArcSegmentPath(200, 200, 164, segIdx, nodeCount, nodeCount > 1 ? 5 : 0);
                      const isActiveSeg = segIdx === activeNodeIndex && !segNode.completed;
                      return (
                        <path
                          key={`arc-${segNode.id}`}
                          d={dPath}
                          fill="none"
                          stroke={
                            segNode.completed
                              ? activeColor
                              : isActiveSeg
                              ? '#ffffff'
                              : hexToRgba(activeColor, 0.34)
                          }
                          strokeWidth={isActiveSeg ? 5 : segNode.completed ? 4 : 2.5}
                          strokeLinecap="round"
                          style={
                            isActiveSeg || segNode.completed
                              ? { filter: `drop-shadow(0 0 ${isActiveSeg ? 12 : 7}px ${activeColor})` }
                              : undefined
                          }
                        />
                      );
                    })}
                  </svg>

                  {ringNodes.map((node, idx) => {
                    const angleRad = (((idx + 0.5) * angleStep - 90) * Math.PI) / 180;
                    const xPct = 50 + 41 * Math.cos(angleRad);
                    const yPct = 50 + 41 * Math.sin(angleRad);
                    const isActive = idx === activeNodeIndex && !node.completed;
                    const isHovered = hoveredNodeId === node.id;

                    return (
                      <div
                        key={node.id}
                        style={{ left: `${xPct}%`, top: `${yPct}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
                      >
                        <motion.div
                          animate={{ rotate: -ringRotationDeg }}
                          transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                          className="relative"
                        >
                          <motion.button
                            type="button"
                            onClick={() => completeTaskByNode(node)}
                            onMouseEnter={() => setHoveredNodeId(node.id)}
                            onMouseLeave={() => setHoveredNodeId((prev) => (prev === node.id ? null : prev))}
                            whileHover={{ scale: 1.16 }}
                            whileTap={{ scale: 0.9 }}
                            style={
                              isActive
                                ? {
                                    borderColor: '#ffffff',
                                    backgroundColor: hexToRgba(activeColor, 0.28),
                                    boxShadow: `0 0 0 8px ${hexToRgba(activeColor, 0.18)}, 0 0 32px ${activeColor}`,
                                  }
                                : node.completed
                                ? {
                                    borderColor: activeColor,
                                    backgroundColor: activeColor,
                                    boxShadow: `0 0 20px ${hexToRgba(activeColor, 0.52)}`,
                                  }
                                : { borderColor: hexToRgba(activeColor, 0.45) }
                            }
                            className={`relative rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer border-2 ${
                              isActive
                                ? 'w-12 h-12'
                                : node.completed
                                ? 'w-10 h-10 text-slate-950'
                                : 'w-9 h-9 bg-slate-950/35 backdrop-blur-md'
                            }`}
                          >
                            {node.completed && <Check className="w-5 h-5 stroke-[2.8]" />}
                            {isActive && (
                              <span
                                className={`w-3.5 h-3.5 rounded-full bg-white ${
                                  zenConfig.softVisualPulse ? 'animate-pulse' : ''
                                }`}
                              />
                            )}
                          </motion.button>

                          <AnimatePresence>
                            {isHovered && zenConfig.showTooltips && !screensaverMode && (
                              <motion.div
                                initial={{ opacity: 0, y: 4, scale: 0.94 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 4, scale: 0.94 }}
                                className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-2.5 px-3 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-2xl text-white text-[11px] whitespace-nowrap z-30"
                              >
                                <div className="font-medium">{node.title}</div>
                                <div className="text-[9.5px] tabular-nums" style={{ color: activeColor }}>
                                  {node.startTime} · {getDurationMin(node)}m
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      </div>
                    );
                  })}
                </motion.div>

                {/* Unique Per-Task + Golden Task Completion Burst Animations */}
                {taskBurst && (
                  <TaskCompletionBurst
                    key={taskBurst.key}
                    taskId={taskBurst.taskId}
                    taskIndex={taskBurst.taskIndex}
                    color={activeColor}
                    size={220}
                  />
                )}
                {goldTaskBurstKey > 0 && (dayPct >= 75 || weekPct >= 75) && (
                  <GoldenTaskFinishedFx burstKey={goldTaskBurstKey} size={252} />
                )}
                {goldWeekBurstKey > 0 && weekPct >= 75 && (
                  <GoldenWeekFinishedFx burstKey={goldWeekBurstKey} />
                )}

                {/* Middle Pomodoro Ring + Live Random Zen Animation */}
                <div className={`relative ${editingPomoTime ? 'z-30' : 'z-10'} w-[212px] h-[212px] rounded-full flex items-center justify-center`}>
                  {allComplete && (
                    <DayCompletePomodoroFx
                      activeColor={activeColor}
                      burstKey={dayCompleteBurstKey}
                    />
                  )}
                  {(allComplete || (dayPct >= 75 && goldDayBurstKey > 0)) && (
                    <GoldenDayFinishedFx burstKey={goldDayBurstKey} />
                  )}
                  <ZenAnimationStage
                    animationId={zenConfig.activeAnimation}
                    color={activeColor}
                    running={pomoRunning}
                    size={168}
                  />

                  <svg
                    viewBox="0 0 200 200"
                    className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
                    aria-hidden="true"
                  >
                    <circle
                      cx="100"
                      cy="100"
                      r={pomoRadius}
                      fill="rgba(6,14,22,0.28)"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="3.2"
                    />
                    <circle
                      cx="100"
                      cy="100"
                      r={pomoRadius}
                      fill="none"
                      stroke={activeColor}
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={pomoCircumference}
                      strokeDashoffset={pomoStrokeOffset}
                      style={{ filter: `drop-shadow(0 0 10px ${hexToRgba(activeColor, 0.72)})` }}
                      className="transition-all duration-700 ease-out"
                    />
                  </svg>

                  {/* Center Readout — Minimal & Clean (click time to edit) */}
                  <div className="relative z-10 flex flex-col items-center gap-1.5">
                    {zenConfig.showMagicLogo && (
                      <DayMagicalLogo day={selectedDay} color={activeColor} size={22} />
                    )}
                    {allComplete && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-[9.5px] font-bold uppercase tracking-wider text-amber-100"
                      >
                        Day Done
                      </motion.div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setPomoDraftMin(String(Math.max(1, Math.round(remainingSec / 60))));
                        setEditingPomoTime((v) => !v);
                      }}
                      className="text-[36px] font-light tracking-[-0.025em] tabular-nums text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.65)] hover:text-emerald-200 transition-colors cursor-pointer px-2 rounded-xl leading-none"
                      title="Click to adjust Pomodoro duration"
                      aria-label="Edit Pomodoro duration"
                    >
                      {fmtMMSS(remainingSec)}
                    </button>
                    <AnimatePresence>
                      {editingPomoTime && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.96 }}
                          transition={{ duration: 0.16 }}
                          onClick={(e) => e.stopPropagation()}
                          className="absolute top-[calc(100%+10px)] left-1/2 -translate-x-1/2 z-40 w-[238px] rounded-2xl bg-slate-950/92 backdrop-blur-2xl border border-white/20 p-3 shadow-2xl space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-white/90">
                              Pomodoro Time (min)
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditingPomoTime(false)}
                              className="p-0.5 rounded-md hover:bg-white/15 text-white/60 hover:text-white cursor-pointer"
                              aria-label="Close timer editor"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={1}
                              max={180}
                              value={pomoDraftMin}
                              onChange={(e) => setPomoDraftMin(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  const n = Number(pomoDraftMin);
                                  if (Number.isFinite(n) && n > 0) {
                                    applyCustomMinutes(n);
                                    setEditingPomoTime(false);
                                  }
                                } else if (e.key === 'Escape') {
                                  setEditingPomoTime(false);
                                }
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/20 text-white text-[12px] tabular-nums focus:outline-none focus:border-emerald-300"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const n = Number(pomoDraftMin);
                                if (Number.isFinite(n) && n > 0) {
                                  applyCustomMinutes(n);
                                  setEditingPomoTime(false);
                                }
                              }}
                              style={{ backgroundColor: hexToRgba(activeColor, 0.35) }}
                              className="px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white hover:brightness-110 cursor-pointer shrink-0"
                            >
                              Set
                            </button>
                          </div>
                          <div className="flex items-center flex-wrap gap-1">
                            {[15, 25, 45, 60, 90].map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => {
                                  applyCustomMinutes(m);
                                  setEditingPomoTime(false);
                                }}
                                className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold cursor-pointer transition-colors ${
                                  Math.round(activeTotalSec / 60) === m
                                    ? 'bg-emerald-400 text-emerald-950'
                                    : 'bg-white/10 hover:bg-white/20 text-white/80'
                                }`}
                              >
                                {m}m
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                setCustomMinutesOverride(null);
                                setPomoRunning(false);
                                setEditingPomoTime(false);
                              }}
                              className="px-2 py-1 rounded-lg text-[10.5px] font-semibold bg-white/8 hover:bg-white/18 text-white/70 hover:text-white cursor-pointer"
                            >
                              Auto
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPomoTime(false);
                          setPomoRunning((v) => !v);
                        }}
                        style={{ backgroundColor: hexToRgba(activeColor, 0.28) }}
                        className="px-3 py-1 rounded-full backdrop-blur-xl text-white text-[11px] font-medium flex items-center gap-1 cursor-pointer hover:brightness-110"
                      >
                        {pomoRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                        <span>{pomoRunning ? 'Pause' : 'Focus'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPomoRunning(false);
                          setRemainingSec(activeTotalSec);
                        }}
                        className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-xl text-white/75 hover:text-white cursor-pointer"
                        title="Reset timer"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Auto-Shown Ongoing / Completed Skill Power-Up Banner (does not interrupt Pomodoro) */}
              <AnimatePresence>
                {!screensaverMode && (skillBannerVisible || pomoRunning) && (
                  <motion.button
                    key={`skill-banner-${skillBannerVisible ? skillBannerKey : 'active'}`}
                    type="button"
                    onClick={() => setViewMode('skills')}
                    initial={{ opacity: 0, y: 14, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.96 }}
                    transition={{ duration: 0.28 }}
                    className="mt-4 flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-slate-950/60 backdrop-blur-2xl border border-white/15 hover:border-white/30 transition-colors cursor-pointer max-w-[340px] w-full text-left shadow-xl"
                  >
                    <img
                      src={POWER_ARTWORK[studySkillSummary.nextSkill.category]}
                      alt={studySkillSummary.nextSkill.title}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-xl object-cover border shrink-0"
                      style={{ borderColor: TIER_META[studySkillSummary.nextSkill.tier].color }}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-300 truncate">
                          {skillBannerVisible ? skillBannerTitle : 'Ongoing Skill Power-Up'}
                        </span>
                        <span className="text-[9.5px] font-bold text-white/75 tabular-nums shrink-0">
                          Lv {studySkillSummary.metrics.levelInfo.level}
                        </span>
                      </div>
                      <div className="text-[11.5px] font-semibold text-white truncate">
                        {studySkillSummary.nextSkill.title}
                      </div>
                      <div className="h-1.5 rounded-full bg-white/12 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${studySkillSummary.metrics.levelInfo.pct}%`,
                            backgroundColor: TIER_META[studySkillSummary.nextSkill.tier].color,
                          }}
                        />
                      </div>
                    </div>
                  </motion.button>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom 7-Day Interconnected Switcher Strip (Hidden in Screensaver mode) */}
      <AnimatePresence>
        {!screensaverMode && (
          <motion.footer
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="relative z-20 flex flex-col items-center gap-2 pb-5 px-4"
          >
            {zenConfig.showFocusQuote && viewMode === 'ring' && (
              <div className="text-[11px] text-white/55 italic text-center max-w-lg truncate">
                {zenConfig.dailyIntention || ZEN_QUOTES[quoteIdx]}
              </div>
            )}
            <div className="flex items-center gap-1.5 flex-wrap justify-center px-3 py-1.5 rounded-full bg-white/[0.06] backdrop-blur-2xl">
              {ZEN_DAY_THEMES.map((dt) => {
                const c = zenConfig.useSevenDayColors ? zenConfig.dayColors[dt.day] || dt.defaultColor : '#6ee7b7';
                const active = selectedDay === dt.day;
                const isToday = dt.day === todayDay;
                const dayTasks = viewedWeekInfo.tasks.filter(
                  (t) => t.dayOfWeek === dt.day && t.category !== 'sleep' && !t.isFreeTime && !t.inboxUnscheduled
                );
                const dDone = dayTasks.filter((t) => t.completed).length;
                const dPct = dayTasks.length > 0 ? Math.round((dDone / dayTasks.length) * 100) : 0;
                const starColor = dPct >= 75 ? '#fde047' : dPct > 0 ? c : 'rgba(255,255,255,0.28)';
                return (
                  <button
                    key={dt.day}
                    type="button"
                    onClick={() => {
                      setSelectedDay(dt.day);
                      setViewMode('ring');
                    }}
                    style={
                      active
                        ? {
                            backgroundColor: hexToRgba(c, 0.26),
                            boxShadow: `0 0 14px ${hexToRgba(c, 0.45)}`,
                            color: '#fff',
                          }
                        : undefined
                    }
                    className={`px-2.5 py-1 rounded-full flex items-center gap-1.5 text-[10.5px] font-semibold transition-all cursor-pointer ${
                      active ? '' : 'text-white/60 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {/* Samurai 4-point star for each day (gold >= 75%) */}
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className="shrink-0"
                      style={dPct >= 75 ? { filter: 'drop-shadow(0 0 5px rgba(253,224,71,0.85))' } : undefined}
                    >
                      <path
                        d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
                        fill={dPct > 0 ? starColor : 'none'}
                        stroke={starColor}
                        strokeWidth={dPct > 0 ? '0' : '2'}
                      />
                    </svg>
                    <span>{dt.short}</span>
                    {isToday && <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: c }} />}
                  </button>
                );
              })}
              <span className="text-white/25 mx-1">|</span>
              <span className="inline-flex items-center gap-1 text-[10.5px] text-amber-200/90 tabular-nums px-1">
                <Flame className="w-3 h-3" /> {zenConfig.streakDays}d
              </span>
            </div>
          </motion.footer>
        )}
      </AnimatePresence>

      {/* Screensaver Single Quiet OFF Button */}
      {screensaverMode && (
        <button
          type="button"
          onClick={() => setScreensaverMode(false)}
          className="fixed bottom-6 right-6 z-40 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/22 backdrop-blur-xl text-white/75 hover:text-white text-[11.5px] font-medium flex items-center gap-1.5 cursor-pointer"
        >
          <Power className="w-3.5 h-3.5" />
          <span>Off</span>
        </button>
      )}

      {/* Zen Studio Slide-Over Drawer (22 Animations, 7 Colors, Audio & Breath, 34+ Features) */}
      <AnimatePresence>
        {studioOpen && !screensaverMode && (
          <motion.aside
            initial={{ x: '100%', opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.6 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="fixed top-4 right-4 bottom-4 z-50 w-[calc(100vw-32px)] sm:w-[390px] rounded-[28px] bg-slate-950/82 backdrop-blur-3xl border border-white/18 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div>
                <h3 className="text-[15px] font-semibold text-white flex items-center gap-2">
                  <Settings className="w-4 h-4" style={{ color: activeColor }} />
                  Settings · Zen Studio
                </h3>
                <p className="text-[10.5px] text-white/55">Quick controls, Mochi Studio, music &amp; {TOTAL_ZEN_FEATURES} Zen features</p>
              </div>
              <button
                type="button"
                onClick={() => setStudioOpen(false)}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Secondary Controls tucked cleanly inside Settings */}
            <div className="px-3.5 py-2.5 border-b border-white/10 space-y-2">
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setStudioOpen(false);
                    setShowIntro(true);
                  }}
                  className="py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-white/85 text-[10px] font-semibold flex flex-col items-center gap-0.5 cursor-pointer"
                  title="Replay Japanese Zen Intro"
                >
                  <span className="text-[12px] font-serif leading-none">禅</span>
                  <span>Intro</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudioTab('sound')}
                  className={`py-1.5 rounded-xl text-[10px] font-semibold flex flex-col items-center gap-0.5 cursor-pointer ${
                    zenConfig.ambientSound !== 'off'
                      ? 'bg-emerald-400/24 text-emerald-100 border border-emerald-300/45'
                      : 'bg-white/[0.06] hover:bg-white/[0.14] text-white/85'
                  }`}
                  title="Zen Music & Soundscapes"
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>Music</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudioOpen(false);
                    setScreensaverMode(true);
                  }}
                  className="py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-white/85 text-[10px] font-semibold flex flex-col items-center gap-0.5 cursor-pointer"
                  title="Zen Screensaver Mode (Space)"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Screen</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadZenRingSingleFileHtml(
                      ringNodes.map((n) => ({
                        id: n.id,
                        title: n.title,
                        startTime: n.startTime,
                        durationMin: getDurationMin(n),
                        completed: n.completed,
                      }))
                    );
                    onShowToast('Downloaded offline single-file Zen Ring (.html)');
                  }}
                  className="py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-white/85 text-[10px] font-semibold flex flex-col items-center gap-0.5 cursor-pointer"
                  title="Download offline .html"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export</span>
                </button>
              </div>
              {onOpenMochiStudio && (
                <button
                  type="button"
                  onClick={() => {
                    setStudioOpen(false);
                    onOpenMochiStudio();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-400/18 to-sky-400/18 hover:from-emerald-400/28 hover:to-sky-400/28 border border-emerald-300/30 text-[11px] font-semibold text-emerald-100 cursor-pointer transition-all"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Open Mochi Studio (360°)</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-emerald-200/80" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-4 gap-1 p-2.5 border-b border-white/10 text-[10.5px]">
              {(
                [
                  { id: 'animations', label: `Anim (${ZEN_ANIMATIONS.length})` },
                  { id: 'colors', label: '7 Colors' },
                  { id: 'sound', label: 'Sound' },
                  { id: 'features', label: `All (${TOTAL_ZEN_FEATURES})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStudioTab(tab.id)}
                  className={`py-1.5 rounded-xl font-semibold transition-colors cursor-pointer ${
                    studioTab === tab.id ? 'bg-white/18 text-white' : 'text-white/55 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto soundbeats-scroll p-4 space-y-4">
              {studioTab === 'animations' && (() => {
                const activeAnimMeta =
                  ZEN_1000_ANIMATIONS.find((a) => a.id === zenConfig.activeAnimation) ||
                  ZEN_ANIMATIONS.find((a) => a.id === zenConfig.activeAnimation);
                const exportItems = viewedWeekInfo.tasks
                  .filter((n) => n.category !== 'sleep' && !n.isFreeTime)
                  .slice(0, 12)
                  .map((n) => ({
                    id: n.id,
                    title: n.title,
                    startTime: n.startTime,
                    durationMin: getDurationMin(n),
                    completed: n.completed,
                  }));

                return (
                <div className="space-y-3">
                  {/* Automatic Random Animation Engine Status (no manual selection) */}
                  <div className="rounded-2xl bg-white/[0.05] border border-white/14 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        Auto-Random FX Active
                      </span>
                      <span className="text-[10px] font-semibold text-white/55 tabular-nums">
                        {ZEN_1000_ANIMATIONS.length + ZEN_ANIMATIONS.length} total
                      </span>
                    </div>
                    <div className="rounded-xl bg-slate-950/50 border border-white/10 px-3 py-2.5">
                      <div className="text-[9.5px] text-white/50 uppercase tracking-wider">Now Playing</div>
                      <div className="text-[13px] font-semibold text-white mt-0.5 truncate">
                        {activeAnimMeta?.name || 'Harmonic Flow'}
                      </div>
                      <div className="text-[10px] text-white/55 truncate mt-0.5">
                        {activeAnimMeta?.mood || 'Zen Focus'}
                      </div>
                    </div>
                    <p className="text-[10.5px] text-white/60 leading-relaxed">
                      Every animation rotates automatically at random whenever you switch days or finish a task. Gold celebrations appear only when a day or week reaches 75% or finishes.
                    </p>
                  </div>

                  {/* Downloadable Extensions (Separate Zen, Separate OS, or Mixed — Nothing Removed!) */}
                  <div className="rounded-2xl bg-white/[0.05] border border-white/14 p-2.5 space-y-2 mt-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-white/80 flex items-center gap-1.5">
                      <Download className="w-3 h-3 text-emerald-300" />
                      <span>Download Extensions (Separate / Mixed)</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          downloadSeparateZenExtensionPack(exportItems, '#facc15');
                          onShowToast('Downloaded Separate Zen Extension Pack');
                        }}
                        className="py-1.5 px-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/35 border border-amber-300/40 text-amber-100 text-[9.5px] font-bold cursor-pointer"
                      >
                        Zen Only
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          downloadSeparateOsExtensionPack(exportItems, '#38bdf8');
                          onShowToast('Downloaded Separate Full OS Extension Pack');
                        }}
                        className="py-1.5 px-1 rounded-lg bg-sky-400/20 hover:bg-sky-400/35 border border-sky-300/40 text-sky-100 text-[9.5px] font-bold cursor-pointer"
                      >
                        Full OS Only
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          downloadMixedOsZenExtensionPack(exportItems, '#facc15');
                          onShowToast('Downloaded Mixed OS + Zen Extension Pack');
                        }}
                        className="py-1.5 px-1 rounded-lg bg-gradient-to-r from-amber-300 to-emerald-300 text-slate-950 text-[9.5px] font-extrabold cursor-pointer"
                      >
                        Mixed Pack
                      </button>
                    </div>
                  </div>
                </div>
                );
              })()}

              {studioTab === 'colors' && (
                <div className="space-y-3">
                  <label className="flex items-center justify-between px-3 py-2.5 rounded-2xl bg-white/[0.05] text-[12px] cursor-pointer">
                    <span className="flex items-center gap-2">
                      <Palette className="w-4 h-4 text-emerald-300" />
                      Use 7-Day Magical Colors
                    </span>
                    <input
                      type="checkbox"
                      checked={zenConfig.useSevenDayColors}
                      onChange={(e) => onChangeZenConfig({ useSevenDayColors: e.target.checked })}
                      className="w-4 h-4 accent-emerald-400"
                    />
                  </label>
                  <div className="space-y-2">
                    {DAYS_OF_WEEK.map((day) => {
                      const theme = getDayTheme(day);
                      const chosen = zenConfig.dayColors[day] || theme.defaultColor;
                      return (
                        <div
                          key={day}
                          className="rounded-2xl bg-white/[0.04] border border-white/10 p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-2 text-[12px] font-medium">
                              <DayMagicalLogo day={day} color={chosen} size={20} />
                              <span>{day}</span>
                              <span className="text-[10px] text-white/45">{theme.sigilName}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedDay(day)}
                              className="text-[10px] text-emerald-300 hover:underline cursor-pointer"
                            >
                              Focus
                            </button>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {ZEN_SEVEN_COLOR_SWATCHES.map((sw) => (
                              <button
                                key={sw}
                                type="button"
                                onClick={() =>
                                  onChangeZenConfig({
                                    useSevenDayColors: true,
                                    dayColors: { ...zenConfig.dayColors, [day]: sw },
                                  })
                                }
                                style={{
                                  backgroundColor: sw,
                                  boxShadow: chosen.toLowerCase() === sw.toLowerCase() ? '0 0 0 2px #fff' : 'none',
                                }}
                                className="w-5 h-5 rounded-full cursor-pointer"
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeZenConfig({ dayColors: { ...DEFAULT_DAY_COLORS } })}
                    className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/18 text-[11.5px] font-medium cursor-pointer"
                  >
                    Reset 7 Magical Colors
                  </button>
                </div>
              )}

              {studioTab === 'sound' && (
                <div className="space-y-4">
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-semibold text-white/75 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Music className="w-3.5 h-3.5 text-emerald-300" /> Zen Music (Offline Synth)
                      </span>
                      {zenConfig.ambientSound !== 'off' && (
                        <button
                          type="button"
                          onClick={() => onChangeZenConfig({ ambientSound: 'off' })}
                          className="text-[10px] text-rose-300 hover:underline cursor-pointer"
                        >
                          Turn Off
                        </button>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {ZEN_MUSIC_TRACKS.filter((t) => t.kind === 'music').map((tr) => {
                        const active = zenConfig.ambientSound === tr.id;
                        return (
                          <button
                            key={tr.id}
                            type="button"
                            onClick={() =>
                              onChangeZenConfig({ ambientSound: active ? 'off' : tr.id })
                            }
                            className={`w-full px-3 py-2 rounded-xl text-left flex items-center justify-between transition-all cursor-pointer ${
                              active
                                ? 'bg-emerald-400/22 border border-emerald-300/50 text-white'
                                : 'bg-white/[0.05] border border-transparent text-white/75 hover:bg-white/[0.1]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-[11.5px] font-semibold truncate">{tr.title}</div>
                              <div className="text-[9.5px] text-white/55 truncate">{tr.subtitle}</div>
                            </div>
                            <span className="text-[9.5px] font-semibold ml-2 shrink-0" style={{ color: tr.accent }}>
                              {active ? 'PLAYING' : tr.bpmLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="text-[11px] font-semibold text-white/70 flex items-center gap-1.5 pt-1">
                      <Volume2 className="w-3.5 h-3.5" /> Nature Ambience
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'off', label: 'Silent' },
                          { id: 'rain', label: 'Soft Rain' },
                          { id: 'bowl', label: 'Singing Bowl' },
                          { id: 'wind', label: 'Forest Wind' },
                        ] as Array<{ id: AmbientSoundId; label: string }>
                      ).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => onChangeZenConfig({ ambientSound: s.id })}
                          className={`py-2 px-3 rounded-xl text-[11.5px] font-medium cursor-pointer ${
                            zenConfig.ambientSound === s.id
                              ? 'bg-emerald-400/25 border border-emerald-300/50 text-white'
                              : 'bg-white/[0.05] text-white/70 hover:bg-white/[0.1]'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                    <label className="block space-y-1 pt-1">
                      <div className="flex justify-between text-[10.5px] text-white/60">
                        <span>Music &amp; Ambient Volume</span>
                        <span>{Math.round(zenConfig.ambientVolume * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.05}
                        max={1}
                        step={0.05}
                        value={zenConfig.ambientVolume}
                        onChange={(e) => onChangeZenConfig({ ambientVolume: Number(e.target.value) })}
                        className="w-full accent-emerald-400"
                      />
                    </label>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold text-white/70 flex items-center gap-1.5">
                      <Wind className="w-3.5 h-3.5" /> Breathing Pacer
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'off', label: 'Off' },
                          { id: 'calm-4-4', label: 'Calm 4–4' },
                          { id: 'box-4-4-4-4', label: 'Box 4–4–4–4' },
                          { id: 'relax-4-7-8', label: 'Relax 4–7–8' },
                        ] as Array<{ id: BreathPattern; label: string }>
                      ).map((bp) => (
                        <button
                          key={bp.id}
                          type="button"
                          onClick={() => onChangeZenConfig({ breathPattern: bp.id })}
                          className={`py-2 px-3 rounded-xl text-[11.5px] font-medium cursor-pointer ${
                            zenConfig.breathPattern === bp.id
                              ? 'bg-sky-400/25 border border-sky-300/50 text-white'
                              : 'bg-white/[0.05] text-white/70 hover:bg-white/[0.1]'
                          }`}
                        >
                          {bp.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.05] text-[11.5px] cursor-pointer">
                    <span>Play Chime on Tick / Complete</span>
                    <input
                      type="checkbox"
                      checked={zenConfig.chimeOnComplete}
                      onChange={(e) => onChangeZenConfig({ chimeOnComplete: e.target.checked })}
                      className="w-4 h-4 accent-emerald-400"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => zenAudioEngine.playChime()}
                    className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/18 text-[11.5px] cursor-pointer"
                  >
                    Preview Chime Sound
                  </button>
                </div>
              )}

              {studioTab === 'features' && (
                <div className="space-y-3.5 text-[11.5px]">
                  <div className="space-y-2 rounded-2xl bg-white/[0.04] border border-white/10 p-3">
                    <div className="font-semibold text-white">Corner Half-Ring (All Apps)</div>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-white/75">Show Transparent Left-Corner Half-Ring</span>
                      <input
                        type="checkbox"
                        checked={zenConfig.showCornerHalfRing}
                        onChange={(e) => onChangeZenConfig({ showCornerHalfRing: e.target.checked })}
                        className="w-4 h-4 accent-emerald-400"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex justify-between text-[10px] text-white/55">
                        <span>Vertical Position</span>
                        <span>{zenConfig.cornerHalfRingTopPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={18}
                        max={78}
                        value={zenConfig.cornerHalfRingTopPct}
                        onChange={(e) => onChangeZenConfig({ cornerHalfRingTopPct: Number(e.target.value) })}
                        className="w-full accent-emerald-400"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex justify-between text-[10px] text-white/55">
                        <span>Half-Ring Scale</span>
                        <span>{Math.round(zenConfig.cornerHalfRingScale * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.85}
                        max={1.25}
                        step={0.05}
                        value={zenConfig.cornerHalfRingScale}
                        onChange={(e) => onChangeZenConfig({ cornerHalfRingScale: Number(e.target.value) })}
                        className="w-full accent-emerald-400"
                      />
                    </label>
                  </div>

                  <div className="space-y-1.5">
                    {(
                      [
                        ['autoAdvanceTimer', 'Auto-Advance Timer'],
                        ['autoRotateByDay', 'Day-by-Day Auto Ring Rotation'],
                        ['autoRolloverMissed', 'Auto-Rollover Unfinished Tasks'],
                        ['showMagicLogo', 'Show 7-Day Magical Logos'],
                        ['showWeekPctArc', 'Outer Weekly Progress % Arc'],
                        ['showWeeklyBridgeGlow', 'Glowing Weekly Map Bridges'],
                        ['showCompletionRipples', 'Completion Ripple Burst'],
                        ['showClock', 'Show Top Clock'],
                        ['showTooltips', 'Show Node Hover Tooltips'],
                        ['showFocusQuote', 'Show Intention / Zen Quote'],
                        ['wallpaperTintGlow', 'Day-Color Wallpaper Tint Glow'],
                        ['nightDimMode', 'Night Deep-Dim Atmosphere'],
                        ['softVisualPulse', 'Soft Active Node Pulse'],
                        ['microBreakAlert', 'Micro-Break Reminder'],
                        ['autoSyncDuration', 'Sync Timer to Task Duration'],
                      ] as Array<[keyof ZenMagicConfig, string]>
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] cursor-pointer"
                      >
                        <span className="text-white/80">{label}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(zenConfig[key])}
                          onChange={(e) => onChangeZenConfig({ [key]: e.target.checked } as Partial<ZenMagicConfig>)}
                          className="w-4 h-4 accent-emerald-400"
                        />
                      </label>
                    ))}
                  </div>

                  <div className="rounded-xl bg-white/[0.04] p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-white/85 font-semibold">Pomodoro Duration</span>
                      <span className="text-emerald-300 font-semibold tabular-nums">
                        {Math.round(activeTotalSec / 60)} min
                        {customMinutesOverride !== null ? ' (custom)' : ' (auto)'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[15, 25, 45, 60, 90].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => applyCustomMinutes(m)}
                          className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold cursor-pointer transition-colors ${
                            customMinutesOverride === m
                              ? 'bg-emerald-400 text-emerald-950'
                              : 'bg-white/10 hover:bg-white/20 text-white/80'
                          }`}
                        >
                          {m}m
                        </button>
                      ))}
                      {customMinutesOverride !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomMinutesOverride(null);
                            setPomoRunning(false);
                          }}
                          className="px-2 py-1 rounded-lg text-[10.5px] font-semibold bg-white/8 hover:bg-white/18 text-white/70 hover:text-white cursor-pointer"
                        >
                          Use Task Time
                        </button>
                      )}
                    </div>
                  </div>

                  <label className="block space-y-1 px-1">
                    <div className="flex justify-between text-[10.5px] text-white/60">
                      <span>Wallpaper Blur Strength</span>
                      <span>{zenConfig.blurStrengthPx}px</span>
                    </div>
                    <input
                      type="range"
                      min={14}
                      max={64}
                      value={zenConfig.blurStrengthPx}
                      onChange={(e) => onChangeZenConfig({ blurStrengthPx: Number(e.target.value) })}
                      className="w-full accent-emerald-400"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[10.5px] text-white/65">Daily Intention Mantra</span>
                    <input
                      type="text"
                      value={zenConfig.dailyIntention}
                      onChange={(e) => onChangeZenConfig({ dailyIntention: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.07] text-white text-[11.5px] outline-none"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[10.5px] text-white/65">Gratitude Reflection Note</span>
                    <textarea
                      rows={2}
                      value={zenConfig.gratitudeNote}
                      onChange={(e) => onChangeZenConfig({ gratitudeNote: e.target.value })}
                      placeholder="One thing that went calmly today..."
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.07] text-white text-[11.5px] outline-none resize-none"
                    />
                  </label>

                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.04]">
                    <span className="text-white/70">Energy Level</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((lv) => (
                        <button
                          key={lv}
                          type="button"
                          onClick={() => onChangeZenConfig({ energyLevel: lv })}
                          className={`w-6 h-6 rounded-full text-[10.5px] font-bold cursor-pointer ${
                            zenConfig.energyLevel >= lv ? 'bg-emerald-400 text-slate-950' : 'bg-white/10 text-white/50'
                          }`}
                        >
                          {lv}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetDayRing}
                    className="w-full py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 text-rose-100 text-[11.5px] font-medium cursor-pointer"
                  >
                    Reset {selectedDay} Ring Progress
                  </button>

                  {/* Full 34+ Features Directory */}
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="text-[10.5px] font-semibold uppercase tracking-wider text-emerald-200/80">
                      Included Zen Feature Pack ({TOTAL_ZEN_FEATURES})
                    </div>
                    {ZEN_FEATURE_CATALOG.map((grp) => (
                      <div key={grp.group} className="rounded-xl bg-white/[0.03] p-2.5 space-y-1">
                        <div className="text-[10.5px] font-semibold text-white/90">
                          {grp.group} ({grp.count})
                        </div>
                        <ul className="grid grid-cols-1 gap-0.5 text-[10px] text-white/55">
                          {grp.items.map((it) => (
                            <li key={it}>• {it}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Quick Add Task Modal */}
      <AnimatePresence>
        {addTaskOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAddTaskOpen(false)}
            className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleAddTask}
              className="w-full max-w-[400px] rounded-[26px] bg-slate-900/80 backdrop-blur-3xl p-6 text-white shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[16px] font-semibold text-white">Add Task · {selectedDay}</h3>
                  <p className="text-[11px] text-white/55">Syncs live with Weekly Planner &amp; Corner Half-Ring</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddTaskOpen(false)}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                autoFocus
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Physics Past Paper MCQ"
                className="w-full h-10 px-3.5 rounded-xl bg-white/[0.08] text-white placeholder-white/40 text-[13px] outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="time"
                  value={newStartTime}
                  onChange={(e) => setNewStartTime(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white/[0.08] text-white text-[13px] outline-none"
                />
                <input
                  type="number"
                  min={5}
                  max={180}
                  step={5}
                  value={newDuration}
                  onChange={(e) => setNewDuration(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl bg-white/[0.08] text-white text-[13px] outline-none tabular-nums"
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {SUBJECT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNewCategory(opt.id)}
                    className={`px-2 py-1.5 rounded-xl text-[10.5px] font-medium cursor-pointer ${
                      newCategory === opt.id ? 'bg-emerald-300/28 text-white' : 'bg-white/[0.06] text-white/65'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddTaskOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/10 text-[12px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[12px] font-bold cursor-pointer"
                >
                  Add &amp; Sync
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
