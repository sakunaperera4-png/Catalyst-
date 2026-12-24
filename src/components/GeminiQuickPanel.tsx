import React, { useState } from 'react';
import { BookmarkPlus, Loader2, Send, Sparkles, X } from 'lucide-react';
import type { AiActionPayload } from './AiAssistantBar';

interface GeminiMessage {
  id: string;
  role: 'user' | 'assistant';
  title?: string;
  text: string;
  steps?: string[];
  error?: boolean;
}

interface GeminiQuickPanelProps {
  onClose: () => void;
  onExecuteActions: (actions: AiActionPayload[]) => void;
  onSaveToNotes: (title: string, body: string) => void;
  activeAppLabel: string;
}

const QUICK_PROMPTS = [
  'Add a task "Review notes" at 18:00',
  'Switch to calm focus music',
  'Solve 18% of 4,250 step by step',
  'Enable snowfall edge effect',
];

export const GeminiQuickPanel: React.FC<GeminiQuickPanelProps> = ({
  onClose,
  onExecuteActions,
  onSaveToNotes,
  activeAppLabel,
}) => {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<GeminiMessage[]>([]);

  const sendPrompt = async (textToSend?: string) => {
    const prompt = (textToSend ?? input).trim();
    if (!prompt || busy) return;
    setInput('');
    setBusy(true);
    const userMsg: GeminiMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: prompt,
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const resp = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          context: { activeApp: activeAppLabel },
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data?.error || `Request failed (${resp.status})`);
      }
      if (Array.isArray(data?.actions) && data.actions.length > 0) {
        onExecuteActions(data.actions);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          title: data.title || 'Gemini',
          text: data.answer || 'Done.',
          steps: Array.isArray(data.steps) ? data.steps : [],
        },
      ]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Gemini right now.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          title: 'Gemini Notice',
          text: msg,
          error: true,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="semii-carved-card fixed bottom-[78px] right-4 z-[55] w-[336px] max-w-[calc(100vw-2rem)] max-h-[68vh] rounded-[24px] flex flex-col overflow-hidden text-white shadow-2xl border border-white/22"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-white/12 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-sky-400 via-indigo-400 to-fuchsia-400 flex items-center justify-center text-slate-950 shadow">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="text-[12.5px] font-bold leading-tight">Gemini AI</div>
            <div className="text-[9.5px] text-white/55">Quick Assistant · OS Actions</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Gemini AI"
          className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/75"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 min-h-[160px] max-h-[300px] overflow-y-auto soundbeats-scroll p-3 space-y-2.5">
        {messages.length === 0 ? (
          <div className="space-y-2">
            <p className="text-[11.5px] text-white/70 leading-snug">
              Ask a question, solve math, add tasks, or control Catalyst OS directly.
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => void sendPrompt(qp)}
                  className="text-left px-2.5 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 text-[11px] text-white/85 transition-colors"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl px-3 py-2 text-[11.5px] space-y-1 ${
                m.role === 'user'
                  ? 'bg-sky-400/20 border border-sky-300/30 ml-6'
                  : m.error
                  ? 'bg-rose-500/18 border border-rose-300/35 mr-2'
                  : 'bg-white/[0.08] border border-white/12 mr-2'
              }`}
            >
              {m.title && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-200">
                    {m.title}
                  </span>
                  {!m.error && m.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() =>
                        onSaveToNotes(
                          m.title || 'Gemini Note',
                          [m.text, ...(m.steps || [])].join('\n')
                        )
                      }
                      title="Save to Quick Notes"
                      className="text-white/55 hover:text-emerald-300"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
              <div className="text-white/90 leading-snug whitespace-pre-wrap">{m.text}</div>
              {m.steps && m.steps.length > 0 && (
                <ul className="space-y-0.5 text-[10.5px] text-white/65 list-disc list-inside pt-0.5">
                  {m.steps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              )}
            </div>
          ))
        )}
        {busy && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-white/[0.06] text-[11px] text-white/70">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-300" />
            <span>Thinking…</span>
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendPrompt();
        }}
        className="p-2.5 border-t border-white/12 flex items-center gap-1.5 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Gemini…"
          className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-[12px] text-white placeholder:text-white/45 outline-none focus:border-sky-300"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          aria-label="Send prompt"
          className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-400 text-slate-950 flex items-center justify-center disabled:opacity-45 shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
