import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlarmClock,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Droplets,
  Edit3,
  Eraser,
  FileSpreadsheet,
  Flame,
  Inbox,
  LayoutGrid,
  ListChecks,
  Palette,
  Pause,
  Pencil,
  Play,
  Plus,
  Printer,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Table2,
  Trash2,
  Trophy,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import { MacWindowControls } from './MacWindowHeader';
import { StudyEditSlotModal } from './StudyEditSlotModal';
import { StudyAnalyticsViews } from './StudyAnalyticsViews';
import { StudyPlannerChatDrawer } from './StudyPlannerChatDrawer';
import {
  addDaysToDateStr,
  BLUE_GLASS_SLOT_BG,
  BLUE_GLASS_SLOT_BORDER,
  createEmptyStudyStore,
  createSample24x7Bundle,
  createSuggestedTaskForDay,
  createThisWeekNotesBundle,
  DAYS_OF_WEEK,
  EVERYDAY_SCHEDULE_PRESETS,
  formatTime12h,
  formatWeekRangeLabel,
  getCategoryMeta,
  getDayOfWeekFromDateStr,
  getTaskDurationMinutes,
  getTodayDateStr,
  getWeekDatesForRef,
  getWeekKey,
  getWorkEmoji,
  MINDSET_QUOTES,
  parseQuickScheduleText,
  QUICK_SCHEDULE_EXAMPLE,
  refreshStudyStoreForWeek,
  STUDY_CATEGORIES,
  SUGGESTED_WEEK_SLOTS,
  timeToMinutes,
  type DayOfWeekName,
  type StudyCategoryId,
  type StudyPlannerTheme,
  type StudyStore,
  type StudyTask,
  type WeeklyTodoTask,
} from '../data/studyTypes';
import { WeeklyRingMap } from './WeeklyRingMap';
import { ZenWeeklySuite } from './ZenWeeklySuite';
import { TASK_ANIM_LABELS, getTaskAnimStyle } from './TaskCompletionFx';
import { DEFAULT_ZEN_CONFIG, type ZenMagicConfig } from '../data/zenMagicData';

export type PlannerMainView =
  | 'grid'
  | 'monthly'
  | 'weekly'
  | 'day'
  | 'live'
  | 'table'
  | 'marks'
  | 'rank'
  | 'charts'
  | 'poster'
  | 'zen';

type TimerMode = 'focus' | 'short' | 'long';

interface StudyPlannerAppProps {
  store: StudyStore;
  onUpdateStore: React.Dispatch<React.SetStateAction<StudyStore>>;
  notifPermission: NotificationPermission | 'unsupported';
  onRequestNotifPermission: () => void;
  onSendTestNotification: () => void;
  onLaunchPomodoroForSubject: (subjectId: string) => void;
  onShowToast: (msg: string) => void;
  isSplit?: boolean;
  isMaximized?: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onSnapLeft?: () => void;
  onSnapRight?: () => void;
  // Optional synced live Pomodoro timer props
  pomoMode?: TimerMode;
  pomoDurations?: Record<TimerMode, number>;
  pomoSecondsLeft?: number;
  pomoRunning?: boolean;
  onTogglePomoRunning?: () => void;
  onResetPomoTimer?: () => void;
  onSelectPomoPreset?: (mode: TimerMode, mins: number) => void;
  onOpenZenRing?: () => void;
  onOpenMochiStudio?: () => void;
  zenConfig?: ZenMagicConfig;
  onChangeZenConfig?: (patch: Partial<ZenMagicConfig>) => void;
}

const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);

const AnimatedTaskCheckmark: React.FC<{
  completed: boolean;
  justBurst?: boolean;
  sizeClass?: string;
  incompleteClass?: string;
  completedClass?: string;
}> = ({
  completed,
  justBurst = false,
  sizeClass = 'w-4 h-4',
  incompleteClass = 'text-white/50 hover:text-white/85',
  completedClass = 'text-emerald-400',
}) => (
  <span className={`relative inline-flex items-center justify-center shrink-0 ${sizeClass}`}>
    {/* Golden Celebratory Glow + Particle Burst when task finishes */}
    <AnimatePresence>
      {justBurst && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 z-30"
        >
          <motion.span
            initial={{ scale: 0.3, opacity: 0.95 }}
            animate={{ scale: 1.7, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-2 rounded-full bg-amber-300/45 blur-[5px]"
          />
          <motion.span
            initial={{ scale: 0.35, opacity: 1 }}
            animate={{ scale: 2.15, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.68, ease: 'easeOut' }}
            className="absolute inset-3 rounded-full border-2 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.9)]"
          />
          {Array.from({ length: 10 }).map((_, i) => {
            const ang = (i * 36 * Math.PI) / 180;
            const dist = 22 + (i % 2) * 7;
            return (
              <motion.span
                key={i}
                initial={{ x: 0, y: 0, scale: 0.6, opacity: 1 }}
                animate={{
                  x: Math.cos(ang) * dist,
                  y: Math.sin(ang) * dist,
                  scale: [1.25, 0.15],
                  opacity: [1, 0.9, 0],
                }}
                transition={{ duration: 0.68, ease: [0.16, 1, 0.3, 1] }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full"
                style={{
                  backgroundColor: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#fbbf24' : '#34d399',
                  boxShadow: '0 0 8px rgba(251,191,36,0.95)',
                }}
              />
            );
          })}
        </span>
      )}
    </AnimatePresence>

    <AnimatePresence mode="wait" initial={false}>
      {completed ? (
        <motion.span
          key="checked"
          initial={{ scale: 0.45, opacity: 0.35 }}
          animate={{ scale: [0.45, 1.32, 1], opacity: 1 }}
          exit={{ scale: 0.55, opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className={`inline-flex items-center justify-center ${completedClass} ${
            justBurst ? 'drop-shadow-[0_0_12px_rgba(251,191,36,0.95)]' : ''
          }`}
        >
          <CheckCircle2 className={`${sizeClass} fill-amber-300/25`} />
        </motion.span>
      ) : (
        <motion.span
          key="unchecked"
          initial={{ scale: 0.8, opacity: 0.6 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.65, opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className={`inline-flex items-center justify-center ${incompleteClass}`}
        >
          <Circle className={sizeClass} />
        </motion.span>
      )}
    </AnimatePresence>
  </span>
);

function formatHourAxis(h: number): string {
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
}

function playGentleChime() {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.46);
    });
  } catch {
    // ignore audio issues
  }
}

export const StudyPlannerApp: React.FC<StudyPlannerAppProps> = ({
  store,
  onUpdateStore,
  notifPermission,
  onRequestNotifPermission,
  onSendTestNotification,
  onLaunchPomodoroForSubject,
  onShowToast,
  isSplit = false,
  isMaximized = false,
  onClose,
  onMinimize,
  onToggleMaximize,
  onSnapLeft,
  onSnapRight,
  pomoMode = 'focus',
  pomoSecondsLeft = 50 * 60,
  pomoRunning = false,
  onTogglePomoRunning,
  onResetPomoTimer,
  onSelectPomoPreset,
  onOpenZenRing,
  onOpenMochiStudio,
  zenConfig = DEFAULT_ZEN_CONFIG,
  onChangeZenConfig,
}) => {
  const [view, setView] = useState<PlannerMainView>('table');
  const [recentBurstTaskId, setRecentBurstTaskId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateStr());
  const [selectedDay, setSelectedDay] = useState<DayOfWeekName>(getDayOfWeekFromDateStr(getTodayDateStr()));
  const [dayLayoutMode, setDayLayoutMode] = useState<'timeline' | 'structured'>('timeline');
  const [inboxOpen, setInboxOpen] = useState(false);
  const [expandedSubtasks, setExpandedSubtasks] = useState<Record<string, boolean>>({});
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [subjectsModalOpen, setSubjectsModalOpen] = useState(false);

  // Modals
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [creatingSlot, setCreatingSlot] = useState(false);

  // Live clock ticker (updates every 10s for NOW line & remaining countdown)
  const [nowTick, setNowTick] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(new Date()), 10000);
    return () => clearInterval(id);
  }, []);

  // Weekly To-Do Matrix state
  const [todoFilter, setTodoFilter] = useState<'all' | StudyCategoryId>('all');
  const [newTodoText, setNewTodoText] = useState('');
  const [newTodoCat, setNewTodoCat] = useState<StudyCategoryId>('biology');

  // Monthly view state
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [monthFilterCat, setMonthFilterCat] = useState<'all' | StudyCategoryId>('all');
  const [monthQuickTaskTitle, setMonthQuickTaskTitle] = useState('');

  // Table view filters
  const [tableSearch, setTableSearch] = useState('');
  const [tableDayFilter, setTableDayFilter] = useState<'all' | DayOfWeekName>('all');
  const [tableCatFilter, setTableCatFilter] = useState<'all' | StudyCategoryId>('all');

  // Mindset quote index
  const [quoteIdx, setQuoteIdx] = useState(0);

  // Subject Manager quick inputs
  const [newSubName, setNewSubName] = useState('');
  const [newSubColor, setNewSubColor] = useState('#10B981');
  const [newSubTarget, setNewSubTarget] = useState(12);

  // Quick Schedule Line Parser & Full-Week Display Mode state
  const [quickParserOpen, setQuickParserOpen] = useState(false);
  const [quickInput, setQuickInput] = useState('');
  const [quickOneWeekOnly, setQuickOneWeekOnly] = useState(true);
  const [gridDisplayMode, setGridDisplayMode] = useState<'full-week' | 'scroll'>('full-week');
  const [gridHourHeight, setGridHourHeight] = useState<64 | 96 | 132>(96);
  const [tableLargeRows, setTableLargeRows] = useState(true);
  const [viewedWeekOffset, setViewedWeekOffset] = useState(0);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [chatBotOpen, setChatBotOpen] = useState(false);

  const plannerTheme: StudyPlannerTheme = store.plannerTheme || 'glass';
  const sketchMode = Boolean(store.sketchMode);
  const transparentSlots = store.transparentSlotsMode ?? true;
  const weeklyTodos = store.weeklyTodos || [];

  const todayStr = getTodayDateStr();
  const todayDayName = getDayOfWeekFromDateStr(todayStr);
  const currentWeekKey = getWeekKey(todayStr);

  const viewedRefDateStr = useMemo(
    () => addDaysToDateStr(todayStr, viewedWeekOffset * 7),
    [todayStr, viewedWeekOffset]
  );
  const viewedWeekDates = useMemo(
    () => getWeekDatesForRef(viewedRefDateStr),
    [viewedRefDateStr]
  );
  const viewedWeekKey = viewedWeekDates[0].dateStr;
  const viewedWeekRangeLabel = useMemo(
    () => formatWeekRangeLabel(viewedRefDateStr),
    [viewedRefDateStr]
  );

  useEffect(() => {
    if (!confirmClearAll) return;
    const t = window.setTimeout(() => setConfirmClearAll(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmClearAll]);

  // Automatic Monday Week Rollover Check: preserves previous week's work & starts new Monday week blank (Suggested Only)
  useEffect(() => {
    const res = refreshStudyStoreForWeek(store, todayStr, false);
    if (res.refreshed) {
      onUpdateStore(res.updated);
      onShowToast('New Monday week started — blank table ready (Suggested Only)!');
    }
  }, [todayStr, store.activeWeekKey]);

  const quickParsedPreview = useMemo(() => {
    if (!quickInput.trim()) return [];
    return parseQuickScheduleText(quickInput, viewedRefDateStr, {
      oneWeekOnly: quickOneWeekOnly,
      defaultDay: selectedDay,
    });
  }, [quickInput, viewedRefDateStr, quickOneWeekOnly, selectedDay]);

  const quickPreviewGroups = useMemo(() => {
    const groups: Array<{
      key: string;
      badge: string;
      startTime: string;
      endTime: string;
      title: string;
    }> = [];
    const bySignature = new Map<string, StudyTask[]>();
    quickParsedPreview.forEach((ps) => {
      const sig = `${ps.startTime}|${ps.endTime}|${ps.title}|${ps.category || ''}`;
      const list = bySignature.get(sig) || [];
      list.push(ps);
      bySignature.set(sig, list);
    });
    bySignature.forEach((items, sig) => {
      const daysSet = new Set(items.map((x) => x.dayOfWeek));
      const badge =
        daysSet.size === 7
          ? 'EVERYDAY'
          : daysSet.size === 5 &&
            ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].every((d) =>
              daysSet.has(d as DayOfWeekName)
            )
          ? 'MON–FRI'
          : items.map((x) => x.dayOfWeek?.slice(0, 3)).join(', ');
      groups.push({
        key: sig,
        badge,
        startTime: items[0].startTime,
        endTime: items[0].endTime,
        title: items[0].title,
      });
    });
    return groups;
  }, [quickParsedPreview]);

  const scheduledTasks = useMemo(
    () => store.tasks.filter((t) => !t.inboxUnscheduled),
    [store.tasks]
  );

  // Tasks visible in the currently navigated week (strictly scoped by weekKey so blank weeks stay blank & previous week keeps its work)
  const viewedWeekTasks = useMemo(
    () =>
      scheduledTasks.filter((t) => {
        const slotWeekKey = t.weekKey || getWeekKey(t.dateStr);
        return slotWeekKey === viewedWeekKey;
      }),
    [scheduledTasks, viewedWeekKey]
  );

  const inboxTasks = useMemo(
    () => store.tasks.filter((t) => t.inboxUnscheduled),
    [store.tasks]
  );

  const getTasksForDayName = (dayName: DayOfWeekName) =>
    viewedWeekTasks
      .filter((t) => (t.dayOfWeek || getDayOfWeekFromDateStr(t.dateStr)) === dayName)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Current live minute in day
  const nowTotalMinutes = nowTick.getHours() * 60 + nowTick.getMinutes();
  const nowSeconds = nowTick.getSeconds();

  const todaySchedule = useMemo(
    () =>
      scheduledTasks
        .filter((t) => {
          const dayMatch = (t.dayOfWeek || getDayOfWeekFromDateStr(t.dateStr)) === todayDayName;
          if (!dayMatch) return false;
          return (t.weekKey || getWeekKey(t.dateStr)) === currentWeekKey;
        })
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [scheduledTasks, todayDayName, currentWeekKey]
  );

  const activeNowSlot = useMemo(() => {
    return todaySchedule.find((t) => {
      const s = timeToMinutes(t.startTime);
      let e = timeToMinutes(t.endTime);
      if (e <= s) e += 24 * 60;
      return nowTotalMinutes >= s && nowTotalMinutes < e;
    });
  }, [todaySchedule, nowTotalMinutes]);

  // Handlers
  const handleToggleSlotComplete = (taskId: string) => {
    const target = store.tasks.find((t) => t.id === taskId);
    const markingDone = target ? !target.completed : false;
    onUpdateStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
    }));
    if (target && markingDone) {
      setRecentBurstTaskId(taskId);
      window.setTimeout(() => {
        setRecentBurstTaskId((cur) => (cur === taskId ? null : cur));
      }, 950);
      const targetDay = target.dayOfWeek || getDayOfWeekFromDateStr(target.dateStr);
      const targetWk = target.weekKey || getWeekKey(target.dateStr);
      const dayPool = store.tasks.filter(
        (t) =>
          !t.inboxUnscheduled &&
          t.category !== 'sleep' &&
          !t.isFreeTime &&
          (t.weekKey || getWeekKey(t.dateStr)) === targetWk &&
          (t.dayOfWeek || getDayOfWeekFromDateStr(t.dateStr)) === targetDay
      );
      const idx = Math.max(0, dayPool.findIndex((t) => t.id === taskId));
      const allDoneNow =
        dayPool.length > 0 && dayPool.every((t) => (t.id === taskId ? true : t.completed));
      if (allDoneNow) {
        onShowToast(`${targetDay} Finished! All tasks completed — Pomodoro ring celebrates in Zen Mode!`);
      } else {
        onShowToast(`Done "${target.title}" · ${TASK_ANIM_LABELS[getTaskAnimStyle(taskId, idx)]} FX`);
      }
    }
  };

  const handleToggleSlotStar = (taskId: string) => {
    onUpdateStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, starred: !t.starred, notifyEnabled: true } : t
      ),
    }));
  };

  const handleToggleSubtask = (taskId: string, subId: string) => {
    onUpdateStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId && t.subtasks
          ? {
              ...t,
              subtasks: t.subtasks.map((st) => (st.id === subId ? { ...st, done: !st.done } : st)),
            }
          : t
      ),
    }));
  };

  const handleSaveSlot = (saved: StudyTask) => {
    onUpdateStore((prev) => {
      const exists = prev.tasks.some((t) => t.id === saved.id);
      return {
        ...prev,
        tasks: exists
          ? prev.tasks.map((t) => (t.id === saved.id ? saved : t))
          : [...prev.tasks, saved],
      };
    });
    setEditingTask(null);
    setCreatingSlot(false);
    onShowToast(`Saved slot "${saved.title}"`);
  };

  const handleSaveMultipleSlots = (savedList: StudyTask[]) => {
    if (savedList.length === 0) return;
    onUpdateStore((prev) => ({
      ...prev,
      activeWeekKey: prev.activeWeekKey || getWeekKey(todayStr),
      tasks: [...prev.tasks, ...savedList],
    }));
    setEditingTask(null);
    setCreatingSlot(false);
    onShowToast(`Added "${savedList[0].title}" across ${savedList.length} days`);
  };

  const handleClearAllPlannerData = () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      onShowToast('Click "Confirm Clear?" again to wipe all recent planner data');
      return;
    }
    setConfirmClearAll(false);
    onUpdateStore((prev) => ({
      ...createEmptyStudyStore(prev.profile.name),
      profile: prev.profile,
      plannerTheme: prev.plannerTheme,
      sketchMode: prev.sketchMode,
      transparentSlotsMode: prev.transparentSlotsMode,
    }));
    onShowToast('Cleared all planner slots, targets, marks, and recent data');
  };

  const handleDeleteSlot = (taskId: string) => {
    onUpdateStore((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    setEditingTask(null);
    onShowToast('Deleted study slot');
  };

  const handleAddWeeklyTodo = (e: React.FormEvent, forcedDay?: DayOfWeekName) => {
    e.preventDefault();
    const title = newTodoText.trim();
    if (!title) return;
    const item: WeeklyTodoTask = {
      id: `wt-${Date.now()}`,
      title,
      category: newTodoCat,
      completed: false,
      starred: false,
      dayOfWeek: forcedDay,
      createdAt: new Date().toISOString(),
    };
    onUpdateStore((prev) => ({
      ...prev,
      weeklyTodos: [item, ...(prev.weeklyTodos || [])],
    }));
    setNewTodoText('');
    onShowToast('Added target task');
  };

  const handleToggleWeeklyTodo = (id: string) => {
    onUpdateStore((prev) => ({
      ...prev,
      weeklyTodos: (prev.weeklyTodos || []).map((w) =>
        w.id === id ? { ...w, completed: !w.completed } : w
      ),
    }));
  };

  const handleToggleWeeklyTodoStar = (id: string) => {
    onUpdateStore((prev) => ({
      ...prev,
      weeklyTodos: (prev.weeklyTodos || []).map((w) =>
        w.id === id ? { ...w, starred: !w.starred } : w
      ),
    }));
  };

  const handleDeleteWeeklyTodo = (id: string) => {
    onUpdateStore((prev) => ({
      ...prev,
      weeklyTodos: (prev.weeklyTodos || []).filter((w) => w.id !== id),
    }));
  };

  const handleLoadThisWeekNotes = () => {
    const bundle = createThisWeekNotesBundle(viewedRefDateStr);
    onUpdateStore((prev) => {
      const kept = prev.tasks.filter(
        (t) => !(t.id.startsWith('tw-') && (t.weekKey || getWeekKey(t.dateStr)) === viewedWeekKey)
      );
      return {
        ...prev,
        subjects: prev.subjects.length > 0 ? prev.subjects : bundle.subjects,
        tasks: [...kept, ...bundle.tasks],
        weeklyTodos:
          prev.weeklyTodos && prev.weeklyTodos.length > 0 ? prev.weeklyTodos : bundle.weeklyTodos,
        activeWeekKey: prev.activeWeekKey || currentWeekKey,
      };
    });
    onShowToast(
      `Loaded Bio/Chem/Physics 24×7 Notes Plan for ${viewedWeekRangeLabel} (This Week Only)`
    );
  };

  const handleLoadSample24x7 = () => {
    const bundle = createSample24x7Bundle(viewedRefDateStr);
    onUpdateStore((prev) => ({
      ...prev,
      subjects: prev.subjects.length > 0 ? prev.subjects : bundle.subjects,
      tasks: bundle.tasks,
      marks: prev.marks.length > 0 ? prev.marks : bundle.marks,
      ranks: prev.ranks && prev.ranks.length > 0 ? prev.ranks : bundle.ranks,
      weeklyTodos:
        prev.weeklyTodos && prev.weeklyTodos.length > 0 ? prev.weeklyTodos : bundle.weeklyTodos,
      streakDays: prev.streakDays || bundle.streakDays,
      activeWeekKey: bundle.activeWeekKey,
    }));
    onShowToast('Loaded 24×7 Master Week template');
  };

  const handleAddQuickParsedSlots = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (quickParsedPreview.length === 0) {
      onShowToast('Type a schedule line like: monday/6am-7am/-bio/8am-9am-chem');
      return;
    }
    onUpdateStore((prev) => ({
      ...prev,
      activeWeekKey: prev.activeWeekKey || currentWeekKey,
      tasks: [...prev.tasks, ...quickParsedPreview],
    }));
    onShowToast(
      `Added ${quickParsedPreview.length} slot(s) to ${viewedWeekRangeLabel} ${
        quickOneWeekOnly ? '(1-week only)' : '(recurring weekly)'
      }`
    );
    setQuickInput('');
  };

  const handleManualWeekRefresh = () => {
    onUpdateStore((prev) => {
      const res = refreshStudyStoreForWeek(prev, todayStr, true);
      return res.updated;
    });
    onShowToast('Week refreshed — 1-week temporary slots cleared & checkmarks reset!');
  };

  const handleToggleTransparentBlueSlots = () => {
    const nextTransparent = !transparentSlots;
    onUpdateStore((prev) => ({
      ...prev,
      transparentSlotsMode: nextTransparent,
      // Remove all custom slot colors when switching to transparent blue glass
      tasks: nextTransparent
        ? prev.tasks.map((t) => ({ ...t, customColor: undefined, isFreeTime: false }))
        : prev.tasks,
    }));
    onShowToast(
      nextTransparent
        ? 'Removed all slot colors — All slots set to Blue Transparent Glass'
        : 'Restored category colors on schedule slots'
    );
  };

  // Synced Pomodoro string
  const pomoTimeStr = `${String(Math.floor(pomoSecondsLeft / 60)).padStart(2, '0')}:${String(
    pomoSecondsLeft % 60
  ).padStart(2, '0')}`;

  // Frosted glass wrapper styling with deep blur for readable planner compounds
  const shellThemeClass =
    view === 'zen'
      ? 'bg-transparent border border-white/16 !backdrop-blur-2xl'
      : sketchMode || plannerTheme === 'sketch'
      ? 'font-mono border-2 border-dashed border-sky-300/45 bg-slate-950/25 !backdrop-blur-xl'
      : plannerTheme === 'emerald'
      ? 'bg-emerald-950/25 border border-emerald-300/25 !backdrop-blur-xl'
      : plannerTheme === 'indigo'
      ? 'bg-indigo-950/25 border border-indigo-300/25 !backdrop-blur-xl'
      : 'bg-slate-950/22 border border-sky-300/25 !backdrop-blur-xl';

  const filteredTodos = useMemo(() => {
    if (todoFilter === 'all') return weeklyTodos;
    return weeklyTodos.filter((w) => w.category === todoFilter);
  }, [weeklyTodos, todoFilter]);

  const todoDoneCount = weeklyTodos.filter((w) => w.completed).length;
  const todoDonePct = weeklyTodos.length > 0 ? Math.round((todoDoneCount / weeklyTodos.length) * 100) : 0;

  // Marks summary for Weekly strip
  const marksList = store.marks || [];
  const avgMarkPct =
    marksList.length > 0
      ? Math.round(
          marksList.reduce((acc, m) => acc + (m.scored / Math.max(1, m.maxScore)) * 100, 0) /
            marksList.length
        )
      : 0;
  const topMarkPct =
    marksList.length > 0
      ? Math.max(...marksList.map((m) => Math.round((m.scored / Math.max(1, m.maxScore)) * 100)))
      : 0;
  const aDistinctions = marksList.filter(
    (m) => (m.scored / Math.max(1, m.maxScore)) * 100 >= 75
  ).length;

  // Month grid generation
  const monthGrid = useMemo(() => {
    const first = new Date(monthCursor.year, monthCursor.month, 1);
    const daysInMonth = new Date(monthCursor.year, monthCursor.month + 1, 0).getDate();
    const startOffset = first.getDay() === 0 ? 6 : first.getDay() - 1; // Mon=0..Sun=6
    const cells: Array<{ dateStr: string; dayNum: number; dayName: DayOfWeekName } | null> = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${monthCursor.year}-${String(monthCursor.month + 1).padStart(2, '0')}-${String(
        d
      ).padStart(2, '0')}`;
      cells.push({ dateStr: ds, dayNum: d, dayName: getDayOfWeekFromDateStr(ds) });
    }
    return {
      monthLabel: first.toLocaleDateString([], { month: 'long', year: 'numeric' }),
      daysInMonth,
      cells,
    };
  }, [monthCursor]);

  const inspectedMonthDayName = getDayOfWeekFromDateStr(selectedDate);
  const inspectedMonthSlots = useMemo(() => {
    const list = getTasksForDayName(inspectedMonthDayName);
    if (monthFilterCat === 'all') return list;
    return list.filter((s) => (s.category || 'self-study') === monthFilterCat);
  }, [scheduledTasks, inspectedMonthDayName, monthFilterCat]);

  const tableRows = useMemo(() => {
    return viewedWeekTasks
      .filter((s) => {
        const day = s.dayOfWeek || getDayOfWeekFromDateStr(s.dateStr);
        if (tableDayFilter !== 'all' && day !== tableDayFilter) return false;
        const cat: StudyCategoryId = s.isFreeTime ? 'free-time' : s.category || 'self-study';
        if (tableCatFilter !== 'all' && cat !== tableCatFilter) return false;
        if (tableSearch.trim()) {
          const q = tableSearch.toLowerCase();
          const hit =
            s.title.toLowerCase().includes(q) ||
            (s.teacher || '').toLowerCase().includes(q) ||
            (s.notes || '').toLowerCase().includes(q) ||
            getCategoryMeta(cat).label.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const da = DAYS_OF_WEEK.indexOf(a.dayOfWeek || getDayOfWeekFromDateStr(a.dateStr));
        const db = DAYS_OF_WEEK.indexOf(b.dayOfWeek || getDayOfWeekFromDateStr(b.dateStr));
        return da !== db ? da - db : a.startTime.localeCompare(b.startTime);
      });
  }, [viewedWeekTasks, tableDayFilter, tableCatFilter, tableSearch]);

  const NAV_TABS: Array<{ id: PlannerMainView; label: string; icon: React.ReactNode }> = [
    { id: 'zen', label: 'Zen Mode', icon: <Sparkles className="w-3.5 h-3.5 text-emerald-300" /> },
    { id: 'grid', label: 'Grid', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { id: 'monthly', label: 'Monthly', icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: 'weekly', label: 'Weekly Planner', icon: <ListChecks className="w-3.5 h-3.5" /> },
    { id: 'day', label: 'Day', icon: <CalendarDays className="w-3.5 h-3.5" /> },
    { id: 'live', label: 'Live Now', icon: <Radio className="w-3.5 h-3.5" /> },
    { id: 'table', label: 'Table', icon: <Table2 className="w-3.5 h-3.5" /> },
    { id: 'marks', label: 'Marks', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
    { id: 'rank', label: 'Rank', icon: <Trophy className="w-3.5 h-3.5" /> },
    { id: 'charts', label: 'Charts', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'poster', label: 'Poster', icon: <Printer className="w-3.5 h-3.5" /> },
  ];

  const WeekNavStrip = () => {
    const scopeLabel =
      viewedWeekOffset === 0
        ? 'THIS WEEK'
        : viewedWeekOffset < 0
        ? viewedWeekOffset === -1
          ? 'PREVIOUS WEEK'
          : `${Math.abs(viewedWeekOffset)}W AGO`
        : viewedWeekOffset === 1
        ? 'UPCOMING WEEK'
        : `IN ${viewedWeekOffset}W`;
    const scopeTone =
      viewedWeekOffset === 0
        ? 'bg-emerald-400/20 border-emerald-300/45 text-emerald-200'
        : viewedWeekOffset < 0
        ? 'bg-amber-400/20 border-amber-300/45 text-amber-200'
        : 'bg-sky-400/20 border-sky-300/45 text-sky-200';

    return (
      <div className="rounded-2xl bg-slate-950/50 backdrop-blur-2xl border border-white/22 px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0 shadow-[0_10px_28px_rgba(0,0,0,0.30)]">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewedWeekOffset((o) => o - 1)}
            className="h-7 px-2.5 rounded-lg bg-slate-950/60 hover:bg-slate-900/85 border border-white/25 text-[11px] font-semibold text-white flex items-center gap-1 transition-colors shadow-sm"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-sky-300" />
            <span>Prev Week</span>
          </button>

          <div className="px-2.5 py-1 rounded-lg bg-slate-950/45 border border-white/18 flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span className="font-mono text-[11.5px] font-bold text-white tabular-nums">
              {viewedWeekRangeLabel}
            </span>
            <span className={`px-1.5 py-0.5 rounded-md border text-[9px] font-extrabold ${scopeTone}`}>
              {scopeLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setViewedWeekOffset((o) => o + 1)}
            className="h-7 px-2.5 rounded-lg bg-slate-950/60 hover:bg-slate-900/85 border border-white/25 text-[11px] font-semibold text-white flex items-center gap-1 transition-colors shadow-sm"
          >
            <span>Next Week</span>
            <ChevronRight className="w-3.5 h-3.5 text-sky-300" />
          </button>

          {viewedWeekOffset !== 0 && (
            <button
              type="button"
              onClick={() => setViewedWeekOffset(0)}
              className="h-7 px-2.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 border border-emerald-200/60 text-[11px] font-bold text-slate-950 transition-colors shadow-sm"
            >
              This Week
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-white/80 tabular-nums hidden sm:inline">
            {viewedWeekTasks.length} slots this week
          </span>
          <button
            type="button"
            onClick={handleLoadThisWeekNotes}
            className="h-7 px-2.5 rounded-lg bg-sky-400 hover:bg-sky-300 border border-sky-200/60 text-[10.5px] font-bold text-slate-950 flex items-center gap-1 transition-colors shadow-sm"
          >
            <Sparkles className="w-3 h-3 text-slate-950" />
            <span>Load This-Week Notes Plan</span>
          </button>
        </div>
      </div>
    );
  };

  const WeeklyTodoCompound = () => (
    <div className="rounded-2xl bg-slate-950/52 backdrop-blur-2xl border border-white/22 p-4 space-y-3 shadow-[0_12px_34px_rgba(0,0,0,0.34)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-emerald-400/20 border border-emerald-300/40 flex items-center justify-center text-emerald-300">
            <ListChecks className="w-4 h-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-[13.5px] font-bold text-white">
                Weekly To-Do Tasks Matrix Compound
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 font-mono text-[10px] font-bold tabular-nums">
                {todoDoneCount} / {weeklyTodos.length} Done ({todoDonePct}%)
              </span>
            </div>
            <p className="text-[10.5px] text-white/70">
              Core target tasks for Bio, Chem, Physics &amp; MCQs · Tap checkbox to complete
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All Tasks' },
              { id: 'biology', label: 'BIO' },
              { id: 'chemistry', label: 'CHEM' },
              { id: 'physics', label: 'PHYSICS' },
              { id: 'mcq', label: 'MCQ' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTodoFilter(f.id)}
              className={`px-2.5 py-1 rounded-lg border text-[10.5px] font-bold transition-colors shadow-sm ${
                todoFilter === f.id
                  ? 'bg-emerald-400 border-emerald-200/70 text-slate-950'
                  : 'bg-slate-950/60 border-white/25 text-white hover:bg-slate-900/85'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Add Input Row */}
      <form onSubmit={(e) => handleAddWeeklyTodo(e)} className="flex flex-wrap gap-2">
        <input
          type="text"
          value={newTodoText}
          onChange={(e) => setNewTodoText(e.target.value)}
          placeholder="Quick add new study goal / target task (e.g., 50 MCQ Past Paper #03)..."
          className="flex-1 min-w-[200px] h-9 px-3 rounded-xl bg-slate-950/60 border border-white/25 text-[12px] text-white placeholder:text-white/50 outline-none focus:border-emerald-300"
        />
        <select
          value={newTodoCat}
          onChange={(e) => setNewTodoCat(e.target.value as StudyCategoryId)}
          className="h-9 px-2.5 rounded-xl bg-slate-950/80 border border-white/25 text-[11.5px] text-white font-semibold"
        >
          {STUDY_CATEGORIES.filter((c) => !['sleep', 'free-time'].includes(c.id)).map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="h-9 px-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 border border-emerald-200/60 text-slate-950 text-[12px] font-bold flex items-center gap-1 shadow-sm transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Task</span>
        </button>
      </form>

      {/* 3-Column Target Cards */}
      {filteredTodos.length === 0 ? (
        <div className="text-[11.5px] text-white/65 py-2 text-center">
          No weekly targets yet — add a study goal above.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {filteredTodos.map((wt) => {
            const cat = getCategoryMeta(wt.category);
            return (
              <div
                key={wt.id}
                className="rounded-xl bg-slate-950/42 hover:bg-slate-900/68 border border-white/18 px-3 py-2 flex items-center justify-between gap-2 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggleWeeklyTodo(wt.id)}
                    aria-label={wt.completed ? 'Mark target incomplete' : 'Mark target complete'}
                    className="shrink-0 transition-transform active:scale-90"
                  >
                    <AnimatedTaskCheckmark
                      completed={wt.completed}
                      sizeClass="w-4 h-4"
                      incompleteClass="text-white/55 hover:text-emerald-200"
                      completedClass="text-emerald-300"
                    />
                  </button>
                  <span
                    className={`text-[12px] font-medium truncate ${
                      wt.completed ? 'line-through text-white/45' : 'text-white/95'
                    }`}
                  >
                    {wt.title}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleWeeklyTodoStar(wt.id)}
                    className={wt.starred ? 'text-amber-300' : 'text-white/40 hover:text-amber-200'}
                  >
                    <Star className={`w-3.5 h-3.5 ${wt.starred ? 'fill-amber-300' : ''}`} />
                  </button>
                  <span
                    className="px-1.5 py-0.5 rounded bg-slate-950/60 border border-white/12 text-[9.5px] font-bold uppercase"
                    style={{ color: cat.color }}
                  >
                    {cat.shortCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteWeeklyTodo(wt.id)}
                    className="text-white/40 hover:text-rose-300"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const MarksCompoundStrip = () => (
    <div className="rounded-2xl bg-slate-950/52 backdrop-blur-2xl border border-white/22 p-4 space-y-3 shadow-[0_12px_34px_rgba(0,0,0,0.34)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-indigo-500/25 border border-indigo-400/45 flex items-center justify-center text-indigo-300">
            <Award className="w-4 h-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-[13.5px] font-bold text-white">
                My Marks &amp; Test Performance Compound
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/25 border border-indigo-300/45 text-indigo-100 font-mono text-[10px] font-bold">
                {avgMarkPct}% Overall Average
              </span>
            </div>
            <p className="text-[10.5px] text-white/70">
              Continuous test scores for Bio, Chem &amp; Physics · High contrast marks tracker
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setView('marks')}
          className="h-8 px-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 border border-indigo-300/50 text-white text-[11.5px] font-bold shadow-sm transition-colors"
        >
          Full Marks Analyst →
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { label: 'AVERAGE', val: `${avgMarkPct}%`, color: 'text-indigo-300' },
          { label: 'TOP MARK', val: `${topMarkPct}%`, color: 'text-amber-300' },
          { label: 'PAPERS', val: String(marksList.length), color: 'text-emerald-300' },
          { label: "'A' DISTINCTION", val: String(aDistinctions), color: 'text-sky-300' },
        ].map((k) => (
          <div key={k.label} className="rounded-xl bg-slate-950/42 border border-white/18 p-2.5">
            <div className="text-[9.5px] tracking-wider font-semibold text-white/65">{k.label}</div>
            <div className={`font-mono text-xl font-extrabold mt-0.5 tabular-nums ${k.color}`}>{k.val}</div>
          </div>
        ))}
      </div>

      {marksList.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {marksList.slice(0, 4).map((m) => {
            const pct = Math.round((m.scored / Math.max(1, m.maxScore)) * 100);
            const cat = getCategoryMeta(m.category || 'biology');
            return (
              <div
                key={m.id}
                onClick={() => setView('marks')}
                className="rounded-xl bg-slate-950/42 hover:bg-slate-900/68 border border-white/18 p-2.5 cursor-pointer flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-[9.5px] font-bold uppercase" style={{ color: cat.color }}>
                    ● {cat.label}
                  </div>
                  <div className="text-[11.5px] font-semibold text-white truncate">{m.examName}</div>
                  <div className="text-[10px] text-white/60">
                    {m.testType || 'Exam'} · {m.dateStr}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-[12px] font-bold text-indigo-300">
                    {m.scored}/{m.maxScore}
                  </div>
                  <div className="px-1.5 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 font-mono text-[9.5px] font-bold">
                    {pct}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div
      className={`soundbeats-shell ${shellThemeClass} relative z-10 w-full ${
        isMaximized || isSplit ? 'max-w-none' : 'max-w-[1440px]'
      } h-full flex flex-col overflow-hidden`}
    >
      <MacWindowControls
        title="WEEKLY STUDY PLANNER"
        subtitle={`${viewedWeekRangeLabel} · ${viewedWeekTasks.length} slots`}
        isMaximized={isMaximized}
        onClose={onClose}
        onMinimize={onMinimize}
        onToggleMaximize={onToggleMaximize}
        onSnapLeft={onSnapLeft}
        onSnapRight={onSnapRight}
      />

      {/* Top View Navigation & Tools Strip */}
      <div className="px-4 sm:px-5 py-2 border-b border-white/15 flex flex-wrap items-center justify-between gap-2 shrink-0 bg-slate-950/32 backdrop-blur-xl">
        {/* 10 View Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/12">
          {NAV_TABS.map((t) => {
            const active = view === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setView(t.id)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950 font-bold shadow'
                    : 'text-white/75 hover:text-white hover:bg-white/8'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
          {onOpenMochiStudio && (
            <button
              type="button"
              onClick={onOpenMochiStudio}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap text-emerald-200 hover:text-white hover:bg-emerald-400/20 cursor-pointer"
              title="Open Mochi Studio (360°)"
            >
              <span className="w-2 h-2 rounded-full bg-gradient-to-br from-emerald-300 to-sky-300 shrink-0" />
              <span>Mochi</span>
            </button>
          )}
        </div>

        {/* Right Utility Controls */}
        <div className="relative flex flex-wrap items-center gap-1.5">
          {/* 1-Button Remove Slot Colors -> Blue Transparent Glass */}
          <button
            type="button"
            onClick={handleToggleTransparentBlueSlots}
            title="Remove all slot colors and make every slot transparent blue glass"
            className={`h-8 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition-colors ${
              transparentSlots
                ? 'bg-sky-400/25 border-sky-300/60 text-sky-100 shadow-[0_0_14px_rgba(56,189,248,0.2)]'
                : 'bg-white/8 border-white/15 text-white/80 hover:bg-white/14'
            }`}
          >
            {transparentSlots ? (
              <Droplets className="w-3.5 h-3.5 text-sky-300" />
            ) : (
              <Eraser className="w-3.5 h-3.5 text-sky-300" />
            )}
            <span>{transparentSlots ? 'Blue Glass Slots' : 'Remove Slot Colors'}</span>
          </button>

          {/* Refresh Week Button */}
          <button
            type="button"
            onClick={handleManualWeekRefresh}
            title="Refresh weekly cycle (clears 1-week temporary slots & resets checkmarks)"
            className="h-8 px-2.5 rounded-xl bg-white/8 hover:bg-sky-400/20 border border-white/15 text-white/85 text-[11px] font-semibold flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5 text-sky-300" />
            <span className="hidden sm:inline">Refresh Week</span>
          </button>

          {/* Clear All Planner Data Button */}
          <button
            type="button"
            onClick={handleClearAllPlannerData}
            title="Clear all slots, tasks, marks, and recent planner data"
            className={`h-8 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1 transition-colors ${
              confirmClearAll
                ? 'bg-rose-500/85 border-rose-300 text-white font-bold shadow-[0_0_14px_rgba(244,63,94,0.45)]'
                : 'bg-rose-500/12 hover:bg-rose-500/24 border-rose-400/35 text-rose-200'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{confirmClearAll ? 'Confirm Clear?' : 'Clear All'}</span>
          </button>

          {/* Quick Line Parser Toggle */}
          <button
            type="button"
            onClick={() => setQuickParserOpen((v) => !v)}
            className={`h-8 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1 ${
              quickParserOpen
                ? 'bg-sky-500/25 border-sky-300/55 text-sky-100'
                : 'bg-white/8 border-white/15 text-white/80 hover:bg-white/14'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5 text-sky-300" />
            <span>Quick Add</span>
          </button>

          <button
            type="button"
            onClick={() => setThemeMenuOpen((v) => !v)}
            className="h-8 px-2.5 rounded-xl bg-sky-500/18 hover:bg-sky-500/28 border border-sky-400/35 text-sky-200 text-[11px] font-semibold flex items-center gap-1"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Themes</span>
            <ChevronDown className="w-3 h-3" />
          </button>

          {themeMenuOpen && (
            <div className="absolute right-0 top-10 z-50 w-44 rounded-2xl bg-slate-950/92 backdrop-blur-xl border border-white/20 p-1.5 shadow-2xl space-y-1">
              {(
                [
                  { id: 'glass', label: 'Blue Frosted Glass' },
                  { id: 'emerald', label: 'Emerald Forest' },
                  { id: 'indigo', label: 'Deep Indigo' },
                  { id: 'sketch', label: 'Sketch Wireframe' },
                ] as const
              ).map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => {
                    onUpdateStore((prev) => ({
                      ...prev,
                      plannerTheme: th.id,
                      sketchMode: th.id === 'sketch' ? true : prev.sketchMode,
                    }));
                    setThemeMenuOpen(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-xl text-[11.5px] font-medium flex items-center justify-between ${
                    plannerTheme === th.id ? 'bg-sky-500 text-slate-950 font-bold' : 'text-white/80 hover:bg-white/10'
                  }`}
                >
                  <span>{th.label}</span>
                  {plannerTheme === th.id && <Check className="w-3 h-3" />}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              onUpdateStore((prev) => ({ ...prev, sketchMode: !prev.sketchMode }))
            }
            className={`h-8 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1 ${
              sketchMode
                ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold'
                : 'bg-amber-500/15 border-amber-400/35 text-amber-200 hover:bg-amber-500/25'
            }`}
          >
            <Pencil className="w-3 h-3" />
            <span>Sketch</span>
          </button>

          <button
            type="button"
            onClick={() => setSubjectsModalOpen(true)}
            className="h-8 px-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-white/85 text-[11px] font-semibold flex items-center gap-1"
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
            <span className="hidden xl:inline">Subjects</span>
          </button>

          {viewedWeekTasks.length === 0 && (
            <button
              type="button"
              onClick={handleLoadThisWeekNotes}
              className="h-8 px-2.5 rounded-xl bg-emerald-400/20 hover:bg-emerald-400/35 border border-emerald-300/40 text-emerald-200 text-[11px] font-bold flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              <span>Load Week</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setChatBotOpen((v) => !v)}
            title="Open Weekly Planner AI Chatbot (add, remove, move, or rename anything)"
            className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition-all ${
              chatBotOpen
                ? 'bg-gradient-to-r from-sky-400 to-emerald-400 border-sky-200/70 text-slate-950 shadow-[0_0_16px_rgba(56,189,248,0.35)]'
                : 'bg-sky-400/18 hover:bg-sky-400/28 border-sky-300/45 text-sky-100'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>AI Bot</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setCreatingSlot(true);
            }}
            className="h-8 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11.5px] font-bold flex items-center gap-1 shadow"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Slot</span>
          </button>
        </div>
      </div>

      {/* Quick Schedule Line Parser Bar */}
      {quickParserOpen && (
        <div className="px-3.5 sm:px-5 py-2.5 border-b border-sky-300/20 bg-slate-950/35 backdrop-blur-xl space-y-2 shrink-0">
          <form onSubmit={handleAddQuickParsedSlots} className="flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-[260px] relative">
              <Wand2 className="w-3.5 h-3.5 text-sky-300 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder="Type slots: everyday/6am-7am-bio  OR  monday/6am-7am/-bio/8am-9am-chem  OR  weekdays/6am-7am-physics"
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-slate-950/40 border border-sky-300/30 text-[12px] text-white placeholder:text-white/45 outline-none focus:border-sky-300"
              />
            </div>

            <button
              type="button"
              onClick={() => setQuickOneWeekOnly((v) => !v)}
              className={`h-9 px-3 rounded-xl border text-[11px] font-semibold whitespace-nowrap transition-colors ${
                quickOneWeekOnly
                  ? 'bg-sky-400/20 border-sky-300/50 text-sky-100'
                  : 'bg-white/8 border-white/15 text-white/75'
              }`}
            >
              {quickOneWeekOnly ? '1 Week Only (Auto-Refresh)' : 'Keep Every Week'}
            </button>

            <button
              type="submit"
              disabled={quickParsedPreview.length === 0}
              className="h-9 px-4 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-45 text-slate-950 text-[12px] font-bold flex items-center gap-1.5 shadow"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add {quickParsedPreview.length > 0 ? `(${quickParsedPreview.length})` : 'Slots'}</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-white/55">Try presets:</span>
              {EVERYDAY_SCHEDULE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQuickInput(preset)}
                  className="px-2 py-0.5 rounded-lg bg-emerald-400/15 hover:bg-emerald-400/25 border border-emerald-300/30 text-emerald-200 font-mono"
                >
                  {preset}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setQuickInput('monday/6am-7am/-bio/8am-9am-chem')}
                className="px-2 py-0.5 rounded-lg bg-sky-400/15 hover:bg-sky-400/25 border border-sky-300/30 text-sky-200 font-mono"
              >
                monday/6am-7am/-bio/8am-9am-chem
              </button>
              <button
                type="button"
                onClick={() => setQuickInput(QUICK_SCHEDULE_EXAMPLE)}
                className="px-2 py-0.5 rounded-lg bg-indigo-400/15 hover:bg-indigo-400/25 border border-indigo-300/30 text-indigo-200 font-medium"
              >
                + Paper Class / Bio Reverse / Physics / HW / Sun Bio-Chem
              </button>
            </div>
            <span className="text-white/50 font-mono">Week of {store.activeWeekKey || getWeekKey(todayStr)}</span>
          </div>

          {quickPreviewGroups.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {quickPreviewGroups.map((pg) => (
                <span
                  key={pg.key}
                  className="px-2 py-1 rounded-lg bg-sky-400/15 border border-sky-300/35 text-[10.5px] text-sky-100 flex items-center gap-1.5"
                >
                  <strong className={pg.badge === 'EVERYDAY' ? 'text-emerald-300' : 'text-sky-300'}>
                    {pg.badge}
                  </strong>
                  <span className="font-mono text-white/75">
                    {formatTime12h(pg.startTime)}–{formatTime12h(pg.endTime)}
                  </span>
                  <span className="font-semibold text-white">{pg.title}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Content Container */}
      <div className="flex-1 min-h-0 flex flex-col px-4 sm:px-5 pt-3 pb-3.5 overflow-hidden bg-slate-950/20 backdrop-blur-xl">
        {/* ================================================================
            VIEW 1: GRID (Full-Week One-Screen View OR 24h Large Full Scroll)
           ================================================================ */}
        {view === 'grid' && (
          <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-3.5 pr-1">
            {/* Previous / Current / Upcoming Week Switcher */}
            <WeekNavStrip />

            {/* Compact Grid Mode Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0 px-0.5">
              <div className="flex items-center gap-2 text-[11px] text-white/75">
                <span className="font-semibold text-sky-200">
                  {gridDisplayMode === 'full-week'
                    ? 'Full Weekly Grid · One-Screen Display (All 7 Days × 24h)'
                    : 'Large 24-Hour Full-Scroll Timetable'}
                </span>
                <span className="text-white/40">·</span>
                <span className="font-mono tabular-nums text-white/65">
                  {viewedWeekTasks.length} slots
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {gridDisplayMode === 'scroll' && (
                  <div className="flex items-center gap-1 p-0.5 rounded-xl bg-white/[0.05] backdrop-blur-sm border border-white/15">
                    {([
                      { h: 64, label: 'Compact' },
                      { h: 96, label: 'Large' },
                      { h: 132, label: 'XL Tall' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.h}
                        type="button"
                        onClick={() => setGridHourHeight(opt.h)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition-all ${
                          gridHourHeight === opt.h
                            ? 'bg-emerald-400 text-slate-950 font-bold'
                            : 'text-white/70 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-1 p-0.5 rounded-xl bg-white/[0.05] backdrop-blur-sm border border-white/15">
                  <button
                    type="button"
                    onClick={() => setGridDisplayMode('full-week')}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold transition-all ${
                      gridDisplayMode === 'full-week'
                        ? 'bg-sky-400 text-slate-950 font-bold shadow'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    Full Week (One View)
                  </button>
                  <button
                    type="button"
                    onClick={() => setGridDisplayMode('scroll')}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold transition-all ${
                      gridDisplayMode === 'scroll'
                        ? 'bg-sky-400 text-slate-950 font-bold shadow'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    Large Full Scroll
                  </button>
                </div>
              </div>
            </div>

            {viewedWeekTasks.length === 0 && (
              <div className="rounded-2xl bg-white/[0.04] backdrop-blur-[6px] border border-dashed border-sky-300/35 px-4 py-3 space-y-2.5 shrink-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-display text-[13.5px] font-bold text-white flex items-center gap-2">
                      <span>Blank Week · {viewedWeekRangeLabel}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-[9.5px] font-bold uppercase tracking-wider text-emerald-100">
                        Suggested Only
                      </span>
                    </div>
                    <p className="text-[11px] text-white/65">
                      New weeks open blank every Monday and stay synced with your Zen Rings. Pick suggested slots below or add your own.
                    </p>
                  </div>
                  <div className="flex items-center flex-wrap gap-2">
                    {viewedWeekOffset === 0 && (
                      <button
                        type="button"
                        onClick={() => setViewedWeekOffset(-1)}
                        className="h-8 px-3 rounded-xl bg-amber-400/20 hover:bg-amber-400/35 border border-amber-300/45 text-amber-100 text-[11px] font-bold"
                      >
                        ← View Prev Week
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleLoadThisWeekNotes}
                      className="h-8 px-3 rounded-xl bg-emerald-400/20 hover:bg-emerald-400/35 border border-emerald-300/45 text-emerald-100 text-[11px] font-bold"
                    >
                      + Load Full Suggested Plan
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreatingSlot(true)}
                      className="h-8 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11.5px] font-bold"
                    >
                      + Add Slot
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-white/50 mr-1">
                    Add to {selectedDay}:
                  </span>
                  {SUGGESTED_WEEK_SLOTS.map((tpl) => (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() => {
                        const created = createSuggestedTaskForDay(tpl, selectedDay, viewedRefDateStr);
                        onUpdateStore((prev) => ({
                          ...prev,
                          tasks: [...prev.tasks, created],
                        }));
                        onShowToast(`Added suggested "${tpl.title}" to ${selectedDay}`);
                      }}
                      className="px-2.5 py-1 rounded-full bg-white/8 hover:bg-emerald-400/25 border border-white/16 text-[10.5px] font-medium text-white/85 hover:text-white transition-colors"
                    >
                      + {tpl.title.split('—')[0].trim()} · {tpl.startTime}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {gridDisplayMode === 'full-week' ? (
              /* ONE-SCREEN FULL WEEKLY MATRIX (Fits cleanly in viewport + Full Compounds right below) */
              <>
              <div className="h-[520px] sm:h-[560px] shrink-0 rounded-2xl bg-white/[0.02] backdrop-blur-[5px] border border-white/18 flex flex-col overflow-clip">
                {/* 7-Day Compact Header Row */}
                <div className="grid grid-cols-[44px_repeat(7,minmax(0,1fr))] border-b border-white/12 bg-white/[0.04] backdrop-blur-[5px] shrink-0">
                  <div className="py-1.5 px-1 text-center border-r border-white/10 flex flex-col justify-center">
                    <div className="text-[8.5px] font-bold text-white/60">24H</div>
                    <div className="text-[8px] font-mono text-sky-300">WEEK</div>
                  </div>
                  {DAYS_OF_WEEK.map((day, idx) => {
                    const daySlots = getTasksForDayName(day);
                    const done = daySlots.filter((s) => s.completed).length;
                    const pct = daySlots.length > 0 ? Math.round((done / daySlots.length) * 100) : 0;
                    const isTodayCol = viewedWeekOffset === 0 && day === todayDayName;
                    const dateLabel = viewedWeekDates[idx]?.dateStr.slice(5) || '';
                    return (
                      <div
                        key={day}
                        onClick={() => {
                          setSelectedDay(day);
                          setView('day');
                        }}
                        className={`py-1.5 px-2 border-r border-white/10 last:border-r-0 cursor-pointer transition-colors hover:bg-white/[0.06] ${
                          isTodayCol ? 'bg-sky-400/18' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`text-[11px] font-bold truncate ${
                              isTodayCol ? 'text-sky-200' : 'text-white'
                            }`}
                          >
                            <span className="hidden lg:inline">{day}</span>
                            <span className="lg:hidden">{day.slice(0, 3)}</span>
                          </span>
                          <span className="text-[9.5px] font-mono text-white/65 tabular-nums shrink-0">
                            {daySlots.length > 0 ? `${pct}%` : '—'}
                          </span>
                        </div>
                        <div className="text-[9px] text-white/55 tabular-nums flex items-center justify-between">
                          <span>{daySlots.length} {daySlots.length === 1 ? 'slot' : 'slots'}</span>
                          <span className="font-mono text-white/45">{dateLabel}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Full 24-Hour Fit Canvas (Zero seam cracks) */}
                <div className="flex-1 min-h-0 relative grid grid-cols-[44px_repeat(7,minmax(0,1fr))] overflow-clip">
                  {/* Compact 2h-labeled Hour Axis */}
                  <div className="relative border-r border-white/10 bg-transparent">
                    {HOURS_24.filter((h) => h % 2 === 0 && h > 0).map((h) => (
                      <div
                        key={h}
                        className="absolute left-0 right-0 pr-1.5 text-right font-mono text-[8.5px] text-white/55 -translate-y-1/2"
                        style={{ top: `${(h / 24) * 100}%` }}
                      >
                        {formatHourAxis(h)}
                      </div>
                    ))}
                  </div>

                  {/* 7-Column Percentage Grid */}
                  <div className="col-span-7 relative grid grid-cols-7 h-full">
                    {HOURS_24.map((h) => (
                      <div
                        key={h}
                        className={`pointer-events-none absolute left-0 right-0 border-t ${
                          h % 6 === 0 ? 'border-white/15' : 'border-white/[0.05]'
                        }`}
                        style={{ top: `${(h / 24) * 100}%` }}
                      />
                    ))}

                    {/* Red Live Current Time Line */}
                    <div
                      className="pointer-events-none absolute left-0 right-0 z-20 flex items-center"
                      style={{ top: `${(nowTotalMinutes / 1440) * 100}%` }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 -ml-0.5 shadow-[0_0_6px_#f43f5e]" />
                      <div className="flex-1 h-[1px] bg-rose-500/80" />
                    </div>

                    {DAYS_OF_WEEK.map((day) => {
                      const daySlots = getTasksForDayName(day);
                      const isTodayCol = day === todayDayName;
                      return (
                        <div
                          key={day}
                          className={`relative h-full border-r border-white/10 last:border-r-0 ${
                            isTodayCol ? 'bg-sky-500/[0.04]' : ''
                          }`}
                        >
                          {daySlots.map((slot) => {
                            const startMin = timeToMinutes(slot.startTime);
                            const durMin = getTaskDurationMinutes(slot.startTime, slot.endTime);
                            const clampedDur = Math.min(24 * 60 - startMin, durMin);
                            const topPct = (startMin / 1440) * 100;
                            const heightPct = Math.max(2.6, (clampedDur / 1440) * 100);
                            const cat = getCategoryMeta(slot.category);
                            const cardColor = slot.customColor || cat.color;
                            const isActiveSlot = activeNowSlot?.id === slot.id && isTodayCol;
                            const useBlueGlass = transparentSlots && !slot.isFreeTime;
                            const isTallEnough = heightPct >= 7;

                            return (
                              <div
                                key={slot.id}
                                onClick={() => setEditingTask(slot)}
                                title={`${day} · ${formatTime12h(slot.startTime)}–${formatTime12h(slot.endTime)} · ${slot.title}`}
                                style={{
                                  top: `${topPct}%`,
                                  height: `calc(${heightPct}% - 2px)`,
                                  backgroundColor: slot.isFreeTime
                                    ? 'rgba(255, 255, 255, 0.84)'
                                    : useBlueGlass
                                    ? BLUE_GLASS_SLOT_BG
                                    : `${cardColor}26`,
                                  borderColor: slot.isFreeTime
                                    ? 'rgba(226, 232, 240, 0.8)'
                                    : isActiveSlot
                                    ? '#38bdf8'
                                    : useBlueGlass
                                    ? BLUE_GLASS_SLOT_BORDER
                                    : `${cardColor}75`,
                                }}
                                className={`group absolute inset-x-0.5 rounded-md border px-1.5 py-0.5 overflow-hidden cursor-pointer flex flex-col justify-center transition-all hover:z-30 hover:shadow-[0_6px_22px_rgba(56,189,248,0.28)] ${
                                  slot.isFreeTime ? 'text-slate-950 backdrop-blur-[4px]' : 'text-white backdrop-blur-[4px]'
                                } ${isActiveSlot ? 'ring-1 ring-sky-300 z-10' : ''} ${
                                  slot.completed ? 'opacity-50 line-through' : ''
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1 min-w-0">
                                  <span className="text-[9.5px] font-bold leading-tight truncate">
                                    {getWorkEmoji(slot.category, slot.title)} {slot.title}
                                  </span>
                                  {slot.completed && (
                                    <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                                  )}
                                </div>
                                {isTallEnough && (
                                  <div
                                    className={`text-[8px] font-mono truncate tabular-nums ${
                                      slot.isFreeTime ? 'text-slate-600' : 'text-sky-100/75'
                                    }`}
                                  >
                                    {formatTime12h(slot.startTime).replace(':00 ', '')}–
                                    {formatTime12h(slot.endTime).replace(':00 ', '')}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <WeeklyTodoCompound />
              <MarksCompoundStrip />
              </>
            ) : (
              /* ZOOMED 24H LARGE FULL-SCROLL TIMETABLE MATRIX + BOTTOM COMPOUNDS */
              <>
                <div className="rounded-2xl bg-transparent backdrop-blur-sm border border-white/18 max-lg:overflow-x-auto lg:overflow-x-clip soundbeats-scroll">
                  <div className="min-w-[960px]">
                    {/* Sticky Day Header Row */}
                    <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-white/15 bg-slate-950/22 backdrop-blur-sm sticky top-0 z-30">
                      <div className="p-2.5 text-center border-r border-white/10">
                        <div className="text-[10px] font-bold text-white/60">TIME</div>
                        <div className="text-[9.5px] font-mono text-sky-300">NOW</div>
                      </div>
                      {DAYS_OF_WEEK.map((day) => {
                        const daySlots = getTasksForDayName(day);
                        const done = daySlots.filter((s) => s.completed).length;
                        const pct = daySlots.length > 0 ? Math.round((done / daySlots.length) * 100) : 0;
                        const isTodayCol = day === todayDayName;
                        return (
                          <div
                            key={day}
                            onClick={() => {
                              setSelectedDay(day);
                              setView('day');
                            }}
                            className={`p-2.5 border-r border-white/10 last:border-r-0 cursor-pointer transition-colors hover:bg-white/[0.06] ${
                              isTodayCol ? 'bg-sky-400/15' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`text-[12px] font-bold ${
                                  isTodayCol ? 'text-sky-200' : 'text-white'
                                }`}
                              >
                                {day}
                              </span>
                              <span className="text-[10px] font-mono text-white/65 tabular-nums">{pct}%</span>
                            </div>
                            <div className="text-[10px] text-white/55 tabular-nums">
                              {done}/{daySlots.length} done
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* 24-Hour Large Scrollable Grid Canvas */}
                    <div
                      className="relative grid grid-cols-[64px_repeat(7,minmax(0,1fr))]"
                      style={{ height: `${24 * gridHourHeight}px` }}
                    >
                      {/* Hour Gutter */}
                      <div className="relative border-r border-white/10 bg-transparent">
                        {HOURS_24.map((h) => (
                          <div
                            key={h}
                            className="absolute left-0 right-0 pr-2 text-right font-mono text-[10.5px] text-white/55 -translate-y-1/2"
                            style={{ top: `${h * gridHourHeight}px` }}
                          >
                            {h > 0 ? formatHourAxis(h) : ''}
                          </div>
                        ))}
                      </div>

                      {/* Horizontal Hour Grid Lines + Live Red NOW Line across columns */}
                      <div className="col-span-7 relative grid grid-cols-7">
                        {HOURS_24.map((h) => (
                          <div
                            key={h}
                            className="pointer-events-none absolute left-0 right-0 border-t border-white/[0.09]"
                            style={{ top: `${h * gridHourHeight}px` }}
                          />
                        ))}

                        {/* Red Live Current Time Line */}
                        <div
                          className="pointer-events-none absolute left-0 right-0 z-20 flex items-center"
                          style={{ top: `${(nowTotalMinutes / 60) * gridHourHeight}px` }}
                        >
                          <span className="w-2 h-2 rounded-full bg-rose-500 -ml-1 shadow-[0_0_8px_#f43f5e]" />
                          <div className="flex-1 h-[1.5px] bg-rose-500/80 shadow-[0_0_8px_rgba(244,63,94,0.6)]" />
                        </div>

                        {/* 7 Day Columns */}
                        {DAYS_OF_WEEK.map((day) => {
                          const daySlots = getTasksForDayName(day);
                          const isTodayCol = day === todayDayName;
                          return (
                            <div
                              key={day}
                              className={`relative h-full border-r border-white/10 last:border-r-0 ${
                                isTodayCol ? 'bg-sky-400/[0.04]' : ''
                              }`}
                            >
                              {daySlots.map((slot) => {
                                const startMin = timeToMinutes(slot.startTime);
                                const durMin = getTaskDurationMinutes(slot.startTime, slot.endTime);
                                const clampedDur = Math.min(24 * 60 - startMin, durMin);
                                const topPx = (startMin / 60) * gridHourHeight;
                                const heightPx = Math.max(38, (clampedDur / 60) * gridHourHeight - 2);
                                const cat = getCategoryMeta(slot.category);
                                const cardColor = slot.customColor || cat.color;
                                const isActiveSlot = activeNowSlot?.id === slot.id && isTodayCol;
                                const isCompact = heightPx < 54;
                                const useBlueGlass = transparentSlots && !slot.isFreeTime;

                                return (
                                  <div
                                    key={slot.id}
                                    style={{
                                      top: `${topPx}px`,
                                      height: `${heightPx}px`,
                                      backgroundColor: slot.isFreeTime
                                        ? '#FFFFFF'
                                        : useBlueGlass
                                        ? BLUE_GLASS_SLOT_BG
                                        : `${cardColor}26`,
                                      borderColor: slot.isFreeTime
                                        ? '#cbd5e1'
                                        : isActiveSlot
                                        ? '#38bdf8'
                                        : useBlueGlass
                                        ? BLUE_GLASS_SLOT_BORDER
                                        : `${cardColor}85`,
                                    }}
                                    className={`group absolute left-1 right-1 rounded-xl border px-2 py-1 overflow-hidden flex flex-col justify-between transition-all hover:z-30 hover:shadow-[0_8px_28px_rgba(56,189,248,0.22)] ${
                                      slot.isFreeTime ? 'text-slate-950' : 'text-white backdrop-blur-md'
                                    } ${isActiveSlot ? 'ring-2 ring-sky-300/90 z-10' : ''} ${
                                      slot.completed ? 'opacity-55' : ''
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-1 min-w-0">
                                      <span
                                        className={`text-[9.5px] font-mono truncate tabular-nums ${
                                          slot.isFreeTime ? 'text-slate-600' : 'text-sky-100/80'
                                        }`}
                                      >
                                        {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                                      </span>
                                      <div className="flex items-center gap-0.5 shrink-0">
                                        {slot.oneWeekOnly && (
                                          <span className="px-1 rounded bg-sky-400/25 text-sky-200 text-[8px] font-bold">
                                            1W
                                          </span>
                                        )}
                                        {isActiveSlot && (
                                          <span className="px-1 py-0.2 rounded bg-sky-400 text-slate-950 text-[8px] font-extrabold uppercase mr-0.5">
                                            ACTIVE
                                          </span>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => handleToggleSlotComplete(slot.id)}
                                          title="Toggle completion"
                                          className="p-0.5 rounded hover:bg-black/15 transition-transform active:scale-90"
                                        >
                                          <AnimatedTaskCheckmark
                                            completed={slot.completed}
                                            justBurst={recentBurstTaskId === slot.id}
                                            sizeClass="w-3.5 h-3.5"
                                            incompleteClass={slot.isFreeTime ? 'text-slate-500' : 'text-white/65 hover:text-emerald-300'}
                                            completedClass="text-amber-300"
                                          />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleToggleSlotStar(slot.id)}
                                          title="Arm alarm"
                                          className="p-0.5 rounded hover:bg-black/15"
                                        >
                                          <Star
                                            className={`w-3 h-3 ${
                                              slot.starred
                                                ? 'text-amber-400 fill-amber-400'
                                                : 'opacity-50'
                                            }`}
                                          />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingTask(slot)}
                                          title="Edit slot"
                                          className="p-0.5 rounded hover:bg-black/15"
                                        >
                                          <Pencil className="w-3 h-3 opacity-70" />
                                        </button>
                                      </div>
                                    </div>

                                    <div
                                      onClick={() => setEditingTask(slot)}
                                      className={`cursor-pointer font-bold leading-tight truncate ${
                                        isCompact ? 'text-[11px]' : 'text-[12.5px]'
                                      } ${slot.completed ? 'line-through' : ''}`}
                                    >
                                      {getWorkEmoji(slot.category, slot.title)} {slot.title}
                                    </div>

                                    {!isCompact && (
                                      <div className="flex items-center justify-between gap-1 text-[9px] font-semibold uppercase tracking-wider opacity-85">
                                        <span
                                          className="truncate"
                                          style={{
                                            color: slot.isFreeTime
                                              ? '#475569'
                                              : useBlueGlass
                                              ? '#7dd3fc'
                                              : cardColor,
                                          }}
                                        >
                                          {cat.label}
                                          {slot.teacher ? ` · ${slot.teacher}` : ''}
                                        </span>
                                        <span className="font-mono shrink-0">
                                          {(clampedDur / 60).toFixed(clampedDur % 60 === 0 ? 0 : 1)}h
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                <WeeklyTodoCompound />
                <MarksCompoundStrip />
              </>
            )}
          </div>
        )}

        {/* ================================================================
            VIEW 2: MONTHLY MASTER PLANNER
           ================================================================ */}
        {view === 'monthly' && (
          <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-3.5 pr-1">
            {/* Monthly Header Bar */}
            <div className="rounded-2xl bg-slate-950/28 backdrop-blur-xl border border-white/15 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/35 flex items-center justify-center text-sky-300">
                  <Calendar className="w-5 h-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-[16px] font-extrabold text-white">
                      Monthly Master Planner
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-lg bg-sky-500/20 border border-sky-400/35 text-sky-200 text-[11px] font-bold">
                      {monthGrid.monthLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-white/55">
                    Click inside any day cell to inspect slots, toggle completion, add tasks, or arm alarms
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-xl bg-white/8 border border-white/12 p-1">
                  <button
                    type="button"
                    onClick={() =>
                      setMonthCursor((c) =>
                        c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }
                      )
                    }
                    className="w-7 h-7 rounded-lg hover:bg-white/12 flex items-center justify-center text-white"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date();
                      setMonthCursor({ year: d.getFullYear(), month: d.getMonth() });
                      setSelectedDate(getTodayDateStr());
                    }}
                    className="px-2.5 text-[11.5px] font-bold text-white"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMonthCursor((c) =>
                        c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }
                      )
                    }
                    className="w-7 h-7 rounded-lg hover:bg-white/12 flex items-center justify-center text-white"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setView('grid')}
                  className="h-9 px-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-[12px] font-bold"
                >
                  Week Grid
                </button>
              </div>
            </div>

            {/* 4 Monthly KPI Cards */}
            {(() => {
              const weeklyDoneMin = scheduledTasks
                .filter((s) => s.completed)
                .reduce((acc, s) => acc + getTaskDurationMinutes(s.startTime, s.endTime), 0);
              const weeklyPlannedMin = scheduledTasks.reduce(
                (acc, s) => acc + getTaskDurationMinutes(s.startTime, s.endTime),
                0
              );
              const targetMonthHrs = monthGrid.daysInMonth * 24;
              const completedPct =
                weeklyPlannedMin > 0 ? Math.round((weeklyDoneMin / weeklyPlannedMin) * 100) : 0;
              return (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    {
                      label: 'Target Hours',
                      val: `${targetMonthHrs}h`,
                      sub: `Full ${monthGrid.daysInMonth}-day target`,
                      tone: 'text-sky-300',
                    },
                    {
                      label: 'Completed',
                      val: `${Math.round(weeklyDoneMin / 60)}h`,
                      sub: `${completedPct}% completion rate`,
                      tone: 'text-emerald-300',
                    },
                    {
                      label: 'Month Days',
                      val: `${monthGrid.daysInMonth} Days`,
                      sub: 'Continuous 24×7 coverage',
                      tone: 'text-amber-300',
                    },
                    {
                      label: 'Study Velocity',
                      val: `${(weeklyPlannedMin / 60 / 7).toFixed(1)}h/d`,
                      sub: 'Average scheduled density',
                      tone: 'text-purple-300',
                    },
                  ].map((k) => (
                    <div
                      key={k.label}
                      className="rounded-2xl bg-slate-950/28 backdrop-blur-xl border border-white/15 p-3.5"
                    >
                      <div className="text-[10.5px] text-white/55">{k.label}</div>
                      <div className={`font-mono text-2xl font-extrabold mt-1 tabular-nums ${k.tone}`}>
                        {k.val}
                      </div>
                      <div className="text-[10.5px] text-white/50 mt-0.5">{k.sub}</div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* Day Strip Ribbon + Filter Chips */}
            <div className="rounded-2xl bg-slate-950/28 backdrop-blur-xl border border-white/15 p-3 space-y-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto soundbeats-scroll pb-1">
                {Array.from({ length: monthGrid.daysInMonth }, (_, idx) => {
                  const d = idx + 1;
                  const ds = `${monthCursor.year}-${String(monthCursor.month + 1).padStart(
                    2,
                    '0'
                  )}-${String(d).padStart(2, '0')}`;
                  const dn = getDayOfWeekFromDateStr(ds);
                  const count = getTasksForDayName(dn).length;
                  const active = selectedDate === ds;
                  return (
                    <button
                      key={ds}
                      type="button"
                      onClick={() => setSelectedDate(ds)}
                      className={`min-w-[42px] py-1.5 px-2 rounded-xl border text-center shrink-0 transition-all ${
                        active
                          ? 'bg-sky-400 text-slate-950 border-sky-300 font-bold shadow'
                          : 'bg-white/[0.04] border-white/10 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      <div className="text-[8.5px] uppercase">{dn.slice(0, 3)}</div>
                      <div className="font-mono text-xs font-bold">{d}</div>
                      <div className="text-[8px] opacity-70">{count}s</div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-white/55 mr-1">Filter:</span>
                  <button
                    type="button"
                    onClick={() => setMonthFilterCat('all')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      monthFilterCat === 'all' ? 'bg-sky-500 text-slate-950 font-bold' : 'bg-white/8 text-white/75'
                    }`}
                  >
                    All
                  </button>
                  {STUDY_CATEGORIES.slice(0, 6).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setMonthFilterCat(c.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                        monthFilterCat === c.id ? 'bg-sky-500 text-slate-950 font-bold' : 'bg-white/8 text-white/75'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTask(null);
                    setCreatingSlot(true);
                  }}
                  className="h-8 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11.5px] font-bold"
                >
                  + Add Slot on {inspectedMonthDayName.slice(0, 3)}
                </button>
              </div>
            </div>

            {/* Calendar Matrix (8 cols) + Right Day Inspector Drawer (4 cols) */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="xl:col-span-8 rounded-2xl bg-slate-950/28 backdrop-blur-xl border border-white/15 p-3">
                <div className="grid grid-cols-7 gap-1.5 mb-2 text-center text-[10px] font-bold uppercase text-white/55">
                  {DAYS_OF_WEEK.map((d) => (
                    <div key={d}>{d.slice(0, 3)}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {monthGrid.cells.map((cell, idx) => {
                    if (!cell) {
                      return <div key={`empty-${idx}`} className="min-h-[88px] rounded-xl bg-white/[0.02]" />;
                    }
                    const slots = getTasksForDayName(cell.dayName).filter(
                      (s) => monthFilterCat === 'all' || (s.category || 'self-study') === monthFilterCat
                    );
                    const done = slots.filter((s) => s.completed).length;
                    const active = selectedDate === cell.dateStr;
                    return (
                      <div
                        key={cell.dateStr}
                        onClick={() => setSelectedDate(cell.dateStr)}
                        className={`min-h-[92px] rounded-xl border p-1.5 cursor-pointer transition-all flex flex-col gap-1 ${
                          active
                            ? 'bg-sky-500/20 border-sky-300 ring-1 ring-sky-300'
                            : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className={active ? 'text-sky-200 font-bold' : 'text-white/80'}>
                            {cell.dayNum}
                          </span>
                          <span className="text-white/50">
                            {done}/{slots.length}
                          </span>
                        </div>
                        {slots.slice(0, 2).map((sl) => {
                          const cat = getCategoryMeta(sl.category);
                          const useBlueGlass = transparentSlots && !sl.isFreeTime;
                          return (
                            <div
                              key={sl.id}
                              className="px-1.5 py-0.5 rounded border text-[9px] font-semibold truncate backdrop-blur-sm"
                              style={{
                                backgroundColor: useBlueGlass
                                  ? BLUE_GLASS_SLOT_BG
                                  : `${sl.customColor || cat.color}28`,
                                borderColor: useBlueGlass
                                  ? BLUE_GLASS_SLOT_BORDER
                                  : `${sl.customColor || cat.color}45`,
                                color: sl.isFreeTime
                                  ? '#ffffff'
                                  : useBlueGlass
                                  ? '#bae6fd'
                                  : sl.customColor || cat.color,
                              }}
                            >
                              {sl.startTime.slice(0, 5)} {sl.title}
                            </div>
                          );
                        })}
                        {slots.length > 2 && (
                          <div className="text-[8.5px] text-sky-300 font-semibold pl-1">
                            +{slots.length - 2} more
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Day Inspector Drawer */}
              <div className="xl:col-span-4 rounded-2xl bg-slate-950/30 backdrop-blur-xl border border-white/15 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-sky-300">
                        {inspectedMonthDayName}
                      </div>
                      <div className="font-display text-base font-extrabold text-white">
                        {selectedDate}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-white/55">Total Planned</div>
                      <div className="font-mono text-lg font-bold text-sky-300 tabular-nums">
                        {(
                          inspectedMonthSlots.reduce(
                            (acc, s) => acc + getTaskDurationMinutes(s.startTime, s.endTime),
                            0
                          ) / 60
                        ).toFixed(1)}
                        h
                      </div>
                    </div>
                  </div>

                  {/* Quick Task Input */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!monthQuickTaskTitle.trim()) return;
                      const created: StudyTask = {
                        id: `slot-${Date.now()}`,
                        dateStr: selectedDate,
                        dayOfWeek: inspectedMonthDayName,
                        startTime: '18:00',
                        endTime: '19:30',
                        title: monthQuickTaskTitle.trim(),
                        subjectId: store.subjects[0]?.id || '',
                        category: 'self-study',
                        priority: 'high',
                        completed: false,
                        notifyEnabled: true,
                      };
                      onUpdateStore((prev) => ({ ...prev, tasks: [...prev.tasks, created] }));
                      setMonthQuickTaskTitle('');
                      onShowToast(`Added "${created.title}" on ${inspectedMonthDayName}`);
                    }}
                    className="flex gap-1.5"
                  >
                    <input
                      type="text"
                      value={monthQuickTaskTitle}
                      onChange={(e) => setMonthQuickTaskTitle(e.target.value)}
                      placeholder={`Quick slot for ${inspectedMonthDayName.slice(0, 3)}...`}
                      className="flex-1 h-9 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-[12px] text-white outline-none"
                    />
                    <button
                      type="submit"
                      className="h-9 px-3 rounded-xl bg-sky-500 text-slate-950 text-[12px] font-bold"
                    >
                      + Add
                    </button>
                  </form>

                  <div className="max-h-[340px] overflow-y-auto soundbeats-scroll space-y-2 pr-1">
                    {inspectedMonthSlots.map((sl) => {
                      const cat = getCategoryMeta(sl.category);
                      const useBlueGlass = transparentSlots && !sl.isFreeTime;
                      return (
                        <div
                          key={sl.id}
                          style={{
                            backgroundColor: useBlueGlass ? BLUE_GLASS_SLOT_BG : 'rgba(255,255,255,0.04)',
                            borderColor: useBlueGlass ? BLUE_GLASS_SLOT_BORDER : 'rgba(255,255,255,0.12)',
                          }}
                          className="rounded-xl border backdrop-blur-md p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              type="button"
                              onClick={() => handleToggleSlotComplete(sl.id)}
                              className="shrink-0 transition-transform active:scale-90"
                            >
                              <AnimatedTaskCheckmark
                                completed={sl.completed}
                                sizeClass="w-4 h-4"
                                incompleteClass="text-white/45 hover:text-emerald-300"
                                completedClass="text-emerald-300"
                              />
                            </button>
                            <div
                              onClick={() => setEditingTask(sl)}
                              className="min-w-0 cursor-pointer"
                            >
                              <div className="text-[12px] font-bold text-white truncate">
                                {sl.title}
                              </div>
                              <div className="text-[10px] font-mono text-white/55">
                                {formatTime12h(sl.startTime)} – {formatTime12h(sl.endTime)}
                              </div>
                            </div>
                          </div>
                          <span
                            className="px-1.5 py-0.5 rounded text-[9.5px] font-bold shrink-0"
                            style={{
                              backgroundColor: useBlueGlass ? 'rgba(56,189,248,0.2)' : `${cat.color}25`,
                              color: useBlueGlass ? '#7dd3fc' : cat.color,
                            }}
                          >
                            {cat.shortCode}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedDay(inspectedMonthDayName);
                    setView('day');
                  }}
                  className="w-full h-10 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-[12.5px] font-bold"
                >
                  Open In Day Planner ({inspectedMonthDayName}) →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            VIEW 0: ZEN MODE (Ultra-Transparent Wallpaper Glass + Essential Bio/Chem/Phys Cards)
           ================================================================ */}
        {view === 'zen' && (
          <ZenWeeklySuite
            store={store}
            onUpdateStore={onUpdateStore}
            viewedWeekTasks={viewedWeekTasks}
            viewedWeekOffset={viewedWeekOffset}
            viewedWeekRangeLabel={viewedWeekRangeLabel}
            onPrevWeek={() => setViewedWeekOffset((w) => w - 1)}
            onNextWeek={() => setViewedWeekOffset((w) => w + 1)}
            onTodayWeek={() => setViewedWeekOffset(0)}
            zenConfig={zenConfig}
            onChangeZenConfig={onChangeZenConfig}
            onOpenFullZenRing={onOpenZenRing}
            onOpenMochiStudio={onOpenMochiStudio}
            onShowToast={onShowToast}
          />
        )}

        {/* ================================================================
            VIEW 3: WEEKLY PLANNER (Week Switcher + To-Do Compound + Full 7-Day Cards + Marks)
           ================================================================ */}
        {view === 'weekly' && (
          <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-4 pr-1">
            <WeekNavStrip />

            {/* Weekly Routine Balance & Notes Tip Strip */}
            <div className="rounded-2xl bg-slate-950/50 backdrop-blur-2xl border border-white/22 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.30)]">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[12.5px] font-bold text-white">
                    📋 Organized 24/7 Bio · Chem · Physics Study Week
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-sky-400/25 border border-sky-300/45 text-[9.5px] font-bold text-sky-100">
                    This Week Only Scope
                  </span>
                </div>
                <p className="text-[11px] text-white/75">
                  Sleep anchored 11 PM / 12 AM – 6 AM · Take a 10–15m break every 60–90m · Slot fixed coaching/paper classes first &amp; flex recaps around them.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView('grid')}
                className="h-8 px-3 rounded-xl bg-sky-400 hover:bg-sky-300 border border-sky-200/60 text-[11px] font-bold text-slate-950 shrink-0 shadow-sm transition-colors"
              >
                Open Full 24h Grid →
              </button>
            </div>

            <WeeklyTodoCompound />

            {/* 7-Day Weekly Summary Cards (Full visible slot lists, frosted blur) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
              {DAYS_OF_WEEK.map((day, idx) => {
                const slots = getTasksForDayName(day);
                const done = slots.filter((s) => s.completed).length;
                const studyHrs = Math.round(
                  slots
                    .filter((s) => s.category !== 'sleep' && !s.isFreeTime)
                    .reduce((acc, s) => acc + getTaskDurationMinutes(s.startTime, s.endTime), 0) / 60
                );
                const pct = slots.length > 0 ? Math.round((done / slots.length) * 100) : 0;
                const isTodayCard = viewedWeekOffset === 0 && day === todayDayName;
                const dateLabel = viewedWeekDates[idx]?.dateStr.slice(5) || '';
                return (
                  <div
                    key={day}
                    onClick={() => {
                      setSelectedDay(day);
                      setView('day');
                    }}
                    className={`rounded-2xl bg-slate-950/48 backdrop-blur-2xl border p-3 cursor-pointer space-y-2 transition-colors shadow-[0_8px_24px_rgba(0,0,0,0.26)] ${
                      isTodayCard
                        ? 'border-sky-300/60 ring-1 ring-sky-300/35'
                        : 'border-white/22 hover:border-emerald-300/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div>
                        <span className="font-display text-[13px] font-bold text-white">{day}</span>
                        <div className="font-mono text-[9.5px] text-white/60">{dateLabel}</div>
                      </div>
                      <span className="font-mono text-[10.5px] text-emerald-300 font-bold">{pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                      <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="text-[11px] text-white/75 flex justify-between font-mono">
                      <span>{slots.length} slots</span>
                      <span>{studyHrs}h study</span>
                    </div>
                    {slots.length === 0 ? (
                      <div className="text-[10.5px] text-white/50 py-2">No slots yet</div>
                    ) : (
                      <div className="space-y-1.5 pt-1">
                        {slots.map((s) => (
                          <div
                            key={s.id}
                            className={`rounded-lg bg-slate-950/40 border border-white/15 px-2 py-1 text-[10.5px] ${
                              s.completed ? 'opacity-50 line-through' : 'text-white/95'
                            }`}
                          >
                            <div className="font-mono text-[9px] text-sky-200/85">
                              {formatTime12h(s.startTime).replace(':00 ', '')}–
                              {formatTime12h(s.endTime).replace(':00 ', '')}
                            </div>
                            <div className="font-semibold leading-snug">
                              {getWorkEmoji(s.category, s.title)} {s.title}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <MarksCompoundStrip />
          </div>
        )}

        {/* ================================================================
            VIEW 4: DAY (Glass Schedule Timeline & Structured Capsule Spine)
           ================================================================ */}
        {view === 'day' && (
          <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
            {/* 7-Day Ribbon with mini completion progress rings + Layout Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {DAYS_OF_WEEK.map((day) => {
                  const slots = getTasksForDayName(day);
                  const done = slots.filter((s) => s.completed).length;
                  const pct = slots.length > 0 ? Math.round((done / slots.length) * 100) : 0;
                  const active = selectedDay === day;
                  const isToday = day === todayDayName;
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      className={`h-9 px-3 rounded-xl border text-[11.5px] font-semibold flex items-center gap-2 transition-all ${
                        active
                          ? 'bg-indigo-500 border-indigo-400 text-white shadow'
                          : 'bg-slate-950/28 backdrop-blur-md border-white/12 text-white/75 hover:bg-white/10'
                      }`}
                    >
                      <span>{day}</span>
                      {isToday && (
                        <span className="px-1.5 py-0.2 rounded bg-white/20 text-[9px] font-extrabold uppercase">
                          TODAY
                        </span>
                      )}
                      <span className="font-mono text-[10px] opacity-80">{pct}%</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/30 backdrop-blur-md border border-white/12">
                  <button
                    type="button"
                    onClick={() => setDayLayoutMode('timeline')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      dayLayoutMode === 'timeline' ? 'bg-indigo-500 text-white' : 'text-white/70'
                    }`}
                  >
                    Glass Timeline
                  </button>
                  <button
                    type="button"
                    onClick={() => setDayLayoutMode('structured')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      dayLayoutMode === 'structured' ? 'bg-rose-400 text-slate-950 font-bold' : 'text-white/70'
                    }`}
                  >
                    Structured Spine
                  </button>
                </div>

                {dayLayoutMode === 'structured' && (
                  <button
                    type="button"
                    onClick={() => setInboxOpen((v) => !v)}
                    className={`h-8 px-3 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 ${
                      inboxOpen
                        ? 'bg-rose-400/20 border-rose-300/45 text-rose-200'
                        : 'bg-white/8 border-white/15 text-white/80'
                    }`}
                  >
                    <Inbox className="w-3.5 h-3.5" />
                    <span>Inbox ({inboxTasks.length})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Day Content Split: Timeline/Structured Main (8 cols) + Pomodoro & Day Targets (4 cols) */}
            <div className={`flex-1 min-h-0 grid gap-4 ${isSplit ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'}`}>
              <div className={`${isSplit ? '' : 'lg:col-span-8'} min-h-0 rounded-2xl bg-white/[0.03] backdrop-blur-sm border border-white/15 p-4 flex flex-col overflow-hidden`}>
                {(() => {
                  const daySlots = getTasksForDayName(selectedDay);
                  const doneSlots = daySlots.filter((s) => s.completed).length;
                  const pct = daySlots.length > 0 ? Math.round((doneSlots / daySlots.length) * 100) : 0;

                  return (
                    <>
                      <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10 shrink-0">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full border-2 border-indigo-400/60 flex items-center justify-center font-mono text-[11px] font-bold text-indigo-200">
                            {pct}%
                          </div>
                          <div>
                            <h3 className="font-display text-[15px] font-extrabold text-white">
                              {selectedDay} {dayLayoutMode === 'structured' ? 'Structured Capsule Timeline' : 'Schedule Timeline'}
                            </h3>
                            <p className="text-[11px] text-white/55">
                              {doneSlots} of {daySlots.length} slots completed ({pct}%)
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTask(null);
                            setCreatingSlot(true);
                          }}
                          className="h-8 px-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-[11.5px] font-bold flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Custom Slot</span>
                        </button>
                      </div>

                      {/* Optional Inbox Tray in Structured Mode */}
                      {dayLayoutMode === 'structured' && inboxOpen && (
                        <div className="mt-3 rounded-xl bg-white/[0.04] border border-rose-300/25 p-3 space-y-2 shrink-0">
                          <div className="flex items-center justify-between text-[11px] font-bold text-rose-200">
                            <span>Unscheduled Inbox Tasks ({inboxTasks.length})</span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTask({
                                  id: `slot-${Date.now()}`,
                                  dateStr: todayStr,
                                  dayOfWeek: selectedDay,
                                  startTime: '16:00',
                                  endTime: '17:00',
                                  title: 'Inbox Revision Task',
                                  subjectId: store.subjects[0]?.id || '',
                                  category: 'recall',
                                  priority: 'medium',
                                  completed: false,
                                  notifyEnabled: true,
                                  inboxUnscheduled: true,
                                });
                              }}
                              className="text-emerald-300 hover:underline"
                            >
                              + Add to Inbox
                            </button>
                          </div>
                          {inboxTasks.length === 0 ? (
                            <p className="text-[11px] text-white/50">No unscheduled inbox tasks yet.</p>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {inboxTasks.map((it) => (
                                <button
                                  key={it.id}
                                  type="button"
                                  onClick={() => setEditingTask(it)}
                                  className="px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-[11px] text-white"
                                >
                                  {it.title} → Schedule
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll pt-3 pr-1">
                        {daySlots.length === 0 ? (
                          <div className="h-44 flex flex-col items-center justify-center text-center text-white/55 gap-2">
                            <CalendarDays className="w-7 h-7 text-indigo-300/60" />
                            <p className="text-[12.5px]">No slots scheduled for {selectedDay}. Click + Add Custom Slot.</p>
                          </div>
                        ) : dayLayoutMode === 'timeline' ? (
                          /* MODE A: Glass Schedule Timeline */
                          <div className="space-y-2.5">
                            {daySlots.map((slot) => {
                              const cat = getCategoryMeta(slot.category);
                              const color = slot.customColor || cat.color;
                              const durMin = getTaskDurationMinutes(slot.startTime, slot.endTime);
                              const isActive = activeNowSlot?.id === slot.id && selectedDay === todayDayName;
                              const useBlueGlass = transparentSlots && !slot.isFreeTime;
                              return (
                                <div
                                  key={slot.id}
                                  style={{
                                    backgroundColor: slot.isFreeTime
                                      ? '#FFFFFF'
                                      : useBlueGlass
                                      ? BLUE_GLASS_SLOT_BG
                                      : `${color}22`,
                                    borderColor: slot.isFreeTime
                                      ? '#cbd5e1'
                                      : isActive
                                      ? '#38bdf8'
                                      : useBlueGlass
                                      ? BLUE_GLASS_SLOT_BORDER
                                      : `${color}75`,
                                  }}
                                  className={`rounded-2xl border backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3 transition-all ${
                                    slot.isFreeTime ? 'text-slate-950' : 'text-white'
                                  } ${slot.completed ? 'opacity-60' : ''}`}
                                >
                                  <div className="flex items-start gap-3 min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleSlotComplete(slot.id)}
                                      className="mt-1 shrink-0 transition-transform active:scale-90"
                                    >
                                      <AnimatedTaskCheckmark
                                        completed={slot.completed}
                                        justBurst={recentBurstTaskId === slot.id}
                                        sizeClass="w-5 h-5"
                                        incompleteClass={slot.isFreeTime ? 'text-slate-400 hover:text-emerald-500' : 'text-white/55 hover:text-emerald-300'}
                                        completedClass="text-amber-300"
                                      />
                                    </button>
                                    <div onClick={() => setEditingTask(slot)} className="min-w-0 cursor-pointer">
                                      <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-mono opacity-80 tabular-nums">
                                        <span>
                                          {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                                        </span>
                                        <span
                                          className="px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase"
                                          style={{
                                            backgroundColor: useBlueGlass ? 'rgba(56,189,248,0.22)' : `${color}30`,
                                            color: slot.isFreeTime ? '#334155' : useBlueGlass ? '#7dd3fc' : color,
                                          }}
                                        >
                                          {cat.label}
                                        </span>
                                        {slot.oneWeekOnly && (
                                          <span className="px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-200 text-[9.5px] font-bold">
                                            1 WEEK
                                          </span>
                                        )}
                                        {isActive && (
                                          <span className="px-2 py-0.5 rounded-full bg-sky-400 text-slate-950 text-[9.5px] font-extrabold">
                                            ACTIVE NOW
                                          </span>
                                        )}
                                      </div>
                                      <div className={`text-[14px] font-bold mt-0.5 ${slot.completed ? 'line-through' : ''}`}>
                                        {getWorkEmoji(slot.category, slot.title)} {slot.title}
                                      </div>
                                      {(slot.notes || slot.teacher) && (
                                        <div className="text-[11px] opacity-70 mt-0.5">
                                          {slot.notes || `Instructor: ${slot.teacher}`}
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="font-mono text-[11.5px] opacity-80">
                                      {(durMin / 60).toFixed(durMin % 60 === 0 ? 0 : 1)} hrs
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setEditingTask(slot)}
                                      className="p-1.5 rounded-lg hover:bg-black/15"
                                    >
                                      <Edit3 className="w-3.5 h-3.5 opacity-75" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          /* MODE B: Structured Capsule Spine Timeline */
                          <div className="relative pl-3 py-2 space-y-5">
                            {daySlots.map((slot, idx) => {
                              const cat = getCategoryMeta(slot.category);
                              const color = transparentSlots
                                ? '#38bdf8'
                                : slot.isFreeTime
                                ? '#e2e8f0'
                                : slot.customColor || cat.color;
                              const durMin = getTaskDurationMinutes(slot.startTime, slot.endTime);
                              const sMin = timeToMinutes(slot.startTime);
                              const eMin = sMin + durMin;
                              const isActive =
                                selectedDay === todayDayName &&
                                nowTotalMinutes >= sMin &&
                                nowTotalMinutes < eMin;
                              const elapsedRatio = isActive
                                ? Math.min(1, Math.max(0.08, (nowTotalMinutes - sMin) / durMin))
                                : slot.completed
                                ? 1
                                : 0;
                              const remainingMin = Math.max(0, eMin - nowTotalMinutes);
                              const subtasks = slot.subtasks || [];
                              const subDone = subtasks.filter((st) => st.done).length;
                              const subExpanded = Boolean(expandedSubtasks[slot.id]);

                              return (
                                <div key={slot.id} className="relative flex items-start gap-4">
                                  {/* Left Start/End Time Labels */}
                                  <div className="w-[62px] shrink-0 text-right font-mono text-[10px] text-white/55 tabular-nums flex flex-col justify-between min-h-[68px]">
                                    <span>{formatTime12h(slot.startTime)}</span>
                                    <span>{formatTime12h(slot.endTime)}</span>
                                  </div>

                                  {/* Vertical Capsule Node + Spine */}
                                  <div className="relative flex flex-col items-center shrink-0">
                                    {idx < daySlots.length - 1 && (
                                      <div
                                        aria-hidden="true"
                                        className="absolute top-[68px] bottom-[-22px] w-[2px] bg-white/15"
                                      />
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setEditingTask(slot)}
                                      style={{
                                        borderColor: `${color}99`,
                                        backgroundColor: slot.completed ? color : 'rgba(255,255,255,0.08)',
                                      }}
                                      className="relative w-10 min-h-[68px] rounded-full border-2 overflow-hidden flex items-center justify-center shadow-md"
                                    >
                                      {isActive && !slot.completed && (
                                        <div
                                          className="absolute top-0 left-0 right-0 transition-all duration-500"
                                          style={{
                                            height: `${elapsedRatio * 100}%`,
                                            backgroundColor: color,
                                          }}
                                        />
                                      )}
                                      <ListChecks
                                        className={`relative z-10 w-4 h-4 ${
                                          slot.completed ? 'text-slate-950' : 'text-white'
                                        }`}
                                      />
                                    </button>
                                  </div>

                                  {/* Capsule Details */}
                                  <div className="flex-1 min-w-0 pt-1">
                                    <div className="flex items-start justify-between gap-3">
                                      <div className="min-w-0">
                                        <div className="text-[11px] font-mono text-white/60 tabular-nums">
                                          {isActive
                                            ? `${remainingMin} min remaining`
                                            : `${formatTime12h(slot.startTime)} – ${formatTime12h(
                                                slot.endTime
                                              )} (${durMin} min)`}
                                        </div>
                                        <div
                                          onClick={() => setEditingTask(slot)}
                                          className={`cursor-pointer font-display text-[15px] font-bold mt-0.5 ${
                                            slot.completed ? 'line-through text-white/45' : 'text-white'
                                          }`}
                                        >
                                          {slot.title}
                                        </div>

                                        {subtasks.length > 0 && (
                                          <div className="mt-1.5">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setExpandedSubtasks((p) => ({
                                                  ...p,
                                                  [slot.id]: !p[slot.id],
                                                }))
                                              }
                                              className="inline-flex items-center gap-1.5 text-[11px] text-white/70 hover:text-white"
                                            >
                                              <span className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-[10px]">
                                                ✓ {subDone}/{subtasks.length}
                                              </span>
                                              <ChevronDown
                                                className={`w-3 h-3 transition-transform ${
                                                  subExpanded ? 'rotate-180' : ''
                                                }`}
                                              />
                                            </button>

                                            {subExpanded && (
                                              <div className="mt-1.5 space-y-1 pl-2 border-l border-white/15">
                                                {subtasks.map((st) => (
                                                  <label
                                                    key={st.id}
                                                    className="flex items-center gap-2 text-[11.5px] cursor-pointer"
                                                  >
                                                    <input
                                                      type="checkbox"
                                                      checked={st.done}
                                                      onChange={() => handleToggleSubtask(slot.id, st.id)}
                                                    />
                                                    <span
                                                      className={
                                                        st.done ? 'line-through text-white/45' : 'text-white/85'
                                                      }
                                                    >
                                                      {st.text}
                                                    </span>
                                                  </label>
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>

                                      {/* Right Completion Ring */}
                                      <motion.button
                                        type="button"
                                        onClick={() => handleToggleSlotComplete(slot.id)}
                                        aria-label="Toggle slot done"
                                        whileTap={{ scale: 0.88 }}
                                        animate={{
                                          scale: slot.completed ? [1, 1.2, 1] : 1,
                                          borderColor: color,
                                          backgroundColor: slot.completed ? color : 'rgba(0,0,0,0)',
                                        }}
                                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                                        className="w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 mt-2"
                                      >
                                        <AnimatePresence initial={false}>
                                          {slot.completed && (
                                            <motion.span
                                              key="done-tick"
                                              initial={{ scale: 0, opacity: 0 }}
                                              animate={{ scale: 1, opacity: 1 }}
                                              exit={{ scale: 0, opacity: 0 }}
                                              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                                              className="inline-flex items-center justify-center"
                                            >
                                              <Check className="w-3.5 h-3.5 text-slate-950 stroke-[3]" />
                                            </motion.span>
                                          )}
                                        </AnimatePresence>
                                      </motion.button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Right Column: Focus Pomodoro Sync + Day Targets */}
              <div className={`${isSplit ? '' : 'lg:col-span-4'} flex flex-col gap-3 min-h-0`}>
                {/* Synced Focus Pomodoro Card */}
                <div className="rounded-2xl bg-slate-950/30 backdrop-blur-xl border border-white/15 p-4 space-y-3 shrink-0">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-display text-[13.5px] font-bold text-white">Focus Pomodoro</h4>
                      <p className="text-[10.5px] text-white/55">Synced live study &amp; interval timer</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-500/20 border border-indigo-400/35 text-indigo-200 text-[10px] font-bold uppercase">
                      {pomoMode === 'focus' ? 'STUDY SPRINT' : 'BREAK'}
                    </span>
                  </div>

                  <div className="rounded-2xl bg-slate-950/35 border border-white/12 py-4 text-center">
                    <div className="font-mono text-4xl font-extrabold text-indigo-300 tabular-nums">
                      {pomoTimeStr}
                    </div>
                    <div className="text-[11px] text-white/55 mt-0.5">
                      {pomoRunning ? 'Deep focus session running' : 'Ready for focus session'}
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onTogglePomoRunning
                          ? onTogglePomoRunning()
                          : onLaunchPomodoroForSubject(store.subjects[0]?.id || '')
                      }
                      className="h-9 px-5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-[12px] font-bold flex items-center gap-1.5"
                    >
                      {pomoRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{pomoRunning ? 'Pause Focus' : 'Start Focus'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onResetPomoTimer && onResetPomoTimer()}
                      className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/18 border border-white/12 text-white flex items-center justify-center"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { label: '25m Focus', mode: 'focus' as TimerMode, mins: 25 },
                      { label: '50m Sprint', mode: 'focus' as TimerMode, mins: 50 },
                      { label: '5m Break', mode: 'short' as TimerMode, mins: 5 },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => onSelectPomoPreset && onSelectPomoPreset(p.mode, p.mins)}
                        className="h-7 rounded-lg bg-white/[0.06] hover:bg-white/14 border border-white/10 text-[10.5px] font-mono text-white/80"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Day Targets Card */}
                <div className="flex-1 min-h-[200px] rounded-2xl bg-slate-950/30 backdrop-blur-xl border border-white/15 p-4 flex flex-col overflow-hidden">
                  <div className="flex items-center justify-between mb-2 shrink-0">
                    <h4 className="font-display text-[13.5px] font-bold text-white">
                      {selectedDay} Targets
                    </h4>
                    <span className="font-mono text-[10.5px] text-white/55">
                      {todoDoneCount}/{weeklyTodos.length} done
                    </span>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-1.5 pr-1">
                    {weeklyTodos.map((wt) => (
                      <button
                        key={wt.id}
                        type="button"
                        onClick={() => handleToggleWeeklyTodo(wt.id)}
                        className="w-full text-left rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 px-3 py-2 flex items-center gap-2 text-[11.5px] transition-colors"
                      >
                        <AnimatedTaskCheckmark
                          completed={wt.completed}
                          sizeClass="w-3.5 h-3.5"
                          incompleteClass="text-white/45"
                          completedClass="text-emerald-300"
                        />
                        <span className={wt.completed ? 'line-through text-white/45 truncate' : 'text-white/90 truncate'}>
                          {wt.title}
                        </span>
                      </button>
                    ))}
                  </div>

                  <form onSubmit={(e) => handleAddWeeklyTodo(e, selectedDay)} className="pt-2.5 flex gap-1.5 shrink-0">
                    <input
                      type="text"
                      value={newTodoText}
                      onChange={(e) => setNewTodoText(e.target.value)}
                      placeholder={`Add task for ${selectedDay}...`}
                      className="flex-1 h-8 px-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-[11.5px] text-white outline-none"
                    />
                    <button
                      type="submit"
                      className="h-8 px-3 rounded-xl bg-indigo-500 text-white text-[11.5px] font-bold"
                    >
                      Add
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            VIEW 5: LIVE NOW SPOTLIGHT
           ================================================================ */}
        {view === 'live' && (
          <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-4 pr-1">
            {/* Hero Active Slot Card */}
            {(() => {
              const slot = activeNowSlot || todaySchedule[0];
              if (!slot) {
                return (
                  <div className="rounded-3xl bg-slate-950/30 backdrop-blur-xl border border-white/15 p-8 text-center space-y-3">
                    <Radio className="w-8 h-8 text-emerald-300 mx-auto" />
                    <h2 className="font-display text-lg font-bold text-white">No Active Slot Scheduled Right Now</h2>
                    <p className="text-[12.5px] text-white/60">Add slots for {todayDayName} or load the 24×7 template to track live countdowns.</p>
                    <button
                      type="button"
                      onClick={() => setCreatingSlot(true)}
                      className="px-4 h-9 rounded-xl bg-indigo-500 text-white text-[12px] font-bold"
                    >
                      + Create Slot Now
                    </button>
                  </div>
                );
              }
              const cat = getCategoryMeta(slot.category);
              const useBlueGlass = transparentSlots && !slot.isFreeTime;
              const sMin = timeToMinutes(slot.startTime);
              const durMin = getTaskDurationMinutes(slot.startTime, slot.endTime);
              const elapsedMin = Math.max(0, Math.min(durMin, nowTotalMinutes - sMin));
              const elapsedPct = Math.round((elapsedMin / durMin) * 100);
              const remTotalSec = Math.max(0, (sMin + durMin - nowTotalMinutes) * 60 - nowSeconds);
              const remM = Math.floor(remTotalSec / 60);
              const remS = remTotalSec % 60;

              return (
                <div
                  style={{
                    backgroundColor: useBlueGlass ? BLUE_GLASS_SLOT_BG : undefined,
                    borderColor: useBlueGlass ? BLUE_GLASS_SLOT_BORDER : undefined,
                  }}
                  className="rounded-3xl bg-slate-950/32 backdrop-blur-xl border border-white/20 p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-extrabold tracking-wider uppercase flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>LIVE NOW · {todayDayName}</span>
                      </span>
                      <span className="px-3 py-1 rounded-full bg-white/8 border border-white/12 font-mono text-[11.5px] text-white/85 tabular-nums">
                        {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playGentleChime();
                          onShowToast(`Chime alert tested for ${slot.title}`);
                        }}
                        className="h-8 px-3 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-white text-[11.5px] font-semibold flex items-center gap-1.5"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-sky-300" />
                        <span>Chime</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingTask(slot)}
                        className="h-8 px-3 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-white text-[11.5px] font-semibold"
                      >
                        Edit Slot
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div
                        className="text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: useBlueGlass ? '#7dd3fc' : cat.color }}
                      >
                        ● {cat.label}
                        {slot.teacher ? ` · Teacher: ${slot.teacher}` : ''}
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
                        {getWorkEmoji(slot.category, slot.title)} {slot.title}
                      </h2>
                      <p className="text-[12.5px] text-white/65 mt-0.5">
                        {slot.notes || `${cat.label} active focus block (${Math.round(durMin / 60)}h)`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleSlotComplete(slot.id)}
                      className={`h-10 px-5 rounded-xl text-[12.5px] font-bold flex items-center gap-2 border transition-all active:scale-95 ${
                        slot.completed
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                          : 'bg-white/10 hover:bg-emerald-500/20 border-white/20 text-white'
                      }`}
                    >
                      <motion.span
                        key={slot.completed ? 'live-done' : 'live-pending'}
                        initial={{ scale: 0.7 }}
                        animate={{ scale: [0.7, 1.24, 1] }}
                        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        className="inline-flex items-center"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </motion.span>
                      <span>{slot.completed ? 'Slot Completed' : 'Mark Slot Done'}</span>
                    </button>
                  </div>

                  {/* Elapsed Bar + Countdown */}
                  <div className="rounded-2xl bg-slate-950/30 border border-white/12 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-[11.5px] font-mono tabular-nums">
                      <span className="text-white/75 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Elapsed: {elapsedPct}%</span>
                      </span>
                      <span className="text-sky-300 font-bold">
                        {remM}m {String(remS).padStart(2, '0')}s remaining
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-sky-400 to-indigo-400 transition-all duration-700"
                        style={{ width: `${Math.max(4, elapsedPct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Lower Pair: Mindset Fuel + Today's Daily Schedule Stream */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {(() => {
                const q = MINDSET_QUOTES[quoteIdx % MINDSET_QUOTES.length];
                return (
                  <div className="lg:col-span-4 rounded-2xl bg-slate-950/28 backdrop-blur-xl border border-white/15 p-4 flex flex-col justify-between gap-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>MINDSET FUEL</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuoteIdx((i) => i + 1)}
                        title="Next quote"
                        className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-white"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="font-display text-[14px] italic text-white/90 leading-relaxed">
                      &ldquo;{q.quote}&rdquo;
                    </p>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-white/60">— {q.author}</span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[9.5px] font-bold">
                        {q.tag}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex items-center gap-1.5 text-[11px] text-white/70">
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      <span>Daily Focus Streak: {store.streakDays || 1} Days</span>
                    </div>
                  </div>
                );
              })()}

              <div className="lg:col-span-8 rounded-2xl bg-slate-950/28 backdrop-blur-xl border border-white/15 p-4 space-y-3 overflow-hidden">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[13.5px] font-bold text-white flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-sky-300" />
                    <span>TODAY&apos;S DAILY SCHEDULE STREAM ({todaySchedule.length} SLOTS)</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDay(todayDayName);
                      setView('day');
                    }}
                    className="text-[11.5px] font-semibold text-sky-300 hover:underline"
                  >
                    Detailed Day Plan →
                  </button>
                </div>

                <div className="flex gap-2.5 overflow-x-auto soundbeats-scroll pb-1">
                  {todaySchedule.map((sl) => {
                    const sMin = timeToMinutes(sl.startTime);
                    const eMin = sMin + getTaskDurationMinutes(sl.startTime, sl.endTime);
                    const status =
                      nowTotalMinutes >= eMin ? 'Passed' : nowTotalMinutes >= sMin ? 'Active' : 'Upcoming';
                    const cat = getCategoryMeta(sl.category);
                    const useBlueGlass = transparentSlots && !sl.isFreeTime;
                    return (
                      <div
                        key={sl.id}
                        onClick={() => setEditingTask(sl)}
                        style={{
                          backgroundColor:
                            status === 'Active'
                              ? 'rgba(16, 185, 129, 0.16)'
                              : useBlueGlass
                              ? BLUE_GLASS_SLOT_BG
                              : undefined,
                          borderColor:
                            status === 'Active'
                              ? 'rgba(52, 211, 153, 0.5)'
                              : useBlueGlass
                              ? BLUE_GLASS_SLOT_BORDER
                              : undefined,
                        }}
                        className={`min-w-[180px] rounded-xl border backdrop-blur-md p-3 cursor-pointer shrink-0 space-y-1.5 ${
                          status === 'Active'
                            ? 'bg-emerald-500/15 border-emerald-400/50'
                            : 'bg-white/[0.04] border-white/10 opacity-85 hover:opacity-100'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className="text-white/65">{formatTime12h(sl.startTime)}</span>
                          <span className={status === 'Active' ? 'text-emerald-300 font-bold' : 'text-white/45'}>
                            {status}
                          </span>
                        </div>
                        <div className="text-[12.5px] font-bold text-white truncate">{sl.title}</div>
                        <div
                          className="text-[10px] font-semibold"
                          style={{ color: useBlueGlass ? '#7dd3fc' : cat.color }}
                        >
                          ● {cat.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            VIEW 6: TABLE VIEW
           ================================================================ */}
        {view === 'table' && (
          <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
            {/* Search & Filters Bar */}
            <div className="rounded-2xl bg-white/[0.03] backdrop-blur-sm border border-white/18 p-3 flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-white/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Search classes, teachers, subjects..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-white/[0.06] border border-white/15 text-[12px] text-white outline-none focus:border-sky-300"
                />
              </div>

              <select
                value={tableDayFilter}
                onChange={(e) => setTableDayFilter(e.target.value as 'all' | DayOfWeekName)}
                className="h-9 px-3 rounded-xl bg-slate-950/35 backdrop-blur-sm border border-white/18 text-[12px] text-white"
              >
                <option value="all">All Days (24×7)</option>
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                value={tableCatFilter}
                onChange={(e) => setTableCatFilter(e.target.value as 'all' | StudyCategoryId)}
                className="h-9 px-3 rounded-xl bg-slate-950/35 backdrop-blur-sm border border-white/18 text-[12px] text-white"
              >
                <option value="all">All Categories</option>
                {STUDY_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setTableLargeRows((v) => !v)}
                className={`h-9 px-3 rounded-xl border text-[11.5px] font-semibold transition-colors ${
                  tableLargeRows
                    ? 'bg-sky-400/20 border-sky-300/45 text-sky-100'
                    : 'bg-white/8 border-white/15 text-white/80'
                }`}
              >
                {tableLargeRows ? 'Large Rows' : 'Compact Rows'}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-4 rounded-xl bg-indigo-500/85 hover:bg-indigo-400 text-white text-[12px] font-bold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Timetable</span>
              </button>
            </div>

            {/* Transparent Glass Data Table with Small Frost Blur */}
            <div className="flex-1 min-h-0 rounded-2xl bg-transparent backdrop-blur-sm border border-white/18 overflow-auto soundbeats-scroll">
              <table className={`w-full text-left border-collapse ${tableLargeRows ? 'text-[13px]' : 'text-[12px]'}`}>
                <thead className="sticky top-0 bg-slate-950/22 backdrop-blur-sm z-10 border-b border-white/18">
                  <tr className="text-[10.5px] uppercase tracking-wider text-white/75">
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-3.5">Day</th>
                    <th className="py-3.5 px-3.5">Time Window</th>
                    <th className="py-3.5 px-3.5">Subject / Activity</th>
                    <th className="py-3.5 px-3.5">Category</th>
                    <th className="py-3.5 px-3.5">Duration</th>
                    <th className="py-3.5 px-3.5">Notes &amp; Mentor</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {tableRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-white/65">
                        No matching 24×7 timetable slots found.
                      </td>
                    </tr>
                  ) : (
                    tableRows.map((slot) => {
                      const cat = getCategoryMeta(slot.isFreeTime ? 'free-time' : slot.category);
                      const durMin = getTaskDurationMinutes(slot.startTime, slot.endTime);
                      const useBlueGlass = transparentSlots && !slot.isFreeTime;
                      const cellPad = tableLargeRows ? 'py-4' : 'py-2.5';
                      return (
                        <tr
                          key={slot.id}
                          style={
                            recentBurstTaskId === slot.id
                              ? {
                                  backgroundColor: 'rgba(251, 191, 36, 0.22)',
                                  boxShadow: 'inset 0 0 24px rgba(251, 191, 36, 0.32)',
                                }
                              : useBlueGlass
                              ? { backgroundColor: 'rgba(56, 189, 248, 0.05)' }
                              : undefined
                          }
                          className={`transition-all duration-300 ${
                            slot.isFreeTime
                              ? 'bg-white/90 text-slate-950'
                              : 'hover:bg-sky-400/12 text-white'
                          }`}
                        >
                          <td className={`${cellPad} px-4`}>
                            <button
                              type="button"
                              onClick={() => handleToggleSlotComplete(slot.id)}
                              className="transition-transform active:scale-90"
                            >
                              <AnimatedTaskCheckmark
                                completed={slot.completed}
                                justBurst={recentBurstTaskId === slot.id}
                                sizeClass="w-4.5 h-4.5"
                                incompleteClass={slot.isFreeTime ? 'text-slate-400' : 'text-white/55 hover:text-amber-300'}
                                completedClass="text-amber-300"
                              />
                            </button>
                          </td>
                          <td
                            className={`${cellPad} px-3.5 font-semibold ${
                              slot.isFreeTime ? 'text-slate-800' : 'text-sky-200'
                            }`}
                          >
                            {slot.dayOfWeek || getDayOfWeekFromDateStr(slot.dateStr)}
                          </td>
                          <td className={`${cellPad} px-3.5 font-mono text-[11.5px] whitespace-nowrap tabular-nums`}>
                            {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                          </td>
                          <td className={`${cellPad} px-3.5 font-bold ${slot.completed ? 'line-through opacity-55' : ''}`}>
                            <span className="mr-1.5" aria-hidden="true">
                              {getWorkEmoji(slot.category, slot.title)}
                            </span>
                            {slot.title}
                          </td>
                          <td className={`${cellPad} px-3.5`}>
                            <span
                              className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase whitespace-nowrap"
                              style={{
                                backgroundColor: slot.isFreeTime
                                  ? '#e2e8f0'
                                  : useBlueGlass
                                  ? 'rgba(56, 189, 248, 0.16)'
                                  : `${cat.color}25`,
                                color: slot.isFreeTime
                                  ? '#0f172a'
                                  : useBlueGlass
                                  ? '#bae6fd'
                                  : cat.color,
                              }}
                            >
                              {cat.label}
                            </span>
                          </td>
                          <td className={`${cellPad} px-3.5 font-mono whitespace-nowrap tabular-nums`}>
                            {(durMin / 60).toFixed(durMin % 60 === 0 ? 0 : 1)} hrs
                          </td>
                          <td className={`${cellPad} px-3.5 text-[11.5px] opacity-80 max-w-[260px] truncate`}>
                            {slot.teacher ? `${slot.teacher} · ` : ''}
                            {slot.notes || cat.label}
                          </td>
                          <td className={`${cellPad} px-4 text-right`}>
                            <button
                              type="button"
                              onClick={() => setEditingTask(slot)}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 ${
                                slot.isFreeTime
                                  ? 'border-slate-300 hover:bg-slate-100 text-slate-900'
                                  : 'border-white/18 bg-white/[0.06] hover:bg-white/15 text-white'
                              }`}
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================
            VIEWS 7, 8, 9, 10: MARKS, RANK, CHARTS, POSTER
           ================================================================ */}
        {(view === 'marks' || view === 'rank' || view === 'charts' || view === 'poster') && (
          <StudyAnalyticsViews
            activeTab={view}
            store={store}
            plannerTheme={plannerTheme}
            sketchMode={sketchMode}
            onUpdateStore={onUpdateStore}
            onShowToast={onShowToast}
            onSelectSlotToEdit={(t) => setEditingTask(t)}
          />
        )}
      </div>

      {/* Edit / Create 24x7 Schedule Slot Modal */}
      {(editingTask || creatingSlot) && (
        <StudyEditSlotModal
          task={editingTask}
          subjects={store.subjects}
          referenceDateStr={viewedRefDateStr || selectedDate || todayStr}
          onClose={() => {
            setEditingTask(null);
            setCreatingSlot(false);
          }}
          onSave={handleSaveSlot}
          onSaveMany={handleSaveMultipleSlots}
          onDelete={handleDeleteSlot}
        />
      )}

      {/* Subjects, Profile & Notifications Manager Modal */}
      {subjectsModalOpen && (
        <div
          className="fixed inset-0 z-[90] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSubjectsModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[88vh] rounded-3xl bg-slate-950 border border-white/20 p-5 flex flex-col gap-4 text-white overflow-y-auto soundbeats-scroll"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold">Subjects, Study Profile &amp; Alerts</h3>
                <p className="text-[11px] text-white/55">Manage subjects tracked in Pomodoro &amp; enable desktop notifications</p>
              </div>
              <button type="button" onClick={() => setSubjectsModalOpen(false)} className="text-white/60 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Study Profile Quick Edit */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={store.profile.goal}
                onChange={(e) =>
                  onUpdateStore((prev) => ({ ...prev, profile: { ...prev.profile, goal: e.target.value } }))
                }
                placeholder="Target Exam / Goal (e.g., Bio Stream 2026)"
                className="h-9 px-3 rounded-xl bg-white/8 border border-white/15 text-[12px]"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onRequestNotifPermission}
                  className="flex-1 h-9 px-3 rounded-xl bg-emerald-400 text-emerald-950 text-[11.5px] font-bold flex items-center justify-center gap-1.5"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>{notifPermission === 'granted' ? 'Alerts Enabled' : 'Enable Desktop Alerts'}</span>
                </button>
                <button
                  type="button"
                  onClick={onSendTestNotification}
                  className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/18 text-[11.5px] font-semibold"
                >
                  Test
                </button>
              </div>
            </div>

            {/* Add Subject */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newSubName.trim()) return;
                onUpdateStore((prev) => ({
                  ...prev,
                  subjects: [
                    ...prev.subjects,
                    {
                      id: `sub-${Date.now()}`,
                      name: newSubName.trim(),
                      color: newSubColor,
                      weeklyTargetHours: Math.max(1, newSubTarget),
                      loggedMinutes: 0,
                      totalTopics: 12,
                      completedTopics: 0,
                    },
                  ],
                }));
                setNewSubName('');
                onShowToast(`Added subject "${newSubName.trim()}"`);
              }}
              className="flex flex-wrap gap-2"
            >
              <input
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="Add new subject..."
                className="flex-1 h-9 px-3 rounded-xl bg-white/8 border border-white/15 text-[12px]"
              />
              <input
                type="color"
                value={newSubColor}
                onChange={(e) => setNewSubColor(e.target.value)}
                className="w-9 h-9 rounded-xl bg-transparent border border-white/15 cursor-pointer"
              />
              <input
                type="number"
                min={1}
                max={60}
                value={newSubTarget}
                onChange={(e) => setNewSubTarget(Number(e.target.value) || 8)}
                className="w-16 h-9 px-2 rounded-xl bg-white/8 border border-white/15 font-mono text-[12px]"
              />
              <button type="submit" className="h-9 px-4 rounded-xl bg-indigo-500 text-white text-[12px] font-bold">
                + Subject
              </button>
            </form>

            {/* Subject List */}
            <div className="space-y-2 max-h-56 overflow-y-auto soundbeats-scroll">
              {store.subjects.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl bg-white/[0.05] border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                    <span className="font-semibold text-[12.5px] truncate">{s.name}</span>
                    <span className="text-[11px] font-mono text-white/55">
                      {(s.loggedMinutes / 60).toFixed(1)}h / {s.weeklyTargetHours}h
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSubjectsModalOpen(false);
                        onLaunchPomodoroForSubject(s.id);
                      }}
                      className="px-2 py-1 rounded-lg bg-emerald-400/20 text-emerald-200 text-[10.5px] font-semibold"
                    >
                      Focus
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateStore((prev) => ({
                          ...prev,
                          subjects: prev.subjects.filter((x) => x.id !== s.id),
                        }))
                      }
                      className="p-1 text-white/45 hover:text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-white/12 flex items-center justify-between">
              <button
                type="button"
                onClick={handleLoadSample24x7}
                className="px-3.5 h-9 rounded-xl bg-emerald-400/20 hover:bg-emerald-400/35 border border-emerald-300/40 text-emerald-200 text-[11.5px] font-bold"
              >
                Load 24×7 Template
              </button>
              <button
                type="button"
                onClick={() => setSubjectsModalOpen(false)}
                className="px-4 h-9 rounded-xl bg-white/12 text-[12px] font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gemini Weekly Planner Multi-Turn AI Chatbot Drawer */}
      <AnimatePresence>
        {chatBotOpen && (
          <StudyPlannerChatDrawer
            store={store}
            viewedRefDateStr={viewedRefDateStr}
            viewedWeekRangeLabel={viewedWeekRangeLabel}
            onApplyStore={(nextStore) => onUpdateStore(nextStore)}
            onNavigateWeek={(target) => {
              if (target === 'prev') setViewedWeekOffset((o) => o - 1);
              else if (target === 'next') setViewedWeekOffset((o) => o + 1);
              else setViewedWeekOffset(0);
            }}
            onShowToast={onShowToast}
            onClose={() => setChatBotOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
