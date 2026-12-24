import type { StudyStore, StudyTask } from './studyTypes';

export const MAX_STUDY_LEVEL = 50;
const GAME_STORAGE_KEY = 'catalyst_study_game_v1';

export type SkillCategory = 'focus' | 'memory' | 'speed' | 'mastery' | 'discipline';

export interface StudySkillDef {
  id: string;
  level: number; // 1..50
  tier: 1 | 2 | 3 | 4 | 5;
  title: string;
  category: SkillCategory;
  perk: string;
  description: string;
  coinCost: number;
  minCompletedTasks: number;
  minFocusMinutes: number;
}

export interface StudyGameState {
  bonusXp: number;
  coinsEarnedBonus: number;
  coinsSpent: number;
  energy: number; // 0..100
  unlockedSkillIds: string[];
  claimedQuestIds: string[];
  lastUpdated: string;
}

export interface StudyQuestDef {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardXp: number;
  rewardCoins: number;
  rewardEnergy: number;
}

export const TIER_META: Record<
  1 | 2 | 3 | 4 | 5,
  { label: string; range: string; color: string; bg: string }
> = {
  1: { label: 'Awakening', range: 'Lv 1–10', color: '#34d399', bg: 'rgba(52,211,153,0.16)' },
  2: { label: 'Momentum', range: 'Lv 11–20', color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' },
  3: { label: 'Scholar', range: 'Lv 21–30', color: '#a78bfa', bg: 'rgba(167,139,250,0.16)' },
  4: { label: 'Grandmaster', range: 'Lv 31–40', color: '#f59e0b', bg: 'rgba(245,158,11,0.16)' },
  5: { label: 'Apex Legend', range: 'Lv 41–50', color: '#fb7185', bg: 'rgba(251,113,133,0.18)' },
};

const SKILL_NAMES_50: Array<[string, SkillCategory, string]> = [
  // Tier 1: Awakening (1–10)
  ['Focus Spark', 'focus', '+5% task XP aura'],
  ['First Step', 'discipline', 'Unlocks daily quest flow'],
  ['Steady Breath', 'focus', 'Calm Zen ring rhythm'],
  ['Morning Ritual', 'discipline', 'Dawn block bonus +10 XP'],
  ['Note Architect', 'memory', 'Active recall boost'],
  ['Time Anchor', 'discipline', 'Pomodoro precision bonus'],
  ['Quick Glance', 'speed', 'Fast review cadence'],
  ['Ink Memory', 'memory', 'Short notes retention'],
  ['Clarity Lens', 'focus', 'Distraction shield Lv1'],
  ['Awakening Gate', 'mastery', 'Tier 1 milestone crown'],
  // Tier 2: Momentum (11–20)
  ['MCQ Sprinter', 'speed', 'Speed drill stamina +10'],
  ['Streak Keeper', 'discipline', 'Combo multiplier ×1.1'],
  ['Deep Dive', 'focus', '45m focus flow bonus'],
  ['Formula Forge', 'memory', 'Physics formula recall'],
  ['Recall Engine', 'memory', 'Flashcard boost Lv2'],
  ['Bio Pathfinder', 'mastery', 'Biology tree mastery'],
  ['Chem Catalyst', 'mastery', 'Chemistry reaction speed'],
  ['Buffer Shield', 'discipline', 'Energy drain reduced'],
  ['Tempo Weaver', 'speed', 'Transition flow boost'],
  ['Momentum Crest', 'mastery', 'Tier 2 milestone crown'],
  // Tier 3: Scholar (21–30)
  ['Paper Tactician', 'speed', 'Past paper pacing'],
  ['Time Weaver', 'discipline', 'Schedule mastery +15%'],
  ['Error Hunter', 'memory', 'Mistake log insight'],
  ['Bio Sovereign', 'mastery', 'Biology deep recall'],
  ['Chem Alchemist', 'mastery', 'Organic synthesis flow'],
  ['Wave Intuition', 'focus', 'Physics problem clarity'],
  ['Twin Focus', 'focus', 'Dual-session endurance'],
  ['Quiet Storm', 'focus', 'Zen immersion Lv3'],
  ['Atlas Mind', 'memory', 'Weekly map memory sync'],
  ['Scholar Crown', 'mastery', 'Tier 3 milestone crown'],
  // Tier 4: Grandmaster (31–40)
  ['Physics Titan', 'mastery', 'Mechanics mastery aura'],
  ['Marathon Mind', 'discipline', 'Long block energy saver'],
  ['Dawn Vanguard', 'discipline', 'Early riser XP surge'],
  ['Zen Immortal', 'focus', 'Unbreakable calm state'],
  ['Flash Synthesis', 'speed', 'Rapid revision mastery'],
  ['Archive Keeper', 'memory', 'Monthly history insight'],
  ['Exam Reflex', 'speed', 'Timed paper precision'],
  ['Neural Bridge', 'memory', 'Cross-subject recall'],
  ['Golden Rhythm', 'discipline', 'Zero-lag habit loop'],
  ['Grandmaster Seal', 'mastery', 'Tier 4 milestone crown'],
  // Tier 5: Apex Legend (41–50)
  ['Catalyst Sage', 'mastery', 'All-subject synergy'],
  ['Eternal Flame', 'discipline', 'Legend streak aura'],
  ['Exam Oracle', 'speed', 'Pattern recognition apex'],
  ['Diamond Focus', 'focus', 'Pure flow state'],
  ['Memory Palace', 'memory', 'Total syllabus map'],
  ['Skybreaker', 'speed', 'Fastest mastery curve'],
  ['Nebula Mind', 'focus', 'Deep cosmic calm'],
  ['Starlight Recall', 'memory', 'Instant concept link'],
  ['Horizon Crown', 'discipline', 'Final ascent unlocked'],
  ['Level 50 Grand Apex', 'mastery', 'Ultimate Study Legend'],
];

export const STUDY_GAME_SKILLS: StudySkillDef[] = SKILL_NAMES_50.map(([title, category, perk], idx) => {
  const level = idx + 1;
  const tier = (Math.floor(idx / 10) + 1) as 1 | 2 | 3 | 4 | 5;
  const coinCost = level === 1 ? 0 : 20 + level * 8 + (tier - 1) * 15;
  const minCompletedTasks = Math.max(0, Math.floor((level - 1) * 0.8));
  const minFocusMinutes = level <= 2 ? 0 : (level - 2) * 15;
  return {
    id: `skill-lv-${level}`,
    level,
    tier,
    title,
    category,
    perk,
    description: `Level ${level} ${TIER_META[tier].label} skill — ${perk}. Keep completing tasks & focus blocks to meet its needs.`,
    coinCost,
    minCompletedTasks,
    minFocusMinutes,
  };
});

export function getXpThresholdForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_STUDY_LEVEL, level));
  if (clamped === 1) return 0;
  return Math.round(65 * (clamped - 1) + 14 * Math.pow(clamped - 1, 1.45));
}

export function getLevelFromXp(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  pct: number;
  rankTitle: string;
} {
  let lv = 1;
  for (let i = 2; i <= MAX_STUDY_LEVEL; i++) {
    if (xp >= getXpThresholdForLevel(i)) lv = i;
    else break;
  }
  const curBase = getXpThresholdForLevel(lv);
  const nextBase = lv < MAX_STUDY_LEVEL ? getXpThresholdForLevel(lv + 1) : curBase;
  const span = Math.max(1, nextBase - curBase);
  const pct =
    lv >= MAX_STUDY_LEVEL ? 100 : Math.max(0, Math.min(100, Math.round(((xp - curBase) / span) * 100)));

  const tier = (Math.floor((lv - 1) / 10) + 1) as 1 | 2 | 3 | 4 | 5;
  const rankTitle = lv >= MAX_STUDY_LEVEL ? 'Grand Apex Lv 50' : `${TIER_META[tier].label} · Lv ${lv}`;
  return {
    level: lv,
    currentLevelXp: Math.max(0, xp - curBase),
    nextLevelXp: span,
    pct,
    rankTitle,
  };
}

export function loadStudyGameState(): StudyGameState {
  try {
    const raw = window.localStorage.getItem(GAME_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StudyGameState>;
      return {
        bonusXp: Number(parsed.bonusXp) || 0,
        coinsEarnedBonus: Number(parsed.coinsEarnedBonus) || 0,
        coinsSpent: Number(parsed.coinsSpent) || 0,
        energy: typeof parsed.energy === 'number' ? Math.max(0, Math.min(100, parsed.energy)) : 100,
        unlockedSkillIds: Array.isArray(parsed.unlockedSkillIds) ? parsed.unlockedSkillIds : ['skill-lv-1'],
        claimedQuestIds: Array.isArray(parsed.claimedQuestIds) ? parsed.claimedQuestIds : [],
        lastUpdated: parsed.lastUpdated || new Date().toISOString(),
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    bonusXp: 0,
    coinsEarnedBonus: 40, // starter coins
    coinsSpent: 0,
    energy: 100,
    unlockedSkillIds: ['skill-lv-1'],
    claimedQuestIds: [],
    lastUpdated: new Date().toISOString(),
  };
}

export function saveStudyGameState(state: StudyGameState): void {
  try {
    window.localStorage.setItem(
      GAME_STORAGE_KEY,
      JSON.stringify({ ...state, lastUpdated: new Date().toISOString() })
    );
  } catch {
    // ignore storage errors
  }
}

export function computeStudyGameMetrics(
  store: StudyStore,
  mergedTasks: StudyTask[],
  gameState: StudyGameState
) {
  const cleanTasks = mergedTasks.filter(
    (t) => !t.inboxUnscheduled && t.category !== 'sleep' && !t.isFreeTime
  );
  const completedTasks = cleanTasks.filter((t) => t.completed);
  const focusSessions = store.pomodoroSessions || [];
  const focusMinutes = focusSessions.reduce((sum, s) => sum + (s.durationMin || 25), 0);
  const streakDays = Math.max(1, store.streakDays || 1);

  const skillBonusMult = 1 + Math.min(0.5, gameState.unlockedSkillIds.length * 0.01);
  const baseXp =
    completedTasks.length * 40 +
    focusSessions.length * 50 +
    streakDays * 25;
  const totalXp = Math.round(baseXp * skillBonusMult) + gameState.bonusXp;

  const totalCoinsEarned =
    completedTasks.length * 18 +
    focusSessions.length * 22 +
    streakDays * 10 +
    gameState.coinsEarnedBonus;
  const coins = Math.max(0, totalCoinsEarned - gameState.coinsSpent);

  const levelInfo = getLevelFromXp(totalXp);

  // Per-day full completion count
  const byDay = new Map<string, { total: number; done: number }>();
  for (const t of cleanTasks) {
    const key = t.dateStr || t.dayOfWeek || 'day';
    const cur = byDay.get(key) || { total: 0, done: 0 };
    cur.total += 1;
    if (t.completed) cur.done += 1;
    byDay.set(key, cur);
  }
  const perfectDays = Array.from(byDay.values()).filter((d) => d.total > 0 && d.done === d.total).length;

  const bioDone = completedTasks.filter((t) => t.category === 'biology').length;
  const chemDone = completedTasks.filter((t) => t.category === 'chemistry').length;
  const physDone = completedTasks.filter((t) => t.category === 'physics').length;

  const quests: Array<StudyQuestDef & { progress: number; ready: boolean; claimed: boolean }> = [
    {
      id: 'q-first-task',
      title: 'Complete 1 Study Task',
      description: 'Tick off any study block on the ring or planner',
      target: 1,
      progress: completedTasks.length,
      rewardXp: 70,
      rewardCoins: 35,
      rewardEnergy: 15,
    },
    {
      id: 'q-five-tasks',
      title: 'Momentum Builder (5 Tasks)',
      description: 'Finish 5 total tasks across your saved map archive',
      target: 5,
      progress: completedTasks.length,
      rewardXp: 140,
      rewardCoins: 70,
      rewardEnergy: 20,
    },
    {
      id: 'q-twenty-tasks',
      title: 'Scholar Grind (20 Tasks)',
      description: 'Finish 20 total tasks to push toward Level 50',
      target: 20,
      progress: completedTasks.length,
      rewardXp: 280,
      rewardCoins: 140,
      rewardEnergy: 25,
    },
    {
      id: 'q-bio',
      title: 'Biology Mastery',
      description: 'Complete 2 Biology blocks',
      target: 2,
      progress: bioDone,
      rewardXp: 100,
      rewardCoins: 50,
      rewardEnergy: 15,
    },
    {
      id: 'q-chem',
      title: 'Chemistry Catalyst',
      description: 'Complete 2 Chemistry blocks',
      target: 2,
      progress: chemDone,
      rewardXp: 100,
      rewardCoins: 50,
      rewardEnergy: 15,
    },
    {
      id: 'q-phys',
      title: 'Physics Vanguard',
      description: 'Complete 2 Physics blocks',
      target: 2,
      progress: physDone,
      rewardXp: 100,
      rewardCoins: 50,
      rewardEnergy: 15,
    },
    {
      id: 'q-focus',
      title: 'Focus Timer Ritual',
      description: 'Finish 1 Pomodoro focus session',
      target: 1,
      progress: focusSessions.length,
      rewardXp: 110,
      rewardCoins: 55,
      rewardEnergy: 20,
    },
    {
      id: 'q-perfect-day',
      title: 'Complete a Full Day Ring',
      description: 'Reach 100% completion on any day in your map',
      target: 1,
      progress: perfectDays,
      rewardXp: 220,
      rewardCoins: 120,
      rewardEnergy: 30,
    },
  ].map((q) => {
    const claimed = gameState.claimedQuestIds.includes(q.id);
    const ready = !claimed && q.progress >= q.target;
    return { ...q, ready, claimed };
  });

  return {
    totalXp,
    coins,
    energy: gameState.energy,
    completedCount: completedTasks.length,
    focusMinutes,
    streakDays,
    perfectDays,
    levelInfo,
    quests,
  };
}
