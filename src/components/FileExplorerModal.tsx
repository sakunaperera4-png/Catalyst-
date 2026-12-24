import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  Music,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

export type VfsFolderId = 'home' | 'documents' | 'downloads' | 'pictures' | 'music' | 'trash';

export interface VfsEntry {
  id: string;
  name: string;
  kind: 'file' | 'folder';
  folder: Exclude<VfsFolderId, 'trash'>;
  originalFolder?: Exclude<VfsFolderId, 'trash'>;
  trashed?: boolean;
  mime?: string;
  sizeBytes?: number;
  content?: string; // text preview or small image data URL
  updatedAt: string;
}

const VFS_STORAGE_KEY = 'catalyst_virtual_fs_v1';

const DEFAULT_ENTRIES: VfsEntry[] = [
  {
    id: 'v-welcome',
    name: 'Welcome to Catalyst Files.txt',
    kind: 'file',
    folder: 'documents',
    mime: 'text/plain',
    sizeBytes: 182,
    content:
      'Drag and drop files onto any folder or into Trash / Recycle Bin.\n\nUpload real files from your computer, create folders, preview images or notes, and restore or empty Trash anytime.',
    updatedAt: 'Today',
  },
  {
    id: 'v-shortcuts',
    name: 'Keyboard Shortcuts.md',
    kind: 'file',
    folder: 'documents',
    mime: 'text/markdown',
    sizeBytes: 146,
    content:
      'Alt+V / Ctrl+Shift+V — Clipboard History\nAlt+1 / Alt+2 / Alt+3 — Switch Spaces\nCtrl+Alt+← / → — Prev / Next Space\nAlt+Z — Snap Layout Grid',
    updatedAt: 'Today',
  },
];

function loadVfs(): VfsEntry[] {
  try {
    const raw = window.localStorage.getItem(VFS_STORAGE_KEY);
    if (!raw) return DEFAULT_ENTRIES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_ENTRIES;
  } catch {
    return DEFAULT_ENTRIES;
  }
}

function fmtSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface FileExplorerModalProps {
  onClose: () => void;
  onShowToast?: (msg: string) => void;
}

const FOLDERS: Array<{ id: VfsFolderId; label: string; icon: React.ReactNode }> = [
  { id: 'home', label: 'All Files', icon: <HardDrive className="w-3.5 h-3.5" /> },
  { id: 'documents', label: 'Documents', icon: <FileText className="w-3.5 h-3.5" /> },
  { id: 'downloads', label: 'Downloads', icon: <Folder className="w-3.5 h-3.5" /> },
  { id: 'pictures', label: 'Pictures', icon: <ImageIcon className="w-3.5 h-3.5" /> },
  { id: 'music', label: 'Music', icon: <Music className="w-3.5 h-3.5" /> },
  { id: 'trash', label: 'Trash / Bin', icon: <Trash2 className="w-3.5 h-3.5" /> },
];

export const FileExplorerModal: React.FC<FileExplorerModalProps> = ({
  onClose,
  onShowToast,
}) => {
  const [entries, setEntries] = useState<VfsEntry[]>(loadVfs);
  const [activeFolder, setActiveFolder] = useState<VfsFolderId>('documents');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragOverFolder, setDragOverFolder] = useState<VfsFolderId | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [addingFolder, setAddingFolder] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(VFS_STORAGE_KEY, JSON.stringify(entries));
    } catch {
      onShowToast?.('Storage full — remove large files or empty Trash.');
    }
  }, [entries, onShowToast]);

  const trashCount = useMemo(() => entries.filter((e) => e.trashed).length, [entries]);

  const visibleEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (activeFolder === 'trash') {
        if (!e.trashed) return false;
      } else {
        if (e.trashed) return false;
        if (activeFolder !== 'home' && e.folder !== activeFolder) return false;
      }
      if (q && !e.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [entries, activeFolder, query]);

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === selectedId) || null,
    [entries, selectedId]
  );

  const moveEntry = (id: string, target: VfsFolderId) => {
    if (target === 'home') return;
    setEntries((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (target === 'trash') {
          return {
            ...item,
            trashed: true,
            originalFolder: item.folder,
            updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
        }
        return {
          ...item,
          trashed: false,
          folder: target,
          updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
      })
    );
    onShowToast?.(target === 'trash' ? 'Moved to Trash' : `Moved to ${target}`);
  };

  const restoreEntry = (id: string) => {
    setEntries((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, trashed: false, folder: item.originalFolder || 'documents' }
          : item
      )
    );
    onShowToast?.('Restored from Trash');
  };

  const deleteForever = (id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id));
    if (selectedId === id) setSelectedId(null);
    onShowToast?.('Deleted permanently');
  };

  const emptyTrash = () => {
    setEntries((prev) => prev.filter((item) => !item.trashed));
    if (selectedEntry?.trashed) setSelectedId(null);
    onShowToast?.('Trash emptied');
  };

  const handleUploadFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const targetFolder: Exclude<VfsFolderId, 'trash'> =
      activeFolder === 'trash' || activeFolder === 'home' ? 'downloads' : activeFolder;

    Array.from(files).forEach((file) => {
      const base: VfsEntry = {
        id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        kind: 'file',
        folder: file.type.startsWith('image/')
          ? 'pictures'
          : file.type.startsWith('audio/')
          ? 'music'
          : targetFolder,
        mime: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      if (file.type.startsWith('text/') || /\.(md|json|csv|txt|js|ts|html|css)$/i.test(file.name)) {
        const reader = new FileReader();
        reader.onload = () => {
          setEntries((prev) => [
            { ...base, content: String(reader.result || '').slice(0, 12000) },
            ...prev,
          ]);
        };
        reader.readAsText(file);
      } else if (file.type.startsWith('image/') && file.size <= 350 * 1024) {
        const reader = new FileReader();
        reader.onload = () => {
          setEntries((prev) => [
            { ...base, content: String(reader.result || '') },
            ...prev,
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        setEntries((prev) => [base, ...prev]);
      }
    });
    onShowToast?.(`Added ${files.length} file(s)`);
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newFolderName.trim();
    if (!name) return;
    const targetFolder: Exclude<VfsFolderId, 'trash'> =
      activeFolder === 'trash' || activeFolder === 'home' ? 'documents' : activeFolder;
    setEntries((prev) => [
      {
        id: `dir-${Date.now()}`,
        name,
        kind: 'folder',
        folder: targetFolder,
        updatedAt: 'Just now',
      },
      ...prev,
    ]);
    setNewFolderName('');
    setAddingFolder(false);
    onShowToast?.(`Created folder "${name}"`);
  };

  return (
    <div
      className="fixed inset-0 z-[72] flex items-center justify-center p-4 bg-black/55 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files?.length > 0) handleUploadFiles(e.dataTransfer.files);
        }}
        className="soundbeats-shell w-full max-w-5xl h-[80vh] flex flex-col overflow-hidden text-white"
      >
        {/* Title Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-white/14 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-sky-400/20 border border-sky-300/35 flex items-center justify-center text-sky-200">
              <Folder className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[13.5px] font-bold leading-tight">File Explorer &amp; Trash</h2>
              <div className="text-[10px] text-white/55">
                Drag files onto folders or Trash · Drop desktop files to upload
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-white/45 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search files…"
                className="w-40 sm:w-52 pl-8 pr-2.5 py-1 rounded-xl bg-white/10 border border-white/15 text-[11.5px] text-white placeholder:text-white/45 outline-none focus:border-sky-300"
              />
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                handleUploadFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1 rounded-xl bg-emerald-400/25 hover:bg-emerald-400/38 border border-emerald-300/35 text-emerald-100 text-[11px] font-semibold flex items-center gap-1"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Upload</span>
            </button>
            <button
              type="button"
              onClick={() => setAddingFolder((v) => !v)}
              className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/18 text-[11px] font-semibold flex items-center gap-1"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Folder</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close File Explorer"
              className="w-7 h-7 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Sidebar Drop Targets */}
          <aside className="w-40 sm:w-44 shrink-0 border-r border-white/12 p-2.5 space-y-1 overflow-y-auto">
            {FOLDERS.map((f) => {
              const active = activeFolder === f.id;
              const isDrop = dragOverFolder === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveFolder(f.id)}
                  onDragOver={(e) => {
                    if (f.id === 'home') return;
                    e.preventDefault();
                    setDragOverFolder(f.id);
                  }}
                  onDragLeave={() => setDragOverFolder((cur) => (cur === f.id ? null : cur))}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverFolder(null);
                    const id = e.dataTransfer.getData('text/vfs-id');
                    if (id) moveEntry(id, f.id);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[11.5px] font-semibold transition-colors ${
                    isDrop
                      ? f.id === 'trash'
                        ? 'bg-rose-500/35 border border-rose-300/60 text-white'
                        : 'bg-sky-400/30 border border-sky-300/55 text-white'
                      : active
                      ? 'bg-white/16 text-white'
                      : 'text-white/70 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {f.icon}
                    <span className="truncate">{f.label}</span>
                  </span>
                  {f.id === 'trash' && trashCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500/30 text-rose-100 text-[9.5px] font-mono">
                      {trashCount}
                    </span>
                  )}
                </button>
              );
            })}

            {activeFolder === 'trash' && trashCount > 0 && (
              <button
                type="button"
                onClick={emptyTrash}
                className="w-full mt-3 py-1.5 rounded-xl bg-rose-500/25 hover:bg-rose-500/40 border border-rose-300/35 text-rose-100 text-[11px] font-bold"
              >
                Empty Trash ({trashCount})
              </button>
            )}
          </aside>

          {/* File Grid / List */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {addingFolder && (
              <form
                onSubmit={handleCreateFolder}
                className="flex items-center gap-2 px-4 py-2 border-b border-white/10 bg-white/[0.04]"
              >
                <input
                  type="text"
                  autoFocus
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Folder name…"
                  className="flex-1 px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-[11.5px] text-white outline-none"
                />
                <button
                  type="submit"
                  className="px-3 py-1 rounded-lg bg-sky-400 text-slate-950 font-bold text-[11px]"
                >
                  Create
                </button>
              </form>
            )}

            <div className="flex-1 overflow-y-auto soundbeats-scroll p-3">
              {visibleEntries.length === 0 ? (
                <div className="h-full flex items-center justify-center text-[12px] text-white/50 text-center p-6">
                  {activeFolder === 'trash'
                    ? 'Trash / Recycle Bin is empty.'
                    : 'No files here yet. Upload files or drag items into this folder.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {visibleEntries.map((item) => {
                    const selected = item.id === selectedId;
                    const isImg = Boolean(item.mime?.startsWith('image/') && item.content?.startsWith('data:'));
                    return (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/vfs-id', item.id)}
                        onClick={() => setSelectedId(item.id)}
                        className={`rounded-2xl border p-3 cursor-pointer transition-colors flex flex-col gap-2 ${
                          selected
                            ? 'bg-white/16 border-sky-300/60'
                            : 'bg-white/[0.06] border-white/12 hover:bg-white/[0.11]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {isImg ? (
                              <img
                                src={item.content}
                                alt={item.name}
                                className="w-8 h-8 rounded-lg object-cover shrink-0"
                              />
                            ) : item.kind === 'folder' ? (
                              <Folder className="w-6 h-6 text-amber-300 shrink-0" />
                            ) : (
                              <FileText className="w-6 h-6 text-sky-300 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="text-[12px] font-semibold truncate">{item.name}</div>
                              <div className="text-[10px] text-white/50">
                                {item.kind === 'folder' ? 'Folder' : fmtSize(item.sizeBytes)} · {item.updatedAt}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 pt-1">
                          {item.trashed ? (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  restoreEntry(item.id);
                                }}
                                className="px-2 py-0.5 rounded-lg bg-emerald-400/20 hover:bg-emerald-400/35 text-emerald-100 text-[10px] font-semibold flex items-center gap-1"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Restore</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteForever(item.id);
                                }}
                                className="px-2 py-0.5 rounded-lg bg-rose-500/25 hover:bg-rose-500/40 text-rose-100 text-[10px] font-semibold ml-auto"
                              >
                                Delete
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                moveEntry(item.id, 'trash');
                              }}
                              className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-rose-500/25 text-white/70 hover:text-rose-100 text-[10px] font-semibold ml-auto flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Trash</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Quick Preview Pane */}
          <aside className="hidden md:flex w-64 shrink-0 border-l border-white/12 p-3.5 flex-col gap-2.5 overflow-y-auto bg-white/[0.03]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-white/55">
              Quick Preview
            </div>
            {!selectedEntry ? (
              <div className="text-[11.5px] text-white/45">
                Select any file or folder to inspect details and preview contents.
              </div>
            ) : (
              <>
                <div className="text-[13px] font-bold break-words">{selectedEntry.name}</div>
                <div className="text-[10.5px] font-mono text-white/55 space-y-0.5">
                  <div>Location: {selectedEntry.trashed ? 'Trash' : selectedEntry.folder}</div>
                  <div>Size: {fmtSize(selectedEntry.sizeBytes)}</div>
                  <div>Updated: {selectedEntry.updatedAt}</div>
                </div>
                {selectedEntry.content &&
                  (selectedEntry.mime?.startsWith('image/') &&
                  selectedEntry.content.startsWith('data:') ? (
                    <img
                      src={selectedEntry.content}
                      alt={selectedEntry.name}
                      className="w-full rounded-xl object-contain max-h-56 bg-black/30"
                    />
                  ) : (
                    <pre className="flex-1 text-[10.5px] text-white/80 whitespace-pre-wrap font-mono bg-black/30 rounded-xl p-2.5 border border-white/10 overflow-y-auto max-h-72">
                      {selectedEntry.content}
                    </pre>
                  ))}
              </>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};
