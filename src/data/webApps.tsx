import React from 'react';

export type WebAppCategory = 'education' | 'messaging' | 'google';

export interface WebAppEntry {
  id: string;
  name: string;
  shortName: string;
  url: string;
  domain: string;
  category: WebAppCategory;
  uploadedIconPath?: string;
  /** Applied to uploaded asset thumbnails that carry a dark/white outer padding */
  imageScaleClass?: string;
  accentHex: string;
}

export const WEB_APP_CATALOG: WebAppEntry[] = [
  // Local & Education Portals
  {
    id: 'ap-lk',
    name: 'ap.lk',
    shortName: 'ap.lk',
    url: 'https://ap.lk',
    domain: 'ap.lk',
    category: 'education',
    accentHex: '#0284c7',
  },
  {
    id: 'echem-lk',
    name: 'echem.lk',
    shortName: 'echem.lk',
    url: 'https://echem.lk',
    domain: 'echem.lk',
    category: 'education',
    accentHex: '#059669',
  },
  {
    id: 'dmeducation-lk',
    name: 'dmeducation.lk',
    shortName: 'dmedu',
    url: 'https://dmeducation.lk',
    domain: 'dmeducation.lk',
    category: 'education',
    accentHex: '#4f46e5',
  },

  // Messaging & Calls
  {
    id: 'whatsapp-web',
    name: 'WhatsApp Web',
    shortName: 'WhatsApp',
    url: 'https://web.whatsapp.com',
    domain: 'web.whatsapp.com',
    category: 'messaging',
    uploadedIconPath: '/assets/aistudio/images__5__5b0d8533.jpeg',
    imageScaleClass: 'scale-[1.22]',
    accentHex: '#25D366',
  },
  {
    id: 'telegram-web',
    name: 'Telegram Web',
    shortName: 'Telegram',
    url: 'https://web.telegram.org',
    domain: 'web.telegram.org',
    category: 'messaging',
    accentHex: '#26A5E4',
  },
  {
    id: 'zoom-web',
    name: 'Zoom Web Client',
    shortName: 'Zoom',
    url: 'https://app.zoom.us/wc',
    domain: 'app.zoom.us/wc',
    category: 'messaging',
    uploadedIconPath: '/assets/aistudio/download_5c0c12be.jpeg',
    imageScaleClass: 'scale-[1.03]',
    accentHex: '#0B5CFF',
  },
  {
    id: 'zoom-join',
    name: 'Zoom Join Meeting',
    shortName: 'Zoom Join',
    url: 'https://zoom.us/join',
    domain: 'zoom.us/join',
    category: 'messaging',
    uploadedIconPath: '/assets/aistudio/download_5c0c12be.jpeg',
    imageScaleClass: 'scale-[1.03]',
    accentHex: '#0E72ED',
  },

  // Google & Account Services
  {
    id: 'google-search',
    name: 'Google Search',
    shortName: 'Google',
    url: 'https://www.google.com',
    domain: 'google.com',
    category: 'google',
    accentHex: '#4285F4',
  },
  {
    id: 'gemini',
    name: 'Gemini',
    shortName: 'Gemini',
    url: 'https://gemini.google.com',
    domain: 'gemini.google.com',
    category: 'google',
    uploadedIconPath: '/assets/aistudio/download__1__e22de466.jpeg',
    imageScaleClass: 'scale-[1.32]',
    accentHex: '#4285F4',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    shortName: 'YouTube',
    url: 'https://www.youtube.com',
    domain: 'youtube.com',
    category: 'google',
    uploadedIconPath: '/assets/aistudio/download__1__ad7c3306.png',
    imageScaleClass: 'scale-[1.15]',
    accentHex: '#FF0000',
  },
  {
    id: 'gmail',
    name: 'Gmail',
    shortName: 'Gmail',
    url: 'https://mail.google.com',
    domain: 'mail.google.com',
    category: 'google',
    accentHex: '#EA4335',
  },
  {
    id: 'google-drive',
    name: 'Google Drive',
    shortName: 'Drive',
    url: 'https://drive.google.com',
    domain: 'drive.google.com',
    category: 'google',
    accentHex: '#0F9D58',
  },
  {
    id: 'google-docs',
    name: 'Google Docs',
    shortName: 'Docs',
    url: 'https://docs.google.com',
    domain: 'docs.google.com',
    category: 'google',
    accentHex: '#4285F4',
  },
  {
    id: 'google-sheets',
    name: 'Google Sheets',
    shortName: 'Sheets',
    url: 'https://sheets.google.com',
    domain: 'sheets.google.com',
    category: 'google',
    accentHex: '#0F9D58',
  },
  {
    id: 'google-calendar',
    name: 'Google Calendar',
    shortName: 'Calendar',
    url: 'https://calendar.google.com',
    domain: 'calendar.google.com',
    category: 'google',
    accentHex: '#4285F4',
  },
  {
    id: 'google-meet',
    name: 'Google Meet',
    shortName: 'Meet',
    url: 'https://meet.google.com',
    domain: 'meet.google.com',
    category: 'google',
    accentHex: '#00897B',
  },
  {
    id: 'google-signin',
    name: 'Google Sign-In',
    shortName: 'Sign-In',
    url: 'https://accounts.google.com',
    domain: 'accounts.google.com',
    category: 'google',
    accentHex: '#1A73E8',
  },
  {
    id: 'google-account',
    name: 'Google Account',
    shortName: 'Account',
    url: 'https://myaccount.google.com',
    domain: 'myaccount.google.com',
    category: 'google',
    accentHex: '#1A73E8',
  },
];

export const PINNED_WEB_APPS_KEY = 'catalyst_pinned_webapps_v1';
export const CUSTOM_WEBAPP_ICONS_KEY = 'catalyst_custom_webapp_icons_v1';

export const DEFAULT_PINNED_WEB_APP_IDS: string[] = [
  'ap-lk',
  'echem-lk',
  'dmeducation-lk',
  'whatsapp-web',
  'zoom-web',
  'youtube',
  'gmail',
];

export function loadPinnedWebAppIds(): string[] {
  try {
    const raw = localStorage.getItem(PINNED_WEB_APPS_KEY);
    if (!raw) return DEFAULT_PINNED_WEB_APP_IDS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_PINNED_WEB_APP_IDS;
    const valid = new Set(WEB_APP_CATALOG.map((w) => w.id));
    return parsed.filter((id): id is string => typeof id === 'string' && valid.has(id));
  } catch {
    return DEFAULT_PINNED_WEB_APP_IDS;
  }
}

export function savePinnedWebAppIds(ids: string[]): void {
  try {
    localStorage.setItem(PINNED_WEB_APPS_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage quota errors
  }
}

export function loadCustomWebAppIcons(): Record<string, string> {
  try {
    const raw = localStorage.getItem(CUSTOM_WEBAPP_ICONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && v.startsWith('data:image/')) {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveCustomWebAppIcons(map: Record<string, string>): void {
  try {
    localStorage.setItem(CUSTOM_WEBAPP_ICONS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function resizeCustomWebAppIconFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Empty image data'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format'));
      img.onload = () => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.clearRect(0, 0, size, size);
        const minDim = Math.min(img.width || size, img.height || size);
        const sx = ((img.width || size) - minDim) / 2;
        const sy = ((img.height || size) - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        resolve(canvas.toDataURL('image/png', 0.92));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function normalizeExternalUrl(rawUrl: string, enforceHttps = false): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return 'https://www.google.com';
  if (/^https?:\/\//i.test(trimmed)) {
    return enforceHttps ? trimmed.replace(/^http:\/\//i, 'https://') : trimmed;
  }
  return `https://${trimmed}`;
}

export function openExternalTab(
  rawUrl: string,
  options?: { enforceHttps?: boolean }
): string {
  const finalUrl = normalizeExternalUrl(rawUrl, options?.enforceHttps);
  const anchor = document.createElement('a');
  anchor.href = finalUrl;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return finalUrl;
}

export function buildGoogleSearchUrl(query: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(query.trim())}`;
}

export type ParsedBarInput =
  | { kind: 'google'; query: string; url: string }
  | { kind: 'url'; query: string; url: string }
  | { kind: 'ai'; query: string };

const DOMAIN_LIKE_RE =
  /^(https?:\/\/)?(localhost(:\d+)?|([a-z0-9-]+\.)+[a-z]{2,})(\/[^\s]*)?$/i;

export function parseSearchOrUrlInput(
  raw: string,
  enforceHttps = false
): ParsedBarInput {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { kind: 'ai', query: '' };
  }

  // Backtick ` triggers direct Google Search redirect
  if (trimmed.includes('`')) {
    const clean = trimmed.replace(/`/g, '').trim();
    const targetQuery = clean || 'Google';
    return {
      kind: 'google',
      query: targetQuery,
      url: buildGoogleSearchUrl(targetQuery),
    };
  }

  // Direct domain or URL detection (e.g. ap.lk, echem.lk, https://mail.google.com)
  if (!trimmed.includes(' ') && DOMAIN_LIKE_RE.test(trimmed)) {
    return {
      kind: 'url',
      query: trimmed,
      url: normalizeExternalUrl(trimmed, enforceHttps),
    };
  }

  return { kind: 'ai', query: trimmed };
}

export function WebAppGlyph({
  app,
  customIconUrl,
  sizeClass = 'w-8 h-8',
}: {
  app: WebAppEntry;
  customIconUrl?: string;
  sizeClass?: string;
}) {
  const imgSrc = customIconUrl || app.uploadedIconPath;

  if (imgSrc) {
    return (
      <div
        className={`${sizeClass} relative rounded-xl overflow-hidden bg-white shadow-sm flex items-center justify-center shrink-0`}
      >
        <img
          src={imgSrc}
          alt={app.name}
          loading="eager"
          decoding="sync"
          className={`w-full h-full object-cover ${customIconUrl ? '' : app.imageScaleClass ?? ''}`}
        />
        {app.id === 'zoom-join' && !customIconUrl && (
          <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-white/95 text-[#0B5CFF] text-[7px] font-bold leading-tight shadow-xs">
            JOIN
          </span>
        )}
      </div>
    );
  }

  // Crisp brand-accurate SVGs for non-image apps
  switch (app.id) {
    case 'ap-lk':
      return (
        <div
          className={`${sizeClass} rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-white shadow-sm shrink-0`}
        >
          <span className="text-[11px] font-extrabold tracking-tight leading-none">ap</span>
        </div>
      );
    case 'echem-lk':
      return (
        <div
          className={`${sizeClass} rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white shadow-sm shrink-0`}
        >
          <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 3h6m-4 0v5.5L6.2 17.6A2 2 0 008 20.5h8a2 2 0 001.8-2.9L13 8.5V3" />
            <path strokeLinecap="round" d="M7.5 15h9" />
          </svg>
        </div>
      );
    case 'dmeducation-lk':
      return (
        <div
          className={`${sizeClass} rounded-xl bg-gradient-to-br from-indigo-500 to-violet-700 flex items-center justify-center text-white shadow-sm shrink-0`}
        >
          <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4L3 9l9 5 9-5-9-5z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M7 11.5v4.5c0 1.7 2.2 3 5 3s5-1.3 5-3v-4.5" />
          </svg>
        </div>
      );
    case 'telegram-web':
      return (
        <div
          className={`${sizeClass} rounded-xl bg-gradient-to-b from-[#37AEE2] to-[#1E96C8] flex items-center justify-center shadow-sm shrink-0`}
        >
          <svg viewBox="0 0 24 24" className="w-[62%] h-[62%] text-white -ml-0.5" fill="currentColor">
            <path d="M21.2 4.4L2.9 11.5c-1.2.5-1.2 1.2-.2 1.5l4.7 1.5 10.9-6.9c.5-.3 1-.1.6.2l-8.8 8-.3 4.8c.5 0 .7-.2 1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.5-1.6z" />
          </svg>
        </div>
      );
    case 'google-search':
      return (
        <div
          className={`${sizeClass} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shadow-sm shrink-0`}
        >
          <svg viewBox="0 0 24 24" className="w-[65%] h-[65%]">
            <path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5c-.2 1.3-1 2.4-2.1 3.1v2.6h3.4c2-1.8 3-4.6 3-7.6z" />
            <path fill="#34A853" d="M12 22c2.8 0 5.1-.9 6.8-2.5l-3.4-2.6c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.8v2.7C4.5 19.7 8 22 12 22z" />
            <path fill="#FBBC05" d="M6.3 13.7c-.2-.6-.3-1.1-.3-1.7s.1-1.2.3-1.7V7.6H2.8C2.1 9 1.7 10.4 1.7 12s.4 3 1.1 4.4l3.5-2.7z" />
            <path fill="#EA4335" d="M12 6.1c1.5 0 2.9.5 3.9 1.5l2.9-2.9C17.1 3 14.8 2 12 2 8 2 4.5 4.3 2.8 7.6l3.5 2.7c.8-2.4 3.1-4.2 5.7-4.2z" />
          </svg>
        </div>
      );
    case 'gmail':
      return (
        <div
          className={`${sizeClass} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shadow-sm shrink-0`}
        >
          <svg viewBox="0 0 24 24" className="w-[70%] h-[70%]">
            <path fill="#4285F4" d="M3 18.5V8.3l4.2 3.2V19H4.5A1.5 1.5 0 013 17.5z" />
            <path fill="#34A853" d="M21 18.5V8.3l-4.2 3.2V19h2.7a1.5 1.5 0 001.5-1.5z" />
            <path fill="#FBBC05" d="M16.8 11.5V6.6l3.2-2.4A1.5 1.5 0 0121 5.6v2.7l-4.2 3.2z" />
            <path fill="#EA4335" d="M7.2 11.5L12 15.1l4.8-3.6V6.6L12 10.2 7.2 6.6v4.9z" />
            <path fill="#C5221F" d="M3 8.3V5.6a1.5 1.5 0 012.4-1.2l1.8 1.4v5.7L3 8.3z" />
          </svg>
        </div>
      );
    case 'google-drive':
      return (
        <div
          className={`${sizeClass} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shadow-sm shrink-0`}
        >
          <svg viewBox="0 0 24 24" className="w-[70%] h-[70%]">
            <path fill="#0066DA" d="M4.2 16l2.4 4.1h10.8l2.4-4.1H4.2z" />
            <path fill="#00AC47" d="M9.6 4.2L2.4 16.5l2.3 3.6 7.2-12.3-2.3-3.6z" />
            <path fill="#EA4335" d="M14.4 4.2H9.6l6.9 11.8h4.8L14.4 4.2z" />
            <path fill="#FFBA00" d="M14.4 4.2h-4.8l2.4 4.1 2.4-4.1z" />
          </svg>
        </div>
      );
    case 'google-docs':
      return (
        <div
          className={`${sizeClass} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shadow-sm shrink-0`}
        >
          <svg viewBox="0 0 24 24" className="w-[68%] h-[68%]">
            <path fill="#4285F4" d="M14.5 2H6.5A1.5 1.5 0 005 3.5v17A1.5 1.5 0 006.5 22h11a1.5 1.5 0 001.5-1.5V6.5L14.5 2z" />
            <path fill="#A1C2FA" d="M14.5 2v4.5H19L14.5 2z" />
            <path fill="#FFFFFF" d="M8 11h8v1.4H8V11zm0 3h8v1.4H8V14zm0 3h5.5v1.4H8V17z" />
          </svg>
        </div>
      );
    case 'google-sheets':
      return (
        <div
          className={`${sizeClass} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shadow-sm shrink-0`}
        >
          <svg viewBox="0 0 24 24" className="w-[68%] h-[68%]">
            <path fill="#0F9D58" d="M14.5 2H6.5A1.5 1.5 0 005 3.5v17A1.5 1.5 0 006.5 22h11a1.5 1.5 0 001.5-1.5V6.5L14.5 2z" />
            <path fill="#87CEAC" d="M14.5 2v4.5H19L14.5 2z" />
            <path fill="#FFFFFF" d="M7.5 11.5h9v6.5h-9v-6.5zm1.3 1.2v1.6h2.6v-1.6H8.8zm3.8 0v1.6h2.6v-1.6h-2.6zm-3.8 2.6v1.5h2.6v-1.5H8.8zm3.8 0v1.5h2.6v-1.5h-2.6z" />
          </svg>
        </div>
      );
    case 'google-calendar':
      return (
        <div
          className={`${sizeClass} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shadow-sm shrink-0`}
        >
          <svg viewBox="0 0 24 24" className="w-[70%] h-[70%]">
            <path fill="#4285F4" d="M5 4h11v4H5z" />
            <path fill="#1967D2" d="M16 4h3a1 1 0 011 1v3h-4V4z" />
            <path fill="#34A853" d="M16 16h4l-4 4v-4z" />
            <path fill="#FBBC04" d="M16 8h4v8h-4z" />
            <path fill="#EA4335" d="M4 16h12v4H5a1 1 0 01-1-1v-3z" />
            <rect x="4" y="8" width="12" height="8" fill="#FFFFFF" />
            <text x="10" y="14.5" textAnchor="middle" fill="#1967D2" fontSize="6.5" fontWeight="700" fontFamily="sans-serif">31</text>
          </svg>
        </div>
      );
    case 'google-meet':
      return (
        <div
          className={`${sizeClass} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shadow-sm shrink-0`}
        >
          <svg viewBox="0 0 24 24" className="w-[70%] h-[70%]">
            <path fill="#00832D" d="M14.5 11.2L19.5 7.2v9.6l-5-4z" />
            <path fill="#0066DA" d="M4.5 16.2h5.2v3.3H5.8A1.3 1.3 0 014.5 18.2v-2z" />
            <path fill="#EA4335" d="M4.5 7.8v2.7h5.2V4.5H7.8L4.5 7.8z" />
            <path fill="#FFBA00" d="M4.5 10.5h5.2v5.7H4.5z" />
            <path fill="#00AC47" d="M9.7 4.5h5.3a1.3 1.3 0 011.3 1.3v12.4a1.3 1.3 0 01-1.3 1.3H9.7v-3.3h4.1V7.8H9.7V4.5z" />
          </svg>
        </div>
      );
    case 'google-signin':
      return (
        <div
          className={`${sizeClass} rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-sm shrink-0`}
        >
          <svg viewBox="0 0 24 24" className="w-[60%] h-[60%]" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3" />
          </svg>
        </div>
      );
    case 'google-account':
      return (
        <div
          className={`${sizeClass} rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shadow-sm shrink-0`}
        >
          <svg viewBox="0 0 24 24" className="w-[68%] h-[68%]">
            <circle cx="12" cy="12" r="9.5" fill="none" stroke="#4285F4" strokeWidth="2" />
            <circle cx="12" cy="9.5" r="3" fill="#1A73E8" />
            <path fill="#34A853" d="M6.8 18c1.1-2.2 3-3.4 5.2-3.4s4.1 1.2 5.2 3.4a9.2 9.2 0 01-10.4 0z" />
          </svg>
        </div>
      );
    default:
      return (
        <div
          className={`${sizeClass} rounded-xl bg-slate-700 flex items-center justify-center text-white text-xs font-bold shrink-0`}
        >
          {app.shortName.slice(0, 2).toUpperCase()}
        </div>
      );
  }
}

export interface CustomStartApp {
  id: string;
  name: string;
  url: string;
  iconUrl: string;
  fallbackIconUrl?: string;
  createdAt: number;
}

const CUSTOM_START_APPS_KEY = 'catalyst_custom_start_apps_v1';

export function normalizeAppUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function extractHostnameFromUrl(raw: string): string {
  const normalized = normalizeAppUrl(raw);
  if (!normalized) return '';
  try {
    return new URL(normalized).hostname.replace(/^www\./i, '');
  } catch {
    return normalized.replace(/^https?:\/\//i, '').split('/')[0] || '';
  }
}

export function resolveWebsiteFaviconUrl(rawUrl: string): string {
  const host = extractHostnameFromUrl(rawUrl);
  if (!host) return '';
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
}

export function resolveWebsiteFaviconFallback(rawUrl: string): string {
  const host = extractHostnameFromUrl(rawUrl);
  if (!host) return '';
  return `https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`;
}

export function loadCustomStartApps(): CustomStartApp[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_START_APPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CustomStartApp[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomStartApps(apps: CustomStartApp[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_START_APPS_KEY, JSON.stringify(apps));
  } catch {
    // ignore storage quota errors
  }
}

