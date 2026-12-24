import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  FileText,
  FolderOpen,
  Link2,
  Plus,
  Printer,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MacWindowControls } from './MacWindowHeader';
import type { CatalystUser } from './LoginPage';
import {
  deleteStoredDocument,
  listStoredDocuments,
  saveStoredDocument,
  type HydratedDocumentItem,
} from '../utils/vaultStorage';

interface PdfDocItem {
  id: string;
  name: string;
  url: string;
  source: 'local' | 'url';
  folder: string;
  mimeType: string;
  sizeLabel: string;
}

interface PdfNote {
  id: string;
  page: number;
  text: string;
  createdAt: string;
}

interface PdfViewerAppProps {
  currentUser: CatalystUser | null;
  isSplit?: boolean;
  isMaximized?: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onSnapLeft?: () => void;
  onSnapRight?: () => void;
  onShowToast: (msg: string) => void;
  initialUrlToLoad?: string | null;
}

const PDF_NOTES_STORAGE_KEY = 'catalyst_pdf_notes_v1';
const LEGACY_PDF_NOTES_KEY = 'semii_pdf_notes_v1';
const DOC_FOLDERS = ['All', 'Class Notes', 'Textbooks', 'Assignments', 'Links'] as const;

function normalizeDocUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const driveMatch =
    trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (driveMatch?.[1]) {
    return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
  }
  const gdocMatch = trimmed.match(/docs\.google\.com\/(document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/);
  if (gdocMatch?.[1] && gdocMatch?.[2]) {
    return `https://docs.google.com/${gdocMatch[1]}/d/${gdocMatch[2]}/preview`;
  }
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function hydrateDoc(r: HydratedDocumentItem): PdfDocItem {
  return {
    id: r.id,
    name: r.name,
    url: r.objectUrl || r.url || '',
    source: r.kind === 'file' ? 'local' : 'url',
    folder: r.folder || 'Class Notes',
    mimeType: r.mimeType || 'application/pdf',
    sizeLabel: r.sizeLabel || (r.kind === 'file' ? 'Saved File' : 'Saved Link'),
  };
}

export const PdfViewerApp: React.FC<PdfViewerAppProps> = ({
  currentUser,
  isSplit = false,
  isMaximized = false,
  onClose,
  onMinimize,
  onToggleMaximize,
  onSnapLeft,
  onSnapRight,
  onShowToast,
  initialUrlToLoad,
}) => {
  const [docs, setDocs] = useState<PdfDocItem[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [folderFilter, setFolderFilter] = useState<string>('All');
  const [selectedFolder, setSelectedFolder] = useState<string>('Class Notes');
  const [pdfUrlInput, setPdfUrlInput] = useState('');
  const [docTitleInput, setDocTitleInput] = useState('');
  const [zoom, setZoom] = useState(100);
  const [pageNum, setPageNum] = useState(1);
  const [isDragOver, setIsDragOver] = useState(false);

  const [notesMap, setNotesMap] = useState<Record<string, PdfNote[]>>(() => {
    try {
      const saved =
        window.localStorage.getItem(PDF_NOTES_STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_PDF_NOTES_KEY);
      return saved ? (JSON.parse(saved) as Record<string, PdfNote[]>) : {};
    } catch {
      return {};
    }
  });
  const [noteDraft, setNoteDraft] = useState('');
  const [notePage, setNotePage] = useState(1);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Hydrate persisted Document Store from IndexedDB
  useEffect(() => {
    let active = true;
    listStoredDocuments().then((rows) => {
      if (!active) return;
      const hydrated = rows.map(hydrateDoc).filter((d) => Boolean(d.url));
      setDocs(hydrated);
      if (hydrated.length > 0) {
        setActiveDocId((prev) => prev || hydrated[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(PDF_NOTES_STORAGE_KEY, JSON.stringify(notesMap));
    } catch {
      // ignore
    }
  }, [notesMap]);

  useEffect(() => {
    if (!initialUrlToLoad) return;
    const normalized = normalizeDocUrl(initialUrlToLoad);
    if (!normalized) return;
    const id = `doc-ext-${Date.now()}`;
    const name = decodeURIComponent(
      normalized.split('/').pop()?.split('?')[0] || 'Linked Document.pdf'
    );
    void saveStoredDocument({
      id,
      name,
      kind: 'link',
      mimeType: 'application/pdf',
      sizeLabel: 'Saved Link',
      folder: 'Links',
      url: normalized,
      createdAt: Date.now(),
    }).then((hydrated) => {
      const doc = hydrateDoc(hydrated);
      setDocs((prev) => [doc, ...prev]);
      setActiveDocId(doc.id);
    });
  }, [initialUrlToLoad]);

  const visibleDocs = useMemo(
    () =>
      folderFilter === 'All'
        ? docs
        : docs.filter((d) => (d.folder || 'Class Notes') === folderFilter),
    [docs, folderFilter]
  );

  const activeDoc = useMemo(
    () => docs.find((d) => d.id === activeDocId) || visibleDocs[0] || null,
    [docs, visibleDocs, activeDocId]
  );

  const activeNotes = useMemo(
    () => (activeDoc ? notesMap[activeDoc.name] || [] : []),
    [notesMap, activeDoc]
  );

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: PdfDocItem[] = [];
    for (const file of Array.from(files)) {
      const lower = file.name.toLowerCase();
      const supported =
        file.type === 'application/pdf' ||
        file.type.startsWith('text/') ||
        file.type.startsWith('image/') ||
        /\.(pdf|txt|md|csv|json|png|jpe?g|webp)$/i.test(lower);
      if (!supported) {
        onShowToast(`Stored "${file.name}" for download (preview supports PDF, text, images)`);
      }
      const id = `doc-local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const sizeLabel =
        file.size > 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`;
      const saved = await saveStoredDocument({
        id,
        name: file.name,
        kind: 'file',
        mimeType: file.type || 'application/pdf',
        sizeLabel,
        folder: selectedFolder,
        blob: file,
        createdAt: Date.now(),
      });
      added.push(hydrateDoc(saved));
    }

    if (added.length > 0) {
      setDocs((prev) => [...added, ...prev]);
      setActiveDocId(added[0].id);
      setPageNum(1);
      onShowToast(`Saved ${added.length} document${added.length > 1 ? 's' : ''} to Catalyst Docs Store`);
    }
  };

  const handleSaveDocumentUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeDocUrl(pdfUrlInput);
    if (!normalized) {
      onShowToast('Enter a valid document, PDF, Google Drive, or Docs link');
      return;
    }
    const rawName =
      docTitleInput.trim() ||
      decodeURIComponent(normalized.split('/').pop()?.split('?')[0] || '') ||
      'Saved Document';
    const newItem = await saveStoredDocument({
      id: `doc-url-${Date.now()}`,
      name: rawName,
      kind: 'link',
      mimeType: 'text/html',
      sizeLabel: 'Saved Link',
      folder: selectedFolder === 'Class Notes' ? 'Links' : selectedFolder,
      url: normalized,
      createdAt: Date.now(),
    });
    const hydrated = hydrateDoc(newItem);
    setDocs((prev) => [hydrated, ...prev]);
    setActiveDocId(hydrated.id);
    setPdfUrlInput('');
    setDocTitleInput('');
    setPageNum(1);
    onShowToast(`Stored "${hydrated.name}" in Catalyst Docs Store`);
  };

  const handleRemoveDoc = async (doc: PdfDocItem) => {
    await deleteStoredDocument(doc.id);
    if (doc.source === 'local' && doc.url.startsWith('blob:')) {
      URL.revokeObjectURL(doc.url);
    }
    setDocs((prev) => prev.filter((d) => d.id !== doc.id));
    if (activeDoc?.id === doc.id) {
      setActiveDocId(null);
    }
    onShowToast(`Removed "${doc.name}"`);
  };

  const handleDownloadDoc = (doc: PdfDocItem) => {
    const a = document.createElement('a');
    a.href = doc.url;
    a.download = doc.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoc || !noteDraft.trim()) return;
    const item: PdfNote = {
      id: `note-${Date.now()}`,
      page: Math.max(1, notePage),
      text: noteDraft.trim(),
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setNotesMap((prev) => ({
      ...prev,
      [activeDoc.name]: [item, ...(prev[activeDoc.name] || [])],
    }));
    setNoteDraft('');
    onShowToast(`Saved note for Page ${item.page}`);
  };

  const viewerSrc = useMemo(() => {
    if (!activeDoc) return '';
    if (
      activeDoc.url.includes('drive.google.com') ||
      activeDoc.url.includes('docs.google.com') ||
      activeDoc.mimeType.startsWith('image/') ||
      activeDoc.mimeType.startsWith('text/')
    ) {
      return activeDoc.url;
    }
    if (activeDoc.mimeType === 'application/pdf' || activeDoc.name.toLowerCase().endsWith('.pdf')) {
      return `${activeDoc.url}#page=${pageNum}&zoom=${zoom}`;
    }
    return activeDoc.url;
  }, [activeDoc, pageNum, zoom]);

  return (
    <div
      className={`soundbeats-shell relative z-10 w-full ${
        isMaximized || isSplit ? 'max-w-none' : 'max-w-[1380px]'
      } h-full max-h-[840px] flex flex-col overflow-hidden`}
    >
      <MacWindowControls
        title="CATALYST DOCS"
        subtitle={activeDoc ? `${activeDoc.name} · ${activeDoc.folder}` : 'Persistent Documents & Study Links Store'}
        isMaximized={isMaximized}
        onClose={onClose}
        onMinimize={onMinimize}
        onToggleMaximize={onToggleMaximize}
        onSnapLeft={onSnapLeft}
        onSnapRight={onSnapRight}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.txt,.md,.csv,.json,application/pdf,text/*,image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          void handleUploadFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Column 1: Frosted Documents Store Sidebar */}
        {!isSplit && (
          <aside className="soundbeats-sidebar w-[245px] lg:w-[265px] shrink-0 flex flex-col justify-between p-4 h-full overflow-y-auto soundbeats-scroll">
            <div>
              <div className="flex items-baseline justify-between mb-3 px-1">
                <h2 className="font-display text-[19px] font-extrabold text-white tracking-tight">
                  Documents Store
                </h2>
                <span className="text-[11px] text-emerald-200 tabular-nums">
                  {docs.length} saved
                </span>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 px-3 mb-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold text-[12.5px] flex items-center justify-center gap-2 shadow transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>Store Local Document</span>
              </button>

              {/* Folder Filter */}
              <div className="flex flex-wrap gap-1 mb-3">
                {DOC_FOLDERS.map((folder) => (
                  <button
                    key={folder}
                    type="button"
                    onClick={() => setFolderFilter(folder)}
                    className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold transition-colors ${
                      folderFilter === folder
                        ? 'bg-white text-slate-950'
                        : 'bg-white/10 text-white/75 hover:bg-white/18'
                    }`}
                  >
                    {folder}
                  </button>
                ))}
              </div>

              <div className="text-[11px] font-semibold text-white/60 px-1 mb-2">
                Stored Files &amp; Links
              </div>
              {visibleDocs.length === 0 ? (
                <div className="rounded-2xl bg-white/8 border border-white/12 p-3 text-[12px] text-white/65 leading-relaxed">
                  No documents stored in this folder yet. Upload `.pdf`, notes, or store Drive/Docs links — saved permanently across restarts.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {visibleDocs.map((doc) => {
                    const active = activeDoc?.id === doc.id;
                    return (
                      <div
                        key={doc.id}
                        onClick={() => {
                          setActiveDocId(doc.id);
                          setPageNum(1);
                        }}
                        className={`group flex items-center gap-2 p-2 rounded-xl cursor-pointer transition-colors ${
                          active
                            ? 'bg-white/20 text-white border border-white/20'
                            : 'text-white/75 hover:bg-white/10'
                        }`}
                      >
                        {doc.source === 'local' ? (
                          <FileText className="w-4 h-4 text-emerald-300 shrink-0" />
                        ) : (
                          <Link2 className="w-4 h-4 text-sky-300 shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] font-medium truncate">{doc.name}</div>
                          <div className="text-[10.5px] text-white/55 truncate">
                            {doc.folder} · {doc.sizeLabel}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleRemoveDoc(doc);
                          }}
                          aria-label={`Remove ${doc.name}`}
                          className="opacity-0 group-hover:opacity-100 text-white/60 hover:text-rose-300 p-1 transition-opacity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-white/12 text-[11.5px] text-white/65">
              Catalyst Vault · <span className="text-white font-semibold">{currentUser?.name || 'User'}</span>
            </div>
          </aside>
        )}

        {/* Column 2: Center Document Stage & Link Store Point */}
        <main
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            void handleUploadFiles(e.dataTransfer.files);
          }}
          className="soundbeats-center flex-1 min-w-0 flex flex-col p-3.5 gap-3 h-full overflow-hidden relative"
        >
          {/* Top Document Link Store Bar & Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <form
              onSubmit={handleSaveDocumentUrl}
              className="flex-1 min-w-[240px] flex flex-wrap sm:flex-nowrap items-center gap-1.5 rounded-2xl bg-slate-950/45 border border-white/18 p-1.5 focus-within:border-emerald-300/70 transition-colors"
            >
              <Link2 className="w-3.5 h-3.5 text-emerald-300 shrink-0 ml-1.5" />
              <input
                type="text"
                value={docTitleInput}
                onChange={(e) => setDocTitleInput(e.target.value)}
                placeholder="Doc title (optional)..."
                aria-label="Document title"
                className="w-32 sm:w-36 px-2 py-1 rounded-lg bg-white/8 text-[11.5px] text-white placeholder:text-white/45 outline-none"
              />
              <input
                type="text"
                value={pdfUrlInput}
                onChange={(e) => setPdfUrlInput(e.target.value)}
                placeholder="Store PDF, Drive, or Google Docs URL..."
                aria-label="Store document URL"
                className="flex-1 min-w-[140px] bg-transparent text-[12px] text-white placeholder:text-white/55 outline-none px-1"
              />
              <select
                aria-label="Document folder"
                value={selectedFolder}
                onChange={(e) => setSelectedFolder(e.target.value)}
                className="h-7 px-2 rounded-lg bg-slate-900/90 border border-white/15 text-[11px] text-white outline-none"
              >
                {DOC_FOLDERS.filter((f) => f !== 'All').map((f) => (
                  <option key={f} value={f} className="bg-slate-900">
                    {f}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-3 h-7 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[11px] font-bold shrink-0 whitespace-nowrap"
              >
                Save Link
              </button>
            </form>

            {isSplit && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[12px] font-bold flex items-center gap-1.5 shrink-0"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Add Doc</span>
              </button>
            )}

            {activeDoc && (
              <div className="flex items-center gap-1 bg-slate-950/40 border border-white/15 rounded-2xl px-2 h-9 shrink-0">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(50, z - 25))}
                  aria-label="Zoom out"
                  className="p-1 text-white/75 hover:text-white"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11.5px] font-mono text-white tabular-nums w-11 text-center">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(200, z + 25))}
                  aria-label="Zoom in"
                  className="p-1 text-white/75 hover:text-white"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <span className="w-px h-4 bg-white/15 mx-1" />
                <label className="flex items-center gap-1 text-[11px] text-white/70">
                  <span>Pg</span>
                  <input
                    type="number"
                    min={1}
                    value={pageNum}
                    onChange={(e) => setPageNum(Math.max(1, Number(e.target.value) || 1))}
                    className="w-11 h-6 rounded bg-white/10 text-center text-white font-mono text-[11px] outline-none"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => handleDownloadDoc(activeDoc)}
                  title="Download document"
                  className="p-1 text-white/75 hover:text-emerald-300 ml-1"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => iframeRef.current?.contentWindow?.print?.()}
                  title="Print document"
                  className="p-1 text-white/75 hover:text-white"
                >
                  <Printer className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Document Preview Stage */}
          <div className="flex-1 min-h-0 rounded-[20px] overflow-hidden border border-white/18 bg-slate-950/55 relative">
            {activeDoc ? (
              activeDoc.mimeType.startsWith('image/') ? (
                <div className="w-full h-full flex items-center justify-center p-4 overflow-auto bg-slate-950/80">
                  <img
                    src={activeDoc.url}
                    alt={activeDoc.name}
                    style={{ transform: `scale(${zoom / 100})` }}
                    className="max-w-full max-h-full object-contain rounded-lg transition-transform"
                  />
                </div>
              ) : (
                <iframe
                  ref={iframeRef}
                  key={`${activeDoc.id}-${pageNum}-${zoom}`}
                  src={viewerSrc}
                  title={activeDoc.name}
                  className="w-full h-full border-0 bg-white"
                />
              )
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
                  <FileText className="w-8 h-8 text-emerald-300" />
                </div>
                <div className="max-w-md space-y-1.5">
                  <h3 className="font-display text-lg font-bold text-white">
                    Catalyst Documents Store Point
                  </h3>
                  <p className="text-[13px] text-white/70 leading-relaxed">
                    Drop PDFs, study sheets, or paste Google Drive / Docs links above. Everything saved here stays stored offline in your Catalyst vault.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-5 py-2.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[13px] font-bold flex items-center gap-2 shadow-lg transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  <span>Choose Document from Computer</span>
                </button>
              </div>
            )}

            {isDragOver && (
              <div className="absolute inset-0 z-20 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center text-white border-2 border-dashed border-emerald-300 rounded-[20px]">
                <FileText className="w-10 h-10 text-emerald-300 mb-2" />
                <div className="text-sm font-bold">Drop File to Store &amp; Open</div>
              </div>
            )}
          </div>
        </main>

        {/* Column 3: Mint-Green PDF Study Notes & Page Bookmarks */}
        {!isSplit && (
          <aside className="hidden lg:flex w-[275px] xl:w-[295px] shrink-0 flex-col p-4 pl-3 h-full border-l border-white/12 bg-slate-900/10 overflow-hidden">
            <div className="soundbeats-lyrics-card flex-1 min-h-0 rounded-[22px] p-4 flex flex-col overflow-hidden text-emerald-950">
              <div className="flex items-center justify-between mb-3 shrink-0">
                <div className="flex items-center gap-1.5">
                  <BookmarkPlus className="w-4 h-4" />
                  <h3 className="font-display text-[15px] font-bold">Document Study Notes</h3>
                </div>
                <span className="text-[11px] font-mono opacity-75 tabular-nums">
                  {activeNotes.length} notes
                </span>
              </div>

              <form onSubmit={handleAddNote} className="space-y-2 mb-3 shrink-0">
                <div className="flex items-center gap-2">
                  <label className="text-[11px] font-semibold">Page</label>
                  <input
                    type="number"
                    min={1}
                    value={notePage}
                    onChange={(e) => setNotePage(Math.max(1, Number(e.target.value) || 1))}
                    className="w-14 px-2 py-1 rounded-lg bg-emerald-950/15 text-emerald-950 text-[12px] font-mono font-bold outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setNotePage(pageNum)}
                    className="text-[10.5px] underline opacity-80 hover:opacity-100"
                  >
                    Use Current ({pageNum})
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  disabled={!activeDoc}
                  placeholder={
                    activeDoc ? 'Write a quick key formula or page note...' : 'Open a document first to attach notes'
                  }
                  className="w-full rounded-xl bg-white/55 placeholder:text-emerald-950/55 text-emerald-950 text-[12.5px] p-2.5 outline-none resize-none"
                />
                <button
                  type="submit"
                  disabled={!activeDoc || !noteDraft.trim()}
                  className="w-full py-1.5 rounded-xl bg-emerald-950 text-emerald-100 text-[12px] font-semibold disabled:opacity-45 flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Save Page Note</span>
                </button>
              </form>

              <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-2 pr-1">
                {activeNotes.length === 0 ? (
                  <p className="text-[12px] opacity-75 leading-relaxed pt-2">
                    Your page notes for this document are stored locally on this device so you can jump straight back to key pages.
                  </p>
                ) : (
                  activeNotes.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => setPageNum(n.page)}
                      className="rounded-xl bg-emerald-950/12 hover:bg-emerald-950/20 p-2.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between text-[10.5px] font-mono opacity-75 mb-1">
                        <span>Page {n.page}</span>
                        <span>{n.createdAt}</span>
                      </div>
                      <div className="text-[12.5px] font-medium leading-snug">{n.text}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
