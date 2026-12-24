import React, { useMemo, useState } from 'react';
import { Clipboard, Copy, Pin, Plus, Search, Trash2, X } from 'lucide-react';

export interface ClipboardItem {
  id: string;
  kind: 'text' | 'image';
  content: string;
  pinned?: boolean;
  at: string;
}

interface ClipboardHistoryModalProps {
  items: ClipboardItem[];
  onCopy: (item: ClipboardItem) => void;
  onAddManual: (text: string) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onClearUnpinned: () => void;
  onClose: () => void;
}

export const ClipboardHistoryModal: React.FC<ClipboardHistoryModalProps> = ({
  items,
  onCopy,
  onAddManual,
  onTogglePin,
  onDelete,
  onClearUnpinned,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState('');

  const sorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...items]
      .filter((i) => !q || (i.kind === 'text' && i.content.toLowerCase().includes(q)))
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [items, query]);

  return (
    <div
      className="fixed inset-0 z-[74] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="semii-carved-card w-full max-w-md max-h-[76vh] rounded-[24px] flex flex-col overflow-hidden text-white shadow-2xl border border-white/22"
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/12 shrink-0">
          <div className="flex items-center gap-2">
            <Clipboard className="w-4 h-4 text-emerald-300" />
            <div>
              <h2 className="text-[13px] font-bold leading-tight">Clipboard History</h2>
              <div className="text-[9.5px] text-white/55 font-mono">Alt+V / Ctrl+Shift+V</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {items.some((i) => !i.pinned) && (
              <button
                type="button"
                onClick={onClearUnpinned}
                className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-rose-500/25 text-[10px] font-semibold text-white/75 hover:text-rose-100"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Clipboard History"
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Search & quick add */}
        <div className="p-3 space-y-2 border-b border-white/10 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-white/45 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search copied snippets…"
              className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-[11.5px] text-white placeholder:text-white/45 outline-none focus:border-emerald-300"
            />
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              onAddManual(draft.trim());
              setDraft('');
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Pin or save a snippet…"
              className="flex-1 min-w-0 px-2.5 py-1 rounded-xl bg-white/10 border border-white/15 text-[11.5px] text-white placeholder:text-white/45 outline-none"
            />
            <button
              type="submit"
              className="px-2.5 py-1 rounded-xl bg-emerald-400 text-slate-950 font-bold text-[11px] flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>Save</span>
            </button>
          </form>
        </div>

        {/* List */}
        <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll p-3 space-y-2">
          {sorted.length === 0 ? (
            <div className="text-center py-8 text-[11.5px] text-white/50">
              Copy text or paste an image anywhere in Catalyst OS to capture it here.
            </div>
          ) : (
            sorted.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-2.5 space-y-1.5 ${
                  item.pinned
                    ? 'bg-emerald-400/12 border-emerald-300/35'
                    : 'bg-white/[0.06] border-white/12'
                }`}
              >
                {item.kind === 'image' ? (
                  <img
                    src={item.content}
                    alt="Copied image"
                    className="w-full max-h-28 object-contain rounded-xl bg-black/30"
                  />
                ) : (
                  <p className="text-[11.5px] text-white/90 whitespace-pre-wrap break-words line-clamp-3">
                    {item.content}
                  </p>
                )}
                <div className="flex items-center justify-between gap-1.5 text-[10px]">
                  <span className="font-mono text-white/45">{item.at}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onCopy(item)}
                      className="px-2 py-0.5 rounded-lg bg-white/12 hover:bg-white/22 text-white flex items-center gap-1 font-semibold"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onTogglePin(item.id)}
                      title={item.pinned ? 'Unpin' : 'Pin'}
                      className={`p-1 rounded-lg ${
                        item.pinned
                          ? 'bg-emerald-400/30 text-emerald-100'
                          : 'bg-white/10 text-white/65 hover:text-white'
                      }`}
                    >
                      <Pin className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      title="Delete"
                      className="p-1 rounded-lg bg-white/10 text-white/60 hover:bg-rose-500/25 hover:text-rose-100"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
