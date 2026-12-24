export type KioskCategoryId =
  | 'display'
  | 'navigation'
  | 'input'
  | 'hardware'
  | 'storage'
  | 'apps'
  | 'privacy'
  | 'power'
  | 'chrome'
  | 'diagnostics';

export interface KioskOptionMeta {
  id: string;
  number: number;
  category: KioskCategoryId;
  label: string;
  description: string;
  defaultEnabled: boolean;
}

export const KIOSK_CATEGORIES: { id: KioskCategoryId; label: string }[] = [
  { id: 'display', label: 'Display & Viewport' },
  { id: 'navigation', label: 'Navigation & Browser Lock' },
  { id: 'input', label: 'Input & Shortcut Guard' },
  { id: 'hardware', label: 'Wi-Fi, Bluetooth & Hardware' },
  { id: 'storage', label: 'Device Files & Storage' },
  { id: 'apps', label: 'Web Apps & Launcher' },
  { id: 'privacy', label: 'Privacy & Session Hygiene' },
  { id: 'power', label: 'Power, Wake & Idle' },
  { id: 'chrome', label: 'Top Bar, Dock & System UI' },
  { id: 'diagnostics', label: 'Audit & Compliance' },
];

const RAW_KIOSK_SPECS: Array<[KioskCategoryId, string, string, boolean]> = [
  // 1-10: Display & Viewport
  ['display', 'Auto-Enter Fullscreen on Kiosk Start', 'Requests browser fullscreen automatically when Kiosk Mode activates.', true],
  ['display', 'Auto-Reenter Fullscreen on Escape', 'Prompts/restores fullscreen presentation when viewport exits fullscreen.', true],
  ['display', 'Lock Desktop Wallpaper Rotation', 'Prevents accidental wallpaper swaps during active kiosk sessions.', true],
  ['display', 'Disable Desktop Icon Dragging', 'Keeps desktop widgets and quick tiles locked to fixed coordinates.', true],
  ['display', 'Force High-Contrast Glass Borders', 'Increases bezel crispness on bright public displays.', false],
  ['display', 'Auto-Maximize New App Windows', 'Opens Catalyst OS windows expanded to fill the safe desktop.', true],
  ['display', 'Prevent Picture-in-Picture Floating', 'Keeps video streams anchored inside their assigned window.', false],
  ['display', 'Disable Print Screen Visual Flash', 'Suppresses visual capture animations on public terminals.', false],
  ['display', 'Lock Orientation Prompt Guard', 'Maintains horizontal workstation aspect behavior on tablets.', true],
  ['display', 'Hide Scrollbars in Kiosk Panels', 'Presents clean edge-to-edge scrolling surfaces without scrollbar chrome.', false],

  // 11-20: Navigation & Browser Lock
  ['navigation', 'Enforce HTTPS Upgrade on Typed URLs', 'Automatically upgrades plain http:// addresses entered in the bar to https://.', true],
  ['navigation', 'Always Open External Sites in New Tab', 'Ensures Start Menu and Search links open via safe top-level browser tabs.', true],
  ['navigation', 'Block Unapproved Popups', 'Prevents background scripts from spawning unrequested tab chains.', true],
  ['navigation', 'Allow Backtick (`) Instant Google Search', 'Lets operators press ` after a query to jump straight to Google Search.', true],
  ['navigation', 'Allow Direct Domain Entry in Search Bar', 'Recognizes bare domains like ap.lk or echem.lk and opens them directly.', true],
  ['navigation', 'Allow Local .lk Education Portals', 'Keeps ap.lk, echem.lk, and dmeducation.lk unrestricted in kiosk sessions.', true],
  ['navigation', 'Allow Google Workspace Auth Redirects', 'Permits accounts.google.com and myaccount.google.com sign-in tabs.', true],
  ['navigation', 'Allow Messaging Clients (WhatsApp / Telegram / Zoom)', 'Permits communication web apps to launch in new browser tabs.', true],
  ['navigation', 'Warn Before Navigating Away From OS Shell', 'Requests confirmation before closing or unloading the main Catalyst OS tab.', true],
  ['navigation', 'Strip Tracking Query Parameters on Launch', 'Cleans utm_ and fbclid tracking tokens before opening external sites.', false],

  // 21-30: Input & Shortcut Guard
  ['input', 'Disable Right-Click Context Menu', 'Prevents browser context inspection on the desktop canvas in Kiosk Mode.', true],
  ['input', 'Disable Accidental Text Selection', 'Locks non-input text selection across OS chrome and widget labels.', true],
  ['input', 'Intercept Ctrl+S Page Save', 'Stops visitors from triggering raw HTML Save-As dialogs.', true],
  ['input', 'Intercept Ctrl+P Print Dialog', 'Prevents unintended printer queue spam on unattended terminals.', false],
  ['input', 'Intercept Ctrl+U View Source', 'Hides raw document source shortcuts while Kiosk Mode is locked.', true],
  ['input', 'Touch-Friendly Hit Target Padding', 'Expands clickable bounds on taskbar and control tiles for touchscreens.', true],
  ['input', 'Double-Click Lock Guard on Dock Icons', 'Prevents rapid duplicate launches from hesitant taps.', false],
  ['input', 'Suppress Drag-and-Drop File Overlay', 'Avoids unintended file drop navigation on the desktop surface.', true],
  ['input', 'Enable On-Screen Quick Action Focus Ring', 'Shows clear keyboard navigation outlines for accessibility.', false],
  ['input', 'Lock Audio Output Mute Against Accidental Keys', 'Ignores hardware/browser mute toggles when kiosk audio is pinned.', false],

  // 31-40: Wi-Fi, Bluetooth & Hardware
  ['hardware', 'Enable System Wi-Fi Control Permission', 'Allows Catalyst OS and approved tools to monitor & manage network state.', true],
  ['hardware', 'Enable System Bluetooth Device Control', 'Grants Web Bluetooth discovery and peripheral pairing permission.', true],
  ['hardware', 'Monitor Live Network Downlink & RTT', 'Reads real navigator.connection bandwidth and latency metrics.', true],
  ['hardware', 'Auto-Reconnect Offline Alert Banner', 'Displays live network drop notice immediately when connectivity falls.', true],
  ['hardware', 'Allow USB Device Access (WebUSB)', 'Enables kiosk peripherals such as badge readers and lab sensors.', false],
  ['hardware', 'Allow Serial Port Hardware (WebSerial)', 'Grants COM/USB-serial bridges for barcode scanners and hardware.', false],
  ['hardware', 'Allow HID Controllers (WebHID)', 'Enables custom kiosk keypads and human-interface hardware.', false],
  ['hardware', 'Allow WebMIDI Instrument Access', 'Permits connected MIDI controllers in music/classroom setups.', false],
  ['hardware', 'Allow Camera & Microphone Conferencing', 'Permits Meet/Zoom media device enumeration when approved.', true],
  ['hardware', 'Allow Geolocation Terminal Pinning', 'Shares device coordinates for location-aware campus dashboards.', false],

  // 41-50: Device Files & Storage
  ['storage', 'Enable Device Directory Picker Access', 'Grants showDirectoryPicker so sites/apps can open device folders.', true],
  ['storage', 'Enable Device File Picker Access', 'Grants showOpenFilePicker for uploading/editing local documents.', true],
  ['storage', 'Request Persistent Browser Storage', 'Calls navigator.storage.persist() to protect offline data from eviction.', true],
  ['storage', 'Measure Live Storage Quota Usage', 'Tracks real navigator.storage.estimate() usage across sessions.', true],
  ['storage', 'Allow Local Custom App Icon Uploads', 'Lets kiosk admins replace web app icons from device storage.', true],
  ['storage', 'Allow Wallpaper Image Upload From Files', 'Permits picking custom PNG/JPEG wallpapers from device folders.', true],
  ['storage', 'Allow Kiosk Config JSON Export', 'Enables downloading all 100 kiosk settings as a backup file.', true],
  ['storage', 'Allow Kiosk Config JSON Import', 'Lets admins restore standardized 100-option profiles across terminals.', true],
  ['storage', 'Preserve Pinned Taskbar Web Apps Across Reloads', 'Saves taskbar web app pins in persistent local storage.', true],
  ['storage', 'Auto-Prune Expired Notification History', 'Caps stored desktop notification logs to keep storage lean.', true],

  // 51-60: Web Apps & Launcher
  ['apps', 'Pin Selected Web Apps to Center Taskbar', 'Displays user-pinned web apps right in the centered middle dock.', true],
  ['apps', 'Show Education Portals in Start Menu', 'Includes ap.lk, echem.lk, and dmeducation.lk in the app launcher.', true],
  ['apps', 'Show Messaging Suite in Start Menu', 'Includes WhatsApp Web, Telegram Web, and Zoom clients.', true],
  ['apps', 'Show Google Workspace Suite in Start Menu', 'Includes Google Search, Sign-In, Account, Gmail, Drive, Docs, Sheets, Calendar, Meet.', true],
  ['apps', 'Allow User Pin / Unpin From Start Menu', 'Permits toggling taskbar pins directly from Start Menu app cards.', true],
  ['apps', 'Keep Taskbar Icons Vertically Centered', 'Renders dock icons in normal middle alignment without upward jump.', true],
  ['apps', 'Show Domain Labels on Search Results', 'Displays exact destination domains (e.g. mail.google.com) in Start Menu.', true],
  ['apps', 'Preload Uploaded Web App Icons Eagerly', 'Decodes local WhatsApp, Zoom, YouTube, and Gemini icons with zero lag.', true],
  ['apps', 'Launch Start Menu URLs Without Closing Session', 'Keeps Start Menu state intact after launching external browser tabs.', true],
  ['apps', 'Allow Right-Click Unpin on Taskbar Web Apps', 'Lets users quickly unpin a taskbar web app with a context click.', true],

  // 61-70: Privacy & Session Hygiene
  ['privacy', 'Mask Account Email in Top Bar', 'Obscures signed-in user email address on shared kiosk screens.', true],
  ['privacy', 'Hide System Power Telemetry in Lock Screen', 'Keeps lockscreen clean without battery or screen-time readouts.', true],
  ['privacy', 'Require Glass Lockscreen PIN on Resume', 'Locks workspace behind PIN before exposing user files or apps.', false],
  ['privacy', 'Clear Assistant Search Input After Launch', 'Clears typed URLs/queries from the search bar right after launch.', true],
  ['privacy', 'Prevent Clipboard Auto-Read Without Gesture', 'Requires explicit click before reading system clipboard contents.', true],
  ['privacy', 'Suppress Third-Party Analytics Beacons', 'Avoids storing cross-session behavioral telemetry.', true],
  ['privacy', 'Sanitize Notification Toast Previews', 'Hides sensitive message body snippets on public kiosks.', false],
  ['privacy', 'Auto-Close Popovers on Outside Click', 'Dismisses Control Center and Start Menu when clicking away.', true],
  ['privacy', 'Reset Window Positions on Session End', 'Restores clean desktop layout when ending a kiosk session.', false],
  ['privacy', 'Require Admin Confirmation to Reset All Settings', 'Protects system configuration from accidental single-click wipes.', true],

  // 71-80: Power, Wake & Idle
  ['power', 'Acquire Screen Wake Lock in Kiosk Mode', 'Uses navigator.wakeLock to keep kiosk screens awake continuously.', true],
  ['power', 'Enable Precious Screen Saver on Idle', 'Launches the blurred-background Precious Screen Saver when idle.', true],
  ['power', 'Dim Wallpaper Brightness Under Idle Saver', 'Reduces glare smoothly when the screen saver engages.', true],
  ['power', 'Pause Particle Snow Effects When Hidden', 'Conserves GPU/CPU cycles automatically when tab is backgrounded.', true],
  ['power', 'Enable Ambient Charging Animation on Power Plug', 'Plays selected charging visuals when charger status activates.', false],
  ['power', 'Mute Notification Chimes in Quiet Hours', 'Respects silent mode toggle inside Control Center.', false],
  ['power', 'Auto-Release Wake Lock on Kiosk Exit', 'Releases screen wake lock cleanly as soon as Kiosk Mode turns off.', true],
  ['power', 'Throttle Background Canvas FPS on Battery', 'Balances visual fluidity on unplugged kiosk tablets.', false],
  ['power', 'Resume Fullscreen Wake After Visibility Return', 'Re-acquires wake lock automatically when returning to the OS tab.', true],
  ['power', 'Disable Automatic Idle Lock While Fullscreen Video Plays', 'Keeps classroom lectures from locking mid-stream.', true],

  // 81-90: Top Bar, Dock & System UI
  ['chrome', 'Lock Dock & Top Bar Customization', 'Prevents guests from hiding or relocating the taskbar in Kiosk Mode.', false],
  ['chrome', 'Hide Top Bar Search Button When Desk Search Active', 'Avoids duplicate search triggers when desktop search bar is visible.', false],
  ['chrome', 'Show Active Kiosk Indicator in Control Center', 'Displays Kiosk state inside Control Center quick actions.', true],
  ['chrome', 'Allow Liquid Glass Mode Switching', 'Lets users apply built-in Glass OS Setting Modes from Settings & Control Center.', true],
  ['chrome', 'Enable Transparent Fullscreen Setting Panels', 'Uses blurred translucent glass panels across OS settings.', true],
  ['chrome', 'Keep Top Bar Clear & Minimal Under Search Bar', 'Ensures no clutter text sits beneath the desktop search bar.', true],
  ['chrome', 'Show Quick Permissions Grant in Settings', 'Exposes 1-click Wi-Fi, Bluetooth & Files permission grant control.', true],
  ['chrome', 'Allow Dock Magnification Toggle', 'Lets admins switch subtle dock scale independently of vertical shift.', true],
  ['chrome', 'Keep Dock Taskbar Icons Level (No Upward Lift)', 'Maintains normal horizontal alignment for all taskbar icons.', true],
  ['chrome', 'Show Live Network & Bluetooth Status in Control Center', 'Reflects real connection/permission status inside Control Center.', true],

  // 91-100: Audit & Compliance
  ['diagnostics', 'Run Real Hardware API Readiness Probe', 'Measures actual browser support for Bluetooth, Wi-Fi, Files & WakeLock.', true],
  ['diagnostics', 'Record Local Permission Grant Timestamps', 'Tracks when system permissions were last granted in this browser.', true],
  ['diagnostics', 'Validate Custom Uploaded App Icons Before Save', 'Verifies uploaded files are valid images and resizes to 128x128 PNG.', true],
  ['diagnostics', 'Verify Secure Context (HTTPS) for Hardware APIs', 'Reports whether window.isSecureContext permits Bluetooth & Files APIs.', true],
  ['diagnostics', 'Log Kiosk Policy Profile Changes Locally', 'Maintains lightweight count of active kiosk policies (x / 100).', true],
  ['diagnostics', 'Enforce Minimum 8-Char Admin Recovery Note', 'Supports classroom/lab terminal asset labeling.', false],
  ['diagnostics', 'Enable Single-Click Safe Kiosk Recovery', 'Allows pressing Escape 3 times or toggling off in Settings to exit Kiosk.', true],
  ['diagnostics', 'Verify External Links Use noopener noreferrer', 'Hardens all Start Menu and Taskbar web app launches against tabnabbing.', true],
  ['diagnostics', 'Report Real Storage Quota (MB) in Diagnostics', 'Uses navigator.storage.estimate() rather than synthetic numbers.', true],
  ['diagnostics', 'Allow Instant Reset to Recommended Kiosk Preset', 'Restores the curated balanced kiosk configuration across all 100 rules.', true],
];

export const KIOSK_OPTIONS: KioskOptionMeta[] = RAW_KIOSK_SPECS.map(
  ([category, label, description, defaultEnabled], index) => ({
    id: `kiosk_${String(index + 1).padStart(3, '0')}`,
    number: index + 1,
    category,
    label,
    description,
    defaultEnabled,
  })
);

export const DEFAULT_KIOSK_OPTIONS: Record<string, boolean> = Object.fromEntries(
  KIOSK_OPTIONS.map((opt) => [opt.id, opt.defaultEnabled])
);

export interface KioskState {
  enabled: boolean;
  options: Record<string, boolean>;
}

const KIOSK_STATE_STORAGE_KEY = 'catalyst_kiosk_state_v1';

export function loadKioskState(): KioskState {
  try {
    const raw = localStorage.getItem(KIOSK_STATE_STORAGE_KEY);
    if (!raw) {
      return { enabled: false, options: { ...DEFAULT_KIOSK_OPTIONS } };
    }
    const parsed = JSON.parse(raw);
    const merged: Record<string, boolean> = { ...DEFAULT_KIOSK_OPTIONS };
    if (parsed && typeof parsed.options === 'object' && parsed.options) {
      for (const opt of KIOSK_OPTIONS) {
        if (typeof parsed.options[opt.id] === 'boolean') {
          merged[opt.id] = parsed.options[opt.id];
        }
      }
    }
    return {
      enabled: Boolean(parsed?.enabled),
      options: merged,
    };
  } catch {
    return { enabled: false, options: { ...DEFAULT_KIOSK_OPTIONS } };
  }
}

export function saveKioskState(state: KioskState): void {
  try {
    localStorage.setItem(KIOSK_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

// Built-in Glass-based OS Setting Modes
export type GlassTintId = 'crystal' | 'sapphire' | 'mint' | 'violet' | 'obsidian';

export const GLASS_TINT_SWATCHES: Array<{
  id: GlassTintId;
  label: string;
  rgb: string;
  previewHex: string;
}> = [
  { id: 'crystal', label: 'Crystal', rgb: '255, 255, 255', previewHex: '#f8fafc' },
  { id: 'sapphire', label: 'Sapphire', rgb: '56, 189, 248', previewHex: '#38bdf8' },
  { id: 'mint', label: 'Emerald', rgb: '110, 231, 183', previewHex: '#6ee7b7' },
  { id: 'violet', label: 'Violet', rgb: '167, 139, 250', previewHex: '#a78bfa' },
  { id: 'obsidian', label: 'Smoked', rgb: '15, 23, 42', previewHex: '#1e293b' },
];

export interface GlassOsModePreset {
  id: string;
  name: string;
  tagline: string;
  swatchGradient: string;
  appearancePatch: {
    transparencyPct: number;
    dockTransparencyPct: number;
    blurPx: number;
    accentColor: string;
    glassTint?: GlassTintId;
    glassBorderPct?: number;
    glassSaturationPct?: number;
    glassRadiusPx?: number;
    glassSpecularShine?: boolean;
    glassHoverTilt?: boolean;
    glassHighContrast?: boolean;
  };
  statusBarPatch: {
    topBarSurface: 'blurred' | 'transparent';
    topBarOpacityPct: number;
    topBarBlurPx: number;
  };
}

export const GLASS_OS_MODES: GlassOsModePreset[] = [
  {
    id: 'tahoe-liquid',
    name: 'Tahoe Liquid Glass',
    tagline: 'Refractive frosted glass with vivid sapphire highlights',
    swatchGradient: 'from-sky-400/80 via-blue-500/70 to-indigo-600/80',
    appearancePatch: {
      transparencyPct: 78,
      dockTransparencyPct: 74,
      blurPx: 30,
      accentColor: '#0A84FF',
      glassTint: 'crystal',
      glassBorderPct: 28,
      glassSaturationPct: 155,
      glassRadiusPx: 28,
      glassSpecularShine: true,
      glassHoverTilt: true,
      glassHighContrast: false,
    },
    statusBarPatch: {
      topBarSurface: 'blurred',
      topBarOpacityPct: 24,
      topBarBlurPx: 26,
    },
  },
  {
    id: 'clear-crystal',
    name: 'Clear Crystal Glass',
    tagline: 'Ultra-transparent optical panes over wallpaper',
    swatchGradient: 'from-white/75 via-sky-200/60 to-cyan-400/70',
    appearancePatch: {
      transparencyPct: 28,
      dockTransparencyPct: 14,
      blurPx: 20,
      accentColor: '#38BDF8',
      glassTint: 'crystal',
      glassBorderPct: 22,
      glassSaturationPct: 135,
      glassRadiusPx: 26,
      glassSpecularShine: true,
      glassHoverTilt: true,
      glassHighContrast: false,
    },
    statusBarPatch: {
      topBarSurface: 'transparent',
      topBarOpacityPct: 0,
      topBarBlurPx: 14,
    },
  },
  {
    id: 'nava-acrylic',
    name: 'Nava Soft Acrylic',
    tagline: 'Milky pastel frosted surfaces with balanced depth',
    swatchGradient: 'from-indigo-200/80 via-violet-200/70 to-rose-200/80',
    appearancePatch: {
      transparencyPct: 68,
      dockTransparencyPct: 64,
      blurPx: 36,
      accentColor: '#6366F1',
      glassTint: 'violet',
      glassBorderPct: 32,
      glassSaturationPct: 165,
      glassRadiusPx: 30,
      glassSpecularShine: true,
      glassHoverTilt: true,
      glassHighContrast: false,
    },
    statusBarPatch: {
      topBarSurface: 'blurred',
      topBarOpacityPct: 32,
      topBarBlurPx: 30,
    },
  },
  {
    id: 'obsidian-smoked',
    name: 'Obsidian Smoked Glass',
    tagline: 'Low-glare tinted glass tuned for dark setups',
    swatchGradient: 'from-slate-800/90 via-zinc-900/90 to-sky-900/85',
    appearancePatch: {
      transparencyPct: 58,
      dockTransparencyPct: 52,
      blurPx: 32,
      accentColor: '#0EA5E9',
      glassTint: 'obsidian',
      glassBorderPct: 20,
      glassSaturationPct: 125,
      glassRadiusPx: 24,
      glassSpecularShine: true,
      glassHoverTilt: true,
      glassHighContrast: false,
    },
    statusBarPatch: {
      topBarSurface: 'blurred',
      topBarOpacityPct: 38,
      topBarBlurPx: 24,
    },
  },
  {
    id: 'minimal-hud',
    name: 'Minimal HUD Glass',
    tagline: 'Zero-chrome top bar with featherlight floating dock',
    swatchGradient: 'from-emerald-300/65 via-teal-400/60 to-sky-500/70',
    appearancePatch: {
      transparencyPct: 18,
      dockTransparencyPct: 10,
      blurPx: 16,
      accentColor: '#10B981',
      glassTint: 'mint',
      glassBorderPct: 18,
      glassSaturationPct: 145,
      glassRadiusPx: 24,
      glassSpecularShine: false,
      glassHoverTilt: false,
      glassHighContrast: false,
    },
    statusBarPatch: {
      topBarSurface: 'transparent',
      topBarOpacityPct: 0,
      topBarBlurPx: 12,
    },
  },
  {
    id: 'kiosk-legible',
    name: 'Kiosk Legible Glass',
    tagline: 'Crisp high-readability frosted glass for public screens',
    swatchGradient: 'from-blue-600/85 via-cyan-600/80 to-slate-800/85',
    appearancePatch: {
      transparencyPct: 86,
      dockTransparencyPct: 68,
      blurPx: 34,
      accentColor: '#2563EB',
      glassTint: 'sapphire',
      glassBorderPct: 36,
      glassSaturationPct: 150,
      glassRadiusPx: 22,
      glassSpecularShine: true,
      glassHoverTilt: false,
      glassHighContrast: true,
    },
    statusBarPatch: {
      topBarSurface: 'blurred',
      topBarOpacityPct: 44,
      topBarBlurPx: 28,
    },
  },
];

export interface MeasuredCapabilityItem {
  id: string;
  label: string;
  available: boolean;
  detail: string;
}

export interface MeasuredSystemReport {
  measuredAt: string;
  secureContext: boolean;
  availableCount: number;
  totalCount: number;
  storageUsedMb: number | null;
  storageQuotaMb: number | null;
  storagePersisted: boolean | null;
  networkSummary: string;
  items: MeasuredCapabilityItem[];
}

export async function measureSystemCapabilities(): Promise<MeasuredSystemReport> {
  const nav = navigator as Navigator & {
    bluetooth?: { getAvailability?: () => Promise<boolean> };
    connection?: {
      effectiveType?: string;
      downlink?: number;
      rtt?: number;
      type?: string;
    };
    wakeLock?: unknown;
    usb?: unknown;
    serial?: unknown;
    hid?: unknown;
    requestMIDIAccess?: unknown;
  };
  const win = window as Window & {
    showDirectoryPicker?: unknown;
    showOpenFilePicker?: unknown;
  };

  let bluetoothAvailable = Boolean(nav.bluetooth);
  let bluetoothDetail = nav.bluetooth ? 'Web Bluetooth API present' : 'Unavailable in browser';
  if (nav.bluetooth?.getAvailability) {
    try {
      const adapterReady = await nav.bluetooth.getAvailability();
      bluetoothAvailable = adapterReady || Boolean(nav.bluetooth);
      bluetoothDetail = adapterReady ? 'Bluetooth adapter available' : 'API ready (adapter standby)';
    } catch {
      bluetoothDetail = 'Web Bluetooth API restricted';
    }
  }

  const conn = nav.connection;
  const networkSummary = navigator.onLine
    ? conn
      ? `${(conn.effectiveType || 'online').toUpperCase()} · ${conn.downlink ?? '?'} Mbps · ${conn.rtt ?? '?'} ms`
      : 'Online (Network Information API limited)'
    : 'Offline';

  let storageUsedMb: number | null = null;
  let storageQuotaMb: number | null = null;
  let storagePersisted: boolean | null = null;
  if (navigator.storage) {
    try {
      if (navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        if (typeof est.usage === 'number') {
          storageUsedMb = Math.round((est.usage / (1024 * 1024)) * 10) / 10;
        }
        if (typeof est.quota === 'number') {
          storageQuotaMb = Math.round(est.quota / (1024 * 1024));
        }
      }
      if (navigator.storage.persisted) {
        storagePersisted = await navigator.storage.persisted();
      }
    } catch {
      // ignore storage probe failures
    }
  }

  const items: MeasuredCapabilityItem[] = [
    {
      id: 'wifi-network',
      label: 'System Wi-Fi & Network Telemetry',
      available: navigator.onLine || Boolean(conn),
      detail: networkSummary,
    },
    {
      id: 'bluetooth',
      label: 'Bluetooth Device Control',
      available: bluetoothAvailable,
      detail: bluetoothDetail,
    },
    {
      id: 'dir-picker',
      label: 'Device Folder Access (showDirectoryPicker)',
      available: typeof win.showDirectoryPicker === 'function',
      detail:
        typeof win.showDirectoryPicker === 'function'
          ? 'File System Access Directory Picker ready'
          : 'Blocked inside nested iframe or unsupported browser',
    },
    {
      id: 'file-picker',
      label: 'Device Files Picker (showOpenFilePicker)',
      available: typeof win.showOpenFilePicker === 'function' || typeof FileReader !== 'undefined',
      detail:
        typeof win.showOpenFilePicker === 'function'
          ? 'Native file picker ready'
          : 'Standard browser file input fallback ready',
    },
    {
      id: 'storage-persist',
      label: 'Persistent Device Storage',
      available: Boolean(navigator.storage?.persist),
      detail:
        storagePersisted === true
          ? `Persistent (${storageUsedMb ?? 0} MB used)`
          : `Standard (${storageUsedMb ?? 0} / ${storageQuotaMb ?? '?'} MB)`,
    },
    {
      id: 'wake-lock',
      label: 'Kiosk Screen Wake Lock',
      available: Boolean(nav.wakeLock),
      detail: nav.wakeLock ? 'WakeLock API ready' : 'WakeLock unsupported',
    },
    {
      id: 'fullscreen',
      label: 'Kiosk Fullscreen Presentation',
      available: Boolean(document.fullscreenEnabled),
      detail: document.fullscreenEnabled ? 'Fullscreen API allowed' : 'Fullscreen restricted',
    },
    {
      id: 'notifications',
      label: 'System Notifications',
      available: typeof Notification !== 'undefined',
      detail:
        typeof Notification !== 'undefined'
          ? `Browser state: ${Notification.permission}`
          : 'Notification API unavailable',
    },
    {
      id: 'media',
      label: 'Camera & Microphone',
      available: Boolean(navigator.mediaDevices?.getUserMedia),
      detail: navigator.mediaDevices ? 'MediaDevices ready' : 'MediaDevices unavailable',
    },
    {
      id: 'usb-serial',
      label: 'USB / Serial Peripherals',
      available: Boolean(nav.usb || nav.serial || nav.hid),
      detail: [nav.usb && 'USB', nav.serial && 'Serial', nav.hid && 'HID']
        .filter(Boolean)
        .join(' · ') || 'Unavailable in current context',
    },
  ];

  return {
    measuredAt: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    secureContext: Boolean(window.isSecureContext),
    availableCount: items.filter((i) => i.available).length,
    totalCount: items.length,
    storageUsedMb,
    storageQuotaMb,
    storagePersisted,
    networkSummary,
    items,
  };
}
