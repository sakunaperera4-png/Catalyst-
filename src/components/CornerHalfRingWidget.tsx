import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Sparkles } from 'lucide-react';
import type { DayOfWeekName, StudyStore, StudyTask } from '../data/studyTypes';
import { TaskCompletionBurst } from './TaskCompletionFx';
import {
  DayMagicalLogo,
  getDayTheme,
  getEqualArcSegmentPath,
  getTodayDayOfWeek,
  hexToRgba,
  zenAudioEngine,
  type ZenMagicConfig,
} from '../data/zenMagicData';

interface CornerHalfRingWidgetProps {
  store: StudyStore;
  onUpdateStore: React.Dispatch<React.SetStateAction<StudyStore>>;
  zenConfig: ZenMagicConfig;
  onChangeZenConfig?: (patch: Partial<ZenMagicConfig>) => void;
  onOpenZenMode: () => void;
  onShowToast?: (msg: string) => void;
}

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

/**
 * Fully transparent side-margin Half-Ring Widget visible across ALL apps.
 * - Divides the circle into N exact equal arc parts matching ALL day tasks (1,2,3,4,5,7,8,...).
 * - Hold & drag the ring vertically (or across screen to snap left/right edge).
 * - Magician luminous halo + orbital spark effects.
 * - Top crest shows NOW WORK with manual tick-to-rotate synced live with Weekly Planner.
 */
export const CornerHalfRingWidget: React.FC<CornerHalfRingWidgetProps> = ({
  store,
  onUpdateStore,
  zenConfig,
  onChangeZenConfig,
  onOpenZenMode,
  onShowToast,
}) => {
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const dragStartRef = useRef<{ y: number; startPct: number; moved: boolean } | null>(null);

  const todayDay: DayOfWeekName = getTodayDayOfWeek();
  const todayIso = getTodayIso();
  const dayTheme = getDayTheme(todayDay);
  const ringColor = zenConfig.useSevenDayColors
    ? zenConfig.dayColors[todayDay] || dayTheme.defaultColor
    : '#6ee7b7';
  const side = zenConfig.cornerHalfRingSide || 'left';
  const isRight = side === 'right';

  // Sync strictly with today's actual tasks in the ongoing week (stays blank if ongoing week is blank)
  const dayNodes = useMemo(() => {
    const all = store.tasks || [];
    return all
      .filter(
        (t) =>
          t.dateStr === todayIso &&
          t.category !== 'sleep' &&
          !t.isFreeTime &&
          !t.inboxUnscheduled
      )
      .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
  }, [store.tasks, todayIso]);

  const activeIndex = useMemo(() => {
    const idx = dayNodes.findIndex((n) => !n.completed);
    return idx >= 0 ? idx : 0;
  }, [dayNodes]);

  const activeTask = dayNodes[activeIndex] || dayNodes[0];
  const doneCount = dayNodes.filter((n) => n.completed).length;
  const totalCount = Math.max(1, dayNodes.length);
  const stepDeg = 360 / totalCount;
  const rotationDeg = isRight
    ? -activeIndex * stepDeg - 22
    : -activeIndex * stepDeg + 22;

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!onChangeZenConfig) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStartRef.current = {
      y: e.clientY,
      startPct: zenConfig.cornerHalfRingTopPct || 38,
      moved: false,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const d = dragStartRef.current;
    if (!d || !onChangeZenConfig) return;
    const dy = e.clientY - d.y;
    if (Math.abs(dy) > 4) d.moved = true;
    const nextPct = Math.max(12, Math.min(86, d.startPct + (dy / window.innerHeight) * 100));
    const nextSide =
      e.clientX > window.innerWidth * 0.72
        ? 'right'
        : e.clientX < window.innerWidth * 0.28
        ? 'left'
        : side;
    onChangeZenConfig({
      cornerHalfRingTopPct: Math.round(nextPct),
      cornerHalfRingSide: nextSide,
    });
  };

  const handlePointerUp = () => {
    const wasMoved = dragStartRef.current?.moved;
    dragStartRef.current = null;
    setDragging(false);
    if (wasMoved) {
      onShowToast?.('Half-ring position saved');
    }
  };

  const handleTickTopWork = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeTask) {
      onOpenZenMode?.();
      return;
    }
    if (zenConfig.chimeOnComplete) {
      zenAudioEngine.playChime();
    }
    setRippleKey((k) => k + 1);
    onUpdateStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === activeTask.id ? { ...t, completed: true } : t
      ),
    }));
    onShowToast?.(`Ticked "${activeTask.title}" — rotating next task up`);
  };

  if (!zenConfig.showCornerHalfRing) return null;

  const scale = Math.max(0.65, Math.min(1.6, zenConfig.cornerHalfRingScale || 1));
  const topPct = Math.max(12, Math.min(86, zenConfig.cornerHalfRingTopPct || 38));
  const opacity = Math.max(0.35, Math.min(1, zenConfig.cornerHalfRingOpacity ?? 0.96));

  return (
    <div
      style={{
        top: `${topPct}%`,
        transform: `translateY(-50%) scale(${scale})`,
        transformOrigin: isRight ? 'right center' : 'left center',
        opacity: hovered || dragging ? 1 : opacity,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`fixed ${isRight ? 'right-0' : 'left-0'} z-[65] pointer-events-none select-none transition-opacity duration-300`}
      aria-label="Corner Half-Ring Zen Widget"
    >
      {/* Pure Floating Ring — zero compound boxes or text labels */}

      {/* Half-Ring: Hold & Drag to Move · Left/Right half tucked neatly in margin */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        title="Hold & drag to reposition · Click center emblem for full Zen Mode"
        className={`pointer-events-auto relative w-[184px] h-[184px] ${
          isRight ? '-mr-[92px] ml-auto' : '-ml-[92px]'
        } bg-transparent touch-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      >
        {/* Lightweight static luminous halo (avoids continuous blurred conic GPU repaints) */}
        <div
          style={{
            background: `radial-gradient(circle, ${hexToRgba(ringColor, 0.28)} 0%, ${hexToRgba(
              zenConfig.samuraiMode ? '#fb7185' : ringColor,
              0.1
            )} 48%, transparent 74%)`,
          }}
          className="pointer-events-none absolute -inset-3 rounded-full opacity-75"
        />

        {/* Unique Per-Task Completion Burst */}
        {zenConfig.showCompletionRipples && rippleKey > 0 && activeTask && (
          <TaskCompletionBurst
            key={rippleKey}
            taskId={activeTask.id}
            taskIndex={activeIndex}
            color={ringColor}
            size={180}
          />
        )}

        {/* N-Equal-Part Segmented Rotating Ring */}
        <motion.div
          animate={{ rotate: rotationDeg }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 pointer-events-none"
        >
          <svg viewBox="0 0 180 180" className="w-full h-full overflow-visible" aria-hidden="true">
            {dayNodes.map((node, i) => {
              const dPath = getEqualArcSegmentPath(90, 90, 74, i, totalCount, totalCount > 1 ? 5 : 0);
              const isActive = i === activeIndex && !node.completed;
              return (
                <path
                  key={`seg-${node.id}`}
                  d={dPath}
                  fill="none"
                  stroke={
                    node.completed
                      ? ringColor
                      : isActive
                      ? '#ffffff'
                      : hexToRgba(ringColor, 0.38)
                  }
                  strokeWidth={isActive ? 4.2 : node.completed ? 3.5 : 2.2}
                  strokeLinecap="round"
                  style={
                    isActive || node.completed
                      ? { filter: `drop-shadow(0 0 ${isActive ? 10 : 6}px ${ringColor})` }
                      : undefined
                  }
                />
              );
            })}
          </svg>

          {/* Interactive nodes positioned precisely at each equal segment center */}
          {dayNodes.map((node, i) => {
            const centerDeg = ((i + 0.5) * stepDeg) - 90;
            const rad = (centerDeg * Math.PI) / 180;
            const x = 50 + 41 * Math.cos(rad);
            const y = 50 + 41 * Math.sin(rad);
            const isActive = i === activeIndex && !node.completed;
            return (
              <motion.button
                key={node.id}
                type="button"
                animate={{ rotate: -rotationDeg }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  borderColor: isActive ? '#ffffff' : ringColor,
                  backgroundColor: node.completed
                    ? ringColor
                    : isActive
                    ? hexToRgba(ringColor, 0.35)
                    : 'rgba(15,23,42,0.22)',
                  boxShadow: isActive ? `0 0 18px ${ringColor}` : 'none',
                }}
                title={`${node.title} (${node.startTime})`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (dragStartRef.current?.moved) return;
                  if ((node as StudyTask & { isSeed?: boolean }).isSeed) return;
                  if (zenConfig.chimeOnComplete && !node.completed) zenAudioEngine.playChime();
                  setRippleKey((k) => k + 1);
                  onUpdateStore((prev) => ({
                    ...prev,
                    tasks: prev.tasks.map((t) =>
                      t.id === node.id ? { ...t, completed: !t.completed } : t
                    ),
                  }));
                }}
                className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded-full border flex items-center justify-center cursor-pointer transition-transform hover:scale-125 ${
                  isActive ? 'w-5 h-5' : node.completed ? 'w-4 h-4' : 'w-3 h-3'
                }`}
              >
                {node.completed && <Check className="w-2.5 h-2.5 text-slate-950 stroke-[3]" />}
                {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
              </motion.button>
            );
          })}
        </motion.div>

        {/* Visible Core Slice: Day's Magical Logo & Open Full Zen trigger */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (!dragStartRef.current?.moved) onOpenZenMode();
          }}
          title={
            dayNodes.length === 0
              ? `Open ${todayDay} Zen Ring (Blank — Suggested Only)`
              : `Open ${todayDay} Magical Zen Ring (${doneCount}/${dayNodes.length} done)`
          }
          className={`pointer-events-auto absolute top-1/2 ${
            isRight ? 'left-[39%]' : 'left-[61%]'
          } -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 bg-transparent hover:scale-110 transition-transform cursor-pointer`}
        >
          {zenConfig.showMagicLogo && (
            <DayMagicalLogo
              day={todayDay}
              color={ringColor}
              size={30}
              className="drop-shadow-[0_0_12px_rgba(0,0,0,0.65)]"
            />
          )}
          {(hovered || dragging) && (
            <Sparkles className="w-3 h-3 text-white/85 animate-pulse" />
          )}
        </button>
      </div>
    </div>
  );
};
