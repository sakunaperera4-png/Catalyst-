import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Loader2,
  Maximize2,
  Plus,
  Send,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import {
  ISLAND_HELPER_MODES,
  ISLAND_HELPER_ROLES,
  ISLAND_WELCOME_MESSAGE,
  extractSuggestedSteps,
  getTargetProgressPct,
  type IslandChatMessage,
  type IslandHelperModeId,
  type IslandHelperPrefs,
  type IslandHelperRoleId,
  type IslandTargetItem,
} from '../data/islandTargetHelper';

interface IslandTargetHelperPanelProps {
  variant?: 'compact' | 'drawer';
  target: IslandTargetItem;
  onChangeTarget: (next: IslandTargetItem) => void;
  messages: IslandChatMessage[];
  onChangeMessages: (next: IslandChatMessage[]) => void;
  prefs: IslandHelperPrefs;
  onChangePrefs: (next: IslandHelperPrefs) => void;
  nowPlayingTitle?: string;
  pomoTimeLabel?: string;
  activeAppLabel?: string;
  onExpandComfortView?: () => void;
  onClose?: () => void;
  onShowToast?: (msg: string) => void;
  onSyncStepToPlanner?: (stepTitle: string, durationMin?: number) => void;
  onOpenZenMode?: () => void;
}

const DAILY_BREAKDOWN_CHIPS: Array<{ label: string; prompt: string }> = [
  {
    label: 'Daily 3-step plan',
    prompt: 'Break down my 1st Target into 3 concrete, timed daily steps I can finish today. Format each step as a short numbered line.',
  },
  {
    label: '25m sprint blocks',
    prompt: 'Turn my 1st Target into focused 25-minute Pomodoro sprint blocks with clear outputs for each block.',
  },
  {
    label: 'Bio · Chem · Phys',
    prompt: 'Create a balanced daily breakdown covering Biology, Chemistry, and Physics revision + one past paper session.',
  },
  {
    label: 'Top priority now',
    prompt: 'What is the single highest-impact task I should put at the top of my Zen Ring right now for 30 minutes?',
  },
  {
    label: 'Past paper plan',
    prompt: 'Give me a timed past paper & MCQ review breakdown (attempt, mark, error log) for today.',
  },
  {
    label: 'Quiz me (3 Qs)',
    prompt: 'Ask me 3 quick check-in questions to test what I already know about my 1st Target.',
  },
];

export const IslandTargetHelperPanel: React.FC<IslandTargetHelperPanelProps> = ({
  variant = 'drawer',
  target,
  onChangeTarget,
  messages,
  onChangeMessages,
  prefs,
  onChangePrefs,
  nowPlayingTitle,
  pomoTimeLabel,
  activeAppLabel,
  onExpandComfortView,
  onClose,
  onShowToast,
  onSyncStepToPlanner,
  onOpenZenMode,
}) => {
  const isCompact = variant === 'compact';
  const [input, setInput] = useState('');
  const [newStepText, setNewStepText] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(target.title);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [serverReady, setServerReady] = useState<boolean | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  const progressPct = getTargetProgressPct(target);
  const activeModeMeta =
    ISLAND_HELPER_MODES.find((m) => m.id === prefs.mode) || ISLAND_HELPER_MODES[1];

  useEffect(() => {
    setTitleDraft(target.title);
  }, [target.title]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, loading]);

  useEffect(() => {
    let mounted = true;
    fetch('/api/island/status')
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => {
        if (mounted) setServerReady(Boolean(d.configured));
      })
      .catch(() => {
        if (mounted) setServerReady(null);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const commitTitle = () => {
    const clean = titleDraft.trim();
    if (clean && clean !== target.title) {
      onChangeTarget({ ...target, title: clean, updatedAt: Date.now() });
    }
    setEditingTitle(false);
  };

  const handleToggleStep = (stepId: string) => {
    onChangeTarget({
      ...target,
      checklist: target.checklist.map((s) =>
        s.id === stepId ? { ...s, done: !s.done } : s
      ),
      updatedAt: Date.now(),
    });
  };

  const handleRemoveStep = (stepId: string) => {
    onChangeTarget({
      ...target,
      checklist: target.checklist.filter((s) => s.id !== stepId),
      updatedAt: Date.now(),
    });
  };

  const handleAddStep = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (target.checklist.some((s) => s.text.toLowerCase() === clean.toLowerCase())) {
      onShowToast?.('Step is already on your 1st Target');
      return;
    }
    onChangeTarget({
      ...target,
      checklist: [
        ...target.checklist,
        { id: `ts-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text: clean, done: false },
      ],
      updatedAt: Date.now(),
    });
    setNewStepText('');
    onShowToast?.(`Added to 1st Target: ${clean}`);
  };

  const sendMessage = async (promptOverride?: string, modeOverride?: IslandHelperModeId) => {
    const text = (promptOverride ?? input).trim();
    if (!text || loading) return;

    const chosenMode = modeOverride ?? prefs.mode;
    setErrorMsg(null);
    if (!promptOverride) setInput('');

    const userMsg: IslandChatMessage = {
      id: `iu-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    onChangeMessages(nextHistory);
    setLoading(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== ISLAND_WELCOME_MESSAGE.id)
        .map((m) => ({ role: m.role, text: m.text }));

      const resp = await fetch('/api/island/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          mode: chosenMode,
          role: prefs.role,
          targetContext: {
            firstTargetTitle: target.title,
            subject: target.subject,
            dueLabel: target.dueLabel,
            progressPct,
            checklist: target.checklist.map((s) => ({ text: s.text, done: s.done })),
            nowPlayingTitle: nowPlayingTitle || '',
            pomoTimeLabel: pomoTimeLabel || '',
            activeApp: activeAppLabel || 'Desktop',
          },
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as {
        error?: string;
        reply?: string;
        modelUsed?: string;
        modeId?: IslandHelperModeId;
      };

      if (!resp.ok || data.error || !data.reply) {
        throw new Error(data.error || `Request failed (${resp.status}).`);
      }

      const botMsg: IslandChatMessage = {
        id: `im-${Date.now()}`,
        role: 'model',
        text: data.reply,
        modelUsed: data.modelUsed || activeModeMeta.modelName,
        modeId: data.modeId || chosenMode,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      onChangeMessages([...nextHistory, botMsg]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach My Island AI.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (msg: IslandChatMessage) => {
    navigator.clipboard?.writeText(msg.text).then(() => {
      setCopiedId(msg.id);
      window.setTimeout(() => setCopiedId(null), 1400);
    });
  };

  return (
    <div
      className={`flex flex-col text-white ${
        isCompact ? 'h-[430px] w-full' : 'h-full w-full'
      }`}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between gap-2 shrink-0 ${
          isCompact ? 'px-3 pt-2.5 pb-2 border-b border-white/10' : 'px-4 py-3.5 border-b border-white/14 bg-slate-950/45'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-emerald-300 via-cyan-300 to-sky-400 text-slate-950 flex items-center justify-center shrink-0 shadow">
            <Target className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className={`font-display font-bold truncate ${isCompact ? 'text-[12px]' : 'text-[14px]'}`}>
                My Island · 1st Target Helper
              </h3>
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0 bg-emerald-400"
                title={
                  serverReady === false
                    ? 'Configure GEMINI_API_KEY in Settings > Secrets'
                    : 'Free-tier Gemini Interactions API ready'
                }
              />
            </div>
            <p className="text-[10px] text-white/60 truncate">
              {activeModeMeta.modelName} · Free &amp; Anytime Multi-Turn AI
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isCompact && onExpandComfortView && (
            <button
              type="button"
              onClick={onExpandComfortView}
              title="Open Comfortable Side Drawer"
              aria-label="Open comfortable side drawer"
              className="h-7 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-semibold flex items-center gap-1 text-emerald-200"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Comfort</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onChangeMessages([ISLAND_WELCOME_MESSAGE]);
              setErrorMsg(null);
            }}
            title="Clear chat history"
            aria-label="Clear chat history"
            className="w-7 h-7 rounded-lg bg-white/8 hover:bg-white/18 flex items-center justify-center text-white/70 hover:text-white"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close 1st Target Helper"
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/22 flex items-center justify-center text-white/80 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 1st Target Focus Card with Interactive Radial Progress & Milestones */}
      <div className={`${isCompact ? 'px-3 py-2' : 'px-4 py-3'} border-b border-white/12 bg-white/[0.03] shrink-0 space-y-2.5`}>
        <div className="flex items-center gap-2.5">
          {/* Interactive Circular Radial Progress Ring */}
          <button
            type="button"
            onClick={() => {
              const firstOpen = target.checklist.find((s) => !s.done);
              if (firstOpen) {
                handleToggleStep(firstOpen.id);
                onShowToast?.(`Completed: ${firstOpen.text}`);
              } else if (target.checklist.length > 0) {
                onShowToast?.('All 1st Target steps completed!');
              }
            }}
            title={
              progressPct === 100
                ? '1st Target complete!'
                : 'Click to complete the next step'
            }
            className="relative w-12 h-12 shrink-0 flex items-center justify-center group cursor-pointer focus:outline-none"
          >
            <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
              <circle
                cx="24"
                cy="24"
                r="19"
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="4"
              />
              <circle
                cx="24"
                cy="24"
                r="19"
                fill="none"
                stroke="url(#island-ring-grad)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 19}
                strokeDashoffset={2 * Math.PI * 19 * (1 - progressPct / 100)}
                className="transition-all duration-500 ease-out"
              />
              <defs>
                <linearGradient id="island-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6ee7b7" />
                  <stop offset="55%" stopColor="#67e8f9" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute font-mono text-[10.5px] font-extrabold text-white tabular-nums group-hover:scale-110 transition-transform">
              {progressPct}%
            </span>
          </button>

          {editingTitle ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitTitle();
              }}
              className="flex-1 flex items-center gap-1.5"
            >
              <input
                type="text"
                value={titleDraft}
                autoFocus
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={commitTitle}
                aria-label="1st Target title"
                className="flex-1 h-7 px-2 rounded-lg bg-slate-950/70 border border-emerald-300/60 text-[12px] text-white outline-none"
              />
              <button
                type="submit"
                className="h-7 px-2 rounded-lg bg-emerald-400 text-slate-950 text-[10.5px] font-bold"
              >
                Save
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              title="Click to rename your 1st Target"
              className="flex-1 min-w-0 text-left group"
            >
              <div className="text-[10px] text-white/65 tabular-nums flex items-center gap-1.5">
                <span className="text-emerald-300 font-semibold">1st Target</span>
                <span aria-hidden="true">·</span>
                <span>
                  {target.checklist.filter((s) => s.done).length}/{target.checklist.length} steps done
                </span>
              </div>
              <div className={`${isCompact ? 'text-[12px]' : 'text-[13.5px]'} font-bold text-white truncate group-hover:text-emerald-200 transition-colors`}>
                {target.title}
              </div>
            </button>
          )}

          <div className="flex flex-col gap-1 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                void sendMessage(
                  `Break down my 1st Target "${target.title}" into 3-4 tiny timed daily steps I can finish today.`
                )
              }
              className="px-2.5 py-1 rounded-lg bg-emerald-400/20 hover:bg-emerald-400/32 border border-emerald-300/40 text-emerald-100 text-[10px] font-bold flex items-center justify-center gap-1 disabled:opacity-50"
            >
              <Sparkles className="w-3 h-3" />
              <span>Plan</span>
            </button>
            {onOpenZenMode && (
              <button
                type="button"
                onClick={onOpenZenMode}
                className="px-2.5 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-[9.5px] font-semibold text-white/85 text-center"
              >
                Zen Ring
              </button>
            )}
          </div>
        </div>

        {/* Interactive Segmented Milestone Bar (click any segment to toggle step) */}
        {target.checklist.length > 0 && (
          <div className="space-y-1">
            <div className="flex items-center gap-1 h-2">
              {target.checklist.map((step, idx) => (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => handleToggleStep(step.id)}
                  title={`Step ${idx + 1}: ${step.text} (${step.done ? 'Done — click to undo' : 'Click to complete'})`}
                  aria-label={`Toggle milestone ${idx + 1}: ${step.text}`}
                  className={`flex-1 h-full rounded-full transition-all duration-300 cursor-pointer ${
                    step.done
                      ? 'bg-gradient-to-r from-emerald-400 to-cyan-300 shadow-[0_0_8px_rgba(110,231,183,0.45)]'
                      : 'bg-white/14 hover:bg-white/30'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center justify-between text-[9.5px] text-white/55 tabular-nums">
              <span>{target.checklist.filter((s) => !s.done).length} remaining</span>
              <span>{progressPct === 100 ? 'Complete' : 'Tap any bar segment to toggle'}</span>
            </div>
          </div>
        )}

        {/* Checklist (compact shows up to 3, drawer shows all + quick add) */}
        <div className={`space-y-1 overflow-y-auto soundbeats-scroll pr-0.5 ${isCompact ? 'max-h-[64px]' : 'max-h-[120px]'}`}>
          {(isCompact ? target.checklist.slice(0, 3) : target.checklist).map((step) => (
            <div
              key={step.id}
              className="flex items-center gap-1.5 text-[11px] group"
            >
              <button
                type="button"
                onClick={() => handleToggleStep(step.id)}
                className="flex items-center gap-2 flex-1 min-w-0 text-left"
              >
                {step.done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-white/40 group-hover:text-emerald-200 shrink-0" />
                )}
                <span className={`truncate ${step.done ? 'line-through text-white/45' : 'text-white/90'}`}>
                  {step.text}
                </span>
              </button>
              {onSyncStepToPlanner && !step.done && (
                <button
                  type="button"
                  onClick={() => {
                    onSyncStepToPlanner(step.text, 30);
                    onShowToast?.(`Synced "${step.text}" to Weekly Planner & Zen Ring`);
                  }}
                  title="Send to Weekly Planner & Zen Ring"
                  className="opacity-0 group-hover:opacity-100 px-1.5 py-0.5 rounded bg-sky-400/20 hover:bg-sky-400/35 text-[9px] font-semibold text-sky-200 transition-opacity shrink-0"
                >
                  Sync
                </button>
              )}
              <button
                type="button"
                onClick={() => handleRemoveStep(step.id)}
                aria-label="Remove target step"
                className="opacity-0 group-hover:opacity-100 text-white/40 hover:text-rose-300 p-0.5 transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        {!isCompact && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAddStep(newStepText);
            }}
            className="flex items-center gap-1.5 pt-0.5"
          >
            <input
              type="text"
              value={newStepText}
              onChange={(e) => setNewStepText(e.target.value)}
              placeholder="Add a step to your 1st Target..."
              className="flex-1 h-7 px-2.5 rounded-lg bg-white/[0.06] border border-white/14 text-[11px] text-white placeholder:text-white/40 outline-none focus:border-emerald-300/60"
            />
            <button
              type="submit"
              disabled={!newStepText.trim()}
              aria-label="Add step"
              className="h-7 px-2.5 rounded-lg bg-white/12 hover:bg-white/22 disabled:opacity-40 text-[11px] font-semibold flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>Add</span>
            </button>
          </form>
        )}
      </div>

      {/* Role & Free-Tier Model Mode Selector */}
      <div className={`${isCompact ? 'px-3 py-1.5' : 'px-4 py-2'} border-b border-white/10 space-y-1.5 shrink-0`}>
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {ISLAND_HELPER_ROLES.map((r) => {
            const active = prefs.role === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => onChangePrefs({ ...prefs, role: r.id as IslandHelperRoleId })}
                title={r.desc}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold whitespace-nowrap border transition-colors ${
                  active
                    ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                    : 'bg-white/[0.06] border-white/12 text-white/75 hover:bg-white/14'
                }`}
              >
                {isCompact ? r.shortLabel : r.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {ISLAND_HELPER_MODES.map((m) => {
            const active = prefs.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangePrefs({ ...prefs, mode: m.id })}
                title={`${m.modelName}: ${m.desc}`}
                className={`px-2 py-0.5 rounded-lg text-[9.5px] font-mono font-semibold whitespace-nowrap border transition-colors ${
                  active
                    ? 'bg-sky-400/28 text-sky-100 border-sky-300/60'
                    : 'bg-white/[0.04] border-white/10 text-white/55 hover:text-white/85'
                }`}
              >
                {m.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Conversation Thread */}
      <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll px-3 py-2.5 space-y-2.5">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const suggested = !isUser && msg.id !== ISLAND_WELCOME_MESSAGE.id ? extractSuggestedSteps(msg.text) : [];
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-3 py-2 text-[11.5px] leading-relaxed border ${
                  isUser
                    ? 'bg-emerald-400 text-slate-950 font-medium border-emerald-200/70 rounded-br-sm'
                    : 'bg-white/[0.09] text-white/95 border-white/15 rounded-bl-sm'
                }`}
              >
                <p className="whitespace-pre-wrap break-words select-text">{msg.text}</p>

                {suggested.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-white/14 space-y-1">
                    <div className="text-[9.5px] uppercase tracking-wider text-emerald-300 font-bold">
                      Add to 1st Target
                    </div>
                    {suggested.slice(0, isCompact ? 2 : 4).map((stepLine, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleAddStep(stepLine)}
                        className="w-full text-left px-2 py-1 rounded-lg bg-emerald-400/12 hover:bg-emerald-400/24 border border-emerald-300/25 text-[10.5px] text-emerald-100 flex items-center gap-1.5 transition-colors"
                      >
                        <Plus className="w-3 h-3 shrink-0" />
                        <span className="truncate">{stepLine}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5 px-1 text-[9.5px] text-white/40">
                <span>{msg.timestamp}</span>
                {!isUser && msg.modelUsed && (
                  <span className="font-mono text-white/45">{msg.modelUsed}</span>
                )}
                {!isUser && msg.id !== ISLAND_WELCOME_MESSAGE.id && (
                  <button
                    type="button"
                    onClick={() => handleCopy(msg)}
                    className="hover:text-white flex items-center gap-0.5"
                    aria-label="Copy AI reply"
                  >
                    {copiedId === msg.id ? (
                      <Check className="w-2.5 h-2.5 text-emerald-300" />
                    ) : (
                      <Copy className="w-2.5 h-2.5" />
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-start">
            <div className="rounded-2xl rounded-bl-sm bg-white/[0.08] border border-white/15 px-3 py-2 flex items-center gap-2 text-[11.5px] text-emerald-200">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Thinking with {activeModeMeta.modelName}…</span>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl bg-rose-500/20 border border-rose-400/40 px-3 py-2 text-[11px] text-rose-100 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="break-words">{errorMsg}</div>
              <button
                type="button"
                onClick={() => {
                  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
                  if (lastUser) void sendMessage(lastUser.text, 'fast');
                }}
                className="mt-1 px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[10px] font-semibold"
              >
                Retry Fast
              </button>
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Quick-Action Prompt Chips for Daily Task Breakdown */}
      <div className={`${isCompact ? 'px-3 py-1.5' : 'px-4 py-2'} border-t border-white/10 space-y-1 shrink-0`}>
        {!isCompact && (
          <div className="text-[10px] text-white/50 font-medium">
            Daily task breakdown prompts
          </div>
        )}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {DAILY_BREAKDOWN_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={loading}
              onClick={() => void sendMessage(chip.prompt)}
              className="px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-emerald-400/22 border border-white/14 hover:border-emerald-300/40 text-[10.5px] font-medium text-white/90 whitespace-nowrap disabled:opacity-45 transition-colors"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className={`${isCompact ? 'px-3 pb-2.5 pt-1.5' : 'p-3.5'} bg-slate-950/60 border-t border-white/12 flex items-center gap-2 shrink-0`}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask your 1st Target Helper..."
          disabled={loading}
          className="flex-1 min-w-0 h-8 px-3 rounded-xl bg-white/[0.08] border border-white/20 text-[12px] text-white placeholder:text-white/45 outline-none focus:border-emerald-300"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message to My Island Helper"
          className="h-8 w-8 rounded-xl bg-gradient-to-br from-emerald-300 to-sky-400 hover:brightness-110 disabled:opacity-45 text-slate-950 flex items-center justify-center shrink-0 transition-all shadow"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
