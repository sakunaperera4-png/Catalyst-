import { syncTasksToArchive } from './mapHistoryArchive';

export interface StudyProfile {
  name: string;
  goal: string;
  dailyTargetHours: number;
}

export interface StudySubject {
  id: string;
  name: string;
  color: string;
  weeklyTargetHours: number;
  loggedMinutes: number;
  totalTopics: number;
  completedTopics: number;
}

export interface StudySubtask {
  id: string;
  text: string;
  done: boolean;
}

export type StudyCategoryId =
  | 'sleep'
  | 'biology'
  | 'chemistry'
  | 'physics'
  | 'mcq'
  | 'tuition'
  | 'recall'
  | 'self-study'
  | 'free-time'
  | 'custom';

export interface StudyCategoryDef {
  id: StudyCategoryId;
  label: string;
  shortCode: string;
  color: string;
}

export const STUDY_CATEGORIES: StudyCategoryDef[] = [
  { id: 'sleep', label: 'Sleep / Rest', shortCode: 'SLEEP', color: '#64748B' },
  { id: 'biology', label: 'Biology', shortCode: 'BIOL', color: '#10B981' },
  { id: 'chemistry', label: 'Chemistry', shortCode: 'CHEM', color: '#F59E0B' },
  { id: 'physics', label: 'Physics', shortCode: 'PHYS', color: '#0EA5E9' },
  { id: 'mcq', label: 'Slot ① / MCQ Speed', shortCode: 'SLOT', color: '#A855F7' },
  { id: 'tuition', label: 'Tuition / Live Classes', shortCode: 'TUIT', color: '#6366F1' },
  { id: 'recall', label: 'Active Recall & Short Notes', shortCode: 'RECALL', color: '#EC4899' },
  { id: 'self-study', label: 'Self Study & Tutorials', shortCode: 'SELF', color: '#3B82F6' },
  { id: 'free-time', label: 'Free Time / Break', shortCode: 'FREE', color: '#FFFFFF' },
  { id: 'custom', label: 'Custom Slot', shortCode: 'CUST', color: '#8B5CF6' },
];

export const SLOT_OVERRIDE_COLORS = [
  '#10B981',
  '#14B8A6',
  '#06B6D4',
  '#0EA5E9',
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#D946EF',
  '#EC4899',
  '#F43F5E',
  '#EF4444',
  '#F97316',
  '#F59E0B',
  '#EAB308',
  '#84CC16',
  '#64748B',
];

export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export type DayOfWeekName = (typeof DAYS_OF_WEEK)[number];

export interface StudyTask {
  id: string;
  dateStr: string; // YYYY-MM-DD
  dayOfWeek?: DayOfWeekName;
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
  title: string;
  subjectId: string;
  category?: StudyCategoryId;
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  notifyEnabled: boolean;
  starred?: boolean;
  isFreeTime?: boolean;
  customColor?: string;
  customAlarmEnabled?: boolean;
  customAlarmTime?: string; // HH:MM
  teacher?: string;
  notes?: string;
  subtasks?: StudySubtask[];
  inboxUnscheduled?: boolean;
  oneWeekOnly?: boolean;
  weekKey?: string; // YYYY-MM-DD of Monday of that week
  notifiedKey?: string;
  headsUpKey?: string;
}

export interface StudyMark {
  id: string;
  examName: string;
  subjectId: string;
  category?: StudyCategoryId;
  testType?: string;
  scored: number;
  maxScore: number;
  timeSpentMin?: number;
  weakTopics?: string[];
  notes?: string;
  dateStr: string;
}

export interface StudyRankRecord {
  id: string;
  dateStr: string;
  examTitle: string;
  overallIslandRank: number;
  districtRank: number;
  bioRank: number;
  bioPct: number;
  chemRank: number;
  chemPct: number;
  physicsRank: number;
  physicsPct: number;
  zScore: number;
}

export interface WeeklyTodoTask {
  id: string;
  title: string;
  category: StudyCategoryId;
  completed: boolean;
  starred: boolean;
  dayOfWeek?: DayOfWeekName;
  createdAt: string;
}

export interface PomodoroSession {
  id: string;
  mode: 'focus' | 'short' | 'long';
  durationMin: number;
  subjectId: string;
  completedAt: string;
}

export type StudyPlannerTheme = 'glass' | 'emerald' | 'indigo' | 'sketch';

export interface StudyStore {
  profile: StudyProfile;
  subjects: StudySubject[];
  tasks: StudyTask[];
  marks: StudyMark[];
  pomodoroSessions: PomodoroSession[];
  ranks?: StudyRankRecord[];
  weeklyTodos?: WeeklyTodoTask[];
  plannerTheme?: StudyPlannerTheme;
  sketchMode?: boolean;
  transparentSlotsMode?: boolean;
  activeWeekKey?: string;
  streakDays?: number;
}

export const STUDY_STORAGE_KEY = 'semii_study_planner_v2';
const LEGACY_STUDY_STORAGE_KEY = 'semii_study_planner_v1';

export const BLUE_GLASS_SLOT_BG = 'rgba(56, 189, 248, 0.14)';
export const BLUE_GLASS_SLOT_BORDER = 'rgba(125, 211, 252, 0.44)';

export const QUICK_SCHEDULE_EXAMPLE =
  'Monday 8am-3pm-paper class/8pm-12pm-paper class discussions/thursday6am-10am-bio reverse/1pm-6.30pm-phyicsclass , Saturday hw discussions, Sunday 6am-12am-bio/1pm-6pm-chem';

export const EVERYDAY_SCHEDULE_PRESETS = [
  'everyday/6am-7am-bio',
  'everyday/6am-7am/-bio/8am-9am-chem',
  'everyday/7am-8am-mcq/9pm-10pm-recall',
  'weekdays/6am-7am-physics',
];

export const MINDSET_QUOTES = [
  {
    quote: 'Every master was once a beginner. Every champion was once a contender that refused to give up.',
    author: 'Sylvester Stallone',
    tag: 'PERSISTENCE',
  },
  {
    quote: 'Success is the sum of small efforts, repeated day in and day out.',
    author: 'Robert Collier',
    tag: 'CONSISTENCY',
  },
  {
    quote: 'Do not watch the clock; do what it does. Keep going with focused intention.',
    author: 'Sam Levenson',
    tag: 'MOMENTUM',
  },
  {
    quote: 'The secret of your future is hidden in your daily routine.',
    author: 'Mike Murdock',
    tag: 'DISCIPLINE',
  },
  {
    quote: 'Precision beats speed until speed becomes second nature through active recall.',
    author: 'Study Guild',
    tag: 'MASTERY',
  },
];

export function getTodayDateStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDayOfWeekFromDateStr(dateStr: string): DayOfWeekName {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const jsDay = dt.getDay(); // 0=Sun..6=Sat
  const mapIdx = jsDay === 0 ? 6 : jsDay - 1;
  return DAYS_OF_WEEK[mapIdx];
}

export function getWeekDatesForRef(refDateStr: string): Array<{ dayName: DayOfWeekName; dateStr: string }> {
  const [y, m, d] = refDateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const jsDay = dt.getDay();
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + mondayOffset);
  return DAYS_OF_WEEK.map((dayName, idx) => {
    const cur = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    const ds = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(
      cur.getDate()
    ).padStart(2, '0')}`;
    return { dayName, dateStr: ds };
  });
}

export function shiftDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export function getPrevWeekRefDateStr(refDateStr = getTodayDateStr()): string {
  return shiftDateStr(refDateStr, -7);
}

export interface SuggestedSlotTemplate {
  key: string;
  title: string;
  startTime: string;
  endTime: string;
  category: StudyCategoryId;
  subjectId: string;
  priority: 'high' | 'medium' | 'low';
  notes?: string;
}

export const SUGGESTED_WEEK_SLOTS: SuggestedSlotTemplate[] = [
  {
    key: 'sug-morning-bio',
    title: 'Biology — Active Recall & Key Diagrams',
    startTime: '06:30',
    endTime: '08:00',
    category: 'biology',
    subjectId: 'sub-bio',
    priority: 'high',
    notes: 'Suggested morning focus block',
  },
  {
    key: 'sug-chem-mcq',
    title: 'Chemistry — Timed MCQ Speed Drill',
    startTime: '09:00',
    endTime: '10:30',
    category: 'chemistry',
    subjectId: 'sub-chem',
    priority: 'high',
    notes: 'Suggested practice block',
  },
  {
    key: 'sug-phys-problems',
    title: 'Physics — Structured Problem Solving',
    startTime: '14:00',
    endTime: '16:00',
    category: 'physics',
    subjectId: 'sub-phys',
    priority: 'high',
    notes: 'Suggested afternoon deep work',
  },
  {
    key: 'sug-recall-review',
    title: 'Short Notes & Mistake Log Review',
    startTime: '19:00',
    endTime: '20:30',
    category: 'recall',
    subjectId: 'sub-general',
    priority: 'medium',
    notes: 'Suggested evening recap',
  },
];

export function createSuggestedTaskForDay(
  template: SuggestedSlotTemplate,
  dayName: DayOfWeekName,
  refDateStr = getTodayDateStr()
): StudyTask {
  const week = getWeekDatesForRef(refDateStr);
  const weekKey = week[0].dateStr;
  const dateStr = week.find((w) => w.dayName === dayName)?.dateStr || refDateStr;
  return {
    id: `sug-${template.key}-${weekKey}-${dayName.slice(0, 3)}-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    dateStr,
    dayOfWeek: dayName,
    startTime: template.startTime,
    endTime: template.endTime,
    title: template.title,
    subjectId: template.subjectId,
    category: template.category,
    priority: template.priority,
    completed: false,
    notifyEnabled: true,
    notes: template.notes,
    oneWeekOnly: true,
    weekKey,
  };
}

export function addDaysToDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export function getWeekKey(refDateStr = getTodayDateStr()): string {
  return getWeekDatesForRef(refDateStr)[0].dateStr;
}

export function formatWeekRangeLabel(refDateStr: string): string {
  const dates = getWeekDatesForRef(refDateStr);
  const first = dates[0].dateStr;
  const last = dates[6].dateStr;
  const [fy, fm, fd] = first.split('-').map(Number);
  const [ly, lm, ld] = last.split('-').map(Number);
  const fDt = new Date(fy, (fm || 1) - 1, fd || 1);
  const lDt = new Date(ly, (lm || 1) - 1, ld || 1);
  const fLabel = fDt.toLocaleDateString([], { month: 'short', day: 'numeric' });
  const lLabel = lDt.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  return `${fLabel} – ${lLabel}`;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

export function getTaskDurationMinutes(startTime: string, endTime: string): number {
  const s = timeToMinutes(startTime);
  let e = timeToMinutes(endTime);
  if (e === 0 && endTime === '00:00' && s > 0) {
    e = 24 * 60;
  }
  if (e <= s) {
    e += 24 * 60;
  }
  return Math.max(15, Math.min(24 * 60, e - s));
}

export function formatTime12h(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  const h = Number.isFinite(hRaw) ? hRaw : 0;
  const m = Number.isFinite(mRaw) ? mRaw : 0;
  const suffix = h >= 12 && h < 24 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function getCategoryMeta(cat?: StudyCategoryId): StudyCategoryDef {
  return STUDY_CATEGORIES.find((c) => c.id === cat) || STUDY_CATEGORIES[7];
}

export function getWorkEmoji(cat?: StudyCategoryId, title = ''): string {
  const t = title.toLowerCase();
  if (cat === 'sleep' || t.includes('sleep') || t.includes('nap')) return '🛌';
  if (cat === 'free-time' || t.includes('break') || t.includes('free')) return '☕';
  if (cat === 'biology' || t.includes('bio')) return '🧬';
  if (cat === 'chemistry' || t.includes('chem')) return '⚗️';
  if (cat === 'physics' || t.includes('phys')) return '⚛️';
  if (cat === 'mcq' || t.includes('mcq')) return '⚡';
  if (cat === 'tuition' || t.includes('paper') || t.includes('class') || t.includes('school')) return '🎓';
  if (cat === 'recall' || t.includes('reverse') || t.includes('recall')) return '🧠';
  if (cat === 'self-study' || t.includes('hw') || t.includes('tute')) return '📖';
  return '📚';
}

function inferCategoryFromTitle(title: string): StudyCategoryId {
  const t = title.toLowerCase();
  if (t.includes('sleep') || t.includes('nap')) return 'sleep';
  if (t.includes('free') || t.includes('break')) return 'free-time';
  if (t.includes('mcq')) return 'mcq';
  if (t.includes('reverse') || t.includes('recall') || t.includes('short note')) return 'recall';
  if (t.includes('paper class') || t.includes('live class') || t.includes('tuition') || t.includes('school')) {
    return 'tuition';
  }
  if (t.includes('bio')) return 'biology';
  if (t.includes('chem')) return 'chemistry';
  if (t.includes('phy')) return 'physics';
  if (t.includes('hw') || t.includes('discussion') || t.includes('tute')) return 'self-study';
  return 'self-study';
}

function cleanSlotTitle(raw: string): string {
  let s = raw
    .replace(/^[-–—:\s]+/, '')
    .replace(/[-–—:\s]+$/, '')
    .replace(/\bphyicsclass\b/gi, 'Physics Class')
    .replace(/\bphyics\b/gi, 'Physics')
    .trim();
  if (!s) return 'Study Session';
  return s
    .split(/\s+/)
    .map((word) => {
      const low = word.toLowerCase();
      if (low === 'hw' || low === 'mcq' || low === 'bio' || low === 'chem') {
        return low === 'hw' || low === 'mcq' ? low.toUpperCase() : low[0].toUpperCase() + low.slice(1);
      }
      return word[0].toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function to24h(hourRaw: number, minRaw: number, ampm?: string): string {
  let h = hourRaw;
  const m = Math.max(0, Math.min(59, minRaw || 0));
  if (ampm) {
    const ap = ampm.toLowerCase();
    if (ap === 'am') {
      if (h === 12) h = 0;
    } else if (ap === 'pm') {
      if (h < 12) h += 12;
    }
  }
  h = Math.max(0, Math.min(23, h));
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const DAY_ALIASES: Array<{ rx: RegExp; day: DayOfWeekName }> = [
  { rx: /^(?:monday|mon)\b/i, day: 'Monday' },
  { rx: /^(?:tuesday|tue|tues)\b/i, day: 'Tuesday' },
  { rx: /^(?:wednesday|wed)\b/i, day: 'Wednesday' },
  { rx: /^(?:thursday|thurs|thur|thu)\b/i, day: 'Thursday' },
  { rx: /^(?:friday|fri)\b/i, day: 'Friday' },
  { rx: /^(?:saturday|sat)\b/i, day: 'Saturday' },
  { rx: /^(?:sunday|sun)\b/i, day: 'Sunday' },
];

const ALL_DAYS_LIST: DayOfWeekName[] = [...DAYS_OF_WEEK];
const WEEKDAYS_LIST: DayOfWeekName[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const WEEKEND_LIST: DayOfWeekName[] = ['Saturday', 'Sunday'];

// Detects multi-day or single-day prefix even if attached to digit like "everyday6am-7am-bio" or "thursday6am-10am-bio reverse"
const MULTI_DAY_RX =
  /^(everyday|every\s+day|daily|all\s+days|alldays|whole\s+week|full\s+week|weekdays|weekday|weekends|weekend)(?=[\s\d:/,-]|$)/i;

const ATTACHED_DAY_RX =
  /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues|tue|wed|thurs|thur|thu|fri|sat|sun)(?=[\s\d:/,-]|$)/i;

function normalizeDayPrefix(chunk: string): { days: DayOfWeekName[] | null; rest: string } {
  const trimmed = chunk.trim();
  const multiMatch = trimmed.match(MULTI_DAY_RX);
  if (multiMatch) {
    const token = multiMatch[1];
    const low = token.toLowerCase().replace(/\s+/g, ' ');
    const days =
      low.startsWith('weekday')
        ? WEEKDAYS_LIST
        : low.startsWith('weekend')
        ? WEEKEND_LIST
        : ALL_DAYS_LIST;
    const rest = trimmed.slice(token.length).replace(/^[\s:/,-]+/, '').trim();
    return { days, rest };
  }

  const match = trimmed.match(ATTACHED_DAY_RX);
  if (!match) return { days: null, rest: trimmed };
  const token = match[1];
  const matched = DAY_ALIASES.find((d) => d.rx.test(token));
  if (!matched) return { days: null, rest: trimmed };
  const rest = trimmed.slice(token.length).replace(/^[\s:/,-]+/, '').trim();
  return { days: [matched.day], rest };
}

/**
 * Parses natural schedule shorthand strings such as:
 * - "everyday/6am-7am-bio"
 * - "everyday/6am-7am/-bio/8am-9am-chem"
 * - "monday/6am-7am/-bio/8am-9am-chem"
 * - "Monday 8am-3pm-paper class/8pm-12pm-paper class discussions/thursday6am-10am-bio reverse/1pm-6.30pm-phyicsclass , Saturday hw discussions, Sunday 6am-12am-bio/1pm-6pm-chem"
 */
export function parseQuickScheduleText(
  input: string,
  refDateStr = getTodayDateStr(),
  options?: { oneWeekOnly?: boolean; defaultDay?: DayOfWeekName }
): StudyTask[] {
  const weekDates = getWeekDatesForRef(refDateStr);
  const weekKey = weekDates[0].dateStr;
  const dayDate = (day: DayOfWeekName) => weekDates.find((w) => w.dayName === day)?.dateStr || refDateStr;

  const rawChunks = input
    .split(/[/,;\n]+/)
    .map((c) => c.trim())
    .filter(Boolean);

  let currentDays: DayOfWeekName[] = [options?.defaultDay || getDayOfWeekFromDateStr(refDateStr)];
  let pendingTime: { startTime: string; endTime: string } | null = null;
  const parsed: StudyTask[] = [];
  const usedDayDefaultOffsets: Record<string, number> = {};

  const timeRangeRx =
    /^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\s*[-–—to]+\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\b(.*)$/i;

  rawChunks.forEach((rawChunk, idx) => {
    const { days, rest } = normalizeDayPrefix(rawChunk);
    if (days && days.length > 0) {
      currentDays = days;
      pendingTime = null;
    }
    const body = rest.trim();
    if (!body) return;

    const tm = body.match(timeRangeRx);
    if (tm) {
      const sh = Number(tm[1]);
      const sm = Number(tm[2] || 0);
      const sap = tm[3];
      const eh = Number(tm[4]);
      const em = Number(tm[5] || 0);
      const eap = tm[6] || sap;

      const startTime = to24h(sh, sm, sap);
      let endTime = to24h(eh, em, eap);

      // Handle common shorthand like "8pm-12pm" or "6am-12am" meaning midnight
      if (eap?.toLowerCase() === 'pm' && eh === 12 && sh >= 1 && sh <= 11 && sap?.toLowerCase() === 'pm') {
        endTime = '00:00';
      }

      const trailingTitle = tm[7].replace(/^[-–—:\s]+/, '').trim();
      if (!trailingTitle) {
        pendingTime = { startTime, endTime };
        return;
      }

      const title = cleanSlotTitle(trailingTitle);
      const category = inferCategoryFromTitle(title);
      currentDays.forEach((dayName) => {
        parsed.push({
          id: `qslot-${Date.now()}-${idx}-${dayName.slice(0, 3)}-${Math.random().toString(36).slice(2, 6)}`,
          dateStr: dayDate(dayName),
          dayOfWeek: dayName,
          startTime,
          endTime,
          title,
          subjectId: '',
          category,
          priority: category === 'sleep' || category === 'free-time' ? 'low' : 'high',
          completed: false,
          notifyEnabled: true,
          oneWeekOnly: options?.oneWeekOnly ?? true,
          weekKey,
        });
      });
      pendingTime = null;
      return;
    }

    // No time range in this chunk
    const title = cleanSlotTitle(body);
    const category = inferCategoryFromTitle(title);

    if (pendingTime) {
      currentDays.forEach((dayName) => {
        parsed.push({
          id: `qslot-${Date.now()}-${idx}-${dayName.slice(0, 3)}-${Math.random().toString(36).slice(2, 6)}`,
          dateStr: dayDate(dayName),
          dayOfWeek: dayName,
          startTime: pendingTime!.startTime,
          endTime: pendingTime!.endTime,
          title,
          subjectId: '',
          category,
          priority: category === 'sleep' || category === 'free-time' ? 'low' : 'high',
          completed: false,
          notifyEnabled: true,
          oneWeekOnly: options?.oneWeekOnly ?? true,
          weekKey,
        });
      });
      pendingTime = null;
      return;
    }

    // No time specified at all (e.g., "Saturday hw discussions") -> assign clean daytime block
    currentDays.forEach((dayName) => {
      const offsetCount = usedDayDefaultOffsets[dayName] || 0;
      usedDayDefaultOffsets[dayName] = offsetCount + 1;
      const startH = Math.min(20, 9 + offsetCount * 3);
      const endH = Math.min(23, startH + 3);
      parsed.push({
        id: `qslot-${Date.now()}-${idx}-${dayName.slice(0, 3)}-${Math.random().toString(36).slice(2, 6)}`,
        dateStr: dayDate(dayName),
        dayOfWeek: dayName,
        startTime: `${String(startH).padStart(2, '0')}:00`,
        endTime: `${String(endH).padStart(2, '0')}:00`,
        title,
        subjectId: '',
        category,
        priority: 'high',
        completed: false,
        notifyEnabled: true,
        oneWeekOnly: options?.oneWeekOnly ?? true,
        weekKey,
      });
    });
  });

  return parsed;
}

export function refreshStudyStoreForWeek(
  store: StudyStore,
  targetRefDateStr = getTodayDateStr(),
  force = false
): { updated: StudyStore; refreshed: boolean } {
  const newWeekDates = getWeekDatesForRef(targetRefDateStr);
  const newWeekKey = newWeekDates[0].dateStr;
  if (!force && store.activeWeekKey === newWeekKey) {
    return { updated: store, refreshed: false };
  }

  // Preserve previous week's tasks on their own weekKey so they remain viewable in Previous Week,
  // and leave the new Monday week completely BLANK (users only add suggested items if desired).
  const preservedTasks = store.tasks.map((t) => {
    const day = t.dayOfWeek || getDayOfWeekFromDateStr(t.dateStr);
    const taskWeekKey = t.weekKey || getWeekKey(t.dateStr);
    return {
      ...t,
      dayOfWeek: day,
      weekKey: taskWeekKey,
      oneWeekOnly: true,
    };
  });

  const refreshedTodos = (store.weeklyTodos || []).map((w) => ({
    ...w,
    completed: false,
  }));

  return {
    refreshed: true,
    updated: {
      ...store,
      activeWeekKey: newWeekKey,
      tasks: preservedTasks,
      weeklyTodos: refreshedTodos,
    },
  };
}

export function createEmptyStudyStore(defaultName = ''): StudyStore {
  const currentWeekKey = getWeekKey(getTodayDateStr());
  return {
    profile: {
      name: defaultName,
      goal: '',
      dailyTargetHours: 6,
    },
    subjects: [],
    tasks: [],
    marks: [],
    pomodoroSessions: [],
    ranks: [],
    weeklyTodos: [],
    plannerTheme: 'glass',
    sketchMode: false,
    transparentSlotsMode: true,
    activeWeekKey: currentWeekKey,
    streakDays: 1,
  };
}

const PREV_WEEK_BLANK_MIGRATION_PREFIX = 'semii_prev_week_blank_v2_';

export function loadStudyStore(defaultName = ''): StudyStore {
  const todayStr = getTodayDateStr();
  const currentWeekKey = getWeekKey(todayStr);
  const prevWeekRefDateStr = getPrevWeekRefDateStr(todayStr);
  const prevWeekDates = getWeekDatesForRef(prevWeekRefDateStr);
  const prevWeekKey = prevWeekDates[0].dateStr;
  const migrationFlagKey = `${PREV_WEEK_BLANK_MIGRATION_PREFIX}${currentWeekKey}`;

  let store: StudyStore = createEmptyStudyStore(defaultName);
  try {
    if (window.localStorage.getItem(LEGACY_STUDY_STORAGE_KEY)) {
      window.localStorage.removeItem(LEGACY_STUDY_STORAGE_KEY);
    }
    const raw = window.localStorage.getItem(STUDY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StudyStore>;
      const base: StudyStore = {
        profile: {
          name: parsed.profile?.name ?? defaultName,
          goal: parsed.profile?.goal ?? '',
          dailyTargetHours: parsed.profile?.dailyTargetHours ?? 6,
        },
        subjects: Array.isArray(parsed.subjects) ? parsed.subjects : [],
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        marks: Array.isArray(parsed.marks) ? parsed.marks : [],
        pomodoroSessions: Array.isArray(parsed.pomodoroSessions) ? parsed.pomodoroSessions : [],
        ranks: Array.isArray(parsed.ranks) ? parsed.ranks : [],
        weeklyTodos: Array.isArray(parsed.weeklyTodos) ? parsed.weeklyTodos : [],
        plannerTheme: parsed.plannerTheme || 'glass',
        sketchMode: Boolean(parsed.sketchMode),
        transparentSlotsMode:
          typeof parsed.transparentSlotsMode === 'boolean' ? parsed.transparentSlotsMode : true,
        activeWeekKey: parsed.activeWeekKey || currentWeekKey,
        streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : 1,
      };
      store = refreshStudyStoreForWeek(base, todayStr, false).updated;
    }
  } catch {
    // ignore corrupted storage
  }

  // One-time migration for the requested workflow:
  // - Move this week's existing work onto the PREVIOUS week so nothing is lost
  // - Keep the ONGOING week completely BLANK (new weeks start on Monday blank with suggested-only options)
  try {
    if (!window.localStorage.getItem(migrationFlagKey)) {
      const prevDayDate = (day: DayOfWeekName) =>
        prevWeekDates.find((w) => w.dayName === day)?.dateStr || prevWeekRefDateStr;

      const migratedTasks: StudyTask[] = store.tasks.map((t) => {
        if (t.inboxUnscheduled) return t;
        const wk = t.weekKey || getWeekKey(t.dateStr);
        if (wk === currentWeekKey) {
          const day = t.dayOfWeek || getDayOfWeekFromDateStr(t.dateStr);
          return {
            ...t,
            dayOfWeek: day,
            dateStr: prevDayDate(day),
            weekKey: prevWeekKey,
            oneWeekOnly: true,
          };
        }
        return {
          ...t,
          weekKey: wk,
          oneWeekOnly: true,
        };
      });

      const hasPrevWeekWork = migratedTasks.some(
        (t) => !t.inboxUnscheduled && (t.weekKey || getWeekKey(t.dateStr)) === prevWeekKey
      );

      let finalTasks = migratedTasks;
      let finalSubjects = store.subjects;
      let finalTodos = store.weeklyTodos || [];

      if (!hasPrevWeekWork) {
        const bundle = createThisWeekNotesBundle(prevWeekRefDateStr);
        finalTasks = [...migratedTasks, ...bundle.tasks];
        if (finalSubjects.length === 0) finalSubjects = bundle.subjects;
        if (finalTodos.length === 0) finalTodos = bundle.weeklyTodos;
      }

      store = {
        ...store,
        subjects: finalSubjects,
        tasks: finalTasks,
        weeklyTodos: finalTodos,
        activeWeekKey: currentWeekKey,
      };
      window.localStorage.setItem(migrationFlagKey, '1');
      saveStudyStore(store);
    }
  } catch {
    // ignore storage errors
  }

  return store;
}

export function saveStudyStore(store: StudyStore): void {
  try {
    syncTasksToArchive(store.tasks || []);
    window.localStorage.setItem(STUDY_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
}

export function createSample24x7Bundle(refDateStr = getTodayDateStr()): Pick<
  StudyStore,
  'subjects' | 'tasks' | 'marks' | 'ranks' | 'weeklyTodos' | 'streakDays' | 'activeWeekKey'
> {
  const week = getWeekDatesForRef(refDateStr);
  const weekKey = week[0].dateStr;
  const dayDate = (day: DayOfWeekName) => week.find((w) => w.dayName === day)?.dateStr || refDateStr;

  const subjects: StudySubject[] = [
    {
      id: 'sub-bio',
      name: 'Biology',
      color: '#10B981',
      weeklyTargetHours: 24,
      loggedMinutes: 420,
      totalTopics: 14,
      completedTopics: 9,
    },
    {
      id: 'sub-chem',
      name: 'Chemistry',
      color: '#F59E0B',
      weeklyTargetHours: 24,
      loggedMinutes: 390,
      totalTopics: 16,
      completedTopics: 10,
    },
    {
      id: 'sub-phys',
      name: 'Physics',
      color: '#0EA5E9',
      weeklyTargetHours: 20,
      loggedMinutes: 340,
      totalTopics: 12,
      completedTopics: 8,
    },
    {
      id: 'sub-mcq',
      name: 'Slot ① / MCQ Speed',
      color: '#A855F7',
      weeklyTargetHours: 10,
      loggedMinutes: 210,
      totalTopics: 20,
      completedTopics: 14,
    },
    {
      id: 'sub-tuit',
      name: 'Tuition / Live Classes',
      color: '#6366F1',
      weeklyTargetHours: 28,
      loggedMinutes: 540,
      totalTopics: 10,
      completedTopics: 7,
    },
  ];

  const mk = (
    id: string,
    dayOfWeek: DayOfWeekName,
    startTime: string,
    endTime: string,
    title: string,
    category: StudyCategoryId,
    subjectId: string,
    opts?: Partial<StudyTask>
  ): StudyTask => ({
    id,
    dateStr: dayDate(dayOfWeek),
    dayOfWeek,
    startTime,
    endTime,
    title,
    subjectId,
    category,
    priority: category === 'sleep' || category === 'free-time' ? 'low' : 'high',
    completed: false,
    notifyEnabled: category !== 'sleep',
    starred: category === 'tuition' || category === 'mcq',
    isFreeTime: category === 'free-time',
    subtasks: opts?.subtasks,
    teacher: opts?.teacher,
    notes: opts?.notes,
    weekKey,
  });

  const tasks: StudyTask[] = [
    // Monday (Includes Paper Class 8am-3pm & Paper Class Discussions 8pm-12am)
    mk('t-mon-1', 'Monday', '00:00', '02:00', 'BIO Recall Paper + Past Papers', 'biology', 'sub-bio', {
      notes: 'BIO recall paper + past papers (2h)',
    }),
    mk('t-mon-2', 'Monday', '02:00', '06:00', 'SLEEP', 'sleep', '', { notes: 'Deep Rest & Sleep (4h)' }),
    mk('t-mon-3', 'Monday', '06:00', '08:00', 'Physics MCQ & Morning Prep', 'physics', 'sub-phys', {
      notes: 'Physics review & daily keep-up problems (2h)',
    }),
    mk('t-mon-4', 'Monday', '08:00', '15:00', 'Paper Class', 'tuition', 'sub-tuit', {
      notes: 'Monday Paper Class Session (8:00 AM - 3:00 PM)',
    }),
    mk('t-mon-5', 'Monday', '15:00', '16:30', 'Rest & Recharge', 'sleep', '', { notes: 'Afternoon Rest (1.5h)' }),
    mk('t-mon-6', 'Monday', '16:30', '19:30', 'CHEM Past Paper MCQ & Notes', 'chemistry', 'sub-chem', {
      notes: 'CHEM past paper MCQ & short notes',
    }),
    mk('t-mon-7', 'Monday', '20:00', '00:00', 'Paper Class Discussions', 'tuition', 'sub-tuit', {
      notes: 'Paper Class Discussions (8:00 PM - 12:00 AM)',
    }),

    // Tuesday
    mk('t-tue-1', 'Tuesday', '00:00', '01:30', 'Targeted Study Slot', 'self-study', 'sub-phys'),
    mk('t-tue-2', 'Tuesday', '01:30', '06:30', 'SLEEP', 'sleep', ''),
    mk('t-tue-3', 'Tuesday', '06:30', '07:00', 'Morning Prep & Rest', 'free-time', '', {
      notes: 'Morning refresh & transition (30m)',
    }),
    mk('t-tue-4', 'Tuesday', '07:00', '10:00', 'MUTHUGALA SIR PAPERS', 'biology', 'sub-bio', {
      teacher: 'Muthugala Sir',
      notes: 'Muthugala Sir Biology past papers analysis (3h)',
    }),
    mk('t-tue-5', 'Tuesday', '10:00', '13:00', 'Chemistry Ongoing & Past Theory', 'chemistry', 'sub-chem'),
    mk('t-tue-6', 'Tuesday', '14:00', '16:00', 'Bio Past Paper MCQ', 'biology', 'sub-bio'),
    mk('t-tue-7', 'Tuesday', '16:00', '18:00', 'PHYSICS Weekly Theories', 'physics', 'sub-phys'),
    mk('t-tue-8', 'Tuesday', '18:30', '22:30', 'BIO / PHYSICS Live Class (Wellala Sir)', 'tuition', 'sub-tuit', {
      teacher: 'Wellala Sir',
    }),

    // Wednesday
    mk('t-wed-1', 'Wednesday', '00:00', '02:00', 'PHYSICS MCQ', 'physics', 'sub-phys'),
    mk('t-wed-2', 'Wednesday', '02:00', '06:00', 'SLEEP', 'sleep', ''),
    mk('t-wed-3', 'Wednesday', '07:00', '15:00', 'SCHOOL', 'tuition', 'sub-tuit'),
    mk('t-wed-4', 'Wednesday', '15:00', '16:00', 'SLEEP', 'sleep', ''),
    mk('t-wed-5', 'Wednesday', '16:00', '19:00', 'Tutes & Weekly Theories PHYSICS', 'physics', 'sub-phys'),
    mk('t-wed-6', 'Wednesday', '19:00', '22:00', 'BIO Weekly Theories', 'biology', 'sub-bio'),
    mk('t-wed-7', 'Wednesday', '22:00', '00:00', 'Physics for Paper', 'physics', 'sub-phys'),

    // Thursday (Includes 6am-10am Bio Reverse & 1pm-6:30pm Physics Class)
    mk('t-thu-1', 'Thursday', '00:00', '02:00', 'PHYSICS Study Pre', 'physics', 'sub-phys'),
    mk('t-thu-2', 'Thursday', '02:00', '06:00', 'SLEEP', 'sleep', ''),
    mk('t-thu-3', 'Thursday', '06:00', '10:00', 'Bio Reverse', 'recall', 'sub-bio', {
      notes: 'Thursday Biology Reverse Session (6:00 AM - 10:00 AM)',
    }),
    mk('t-thu-4', 'Thursday', '10:00', '12:30', 'CHEM Paper Practice', 'chemistry', 'sub-chem'),
    mk('t-thu-5', 'Thursday', '13:00', '18:30', 'Physics Class', 'physics', 'sub-phys', {
      notes: 'Thursday Physics Class (1:00 PM - 6:30 PM)',
    }),
    mk('t-thu-6', 'Thursday', '19:00', '22:00', 'Reverse Class + Chamara Sir Tutes HW', 'tuition', 'sub-tuit', {
      teacher: 'Chamara Sir',
    }),

    // Friday
    mk('t-fri-1', 'Friday', '00:00', '05:00', 'SLEEP', 'sleep', ''),
    mk('t-fri-2', 'Friday', '05:00', '07:00', 'Bio Past Paper MCQ Study', 'biology', 'sub-bio'),
    mk('t-fri-3', 'Friday', '08:00', '15:00', 'SCHOOL', 'tuition', 'sub-tuit'),
    mk('t-fri-4', 'Friday', '15:00', '20:00', 'PHYSICS Class + Rev', 'tuition', 'sub-tuit'),
    mk('t-fri-5', 'Friday', '20:00', '23:00', 'Muthugala Theory Study & Bio Session ①', 'biology', 'sub-bio'),
    mk('t-fri-6', 'Friday', '23:00', '00:00', 'Free Break', 'free-time', ''),

    // Saturday (Includes HW Discussions)
    mk('t-sat-1', 'Saturday', '00:00', '05:00', 'SLEEP', 'sleep', ''),
    mk('t-sat-2', 'Saturday', '05:00', '08:00', 'Free Last Week Physics', 'physics', 'sub-phys'),
    mk('t-sat-3', 'Saturday', '08:00', '12:00', 'HW Discussions', 'self-study', 'sub-tuit', {
      notes: 'Saturday Homework Discussions & Problem Clearing',
    }),
    mk('t-sat-4', 'Saturday', '12:00', '18:00', 'Bio Paper 1 & Past Study', 'biology', 'sub-bio'),
    mk('t-sat-5', 'Saturday', '18:00', '21:00', 'Chem Past Paper MCQ', 'chemistry', 'sub-chem'),
    mk('t-sat-6', 'Saturday', '21:00', '23:00', 'Physics Past Paper MCQs', 'physics', 'sub-phys'),

    // Sunday (Includes 6am-12pm Bio & 1pm-6pm Chem)
    mk('t-sun-1', 'Sunday', '00:00', '02:00', 'Chem Pre Lessons', 'chemistry', 'sub-chem'),
    mk('t-sun-2', 'Sunday', '02:00', '06:00', 'SLEEP', 'sleep', ''),
    mk('t-sun-3', 'Sunday', '06:00', '12:00', 'Bio', 'biology', 'sub-bio', {
      notes: 'Sunday Biology Deep Session (6:00 AM - 12:00 PM)',
      subtasks: [
        { id: 'st-1', text: 'Review diagrams & labeling', done: true },
        { id: 'st-2', text: 'Short notes enzyme pathways', done: false },
        { id: 'st-3', text: '20 rapid-fire recall questions', done: false },
      ],
    }),
    mk('t-sun-4', 'Sunday', '13:00', '18:00', 'Chem', 'chemistry', 'sub-chem', {
      notes: 'Sunday Chemistry Session (1:00 PM - 6:00 PM)',
    }),
    mk('t-sun-5', 'Sunday', '18:30', '21:00', 'Bio Class Muthugala (Muthugala Sir)', 'biology', 'sub-bio', {
      teacher: 'Muthugala Sir',
    }),
    mk('t-sun-6', 'Sunday', '21:00', '00:00', 'CHEM Past Theory Study', 'chemistry', 'sub-chem'),
  ];

  const weeklyTodos: WeeklyTodoTask[] = [
    {
      id: 'wt-1',
      title: 'Bio Study Sessions ① & Resource Book Deep Recall',
      category: 'biology',
      completed: false,
      starred: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'wt-2',
      title: 'Chem Paper Discussion & Writing ③ + Weekly ③ & ④',
      category: 'chemistry',
      completed: false,
      starred: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'wt-3',
      title: 'Physics P6 Paper Class & Chamara Sir Homeworks',
      category: 'physics',
      completed: false,
      starred: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'wt-4',
      title: 'Thursday Bio Reverse + 1pm-6:30pm Physics Class',
      category: 'mcq',
      completed: false,
      starred: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'wt-5',
      title: 'Saturday HW Discussions & Sunday Bio/Chem Blocks',
      category: 'tuition',
      completed: false,
      starred: false,
      createdAt: new Date().toISOString(),
    },
  ];

  const marks: StudyMark[] = [
    {
      id: 'm-1',
      examName: 'Biology 2026 Model Paper 01 (Structured & Essay)',
      subjectId: 'sub-bio',
      category: 'biology',
      testType: 'Model Exam',
      scored: 88,
      maxScore: 100,
      timeSpentMin: 175,
      weakTopics: ['Biotechnology', 'Recombinant DNA'],
      notes: 'Strong essay answers; review gene cloning enzyme cuts.',
      dateStr: '2026-08-10',
    },
    {
      id: 'm-2',
      examName: 'Chemistry Organic Reactions & Mechanisms Unit Test',
      subjectId: 'sub-chem',
      category: 'chemistry',
      testType: 'Unit Quiz',
      scored: 44,
      maxScore: 50,
      timeSpentMin: 55,
      weakTopics: ['Grignard Reagents', 'Aldol Condensation'],
      notes: 'Excellent reaction pathways; improved speed.',
      dateStr: '2026-08-15',
    },
    {
      id: 'm-3',
      examName: 'Physics Applied Mechanics & Waves Full Paper',
      subjectId: 'sub-phys',
      category: 'physics',
      testType: 'Full Paper',
      scored: 82,
      maxScore: 100,
      timeSpentMin: 180,
      weakTopics: ['Rotational Dynamics', 'Doppler Effect'],
      notes: 'Physics calculation accuracy improved.',
      dateStr: '2026-08-20',
    },
    {
      id: 'm-4',
      examName: 'Slot ① Daily 50 MCQ Speed Challenge #14',
      subjectId: 'sub-mcq',
      category: 'mcq',
      testType: 'MCQ Sprint',
      scored: 47,
      maxScore: 50,
      timeSpentMin: 52,
      weakTopics: ['Electrochemistry MCQs'],
      notes: 'Completed in under 55 mins; great speed.',
      dateStr: '2026-08-25',
    },
    {
      id: 'm-5',
      examName: 'Pre-Session Comprehensive Term Paper',
      subjectId: 'sub-bio',
      category: 'biology',
      testType: 'Term Exam',
      scored: 91,
      maxScore: 100,
      timeSpentMin: 165,
      weakTopics: ['Plant Physiology'],
      notes: 'High accuracy across structured section.',
      dateStr: '2026-08-31',
    },
  ];

  const ranks: StudyRankRecord[] = [
    {
      id: 'rk-1',
      dateStr: '2026-08-05',
      examTitle: 'Mid-Year Comprehensive Combined Revision Exam',
      overallIslandRank: 42,
      districtRank: 8,
      bioRank: 35,
      bioPct: 88,
      chemRank: 48,
      chemPct: 82,
      physicsRank: 45,
      physicsPct: 84,
      zScore: 1.85,
    },
    {
      id: 'rk-2',
      dateStr: '2026-08-16',
      examTitle: 'Model Paper Series #01 (Island-Wide Test)',
      overallIslandRank: 26,
      districtRank: 5,
      bioRank: 18,
      bioPct: 92,
      chemRank: 30,
      chemPct: 86,
      physicsRank: 28,
      physicsPct: 89,
      zScore: 2.15,
    },
    {
      id: 'rk-3',
      dateStr: '2026-08-28',
      examTitle: 'August 2026 Grand Simulation Paper',
      overallIslandRank: 14,
      districtRank: 2,
      bioRank: 8,
      bioPct: 95,
      chemRank: 18,
      chemPct: 90,
      physicsRank: 19,
      physicsPct: 93,
      zScore: 2.38,
    },
  ];

  return {
    subjects,
    tasks,
    marks,
    ranks,
    weeklyTodos,
    streakDays: 7,
    activeWeekKey: weekKey,
  };
}

/**
 * Organized 24/7 Weekly Study & Routine Plan from handwritten notes — scoped STRICTLY
 * to the target week (`oneWeekOnly: true`) so previous and upcoming weeks stay clean.
 */
export function createThisWeekNotesBundle(refDateStr = getTodayDateStr()): {
  subjects: StudySubject[];
  tasks: StudyTask[];
  weeklyTodos: WeeklyTodoTask[];
  activeWeekKey: string;
} {
  const week = getWeekDatesForRef(refDateStr);
  const weekKey = week[0].dateStr;
  const dayDate = (day: DayOfWeekName) => week.find((w) => w.dayName === day)?.dateStr || refDateStr;

  const subjects: StudySubject[] = [
    {
      id: 'sub-chem',
      name: 'Chemistry',
      color: '#F59E0B',
      weeklyTargetHours: 24,
      loggedMinutes: 0,
      totalTopics: 16,
      completedTopics: 0,
    },
    {
      id: 'sub-phys',
      name: 'Physics',
      color: '#0EA5E9',
      weeklyTargetHours: 26,
      loggedMinutes: 0,
      totalTopics: 14,
      completedTopics: 0,
    },
    {
      id: 'sub-bio',
      name: 'Biology',
      color: '#10B981',
      weeklyTargetHours: 25,
      loggedMinutes: 0,
      totalTopics: 15,
      completedTopics: 0,
    },
  ];

  const mk = (
    id: string,
    dayOfWeek: DayOfWeekName,
    startTime: string,
    endTime: string,
    title: string,
    category: StudyCategoryId,
    subjectId: string,
    notes?: string
  ): StudyTask => ({
    id,
    dateStr: dayDate(dayOfWeek),
    dayOfWeek,
    startTime,
    endTime,
    title,
    subjectId,
    category,
    priority: category === 'sleep' || category === 'free-time' ? 'low' : 'high',
    completed: false,
    notifyEnabled: category !== 'sleep',
    starred: category === 'tuition' || category === 'mcq',
    isFreeTime: category === 'free-time',
    notes,
    oneWeekOnly: true,
    weekKey,
  });

  const tasks: StudyTask[] = [
    // MONDAY
    mk('tw-mon-1', 'Monday', '00:00', '06:00', 'Sleep & Rest', 'sleep', '', 'Aligning with 1–6 Sleep start & 6:00 AM wake-up'),
    mk('tw-mon-2', 'Monday', '06:00', '06:30', 'Day Start, Wake Up & Freshen Up', 'free-time', ''),
    mk('tw-mon-3', 'Monday', '06:30', '08:00', 'Chemistry — Weekly Revise', 'chemistry', 'sub-chem', '6:30–8:00 Chem past / weekly revision block'),
    mk('tw-mon-4', 'Monday', '08:00', '10:00', 'Chemistry — Ongoing Topics & Breakfast Break', 'chemistry', 'sub-chem'),
    mk('tw-mon-5', 'Monday', '10:00', '14:00', 'Chemistry — Past Paper MCQs + Term Test Practice', 'chemistry', 'sub-chem', 'With lunch break'),
    mk('tw-mon-6', 'Monday', '14:00', '15:00', 'Rest / Recovery Buffer', 'free-time', ''),
    mk('tw-mon-7', 'Monday', '15:00', '20:00', 'Physics — Master Block', 'physics', 'sub-phys', 'Focused mastery: problem solving & core topics'),
    mk('tw-mon-8', 'Monday', '20:00', '23:00', 'Biology — Full + Weekly Recap', 'biology', 'sub-bio', 'With dinner break'),
    mk('tw-mon-9', 'Monday', '23:00', '00:00', 'Wind Down & Prep for Sleep', 'sleep', ''),

    // TUESDAY
    mk('tw-tue-1', 'Tuesday', '00:00', '06:00', 'Sleep & Rest', 'sleep', ''),
    mk('tw-tue-2', 'Tuesday', '06:00', '08:00', 'Biology — Study & Prepare for Paper Class', 'biology', 'sub-bio', 'With morning routine'),
    mk('tw-tue-3', 'Tuesday', '08:00', '15:00', 'Biology — Paper Class', 'tuition', 'sub-bio'),
    mk('tw-tue-4', 'Tuesday', '15:00', '18:00', 'Break, Meal & Catch-Up Buffer', 'free-time', ''),
    mk('tw-tue-5', 'Tuesday', '18:00', '00:00', 'Flexible Study / Light Review & Wind-Down', 'self-study', 'sub-chem', 'Adjust if 6–8 / 8–10 Chem class & Discussions / 10–12 Phy class fall on Tuesday'),

    // WEDNESDAY
    mk('tw-wed-1', 'Wednesday', '00:00', '06:00', 'Sleep & Rest', 'sleep', ''),
    mk('tw-wed-2', 'Wednesday', '06:00', '06:30', 'Morning Start', 'free-time', ''),
    mk('tw-wed-3', 'Wednesday', '06:30', '12:30', 'Physics — Master Plan Block', 'physics', 'sub-phys', 'With breakfast / mid-morning break'),
    mk('tw-wed-4', 'Wednesday', '12:30', '19:00', 'Biology — Target Papers & Catch-Up', 'biology', 'sub-bio', 'Steady push on target papers + lunch ("pluwan karagamu")'),
    mk('tw-wed-5', 'Wednesday', '19:00', '23:00', 'Chemistry — MCQ & Essay Practice', 'chemistry', 'sub-chem', 'With dinner break'),
    mk('tw-wed-6', 'Wednesday', '23:00', '00:00', 'Wind Down & Sleep Prep', 'sleep', ''),

    // THURSDAY
    mk('tw-thu-1', 'Thursday', '00:00', '06:00', 'Sleep & Rest', 'sleep', ''),
    mk('tw-thu-2', 'Thursday', '06:00', '07:00', 'Morning Routine & Breakfast', 'free-time', ''),
    mk('tw-thu-3', 'Thursday', '07:00', '13:00', 'Physics — Paper Class', 'tuition', 'sub-phys'),
    mk('tw-thu-4', 'Thursday', '13:00', '17:00', 'Physics — Theory Class', 'physics', 'sub-phys'),
    mk('tw-thu-5', 'Thursday', '17:00', '18:00', 'Break & Rest', 'free-time', ''),
    mk('tw-thu-6', 'Thursday', '18:00', '23:00', 'Chemistry — Tutes & Resources Review', 'chemistry', 'sub-chem', 'With dinner break'),
    mk('tw-thu-7', 'Thursday', '23:00', '00:00', 'Wind Down & Sleep Prep', 'sleep', ''),

    // FRIDAY
    mk('tw-fri-1', 'Friday', '00:00', '06:00', 'Sleep & Rest', 'sleep', ''),
    mk('tw-fri-2', 'Friday', '06:00', '06:30', 'Morning Start', 'free-time', ''),
    mk('tw-fri-3', 'Friday', '06:30', '10:30', 'Physics — Revise Lessons & Practice', 'physics', 'sub-phys'),
    mk('tw-fri-4', 'Friday', '10:30', '16:30', 'Biology — Paper Hours & Lunch Break', 'biology', 'sub-bio'),
    mk('tw-fri-5', 'Friday', '16:30', '19:00', 'Chemistry — Paper Practice', 'chemistry', 'sub-chem', '4:30 – 7:00 PM Chem paper'),
    mk('tw-fri-6', 'Friday', '19:00', '23:00', 'Physics — Master Hours & Evening Recap', 'physics', 'sub-phys', 'With dinner break'),
    mk('tw-fri-7', 'Friday', '23:00', '00:00', 'Wind Down & Sleep Prep', 'sleep', ''),

    // SATURDAY
    mk('tw-sat-1', 'Saturday', '00:00', '06:30', 'Sleep & Rest', 'sleep', ''),
    mk('tw-sat-2', 'Saturday', '06:30', '12:30', 'Physics — Time Block (Theory & Problems)', 'physics', 'sub-phys', 'With breakfast break + 10–12 focus mark'),
    mk('tw-sat-3', 'Saturday', '12:30', '15:30', 'Chemistry — Recap & Lunch Break', 'chemistry', 'sub-chem'),
    mk('tw-sat-4', 'Saturday', '15:30', '16:30', 'Rest / Reset Break', 'free-time', ''),
    mk('tw-sat-5', 'Saturday', '16:30', '19:00', 'Chemistry — Paper Practice', 'chemistry', 'sub-chem'),
    mk('tw-sat-6', 'Saturday', '19:00', '23:00', 'Biology & Chemistry — Weekly Theories Review', 'recall', 'sub-bio', 'With dinner break'),
    mk('tw-sat-7', 'Saturday', '23:00', '00:00', 'Wind Down & Sleep Prep', 'sleep', ''),

    // SUNDAY
    mk('tw-sun-1', 'Sunday', '00:00', '06:00', 'Sleep & Rest', 'sleep', ''),
    mk('tw-sun-2', 'Sunday', '06:00', '06:30', 'Chat / Personal Check-In', 'free-time', ''),
    mk('tw-sun-3', 'Sunday', '06:30', '08:00', 'Papers Practice', 'mcq', 'sub-chem'),
    mk('tw-sun-4', 'Sunday', '08:00', '12:00', 'Biology — Class', 'biology', 'sub-bio'),
    mk('tw-sun-5', 'Sunday', '12:00', '17:00', 'Chemistry — Class', 'chemistry', 'sub-chem', '12:00 – 5:00 PM Chem class (adjust to 1:00 PM if needed)'),
    mk('tw-sun-6', 'Sunday', '17:00', '20:00', 'Biology — Study & Dinner Break', 'biology', 'sub-bio'),
    mk('tw-sun-7', 'Sunday', '20:00', '22:00', 'Chemistry — Weekly Things & Wrap-Up', 'chemistry', 'sub-chem'),
    mk('tw-sun-8', 'Sunday', '22:00', '00:00', 'Light Prep for Monday & Sleep', 'sleep', ''),
  ];

  const nowIso = new Date().toISOString();
  const weeklyTodos: WeeklyTodoTask[] = [
    {
      id: 'tw-todo-1',
      title: 'Protect Sleep & Meals: 10–15 min break every 60–90 mins',
      category: 'free-time',
      completed: false,
      starred: true,
      createdAt: nowIso,
    },
    {
      id: 'tw-todo-2',
      title: 'Chemistry: Weekly Revise + Past Paper MCQs + Term Test + Tutes',
      category: 'chemistry',
      completed: false,
      starred: true,
      createdAt: nowIso,
    },
    {
      id: 'tw-todo-3',
      title: 'Physics: Master Block + Paper Class (Thu) + Theory + Revise',
      category: 'physics',
      completed: false,
      starred: true,
      createdAt: nowIso,
    },
    {
      id: 'tw-todo-4',
      title: 'Biology: Paper Class (Tue) + Target Papers + Weekly Recap',
      category: 'biology',
      completed: false,
      starred: false,
      createdAt: nowIso,
    },
    {
      id: 'tw-todo-5',
      title: 'Slot Fixed Paper/Coaching Classes First & Flex Self-Study Recaps',
      category: 'tuition',
      completed: false,
      starred: false,
      createdAt: nowIso,
    },
  ];

  return {
    subjects,
    tasks,
    weeklyTodos,
    activeWeekKey: weekKey,
  };
}
