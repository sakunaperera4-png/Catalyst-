import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, ChevronLeft, ChevronRight, Music, ShieldCheck, Sparkles, Trophy } from 'lucide-react';
import { DAYS_OF_WEEK, type DayOfWeekName, type StudyStore, type StudyTask } from '../data/studyTypes';
import { getArchiveStats, getMergedMapTasks, syncTasksToArchive } from '../data/mapHistoryArchive';
import { GoldenWeekFinishedFx } from './TaskCompletionFx';
import {
  DayMagicalLogo,
  ZEN_DAY_THEMES,
  ZEN_SEVEN_COLOR_SWATCHES,
  getTodayDayOfWeek,
  hexToRgba,
  type ZenMagicConfig,
} from '../data/zenMagicData';

interface WeeklyRingMapProps {
  store: StudyStore;
  zenConfig: ZenMagicConfig;
  onChangeZenConfig?: (patch: Partial<ZenMagicConfig>) => void;
  selectedDay?: DayOfWeekName;
  onSelectDay?: (day: DayOfWeekName) => void;
  compact?: boolean;
  weekOffset?: number;
  weekRangeLabel?: string;
  weekTasks?: StudyTask[];
  onPrevWeek?: () => void;
  onNextWeek?: () => void;
  onTodayWeek?: () => void;
  onToggleZenMusic?: () => void;
  isZenMusicPlaying?: boolean;
  onOpenSkillsBoard?: () => void;
}

function getIsoWeekNumber(date: Date): number {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  return Math.ceil((((temp.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

/**
 * Map of 7 Interconnected Weekly Rings (Monday → Sunday) that updates week by week
 * into a brand-new constellation map with exact calendar dates, unique wave curve,
 * rotated weekly color accents, and live Zen Music quick toggle.
 */
export const WeeklyRingMap: React.FC<WeeklyRingMapProps> = ({
  store,
  zenConfig,
  onChangeZenConfig,
  selectedDay,
  onSelectDay,
  compact = false,
  weekOffset = 0,
  weekRangeLabel,
  weekTasks,
  onPrevWeek,
  onNextWeek,
  onTodayWeek,
  onToggleZenMusic,
  isZenMusicPlaying = false,
  onOpenSkillsBoard,
}) => {
  const todayDay = getTodayDayOfWeek();
  const activeDay = selectedDay || todayDay;
  const todayIso = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  }, []);

  // Build exact Monday..Sunday dates for the viewed weekOffset
  const weekCalendar = useMemo(() => {
    const now = new Date();
    const dow = (now.getDay() + 6) % 7; // Mon=0
    const monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(now.getDate() - dow + weekOffset * 7);

    const days = DAYS_OF_WEEK.map((day, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      return { day, date: d, dayNum: d.getDate(), monthShort: d.toLocaleDateString([], { month: 'short' }), iso };
    });

    const startIso = days[0].iso;
    const endIso = days[6].iso;
    const weekNumber = getIsoWeekNumber(monday);
    const label =
      weekRangeLabel ||
      `${monday.toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${days[6].date.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })}`;
    return { days, startIso, endIso, weekNumber, label };
  }, [weekOffset, weekRangeLabel]);

  // Unique positive shift per week so every week renders a fresh palette rotation & wave pattern
  const weekPaletteShift = useMemo(() => {
    const raw = weekOffset % 7;
    return raw < 0 ? raw + 7 : raw;
  }, [weekOffset]);

  // Persist all live tasks into permanent map archive so weekly/monthly maps never lose data
  useEffect(() => {
    syncTasksToArchive(store.tasks || []);
  }, [store.tasks]);

  const archiveStats = useMemo(() => getArchiveStats(store.tasks || []), [store.tasks]);

  const dayStats = useMemo(() => {
    const mergedPool = getMergedMapTasks(store.tasks || []);
    const sourcePool =
      weekTasks !== undefined
        ? getMergedMapTasks([...mergedPool, ...weekTasks]).filter((t) => {
            if (!t.dateStr) return weekOffset === 0;
            return t.dateStr >= weekCalendar.startIso && t.dateStr <= weekCalendar.endIso;
          })
        : mergedPool.filter((t) => {
            if (!t.dateStr) return weekOffset === 0;
            return t.dateStr >= weekCalendar.startIso && t.dateStr <= weekCalendar.endIso;
          });
    const cleanTasks = sourcePool.filter(
      (t) => t.category !== 'sleep' && !t.isFreeTime && !t.inboxUnscheduled
    );

    return weekCalendar.days.map((cal, idx) => {
      const theme = ZEN_DAY_THEMES[idx];
      const tasksForDay = cleanTasks.filter(
        (t) => t.dateStr === cal.iso || (!t.dateStr && weekOffset === 0 && t.dayOfWeek === cal.day)
      );
      const total = tasksForDay.length;
      const done = tasksForDay.filter((t) => t.completed).length;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;

      // Custom user color always wins on current week; other weeks rotate harmoniously for a fresh new map!
      const baseColor = zenConfig.dayColors[cal.day] || theme.defaultColor;
      const color = zenConfig.useSevenDayColors
        ? weekOffset === 0
          ? baseColor
          : ZEN_SEVEN_COLOR_SWATCHES[(idx + weekPaletteShift) % ZEN_SEVEN_COLOR_SWATCHES.length]
        : '#34d399';

      return {
        day: cal.day,
        cal,
        theme,
        tasksForDay,
        total,
        done,
        pct,
        color,
      };
    });
  }, [weekTasks, store.tasks, weekCalendar, weekOffset, zenConfig.useSevenDayColors, zenConfig.dayColors, weekPaletteShift]);

  const weeklyTotals = useMemo(() => {
    const total = dayStats.reduce((sum, d) => sum + d.total, 0);
    const done = dayStats.reduce((sum, d) => sum + d.done, 0);
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, pct };
  }, [dayStats]);

  const [goldWeekBurstKey, setGoldWeekBurstKey] = useState(0);
  const weekComplete = weeklyTotals.total > 0 && weeklyTotals.pct === 100;
  const weekGoldUnlocked = weeklyTotals.total > 0 && (weeklyTotals.pct >= 75 || weekComplete);
  useEffect(() => {
    if (weekGoldUnlocked) setGoldWeekBurstKey((k) => k + 1);
  }, [weekGoldUnlocked, weekCalendar.startIso]);

  // Dynamic organic wave coordinates that flip/shift gently week by week so each week is a new constellation map
  const nodeCoords = useMemo(() => {
    const flip = Math.abs(weekOffset) % 2 === 1;
    const altShift = (weekOffset % 3) * 10;
    const lowY = flip ? 86 + altShift : 158 - altShift * 0.4;
    const highY = flip ? 160 - altShift * 0.4 : 86 + altShift;
    return [
      { x: 78, y: lowY },
      { x: 215, y: highY },
      { x: 352, y: lowY + 4 },
      { x: 490, y: highY - 6 },
      { x: 628, y: lowY + 4 },
      { x: 765, y: highY },
      { x: 902, y: lowY },
    ];
  }, [weekOffset]);

  const handlePickDayColor = (day: DayOfWeekName, color: string) => {
    if (!onChangeZenConfig) return;
    onChangeZenConfig({
      useSevenDayColors: true,
      dayColors: {
        ...zenConfig.dayColors,
        [day]: color,
      },
    });
  };

  const activeStat = dayStats.find((d) => d.day === activeDay) || dayStats[0];

  return (
    <motion.div
      key={`weekly-map-${weekCalendar.startIso}`}
      initial={{ opacity: 0.72, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`relative overflow-hidden w-full rounded-[28px] bg-white/[0.03] backdrop-blur-2xl border border-white/14 ${
        compact ? 'p-3.5 space-y-3' : 'p-5 sm:p-6 space-y-5'
      }`}
    >
      {weekGoldUnlocked && goldWeekBurstKey > 0 && (
        <GoldenWeekFinishedFx burstKey={goldWeekBurstKey} />
      )}
      {/* Header with Live Week Identity + Navigation + Zen Music Button */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Sparkles className="w-4 h-4 shrink-0" style={{ color: activeStat.color }} />
          <div className="min-w-0">
            <h3 className={`${compact ? 'text-[13.5px]' : 'text-[16px]'} font-semibold text-white truncate`}>
              Week {weekCalendar.weekNumber} Ring Map ·{' '}
              <span style={{ color: activeStat.color }}>
                {weekOffset === 0 ? 'Current' : weekOffset > 0 ? `+${weekOffset}w Ahead` : `${weekOffset}w Past`}
              </span>
            </h3>
            <p className="text-[10.5px] text-white/55 truncate">
              {weekCalendar.label} · Fresh interconnected constellation generated for this week
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onPrevWeek && onNextWeek && (
            <div className="flex items-center gap-1 mr-1">
              <button
                type="button"
                onClick={onPrevWeek}
                title="Previous Week Ring Map"
                className="p-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-white cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              {onTodayWeek && weekOffset !== 0 && (
                <button
                  type="button"
                  onClick={onTodayWeek}
                  className="px-2.5 py-1 rounded-full bg-white/[0.09] hover:bg-white/[0.18] text-[10.5px] font-semibold text-emerald-200 cursor-pointer"
                >
                  Today
                </button>
              )}
              <button
                type="button"
                onClick={onNextWeek}
                title="Next Week Ring Map"
                className="p-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-white cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {onToggleZenMusic && (
            <button
              type="button"
              onClick={onToggleZenMusic}
              title={isZenMusicPlaying ? 'Pause Zen Music' : 'Play Zen Music'}
              className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold flex items-center gap-1 border cursor-pointer transition-colors ${
                isZenMusicPlaying
                  ? 'bg-emerald-400/25 border-emerald-300/50 text-emerald-100'
                  : 'bg-white/[0.06] border-white/15 text-white/75 hover:bg-white/[0.12]'
              }`}
            >
              <Music className={`w-3 h-3 ${isZenMusicPlaying ? 'animate-pulse' : ''}`} />
              <span>{isZenMusicPlaying ? 'Zen On' : 'Music'}</span>
            </button>
          )}

          {onOpenSkillsBoard && (
            <button
              type="button"
              onClick={onOpenSkillsBoard}
              title="Open Study Game Skills Board (Levels 1–50)"
              className="px-2.5 py-1 rounded-full text-[10.5px] font-bold flex items-center gap-1 bg-amber-400/20 hover:bg-amber-400/32 border border-amber-300/45 text-amber-100 cursor-pointer transition-colors"
            >
              <Trophy className="w-3 h-3" />
              <span>Skills (Lv 50)</span>
            </button>
          )}

          <span
            title="All weekly & monthly map history is saved permanently"
            className="px-2.5 py-1 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 bg-white/[0.06] border border-white/15 text-white/75"
          >
            <ShieldCheck className="w-3 h-3 text-emerald-300" />
            <span>{archiveStats.totalTasksSaved} saved</span>
          </span>

          <span
            className="px-3 py-1 rounded-full text-[11px] font-semibold tabular-nums border"
            style={{
              backgroundColor: weekGoldUnlocked
                ? 'rgba(250, 204, 21, 0.16)'
                : hexToRgba(activeStat.color, 0.14),
              borderColor: weekGoldUnlocked
                ? 'rgba(253, 224, 71, 0.55)'
                : hexToRgba(activeStat.color, 0.4),
              color: weekGoldUnlocked ? '#fef08a' : activeStat.color,
            }}
          >
            {weeklyTotals.done}/{weeklyTotals.total} week • {weeklyTotals.pct}%
            {weekGoldUnlocked ? ' · Gold' : ''}
          </span>
        </div>
      </div>

      {/* Connected SVG Map of 7 Rings */}
      <div className="relative w-full overflow-x-auto pb-1 soundbeats-scroll">
        <div className={`${compact ? 'min-w-[680px]' : 'min-w-[780px]'} relative`}>
          <svg
            viewBox="0 0 980 250"
            className="w-full h-auto overflow-visible"
            aria-label={`Weekly interconnected ring map for Week ${weekCalendar.weekNumber}`}
          >
            <defs>
              {dayStats.slice(0, 6).map((stat, i) => {
                const next = dayStats[i + 1];
                return (
                  <linearGradient
                    key={`grad-${weekCalendar.weekNumber}-${i}`}
                    id={`bridge-grad-${weekCalendar.weekNumber}-${i}`}
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="0%"
                  >
                    <stop offset="0%" stopColor={stat.color} />
                    <stop offset="100%" stopColor={next.color} />
                  </linearGradient>
                );
              })}
            </defs>

            {/* Subtle twinkling ambient stardust across the constellation map */}
            {[
              [42, 34], [148, 28], [284, 206], [420, 42], [562, 214], [700, 32], [835, 204], [940, 46],
              [122, 198], [390, 218], [635, 28], [912, 186],
            ].map(([sx, sy], idx) => (
              <motion.circle
                key={`star-${idx}`}
                cx={sx}
                cy={sy}
                r={idx % 3 === 0 ? 2.1 : 1.4}
                fill={idx % 2 === 0 ? '#fde68a' : '#7dd3fc'}
                animate={{ opacity: [0.22, 0.85, 0.22], scale: [0.8, 1.25, 0.8] }}
                transition={{
                  duration: 2.6 + (idx % 4) * 0.55,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: idx * 0.18,
                }}
              />
            ))}

            {/* Curved Energy Bridges connecting Day i -> Day i+1 */}
            {nodeCoords.slice(0, 6).map((p1, i) => {
              const p2 = nodeCoords[i + 1];
              const cx = (p1.x + p2.x) / 2;
              const cy = (i + Math.abs(weekOffset)) % 2 === 0 ? 78 : 172;
              const dPath = `M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`;
              const bridgeLit = dayStats[i].pct > 0 || dayStats[i + 1].pct > 0;

              return (
                <g key={`bridge-${weekCalendar.startIso}-${i}`}>
                  <path
                    d={dPath}
                    fill="none"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="2.5"
                    strokeDasharray="6 8"
                    strokeLinecap="round"
                  />
                  {(zenConfig.showWeeklyBridgeGlow || bridgeLit) && (
                    <motion.path
                      d={dPath}
                      fill="none"
                      stroke={`url(#bridge-grad-${weekCalendar.weekNumber}-${i})`}
                      strokeWidth={bridgeLit ? 3.5 : 2}
                      strokeDasharray={bridgeLit ? '0' : '5 9'}
                      strokeLinecap="round"
                      initial={{ pathLength: 0.2, opacity: 0.3 }}
                      animate={{ pathLength: 1, opacity: bridgeLit ? 0.92 : 0.48 }}
                      transition={{ duration: 0.95, delay: i * 0.06 }}
                      style={
                        bridgeLit
                          ? { filter: `drop-shadow(0 0 10px ${hexToRgba(dayStats[i].color, 0.55)})` }
                          : undefined
                      }
                    />
                  )}
                  {/* Live traveling energy pulse orb along the bridge */}
                  <circle
                    r={bridgeLit ? 3.8 : 2.5}
                    fill={bridgeLit ? '#fde047' : dayStats[i].color}
                    style={{ filter: `drop-shadow(0 0 8px ${dayStats[i].color})` }}
                  >
                    <animateMotion
                      dur={`${bridgeLit ? 2.4 : 4.2}s`}
                      begin={`${i * 0.35}s`}
                      repeatCount="indefinite"
                      path={dPath}
                    />
                  </circle>
                </g>
              );
            })}

            {/* 7 Day Magical Rings with live date numbers */}
            {dayStats.map((stat, i) => {
              const { x, y } = nodeCoords[i];
              const r = compact ? 42 : 48;
              const circ = 2 * Math.PI * r;
              const offset = circ * (1 - stat.pct / 100);
              const isSelected = stat.day === activeDay;
              const isToday = stat.cal.iso === todayIso;

              return (
                <g
                  key={stat.cal.iso}
                  onClick={() => onSelectDay?.(stat.day)}
                  className="cursor-pointer group"
                  transform={`translate(${x}, ${y})`}
                >
                  {/* Soft animated ambient aurora halo */}
                  <motion.circle
                    cx="0"
                    cy="0"
                    r={isSelected ? r + 14 : r + 6}
                    fill={hexToRgba(stat.color, isSelected ? 0.2 : 0.07)}
                    animate={
                      isSelected || isToday || (stat.pct === 100 && stat.total > 0)
                        ? { r: [r + 6, r + 15, r + 6], opacity: [0.65, 0.25, 0.65] }
                        : undefined
                    }
                    transition={{ duration: 2.9, repeat: Infinity, ease: 'easeInOut' }}
                    className="transition-all duration-300"
                  />
                  {/* Celebratory rotating shimmer ring on 100%-complete days */}
                  {stat.pct === 100 && stat.total > 0 && (
                    <motion.circle
                      cx="0"
                      cy="0"
                      r={r + 9}
                      fill="none"
                      stroke="#fde047"
                      strokeWidth="1.8"
                      strokeDasharray="6 10"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                      style={{ transformOrigin: '0px 0px' }}
                    />
                  )}
                  {/* Frosted ring core */}
                  <circle
                    cx="0"
                    cy="0"
                    r={r}
                    fill="rgba(8,15,24,0.38)"
                    stroke={hexToRgba(stat.color, isSelected ? 0.75 : 0.28)}
                    strokeWidth={isSelected ? 2.5 : 1.5}
                    strokeDasharray={stat.pct === 100 && stat.total > 0 ? '0' : '4 5'}
                  />
                  {/* Completion progress arc */}
                  <circle
                    cx="0"
                    cy="0"
                    r={r}
                    fill="none"
                    stroke={stat.color}
                    strokeWidth={isSelected ? 4.5 : 3.5}
                    strokeDasharray={circ}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    transform="rotate(-90)"
                    style={{
                      filter: `drop-shadow(0 0 ${isSelected ? 12 : 6}px ${hexToRgba(stat.color, 0.72)})`,
                      transition: 'stroke-dashoffset 0.7s ease',
                    }}
                  />
                  {/* Center Magical Day Logo */}
                  <foreignObject x="-20" y="-26" width="40" height="36" className="pointer-events-none">
                    <div className="w-full h-full flex items-center justify-center">
                      <DayMagicalLogo day={stat.day} color={stat.color} size={compact ? 26 : 31} />
                    </div>
                  </foreignObject>
                  {/* Day short code + calendar date */}
                  <text
                    x="0"
                    y="19"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="10"
                    fontWeight="700"
                    letterSpacing="0.12em"
                  >
                    {stat.theme.short} {stat.cal.dayNum}
                    {isToday ? ' •' : ''}
                  </text>
                  <text
                    x="0"
                    y={r + 18}
                    textAnchor="middle"
                    fill={hexToRgba(stat.color, 0.95)}
                    fontSize="10.5"
                    fontWeight="600"
                  >
                    {stat.total > 0 ? `${stat.done}/${stat.total} (${stat.pct}%)` : `${stat.cal.monthShort} ${stat.cal.dayNum}`}
                  </text>
                  {/* Samurai Star Crest earned per day (gold strictly >= 75% or complete!) */}
                  <g transform={`translate(0, ${-r - 11})`}>
                    <motion.path
                      d="M 0 -7 L 2.1 -2.1 L 7 0 L 2.1 2.1 L 0 7 L -2.1 2.1 L -7 0 L -2.1 -2.1 Z"
                      fill={
                        stat.total > 0 && stat.pct >= 75
                          ? '#facc15'
                          : stat.total > 0 && stat.pct > 0
                          ? stat.color
                          : 'rgba(255,255,255,0.16)'
                      }
                      stroke={
                        stat.total > 0 && stat.pct >= 75
                          ? '#fef08a'
                          : 'rgba(255,255,255,0.3)'
                      }
                      strokeWidth="0.9"
                      animate={
                        stat.total > 0 && stat.pct >= 75
                          ? { scale: [1, 1.22, 1], rotate: [0, 90, 0] }
                          : undefined
                      }
                      transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                      style={
                        stat.total > 0 && stat.pct >= 75
                          ? { filter: 'drop-shadow(0 0 7px rgba(250,204,21,0.9))' }
                          : stat.pct > 0
                          ? { filter: `drop-shadow(0 0 5px ${hexToRgba(stat.color, 0.65)})` }
                          : undefined
                      }
                    />
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Selected Day Inspector + 7-Color Palette Picker */}
      {!compact && (
        <div className="rounded-2xl bg-white/[0.04] border border-white/12 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: hexToRgba(activeStat.color, 0.16),
                boxShadow: `0 0 18px ${hexToRgba(activeStat.color, 0.35)}`,
              }}
            >
              <DayMagicalLogo day={activeStat.day} color={activeStat.color} size={26} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[13.5px] font-semibold text-white">
                  {activeStat.day} · {activeStat.cal.monthShort} {activeStat.cal.dayNum} · {activeStat.theme.sigilName}
                </span>
                {activeStat.pct === 100 && activeStat.total > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 text-[10px] font-semibold">
                    <Check className="w-3 h-3" /> Complete
                  </span>
                )}
              </div>
              <div className="text-[11px] text-white/60 italic truncate">
                &ldquo;{activeStat.theme.mantra}&rdquo;
              </div>
            </div>
          </div>

          {onChangeZenConfig && (
            <div className="flex items-center gap-1.5" aria-label="Customize day ring color (7 colors)">
              <span className="text-[10px] text-white/50 mr-1">Day Color:</span>
              {ZEN_SEVEN_COLOR_SWATCHES.map((swatch) => {
                const chosen = activeStat.color.toLowerCase() === swatch.toLowerCase();
                return (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => handlePickDayColor(activeStat.day, swatch)}
                    aria-label={`Set ${activeStat.day} color`}
                    style={{
                      backgroundColor: swatch,
                      boxShadow: chosen ? `0 0 0 2px #fff, 0 0 12px ${swatch}` : 'none',
                    }}
                    className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${
                      chosen ? 'scale-110' : 'opacity-70 hover:opacity-100 hover:scale-105'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};
