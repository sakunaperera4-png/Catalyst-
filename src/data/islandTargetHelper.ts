export type IslandHelperModeId = 'fast' | 'general' | 'interactive' | 'deep';
export type IslandHelperRoleId = 'target-coach' | 'deep-tutor' | 'speed-quiz' | 'planner';

export interface IslandTargetStep {
  id: string;
  text: string;
  done: boolean;
}

export interface IslandTargetItem {
  title: string;
  subject: string;
  dueLabel: string;
  checklist: IslandTargetStep[];
  updatedAt: number;
}

export interface IslandChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  modelUsed?: string;
  modeId?: IslandHelperModeId;
  timestamp: string;
}

export interface IslandHelperPrefs {
  mode: IslandHelperModeId;
  role: IslandHelperRoleId;
}

export const ISLAND_HELPER_MODES: Array<{
  id: IslandHelperModeId;
  label: string;
  shortLabel: string;
  modelName: string;
  desc: string;
}> = [
  {
    id: 'fast',
    label: 'Fast · Flash Lite',
    shortLabel: 'Fast',
    modelName: 'gemini-3.5-flash-lite',
    desc: 'Instant answers & quick step lists',
  },
  {
    id: 'general',
    label: 'General · Helium',
    shortLabel: 'General',
    modelName: 'gemini-helium',
    desc: 'Balanced everyday coaching & Q&A',
  },
  {
    id: 'interactive',
    label: 'Interactive · Helium High',
    shortLabel: 'Interactive',
    modelName: 'gemini-helium',
    desc: 'Complex multi-step plans & coaching',
  },
  {
    id: 'deep',
    label: 'Deep · Hydrogen High',
    shortLabel: 'Deep',
    modelName: 'gemini-4-hydrogen',
    desc: 'Deep reasoning, math & root-cause help',
  },
];

export const ISLAND_HELPER_ROLES: Array<{
  id: IslandHelperRoleId;
  label: string;
  shortLabel: string;
  desc: string;
}> = [
  {
    id: 'target-coach',
    label: '1st Target Coach',
    shortLabel: 'Coach',
    desc: 'Keeps you locked onto your #1 goal',
  },
  {
    id: 'deep-tutor',
    label: 'Deep Tutor',
    shortLabel: 'Tutor',
    desc: 'Step-by-step explanations & proofs',
  },
  {
    id: 'speed-quiz',
    label: 'Speed Quiz',
    shortLabel: 'Quiz',
    desc: 'Rapid active-recall testing',
  },
  {
    id: 'planner',
    label: 'Daily Planner',
    shortLabel: 'Planner',
    desc: '25-min sprints & calm schedules',
  },
];

export const ISLAND_TARGET_STORAGE_KEY = 'catalyst_island_target_v1';
export const ISLAND_CHAT_STORAGE_KEY = 'catalyst_island_chat_v1';
export const ISLAND_PREFS_STORAGE_KEY = 'catalyst_island_helper_prefs_v1';

export const DEFAULT_ISLAND_TARGET: IslandTargetItem = {
  title: 'Finish my #1 priority session today',
  subject: 'Focus',
  dueLabel: 'Today',
  checklist: [
    { id: 't-step-1', text: 'Break down the hardest part first', done: false },
    { id: 't-step-2', text: 'Run one focused 25m sprint', done: false },
    { id: 't-step-3', text: 'Quick recall check before break', done: false },
  ],
  updatedAt: Date.now(),
};

export const DEFAULT_ISLAND_PREFS: IslandHelperPrefs = {
  mode: 'general',
  role: 'target-coach',
};

export const ISLAND_WELCOME_MESSAGE: IslandChatMessage = {
  id: 'welcome-island-helper',
  role: 'model',
  text: 'Ready inside My Island. Set your 1st Target above, pick a role & free-tier speed mode, and ask me to break it down, quiz you, or guide your next step.',
  modelUsed: 'gemini-helium',
  modeId: 'general',
  timestamp: 'Ready',
};

export function loadIslandTarget(): IslandTargetItem {
  if (typeof window === 'undefined') return DEFAULT_ISLAND_TARGET;
  try {
    const raw = window.localStorage.getItem(ISLAND_TARGET_STORAGE_KEY);
    if (!raw) return DEFAULT_ISLAND_TARGET;
    const parsed = JSON.parse(raw) as Partial<IslandTargetItem>;
    return {
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : DEFAULT_ISLAND_TARGET.title,
      subject: typeof parsed.subject === 'string' ? parsed.subject : DEFAULT_ISLAND_TARGET.subject,
      dueLabel: typeof parsed.dueLabel === 'string' ? parsed.dueLabel : DEFAULT_ISLAND_TARGET.dueLabel,
      checklist: Array.isArray(parsed.checklist) ? parsed.checklist : DEFAULT_ISLAND_TARGET.checklist,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return DEFAULT_ISLAND_TARGET;
  }
}

export function saveIslandTarget(target: IslandTargetItem): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ISLAND_TARGET_STORAGE_KEY, JSON.stringify(target));
  } catch {
    // ignore storage errors
  }
}

export function loadIslandChatMessages(): IslandChatMessage[] {
  if (typeof window === 'undefined') return [ISLAND_WELCOME_MESSAGE];
  try {
    const raw = window.localStorage.getItem(ISLAND_CHAT_STORAGE_KEY);
    if (!raw) return [ISLAND_WELCOME_MESSAGE];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [ISLAND_WELCOME_MESSAGE];
  } catch {
    return [ISLAND_WELCOME_MESSAGE];
  }
}

export function saveIslandChatMessages(messages: IslandChatMessage[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ISLAND_CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-40)));
  } catch {
    // ignore storage errors
  }
}

export function loadIslandHelperPrefs(): IslandHelperPrefs {
  if (typeof window === 'undefined') return DEFAULT_ISLAND_PREFS;
  try {
    const raw = window.localStorage.getItem(ISLAND_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_ISLAND_PREFS;
    const parsed = JSON.parse(raw) as Partial<IslandHelperPrefs>;
    const validMode = ISLAND_HELPER_MODES.some((m) => m.id === parsed.mode)
      ? (parsed.mode as IslandHelperModeId)
      : DEFAULT_ISLAND_PREFS.mode;
    const validRole = ISLAND_HELPER_ROLES.some((r) => r.id === parsed.role)
      ? (parsed.role as IslandHelperRoleId)
      : DEFAULT_ISLAND_PREFS.role;
    return { mode: validMode, role: validRole };
  } catch {
    return DEFAULT_ISLAND_PREFS;
  }
}

export function saveIslandHelperPrefs(prefs: IslandHelperPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ISLAND_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export function getTargetProgressPct(target: IslandTargetItem): number {
  if (!target.checklist.length) return 0;
  const doneCount = target.checklist.filter((s) => s.done).length;
  return Math.round((doneCount / target.checklist.length) * 100);
}

/** Pull short bulleted/numbered lines out of an AI reply so users can add them to their 1st Target with one click. */
export function extractSuggestedSteps(text: string): string[] {
  const lines = text.split('\n');
  const extracted: string[] = [];
  for (const raw of lines) {
    const m = raw.trim().match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
    if (m && m[1]) {
      const cleaned = m[1].replace(/\*\*/g, '').replace(/`/g, '').trim();
      if (cleaned.length >= 4 && cleaned.length <= 120) {
        extracted.push(cleaned);
      }
    }
    if (extracted.length >= 5) break;
  }
  return extracted;
}
