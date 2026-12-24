import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Award,
  Brain,
  Check,
  Coins,
  Flame,
  GraduationCap,
  Lock,
  Shield,
  Sparkles,
  Stethoscope,
  Target,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { getWeekDatesForRef, type StudyStore, type StudyTask } from '../data/studyTypes';
import { getArchiveStats, getMergedMapTasks } from '../data/mapHistoryArchive';
import {
  MAX_STUDY_LEVEL,
  STUDY_GAME_SKILLS,
  TIER_META,
  computeStudyGameMetrics,
  loadStudyGameState,
  saveStudyGameState,
  type SkillCategory,
  type StudyGameState,
  type StudySkillDef,
} from '../data/studyGameData';
import { POWER_ARTWORK } from '../data/powerArtwork';
import {
  MOCHI_COLOR_PALETTES,
  MOCHI_EDUCATION_TIERS,
  getMochiLevelUpCost,
  getMochiPaletteById,
  loadMochiState,
  saveMochiState,
  type MochiCreatureState,
} from '../data/mochiCreatureData';
import { TaskCompletionBurst } from './TaskCompletionFx';

interface StudyGameSkillsBoardProps {
  store: StudyStore;
  onShowToast?: (msg: string) => void;
  onMochiChange?: (state: MochiCreatureState) => void;
  onOpenMochiStudio?: () => void;
  compact?: boolean;
}

const CAT_ICON: Record<SkillCategory, React.ReactNode> = {
  focus: <Target className="w-3.5 h-3.5" />,
  memory: <Brain className="w-3.5 h-3.5" />,
  speed: <Zap className="w-3.5 h-3.5" />,
  mastery: <Trophy className="w-3.5 h-3.5" />,
  discipline: <Shield className="w-3.5 h-3.5" />,
};

const POWER_CATEGORY_META: Array<{ id: SkillCategory; label: string; color: string }> = [
  { id: 'focus', label: 'Focus', color: '#34d399' },
  { id: 'memory', label: 'Memory', color: '#a78bfa' },
  { id: 'speed', label: 'Speed', color: '#38bdf8' },
  { id: 'mastery', label: 'Mastery', color: '#fbbf24' },
  { id: 'discipline', label: 'Discipline', color: '#fb7185' },
];

export const StudyGameSkillsBoard: React.FC<StudyGameSkillsBoardProps> = ({
  store,
  onShowToast,
  onMochiChange,
  onOpenMochiStudio,
  compact = false,
}) => {
  const [gameState, setGameState] = useState<StudyGameState>(() => loadStudyGameState());
  const [mochiState, setMochiState] = useState<MochiCreatureState>(() => loadMochiState());
  const [tierFilter, setTierFilter] = useState<'all' | 1 | 2 | 3 | 4 | 5>('all');
  const [selectedSkillId, setSelectedSkillId] = useState<string>('skill-lv-1');
  const [unlockBurst, setUnlockBurst] = useState<{ id: string; key: number } | null>(null);

  useEffect(() => {
    saveStudyGameState(gameState);
  }, [gameState]);

  const commitMochi = (updater: (prev: MochiCreatureState) => MochiCreatureState) => {
    setMochiState((prev) => {
      const next = updater(prev);
      saveMochiState(next);
      onMochiChange?.(next);
      return next;
    });
  };

  const mergedTasks: StudyTask[] = useMemo(
    () => getMergedMapTasks(store.tasks || []),
    [store.tasks]
  );
  const archiveStats = useMemo(() => getArchiveStats(store.tasks || []), [store.tasks]);

  const metrics = useMemo(
    () => computeStudyGameMetrics(store, mergedTasks, gameState),
    [store, mergedTasks, gameState]
  );

  const visibleSkills = useMemo(() => {
    if (tierFilter === 'all') return STUDY_GAME_SKILLS;
    return STUDY_GAME_SKILLS.filter((s) => s.tier === tierFilter);
  }, [tierFilter]);

  const selectedSkill: StudySkillDef = useMemo(
    () => STUDY_GAME_SKILLS.find((s) => s.id === selectedSkillId) || STUDY_GAME_SKILLS[0],
    [selectedSkillId]
  );

  const isUnlocked = (id: string) => gameState.unlockedSkillIds.includes(id);

  const checkSkillNeeds = (skill: StudySkillDef) => {
    const levelOk = metrics.levelInfo.level >= skill.level;
    const coinsOk = metrics.coins >= skill.coinCost;
    const tasksOk = metrics.completedCount >= skill.minCompletedTasks;
    const focusOk = metrics.focusMinutes >= skill.minFocusMinutes;
    const energyOk = gameState.energy >= 10 || skill.level === 1;
    const prevUnlocked = skill.level === 1 || isUnlocked(`skill-lv-${skill.level - 1}`);
    const canUnlock =
      !isUnlocked(skill.id) &&
      levelOk &&
      coinsOk &&
      tasksOk &&
      focusOk &&
      energyOk &&
      prevUnlocked;
    return { levelOk, coinsOk, tasksOk, focusOk, energyOk, prevUnlocked, canUnlock };
  };

  const handleUnlockSkill = (skill: StudySkillDef) => {
    const needs = checkSkillNeeds(skill);
    if (!needs.canUnlock) {
      if (!needs.prevUnlocked) {
        onShowToast?.(`Unlock Level ${skill.level - 1} skill first.`);
      } else if (!needs.levelOk) {
        onShowToast?.(`Reach Level ${skill.level} to unlock "${skill.title}".`);
      } else if (!needs.coinsOk) {
        onShowToast?.(`Need ${skill.coinCost} Coins to unlock "${skill.title}".`);
      } else if (!needs.tasksOk) {
        onShowToast?.(`Complete ${skill.minCompletedTasks} tasks to unlock "${skill.title}".`);
      } else if (!needs.focusOk) {
        onShowToast?.(`Need ${skill.minFocusMinutes} focus min to unlock "${skill.title}".`);
      } else if (!needs.energyOk) {
        onShowToast?.('Recharge Energy before unlocking.');
      }
      return;
    }
    setGameState((prev) => ({
      ...prev,
      coinsSpent: prev.coinsSpent + skill.coinCost,
      energy: Math.max(0, prev.energy - (skill.level === 1 ? 0 : 10)),
      bonusXp: prev.bonusXp + 25,
      unlockedSkillIds: Array.from(new Set([...prev.unlockedSkillIds, skill.id])),
    }));
    setUnlockBurst({ id: skill.id, key: Date.now() });
    onShowToast?.(`Unlocked Lv ${skill.level} "${skill.title}" · ${skill.perk} (+25 XP)`);
  };

  const handleClaimQuest = (questId: string) => {
    const quest = metrics.quests.find((q) => q.id === questId);
    if (!quest || !quest.ready) return;
    setGameState((prev) => ({
      ...prev,
      bonusXp: prev.bonusXp + quest.rewardXp,
      coinsEarnedBonus: prev.coinsEarnedBonus + quest.rewardCoins,
      energy: Math.min(100, prev.energy + quest.rewardEnergy),
      claimedQuestIds: Array.from(new Set([...prev.claimedQuestIds, quest.id])),
    }));
    onShowToast?.(
      `Claimed "${quest.title}": +${quest.rewardXp} XP · +${quest.rewardCoins} Coins · +${quest.rewardEnergy} Energy`
    );
  };

  const handleRechargeEnergy = () => {
    if (gameState.energy >= 100) {
      onShowToast?.('Focus Energy is already full (100/100)!');
      return;
    }
    setGameState((prev) => ({
      ...prev,
      energy: Math.min(100, prev.energy + 35),
    }));
    onShowToast?.('Recharged +35 Focus Energy! Keep climbing to Level 50.');
  };

  // Compute any completed / >=75% finished week for Bio Stethoscope graduation unlock
  const graduationEligibility = useMemo(() => {
    const byWeek = new Map<string, { total: number; done: number }>();
    mergedTasks.forEach((t) => {
      if (t.category === 'sleep' || t.isFreeTime || t.inboxUnscheduled) return;
      const wKey = t.weekKey || (t.dateStr ? getWeekDatesForRef(t.dateStr)[0].dateStr : '');
      if (!wKey) return;
      const cur = byWeek.get(wKey) || { total: 0, done: 0 };
      cur.total += 1;
      if (t.completed) cur.done += 1;
      byWeek.set(wKey, cur);
    });
    const eligibleWeeks: string[] = [];
    let bestPct = 0;
    byWeek.forEach((val, key) => {
      if (val.total === 0) return;
      const pct = Math.round((val.done / val.total) * 100);
      if (pct > bestPct) bestPct = pct;
      if (pct >= 75) eligibleWeeks.push(key);
    });
    return {
      unlocked: eligibleWeeks.length > 0 || mochiState.bioStethoscopeUnlocked,
      eligibleWeeks,
      bestPct,
    };
  }, [mergedTasks, mochiState.bioStethoscopeUnlocked]);

  const handleSelectOrBuyColor = (paletteId: string) => {
    const palette = MOCHI_COLOR_PALETTES.find((p) => p.id === paletteId);
    if (!palette) return;
    if (mochiState.ownedColorIds.includes(paletteId)) {
      commitMochi((prev) => ({ ...prev, activeColorId: paletteId }));
      onShowToast?.(`${mochiState.name} is now wearing ${palette.name}!`);
      return;
    }
    if (metrics.coins < palette.cost) {
      onShowToast?.(`Need ${palette.cost} Coins to unlock ${palette.name}.`);
      return;
    }
    setGameState((prev) => ({ ...prev, coinsSpent: prev.coinsSpent + palette.cost }));
    commitMochi((prev) => ({
      ...prev,
      activeColorId: paletteId,
      ownedColorIds: Array.from(new Set([...prev.ownedColorIds, paletteId])),
    }));
    onShowToast?.(`Unlocked & equipped ${palette.name} coat for ${mochiState.name}!`);
  };

  const handleUpgradeEducation = (tierLevel: number) => {
    const tier = MOCHI_EDUCATION_TIERS.find((t) => t.level === tierLevel);
    if (!tier || tierLevel <= mochiState.educationTier) return;
    if (tierLevel > mochiState.educationTier + 1) {
      onShowToast?.(`Unlock "${MOCHI_EDUCATION_TIERS[mochiState.educationTier + 1].name}" first.`);
      return;
    }
    if (metrics.coins < tier.cost) {
      onShowToast?.(`Need ${tier.cost} Coins for "${tier.name}".`);
      return;
    }
    setGameState((prev) => ({ ...prev, coinsSpent: prev.coinsSpent + tier.cost }));
    commitMochi((prev) => ({ ...prev, educationTier: tierLevel }));
    onShowToast?.(`${mochiState.name} graduated to ${tier.name} — ${tier.perk}!`);
  };

  const handleLevelUpMochi = () => {
    if (mochiState.level >= 50) {
      onShowToast?.(`${mochiState.name} is already at max level 50!`);
      return;
    }
    const cost = getMochiLevelUpCost(mochiState.level);
    if (metrics.coins < cost) {
      onShowToast?.(`Need ${cost} Coins to level up ${mochiState.name}.`);
      return;
    }
    const nextLv = mochiState.level + 1;
    setGameState((prev) => ({ ...prev, coinsSpent: prev.coinsSpent + cost }));
    commitMochi((prev) => ({ ...prev, level: nextLv }));
    onShowToast?.(`${mochiState.name} leveled up to Lv ${nextLv}!`);
  };

  const handleGraduateBioStethoscope = () => {
    if (!graduationEligibility.unlocked) {
      onShowToast?.(
        `Finish ≥75% of a week to unlock Bio Stethoscope Graduation (best: ${graduationEligibility.bestPct}%).`
      );
      return;
    }
    if (!mochiState.graduated) {
      commitMochi((prev) => ({
        ...prev,
        graduated: true,
        bioStethoscopeUnlocked: true,
        stethoscopeEquipped: true,
        graduatedWeeks: Array.from(new Set([...prev.graduatedWeeks, ...graduationEligibility.eligibleWeeks])),
      }));
      onShowToast?.(`Congratulations! ${mochiState.name} graduated with a Bio Stethoscope!`);
    } else {
      commitMochi((prev) => ({ ...prev, stethoscopeEquipped: !prev.stethoscopeEquipped }));
    }
  };

  const selectedNeeds = checkSkillNeeds(selectedSkill);
  const selectedTier = TIER_META[selectedSkill.tier];
  const unlockedCount = gameState.unlockedSkillIds.length;
  const activeMochiPalette = getMochiPaletteById(mochiState.activeColorId);
  const mochiLevelCost = getMochiLevelUpCost(mochiState.level);
  const nextEduTier = MOCHI_EDUCATION_TIERS.find((t) => t.level === mochiState.educationTier + 1);

  return (
    <div
      className={`w-full rounded-[28px] bg-white/[0.03] backdrop-blur-2xl border border-white/14 ${
        compact ? 'p-3.5 space-y-3' : 'p-5 sm:p-6 space-y-5'
      } text-white`}
    >
      {/* Top Game HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400/30 via-sky-400/25 to-violet-500/30 border border-white/25 flex flex-col items-center justify-center shadow-lg shrink-0">
            <span className="text-[8.5px] font-bold uppercase tracking-widest text-white/70">LV</span>
            <span className="text-[18px] font-extrabold leading-none tabular-nums text-white">
              {metrics.levelInfo.level}
            </span>
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-[15.5px] font-bold tracking-tight">
                Study Game Skills Board
              </h3>
              <span
                className="px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider border"
                style={{
                  backgroundColor: TIER_META[selectedSkill.tier].bg,
                  borderColor: TIER_META[selectedSkill.tier].color,
                  color: TIER_META[selectedSkill.tier].color,
                }}
              >
                {metrics.levelInfo.rankTitle} / {MAX_STUDY_LEVEL}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/[0.07] border border-white/15 text-[9.5px] font-semibold text-white/75">
                Archive: {archiveStats.totalTasksSaved} saved · {archiveStats.totalDaysSaved}d
              </span>
            </div>
            <div className="flex items-center gap-2 w-60 max-w-full">
              <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${metrics.levelInfo.pct}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-sky-400 to-violet-400"
                />
              </div>
              <span className="text-[10px] font-semibold text-white/70 tabular-nums shrink-0">
                {metrics.totalXp} XP ({metrics.levelInfo.pct}%)
              </span>
            </div>
          </div>
        </div>

        {/* Game Needs Meters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/15 border border-amber-300/35 text-[11px] font-bold text-amber-200 tabular-nums">
            <Coins className="w-3.5 h-3.5" />
            <span>{metrics.coins}</span>
          </div>
          <button
            type="button"
            onClick={handleRechargeEnergy}
            title="Click to take a quick rest & recharge +35 Energy"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-400/15 hover:bg-sky-400/25 border border-sky-300/35 text-[11px] font-bold text-sky-200 tabular-nums cursor-pointer transition-colors"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{gameState.energy}/100</span>
          </button>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-400/15 border border-rose-300/35 text-[11px] font-bold text-rose-200 tabular-nums">
            <Flame className="w-3.5 h-3.5" />
            <span>{metrics.streakDays}d</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-400/15 border border-emerald-300/35 text-[11px] font-bold text-emerald-200 tabular-nums">
            <Award className="w-3.5 h-3.5" />
            <span>
              {unlockedCount}/{MAX_STUDY_LEVEL}
            </span>
          </div>
        </div>
      </div>

      {/* Active Game Quests / Needs */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-semibold text-white/75">
          <span className="flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Active Needs &amp; Quests (Earn XP · Coins · Energy)</span>
          </span>
          <span className="text-white/50 text-[10px] tabular-nums">
            {metrics.completedCount} tasks done · {metrics.focusMinutes}m focus · {metrics.perfectDays} full days
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {metrics.quests.map((q) => {
            const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
            return (
              <div
                key={q.id}
                className={`rounded-2xl p-2.5 border transition-colors ${
                  q.ready
                    ? 'bg-emerald-400/15 border-emerald-300/55 shadow-[0_0_16px_rgba(52,211,153,0.22)]'
                    : q.claimed
                    ? 'bg-white/[0.03] border-white/10 opacity-60'
                    : 'bg-white/[0.05] border-white/12'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold truncate">{q.title}</div>
                    <div className="text-[9.5px] text-white/55 truncate">
                      +{q.rewardXp} XP · +{q.rewardCoins}c · +{q.rewardEnergy}⚡
                    </div>
                  </div>
                  {q.claimed ? (
                    <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-[9px] font-bold text-white/70 shrink-0">
                      Done
                    </span>
                  ) : q.ready ? (
                    <button
                      type="button"
                      onClick={() => handleClaimQuest(q.id)}
                      className="px-2 py-0.5 rounded-md bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[9.5px] font-extrabold cursor-pointer shrink-0"
                    >
                      Claim
                    </button>
                  ) : (
                    <span className="text-[9.5px] font-semibold text-white/60 tabular-nums shrink-0">
                      {Math.min(q.progress, q.target)}/{q.target}
                    </span>
                  )}
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: q.claimed ? '#64748b' : q.ready ? '#34d399' : '#38bdf8',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Power Relic Artwork Gallery */}
      <div className="grid grid-cols-5 gap-2">
        {POWER_CATEGORY_META.map((cat) => {
          const isSelectedCat = selectedSkill.category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                const match = STUDY_GAME_SKILLS.find((s) => s.category === cat.id);
                if (match) setSelectedSkillId(match.id);
              }}
              className={`group relative rounded-2xl overflow-hidden border transition-all cursor-pointer aspect-[16/10] ${
                isSelectedCat
                  ? 'ring-2 ring-white/80 border-white/50 scale-[1.02]'
                  : 'border-white/12 opacity-80 hover:opacity-100'
              }`}
              title={`${cat.label} Power Relic`}
            >
              <img
                src={POWER_ARTWORK[cat.id]}
                alt={`${cat.label} Power Emblem`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent px-2 py-1 text-left">
                <span className="text-[9.5px] font-bold tracking-wide" style={{ color: cat.color }}>
                  {cat.label}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Tier Filters */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setTierFilter('all')}
          className={`px-3 py-1 rounded-full text-[10.5px] font-semibold cursor-pointer transition-colors ${
            tierFilter === 'all'
              ? 'bg-white text-slate-950'
              : 'bg-white/[0.06] hover:bg-white/[0.12] text-white/75'
          }`}
        >
          All 50 Skills
        </button>
        {([1, 2, 3, 4, 5] as const).map((tier) => {
          const tm = TIER_META[tier];
          const active = tierFilter === tier;
          return (
            <button
              key={tier}
              type="button"
              onClick={() => setTierFilter(tier)}
              style={
                active
                  ? { backgroundColor: tm.color, color: '#020617' }
                  : { backgroundColor: tm.bg, color: tm.color }
              }
              className="px-3 py-1 rounded-full text-[10.5px] font-bold cursor-pointer transition-all hover:brightness-110"
            >
              {tm.label} ({tm.range})
            </button>
          );
        })}
      </div>

      {/* 50-Skill Progression Board Grid */}
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 relative">
        {visibleSkills.map((skill) => {
          const tm = TIER_META[skill.tier];
          const unlocked = isUnlocked(skill.id);
          const needs = checkSkillNeeds(skill);
          const selected = skill.id === selectedSkillId;
          const isBoss = skill.level % 10 === 0;
          return (
            <div key={skill.id} className="relative">
              <motion.button
                type="button"
                onClick={() => setSelectedSkillId(skill.id)}
                whileHover={{ scale: 1.08, y: -2 }}
                whileTap={{ scale: 0.94 }}
                title={`Lv ${skill.level}: ${skill.title} — ${skill.perk}`}
                style={{
                  borderColor: unlocked
                    ? tm.color
                    : needs.canUnlock
                    ? '#fde047'
                    : selected
                    ? '#ffffff'
                    : 'rgba(255,255,255,0.14)',
                  backgroundColor: unlocked
                    ? tm.bg
                    : needs.canUnlock
                    ? 'rgba(250,204,21,0.14)'
                    : 'rgba(255,255,255,0.04)',
                  boxShadow: unlocked
                    ? `0 0 14px ${tm.bg}`
                    : needs.canUnlock
                    ? '0 0 14px rgba(250,204,21,0.35)'
                    : 'none',
                }}
                className={`w-full aspect-square rounded-2xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer relative transition-all ${
                  isBoss ? 'ring-1 ring-white/35' : ''
                } ${selected ? 'ring-2 ring-white/80' : ''}`}
              >
                <span
                  className="text-[9px] font-bold tabular-nums opacity-85"
                  style={{ color: unlocked ? tm.color : needs.canUnlock ? '#fde047' : '#cbd5e1' }}
                >
                  {skill.level}
                </span>
                <span
                  style={{ color: unlocked ? tm.color : needs.canUnlock ? '#fde047' : 'rgba(255,255,255,0.45)' }}
                >
                  {unlocked ? (
                    isBoss ? <Trophy className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                  ) : needs.canUnlock ? (
                    <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                  ) : (
                    <Lock className="w-3 h-3" />
                  )}
                </span>
              </motion.button>
              {unlockBurst && unlockBurst.id === skill.id && (
                <TaskCompletionBurst
                  key={unlockBurst.key}
                  taskId={skill.id}
                  taskIndex={skill.level}
                  color={tm.color}
                  size={105}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Skill Inspector & Unlock Controls */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedSkill.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className="rounded-2xl bg-slate-950/45 border border-white/15 p-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div
              className="relative w-14 h-14 rounded-2xl overflow-hidden border shrink-0 shadow-lg"
              style={{ borderColor: selectedTier.color }}
            >
              <img
                src={POWER_ARTWORK[selectedSkill.category]}
                alt={selectedSkill.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <span
                className="absolute bottom-0.5 right-0.5 w-5 h-5 rounded-md flex items-center justify-center bg-slate-950/80"
                style={{ color: selectedTier.color }}
              >
                {CAT_ICON[selectedSkill.category]}
              </span>
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[13.5px] font-bold">
                  Lv {selectedSkill.level} · {selectedSkill.title}
                </span>
                <span
                  className="text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded-md"
                  style={{ backgroundColor: selectedTier.bg, color: selectedTier.color }}
                >
                  {selectedSkill.perk}
                </span>
              </div>
              <p className="text-[11px] text-white/65">{selectedSkill.description}</p>
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10px] font-semibold">
                <span
                  className={`px-2 py-0.5 rounded-full border ${
                    selectedNeeds.levelOk
                      ? 'bg-emerald-400/15 border-emerald-300/40 text-emerald-200'
                      : 'bg-white/6 border-white/12 text-white/55'
                  }`}
                >
                  Need Lv {selectedSkill.level}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${
                    selectedNeeds.coinsOk
                      ? 'bg-amber-400/15 border-amber-300/40 text-amber-200'
                      : 'bg-white/6 border-white/12 text-white/55'
                  }`}
                >
                  <Coins className="w-2.5 h-2.5" />
                  {selectedSkill.coinCost}c
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full border ${
                    selectedNeeds.tasksOk
                      ? 'bg-emerald-400/15 border-emerald-300/40 text-emerald-200'
                      : 'bg-white/6 border-white/12 text-white/55'
                  }`}
                >
                  {metrics.completedCount}/{selectedSkill.minCompletedTasks} tasks
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${
                    selectedNeeds.focusOk
                      ? 'bg-sky-400/15 border-sky-300/40 text-sky-200'
                      : 'bg-white/6 border-white/12 text-white/55'
                  }`}
                >
                  <Timer className="w-2.5 h-2.5" />
                  {metrics.focusMinutes}/{selectedSkill.minFocusMinutes}m
                </span>
              </div>
            </div>
          </div>

          <div className="shrink-0">
            {isUnlocked(selectedSkill.id) ? (
              <span className="px-4 py-2 rounded-xl bg-emerald-400/20 border border-emerald-300/50 text-emerald-200 text-[11.5px] font-bold inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                Unlocked
              </span>
            ) : (
              <button
                type="button"
                onClick={() => handleUnlockSkill(selectedSkill)}
                className={`px-4 py-2 rounded-xl text-[11.5px] font-extrabold cursor-pointer transition-all inline-flex items-center gap-1.5 ${
                  selectedNeeds.canUnlock
                    ? 'bg-gradient-to-r from-amber-300 to-emerald-300 text-slate-950 shadow-lg hover:brightness-110'
                    : 'bg-white/10 hover:bg-white/18 text-white/65 border border-white/15'
                }`}
              >
                {selectedNeeds.canUnlock ? <Sparkles className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{selectedNeeds.canUnlock ? 'Unlock Skill' : 'Locked'}</span>
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Pocket Creature Sanctuary & Bio Stethoscope Graduation Shop */}
      <div className="rounded-3xl bg-white/[0.04] border border-white/14 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="w-11 h-11 rounded-2xl border border-white/25 shrink-0 shadow-inner"
              style={{
                background: `radial-gradient(circle at 35% 30%, ${activeMochiPalette.tipColor}, ${activeMochiPalette.baseColor})`,
              }}
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-[13.5px] font-bold text-white">
                  {mochiState.name} · Pocket Creature
                </h4>
                <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-white/90 tabular-nums">
                  Lv {mochiState.level}/50
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-400/15 text-[10px] font-semibold text-emerald-200">
                  {MOCHI_EDUCATION_TIERS[mochiState.educationTier]?.name}
                </span>
              </div>
              <p className="text-[10.5px] text-white/55">
                Rotate 360° and customize Mochi in the dedicated Mochi Studio window.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onOpenMochiStudio && (
              <button
                type="button"
                onClick={onOpenMochiStudio}
                className="px-3.5 py-2 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer bg-white/12 hover:bg-white/20 border border-white/20 text-white transition-all"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                <span>Open 360° Studio</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLevelUpMochi}
              className={`px-3.5 py-2 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                mochiState.level >= 50
                  ? 'bg-white/10 text-white/50 cursor-default'
                  : metrics.coins >= mochiLevelCost
                  ? 'bg-gradient-to-r from-emerald-300 to-sky-300 text-slate-950 hover:brightness-110'
                  : 'bg-white/10 text-white/70 hover:bg-white/15'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              <span>
                {mochiState.level >= 50 ? 'Max Level 50' : `Level Up (${mochiLevelCost}c)`}
              </span>
            </button>
          </div>
        </div>

        {/* Coat Color Palettes */}
        <div className="space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">
            Coat Colors
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {MOCHI_COLOR_PALETTES.map((pal) => {
              const owned = mochiState.ownedColorIds.includes(pal.id);
              const equipped = mochiState.activeColorId === pal.id;
              return (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => handleSelectOrBuyColor(pal.id)}
                  className={`p-2 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                    equipped
                      ? 'bg-white/15 border-white/60'
                      : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.09]'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full shrink-0 border border-white/30"
                    style={{
                      background: `radial-gradient(circle at 30% 30%, ${pal.tipColor}, ${pal.baseColor})`,
                    }}
                  />
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold truncate">{pal.name}</div>
                    <div className="text-[9px] text-white/55">
                      {equipped ? 'Equipped' : owned ? 'Owned' : `${pal.cost}c`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Education Tiers & Graduation Bio Stethoscope */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-slate-950/40 border border-white/10 p-3 space-y-2">
            <div className="flex items-center justify-between text-[10.5px] font-bold text-white/80">
              <span className="flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-sky-300" />
                Education Upgrades
              </span>
              <span className="text-white/50">Tier {mochiState.educationTier}/3</span>
            </div>
            <div className="space-y-1.5">
              {MOCHI_EDUCATION_TIERS.slice(1).map((tier) => {
                const unlocked = mochiState.educationTier >= tier.level;
                const isNext = nextEduTier?.level === tier.level;
                return (
                  <div
                    key={tier.level}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white/[0.04]"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold truncate">{tier.name}</div>
                      <div className="text-[9.5px] text-white/50 truncate">{tier.perk}</div>
                    </div>
                    {unlocked ? (
                      <span className="text-[9.5px] font-bold text-emerald-300 shrink-0">Active</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUpgradeEducation(tier.level)}
                        className={`px-2 py-1 rounded-lg text-[9.5px] font-bold shrink-0 cursor-pointer ${
                          isNext && metrics.coins >= tier.cost
                            ? 'bg-sky-300 text-slate-950'
                            : 'bg-white/10 text-white/60'
                        }`}
                      >
                        {tier.cost}c
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-950/40 border border-white/10 p-3 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10.5px] font-bold text-white/80">
                <span className="flex items-center gap-1.5">
                  <Stethoscope className="w-3.5 h-3.5 text-emerald-300" />
                  Bio Stethoscope Graduation
                </span>
                <span className="text-[9.5px] text-amber-200 tabular-nums">
                  {graduationEligibility.unlocked ? 'Unlocked' : `${graduationEligibility.bestPct}% / 75%`}
                </span>
              </div>
              <p className="text-[10.5px] text-white/55">
                {graduationEligibility.unlocked
                  ? 'Weekly goal reached! Graduate Mochi with a 3D graduation cap and pulsing bio stethoscope.'
                  : 'Complete at least 75% of any week to unlock Bio Stethoscope graduation.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleGraduateBioStethoscope}
              className={`w-full py-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                mochiState.graduated
                  ? mochiState.stethoscopeEquipped
                    ? 'bg-emerald-400/25 border border-emerald-300/50 text-emerald-100'
                    : 'bg-white/10 border border-white/15 text-white/80'
                  : graduationEligibility.unlocked
                  ? 'bg-gradient-to-r from-amber-300 to-emerald-300 text-slate-950 shadow-lg hover:brightness-110'
                  : 'bg-white/8 border border-white/10 text-white/45'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>
                {!mochiState.graduated
                  ? graduationEligibility.unlocked
                    ? 'Graduate with Bio Stethoscope'
                    : 'Requires ≥75% Finished Week'
                  : mochiState.stethoscopeEquipped
                  ? 'Bio Stethoscope Equipped (Click to Toggle)'
                  : 'Equip Bio Stethoscope'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
