import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  BarChart3,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  List,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  DAYS_OF_WEEK,
  STUDY_CATEGORIES,
  type DayOfWeekName,
  type StudyCategoryId,
  type StudyStore,
  type StudyTask,
} from '../data/studyTypes';
import {
  DayMagicalLogo,
  ZEN_DAY_THEMES,
  getDayTheme,
  getTodayDayOfWeek,
  hexToRgba,
  type ZenMagicConfig,
} from '../data/zenMagicData';
import { WeeklyRingMap } from './WeeklyRingMap';
import { StudyGameSkillsBoard } from './StudyGameSkillsBoard';
import { getMergedMapTasks, syncTasksToArchive } from '../data/mapHistoryArchive';
import type { MochiCreatureState } from '../data/mochiCreatureData';
import { downloadZenRingSingleFileHtml } from '../utils/notchCompanionDownload';

interface ZenWeeklySuiteProps {
  store: StudyStore;
  onUpdateStore: React.Dispatch<React.SetStateAction<StudyStore>>;
  viewedWeekTasks: StudyTask[];
  viewedWeekOffset: number;
  viewedWeekRangeLabel: string;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onTodayWeek: () => void;
  zenConfig: ZenMagicConfig;
  onChangeZenConfig?: (patch: Partial<ZenMagicConfig>) => void;
  onOpenFullZenRing?: () => void;
  onShowToast: (msg: string) => void;
  forcedTab?: ZenSuiteTab;
  hideHeader?: boolean;
  hideTabBar?: boolean;
  onSelectDayForRing?: (d: DayOfWeekName) => void;
  onMochiChange?: (state: MochiCreatureState) => void;
  onOpenMochiStudio?: () => void;
}

export type ZenSuiteTab = 'map' | 'list' | 'analytics' | 'monthly' | 'skills';

function getCatColor(cat?: StudyCategoryId): string {
  const found = STUDY_CATEGORIES.find((c) => c.id === cat);
  return found?.color || '#34d399';
}

function getCatLabel(cat?: StudyCategoryId): string {
  const found = STUDY_CATEGORIES.find((c) => c.id === cat);
  return found?.label || 'Focus';
}

/** Reusable Animated Zen Donut Ring */
const ZenDonutRing: React.FC<{
  pct: number;
  color: string;
  label: string;
  sublabel: string;
  size?: number;
}> = ({ pct, color, label, sublabel, size = 122 }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const r = 44;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - clamped / 100);
  return (
    <div className="flex flex-col items-center gap-2 p-3 rounded-3xl bg-white/[0.04] backdrop-blur-xl border border-white/10">
      <div style={{ width: size, height: size }} className="relative flex items-center justify-center">
        <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
          <circle cx="55" cy="55" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
          <motion.circle
            cx="55"
            cy="55"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeDasharray={circ}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            style={{ filter: `drop-shadow(0 0 8px ${hexToRgba(color, 0.65)})` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[20px] font-semibold tabular-nums text-white">{clamped}%</span>
        </div>
      </div>
      <div className="text-center leading-tight">
        <div className="text-[12px] font-semibold text-white">{label}</div>
        <div className="text-[10px] text-white/55">{sublabel}</div>
      </div>
    </div>
  );
};

export const ZenWeeklySuite: React.FC<ZenWeeklySuiteProps> = ({
  store,
  onUpdateStore,
  viewedWeekTasks,
  viewedWeekOffset,
  viewedWeekRangeLabel,
  onPrevWeek,
  onNextWeek,
  onTodayWeek,
  zenConfig,
  onChangeZenConfig,
  onOpenFullZenRing,
  onShowToast,
  forcedTab,
  hideHeader = false,
  hideTabBar = false,
  onSelectDayForRing,
  onMochiChange,
  onOpenMochiStudio,
}) => {
  const [internalTab, setInternalTab] = useState<ZenSuiteTab>('map');
  const tab = forcedTab ?? internalTab;
  const setTab = (next: ZenSuiteTab) => setInternalTab(next);
  const [selectedDay, setSelectedDay] = useState<DayOfWeekName>(getTodayDayOfWeek());
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [selectedMonthDay, setSelectedMonthDay] = useState<number>(() => new Date().getDate());

  const dayTheme = getDayTheme(selectedDay);
  const activeColor = zenConfig.useSevenDayColors
    ? zenConfig.dayColors[selectedDay] || dayTheme.defaultColor
    : '#34d399';

  const toggleTask = (id: string) => {
    onUpdateStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    }));
  };

  // Tasks for selected day in Vertical Dotted List View
  const dayListTasks = useMemo(() => {
    return viewedWeekTasks
      .filter((t) => t.dayOfWeek === selectedDay && t.category !== 'sleep' && !t.isFreeTime)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [viewedWeekTasks, selectedDay]);

  // 3-Subject Mark Analyze (Bio, Chem, Phys)
  const subjectMarks = useMemo(() => {
    const marks = store.marks || [];
    const calc = (cat: StudyCategoryId, name: string, color: string) => {
      const list = marks.filter(
        (m) => m.category === cat || (m.subjectId || '').toLowerCase().includes(name.slice(0, 4).toLowerCase())
      );
      if (list.length === 0) return { name, color, pct: 0, count: 0 };
      const avg =
        list.reduce((sum, m) => sum + (m.scored / Math.max(1, m.maxScore)) * 100, 0) / list.length;
      return { name, color, pct: Math.round(avg), count: list.length };
    };
    return [
      calc('biology', 'Biology', '#34d399'),
      calc('chemistry', 'Chemistry', '#fbbf24'),
      calc('physics', 'Physics', '#38bdf8'),
    ];
  }, [store.marks]);

  // Rank Analyst (percentile estimate from average score)
  const rankAnalyst = useMemo(() => {
    const marks = store.marks || [];
    if (marks.length === 0) return { pct: 0, avg: 0, estRank: 'No exams yet' };
    const avg =
      marks.reduce((sum, m) => sum + (m.scored / Math.max(1, m.maxScore)) * 100, 0) / marks.length;
    const pct = Math.min(99, Math.max(5, Math.round(avg * 0.98 + 2)));
    const estRank =
      avg >= 85 ? 'Top Tier · S-Rank' : avg >= 70 ? 'Strong · A-Rank' : avg >= 55 ? 'Rising · B-Rank' : 'Focus · C-Rank';
    return { pct, avg: Math.round(avg), estRank };
  }, [store.marks]);

  // Mistaken Works Analyze (incomplete tasks + weak exam marks < 65%)
  const mistakenStats = useMemo(() => {
    const studyTasks = viewedWeekTasks.filter((t) => t.category !== 'sleep' && !t.isFreeTime);
    const incomplete = studyTasks.filter((t) => !t.completed);
    const weakExams = (store.marks || []).filter((m) => (m.scored / Math.max(1, m.maxScore)) * 100 < 65);
    const mistakeRate =
      studyTasks.length > 0 ? Math.round((incomplete.length / studyTasks.length) * 100) : 0;
    return { incomplete, weakExams, mistakeRate, totalTasks: studyTasks.length };
  }, [viewedWeekTasks, store.marks]);

  // Weekly Subject Distribution Donut Rings (color-tagged per subject)
  const weeklySubjectDist = useMemo(() => {
    const studyTasks = viewedWeekTasks.filter((t) => t.category !== 'sleep' && !t.isFreeTime);
    const total = Math.max(1, studyTasks.length);
    const cats: StudyCategoryId[] = ['biology', 'chemistry', 'physics', 'mcq', 'recall', 'self-study'];
    return cats.map((cat) => {
      const items = studyTasks.filter((t) => t.category === cat);
      const done = items.filter((t) => t.completed).length;
      return {
        cat,
        label: getCatLabel(cat),
        color: getCatColor(cat),
        count: items.length,
        done,
        sharePct: Math.round((items.length / total) * 100),
      };
    });
  }, [viewedWeekTasks]);

  // Permanently archive live tasks so monthly & weekly maps keep all past data
  useEffect(() => {
    syncTasksToArchive(store.tasks || []);
  }, [store.tasks]);

  // Monthly Ring Mosaic data (merged with permanent archive so data is never removed)
  const monthData = useMemo(() => {
    const mergedTasks = getMergedMapTasks(store.tasks || []);
    const { year, month } = monthCursor;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Mon=0
    const label = new Date(year, month, 1).toLocaleDateString([], { month: 'long', year: 'numeric' });
    const cells = Array.from({ length: daysInMonth }, (_, idx) => {
      const dayNum = idx + 1;
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      const tasks = mergedTasks.filter(
        (t) => t.dateStr === iso && t.category !== 'sleep' && !t.isFreeTime && !t.inboxUnscheduled
      );
      const done = tasks.filter((t) => t.completed).length;
      const pct = tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0;
      const color = tasks[0] ? getCatColor(tasks[0].category) : 'rgba(255,255,255,0.22)';
      return { dayNum, iso, tasks, done, pct, color };
    });
    return { label, firstWeekday, cells };
  }, [monthCursor, store.tasks]);

  const activeMonthCell = monthData.cells.find((c) => c.dayNum === selectedMonthDay) || monthData.cells[0];

  const handleDownloadZenHtml = () => {
    downloadZenRingSingleFileHtml(
      viewedWeekTasks
        .filter((t) => t.category !== 'sleep' && !t.isFreeTime)
        .slice(0, 12)
        .map((t) => ({
          id: t.id,
          title: t.title,
          startTime: t.startTime,
          durationMin: 30,
          completed: t.completed,
        }))
    );
    onShowToast('Downloaded standalone Japanese Zen App (.html)');
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-4 pr-1 pb-5">
      {/* Japanese Zen Header Bar + Prev/Next Week + Download HTML */}
      {!hideHeader && (
      <div className="rounded-3xl bg-white/[0.04] backdrop-blur-2xl border border-white/15 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="w-9 h-9 rounded-full flex items-center justify-center font-serif text-[20px] text-white shrink-0"
            style={{
              backgroundColor: hexToRgba(zenConfig.samuraiMode ? '#fb7185' : activeColor, 0.22),
              boxShadow: `0 0 18px ${hexToRgba(zenConfig.samuraiMode ? '#fb7185' : activeColor, 0.45)}`,
            }}
          >
            禅
          </span>
          <div>
            <div className="text-[14.5px] font-semibold text-white">
              {zenConfig.samuraiMode ? 'Samurai Zen Weekly Planner' : 'Zen Weekly Planner'}
            </div>
            <div className="text-[10.5px] text-white/60">
              {viewedWeekRangeLabel} · {viewedWeekOffset === 0 ? 'Current Week' : `${viewedWeekOffset > 0 ? '+' : ''}${viewedWeekOffset}w`}
            </div>
          </div>
        </div>

        {/* Prev / Today / Next Week Navigation */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPrevWeek}
            title="Previous Week"
            className="px-2.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-white text-[11px] font-medium flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Prev
          </button>
          <button
            type="button"
            onClick={onTodayWeek}
            className="px-3 py-1.5 rounded-full bg-white/[0.1] hover:bg-white/[0.18] text-emerald-200 text-[11px] font-semibold cursor-pointer"
          >
            This Week
          </button>
          <button
            type="button"
            onClick={onNextWeek}
            title="Next Week"
            className="px-2.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-white text-[11px] font-medium flex items-center gap-1 cursor-pointer"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleDownloadZenHtml}
            className="px-3 py-1.5 rounded-full bg-white/[0.09] hover:bg-white/[0.18] text-white text-[11px] font-medium flex items-center gap-1.5 cursor-pointer"
            title="Download standalone offline Zen App (.html)"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Zen .html</span>
          </button>
          {onOpenFullZenRing && (
            <button
              type="button"
              onClick={onOpenFullZenRing}
              className="px-3 py-1.5 rounded-full bg-emerald-400/24 hover:bg-emerald-400/35 text-emerald-100 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Full Ring</span>
            </button>
          )}
        </div>
      </div>
      )}

      {/* Sub-view Switcher: Map · List View · Analytics Rings · Monthly Rings */}
      {!hideTabBar && (
      <div className="flex flex-wrap items-center gap-1.5 px-1">
        {(
          [
            { id: 'map', label: 'Weekly Ring Map', icon: <Sparkles className="w-3.5 h-3.5" /> },
            { id: 'list', label: 'Vertical Dot List', icon: <List className="w-3.5 h-3.5" /> },
            { id: 'analytics', label: 'Donut Analytics', icon: <BarChart3 className="w-3.5 h-3.5" /> },
            { id: 'monthly', label: 'Monthly Rings', icon: <Calendar className="w-3.5 h-3.5" /> },
            { id: 'skills', label: 'Skills Board (Lv 50)', icon: <Trophy className="w-3.5 h-3.5 text-amber-300" /> },
          ] as Array<{ id: ZenSuiteTab; label: string; icon: React.ReactNode }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              tab === item.id
                ? 'bg-white/20 text-white shadow-[0_0_18px_rgba(52,211,153,0.28)]'
                : 'bg-white/[0.05] text-white/60 hover:text-white hover:bg-white/[0.1]'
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
            className="px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer bg-emerald-400/16 text-emerald-100 hover:bg-emerald-400/28 border border-emerald-300/30"
            title="Open Mochi Studio (360°)"
          >
            <span className="w-2 h-2 rounded-full bg-gradient-to-br from-emerald-300 to-sky-300 shrink-0" />
            <span>Mochi</span>
          </button>
        )}
      </div>
      )}

      <AnimatePresence mode="wait">
        {tab === 'map' && (
          <motion.div
            key="suite-map"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <WeeklyRingMap
              store={store}
              zenConfig={zenConfig}
              onChangeZenConfig={onChangeZenConfig}
              selectedDay={selectedDay}
              weekOffset={viewedWeekOffset}
              weekRangeLabel={viewedWeekRangeLabel}
              weekTasks={viewedWeekTasks}
              onPrevWeek={onPrevWeek}
              onNextWeek={onNextWeek}
              onTodayWeek={onTodayWeek}
              onOpenSkillsBoard={() => setTab('skills')}
              isZenMusicPlaying={zenConfig.ambientSound !== 'off'}
              onToggleZenMusic={
                onChangeZenConfig
                  ? () =>
                      onChangeZenConfig({
                        ambientSound: zenConfig.ambientSound === 'off' ? 'kyoto-garden' : 'off',
                      })
                  : undefined
              }
              onSelectDay={(d) => {
                setSelectedDay(d);
                if (onSelectDayForRing) {
                  onSelectDayForRing(d);
                } else {
                  setTab('list');
                }
              }}
            />
          </motion.div>
        )}

        {tab === 'list' && (
          <motion.div
            key="suite-list"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-3xl bg-white/[0.04] backdrop-blur-2xl border border-white/14 p-5 space-y-5"
          >
            {/* Days mainly shown on TOP as magical emblems */}
            <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2 soundbeats-scroll">
              {ZEN_DAY_THEMES.map((dt) => {
                const c = zenConfig.useSevenDayColors ? zenConfig.dayColors[dt.day] || dt.defaultColor : '#34d399';
                const active = selectedDay === dt.day;
                const count = viewedWeekTasks.filter(
                  (t) => t.dayOfWeek === dt.day && t.category !== 'sleep' && !t.isFreeTime
                ).length;
                return (
                  <button
                    key={dt.day}
                    type="button"
                    onClick={() => setSelectedDay(dt.day)}
                    style={
                      active
                        ? {
                            backgroundColor: hexToRgba(c, 0.22),
                            borderColor: hexToRgba(c, 0.7),
                            boxShadow: `0 0 18px ${hexToRgba(c, 0.35)}`,
                          }
                        : undefined
                    }
                    className={`flex-1 min-w-[92px] py-2.5 px-2 rounded-2xl border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                      active ? 'text-white' : 'bg-white/[0.03] border-white/10 text-white/60 hover:bg-white/[0.08]'
                    }`}
                  >
                    <DayMagicalLogo day={dt.day} color={c} size={22} />
                    <span className="text-[11px] font-bold tracking-wider">{dt.short}</span>
                    <span className="text-[9.5px] opacity-70 tabular-nums">{count} tasks</span>
                  </button>
                );
              })}
            </div>

            {/* Vertical Dotted-Line Ring Timeline with color-tagged tasks */}
            <div className="relative pl-8 space-y-4">
              {dayListTasks.length === 0 ? (
                <div className="text-[12px] text-white/50 py-6">
                  No tasks scheduled on {selectedDay} yet for this week.
                </div>
              ) : (
                <>
                  {/* Continuous vertical dotted line connecting all task rings */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[13px] top-3 bottom-3 w-[2px] border-l-2 border-dotted"
                    style={{ borderColor: hexToRgba(activeColor, 0.55) }}
                  />
                  {dayListTasks.map((task, idx) => {
                    const catColor = getCatColor(task.category);
                    return (
                      <motion.button
                        key={task.id}
                        type="button"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.04 }}
                        onClick={() => toggleTask(task.id)}
                        className="relative w-full text-left flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 transition-colors cursor-pointer"
                      >
                        {/* Vertical Ring Node */}
                        <span
                          className="absolute -left-[28px] w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all"
                          style={{
                            borderColor: catColor,
                            backgroundColor: task.completed ? catColor : 'rgba(6,16,24,0.9)',
                            boxShadow: `0 0 12px ${hexToRgba(catColor, 0.6)}`,
                          }}
                        >
                          {task.completed && <Check className="w-3 h-3 text-slate-950 stroke-[3]" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-[13px] font-medium ${
                                task.completed ? 'line-through text-white/45' : 'text-white'
                              }`}
                            >
                              {task.title}
                            </span>
                            {/* Color tag pill */}
                            <span
                              className="px-2 py-0.5 rounded-full text-[9.5px] font-semibold"
                              style={{
                                backgroundColor: hexToRgba(catColor, 0.2),
                                color: catColor,
                              }}
                            >
                              {getCatLabel(task.category)}
                            </span>
                          </div>
                          <div className="text-[10.5px] text-white/55 tabular-nums mt-0.5">
                            {task.startTime} – {task.endTime}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </>
              )}
            </div>
          </motion.div>
        )}

        {tab === 'analytics' && (
          <motion.div
            key="suite-analytics"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* 3-Subject Mark Analyze + Rank Analyst + Mistaken Works Analyze */}
            <div className="rounded-3xl bg-white/[0.04] backdrop-blur-2xl border border-white/14 p-5 space-y-4">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-white">
                <Trophy className="w-4 h-4 text-amber-300" />
                <span>3-Subject Mark Rings · Rank Analyst · Mistaken Works</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {subjectMarks.map((sm) => (
                  <ZenDonutRing
                    key={sm.name}
                    pct={sm.pct}
                    color={sm.color}
                    label={sm.name}
                    sublabel={`${sm.count} exams avg`}
                  />
                ))}
                <ZenDonutRing
                  pct={rankAnalyst.pct}
                  color="#a78bfa"
                  label="Rank Analyst"
                  sublabel={rankAnalyst.estRank}
                />
                <ZenDonutRing
                  pct={mistakenStats.mistakeRate}
                  color="#fb7185"
                  label="Mistaken Works"
                  sublabel={`${mistakenStats.incomplete.length} open · ${mistakenStats.weakExams.length} weak`}
                />
              </div>

              {mistakenStats.incomplete.length > 0 && (
                <div className="rounded-2xl bg-rose-500/[0.08] border border-rose-300/25 p-3 space-y-1.5">
                  <div className="text-[11px] font-semibold text-rose-200 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Missed / Incomplete Works to Revisit ({mistakenStats.incomplete.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {mistakenStats.incomplete.slice(0, 8).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => toggleTask(t.id)}
                        className="px-2.5 py-1 rounded-full bg-white/[0.08] hover:bg-emerald-400/25 text-[10.5px] text-white/85 flex items-center gap-1 cursor-pointer"
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: getCatColor(t.category) }}
                        />
                        {t.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Weekly Subject Analyze Donut Rings */}
            <div className="rounded-3xl bg-white/[0.04] backdrop-blur-2xl border border-white/14 p-5 space-y-4">
              <div className="text-[14px] font-semibold text-white">
                Weekly Subject Distribution (Color-Tagged Donut Rings)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {weeklySubjectDist.map((s) => (
                  <ZenDonutRing
                    key={s.cat}
                    pct={s.sharePct}
                    color={s.color}
                    label={s.label.split(' ')[0]}
                    sublabel={`${s.done}/${s.count} done`}
                    size={104}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {tab === 'monthly' && (
          <motion.div
            key="suite-monthly"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-3xl bg-white/[0.04] backdrop-blur-2xl border border-white/14 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="text-[15px] font-semibold text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-300" />
                Zen Monthly Rings · {monthData.label}
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setMonthCursor((prev) =>
                      prev.month === 0
                        ? { year: prev.year - 1, month: 11 }
                        : { year: prev.year, month: prev.month - 1 }
                    )
                  }
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMonthCursor((prev) =>
                      prev.month === 11
                        ? { year: prev.year + 1, month: 0 }
                        : { year: prev.year, month: prev.month + 1 }
                    )
                  }
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Interconnected Alive 30/31-Ring Constellation Map */}
            {(() => {
              const cols = 6;
              const spacingX = 112;
              const spacingY = 94;
              const padX = 56;
              const padY = 54;
              const total = monthData.cells.length;
              const rows = Math.ceil(total / cols);
              const vbW = padX * 2 + (cols - 1) * spacingX;
              const vbH = padY * 2 + (rows - 1) * spacingY;
              const todayIsoNow = new Date().toISOString().slice(0, 10);

              const activeDays = monthData.cells.filter((c) => c.tasks.length > 0).length;
              const totalTasksMonth = monthData.cells.reduce((acc, c) => acc + c.tasks.length, 0);
              const doneTasksMonth = monthData.cells.reduce((acc, c) => acc + c.done, 0);

              const pts = monthData.cells.map((cell, i) => {
                const row = Math.floor(i / cols);
                const colInRow = i % cols;
                const col = row % 2 === 0 ? colInRow : cols - 1 - colInRow;
                return {
                  cell,
                  x: padX + col * spacingX,
                  y: padY + row * spacingY,
                };
              });

              return (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/75 px-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/10 px-2.5 py-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {activeDays} active days
                    </span>
                    <span className="rounded-full bg-white/[0.06] border border-white/10 px-2.5 py-1">
                      {doneTasksMonth}/{totalTasksMonth} completed
                    </span>
                    <span className="rounded-full bg-white/[0.06] border border-white/10 px-2.5 py-1">
                      {totalTasksMonth > 0 ? Math.round((doneTasksMonth / totalTasksMonth) * 100) : 0}% momentum
                    </span>
                  </div>

                  <div className="w-full overflow-x-auto soundbeats-scroll">
                    <svg
                      viewBox={`0 0 ${vbW} ${vbH}`}
                      className="w-full min-w-[620px] h-auto select-none"
                      role="img"
                      aria-label="Interconnected Monthly 30-Ring Map"
                    >
                      <defs>
                        <filter id="monthNodeGlow" x="-60%" y="-60%" width="220%" height="220%">
                          <feGaussianBlur stdDeviation="4" result="blur" />
                          <feMerge>
                            <feMergeNode in="blur" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                      </defs>

                      {/* Curved animated glowing bridges connecting Day 1 → 2 → ... → 30/31 */}
                      {pts.slice(0, -1).map((p, i) => {
                        const next = pts[i + 1];
                        const sameRow = Math.abs(p.y - next.y) < 4;
                        const mx = (p.x + next.x) / 2;
                        const my = (p.y + next.y) / 2;
                        const curveY = sameRow ? (i % 2 === 0 ? my - 22 : my + 22) : my;
                        const curveX = sameRow ? mx : next.x + (p.x > padX ? 46 : -46);
                        const d = `M ${p.x} ${p.y} Q ${curveX} ${curveY} ${next.x} ${next.y}`;
                        const activeBridge = p.cell.pct > 0 || next.cell.pct > 0;
                        const bridgeColor = activeBridge ? p.cell.color : 'rgba(255,255,255,0.22)';
                        return (
                          <g key={`bridge-${p.cell.iso}`}>
                            <path
                              d={d}
                              fill="none"
                              stroke={bridgeColor}
                              strokeWidth={activeBridge ? 2.6 : 1.4}
                              strokeDasharray={activeBridge ? 'none' : '4 5'}
                              strokeOpacity={activeBridge ? 0.72 : 0.35}
                              style={
                                activeBridge
                                  ? { filter: `drop-shadow(0 0 5px ${hexToRgba(bridgeColor, 0.55)})` }
                                  : undefined
                              }
                            />
                            {activeBridge && (
                              <circle r="3" fill={bridgeColor} opacity="0.92" filter="url(#monthNodeGlow)">
                                <animateMotion
                                  dur={`${2.6 + (i % 4) * 0.45}s`}
                                  repeatCount="indefinite"
                                  path={d}
                                />
                              </circle>
                            )}
                          </g>
                        );
                      })}

                      {/* 30/31 Alive Interactive Day Rings */}
                      {pts.map(({ cell, x, y }, idx) => {
                        const selected = cell.dayNum === selectedMonthDay;
                        const isToday = cell.iso === todayIsoNow;
                        const r = selected ? 25 : 21;
                        const circ = 2 * Math.PI * r;
                        const offset = circ * (1 - cell.pct / 100);
                        const ringColor = cell.tasks.length > 0 ? cell.color : 'rgba(255,255,255,0.28)';
                        const isLive = selected || isToday || cell.pct >= 100;
                        return (
                          <motion.g
                            key={cell.iso}
                            onClick={() => setSelectedMonthDay(cell.dayNum)}
                            whileHover={{ scale: 1.14 }}
                            whileTap={{ scale: 0.94 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                            style={{ transformOrigin: `${x}px ${y}px` }}
                            className="cursor-pointer"
                          >
                            {isLive && (
                              <motion.circle
                                cx={x}
                                cy={y}
                                r={r + 7}
                                fill="none"
                                stroke={selected ? '#ffffff' : isToday ? activeColor : ringColor}
                                strokeWidth={selected || isToday ? 1.5 : 1.1}
                                strokeDasharray={selected || isToday ? '3 4' : 'none'}
                                animate={{
                                  r: [r + 5, r + 11, r + 5],
                                  opacity: [0.65, 0.18, 0.65],
                                }}
                                transition={{
                                  duration: 2.8 + (idx % 3) * 0.4,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                }}
                              />
                            )}
                            <circle
                              cx={x}
                              cy={y}
                              r={r}
                              fill={
                                selected
                                  ? hexToRgba(ringColor, 0.28)
                                  : cell.pct >= 100
                                  ? hexToRgba(ringColor, 0.16)
                                  : 'rgba(7,15,24,0.62)'
                              }
                              stroke="rgba(255,255,255,0.16)"
                              strokeWidth="2.5"
                            />
                            {cell.tasks.length > 0 && (
                              <circle
                                cx={x}
                                cy={y}
                                r={r}
                                fill="none"
                                stroke={ringColor}
                                strokeWidth={selected ? 3.8 : 3}
                                strokeDasharray={circ}
                                strokeDashoffset={offset}
                                strokeLinecap="round"
                                transform={`rotate(-90 ${x} ${y})`}
                                filter="url(#monthNodeGlow)"
                              />
                            )}
                            {cell.pct >= 100 && (
                              <circle
                                cx={x + r - 3}
                                cy={y - r + 3}
                                r="3.4"
                                fill={ringColor}
                                filter="url(#monthNodeGlow)"
                              />
                            )}
                            <text
                              x={x}
                              y={y + 4.5}
                              textAnchor="middle"
                              fill="#ffffff"
                              fontSize={selected ? '13.5' : '12'}
                              fontWeight={selected || isToday ? '700' : '500'}
                            >
                              {cell.dayNum}
                            </text>
                          </motion.g>
                        );
                      })}
                    </svg>
                  </div>
                </div>
              );
            })()}

            {/* Selected month day task list */}
            {activeMonthCell && (
              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2">
                <div className="text-[12px] font-semibold text-white">
                  {activeMonthCell.iso} · {activeMonthCell.done}/{activeMonthCell.tasks.length} tasks done
                </div>
                {activeMonthCell.tasks.length === 0 ? (
                  <div className="text-[11px] text-white/50">No tasks recorded on this date.</div>
                ) : (
                  <div className="space-y-1.5">
                    {activeMonthCell.tasks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => toggleTask(t.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-left cursor-pointer"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: getCatColor(t.category) }}
                        />
                        <span
                          className={`text-[11.5px] flex-1 truncate ${
                            t.completed ? 'line-through text-white/45' : 'text-white'
                          }`}
                        >
                          {t.title}
                        </span>
                        <span className="text-[10px] text-white/50 tabular-nums">{t.startTime}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}

        {tab === 'skills' && (
          <motion.div
            key="suite-skills"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <StudyGameSkillsBoard
              store={store}
              onShowToast={onShowToast}
              onMochiChange={onMochiChange}
              onOpenMochiStudio={onOpenMochiStudio}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
