import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Coins,
  GraduationCap,
  Maximize2,
  Minimize2,
  Moon,
  RotateCcw,
  RotateCw,
  Sparkles,
  Stethoscope,
  Sun,
  X,
} from 'lucide-react';
import { ZenGardenOrb } from './zen/ZenGardenOrb';
import type { MochiEngineHandle } from './zen/MochiCreatureEngine';
import {
  MOCHI_COLOR_PALETTES,
  MOCHI_EDUCATION_TIERS,
  getMochiLevelUpCost,
  getMochiPaletteById,
  loadMochiState,
  saveMochiState,
  type MochiActivityMode,
  type MochiCreatureState,
} from '../data/mochiCreatureData';
import {
  computeStudyGameMetrics,
  loadStudyGameState,
  saveStudyGameState,
  type StudyGameState,
} from '../data/studyGameData';
import { getMergedMapTasks } from '../data/mapHistoryArchive';
import { getWeekDatesForRef, type StudyStore } from '../data/studyTypes';

interface MochiStudioWindowProps {
  store: StudyStore;
  dayAccentHex?: string;
  onClose: () => void;
  onShowToast?: (msg: string) => void;
  onMochiChange?: (state: MochiCreatureState) => void;
}

type StudioTab = 'style' | 'life' | 'graduate';

export const MochiStudioWindow: React.FC<MochiStudioWindowProps> = ({
  store,
  dayAccentHex = '#6ee7b7',
  onClose,
  onShowToast,
  onMochiChange,
}) => {
  const [mochiState, setMochiState] = useState<MochiCreatureState>(() => loadMochiState());
  const [gameState, setGameState] = useState<StudyGameState>(() => loadStudyGameState());
  const [tab, setTab] = useState<StudioTab>('style');
  const [isMaximized, setIsMaximized] = useState(false);
  const [draftName, setDraftName] = useState<string>(() => loadMochiState().name);
  const engineRef = useRef<MochiEngineHandle | null>(null);

  useEffect(() => {
    saveStudyGameState(gameState);
  }, [gameState]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Accumulate Mochi daily study minutes while Mochi is studying
  useEffect(() => {
    if (mochiState.activityMode !== 'study') return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setMochiState((prev) => {
        if (prev.activityMode !== 'study') return prev;
        const next: MochiCreatureState = {
          ...prev,
          studyMinutesToday: (prev.studyMinutesToday || 0) + 1,
        };
        saveMochiState(next);
        onMochiChange?.(next);
        return next;
      });
    }, 60000);
    return () => window.clearInterval(id);
  }, [mochiState.activityMode, onMochiChange]);

  const commitMochi = (updater: (prev: MochiCreatureState) => MochiCreatureState) => {
    setMochiState((prev) => {
      const next = updater(prev);
      saveMochiState(next);
      onMochiChange?.(next);
      return next;
    });
  };

  const mergedTasks = useMemo(() => getMergedMapTasks(store.tasks || []), [store.tasks]);
  const metrics = useMemo(
    () => computeStudyGameMetrics(store, mergedTasks, gameState),
    [store, mergedTasks, gameState]
  );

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

  const activePalette = getMochiPaletteById(mochiState.activeColorId);
  const levelCost = getMochiLevelUpCost(mochiState.level);
  const nextEduTier = MOCHI_EDUCATION_TIERS.find((t) => t.level === mochiState.educationTier + 1);
  const studyMin = mochiState.studyMinutesToday || 0;
  const studyGoal = 60;
  const studyPct = Math.min(100, Math.round((studyMin / studyGoal) * 100));

  const handleRenameCommit = () => {
    const cleaned = draftName.trim().slice(0, 18) || 'Mochi';
    setDraftName(cleaned);
    commitMochi((prev) => ({ ...prev, name: cleaned }));
    onShowToast?.(`Renamed companion to "${cleaned}"`);
  };

  const handleSelectOrBuyColor = (paletteId: string) => {
    const pal = MOCHI_COLOR_PALETTES.find((p) => p.id === paletteId);
    if (!pal) return;
    if (mochiState.ownedColorIds.includes(paletteId)) {
      commitMochi((prev) => ({ ...prev, activeColorId: paletteId }));
      onShowToast?.(`${mochiState.name} is now wearing ${pal.name}`);
      return;
    }
    if (metrics.coins < pal.cost) {
      onShowToast?.(`Need ${pal.cost} Coins to unlock ${pal.name}.`);
      return;
    }
    setGameState((prev) => ({ ...prev, coinsSpent: prev.coinsSpent + pal.cost }));
    commitMochi((prev) => ({
      ...prev,
      activeColorId: paletteId,
      ownedColorIds: Array.from(new Set([...prev.ownedColorIds, paletteId])),
    }));
    onShowToast?.(`Unlocked & equipped ${pal.name}!`);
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
    onShowToast?.(`${mochiState.name} unlocked ${tier.name} — ${tier.perk}`);
  };

  const handleLevelUp = () => {
    if (mochiState.level >= 50) return;
    if (metrics.coins < levelCost) {
      onShowToast?.(`Need ${levelCost} Coins to level up ${mochiState.name}.`);
      return;
    }
    const nextLv = mochiState.level + 1;
    setGameState((prev) => ({ ...prev, coinsSpent: prev.coinsSpent + levelCost }));
    commitMochi((prev) => ({ ...prev, level: nextLv }));
    engineRef.current?.boop();
    onShowToast?.(`${mochiState.name} reached Lv ${nextLv}!`);
  };

  const handleGraduate = () => {
    if (!graduationEligibility.unlocked) {
      onShowToast?.(
        `Finish ≥75% of any week to unlock graduation (best: ${graduationEligibility.bestPct}%).`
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
      engineRef.current?.boop();
      onShowToast?.(`${mochiState.name} graduated with a Bio Stethoscope!`);
    } else {
      commitMochi((prev) => ({ ...prev, stethoscopeEquipped: !prev.stethoscopeEquipped }));
    }
  };

  const setActivityMode = (mode: MochiActivityMode) => {
    commitMochi((prev) => ({ ...prev, activityMode: mode }));
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24 }}
      className="fixed inset-0 z-[155] flex items-center justify-center bg-slate-950/55 backdrop-blur-md p-2 sm:p-5 select-none"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className={`relative flex flex-col overflow-hidden text-white shadow-[0_32px_90px_rgba(0,0,0,0.68)] border border-white/14 transition-all duration-300 ${
          isMaximized
            ? 'w-full h-full rounded-[20px]'
            : 'w-full max-w-[1060px] h-[min(680px,90vh)] rounded-[28px]'
        }`}
        style={{
          background:
            'linear-gradient(145deg, rgba(10,14,22,0.94) 0%, rgba(15,19,29,0.92) 55%, rgba(9,12,20,0.96) 100%)',
        }}
      >
        {/* Minimal Window Titlebar */}
        <header className="relative z-20 flex items-center justify-between px-5 py-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Mochi Studio"
                className="w-3 h-3 rounded-full bg-rose-500 hover:bg-rose-400 transition-colors cursor-pointer"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Minimize Mochi Studio"
                className="w-3 h-3 rounded-full bg-amber-400 hover:bg-amber-300 transition-colors cursor-pointer"
              />
              <button
                type="button"
                onClick={() => setIsMaximized((v) => !v)}
                aria-label="Toggle full size"
                className="w-3 h-3 rounded-full bg-emerald-400 hover:bg-emerald-300 transition-colors cursor-pointer"
              />
            </div>
            <div className="h-4 w-px bg-white/12 mx-1" />
            <div className="flex items-center gap-2">
              <span className="text-[13.5px] font-semibold tracking-tight text-white">
                {mochiState.name} Studio
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/[0.08] text-[10px] font-semibold text-white/75 tabular-nums">
                Lv {mochiState.level}/50
              </span>
              {mochiState.graduated && mochiState.stethoscopeEquipped && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-400/18 text-[10px] font-semibold text-emerald-200 hidden sm:inline">
                  Bio Graduate
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/14 border border-amber-300/30 text-[11px] font-bold text-amber-200 tabular-nums">
              <Coins className="w-3.5 h-3.5" />
              <span>{metrics.coins}</span>
            </div>
            <button
              type="button"
              onClick={() => setIsMaximized((v) => !v)}
              className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] text-white/70 hover:text-white cursor-pointer"
              title={isMaximized ? 'Restore' : 'Expand'}
            >
              {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-rose-500/40 text-white/70 hover:text-white cursor-pointer"
              title="Close (Esc)"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Main Studio Body: Expansive Pure 360° Viewport + Clean Right Customization Panel */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* Pure Unobstructed 360° 3D Studio Stage (ZERO buttons near Mochi) */}
          <section className="relative flex-1 min-h-[290px] flex flex-col items-center justify-center overflow-hidden">
            {/* Soft Studio Cyclorama Backdrop synced to active palette */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 48%, ${activePalette.rimColor}22 0%, rgba(12,16,26,0.18) 46%, rgba(4,7,14,0.88) 100%)`,
              }}
            />
            <div className="relative z-10 w-full h-full">
              <ZenGardenOrb
                mochiState={mochiState}
                dayAccentHex={dayAccentHex}
                size="fill"
                enableOrbit
                onEngineReady={(handle) => {
                  engineRef.current = handle;
                }}
              />
            </div>
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 text-[10.5px] tracking-wide text-white/40 whitespace-nowrap">
              Drag anywhere to rotate 360° · Scroll to zoom
            </div>
          </section>

          {/* Clean Right Studio Inspector Panel */}
          <aside className="w-full md:w-[340px] shrink-0 border-t md:border-t-0 md:border-l border-white/10 bg-slate-950/55 flex flex-col min-h-0">
            {/* Minimal Segmented Tabs */}
            <div className="p-3 border-b border-white/10 shrink-0">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-white/[0.06]">
                {(
                  [
                    { id: 'style', label: 'Style' },
                    { id: 'life', label: 'Life' },
                    { id: 'graduate', label: 'Graduate' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`py-1.5 rounded-xl text-[11.5px] font-semibold transition-all cursor-pointer ${
                      tab === item.id
                        ? 'bg-white/18 text-white shadow'
                        : 'text-white/55 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto soundbeats-scroll p-4 space-y-5">
              {tab === 'style' && (
                <>
                  {/* Name */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/50">
                      Companion Name
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        onBlur={handleRenameCommit}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleRenameCommit();
                        }}
                        maxLength={18}
                        className="flex-1 h-9 px-3 rounded-xl bg-white/[0.07] border border-white/12 text-[12.5px] text-white outline-none focus:border-emerald-300/60"
                      />
                    </div>
                  </div>

                  {/* Coat Color Palettes */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/50">
                      Coat Finish
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {MOCHI_COLOR_PALETTES.map((pal) => {
                        const owned = mochiState.ownedColorIds.includes(pal.id);
                        const equipped = mochiState.activeColorId === pal.id;
                        return (
                          <button
                            key={pal.id}
                            type="button"
                            onClick={() => handleSelectOrBuyColor(pal.id)}
                            className={`p-2.5 rounded-2xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                              equipped
                                ? 'bg-white/14 border-white/60'
                                : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.09]'
                            }`}
                          >
                            <span
                              className="w-7 h-7 rounded-full shrink-0 border border-white/30 shadow-inner"
                              style={{
                                background: `radial-gradient(circle at 30% 30%, ${pal.tipColor}, ${pal.baseColor})`,
                              }}
                            />
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold truncate">{pal.name}</div>
                              <div className="text-[9.5px] text-white/50">
                                {equipped ? 'Active' : owned ? 'Owned' : `${pal.cost}c`}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Fur Fluffiness Slider */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-white/80">Fluffiness</span>
                      <span className="tabular-nums text-white/55">
                        {Math.round(((mochiState.furLength - 0.08) / (0.22 - 0.08)) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.08}
                      max={0.22}
                      step={0.005}
                      value={mochiState.furLength}
                      onChange={(e) =>
                        commitMochi((prev) => ({ ...prev, furLength: Number(e.target.value) }))
                      }
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                  </div>

                  {/* Viewport & Studio Switches */}
                  <div className="space-y-2 pt-1">
                    <label className="flex items-center justify-between px-3 py-2.5 rounded-2xl bg-white/[0.05] text-[11.5px] cursor-pointer">
                      <span className="text-white/85">Glass Garden Dome</span>
                      <input
                        type="checkbox"
                        checked={mochiState.glassDomeVisible}
                        onChange={(e) =>
                          commitMochi((prev) => ({ ...prev, glassDomeVisible: e.target.checked }))
                        }
                        className="w-4 h-4 accent-emerald-400"
                      />
                    </label>
                    <label className="flex items-center justify-between px-3 py-2.5 rounded-2xl bg-white/[0.05] text-[11.5px] cursor-pointer">
                      <span className="text-white/85 flex items-center gap-2">
                        <RotateCw className="w-3.5 h-3.5 text-sky-300" />
                        Auto-Rotate 360°
                      </span>
                      <input
                        type="checkbox"
                        checked={mochiState.autoRotate}
                        onChange={(e) =>
                          commitMochi((prev) => ({ ...prev, autoRotate: e.target.checked }))
                        }
                        className="w-4 h-4 accent-emerald-400"
                      />
                    </label>
                  </div>

                  {/* Studio Actions (inside panel, never near Mochi) */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => engineRef.current?.boop()}
                      className="py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] text-[11.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      Wave
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.resetCamera()}
                      className="py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] text-[11.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-white/75" />
                      Reset View
                    </button>
                  </div>
                </>
              )}

              {tab === 'life' && (
                <>
                  {/* Activity Mode Switcher + Study Progress */}
                  <div className="space-y-3 rounded-2xl bg-white/[0.05] border border-white/10 p-3.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-white/90">Activity Mode</span>
                      <span className="tabular-nums text-white/55">
                        {studyMin}m / {studyGoal}m today
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${mochiState.activityMode === 'study' ? Math.max(12, studyPct) : studyPct}%`,
                          backgroundColor:
                            mochiState.activityMode === 'study'
                              ? '#34d399'
                              : mochiState.activityMode === 'sleep'
                              ? '#a5b4fc'
                              : activePalette.rimColor,
                        }}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'awake', label: 'Awake', icon: <Sun className="w-3.5 h-3.5" /> },
                          { id: 'study', label: 'Study', icon: <BookOpen className="w-3.5 h-3.5" /> },
                          { id: 'sleep', label: 'Sleep', icon: <Moon className="w-3.5 h-3.5" /> },
                        ] as const
                      ).map((item) => {
                        const active = mochiState.activityMode === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setActivityMode(item.id)}
                            className={`py-2 rounded-xl text-[11px] font-semibold flex flex-col items-center gap-1 transition-all cursor-pointer border ${
                              active
                                ? item.id === 'study'
                                  ? 'bg-emerald-400/24 border-emerald-300/50 text-emerald-100'
                                  : item.id === 'sleep'
                                  ? 'bg-indigo-400/24 border-indigo-300/50 text-indigo-100'
                                  : 'bg-white/18 border-white/40 text-white'
                                : 'bg-white/[0.04] border-transparent text-white/60 hover:text-white hover:bg-white/[0.1]'
                            }`}
                          >
                            {item.icon}
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10.5px] text-white/50 leading-relaxed">
                      In Study mode, Mochi reaches out with tiny long arms to hold and read an animated book. In Sleep mode, eyes close gently with floating Zzz.
                    </p>
                  </div>

                  {/* Level Up */}
                  <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[12.5px] font-bold text-white">Level {mochiState.level} / 50</div>
                      <div className="text-[10px] text-white/55">Grows subtly with each level</div>
                    </div>
                    <button
                      type="button"
                      onClick={handleLevelUp}
                      disabled={mochiState.level >= 50}
                      className={`px-3.5 py-2 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                        mochiState.level >= 50
                          ? 'bg-white/10 text-white/45 cursor-default'
                          : metrics.coins >= levelCost
                          ? 'bg-gradient-to-r from-emerald-300 to-sky-300 text-slate-950 hover:brightness-110'
                          : 'bg-white/10 text-white/65'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>{mochiState.level >= 50 ? 'Max' : `${levelCost}c`}</span>
                    </button>
                  </div>

                  {/* Education Tiers */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/50 flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-sky-300" />
                      Education Upgrades ({mochiState.educationTier}/3)
                    </div>
                    {MOCHI_EDUCATION_TIERS.slice(1).map((tier) => {
                      const unlocked = mochiState.educationTier >= tier.level;
                      const isNext = nextEduTier?.level === tier.level;
                      return (
                        <div
                          key={tier.level}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10"
                        >
                          <div className="min-w-0">
                            <div className="text-[11.5px] font-semibold truncate">{tier.name}</div>
                            <div className="text-[10px] text-white/50 truncate">{tier.perk}</div>
                          </div>
                          {unlocked ? (
                            <span className="text-[10px] font-bold text-emerald-300 shrink-0">Active</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleUpgradeEducation(tier.level)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer ${
                                isNext && metrics.coins >= tier.cost
                                  ? 'bg-sky-300 text-slate-950'
                                  : 'bg-white/10 text-white/65'
                              }`}
                            >
                              {tier.cost}c
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {tab === 'graduate' && (
                <div className="space-y-4">
                  <div className="rounded-3xl bg-gradient-to-br from-emerald-500/14 via-slate-900/40 to-amber-400/12 border border-white/14 p-4 space-y-3">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-400/20 border border-emerald-300/40 flex items-center justify-center text-emerald-200">
                      <Stethoscope className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-[14px] font-bold text-white">Bio Stethoscope Graduation</h4>
                      <p className="text-[11px] text-white/60 mt-1 leading-relaxed">
                        Complete at least 75% of any week to graduate {mochiState.name} with a 3D graduation cap and pulsing bio stethoscope.
                      </p>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10.5px]">
                        <span className="text-white/60">Best Week Progress</span>
                        <span className="tabular-nums font-bold text-amber-200">
                          {graduationEligibility.bestPct}% / 75%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-300 transition-all duration-500"
                          style={{ width: `${Math.min(100, Math.round((graduationEligibility.bestPct / 75) * 100))}%` }}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleGraduate}
                      className={`w-full py-2.5 rounded-xl text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                        mochiState.graduated
                          ? mochiState.stethoscopeEquipped
                            ? 'bg-emerald-400/25 border border-emerald-300/50 text-emerald-100'
                            : 'bg-white/12 border border-white/20 text-white'
                          : graduationEligibility.unlocked
                          ? 'bg-gradient-to-r from-amber-300 to-emerald-300 text-slate-950 shadow-lg hover:brightness-110'
                          : 'bg-white/8 border border-white/10 text-white/45'
                      }`}
                    >
                      <Stethoscope className="w-4 h-4" />
                      <span>
                        {!mochiState.graduated
                          ? graduationEligibility.unlocked
                            ? 'Graduate Now'
                            : 'Locked (Reach 75% Week)'
                          : mochiState.stethoscopeEquipped
                          ? 'Bio Stethoscope Equipped'
                          : 'Equip Bio Stethoscope'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </motion.div>
    </motion.div>
  );
};
