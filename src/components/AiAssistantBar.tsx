import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calculator,
  Check,
  Copy,
  Loader2,
  Mic,
  Send,
  Sparkles,
  StickyNote,
  Target,
  X,
} from 'lucide-react';
import type { ActiveMacApp } from './MacShellBar';
import {
  buildGoogleSearchUrl,
  openExternalTab,
  parseSearchOrUrlInput,
} from '../data/webApps';

export interface AiActionPayload {
  type: string;
  value?: string;
  extra?: string;
}

export interface AiAssistResponse {
  title: string;
  answer: string;
  steps: string[];
  category: string;
  actions: AiActionPayload[];
}

interface AiAssistantBarProps {
  activeApp: ActiveMacApp | null;
  nowPlayingTitle: string;
  onExecuteActions: (actions: AiActionPayload[]) => void;
  onSaveToNotes: (title: string, body: string) => void;
  onOpenCalculator: () => void;
  onShowToast: (msg: string) => void;
  enforceHttps?: boolean;
  allowBacktickGoogleSearch?: boolean;
  allowDirectUrl?: boolean;
  clearAfterLaunch?: boolean;
  onOpenIslandHelper?: () => void;
  islandProgressPct?: number;
}

export const AiAssistantBar: React.FC<AiAssistantBarProps> = ({
  activeApp,
  nowPlayingTitle,
  onExecuteActions,
  onSaveToNotes,
  onOpenCalculator,
  onShowToast,
  enforceHttps = false,
  allowBacktickGoogleSearch = true,
  allowDirectUrl = true,
  clearAfterLaunch = true,
  onOpenIslandHelper,
  islandProgressPct = 0,
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiAssistResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [listening, setListening] = useState(false);

  const runQuery = async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;

    const parsed = parseSearchOrUrlInput(clean, enforceHttps);
    if (parsed.kind === 'google' && allowBacktickGoogleSearch) {
      openExternalTab(parsed.url, { enforceHttps: true });
      onShowToast(`Opened Google Search: "${parsed.query}"`);
      if (clearAfterLaunch) setQuery('');
      return;
    }
    if (parsed.kind === 'url' && allowDirectUrl) {
      const openedUrl = openExternalTab(parsed.url, { enforceHttps });
      onShowToast(`Opened ${openedUrl.replace(/^https?:\/\//, '')} in new tab`);
      if (clearAfterLaunch) setQuery('');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const resp = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: clean,
          context: {
            activeApp: activeApp || 'free-desktop',
            nowPlayingTitle,
          },
        }),
      });
      const data = (await resp.json()) as Partial<AiAssistResponse> & { error?: string };
      if (!resp.ok || data.error) {
        setErrorMsg(data.error || `Request failed (${resp.status})`);
        setResult(null);
      } else {
        const normalized: AiAssistResponse = {
          title: data.title || 'Catalyst My AI',
          answer: data.answer || 'Done.',
          steps: Array.isArray(data.steps) ? data.steps : [],
          category: data.category || 'general',
          actions: Array.isArray(data.actions) ? data.actions : [],
        };
        setResult(normalized);
        if (normalized.actions.length > 0) {
          onExecuteActions(normalized.actions);
        }
      }
    } catch {
      setErrorMsg('Unable to reach My AI server endpoint.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleVoicePrompt = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) {
      onShowToast('Type any URL, query + `, or AI question into the bar');
      return;
    }
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rec = new (SpeechRec as any)();
      rec.lang = 'en-US';
      setListening(true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      rec.onresult = (ev: any) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        setQuery(transcript);
        setListening(false);
        if (transcript) runQuery(transcript);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    const text = [result.title, result.answer, ...result.steps].join('\n');
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  const handleInputChange = (nextVal: string) => {
    // Pressing backtick ` after typing a site or search phrase immediately redirects browser to Google Search
    if (allowBacktickGoogleSearch && nextVal.endsWith('`')) {
      const stripped = nextVal.replace(/`+$/g, '').trim();
      if (stripped.length > 0) {
        const googleUrl = buildGoogleSearchUrl(stripped);
        openExternalTab(googleUrl, { enforceHttps: true });
        onShowToast(`Google Search: "${stripped}"`);
        setQuery('');
        return;
      }
    }
    setQuery(nextVal);
  };

  return (
    <div className="w-full flex flex-col items-center gap-3">
      {/* Frosted Assistant & Web Address Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runQuery(query);
        }}
        className="w-full semii-carved-card rounded-full px-3.5 py-1.5 flex items-center gap-2 shadow-[0_14px_38px_rgba(0,0,0,0.35)] border border-white/25"
      >
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-300 via-cyan-300 to-sky-400 text-slate-950 flex items-center justify-center shrink-0 shadow">
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder="Type web address (ap.lk), query + ` for Google, or ask AI..."
          aria-label="Search Web Address, Google (`), or My AI"
          className="flex-1 min-w-0 bg-transparent text-[13px] text-white placeholder:text-white/60 outline-none"
        />
        {(query || result || errorMsg) && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResult(null);
              setErrorMsg(null);
            }}
            aria-label="Clear assistant"
            className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 text-white/75 flex items-center justify-center shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        )}
        <button
          type="button"
          onClick={handleVoicePrompt}
          aria-label="Voice input for My AI"
          className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors shrink-0 ${
            listening
              ? 'bg-emerald-400 text-emerald-950 animate-pulse'
              : 'bg-white/10 hover:bg-white/20 text-white/80'
          }`}
        >
          <Mic className="w-3.5 h-3.5" />
        </button>
        {onOpenIslandHelper && (
          <button
            type="button"
            onClick={onOpenIslandHelper}
            title={`Target Progress ${islandProgressPct ?? 0}%`}
            aria-label="Open Target Helper"
            className="w-7 h-7 rounded-full bg-white/12 hover:bg-emerald-400/28 border border-emerald-300/40 text-emerald-100 flex items-center justify-center transition-colors shrink-0"
          >
            <Target className="w-3.5 h-3.5 text-emerald-300" />
          </button>
        )}
        <button
          type="submit"
          disabled={loading || !query.trim()}
          aria-label="Go or Ask"
          className="px-3 h-7 rounded-full bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-emerald-950 text-[11.5px] font-bold flex items-center gap-1 transition-colors shrink-0"
        >
          <Send className="w-3 h-3" />
          <span>Go</span>
        </button>
      </form>

      {/* Error Banner */}
      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="w-full max-w-[390px] rounded-2xl bg-rose-500/20 backdrop-blur-2xl border border-rose-300/40 px-4 py-3 text-[12px] text-rose-100 flex items-center justify-between gap-2 shadow-xl"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="p-1 rounded-lg hover:bg-white/15 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3x4 Frosted-Glass Answer Card when answered */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 6 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="w-full max-w-[360px] aspect-[3/4] semii-carved-card rounded-[26px] p-4 text-white flex flex-col justify-between gap-3 shadow-[0_26px_70px_rgba(0,0,0,0.5)] border border-white/25 overflow-hidden"
          >
            {/* Row 1 (3-column header): Icon · Title · Category + Close */}
            <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 pb-2 border-b border-white/12 shrink-0">
              <div className="w-7 h-7 rounded-xl bg-emerald-400/20 border border-emerald-300/35 text-emerald-200 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-[12.5px] font-bold truncate">{result.title}</div>
                <div className="text-[10px] uppercase tracking-wider text-emerald-300/85 font-mono">
                  {result.category}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResult(null)}
                aria-label="Close AI answer card"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Row 2: Main Computed Answer Highlight */}
            <div className="rounded-2xl bg-white/[0.08] border border-white/15 p-3.5 shrink-0">
              <div className="text-[10px] uppercase tracking-wider text-white/55 mb-1 font-semibold">
                Answer
              </div>
              <div className="font-display text-[17px] sm:text-[18px] font-extrabold text-emerald-200 leading-snug break-words select-text">
                {result.answer}
              </div>
            </div>

            {/* Row 3: Step-by-Step Breakdown / Actions (3x4 grid interior) */}
            <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-1.5 pr-0.5">
              {result.steps.length > 0 ? (
                result.steps.map((step, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-[20px_1fr] gap-2 rounded-xl bg-white/[0.05] border border-white/10 px-2.5 py-2 text-[11.5px] text-white/85 leading-snug select-text"
                  >
                    <span className="font-mono text-[10.5px] text-emerald-300 font-bold">
                      {idx + 1}.
                    </span>
                    <span>{step}</span>
                  </div>
                ))
              ) : (
                <div className="h-full flex items-center justify-center text-[11.5px] text-white/55 text-center px-4">
                  Command applied to Catalyst Workspace.
                </div>
              )}

              {result.actions.length > 0 && (
                <div className="pt-1 flex flex-wrap gap-1">
                  {result.actions.map((act, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/35 text-[10px] font-mono text-emerald-200"
                    >
                      {act.type}
                      {act.value ? `: ${act.value}` : ''}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Row 4 (3-column footer): Copy · Save to Notes · Open Calculator */}
            <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-white/12 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onSaveToNotes(
                    result.title,
                    `${result.answer}\n\n${result.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`
                  )
                }
                className="py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors"
              >
                <StickyNote className="w-3.5 h-3.5 text-emerald-300" />
                <span>Note</span>
              </button>
              <button
                type="button"
                onClick={onOpenCalculator}
                className="py-2 rounded-xl bg-emerald-400/25 hover:bg-emerald-400/35 border border-emerald-300/40 text-emerald-100 text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>Calc</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
