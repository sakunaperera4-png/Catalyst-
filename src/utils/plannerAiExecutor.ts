import {
  DAYS_OF_WEEK,
  formatTime12h,
  getDayOfWeekFromDateStr,
  getTaskDurationMinutes,
  getTodayDateStr,
  getWeekDatesForRef,
  getWeekKey,
  timeToMinutes,
  type DayOfWeekName,
  type StudyCategoryId,
  type StudyStore,
  type StudyTask,
  type WeeklyTodoTask,
} from '../data/studyTypes';

export type PlannerBotActionType =
  | 'add_task'
  | 'remove_task'
  | 'move_task'
  | 'rename_task'
  | 'update_task'
  | 'add_todo'
  | 'remove_todo'
  | 'rename_todo'
  | 'toggle_todo'
  | 'add_subject'
  | 'rename_subject'
  | 'remove_subject'
  | 'clear_completed'
  | 'clear_week'
  | 'navigate_week'
  | 'add'
  | 'remove'
  | 'move'
  | 'rename'
  | 'update'
  | 'toggle'
  | 'clear_all';

export interface PlannerBotOperation {
  action: PlannerBotActionType;
  target?: 'slot' | 'todo' | 'subject' | 'week';
  id?: string;
  taskId?: string;
  matchTitle?: string;
  day?: string;
  days?: string[];
  dayOfWeek?: string;
  daysOfWeek?: string[];
  fromDay?: string;
  toDay?: string;
  fromDayOfWeek?: string;
  toDayOfWeek?: string;
  startTime?: string;
  endTime?: string;
  shiftMinutes?: number;
  title?: string;
  newTitle?: string;
  category?: StudyCategoryId;
  priority?: 'high' | 'medium' | 'low';
  notes?: string;
  teacher?: string;
  completed?: boolean;
  starred?: boolean;
  oneWeekOnly?: boolean;
  customColor?: string;
  todoId?: string;
  todoTitle?: string;
  newTodoTitle?: string;
  subjectId?: string;
  subjectName?: string;
  newSubjectName?: string;
  weeklyTargetHours?: number;
  weekTarget?: 'prev' | 'next' | 'current';
}

export interface PlannerExecutionResult {
  updatedStore: StudyStore;
  summaryLines: string[];
  changedCount: number;
  navigateWeekTarget?: 'prev' | 'next' | 'current';
}

function resolveCanonicalAction(op: PlannerBotOperation): PlannerBotActionType {
  const target = op.target || 'slot';
  if (op.action === 'add') {
    if (target === 'todo') return 'add_todo';
    if (target === 'subject') return 'add_subject';
    return 'add_task';
  }
  if (op.action === 'remove') {
    if (target === 'todo') return 'remove_todo';
    if (target === 'subject') return 'remove_subject';
    return 'remove_task';
  }
  if (op.action === 'move') return 'move_task';
  if (op.action === 'rename') {
    if (target === 'todo') return 'rename_todo';
    if (target === 'subject') return 'rename_subject';
    return 'rename_task';
  }
  if (op.action === 'update' || op.action === 'toggle') {
    if (target === 'todo') return op.action === 'toggle' ? 'toggle_todo' : 'rename_todo';
    if (target === 'subject') return 'rename_subject';
    return 'update_task';
  }
  if (op.action === 'clear_all') return 'clear_week';
  return op.action;
}

function normalizeDayName(raw?: string): DayOfWeekName | null {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();
  for (const d of DAYS_OF_WEEK) {
    if (d.toLowerCase() === s || d.slice(0, 3).toLowerCase() === s) {
      return d;
    }
  }
  return null;
}

function expandDays(dayOfWeek?: string, daysOfWeek?: string[]): DayOfWeekName[] {
  const result: DayOfWeekName[] = [];
  const pushDay = (d: DayOfWeekName) => {
    if (!result.includes(d)) result.push(d);
  };

  if (Array.isArray(daysOfWeek) && daysOfWeek.length > 0) {
    for (const raw of daysOfWeek) {
      const low = String(raw).trim().toLowerCase();
      if (low === 'everyday' || low === 'daily' || low === 'all') {
        DAYS_OF_WEEK.forEach(pushDay);
      } else if (low === 'weekdays' || low === 'mon-fri') {
        DAYS_OF_WEEK.slice(0, 5).forEach(pushDay);
      } else if (low === 'weekend' || low === 'weekends') {
        pushDay('Saturday');
        pushDay('Sunday');
      } else {
        const norm = normalizeDayName(raw);
        if (norm) pushDay(norm);
      }
    }
  }

  if (result.length === 0 && dayOfWeek) {
    const low = dayOfWeek.trim().toLowerCase();
    if (low === 'everyday' || low === 'daily' || low === 'all') {
      DAYS_OF_WEEK.forEach(pushDay);
    } else if (low === 'weekdays' || low === 'mon-fri') {
      DAYS_OF_WEEK.slice(0, 5).forEach(pushDay);
    } else if (low === 'weekend' || low === 'weekends') {
      pushDay('Saturday');
      pushDay('Sunday');
    } else {
      const norm = normalizeDayName(dayOfWeek);
      if (norm) pushDay(norm);
    }
  }

  return result;
}

function normalizeHHMM(raw?: string, fallback = '09:00'): string {
  if (!raw) return fallback;
  const trimmed = raw.trim().toLowerCase();
  const m24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (m24) {
    const h = Math.min(23, Math.max(0, Number(m24[1])));
    const m = Math.min(59, Math.max(0, Number(m24[2])));
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const m12 = trimmed.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);
  if (m12) {
    let h = Number(m12[1]) % 12;
    if (m12[3] === 'pm') h += 12;
    const m = Math.min(59, Math.max(0, Number(m12[2] || '0')));
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  return fallback;
}

function minutesToHHMM(totalMins: number): string {
  const clamped = ((totalMins % (24 * 60)) + 24 * 60) % (24 * 60);
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function inferCategory(title: string, explicit?: StudyCategoryId): StudyCategoryId {
  if (explicit) return explicit;
  const t = title.toLowerCase();
  if (t.includes('sleep') || t.includes('nap')) return 'sleep';
  if (t.includes('break') || t.includes('free') || t.includes('lunch') || t.includes('dinner')) return 'free-time';
  if (t.includes('mcq speed') || t.includes('mcq')) return 'mcq';
  if (t.includes('recall') || t.includes('short note') || t.includes('recap')) return 'recall';
  if (t.includes('paper class') || t.includes('tuition') || t.includes('lecture')) return 'tuition';
  if (t.includes('bio')) return 'biology';
  if (t.includes('chem')) return 'chemistry';
  if (t.includes('phy')) return 'physics';
  return 'self-study';
}

function findMatchingTaskIndices(
  tasks: StudyTask[],
  opts: { taskId?: string; matchTitle?: string; dayOfWeek?: string; viewedWeekKey: string }
): number[] {
  const visibleIndices: number[] = [];
  tasks.forEach((t, idx) => {
    if (t.inboxUnscheduled) return;
    if (t.oneWeekOnly && (t.weekKey || getWeekKey(t.dateStr)) !== opts.viewedWeekKey) return;
    visibleIndices.push(idx);
  });

  if (opts.taskId) {
    const exactIdx = tasks.findIndex((t) => t.id === opts.taskId);
    if (exactIdx !== -1) return [exactIdx];
  }

  const dayFilter = normalizeDayName(opts.dayOfWeek);
  const dayCandidates = dayFilter
    ? visibleIndices.filter((i) => (tasks[i].dayOfWeek || getDayOfWeekFromDateStr(tasks[i].dateStr)) === dayFilter)
    : visibleIndices;

  const q = (opts.matchTitle || '').trim().toLowerCase();
  if (!q) {
    return dayFilter ? dayCandidates : [];
  }

  const exactTitle = dayCandidates.filter((i) => tasks[i].title.toLowerCase() === q);
  if (exactTitle.length > 0) return exactTitle;

  const subTitle = dayCandidates.filter((i) => tasks[i].title.toLowerCase().includes(q));
  if (subTitle.length > 0) return subTitle;

  const words = q.split(/\s+/).filter((w) => w.length >= 2);
  if (words.length > 0) {
    const tokenHits = dayCandidates.filter((i) => {
      const hay = `${tasks[i].title} ${tasks[i].category || ''} ${tasks[i].notes || ''}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
    if (tokenHits.length > 0) return tokenHits;
  }

  return [];
}

export function executePlannerBotOperations(
  store: StudyStore,
  viewedRefDateStr: string,
  operations: PlannerBotOperation[]
): PlannerExecutionResult {
  const weekDates = getWeekDatesForRef(viewedRefDateStr);
  const viewedWeekKey = weekDates[0].dateStr;
  const dateByDay = new Map<DayOfWeekName, string>(
    weekDates.map((d) => [d.dayName, d.dateStr])
  );

  let tasks = [...store.tasks];
  let weeklyTodos: WeeklyTodoTask[] = [...(store.weeklyTodos || [])];
  let subjects = [...store.subjects];
  const summaryLines: string[] = [];
  let changedCount = 0;
  let navigateWeekTarget: 'prev' | 'next' | 'current' | undefined;

  for (const rawOp of operations) {
    const canonical = resolveCanonicalAction(rawOp);
    const op: PlannerBotOperation = {
      ...rawOp,
      taskId: rawOp.taskId || rawOp.id,
      todoId: rawOp.todoId || rawOp.id,
      subjectId: rawOp.subjectId || rawOp.id,
      dayOfWeek: rawOp.dayOfWeek || rawOp.day,
      daysOfWeek: rawOp.daysOfWeek || rawOp.days,
      fromDayOfWeek: rawOp.fromDayOfWeek || rawOp.fromDay,
      toDayOfWeek: rawOp.toDayOfWeek || rawOp.toDay || rawOp.day,
      newTitle: rawOp.newTitle || rawOp.todoTitle || rawOp.newTodoTitle || rawOp.newSubjectName,
    };

    switch (canonical) {
      case 'add_task': {
        const title = (op.title || op.newTitle || 'Study Session').trim();
        const startTime = normalizeHHMM(op.startTime, '09:00');
        let endTime = normalizeHHMM(op.endTime, '');
        if (!endTime) {
          endTime = minutesToHHMM(timeToMinutes(startTime) + 60);
        }
        const days = expandDays(op.dayOfWeek || op.toDayOfWeek, op.daysOfWeek);
        const targetDays: DayOfWeekName[] =
          days.length > 0 ? days : [getDayOfWeekFromDateStr(getTodayDateStr())];
        const cat = inferCategory(title, op.category);
        const oneWeekOnly = op.oneWeekOnly ?? true;

        const created: StudyTask[] = targetDays.map((day, idx) => ({
          id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${idx}`,
          dateStr: dateByDay.get(day) || viewedRefDateStr,
          dayOfWeek: day,
          startTime,
          endTime,
          title,
          subjectId: subjects[0]?.id || '',
          category: cat,
          priority: op.priority || 'high',
          completed: Boolean(op.completed),
          notifyEnabled: true,
          starred: Boolean(op.starred),
          isFreeTime: cat === 'free-time',
          customColor: op.customColor,
          teacher: op.teacher,
          notes: op.notes,
          oneWeekOnly,
          weekKey: viewedWeekKey,
        }));

        tasks = [...tasks, ...created];
        changedCount += created.length;
        const dayBadge =
          targetDays.length === 7
            ? 'Everyday'
            : targetDays.length === 5 &&
              ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].every((d) =>
                targetDays.includes(d as DayOfWeekName)
              )
            ? 'Mon–Fri'
            : targetDays.map((d) => d.slice(0, 3)).join(', ');
        summaryLines.push(
          `Added "${title}" (${dayBadge} · ${formatTime12h(startTime)}–${formatTime12h(endTime)})`
        );
        break;
      }

      case 'remove_task': {
        const indices = findMatchingTaskIndices(tasks, {
          taskId: op.taskId,
          matchTitle: op.matchTitle || op.title,
          dayOfWeek: rawOp.dayOfWeek || rawOp.day || op.fromDayOfWeek,
          viewedWeekKey,
        });
        if (indices.length > 0) {
          const removeSet = new Set(indices);
          const removedTitles = indices.map((i) => tasks[i].title);
          tasks = tasks.filter((_, idx) => !removeSet.has(idx));
          changedCount += indices.length;
          summaryLines.push(
            indices.length === 1
              ? `Removed "${removedTitles[0]}"`
              : `Removed ${indices.length} slots (${removedTitles[0]})`
          );
        }
        break;
      }

      case 'move_task': {
        const indices = findMatchingTaskIndices(tasks, {
          taskId: op.taskId,
          matchTitle: op.matchTitle || op.title,
          dayOfWeek: op.fromDayOfWeek || (!rawOp.toDayOfWeek && !rawOp.toDay ? op.dayOfWeek : undefined),
          viewedWeekKey,
        });
        if (indices.length > 0) {
          const destDay = normalizeDayName(rawOp.toDayOfWeek || rawOp.toDay || rawOp.day || rawOp.dayOfWeek);
          for (const idx of indices) {
            const cur = tasks[idx];
            const dur = getTaskDurationMinutes(cur.startTime, cur.endTime);
            let nextStart = cur.startTime;
            let nextEnd = cur.endTime;

            if (typeof op.shiftMinutes === 'number' && Number.isFinite(op.shiftMinutes) && op.shiftMinutes !== 0) {
              const sM = timeToMinutes(cur.startTime) + op.shiftMinutes;
              nextStart = minutesToHHMM(sM);
              nextEnd = minutesToHHMM(sM + dur);
            } else if (op.startTime) {
              nextStart = normalizeHHMM(op.startTime, cur.startTime);
              nextEnd = op.endTime
                ? normalizeHHMM(op.endTime, cur.endTime)
                : minutesToHHMM(timeToMinutes(nextStart) + dur);
            } else if (op.endTime) {
              nextEnd = normalizeHHMM(op.endTime, cur.endTime);
            }

            const nextDay = destDay || cur.dayOfWeek || getDayOfWeekFromDateStr(cur.dateStr);
            const nextDate = dateByDay.get(nextDay) || cur.dateStr;

            tasks[idx] = {
              ...cur,
              dayOfWeek: nextDay,
              dateStr: nextDate,
              startTime: nextStart,
              endTime: nextEnd,
              ...(op.newTitle ? { title: op.newTitle.trim() } : {}),
            };
            changedCount += 1;
            summaryLines.push(
              `Moved "${tasks[idx].title}" → ${nextDay.slice(0, 3)} ${formatTime12h(nextStart)}–${formatTime12h(nextEnd)}`
            );
          }
        }
        break;
      }

      case 'rename_task':
      case 'update_task': {
        const indices = findMatchingTaskIndices(tasks, {
          taskId: op.taskId,
          matchTitle: op.matchTitle || op.title,
          dayOfWeek: rawOp.dayOfWeek || rawOp.day || op.fromDayOfWeek,
          viewedWeekKey,
        });
        if (indices.length > 0) {
          for (const idx of indices) {
            const cur = tasks[idx];
            const updatedTitle = op.newTitle ? op.newTitle.trim() : cur.title;
            const nextStart = op.startTime ? normalizeHHMM(op.startTime, cur.startTime) : cur.startTime;
            const nextEnd = op.endTime ? normalizeHHMM(op.endTime, cur.endTime) : cur.endTime;
            const nextCat = op.category || cur.category;
            tasks[idx] = {
              ...cur,
              title: updatedTitle,
              category: nextCat,
              isFreeTime: nextCat === 'free-time',
              startTime: nextStart,
              endTime: nextEnd,
              priority: op.priority ?? cur.priority,
              notes: op.notes !== undefined ? op.notes : cur.notes,
              teacher: op.teacher !== undefined ? op.teacher : cur.teacher,
              completed: op.completed !== undefined ? op.completed : cur.completed,
              starred: op.starred !== undefined ? op.starred : cur.starred,
              oneWeekOnly: op.oneWeekOnly !== undefined ? op.oneWeekOnly : cur.oneWeekOnly,
              customColor: op.customColor !== undefined ? op.customColor : cur.customColor,
            };
            changedCount += 1;
            if (op.newTitle && op.newTitle.trim() !== cur.title) {
              summaryLines.push(`Renamed "${cur.title}" → "${updatedTitle}"`);
            } else {
              summaryLines.push(`Updated "${updatedTitle}"`);
            }
          }
        }
        break;
      }

      case 'clear_completed': {
        const beforeTasks = tasks.length;
        tasks = tasks.filter((t) => !t.completed);
        const beforeTodos = weeklyTodos.length;
        weeklyTodos = weeklyTodos.filter((w) => !w.completed);
        const removed = beforeTasks - tasks.length + (beforeTodos - weeklyTodos.length);
        if (removed > 0) {
          changedCount += removed;
          summaryLines.push(`Cleared ${removed} completed item(s)`);
        }
        break;
      }

      case 'clear_week': {
        const dayFilter = normalizeDayName(rawOp.dayOfWeek || rawOp.day);
        const before = tasks.length;
        tasks = tasks.filter((t) => {
          if (t.inboxUnscheduled) return true;
          if (t.oneWeekOnly && (t.weekKey || getWeekKey(t.dateStr)) !== viewedWeekKey) {
            return true;
          }
          if (dayFilter) {
            return (t.dayOfWeek || getDayOfWeekFromDateStr(t.dateStr)) !== dayFilter;
          }
          return false;
        });
        const removed = before - tasks.length;
        if (removed > 0) {
          changedCount += removed;
          summaryLines.push(
            dayFilter
              ? `Cleared ${removed} slot(s) on ${dayFilter}`
              : `Cleared all ${removed} slot(s) in current week`
          );
        }
        break;
      }

      case 'add_todo': {
        const title = (op.todoTitle || op.title || op.newTitle || '').trim();
        if (!title) break;
        const item: WeeklyTodoTask = {
          id: `wt-ai-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          title,
          category: inferCategory(title, op.category),
          completed: Boolean(op.completed),
          starred: Boolean(op.starred),
          dayOfWeek: normalizeDayName(rawOp.dayOfWeek || rawOp.day) || undefined,
          createdAt: new Date().toISOString(),
        };
        weeklyTodos = [item, ...weeklyTodos];
        changedCount += 1;
        summaryLines.push(`Added weekly target "${title}"`);
        break;
      }

      case 'remove_todo': {
        const q = (op.todoTitle || op.matchTitle || op.title || '').trim().toLowerCase();
        const before = weeklyTodos.length;
        weeklyTodos = weeklyTodos.filter((w) => {
          if (op.todoId && w.id === op.todoId) return false;
          if (q && w.title.toLowerCase().includes(q)) return false;
          return true;
        });
        const removed = before - weeklyTodos.length;
        if (removed > 0) {
          changedCount += removed;
          summaryLines.push(`Removed ${removed} weekly target(s)`);
        }
        break;
      }

      case 'rename_todo':
      case 'toggle_todo': {
        const q = (op.todoTitle || op.matchTitle || op.title || '').trim().toLowerCase();
        weeklyTodos = weeklyTodos.map((w) => {
          const hit = (op.todoId && w.id === op.todoId) || (q && w.title.toLowerCase().includes(q));
          if (!hit) return w;
          changedCount += 1;
          const nextTitle = (op.newTodoTitle || op.newTitle || '').trim() || w.title;
          const nextCompleted =
            canonical === 'toggle_todo'
              ? op.completed !== undefined
                ? op.completed
                : !w.completed
              : op.completed !== undefined
              ? op.completed
              : w.completed;
          summaryLines.push(
            nextTitle !== w.title
              ? `Renamed target "${w.title}" → "${nextTitle}"`
              : `${nextCompleted ? 'Completed' : 'Reopened'} target "${w.title}"`
          );
          return { ...w, title: nextTitle, completed: nextCompleted };
        });
        break;
      }

      case 'add_subject': {
        const name = (op.subjectName || op.title || '').trim();
        if (!name) break;
        const exists = subjects.some((s) => s.name.toLowerCase() === name.toLowerCase());
        if (!exists) {
          subjects = [
            ...subjects,
            {
              id: `sub-ai-${Date.now()}`,
              name,
              color: op.customColor || '#38bdf8',
              weeklyTargetHours: Math.max(1, op.weeklyTargetHours || 10),
              loggedMinutes: 0,
              totalTopics: 12,
              completedTopics: 0,
            },
          ];
          changedCount += 1;
          summaryLines.push(`Added subject "${name}"`);
        }
        break;
      }

      case 'rename_subject': {
        const q = (op.subjectName || op.matchTitle || '').trim().toLowerCase();
        const nextName = (op.newSubjectName || op.newTitle || '').trim();
        if (!nextName) break;
        subjects = subjects.map((s) => {
          const hit = (op.subjectId && s.id === op.subjectId) || (q && s.name.toLowerCase().includes(q));
          if (!hit) return s;
          changedCount += 1;
          summaryLines.push(`Renamed subject "${s.name}" → "${nextName}"`);
          return { ...s, name: nextName };
        });
        break;
      }

      case 'remove_subject': {
        const q = (op.subjectName || op.matchTitle || '').trim().toLowerCase();
        const before = subjects.length;
        subjects = subjects.filter((s) => {
          if (op.subjectId && s.id === op.subjectId) return false;
          if (q && s.name.toLowerCase().includes(q)) return false;
          return true;
        });
        const removed = before - subjects.length;
        if (removed > 0) {
          changedCount += removed;
          summaryLines.push(`Removed ${removed} subject(s)`);
        }
        break;
      }

      case 'navigate_week': {
        if (op.weekTarget) {
          navigateWeekTarget = op.weekTarget;
          summaryLines.push(
            op.weekTarget === 'prev'
              ? 'Switched to Previous Week'
              : op.weekTarget === 'next'
              ? 'Switched to Upcoming Week'
              : 'Switched to Current Week'
          );
        }
        break;
      }
    }
  }

  return {
    updatedStore: {
      ...store,
      activeWeekKey: store.activeWeekKey || getWeekKey(getTodayDateStr()),
      tasks,
      weeklyTodos,
      subjects,
    },
    summaryLines,
    changedCount,
    navigateWeekTarget,
  };
}
