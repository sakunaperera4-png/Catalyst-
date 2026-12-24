import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  getDayOfWeekFromDateStr,
  getWeekDatesForRef,
  getWeekKey,
  type StudyStore,
} from '../data/studyTypes';
import {
  executePlannerBotOperations,
  type PlannerBotOperation,
} from '../utils/plannerAiExecutor';

export interface PlannerChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  appliedChanges?: string[];
  timestamp: string;
}

interface StudyPlannerChatDrawerProps {
  store: StudyStore;
  viewedRefDateStr: string;
  viewedWeekRangeLabel: string;
  onApplyStore: (nextStore: StudyStore) => void;
  onNavigateWeek?: (target: 'prev' | 'next' | 'current') => void;
  onShowToast: (msg: string) => void;
  onClose: () => void;
}

const CHAT_STORAGE_KEY = 'semii_study_planner_chat_v1';

const WELCOME_MSG: PlannerChatMessage = {
  id: 'welcome-planner-bot',
  role: 'model',
  text: 'Hi! Tell me anything you want to change in your Weekly Planner — add slots (even everyday or weekdays), remove items, move or reschedule classes, rename tasks, or manage weekly goals.',
  timestamp: 'Ready',
};

const QUICK_PROMPTS = [
  'Add 6am-7am Biology Recall everyday',
  'Move Physics Class to Friday 4pm-7pm',
  'Rename Chemistry Revise to Organic Drill',
  'Clear all completed tasks',
];

export const StudyPlannerChatDrawer: React.FC<StudyPlannerChatDrawerProps> = ({
  store,
  viewedRefDateStr,
  viewedWeekRangeLabel,
  onApplyStore,
  onNavigateWeek,
  onShowToast,
  onClose,
}) => {
  const [messages, setMessages] = useState<PlannerChatMessage[]>(() => {
    if (typeof window === 'undefined') return [WELCOME_MSG];
    try {
      const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
      if (!raw) return [WELCOME_MSG];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : [WELCOME_MSG];
    } catch {
      return [WELCOME_MSG];
    }
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<StudyStore | null>(null);

  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // ignore
    }
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || loading) return;

    setErrorMsg(null);
    if (!promptText) setInput('');

    const userMsg: PlannerChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const weekDates = getWeekDatesForRef(viewedRefDateStr);
      const viewedWeekKey = weekDates[0].dateStr;
      const visibleTasks = store.tasks
        .filter((t) => {
          if (t.inboxUnscheduled) return false;
          if (!t.oneWeekOnly) return true;
          return (t.weekKey || getWeekKey(t.dateStr)) === viewedWeekKey;
        })
        .map((t) => ({
          id: t.id,
          day: t.dayOfWeek || getDayOfWeekFromDateStr(t.dateStr),
          startTime: t.startTime,
          endTime: t.endTime,
          title: t.title,
          category: t.category || 'self-study',
          completed: t.completed,
          starred: Boolean(t.starred),
          oneWeekOnly: Boolean(t.oneWeekOnly),
          notes: t.notes || '',
        }));

      // Exclude the static welcome message from Gemini history so turns start cleanly with user
      const apiMessages = nextHistory
        .filter((m) => m.id !== WELCOME_MSG.id)
        .map((m) => ({ role: m.role, text: m.text }));

      const resp = await fetch('/api/study/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          plannerContext: {
            viewedWeekKey,
            viewedWeekRangeLabel,
            viewedRefDateStr,
            subjects: store.subjects.map((s) => ({
              id: s.id,
              name: s.name,
              weeklyTargetHours: s.weeklyTargetHours,
            })),
            tasks: visibleTasks,
            weeklyTodos: (store.weeklyTodos || []).map((w) => ({
              id: w.id,
              title: w.title,
              category: w.category,
              completed: w.completed,
              dayOfWeek: w.dayOfWeek || '',
            })),
          },
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as {
        error?: string;
        reply?: string;
        operations?: PlannerBotOperation[];
      };

      if (!resp.ok) {
        throw new Error(data.error || `Planner assistant failed (${resp.status}).`);
      }

      const ops = Array.isArray(data.operations) ? data.operations : [];
      let appliedChanges: string[] = [];

      if (ops.length > 0) {
        const execResult = executePlannerBotOperations(store, viewedRefDateStr, ops);
        if (execResult.changedCount > 0) {
          setUndoSnapshot(store);
          onApplyStore(execResult.updatedStore);
          onShowToast(
            execResult.summaryLines[0] || `Applied ${execResult.changedCount} planner change(s)`
          );
        }
        if (execResult.navigateWeekTarget && onNavigateWeek) {
          onNavigateWeek(execResult.navigateWeekTarget);
        }
        appliedChanges = execResult.summaryLines;
      }

      const botMsg: PlannerChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.reply || 'Updated your weekly planner.',
        appliedChanges,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Planner Assistant.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleUndoLast = () => {
    if (!undoSnapshot) return;
    onApplyStore(undoSnapshot);
    setUndoSnapshot(null);
    onShowToast('Reverted last AI planner change');
    setMessages((prev) => [
      ...prev,
      {
        id: `undo-${Date.now()}`,
        role: 'model',
        text: 'Undid the previous planner edit and restored your schedule.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  return (
    <motion.aside
      initial={{ x: '100%', opacity: 0.5 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0.4 }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
      className="absolute top-0 right-0 bottom-0 z-40 w-full sm:w-[400px] bg-slate-950/90 backdrop-blur-2xl border-l border-white/22 shadow-[-20px_0_50px_rgba(0,0,0,0.55)] flex flex-col text-white"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/15 flex items-center justify-between gap-2 shrink-0 bg-slate-950/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-emerald-400 text-slate-950 flex items-center justify-center shrink-0 shadow">
            <Bot className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-display text-[13.5px] font-bold truncate">
                Weekly Planner Assistant
              </h3>
              <Sparkles className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            </div>
            <p className="text-[10.5px] text-white/60 truncate">
              {viewedWeekRangeLabel} · Add, Remove, Move &amp; Rename
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {undoSnapshot && (
            <button
              type="button"
              onClick={handleUndoLast}
              title="Undo last AI edit"
              className="h-7 px-2 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-200 text-[10.5px] font-semibold flex items-center gap-1"
            >
              <Undo2 className="w-3 h-3" />
              <span>Undo</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setMessages([WELCOME_MSG]);
              setErrorMsg(null);
            }}
            title="Clear conversation"
            className="w-7 h-7 rounded-lg bg-white/8 hover:bg-white/15 flex items-center justify-center text-white/65 hover:text-white"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Planner Chatbot"
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Prompt Suggestions */}
      <div className="px-3.5 py-2 border-b border-white/10 flex flex-wrap gap-1.5 shrink-0 bg-white/[0.02]">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => sendMessage(q)}
            className="px-2 py-1 rounded-lg bg-sky-400/12 hover:bg-sky-400/25 border border-sky-300/25 text-[10.5px] text-sky-100 transition-colors disabled:opacity-50 text-left"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Scrollable Conversation Thread */}
      <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll p-3.5 space-y-3">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[12px] leading-relaxed border ${
                  isUser
                    ? 'bg-sky-400 text-slate-950 font-medium border-sky-200/70 rounded-br-sm'
                    : 'bg-white/[0.08] text-white/95 border-white/15 rounded-bl-sm'
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{msg.text}</p>

                {msg.appliedChanges && msg.appliedChanges.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-white/15 space-y-1">
                    {msg.appliedChanges.map((line, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-1.5 text-[10.5px] font-medium text-emerald-300"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{line}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <span className="text-[9.5px] text-white/40 mt-1 px-1">{msg.timestamp}</span>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-start">
            <div className="rounded-2xl rounded-bl-sm bg-white/[0.08] border border-white/15 px-3.5 py-2.5 flex items-center gap-2 text-[12px] text-sky-200">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Updating your weekly planner...</span>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl bg-rose-500/20 border border-rose-400/40 px-3 py-2 text-[11.5px] text-rose-100 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="p-3 border-t border-white/15 bg-slate-950/75 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Add, remove, move, or rename anything..."
          disabled={loading}
          className="flex-1 h-9 px-3 rounded-xl bg-white/[0.08] border border-white/20 text-[12px] text-white placeholder:text-white/45 outline-none focus:border-sky-300"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message to planner assistant"
          className="h-9 w-9 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 hover:brightness-110 disabled:opacity-45 text-slate-950 flex items-center justify-center shrink-0 transition-all shadow"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </motion.aside>
  );
};
