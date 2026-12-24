import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Star,
  Video,
  X,
} from 'lucide-react';
import { MacWindowControls } from './MacWindowHeader';
import { isExtensionContext, searchWebDirect } from '../utils/extensionYtClient';
import { parseVideoUrl } from '../utils/subtitleParser';

interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  displayUrl: string;
}

interface ReaderDoc {
  url: string;
  title: string;
  description?: string;
  blocks: Array<{ tag: 'h1' | 'h2' | 'p' | 'li'; text: string }>;
  links: Array<{ text: string; href: string }>;
}

interface BrowserTab {
  id: string;
  title: string;
  address: string;
  mode: 'home' | 'search' | 'reader' | 'frame';
  query?: string;
  results?: SearchResultItem[];
  instantAnswer?: { title: string; summary: string; url: string } | null;
  readerDoc?: ReaderDoc | null;
  frameUrl?: string;
  history: string[];
  historyIndex: number;
  loading: boolean;
  error?: string | null;
}

interface UserBookmark {
  id: string;
  title: string;
  url: string;
}

interface BrowserAppProps {
  isSplit?: boolean;
  isMaximized?: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onSnapLeft?: () => void;
  onSnapRight?: () => void;
  onShowToast: (msg: string) => void;
  onOpenInVideo?: (url: string) => void;
  onOpenInPdf?: (url: string) => void;
  initialUrlToLoad?: string | null;
  initialUrlSeq?: number;
}

const BOOKMARKS_KEY = 'catalyst_browser_bookmarks_v1';
const LEGACY_BOOKMARKS_KEY = 'semii_browser_bookmarks_v1';
const RECENT_SEARCHES_KEY = 'catalyst_browser_recent_searches_v1';
const LEGACY_RECENT_SEARCHES_KEY = 'semii_browser_recent_searches_v1';

const DEFAULT_BOOKMARKS: UserBookmark[] = [
  { id: 'bm-wiki', title: 'Wikipedia', url: 'https://en.wikipedia.org' },
  { id: 'bm-mdn', title: 'MDN Web Docs', url: 'https://developer.mozilla.org' },
  { id: 'bm-scholar', title: 'Google Scholar', url: 'https://scholar.google.com' },
  { id: 'bm-arxiv', title: 'arXiv Papers', url: 'https://arxiv.org' },
];

function createEmptyTab(idSuffix = Date.now()): BrowserTab {
  return {
    id: `tab-${idSuffix}`,
    title: 'Google & Web',
    address: '',
    mode: 'home',
    history: ['catalyst://home'],
    historyIndex: 0,
    loading: false,
    error: null,
  };
}

function looksLikeUrl(input: string): boolean {
  const s = input.trim();
  if (!s || s.includes(' ')) return false;
  if (/^https?:\/\//i.test(s)) return true;
  return /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(:\d+)?(\/.*)?$/.test(s);
}

function extractYouTubeRedirectUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsedUrl = new URL(candidate);
    const host = parsedUrl.hostname.toLowerCase();
    if (
      host === 'youtu.be' ||
      host.endsWith('.youtu.be') ||
      host === 'youtube.com' ||
      host.endsWith('.youtube.com') ||
      host === 'youtube-nocookie.com' ||
      host.endsWith('.youtube-nocookie.com')
    ) {
      return candidate;
    }
  } catch {
    // ignore invalid URL
  }
  const videoMatch = parseVideoUrl(trimmed);
  if (videoMatch?.kind === 'youtube' && /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export const BrowserApp: React.FC<BrowserAppProps> = ({
  isSplit = false,
  isMaximized = false,
  onClose,
  onMinimize,
  onToggleMaximize,
  onSnapLeft,
  onSnapRight,
  onShowToast,
  onOpenInVideo,
  onOpenInPdf,
  initialUrlToLoad,
  initialUrlSeq = 0,
}) => {
  const [tabs, setTabs] = useState<BrowserTab[]>([createEmptyTab(1)]);
  const [activeTabId, setActiveTabId] = useState<string>('tab-1');
  const [omnibox, setOmnibox] = useState('');
  const [bookmarks, setBookmarks] = useState<UserBookmark[]>(() => {
    try {
      const saved =
        window.localStorage.getItem(BOOKMARKS_KEY) ||
        window.localStorage.getItem(LEGACY_BOOKMARKS_KEY);
      return saved ? (JSON.parse(saved) as UserBookmark[]) : DEFAULT_BOOKMARKS;
    } catch {
      return DEFAULT_BOOKMARKS;
    }
  });
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved =
        window.localStorage.getItem(RECENT_SEARCHES_KEY) ||
        window.localStorage.getItem(LEGACY_RECENT_SEARCHES_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  useEffect(() => {
    setOmnibox(activeTab?.address || '');
  }, [activeTab?.id, activeTab?.address]);

  useEffect(() => {
    if (!initialUrlToLoad || initialUrlSeq <= 0) return;
    const isDownloader = /ssyoutube\.com/i.test(initialUrlToLoad);
    const newTab: BrowserTab = {
      id: `tab-${Date.now()}`,
      title: isDownloader ? 'ssyoutube.com Downloader' : 'Web Page',
      address: initialUrlToLoad,
      mode: isDownloader ? 'frame' : 'reader',
      frameUrl: initialUrlToLoad,
      history: [initialUrlToLoad],
      historyIndex: 0,
      loading: !isDownloader,
      error: null,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
    if (!isDownloader) {
      void navigateTab(newTab.id, initialUrlToLoad, 'auto', false);
    } else {
      setOmnibox(initialUrlToLoad);
    }
  }, [initialUrlSeq, initialUrlToLoad]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
    } catch {
      // ignore
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(recentSearches));
    } catch {
      // ignore
    }
  }, [recentSearches]);

  const recordRecentSearch = (query: string) => {
    const clean = query.trim();
    if (!clean || clean === 'catalyst://home' || clean === 'semii://home') return;
    setRecentSearches((prev) =>
      [clean, ...prev.filter((q) => q.toLowerCase() !== clean.toLowerCase())].slice(0, 14)
    );
  };

  const updateTab = (tabId: string, updater: (t: BrowserTab) => BrowserTab) => {
    setTabs((prev) => prev.map((t) => (t.id === tabId ? updater(t) : t)));
  };

  const navigateTab = async (
    tabId: string,
    rawInput: string,
    preferredView: 'auto' | 'reader' | 'frame' = 'auto',
    pushHistory = true
  ) => {
    const trimmed = rawInput.trim();
    if (!trimmed || trimmed === 'catalyst://home' || trimmed === 'semii://home') {
      updateTab(tabId, (t) => ({
        ...t,
        title: 'Google & Web',
        address: '',
        mode: 'home',
        loading: false,
        error: null,
      }));
      return;
    }

    const ytRedirectUrl = extractYouTubeRedirectUrl(trimmed);
    if (ytRedirectUrl && onOpenInVideo && preferredView === 'auto' && !/ssyoutube\.com/i.test(trimmed)) {
      setOmnibox(ytRedirectUrl);
      onShowToast('Opening YouTube link in CATALYST VIDEO...');
      onOpenInVideo(ytRedirectUrl);
      return;
    }

    if (looksLikeUrl(trimmed) || preferredView === 'reader' || preferredView === 'frame') {
      const url = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      setOmnibox(url);

      // Direct handoff options for video/PDF links if requested explicitly
      if (preferredView === 'frame') {
        updateTab(tabId, (t) => ({
          ...t,
          title: new URL(url).hostname,
          address: url,
          mode: 'frame',
          frameUrl: url,
          loading: false,
          error: null,
          history: pushHistory
            ? [...t.history.slice(0, t.historyIndex + 1), url]
            : t.history,
          historyIndex: pushHistory ? t.historyIndex + 1 : t.historyIndex,
        }));
        return;
      }

      updateTab(tabId, (t) => ({
        ...t,
        address: url,
        loading: true,
        error: null,
        mode: 'reader',
      }));

      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 8500);
        const resp = await fetch(`/api/browser/reader?url=${encodeURIComponent(url)}`, {
          signal: controller.signal,
        });
        window.clearTimeout(timer);
        const data = (await resp.json()) as ReaderDoc & { error?: string };
        if (!resp.ok || data.error) {
          throw new Error(data.error || 'Could not open webpage');
        }
        updateTab(tabId, (t) => ({
          ...t,
          title: data.title || new URL(url).hostname,
          address: data.url || url,
          mode: 'reader',
          readerDoc: data,
          frameUrl: data.url || url,
          loading: false,
          error: null,
          history: pushHistory
            ? [...t.history.slice(0, t.historyIndex + 1), data.url || url]
            : t.history,
          historyIndex: pushHistory ? t.historyIndex + 1 : t.historyIndex,
        }));
      } catch (err) {
        updateTab(tabId, (t) => ({
          ...t,
          title: url,
          loading: false,
          error:
            err instanceof Error && err.name === 'AbortError'
              ? 'Page load timed out. Switch to Live Frame or check your connection.'
              : err instanceof Error
              ? err.message
              : 'Unable to load webpage in Reader Mode',
          frameUrl: url,
        }));
      }
      return;
    }

    // Web Search query (Google-style powered by server search)
    setOmnibox(trimmed);
    recordRecentSearch(trimmed);
    updateTab(tabId, (t) => ({
      ...t,
      title: `${trimmed} - Search`,
      address: trimmed,
      query: trimmed,
      mode: 'search',
      loading: true,
      error: null,
    }));

    try {
      let data: {
        results?: SearchResultItem[];
        instantAnswer?: { title: string; summary: string; url: string } | null;
      };
      if (isExtensionContext()) {
        data = await searchWebDirect(trimmed);
      } else {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 8000);
        try {
          const resp = await fetch(`/api/browser/search?q=${encodeURIComponent(trimmed)}`, {
            signal: controller.signal,
          });
          window.clearTimeout(timer);
          if (!resp.ok) throw new Error('Search request failed');
          data = (await resp.json()) as {
            results?: SearchResultItem[];
            instantAnswer?: { title: string; summary: string; url: string } | null;
          };
        } catch (err) {
          window.clearTimeout(timer);
          if (typeof navigator !== 'undefined' && navigator.onLine) {
            data = await searchWebDirect(trimmed);
          } else {
            throw err;
          }
        }
      }
      updateTab(tabId, (t) => ({
        ...t,
        mode: 'search',
        results: data.results || [],
        instantAnswer: data.instantAnswer || null,
        loading: false,
        history: pushHistory
          ? [...t.history.slice(0, t.historyIndex + 1), trimmed]
          : t.history,
        historyIndex: pushHistory ? t.historyIndex + 1 : t.historyIndex,
      }));
    } catch (err) {
      updateTab(tabId, (t) => ({
        ...t,
        loading: false,
        error:
          err instanceof Error && err.name === 'AbortError'
            ? 'Search timed out. Try again or enter a direct URL.'
            : 'Search temporarily unavailable. Try entering a full URL directly.',
      }));
    }
  };

  const handleBack = () => {
    if (!activeTab || activeTab.historyIndex <= 0) return;
    const prevIdx = activeTab.historyIndex - 1;
    const target = activeTab.history[prevIdx];
    updateTab(activeTab.id, (t) => ({ ...t, historyIndex: prevIdx }));
    navigateTab(activeTab.id, target, 'auto', false);
  };

  const handleForward = () => {
    if (!activeTab || activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIdx = activeTab.historyIndex + 1;
    const target = activeTab.history[nextIdx];
    updateTab(activeTab.id, (t) => ({ ...t, historyIndex: nextIdx }));
    navigateTab(activeTab.id, target, 'auto', false);
  };

  const toggleBookmarkCurrent = () => {
    if (!activeTab?.address || !looksLikeUrl(activeTab.address)) {
      onShowToast('Open a website URL first to bookmark it');
      return;
    }
    const existing = bookmarks.find((b) => b.url === activeTab.address);
    if (existing) {
      setBookmarks((prev) => prev.filter((b) => b.id !== existing.id));
      onShowToast('Removed bookmark');
    } else {
      setBookmarks((prev) => [
        { id: `bm-${Date.now()}`, title: activeTab.title.slice(0, 28), url: activeTab.address },
        ...prev,
      ]);
      onShowToast('Bookmarked page');
    }
  };

  const isBookmarked = Boolean(
    activeTab?.address && bookmarks.some((b) => b.url === activeTab.address)
  );

  return (
    <div
      className={`soundbeats-shell relative z-10 w-full ${
        isMaximized || isSplit ? 'max-w-none' : 'max-w-[1380px]'
      } h-full max-h-[840px] flex flex-col overflow-hidden`}
    >
      <MacWindowControls
        title="CATALYST BROWSER"
        subtitle="Google & Web"
        isMaximized={isMaximized}
        onClose={onClose}
        onMinimize={onMinimize}
        onToggleMaximize={onToggleMaximize}
        onSnapLeft={onSnapLeft}
        onSnapRight={onSnapRight}
      />

      {/* Browser Tabs & Navigation Toolbar */}
      <div className="bg-slate-950/35 border-b border-white/12 px-3 pt-2 pb-2.5 space-y-2 shrink-0">
        {/* Tabs Row */}
        <div className="flex items-center gap-1.5 overflow-x-auto soundbeats-scroll">
          {tabs.map((tab) => {
            const active = tab.id === activeTab.id;
            return (
              <div
                key={tab.id}
                onClick={() => setActiveTabId(tab.id)}
                className={`group flex items-center gap-2 px-3 py-1.5 rounded-xl text-[12px] max-w-[190px] cursor-pointer transition-colors shrink-0 ${
                  active
                    ? 'bg-white/18 text-white border border-white/22'
                    : 'bg-white/6 hover:bg-white/12 text-white/70'
                }`}
              >
                <Globe className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span className="truncate flex-1 font-medium">{tab.title}</span>
                {tabs.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const rest = tabs.filter((x) => x.id !== tab.id);
                      setTabs(rest);
                      if (activeTab.id === tab.id && rest[0]) setActiveTabId(rest[0].id);
                    }}
                    aria-label="Close tab"
                    className="opacity-65 hover:opacity-100"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => {
              const nt = createEmptyTab();
              setTabs((prev) => [...prev, nt]);
              setActiveTabId(nt.id);
            }}
            aria-label="New Tab"
            className="w-7 h-7 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Omnibox Row */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleBack}
              disabled={!activeTab || activeTab.historyIndex <= 0}
              aria-label="Back"
              className="w-8 h-8 rounded-xl bg-white/8 hover:bg-white/16 disabled:opacity-35 text-white flex items-center justify-center"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleForward}
              disabled={!activeTab || activeTab.historyIndex >= activeTab.history.length - 1}
              aria-label="Forward"
              className="w-8 h-8 rounded-xl bg-white/8 hover:bg-white/16 disabled:opacity-35 text-white flex items-center justify-center"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigateTab(activeTab.id, activeTab.address || 'catalyst://home', 'auto', false)}
              aria-label="Reload"
              className="w-8 h-8 rounded-xl bg-white/8 hover:bg-white/16 text-white flex items-center justify-center"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${activeTab.loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigateTab(activeTab.id, omnibox);
            }}
            className="flex-1 min-w-0 flex items-center gap-2 h-9 px-3.5 rounded-full bg-slate-950/55 border border-white/20 focus-within:border-emerald-300/70 transition-colors"
          >
            <Search className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <input
              type="text"
              value={omnibox}
              onChange={(e) => setOmnibox(e.target.value)}
              onPaste={(e) => {
                const pasted = e.clipboardData?.getData('text') || '';
                const ytUrl = extractYouTubeRedirectUrl(pasted);
                if (ytUrl && onOpenInVideo) {
                  e.preventDefault();
                  setOmnibox(ytUrl);
                  onShowToast('Opening YouTube link in CATALYST VIDEO...');
                  onOpenInVideo(ytUrl);
                }
              }}
              placeholder="Search Google & Web or paste URL (wikipedia.org, arxiv.org...)"
              aria-label="Search or enter web address"
              className="flex-1 min-w-0 bg-transparent text-[12.5px] text-white placeholder:text-white/55 outline-none"
            />
            {omnibox && (
              <button
                type="button"
                onClick={() => setOmnibox('')}
                className="text-white/60 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          {(activeTab.mode === 'reader' || activeTab.mode === 'frame') && activeTab.frameUrl && (
            <div className="flex items-center gap-1 bg-white/8 rounded-xl p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => navigateTab(activeTab.id, activeTab.frameUrl!, 'reader', false)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 ${
                  activeTab.mode === 'reader'
                    ? 'bg-emerald-400 text-emerald-950 font-bold'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <BookOpen className="w-3 h-3" />
                <span className="hidden sm:inline">Reader</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTab(activeTab.id, activeTab.frameUrl!, 'frame', false)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 ${
                  activeTab.mode === 'frame'
                    ? 'bg-emerald-400 text-emerald-950 font-bold'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <ExternalLink className="w-3 h-3" />
                <span className="hidden sm:inline">Live Frame</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={toggleBookmarkCurrent}
            title="Bookmark this URL"
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              isBookmarked
                ? 'bg-amber-400/25 text-amber-300 border border-amber-300/40'
                : 'bg-white/8 hover:bg-white/16 text-white/75'
            }`}
          >
            <Star className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Browser Main Viewport */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Bookmarks & Recent Searches Sidebar when full width */}
        {!isSplit && (
          <aside className="soundbeats-sidebar w-[224px] shrink-0 hidden md:flex flex-col justify-between p-4 h-full overflow-y-auto soundbeats-scroll gap-4">
            <div className="space-y-5 min-h-0">
              <div>
                <div className="flex items-center gap-2 text-[12px] font-semibold text-white/70 mb-2.5 px-1">
                  <Bookmark className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Bookmarks</span>
                </div>
                <div className="space-y-1">
                  {bookmarks.map((bm) => (
                    <div
                      key={bm.id}
                      className="group flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/12 cursor-pointer transition-colors"
                      onClick={() => navigateTab(activeTab.id, bm.url)}
                    >
                      <Globe className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                      <span className="text-[12.5px] font-medium text-white/85 truncate flex-1">
                        {bm.title}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setBookmarks((prev) => prev.filter((x) => x.id !== bm.id));
                        }}
                        aria-label={`Remove ${bm.title}`}
                        className="opacity-0 group-hover:opacity-100 text-white/50 hover:text-rose-300"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 text-[12px] font-semibold text-white/70 mb-2 px-1">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-sky-300" />
                    <span>Recent Searches</span>
                  </span>
                  {recentSearches.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setRecentSearches([])}
                      className="text-[10.5px] text-white/55 hover:text-rose-300 transition-colors"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {recentSearches.length === 0 ? (
                  <p className="px-2 text-[11.5px] text-white/45 leading-relaxed">
                    Your recent search queries will appear here for quick access.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {recentSearches.map((query) => (
                      <div
                        key={query}
                        onClick={() => navigateTab(activeTab.id, query)}
                        className="group flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/12 cursor-pointer transition-colors"
                      >
                        <Search className="w-3 h-3 text-sky-300/80 shrink-0" />
                        <span className="text-[12px] text-white/85 truncate flex-1">{query}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRecentSearches((prev) => prev.filter((q) => q !== query));
                          }}
                          aria-label={`Remove ${query}`}
                          className="opacity-0 group-hover:opacity-100 text-white/50 hover:text-rose-300"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigateTab(activeTab.id, 'catalyst://home')}
              className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/18 text-[12px] font-medium text-white shrink-0"
            >
              Google Home
            </button>
          </aside>
        )}

        {/* Active Tab Content */}
        <main className="soundbeats-center flex-1 min-w-0 h-full overflow-y-auto soundbeats-scroll p-5">
          {activeTab.loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-white/75">
              <Loader2 className="w-8 h-8 text-emerald-300 animate-spin" />
              <div className="text-[13px] font-medium">Loading web page & search results...</div>
            </div>
          ) : activeTab.mode === 'home' ? (
            <div className="max-w-2xl mx-auto py-10 flex flex-col items-center text-center gap-6">
              <div>
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
                  Google <span className="text-emerald-300">&amp; Web</span>
                </h1>
                <p className="text-[13px] text-white/70 mt-2">
                  Live search results, Wikipedia instant summaries, clean Glass Reader, and Live Frames.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  navigateTab(activeTab.id, omnibox);
                }}
                className="w-full flex items-center gap-2.5 h-12 px-5 rounded-full bg-white/14 hover:bg-white/18 border border-white/25 focus-within:border-emerald-300 shadow-xl transition-all"
              >
                <Search className="w-4 h-4 text-emerald-300 shrink-0" />
                <input
                  type="text"
                  value={omnibox}
                  onChange={(e) => setOmnibox(e.target.value)}
                  onPaste={(e) => {
                    const pasted = e.clipboardData?.getData('text') || '';
                    const ytUrl = extractYouTubeRedirectUrl(pasted);
                    if (ytUrl && onOpenInVideo) {
                      e.preventDefault();
                      setOmnibox(ytUrl);
                      onShowToast('Opening YouTube link in CATALYST VIDEO...');
                      onOpenInVideo(ytUrl);
                    }
                  }}
                  placeholder="Search anything on the web or enter a URL..."
                  className="flex-1 min-w-0 bg-transparent text-[14px] text-white placeholder:text-white/55 outline-none"
                />
                <button
                  type="submit"
                  className="px-4 h-8 rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[12.5px] font-bold transition-colors shrink-0"
                >
                  Search
                </button>
              </form>

              <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                {bookmarks.slice(0, 8).map((bm) => (
                  <button
                    key={bm.id}
                    type="button"
                    onClick={() => navigateTab(activeTab.id, bm.url)}
                    className="rounded-2xl bg-white/10 hover:bg-white/18 border border-white/15 p-3.5 text-left transition-colors"
                  >
                    <Globe className="w-4 h-4 text-emerald-300 mb-2" />
                    <div className="text-[13px] font-semibold text-white truncate">{bm.title}</div>
                    <div className="text-[11px] text-white/55 truncate mt-0.5">
                      {bm.url.replace(/^https?:\/\//, '')}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : activeTab.mode === 'search' ? (
            <div className="max-w-3xl mx-auto space-y-4">
              {activeTab.instantAnswer && (
                <div className="soundbeats-lyrics-card rounded-[22px] p-4 text-emerald-950 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold">
                      {activeTab.instantAnswer.title}
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigateTab(activeTab.id, activeTab.instantAnswer!.url)}
                      className="px-3 py-1 rounded-full bg-emerald-950 text-emerald-100 text-[11px] font-semibold shrink-0"
                    >
                      Read Article
                    </button>
                  </div>
                  <p className="text-[13px] leading-relaxed">{activeTab.instantAnswer.summary}</p>
                </div>
              )}

              {activeTab.error && (
                <div className="rounded-2xl bg-rose-500/15 border border-rose-400/30 p-4 text-[13px] text-rose-100">
                  {activeTab.error}
                </div>
              )}

              {(activeTab.results || []).length === 0 && !activeTab.error ? (
                <div className="rounded-2xl bg-white/8 border border-white/12 p-6 text-center text-[13px] text-white/75">
                  No results found for "{activeTab.query}". Try different keywords or enter a direct URL.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {(activeTab.results || []).map((r, i) => {
                    const isYt = /youtube\.com|youtu\.be/i.test(r.url);
                    const isPdf = /\.pdf(\?|$)/i.test(r.url);
                    return (
                      <div
                        key={`${r.url}-${i}`}
                        className="rounded-2xl bg-white/8 hover:bg-white/14 border border-white/12 p-4 transition-colors"
                      >
                        <div className="text-[11px] text-emerald-300 truncate">{r.displayUrl}</div>
                        <button
                          type="button"
                          onClick={() => navigateTab(activeTab.id, r.url)}
                          className="text-left font-display text-[15.5px] font-bold text-white hover:text-emerald-200 transition-colors mt-0.5 block"
                        >
                          {r.title}
                        </button>
                        <p className="text-[12.5px] text-white/70 mt-1 leading-relaxed">
                          {r.snippet}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-2.5">
                          <button
                            type="button"
                            onClick={() => navigateTab(activeTab.id, r.url, 'reader')}
                            className="px-2.5 py-1 rounded-lg bg-white/12 hover:bg-white/22 text-[11px] font-medium text-white flex items-center gap-1"
                          >
                            <BookOpen className="w-3 h-3" />
                            <span>Glass Reader</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateTab(activeTab.id, r.url, 'frame')}
                            className="px-2.5 py-1 rounded-lg bg-white/12 hover:bg-white/22 text-[11px] font-medium text-white flex items-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Live Frame</span>
                          </button>
                          {isYt && onOpenInVideo && (
                            <button
                              type="button"
                              onClick={() => onOpenInVideo(r.url)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-400/20 hover:bg-emerald-400/35 text-[11px] font-semibold text-emerald-200 flex items-center gap-1"
                            >
                              <Video className="w-3 h-3" />
                              <span>Play in CATALYST VIDEO</span>
                            </button>
                          )}
                          {isPdf && onOpenInPdf && (
                            <button
                              type="button"
                              onClick={() => onOpenInPdf(r.url)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-400/20 hover:bg-emerald-400/35 text-[11px] font-semibold text-emerald-200 flex items-center gap-1"
                            >
                              <FileText className="w-3 h-3" />
                              <span>Open in CATALYST DOCS</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : activeTab.mode === 'frame' && activeTab.frameUrl ? (
            <div className="w-full h-full flex flex-col gap-2">
              <div className="flex items-center justify-between text-[11.5px] text-white/65 px-1">
                <span>Note: Some websites block iframe embedding — switch to Glass Reader anytime.</span>
                <button
                  type="button"
                  onClick={() => navigateTab(activeTab.id, activeTab.frameUrl!, 'reader', false)}
                  className="text-emerald-300 hover:underline font-medium shrink-0"
                >
                  Switch to Glass Reader
                </button>
              </div>
              <iframe
                src={activeTab.frameUrl}
                title={activeTab.title}
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                className="w-full flex-1 rounded-2xl bg-white border border-white/18"
              />
            </div>
          ) : (
            /* Glass Reader Mode */
            <div className="max-w-3xl mx-auto space-y-4">
              {activeTab.error ? (
                <div className="rounded-2xl bg-white/10 border border-white/20 p-6 text-center space-y-3">
                  <div className="text-[14px] font-semibold text-white">{activeTab.error}</div>
                  <p className="text-[12.5px] text-white/65">
                    You can try opening it in Live Frame mode or searching for it instead.
                  </p>
                  {activeTab.frameUrl && (
                    <button
                      type="button"
                      onClick={() => navigateTab(activeTab.id, activeTab.frameUrl!, 'frame', false)}
                      className="px-4 py-2 rounded-full bg-emerald-400 text-emerald-950 text-[12px] font-bold"
                    >
                      Try Live Frame
                    </button>
                  )}
                </div>
              ) : activeTab.readerDoc ? (
                <article className="space-y-4">
                  <header className="pb-3 border-b border-white/12">
                    <div className="text-[11px] text-emerald-300 truncate">{activeTab.readerDoc.url}</div>
                    <h1 className="font-display text-2xl font-bold text-white mt-1">
                      {activeTab.readerDoc.title}
                    </h1>
                    {activeTab.readerDoc.description && (
                      <p className="text-[13px] text-white/75 mt-1.5 leading-relaxed">
                        {activeTab.readerDoc.description}
                      </p>
                    )}
                  </header>

                  <div className="space-y-3">
                    {activeTab.readerDoc.blocks.length === 0 ? (
                      <p className="text-[13px] text-white/70">
                        This page uses dynamic client-side rendering. Try Live Frame mode above.
                      </p>
                    ) : (
                      activeTab.readerDoc.blocks.map((b, idx) =>
                        b.tag === 'h1' || b.tag === 'h2' ? (
                          <h2
                            key={idx}
                            className="font-display text-[17px] font-bold text-emerald-200 pt-2"
                          >
                            {b.text}
                          </h2>
                        ) : b.tag === 'li' ? (
                          <div key={idx} className="text-[13.5px] text-white/85 pl-3 flex gap-2">
                            <span className="text-emerald-300">·</span>
                            <span>{b.text}</span>
                          </div>
                        ) : (
                          <p key={idx} className="text-[14px] text-white/90 leading-relaxed">
                            {b.text}
                          </p>
                        )
                      )
                    )}
                  </div>

                  {activeTab.readerDoc.links.length > 0 && (
                    <div className="pt-4 border-t border-white/12 space-y-2">
                      <div className="text-[12px] font-semibold text-white/70">Page Links</div>
                      <div className="flex flex-wrap gap-2">
                        {activeTab.readerDoc.links.map((lk, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => navigateTab(activeTab.id, lk.href)}
                            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11.5px] text-white/85 transition-colors text-left truncate max-w-[260px]"
                          >
                            {lk.text}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              ) : null}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
