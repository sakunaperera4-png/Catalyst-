import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Store,
  Trash2,
  X,
} from 'lucide-react';

export interface PluginSandboxPerms {
  allowScripts: boolean;
  allowSameOrigin: boolean;
  allowForms: boolean;
  allowPopups: boolean;
}

export interface PluginCatalogItem {
  id: string;
  name: string;
  category: 'Productivity' | 'Tools' | 'Widgets' | 'Media' | 'Custom';
  description: string;
  author: string;
  latestVersion: string;
  url: string;
  accent: string;
  iconGlyph: string;
  isWidget?: boolean;
}

export interface InstalledPluginRecord {
  id: string;
  installedVersion: string;
  installedAt: string;
  sandbox: PluginSandboxPerms;
  custom?: PluginCatalogItem;
}

const PLUGIN_STORAGE_KEY = 'catalyst_installed_plugins_v1';

const DEFAULT_SANDBOX: PluginSandboxPerms = {
  allowScripts: true,
  allowSameOrigin: false,
  allowForms: true,
  allowPopups: false,
};

const STORE_CATALOG: PluginCatalogItem[] = [
  {
    id: 'plugin-excalidraw',
    name: 'Whiteboard Sketch',
    category: 'Productivity',
    description: 'Clean virtual whiteboard for quick diagrams, flowcharts, and mind maps.',
    author: 'Community OSS',
    latestVersion: '2.4.0',
    url: 'https://excalidraw.com',
    accent: '#818cf8',
    iconGlyph: '✎',
  },
  {
    id: 'plugin-desmos',
    name: 'Graphing Lab',
    category: 'Tools',
    description: 'Interactive graphing calculator for calculus, physics, and algebra.',
    author: 'Community OSS',
    latestVersion: '1.9.2',
    url: 'https://www.desmos.com/calculator',
    accent: '#34d399',
    iconGlyph: '∫',
  },
  {
    id: 'plugin-regex101',
    name: 'Pattern Tester',
    category: 'Tools',
    description: 'Build, debug, and explain regular expressions in real time.',
    author: 'Community OSS',
    latestVersion: '1.5.0',
    url: 'https://regex101.com',
    accent: '#38bdf8',
    iconGlyph: '.*',
  },
  {
    id: 'plugin-wikipedia',
    name: 'Quick Encyclopedia',
    category: 'Widgets',
    description: 'Distraction-free reference widget for fast research inside Catalyst OS.',
    author: 'Wikimedia',
    latestVersion: '1.3.1',
    url: 'https://en.m.wikipedia.org',
    accent: '#e2e8f0',
    iconGlyph: 'W',
    isWidget: true,
  },
  {
    id: 'plugin-pomofocus',
    name: 'Focus Timer Widget',
    category: 'Widgets',
    description: 'Minimal interval timer widget with customizable work and break sprints.',
    author: 'Community OSS',
    latestVersion: '2.1.0',
    url: 'https://pomofocus.io',
    accent: '#fb7185',
    iconGlyph: '◎',
    isWidget: true,
  },
  {
    id: 'plugin-squoosh',
    name: 'Image Compressor',
    category: 'Media',
    description: 'Client-side photo resizing and WebP compression without uploads.',
    author: 'Web OSS',
    latestVersion: '1.8.0',
    url: 'https://squoosh.app',
    accent: '#fbbf24',
    iconGlyph: '▣',
  },
];

function loadInstalledPlugins(): InstalledPluginRecord[] {
  try {
    const raw = window.localStorage.getItem(PLUGIN_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildSandboxString(perms: PluginSandboxPerms): string {
  const parts: string[] = [];
  if (perms.allowScripts) parts.push('allow-scripts');
  if (perms.allowSameOrigin) parts.push('allow-same-origin');
  if (perms.allowForms) parts.push('allow-forms');
  if (perms.allowPopups) parts.push('allow-popups');
  return parts.join(' ');
}

interface AppStoreModalProps {
  onClose: () => void;
  onShowToast?: (msg: string) => void;
}

export const AppStoreModal: React.FC<AppStoreModalProps> = ({ onClose, onShowToast }) => {
  const [installed, setInstalled] = useState<InstalledPluginRecord[]>(loadInstalledPlugins);
  const [tab, setTab] = useState<'discover' | 'installed' | 'add'>('discover');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | PluginCatalogItem['category']>('All');
  const [activeLaunch, setActiveLaunch] = useState<{ item: PluginCatalogItem; sandbox: PluginSandboxPerms } | null>(null);
  const [sandboxEditId, setSandboxEditId] = useState<string | null>(null);

  // Custom Web App installer form
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customDesc, setCustomDesc] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(PLUGIN_STORAGE_KEY, JSON.stringify(installed));
    } catch {
      // ignore storage quota errors
    }
  }, [installed]);

  const installedMap = useMemo(() => {
    const map = new Map<string, InstalledPluginRecord>();
    installed.forEach((rec) => map.set(rec.id, rec));
    return map;
  }, [installed]);

  const allCatalog = useMemo(() => {
    const customs = installed.map((r) => r.custom).filter((c): c is PluginCatalogItem => Boolean(c));
    return [...STORE_CATALOG, ...customs];
  }, [installed]);

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allCatalog.filter((item) => {
      if (tab === 'installed' && !installedMap.has(item.id)) return false;
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [allCatalog, query, category, tab, installedMap]);

  const installPlugin = (item: PluginCatalogItem) => {
    setInstalled((prev) => {
      if (prev.some((p) => p.id === item.id)) return prev;
      return [
        {
          id: item.id,
          installedVersion: item.latestVersion,
          installedAt: new Date().toLocaleDateString(),
          sandbox: { ...DEFAULT_SANDBOX },
          ...(item.category === 'Custom' ? { custom: item } : {}),
        },
        ...prev,
      ];
    });
    onShowToast?.(`Installed ${item.name} (v${item.latestVersion})`);
  };

  const updatePlugin = (item: PluginCatalogItem) => {
    setInstalled((prev) =>
      prev.map((p) =>
        p.id === item.id ? { ...p, installedVersion: item.latestVersion } : p
      )
    );
    onShowToast?.(`Updated ${item.name} to v${item.latestVersion}`);
  };

  const uninstallPlugin = (item: PluginCatalogItem) => {
    setInstalled((prev) => prev.filter((p) => p.id !== item.id));
    if (sandboxEditId === item.id) setSandboxEditId(null);
    if (activeLaunch?.item.id === item.id) setActiveLaunch(null);
    onShowToast?.(`Uninstalled ${item.name}`);
  };

  const toggleSandboxPerm = (id: string, key: keyof PluginSandboxPerms) => {
    setInstalled((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, sandbox: { ...p.sandbox, [key]: !p.sandbox[key] } } : p
      )
    );
  };

  const handleInstallCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customName.trim();
    const trimmedUrl = customUrl.trim();
    if (!trimmedName || !/^https?:\/\//i.test(trimmedUrl)) {
      onShowToast?.('Enter a valid app name and https:// URL.');
      return;
    }
    const item: PluginCatalogItem = {
      id: `custom-${Date.now()}`,
      name: trimmedName,
      category: 'Custom',
      description: customDesc.trim() || 'Custom sandboxed web app or widget.',
      author: 'You',
      latestVersion: '1.0.0',
      url: trimmedUrl,
      accent: '#6ee7b7',
      iconGlyph: trimmedName[0]?.toUpperCase() || 'A',
    };
    installPlugin(item);
    setCustomName('');
    setCustomUrl('');
    setCustomDesc('');
    setTab('installed');
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/55 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="soundbeats-shell w-full max-w-4xl max-h-[84vh] flex flex-col overflow-hidden text-white"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/14 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-400/20 border border-emerald-300/40 flex items-center justify-center text-emerald-200">
              <Store className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[14.5px] font-bold leading-tight">App Store &amp; Plugin Manager</h2>
              <p className="text-[10.5px] text-white/60">
                Install, update, sandbox, and uninstall community web apps &amp; widgets
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(['discover', 'installed', 'add'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTab(t);
                  setActiveLaunch(null);
                }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold capitalize transition-colors ${
                  tab === t
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-white/10 text-white/80 hover:bg-white/18'
                }`}
              >
                {t === 'installed' ? `Installed (${installed.length})` : t === 'add' ? '+ Custom URL' : 'Discover'}
              </button>
            ))}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close App Store"
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sandboxed Live Runner */}
        {activeLaunch ? (
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="flex items-center justify-between gap-2 px-4 py-2 bg-white/[0.06] border-b border-white/10 text-[11px]">
              <div className="flex items-center gap-2 min-w-0">
                <Shield className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span className="font-semibold truncate">{activeLaunch.item.name}</span>
                <span className="text-white/50 font-mono truncate hidden sm:inline">
                  sandbox=&quot;{buildSandboxString(activeLaunch.sandbox) || 'strict'}&quot;
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={activeLaunch.item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open Tab</span>
                </a>
                <button
                  type="button"
                  onClick={() => setActiveLaunch(null)}
                  className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-100 font-semibold"
                >
                  Exit Sandbox
                </button>
              </div>
            </div>
            <iframe
              title={activeLaunch.item.name}
              src={activeLaunch.item.url}
              sandbox={buildSandboxString(activeLaunch.sandbox)}
              referrerPolicy="no-referrer"
              className="flex-1 w-full bg-slate-950 min-h-[420px]"
            />
          </div>
        ) : tab === 'add' ? (
          <form onSubmit={handleInstallCustom} className="p-6 space-y-4 max-w-lg">
            <div className="text-[13px] font-bold">Install Custom Web App or Widget</div>
            <p className="text-[11.5px] text-white/65">
              Add any HTTPS web app URL. It runs inside an isolated sandbox where you control scripts, forms, popups, and origin isolation.
            </p>
            <label className="block space-y-1 text-[11.5px]">
              <span className="text-white/80">App / Widget Name</span>
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Notion Lite"
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-white/40 outline-none focus:border-emerald-300"
              />
            </label>
            <label className="block space-y-1 text-[11.5px]">
              <span className="text-white/80">HTTPS URL</span>
              <input
                type="url"
                required
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-white/40 outline-none focus:border-emerald-300"
              />
            </label>
            <label className="block space-y-1 text-[11.5px]">
              <span className="text-white/80">Description (optional)</span>
              <input
                type="text"
                value={customDesc}
                onChange={(e) => setCustomDesc(e.target.value)}
                placeholder="Short summary..."
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-white/40 outline-none focus:border-emerald-300"
              />
            </label>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-[12px] flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Install Sandboxed App</span>
            </button>
          </form>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Search & Filters */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-3 border-b border-white/10 shrink-0">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-3.5 h-3.5 text-white/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search apps & widgets..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-[12px] text-white placeholder:text-white/45 outline-none focus:border-emerald-300"
                />
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['All', 'Productivity', 'Tools', 'Widgets', 'Media', 'Custom'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold transition-colors ${
                      category === cat
                        ? 'bg-white text-slate-950'
                        : 'bg-white/8 text-white/70 hover:bg-white/15'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Catalog Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll p-5">
              {filteredCatalog.length === 0 ? (
                <div className="rounded-2xl bg-white/[0.06] border border-white/12 p-8 text-center text-[12.5px] text-white/60">
                  {tab === 'installed'
                    ? 'No plugins installed yet. Switch to Discover or add a custom HTTPS URL.'
                    : 'No matching apps or widgets found.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredCatalog.map((item) => {
                    const rec = installedMap.get(item.id);
                    const hasUpdate = Boolean(rec && rec.installedVersion !== item.latestVersion);
                    const showSandbox = sandboxEditId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-white/[0.07] border border-white/14 p-3.5 flex flex-col gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className="w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center text-[18px] font-bold text-slate-950 shadow-md"
                            style={{ backgroundColor: item.accent }}
                          >
                            {item.iconGlyph}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[13px] font-bold truncate">{item.name}</span>
                              <span className="text-[10px] font-mono text-white/50 shrink-0">
                                v{rec ? rec.installedVersion : item.latestVersion}
                              </span>
                            </div>
                            <div className="text-[10.5px] text-emerald-300/90 font-medium">
                              {item.category}{item.isWidget ? ' · Widget' : ''} · {item.author}
                            </div>
                            <p className="text-[11px] text-white/65 leading-snug mt-1">
                              {item.description}
                            </p>
                          </div>
                        </div>

                        {rec && showSandbox && (
                          <div className="rounded-xl bg-black/30 border border-white/12 p-2.5 space-y-1.5 text-[10.5px]">
                            <div className="flex items-center gap-1.5 font-semibold text-emerald-200">
                              <Shield className="w-3 h-3" />
                              <span>Sandbox Permissions</span>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              {(
                                [
                                  ['allowScripts', 'Run Scripts'],
                                  ['allowSameOrigin', 'Same Origin'],
                                  ['allowForms', 'Submit Forms'],
                                  ['allowPopups', 'Open Popups'],
                                ] as Array<[keyof PluginSandboxPerms, string]>
                              ).map(([key, label]) => (
                                <label
                                  key={key}
                                  className="flex items-center gap-1.5 text-white/80 cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={rec.sandbox[key]}
                                    onChange={() => toggleSandboxPerm(item.id, key)}
                                    className="accent-emerald-400"
                                  />
                                  <span>{label}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-1 mt-auto">
                          {!rec ? (
                            <button
                              type="button"
                              onClick={() => installPlugin(item)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-[11px] flex items-center gap-1.5"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Install</span>
                            </button>
                          ) : (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveLaunch({ item, sandbox: rec.sandbox })
                                }
                                className="px-3 py-1.5 rounded-xl bg-white text-slate-950 font-bold text-[11px] flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Launch</span>
                              </button>
                              {hasUpdate && (
                                <button
                                  type="button"
                                  onClick={() => updatePlugin(item)}
                                  className="px-2.5 py-1.5 rounded-xl bg-sky-400/25 hover:bg-sky-400/40 text-sky-100 text-[10.5px] font-semibold flex items-center gap-1"
                                >
                                  <RefreshCw className="w-3 h-3" />
                                  <span>Update</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setSandboxEditId(showSandbox ? null : item.id)}
                                className={`px-2.5 py-1.5 rounded-xl text-[10.5px] font-semibold flex items-center gap-1 ${
                                  showSandbox
                                    ? 'bg-emerald-400/25 text-emerald-100'
                                    : 'bg-white/10 hover:bg-white/18 text-white/80'
                                }`}
                              >
                                <Shield className="w-3 h-3" />
                                <span>Sandbox</span>
                              </button>
                            </div>
                          )}
                          {rec && (
                            <button
                              type="button"
                              onClick={() => uninstallPlugin(item)}
                              title="Uninstall"
                              className="p-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-200"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
        )}
      </div>
    </div>
  );
};
