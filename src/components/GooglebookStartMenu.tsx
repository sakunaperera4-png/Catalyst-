import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  Columns2,
  Droplets,
  ExternalLink,
  FolderOpen,
  Globe,
  GraduationCap,
  LayoutGrid,
  Link2,
  Lock,
  MessageSquare,
  PanelRightOpen,
  Pin,
  PinOff,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ActiveMacApp } from './MacShellBar';
import { CroppedAppIcon } from './CroppedAppIcon';
import {
  WEB_APP_CATALOG,
  WebAppGlyph,
  buildGoogleSearchUrl,
  extractHostnameFromUrl,
  loadCustomStartApps,
  normalizeAppUrl,
  openExternalTab,
  parseSearchOrUrlInput,
  resolveWebsiteFaviconFallback,
  resolveWebsiteFaviconUrl,
  resizeCustomWebAppIconFile,
  saveCustomStartApps,
  type CustomStartApp,
  type WebAppEntry,
} from '../data/webApps';

interface GooglebookStartMenuProps {
  currentUserName?: string;
  activeApp: ActiveMacApp | null;
  pinnedOsApps?: ActiveMacApp[];
  onTogglePinOsApp?: (id: ActiveMacApp) => void;
  pinnedWebAppIds?: string[];
  onTogglePinWebApp?: (id: string) => void;
  customWebAppIcons?: Record<string, string>;
  onUpdateCustomWebAppIcon?: (id: string, dataUrl: string | null) => void;
  startMenuBlurPx?: number;
  onChangeStartMenuBlur?: (px: number) => void;
  darkModeEnabled?: boolean;
  darkModeTintColor?: string;
  enforceHttps?: boolean;
  onShowToast?: (msg: string) => void;
  onSelectApp: (app: ActiveMacApp) => void;
  onAskAi: (prompt: string) => void;
  onOpenWidgets: () => void;
  onOpenMochiStudio?: () => void;
  onToggleSplit: () => void;
  onOpenTaskView?: () => void;
  onLockScreen: () => void;
  onPowerAction?: () => void;
  onClose: () => void;
}

type HubCategory = 'featured' | 'os' | 'custom' | 'google' | 'education' | 'messaging';

interface StartAppEntry {
  id: ActiveMacApp;
  label: string;
  group: 'Workspace' | 'Media' | 'Tools';
  keywords: string;
}

const START_APPS: StartAppEntry[] = [
  { id: 'zen-ring', label: 'Zen Ring', group: 'Workspace', keywords: 'zen circle task ring discipline pomodoro' },
  { id: 'study', label: 'Weekly Planner', group: 'Workspace', keywords: 'planner calendar table marks graphs weekly' },
  { id: 'notes', label: 'Notes', group: 'Workspace', keywords: 'memo voice audio text save' },
  { id: 'pdf', label: 'Docs', group: 'Workspace', keywords: 'books notes reader docs pdf' },
  { id: 'music', label: 'Music', group: 'Media', keywords: 'audio songs tracks lyrics' },
  { id: 'video', label: 'Videos', group: 'Media', keywords: 'youtube mp4 movies class' },
  { id: 'photos', label: 'Photos', group: 'Media', keywords: 'camera photo image wallpaper' },
  { id: 'browser', label: 'Safari', group: 'Media', keywords: 'internet web chrome download' },
  { id: 'calculator', label: 'Calculator', group: 'Tools', keywords: 'math calc scientific unit' },
  { id: 'precision-clock', label: 'Screensaver', group: 'Tools', keywords: 'clock dial studio timer' },
  { id: 'settings', label: 'Settings', group: 'Tools', keywords: 'preferences theme dark mode blur icons notch' },
];

const CustomSiteFavicon: React.FC<{
  app: CustomStartApp;
  sizeClass?: string;
}> = ({ app, sizeClass = 'w-12 h-12 sm:w-[52px] sm:h-[52px]' }) => {
  const [srcIndex, setSrcIndex] = useState(0);
  const candidates = useMemo(() => {
    const list: string[] = [];
    if (app.iconUrl) list.push(app.iconUrl);
    if (app.fallbackIconUrl && app.fallbackIconUrl !== app.iconUrl) list.push(app.fallbackIconUrl);
    const duck = resolveWebsiteFaviconFallback(app.url);
    if (duck && !list.includes(duck)) list.push(duck);
    return list;
  }, [app.iconUrl, app.fallbackIconUrl, app.url]);

  const currentSrc = candidates[srcIndex];

  if (!currentSrc) {
    return (
      <div
        className={`${sizeClass} rounded-[15px] bg-gradient-to-br from-indigo-500 to-sky-500 flex items-center justify-center text-white font-bold text-base shadow-md border border-white/25`}
      >
        {app.name.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-[15px] bg-white/95 border border-white/40 flex items-center justify-center p-2 shadow-md overflow-hidden`}
    >
      <img
        src={currentSrc}
        alt={app.name}
        referrerPolicy="no-referrer"
        onError={() => setSrcIndex((i) => i + 1)}
        className="w-full h-full object-contain rounded-lg"
      />
    </div>
  );
};

export const GooglebookStartMenu: React.FC<GooglebookStartMenuProps> = ({
  currentUserName = 'User',
  activeApp,
  pinnedOsApps = [],
  onTogglePinOsApp,
  customWebAppIcons = {},
  startMenuBlurPx = 36,
  onChangeStartMenuBlur,
  darkModeEnabled = false,
  darkModeTintColor = '#0a0c12',
  enforceHttps = false,
  onShowToast,
  onSelectApp,
  onAskAi,
  onOpenWidgets,
  onOpenMochiStudio,
  onToggleSplit,
  onOpenTaskView,
  onLockScreen,
  onPowerAction,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<HubCategory>('featured');
  const [showBlurPopover, setShowBlurPopover] = useState(false);

  // Add Custom App state (Link, Name, auto-imported website favicon or uploaded file)
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLink, setNewLink] = useState('');
  const [newUploadedIcon, setNewUploadedIcon] = useState<string | null>(null);
  const [customApps, setCustomApps] = useState<CustomStartApp[]>(() => loadCustomStartApps());

  const inputRef = useRef<HTMLInputElement>(null);
  const customIconInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    saveCustomStartApps(customApps);
  }, [customApps]);

  useEffect(() => {
    const id = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showAddForm) setShowAddForm(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, showAddForm]);

  const previewFavicon = useMemo(() => {
    if (newUploadedIcon) return newUploadedIcon;
    if (!newLink.trim()) return '';
    return resolveWebsiteFaviconUrl(newLink);
  }, [newLink, newUploadedIcon]);

  const filteredOsApps = useMemo(() => {
    if (category !== 'featured' && category !== 'os' && !query.trim()) return [];
    const q = query.trim().toLowerCase();
    if (!q) return START_APPS;
    return START_APPS.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        a.keywords.toLowerCase().includes(q)
    );
  }, [query, category]);

  const filteredCustomApps = useMemo(() => {
    if (category !== 'featured' && category !== 'custom' && !query.trim()) return [];
    const q = query.trim().toLowerCase();
    if (!q) return customApps;
    return customApps.filter(
      (c) => c.name.toLowerCase().includes(q) || c.url.toLowerCase().includes(q)
    );
  }, [customApps, query, category]);

  const filteredWebApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q && (category === 'os' || category === 'custom')) return [];
    return WEB_APP_CATALOG.filter((w) => {
      if (!q && category !== 'featured' && w.category !== category) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.domain.toLowerCase().includes(q) ||
        w.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const launch = (app: ActiveMacApp) => {
    onClose();
    onSelectApp(app);
  };

  const handleQueryInput = (nextVal: string) => {
    if (nextVal.endsWith('`')) {
      const stripped = nextVal.replace(/`+$/g, '').trim();
      if (stripped.length > 0) {
        openExternalTab(buildGoogleSearchUrl(stripped), { enforceHttps: true });
        onShowToast?.(`Searched Google: "${stripped}"`);
        setQuery('');
        return;
      }
    }
    setQuery(nextVal);
  };

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;

    const parsed = parseSearchOrUrlInput(q, enforceHttps);
    if (parsed.kind === 'google' || parsed.kind === 'url') {
      openExternalTab(parsed.url, { enforceHttps });
      setQuery('');
      return;
    }

    if (filteredCustomApps.length > 0) {
      openExternalTab(filteredCustomApps[0].url, { enforceHttps });
      return;
    }
    if (filteredOsApps.length > 0) {
      launch(filteredOsApps[0].id);
      return;
    }
    if (filteredWebApps.length > 0) {
      openExternalTab(filteredWebApps[0].url, { enforceHttps });
      return;
    }
    onClose();
    onAskAi(q);
  };

  const handleCreateCustomApp = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedUrl = normalizeAppUrl(newLink);
    const host = extractHostnameFromUrl(normalizedUrl);
    const finalName = newName.trim() || host;
    if (!finalName || !normalizedUrl) {
      onShowToast?.('Enter both an app name and website link');
      return;
    }
    const autoIcon = newUploadedIcon || resolveWebsiteFaviconUrl(normalizedUrl);
    const created: CustomStartApp = {
      id: `custom-${Date.now()}`,
      name: finalName,
      url: normalizedUrl,
      iconUrl: autoIcon,
      fallbackIconUrl: resolveWebsiteFaviconFallback(normalizedUrl),
      createdAt: Date.now(),
    };
    setCustomApps((prev) => [created, ...prev]);
    setNewName('');
    setNewLink('');
    setNewUploadedIcon(null);
    setShowAddForm(false);
    setCategory('custom');
    onShowToast?.(`Added "${finalName}" with website icon`);
  };

  const handleImportSiteIcon = () => {
    const normalized = normalizeAppUrl(newLink);
    if (!normalized) {
      onShowToast?.('Paste a website link first to import its icon');
      return;
    }
    setNewUploadedIcon(null);
    const fav = resolveWebsiteFaviconUrl(normalized);
    if (!newName.trim()) {
      const host = extractHostnameFromUrl(normalized);
      if (host) {
        const clean = host.split('.')[0];
        setNewName(clean.charAt(0).toUpperCase() + clean.slice(1));
      }
    }
    if (fav) {
      onShowToast?.(`Imported website icon for ${extractHostnameFromUrl(normalized)}`);
    }
  };

  const handleUploadCustomIconFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await resizeCustomWebAppIconFile(file);
      setNewUploadedIcon(dataUrl);
      onShowToast?.('Custom icon imported from file');
    } catch {
      onShowToast?.('Unsupported image file');
    }
  };

  const sidebarItems: Array<{
    id: HubCategory;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    badgeBg: string;
  }> = [
    {
      id: 'featured',
      label: 'All Apps & Hub',
      subtitle: `${START_APPS.length + customApps.length + WEB_APP_CATALOG.length} items`,
      icon: <LayoutGrid className="w-4 h-4 text-indigo-700" />,
      badgeBg: 'bg-indigo-200/90',
    },
    {
      id: 'os',
      label: 'System Apps',
      subtitle: `${START_APPS.length} built-in`,
      icon: <FolderOpen className="w-4 h-4 text-sky-700" />,
      badgeBg: 'bg-sky-200/90',
    },
    {
      id: 'custom',
      label: 'My Links & Apps',
      subtitle: `${customApps.length} custom`,
      icon: <Link2 className="w-4 h-4 text-emerald-700" />,
      badgeBg: 'bg-emerald-200/90',
    },
    {
      id: 'google',
      label: 'Google Suite',
      subtitle: `${WEB_APP_CATALOG.filter((w) => w.category === 'google').length} shortcuts`,
      icon: <Globe className="w-4 h-4 text-blue-700" />,
      badgeBg: 'bg-blue-200/90',
    },
    {
      id: 'education',
      label: 'Study Portals',
      subtitle: `${WEB_APP_CATALOG.filter((w) => w.category === 'education').length} portals`,
      icon: <GraduationCap className="w-4 h-4 text-amber-700" />,
      badgeBg: 'bg-amber-200/90',
    },
    {
      id: 'messaging',
      label: 'Messaging',
      subtitle: `${WEB_APP_CATALOG.filter((w) => w.category === 'messaging').length} apps`,
      icon: <MessageSquare className="w-4 h-4 text-violet-700" />,
      badgeBg: 'bg-violet-200/90',
    },
  ];

  const renderWebAppTile = (app: WebAppEntry) => {
    const customUrl = customWebAppIcons[app.id];
    return (
      <a
        key={app.id}
        href={app.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group relative flex flex-col items-center gap-2 p-2.5 rounded-2xl hover:bg-white/[0.11] transition-colors focus:outline-none"
      >
        <div className="transition-transform duration-150 group-hover:scale-105">
          <WebAppGlyph
            app={app}
            customIconUrl={customUrl}
            sizeClass="w-12 h-12 sm:w-[50px] sm:h-[50px]"
          />
        </div>
        <span className="text-[11.5px] font-medium text-white/90 text-center leading-tight truncate w-full">
          {app.name}
        </span>
      </a>
    );
  };

  // Frosted lavender/slate Hub styling inspired by uploaded Start/Widgets Hub concept
  const hubSurfaceBg = darkModeEnabled
    ? `${darkModeTintColor}d9`
    : 'rgba(28, 28, 46, 0.72)';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center pb-16 pt-12 px-4 bg-black/25"
      style={{
        backdropFilter: `blur(${Math.round(startMenuBlurPx * 0.45)}px)`,
        WebkitBackdropFilter: `blur(${Math.round(startMenuBlurPx * 0.45)}px)`,
      }}
      onClick={onClose}
    >
      <input
        ref={customIconInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleUploadCustomIconFile}
      />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: hubSurfaceBg,
          backdropFilter: `blur(${startMenuBlurPx}px) saturate(150%)`,
          WebkitBackdropFilter: `blur(${startMenuBlurPx}px) saturate(150%)`,
        }}
        className="w-full max-w-[820px] h-[540px] max-h-[calc(100vh-110px)] flex flex-col rounded-[28px] border border-white/18 text-white shadow-[0_32px_88px_rgba(0,0,0,0.55)] overflow-hidden"
      >
        {/* Top Header Row */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="text-[14px] font-semibold tracking-tight text-white/95">
              Start &amp; Applications
            </span>
            <span className="text-white/35">·</span>
            <span className="text-[12px] text-white/60">{currentUserName}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Start Menu"
            className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.18] flex items-center justify-center text-white/80 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 2-Pane Hub Body (matches uploaded Hub aesthetic) */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Left Navigation Sidebar */}
          <aside className="w-[228px] sm:w-[248px] shrink-0 border-r border-white/10 p-3.5 flex flex-col gap-3 bg-white/[0.03]">
            {/* Search Pill + Add App Button */}
            <div className="flex items-center gap-2">
              <form onSubmit={handleSubmitSearch} className="flex-1 min-w-0">
                <div className="flex items-center gap-2 h-9 px-3 rounded-full bg-white/[0.12] border border-white/15 focus-within:border-white/35 transition-colors">
                  <Search className="w-3.5 h-3.5 text-white/65 shrink-0" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => handleQueryInput(e.target.value)}
                    placeholder="Search..."
                    className="w-full min-w-0 bg-transparent text-[12.5px] text-white placeholder:text-white/55 outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="text-white/50 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </form>

              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                title="Add website or custom app"
                className={`h-9 px-3 rounded-full text-[12px] font-semibold flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
                  showAddForm
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-indigo-300/90 hover:bg-indigo-200 text-slate-950'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            {/* Category Navigation List */}
            <nav className="flex-1 overflow-y-auto soundbeats-scroll space-y-1 pr-0.5">
              {sidebarItems.map((item) => {
                const active = category === item.id && !query.trim();
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setCategory(item.id);
                    }}
                    className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-2xl text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-white/[0.16] text-white shadow-sm'
                        : 'text-white/75 hover:text-white hover:bg-white/[0.08]'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${item.badgeBg}`}
                    >
                      {item.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] font-semibold truncate">{item.label}</div>
                      <div className="text-[10.5px] text-white/55 truncate">{item.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Content Pane */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto soundbeats-scroll p-4 sm:p-5 space-y-5">
              {/* Inline Custom App Creator (Name + Link + Auto Website Favicon + Import) */}
              <AnimatePresence>
                {showAddForm && (
                  <motion.form
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    onSubmit={handleCreateCustomApp}
                    className="rounded-2xl bg-white/[0.09] border border-white/18 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-white">
                        Add App to Start Menu
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAddForm(false)}
                        className="text-[11px] text-white/65 hover:text-white"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-[56px_1fr] gap-3 items-center">
                      {/* Live Website Icon Preview */}
                      <div className="flex flex-col items-center gap-1">
                        {previewFavicon ? (
                          <div className="w-14 h-14 rounded-2xl bg-white/95 border border-white/40 p-2 flex items-center justify-center shadow">
                            <img
                              src={previewFavicon}
                              alt="Website icon preview"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain rounded-lg"
                            />
                          </div>
                        ) : (
                          <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-white/50">
                            <Globe className="w-6 h-6" />
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <input
                          type="text"
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          placeholder="App name (e.g., Notion, GitHub, ChatGPT)"
                          className="w-full h-9 px-3 rounded-xl bg-black/25 border border-white/15 focus:border-emerald-300/60 text-[12.5px] text-white placeholder:text-white/45 outline-none"
                        />
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={newLink}
                            onChange={(e) => setNewLink(e.target.value)}
                            placeholder="Website link (e.g., https://notion.so)"
                            className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-black/25 border border-white/15 focus:border-emerald-300/60 text-[12.5px] text-white placeholder:text-white/45 outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleImportSiteIcon}
                            title="Import real icon from website"
                            className="h-9 px-3 rounded-xl bg-white/14 hover:bg-white/24 text-[11.5px] font-semibold text-white whitespace-nowrap transition-colors cursor-pointer"
                          >
                            Fetch Icon
                          </button>
                          <button
                            type="button"
                            onClick={() => customIconInputRef.current?.click()}
                            title="Import custom icon image file"
                            className="h-9 px-2.5 rounded-xl bg-white/14 hover:bg-white/24 text-white flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-white/60">
                        Automatically imports the real favicon from the site link.
                      </span>
                      <button
                        type="submit"
                        className="h-8 px-4 rounded-full bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[12px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save App</span>
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Quick Capture / Shortcut Strip (echoes uploaded Hub top bar) */}
              {!query.trim() && !showAddForm && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-white/[0.07] border border-white/10">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(true)}
                      className="h-8 px-3 rounded-full bg-indigo-400/85 hover:bg-indigo-300 text-slate-950 text-[11.5px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Website App</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => launch('study')}
                      className="h-8 px-3 rounded-full bg-white/10 hover:bg-white/18 text-[11.5px] font-medium text-white/90 transition-colors cursor-pointer"
                    >
                      Weekly Table
                    </button>
                    <button
                      type="button"
                      onClick={() => launch('zen-ring')}
                      className="h-8 px-3 rounded-full bg-white/10 hover:bg-white/18 text-[11.5px] font-medium text-white/90 transition-colors cursor-pointer"
                    >
                      Zen Focus
                    </button>
                    {onOpenMochiStudio && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenMochiStudio();
                        }}
                        className="h-8 px-3 rounded-full bg-emerald-400/22 hover:bg-emerald-400/32 border border-emerald-300/35 text-[11.5px] font-semibold text-emerald-100 transition-colors cursor-pointer"
                      >
                        Mochi Studio
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onAskAi('Help me organize my study schedule today');
                    }}
                    className="h-8 px-3 rounded-full bg-white/10 hover:bg-white/18 text-[11.5px] font-medium text-emerald-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Ask AI</span>
                  </button>
                </div>
              )}

              {/* Custom Website Apps Section */}
              {filteredCustomApps.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50">
                      Added Apps ({filteredCustomApps.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAddForm(true)}
                      className="text-[11px] text-emerald-300 hover:underline font-medium"
                    >
                      + Add Link
                    </button>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {filteredCustomApps.map((app) => (
                      <div
                        key={app.id}
                        className="group relative flex flex-col items-center gap-2 p-2.5 rounded-2xl hover:bg-white/[0.11] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setCustomApps((prev) => prev.filter((x) => x.id !== app.id));
                            onShowToast?.(`Removed "${app.name}"`);
                          }}
                          title={`Remove ${app.name}`}
                          className="absolute top-1.5 right-1.5 z-10 w-5 h-5 rounded-full bg-rose-500/85 hover:bg-rose-400 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                        <a
                          href={app.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex flex-col items-center gap-2 w-full focus:outline-none"
                        >
                          <div className="transition-transform duration-150 group-hover:scale-105">
                            <CustomSiteFavicon app={app} />
                          </div>
                          <span className="text-[11.5px] font-medium text-white/95 text-center leading-tight truncate w-full flex items-center justify-center gap-1">
                            <span className="truncate">{app.name}</span>
                            <ExternalLink className="w-2.5 h-2.5 text-white/40 shrink-0" />
                          </span>
                        </a>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Built-in OS Apps Grid */}
              {filteredOsApps.length > 0 && (
                <section className="space-y-2">
                  <div className="px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50">
                    System Applications
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {filteredOsApps.map((app) => {
                      const isActive = activeApp === app.id;
                      const isPinned = pinnedOsApps.includes(app.id);
                      return (
                        <div
                          key={app.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('application/x-catalyst-app', app.id);
                            e.dataTransfer.effectAllowed = 'copyMove';
                          }}
                          className="group relative flex flex-col items-center gap-2 p-2.5 rounded-2xl hover:bg-white/[0.11] transition-colors"
                        >
                          {onTogglePinOsApp && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                onTogglePinOsApp(app.id);
                              }}
                              aria-label={isPinned ? `Unpin ${app.label}` : `Pin ${app.label}`}
                              title={isPinned ? 'Unpin from taskbar' : 'Pin to taskbar'}
                              className={`absolute top-1.5 right-1.5 z-10 w-5 h-5 rounded-full flex items-center justify-center transition-opacity cursor-pointer ${
                                isPinned
                                  ? 'bg-white/90 text-slate-950 opacity-0 group-hover:opacity-100'
                                  : 'bg-white/15 hover:bg-white/30 text-white opacity-0 group-hover:opacity-100'
                              }`}
                            >
                              {isPinned ? <Pin className="w-2.5 h-2.5" /> : <PinOff className="w-2.5 h-2.5" />}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => launch(app.id)}
                            className="flex flex-col items-center gap-2 w-full focus:outline-none cursor-pointer"
                          >
                            <div
                              className={`rounded-[15px] transition-transform duration-150 group-hover:scale-105 ${
                                isActive ? 'ring-2 ring-white/75 ring-offset-2 ring-offset-slate-950/60' : ''
                              }`}
                            >
                              <CroppedAppIcon
                                iconKey={app.id}
                                alt={app.label}
                                className="w-12 h-12 sm:w-[50px] sm:h-[50px] rounded-[15px]"
                              />
                            </div>
                            <span className="text-[11.5px] font-medium text-white/90 text-center leading-tight truncate w-full">
                              {app.label}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Web Shortcuts */}
              {filteredWebApps.length > 0 && (
                <section className="space-y-2">
                  <div className="px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50">
                    Web Shortcuts
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {filteredWebApps.map(renderWebAppTile)}
                  </div>
                </section>
              )}

              {filteredOsApps.length === 0 && filteredCustomApps.length === 0 && filteredWebApps.length === 0 && (
                <div className="py-12 text-center space-y-3">
                  <p className="text-[13px] text-white/65">
                    No matching apps found.
                  </p>
                  {query.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        const q = query.trim();
                        onClose();
                        onAskAi(q);
                      }}
                      className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-[12px] font-semibold text-white inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Ask Gemini: &ldquo;{query.trim()}&rdquo;</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Clean Footer Controls */}
        <div className="relative px-5 py-3 border-t border-white/10 flex items-center justify-between gap-2 bg-white/[0.03] shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenWidgets();
              }}
              aria-label="Widgets"
              title="Widgets"
              className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.18] text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <PanelRightOpen className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onToggleSplit();
              }}
              aria-label="Split View"
              title="Split View"
              className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.18] text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <Columns2 className="w-3.5 h-3.5" />
            </button>
            {onOpenTaskView && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTaskView();
                }}
                className="h-8 px-3 rounded-full bg-white/[0.08] hover:bg-white/[0.18] text-[11.5px] font-medium text-white/85 transition-colors cursor-pointer"
              >
                Task View
              </button>
            )}
            {onChangeStartMenuBlur && (
              <button
                type="button"
                onClick={() => setShowBlurPopover((v) => !v)}
                aria-label="Start Menu Blur"
                title="Adjust Start Menu Blur"
                className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  showBlurPopover
                    ? 'bg-white/20 text-white'
                    : 'bg-white/[0.08] hover:bg-white/[0.18] text-white/80 hover:text-white'
                }`}
              >
                <Droplets className="w-3.5 h-3.5" />
                <span className="font-mono tabular-nums">{startMenuBlurPx}px</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {onPowerAction && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPowerAction();
                }}
                aria-label="Power Off or Sleep"
                title="Power Off / Sleep"
                className="w-8 h-8 rounded-full bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 flex items-center justify-center transition-colors cursor-pointer"
              >
                <span className="text-[13px] leading-none">⏻</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onLockScreen();
              }}
              className="h-8 px-3.5 rounded-full bg-white/[0.1] hover:bg-white/[0.2] text-[12px] font-medium text-white/95 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              <span>Lock</span>
            </button>
          </div>

          <AnimatePresence>
            {showBlurPopover && onChangeStartMenuBlur && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="absolute bottom-14 left-5 w-56 rounded-2xl bg-slate-950/92 border border-white/18 p-3 shadow-xl space-y-1.5 z-50"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-white/80 font-medium">Menu Blur</span>
                  <span className="font-mono text-white tabular-nums">{startMenuBlurPx}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={64}
                  value={startMenuBlurPx}
                  onChange={(e) => onChangeStartMenuBlur(Number(e.target.value))}
                  className="w-full accent-white cursor-pointer"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};
