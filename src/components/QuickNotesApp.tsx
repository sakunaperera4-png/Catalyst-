import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  Download,
  Mic,
  Pin,
  Plus,
  Search,
  Square,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { MacWindowControls } from './MacWindowHeader';

export interface VoiceNoteClip {
  id: string;
  label: string;
  audioDataUrl: string;
  durationSec: number;
  createdAt: string;
}

export interface QuickNoteItem {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  color: string;
  updatedAt: string;
  voiceNotes?: VoiceNoteClip[];
}

const NOTES_STORAGE_KEY = 'semii_quick_notes_v1';

export function loadQuickNotes(): QuickNoteItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveQuickNotes(notes: QuickNoteItem[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // ignore storage quota errors
  }
}

const NOTE_ACCENTS = ['#6ee7b7', '#38bdf8', '#fbbf24', '#c084fc', '#fb7185'];

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.max(0, Math.floor(sec % 60));
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface QuickNotesAppProps {
  notes: QuickNoteItem[];
  onUpdateNotes: React.Dispatch<React.SetStateAction<QuickNoteItem[]>>;
  isSplit?: boolean;
  isMaximized?: boolean;
  onClose?: () => void;
  onMinimize?: () => void;
  onToggleMaximize?: () => void;
  onSnapLeft?: () => void;
  onSnapRight?: () => void;
  onShowToast: (msg: string) => void;
}

export const QuickNotesApp: React.FC<QuickNotesAppProps> = ({
  notes,
  onUpdateNotes,
  isSplit = false,
  isMaximized = false,
  onClose,
  onMinimize,
  onToggleMaximize,
  onSnapLeft,
  onSnapRight,
  onShowToast,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(() => notes[0]?.id ?? null);
  const [search, setSearch] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const tickRef = useRef<number | null>(null);
  const recordStartRef = useRef<number>(0);

  useEffect(() => {
    if (!selectedId && notes[0]) {
      setSelectedId(notes[0].id);
    }
  }, [notes, selectedId]);

  useEffect(() => {
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned));
    if (!q) return sorted;
    return sorted.filter(
      (n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)
    );
  }, [notes, search]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedId) || filtered[0] || null,
    [notes, selectedId, filtered]
  );

  const handleCreateNote = () => {
    const created: QuickNoteItem = {
      id: `note-${Date.now()}`,
      title: 'Untitled Note',
      body: '',
      pinned: false,
      color: NOTE_ACCENTS[notes.length % NOTE_ACCENTS.length],
      updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      voiceNotes: [],
    };
    onUpdateNotes((prev) => [created, ...prev]);
    setSelectedId(created.id);
    return created.id;
  };

  const handleUpdateActive = (patch: Partial<QuickNoteItem>) => {
    if (!activeNote) return;
    const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    onUpdateNotes((prev) =>
      prev.map((n) => (n.id === activeNote.id ? { ...n, ...patch, updatedAt: stamp } : n))
    );
  };

  const handleDeleteNote = (id: string) => {
    onUpdateNotes((prev) => prev.filter((n) => n.id !== id));
    if (selectedId === id) {
      setSelectedId(notes.find((n) => n.id !== id)?.id ?? null);
    }
  };

  const stopVoiceRecording = () => {
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const startVoiceRecording = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      onShowToast('Voice recording is not supported in this browser.');
      return;
    }
    let targetNoteId = activeNote?.id || null;
    if (!targetNoteId) {
      targetNoteId = handleCreateNote();
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recordStartRef.current = Date.now();
      setRecordSeconds(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const dur = Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000));
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = String(reader.result || '');
          if (!dataUrl || !targetNoteId) return;
          const clip: VoiceNoteClip = {
            id: `voice-${Date.now()}`,
            label: `Voice Note · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
            audioDataUrl: dataUrl,
            durationSec: dur,
            createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
          onUpdateNotes((prev) =>
            prev.map((n) =>
              n.id === targetNoteId
                ? {
                    ...n,
                    voiceNotes: [clip, ...(n.voiceNotes || [])],
                    updatedAt: clip.createdAt,
                  }
                : n
            )
          );
          onShowToast('Voice note saved');
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
      setIsRecording(true);
      tickRef.current = window.setInterval(() => {
        setRecordSeconds(Math.floor((Date.now() - recordStartRef.current) / 1000));
      }, 400);
    } catch {
      onShowToast('Microphone access denied. Allow mic to record voice notes.');
    }
  };

  const handleDeleteVoiceClip = (clipId: string) => {
    if (!activeNote) return;
    handleUpdateActive({
      voiceNotes: (activeNote.voiceNotes || []).filter((v) => v.id !== clipId),
    });
  };

  const handleExportMarkdown = () => {
    if (!activeNote) return;
    const blob = new Blob([`# ${activeNote.title}\n\n${activeNote.body}\n`], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeNote.title || 'catalyst-note').replace(/[^a-zA-Z0-9_-]/g, '_')}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onShowToast(`Saved "${activeNote.title}.md"`);
  };

  return (
    <div
      className={`soundbeats-shell relative z-10 w-full ${
        isMaximized || isSplit ? 'max-w-none' : 'max-w-[1180px]'
      } h-full max-h-[840px] flex flex-col overflow-hidden text-white`}
    >
      {onClose && onMinimize && onToggleMaximize && (
        <MacWindowControls
          title="Quick Notes"
          subtitle={`${notes.length} notes`}
          isMaximized={isMaximized}
          onClose={onClose}
          onMinimize={onMinimize}
          onToggleMaximize={onToggleMaximize}
          onSnapLeft={onSnapLeft}
          onSnapRight={onSnapRight}
        />
      )}

      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Notes Sidebar */}
        <aside className="soundbeats-sidebar w-[230px] sm:w-[260px] shrink-0 p-4 flex flex-col gap-3 overflow-hidden">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-display font-bold text-[15px]">
              <StickyNote className="w-4 h-4 text-emerald-300" />
              <span>Notes</span>
            </div>
            <button
              type="button"
              onClick={handleCreateNote}
              className="px-2.5 py-1 rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[11.5px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-xl bg-white/12 border border-white/15">
            <Search className="w-3.5 h-3.5 text-white/60 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter notes..."
              className="flex-1 min-w-0 bg-transparent text-[12px] text-white placeholder:text-white/55 outline-none"
            />
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-1.5 pr-0.5">
            {filtered.length === 0 ? (
              <div className="rounded-xl bg-white/6 border border-white/10 p-4 text-center text-[11.5px] text-white/60">
                No notes yet. Click New to jot down notes or record a voice clip.
              </div>
            ) : (
              filtered.map((n) => {
                const active = activeNote?.id === n.id;
                const voiceCount = n.voiceNotes?.length || 0;
                return (
                  <div
                    key={n.id}
                    onClick={() => setSelectedId(n.id)}
                    className={`group rounded-xl p-2.5 border cursor-pointer transition-colors ${
                      active
                        ? 'bg-white/20 border-white/35 shadow'
                        : 'bg-white/[0.06] hover:bg-white/12 border-white/10'
                    }`}
                    style={{ borderLeftWidth: '3px', borderLeftColor: n.color }}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[12.5px] font-semibold truncate">{n.title}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        {voiceCount > 0 && <Mic className="w-3 h-3 text-rose-300" />}
                        {n.pinned && <Pin className="w-3 h-3 text-emerald-300" />}
                      </div>
                    </div>
                    <div className="text-[11px] text-white/60 truncate mt-0.5">
                      {n.body || (voiceCount > 0 ? `${voiceCount} voice note${voiceCount > 1 ? 's' : ''}` : 'Empty note...')}
                    </div>
                    <div className="text-[10px] text-white/45 font-mono mt-1">{n.updatedAt}</div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Main Editor Pane */}
        <main className="soundbeats-center flex-1 min-w-0 flex flex-col p-4 sm:p-5 gap-3 overflow-hidden">
          {activeNote ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/12 shrink-0">
                <input
                  type="text"
                  value={activeNote.title}
                  onChange={(e) => handleUpdateActive({ title: e.target.value })}
                  placeholder="Note title..."
                  className="flex-1 min-w-[160px] bg-transparent font-display text-[20px] font-bold text-white outline-none"
                />

                <div className="flex items-center gap-1.5 shrink-0">
                  {NOTE_ACCENTS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => handleUpdateActive({ color: c })}
                      aria-label={`Tag color ${c}`}
                      className={`w-4 h-4 rounded-full border cursor-pointer ${
                        activeNote.color === c ? 'ring-2 ring-white scale-110' : 'border-white/30'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}

                  {/* Quick Voice Note Recorder Button */}
                  <button
                    type="button"
                    onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                    title={isRecording ? 'Stop recording' : 'Record quick voice note'}
                    className={`ml-1 px-2.5 py-1 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isRecording
                        ? 'bg-rose-500 text-white animate-pulse'
                        : 'bg-white/10 hover:bg-white/20 text-white/90'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <Square className="w-3 h-3 fill-current" />
                        <span className="font-mono tabular-nums">{formatDuration(recordSeconds)}</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5 text-rose-300" />
                        <span>Voice</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateActive({
                        body: `${activeNote.body}${activeNote.body ? '\n' : ''}- [ ] `,
                      })
                    }
                    title="Insert checklist item"
                    className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <CheckSquare className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Task</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateActive({ pinned: !activeNote.pinned })}
                    className={`p-1.5 rounded-xl border cursor-pointer ${
                      activeNote.pinned
                        ? 'bg-emerald-400/25 border-emerald-300/50 text-emerald-200'
                        : 'bg-white/10 border-white/15 text-white/75'
                    }`}
                    title="Pin note"
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleExportMarkdown}
                    title="Download .md file"
                    className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/85 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteNote(activeNote.id)}
                    title="Delete note"
                    className="p-1.5 rounded-xl bg-white/10 hover:bg-rose-500/30 text-white/75 hover:text-rose-200 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Saved Quick Voice Note Clips */}
              {(activeNote.voiceNotes?.length || 0) > 0 && (
                <div className="space-y-2 shrink-0 max-h-40 overflow-y-auto soundbeats-scroll pr-1">
                  {activeNote.voiceNotes!.map((clip) => (
                    <div
                      key={clip.id}
                      className="rounded-xl bg-white/[0.07] border border-white/12 px-3 py-2 flex flex-wrap items-center gap-3"
                    >
                      <div className="flex items-center gap-2 min-w-[140px]">
                        <Mic className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-semibold text-white truncate">{clip.label}</div>
                          <div className="text-[10px] font-mono text-white/55">{formatDuration(clip.durationSec)}</div>
                        </div>
                      </div>
                      <audio controls src={clip.audioDataUrl} className="h-8 flex-1 min-w-[180px]" />
                      <button
                        type="button"
                        onClick={() => handleDeleteVoiceClip(clip.id)}
                        title="Delete voice clip"
                        className="p-1.5 rounded-lg bg-white/8 hover:bg-rose-500/30 text-white/65 hover:text-rose-200 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <textarea
                value={activeNote.body}
                onChange={(e) => handleUpdateActive({ body: e.target.value })}
                placeholder="Write freely or tap Voice to record an offline audio memo..."
                className="flex-1 w-full bg-white/[0.04] rounded-2xl border border-white/12 p-4 text-[13.5px] leading-relaxed text-white/95 placeholder:text-white/40 outline-none focus:border-emerald-300/50 resize-none soundbeats-scroll select-text"
              />
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
              <StickyNote className="w-10 h-10 text-emerald-300/75" />
              <div className="font-display text-lg font-bold">Quick Notes</div>
              <p className="text-[12.5px] text-white/65 max-w-sm">
                Write notes, checklists, or record quick voice memos offline.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCreateNote}
                  className="px-4 py-2 rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[12.5px] font-bold cursor-pointer"
                >
                  Create First Note
                </button>
                <button
                  type="button"
                  onClick={startVoiceRecording}
                  className="px-4 py-2 rounded-full bg-rose-500/85 hover:bg-rose-500 text-white text-[12.5px] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Record Voice</span>
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
