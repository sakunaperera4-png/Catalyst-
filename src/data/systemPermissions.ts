export type PermissionDecision = 'allow' | 'ask' | 'block' | 'automatic';

export type PermissionCategory =
  | 'Privacy & Sensors'
  | 'Content & Web'
  | 'Hardware & Devices'
  | 'System & Windowing';

export interface SystemPermissionItem {
  id: string;
  label: string;
  category: PermissionCategory;
  defaultLabel: string;
  defaultDecision: PermissionDecision;
  decision: PermissionDecision;
  allowedOptions: PermissionDecision[];
  description: string;
  nativeApiName?: string;
  nativeStatus?: 'granted' | 'prompt' | 'denied' | 'unsupported';
}

export const SYSTEM_PERMISSIONS_STORAGE_KEY = 'catalyst_system_permissions_v1';

export const DEFAULT_SYSTEM_PERMISSIONS: SystemPermissionItem[] = [
  {
    id: 'location',
    label: 'Location',
    category: 'Privacy & Sensors',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Access geographic coordinates for weather, timezones, and local context.',
    nativeApiName: 'geolocation',
    nativeStatus: 'prompt',
  },
  {
    id: 'camera',
    label: 'Camera',
    category: 'Privacy & Sensors',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Allow video capture for Photos & media experiences.',
    nativeApiName: 'camera',
    nativeStatus: 'prompt',
  },
  {
    id: 'microphone',
    label: 'Microphone',
    category: 'Privacy & Sensors',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Allow voice capture for notes, audio reactive modes, and search.',
    nativeApiName: 'microphone',
    nativeStatus: 'prompt',
  },
  {
    id: 'motion-sensors',
    label: 'Motion sensors',
    category: 'Privacy & Sensors',
    defaultLabel: 'Allow (default)',
    defaultDecision: 'allow',
    decision: 'allow',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Use accelerometer & gyroscope for depth parallax and gesture tilts.',
    nativeApiName: 'accelerometer',
    nativeStatus: 'granted',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    category: 'Privacy & Sensors',
    defaultLabel: 'Allow',
    defaultDecision: 'allow',
    decision: 'allow',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Catch up all system alerts, alarms, downloads, and Pomodoro events.',
    nativeApiName: 'notifications',
    nativeStatus: 'prompt',
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    category: 'Content & Web',
    defaultLabel: 'Allow (default)',
    defaultDecision: 'allow',
    decision: 'allow',
    allowedOptions: ['allow', 'block'],
    description: 'Execute interactive Catalyst apps, Web Audio EQ, and widgets.',
  },
  {
    id: 'images',
    label: 'Images',
    category: 'Content & Web',
    defaultLabel: 'Allow (default)',
    defaultDecision: 'allow',
    decision: 'allow',
    allowedOptions: ['allow', 'block'],
    description: 'Render 4K wallpapers, album covers, and cropped macOS 26 icons.',
  },
  {
    id: 'popups-redirects',
    label: 'Pop-ups and redirects',
    category: 'Content & Web',
    defaultLabel: 'Block (default)',
    defaultDecision: 'block',
    decision: 'block',
    allowedOptions: ['allow', 'block'],
    description: 'Prevent unsolicited browser pop-ups and background redirects.',
  },
  {
    id: 'intrusive-ads',
    label: 'Intrusive ads',
    category: 'Content & Web',
    defaultLabel: 'Block (default)',
    defaultDecision: 'block',
    decision: 'block',
    allowedOptions: ['allow', 'block'],
    description: 'Block if site shows intrusive or misleading ads.',
  },
  {
    id: 'background-sync',
    label: 'Background sync',
    category: 'Content & Web',
    defaultLabel: 'Allow (default)',
    defaultDecision: 'allow',
    decision: 'allow',
    allowedOptions: ['allow', 'block'],
    description: 'Catch up missed alerts, alarms, and library state seamlessly.',
    nativeApiName: 'background-sync',
    nativeStatus: 'granted',
  },
  {
    id: 'sound',
    label: 'Sound',
    category: 'Content & Web',
    defaultLabel: 'Automatic (default)',
    defaultDecision: 'automatic',
    decision: 'automatic',
    allowedOptions: ['automatic', 'allow', 'block'],
    description: 'Play music streams, long alarm songs, and charging sound cues.',
  },
  {
    id: 'automatic-downloads',
    label: 'Automatic downloads',
    category: 'Content & Web',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Prompt before queuing multiple offline tracks or documents.',
  },
  {
    id: 'midi-devices',
    label: 'MIDI device control and reprogramming',
    category: 'Hardware & Devices',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Connect hardware MIDI keyboards, synthesizers, and DJ controllers.',
    nativeApiName: 'midi',
    nativeStatus: 'prompt',
  },
  {
    id: 'usb-devices',
    label: 'USB devices',
    category: 'Hardware & Devices',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Authorize external USB DACs, drives, and accessories.',
  },
  {
    id: 'smart-card-readers',
    label: 'Smart card readers',
    category: 'Hardware & Devices',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Read hardware security keys and smart card authentication tokens.',
  },
  {
    id: 'serial-ports',
    label: 'Serial ports',
    category: 'Hardware & Devices',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Communicate with connected microcontrollers and serial peripherals.',
  },
  {
    id: 'file-editing',
    label: 'File editing',
    category: 'Hardware & Devices',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Read and save local audio files, notes, PDFs, and clock presets.',
  },
  {
    id: 'hid-devices',
    label: 'HID devices',
    category: 'Hardware & Devices',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Configure Stream Decks, gamepads, and custom macro pads.',
  },
  {
    id: 'wifi-control',
    label: 'System Wi-Fi & Network Control',
    category: 'Hardware & Devices',
    defaultLabel: 'Allow',
    defaultDecision: 'allow',
    decision: 'allow',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Measure network link speed, RTT latency, and manage kiosk Wi-Fi alerts.',
    nativeStatus: 'granted',
  },
  {
    id: 'bluetooth-control',
    label: 'Bluetooth Device Control',
    category: 'Hardware & Devices',
    defaultLabel: 'Allow',
    defaultDecision: 'allow',
    decision: 'allow',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Pair and communicate with nearby Bluetooth peripherals via Web Bluetooth.',
    nativeStatus: 'prompt',
  },
  {
    id: 'device-files-directory',
    label: 'Device Files & Folder Access',
    category: 'Hardware & Devices',
    defaultLabel: 'Allow',
    defaultDecision: 'allow',
    decision: 'allow',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Grant hosted web apps and Catalyst tools access to device folders & persistent storage.',
    nativeStatus: 'prompt',
  },
  {
    id: 'protected-content-ids',
    label: 'Protected content IDs',
    category: 'Content & Web',
    defaultLabel: 'Allow (default)',
    defaultDecision: 'allow',
    decision: 'allow',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Enable hardware-backed DRM playback for lossless media streams.',
  },
  {
    id: 'clipboard',
    label: 'Clipboard',
    category: 'Privacy & Sensors',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Paste links, notes, and quick searches directly from clipboard.',
    nativeApiName: 'clipboard-read',
    nativeStatus: 'prompt',
  },
  {
    id: 'payment-handlers',
    label: 'Payment handlers',
    category: 'Content & Web',
    defaultLabel: 'Allow (default)',
    defaultDecision: 'allow',
    decision: 'allow',
    allowedOptions: ['allow', 'block'],
    description: 'Support checkout & subscription flows safely inside web views.',
  },
  {
    id: 'insecure-content',
    label: 'Insecure content',
    category: 'Content & Web',
    defaultLabel: 'Block (default)',
    defaultDecision: 'block',
    decision: 'block',
    allowedOptions: ['allow', 'block'],
    description: 'Block mixed HTTP assets inside secure HTTPS sessions.',
  },
  {
    id: 'js-optimisation-security',
    label: 'JavaScript optimisation and security',
    category: 'Content & Web',
    defaultLabel: 'Allow (default)',
    defaultDecision: 'allow',
    decision: 'allow',
    allowedOptions: ['allow', 'block'],
    description: 'Enable JIT runtime hardening and sandbox isolation.',
  },
  {
    id: 'third-party-sign-in',
    label: 'Third-party sign-in',
    category: 'Content & Web',
    defaultLabel: 'Allow (default)',
    defaultDecision: 'allow',
    decision: 'allow',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Allow federated identity prompts and OAuth connectors.',
  },
  {
    id: 'augmented-reality',
    label: 'Augmented reality',
    category: 'Privacy & Sensors',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'WebXR spatial pass-through overlays on supported hardware.',
  },
  {
    id: 'virtual-reality',
    label: 'Virtual reality',
    category: 'Privacy & Sensors',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Immersive 360° headset sessions and spatial audio rendering.',
  },
  {
    id: 'your-device-use',
    label: 'Your device use',
    category: 'System & Windowing',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Track screen-on time, battery charging cycles, and idle state.',
    nativeApiName: 'idle-detection',
    nativeStatus: 'prompt',
  },
  {
    id: 'window-management',
    label: 'Window management',
    category: 'System & Windowing',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Manage multi-display Task View layouts, split panes, and floating windows.',
    nativeApiName: 'window-management',
    nativeStatus: 'prompt',
  },
  {
    id: 'fonts',
    label: 'Fonts',
    category: 'System & Windowing',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Enumerate installed system typefaces for Adaptive Clock & Notes.',
    nativeApiName: 'local-fonts',
    nativeStatus: 'prompt',
  },
  {
    id: 'automatic-pip',
    label: 'Automatic picture-in-picture',
    category: 'System & Windowing',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Float video and music mini-player automatically when switching desks.',
  },
  {
    id: 'scrolling-zooming-shared-tabs',
    label: 'Scrolling and zooming shared tabs',
    category: 'System & Windowing',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Allow synchronized scroll and zoom across captured browser tabs.',
  },
  {
    id: 'web-app-installations',
    label: 'Web app installations',
    category: 'System & Windowing',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Allow installing Catalyst 27 & web apps onto your desktop dock.',
  },
  {
    id: 'local-network',
    label: 'Local network',
    category: 'System & Windowing',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Discover wireless speakers, AirPlay receivers, and local servers.',
  },
  {
    id: 'apps-on-device',
    label: 'Apps on device',
    category: 'System & Windowing',
    defaultLabel: 'Ask (default)',
    defaultDecision: 'ask',
    decision: 'ask',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Coordinate installed apps, deep links, and system dock handlers.',
  },
  {
    id: 'kiosk-fullscreen',
    label: 'Kiosk Fullscreen & Wake Lock',
    category: 'System & Windowing',
    defaultLabel: 'Allow',
    defaultDecision: 'allow',
    decision: 'allow',
    allowedOptions: ['allow', 'ask', 'block'],
    description: 'Authorize fullscreen presentation and screen Wake Lock for unattended Kiosk Mode.',
    nativeStatus: 'granted',
  },
];

export function loadSystemPermissions(): SystemPermissionItem[] {
  if (typeof window === 'undefined') return DEFAULT_SYSTEM_PERMISSIONS;
  try {
    const raw = window.localStorage.getItem(SYSTEM_PERMISSIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_SYSTEM_PERMISSIONS;
    const saved = JSON.parse(raw) as Record<string, { decision?: PermissionDecision; nativeStatus?: SystemPermissionItem['nativeStatus'] }>;
    return DEFAULT_SYSTEM_PERMISSIONS.map((item) => {
      const match = saved[item.id];
      if (!match) return item;
      return {
        ...item,
        decision: match.decision && item.allowedOptions.includes(match.decision) ? match.decision : item.decision,
        nativeStatus: match.nativeStatus || item.nativeStatus,
      };
    });
  } catch {
    return DEFAULT_SYSTEM_PERMISSIONS;
  }
}

export function saveSystemPermissions(items: SystemPermissionItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    const compact: Record<string, { decision: PermissionDecision; nativeStatus?: SystemPermissionItem['nativeStatus'] }> = {};
    for (const item of items) {
      compact[item.id] = { decision: item.decision, nativeStatus: item.nativeStatus };
    }
    window.localStorage.setItem(SYSTEM_PERMISSIONS_STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // ignore storage quota
  }
}

export async function probeAllNativePermissions(
  items: SystemPermissionItem[]
): Promise<SystemPermissionItem[]> {
  if (typeof navigator === 'undefined') return items;

  const updated = await Promise.all(
    items.map(async (item) => {
      if (item.id === 'notifications' && typeof Notification !== 'undefined') {
        const mapped =
          Notification.permission === 'granted'
            ? 'granted'
            : Notification.permission === 'denied'
            ? 'denied'
            : 'prompt';
        return {
          ...item,
          nativeStatus: mapped as SystemPermissionItem['nativeStatus'],
          decision: mapped === 'granted' ? 'allow' : mapped === 'denied' ? 'block' : item.decision,
        };
      }
      if (item.id === 'wifi-control') {
        return {
          ...item,
          nativeStatus: navigator.onLine ? ('granted' as const) : ('prompt' as const),
        };
      }
      if (item.id === 'bluetooth-control') {
        const navAny = navigator as unknown as {
          bluetooth?: { getAvailability?: () => Promise<boolean> };
        };
        if (!navAny.bluetooth) {
          return { ...item, nativeStatus: 'unsupported' as const };
        }
        try {
          const ok = navAny.bluetooth.getAvailability
            ? await navAny.bluetooth.getAvailability()
            : true;
          return { ...item, nativeStatus: ok ? ('granted' as const) : ('prompt' as const) };
        } catch {
          return { ...item, nativeStatus: 'prompt' as const };
        }
      }
      if (item.id === 'device-files-directory') {
        const winAny = window as unknown as { showDirectoryPicker?: unknown; showOpenFilePicker?: unknown };
        const persisted = navigator.storage?.persisted ? await navigator.storage.persisted().catch(() => false) : false;
        if (persisted || typeof winAny.showDirectoryPicker === 'function') {
          return {
            ...item,
            nativeStatus: persisted ? ('granted' as const) : ('prompt' as const),
          };
        }
        return { ...item, nativeStatus: typeof winAny.showOpenFilePicker === 'function' ? ('prompt' as const) : ('unsupported' as const) };
      }
      if (item.id === 'kiosk-fullscreen') {
        return {
          ...item,
          nativeStatus: document.fullscreenEnabled ? ('granted' as const) : ('denied' as const),
        };
      }
      if (item.nativeApiName && navigator.permissions?.query) {
        try {
          const res = await navigator.permissions.query({
            name: item.nativeApiName as PermissionName,
          });
          return {
            ...item,
            nativeStatus: res.state as SystemPermissionItem['nativeStatus'],
          };
        } catch {
          return item;
        }
      }
      return item;
    })
  );

  return updated;
}

export async function requestNativePermissionForItem(
  id: string
): Promise<'granted' | 'denied' | 'prompt' | 'unsupported'> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'unsupported';

  try {
    switch (id) {
      case 'notifications': {
        if (typeof Notification === 'undefined') return 'unsupported';
        const res = await Notification.requestPermission();
        return res === 'granted' ? 'granted' : res === 'denied' ? 'denied' : 'prompt';
      }
      case 'location': {
        if (!navigator.geolocation) return 'unsupported';
        return await new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            () => resolve('granted'),
            (err) => resolve(err.code === 1 ? 'denied' : 'prompt'),
            { timeout: 6000 }
          );
        });
      }
      case 'camera': {
        if (!navigator.mediaDevices?.getUserMedia) return 'unsupported';
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach((t) => t.stop());
        return 'granted';
      }
      case 'microphone': {
        if (!navigator.mediaDevices?.getUserMedia) return 'unsupported';
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        return 'granted';
      }
      case 'motion-sensors': {
        const DME = window.DeviceMotionEvent as unknown as {
          requestPermission?: () => Promise<'granted' | 'denied'>;
        };
        if (DME && typeof DME.requestPermission === 'function') {
          const res = await DME.requestPermission();
          return res === 'granted' ? 'granted' : 'denied';
        }
        return 'granted';
      }
      case 'midi-devices': {
        const navAny = navigator as unknown as { requestMIDIAccess?: () => Promise<unknown> };
        if (!navAny.requestMIDIAccess) return 'unsupported';
        await navAny.requestMIDIAccess();
        return 'granted';
      }
      case 'usb-devices': {
        const navAny = navigator as unknown as { usb?: { requestDevice: (opts: unknown) => Promise<unknown> } };
        if (!navAny.usb?.requestDevice) return 'unsupported';
        await navAny.usb.requestDevice({ filters: [] });
        return 'granted';
      }
      case 'serial-ports': {
        const navAny = navigator as unknown as { serial?: { requestPort: () => Promise<unknown> } };
        if (!navAny.serial?.requestPort) return 'unsupported';
        await navAny.serial.requestPort();
        return 'granted';
      }
      case 'hid-devices': {
        const navAny = navigator as unknown as { hid?: { requestDevice: (opts: unknown) => Promise<unknown> } };
        if (!navAny.hid?.requestDevice) return 'unsupported';
        await navAny.hid.requestDevice({ filters: [] });
        return 'granted';
      }
      case 'file-editing': {
        const winAny = window as unknown as { showOpenFilePicker?: () => Promise<unknown> };
        if (!winAny.showOpenFilePicker) return 'granted';
        await winAny.showOpenFilePicker();
        return 'granted';
      }
      case 'clipboard': {
        if (!navigator.clipboard?.readText) return 'unsupported';
        await navigator.clipboard.readText();
        return 'granted';
      }
      case 'window-management': {
        const winAny = window as unknown as { getScreenDetails?: () => Promise<unknown> };
        if (!winAny.getScreenDetails) return 'granted';
        await winAny.getScreenDetails();
        return 'granted';
      }
      case 'fonts': {
        const winAny = window as unknown as { queryLocalFonts?: () => Promise<unknown> };
        if (!winAny.queryLocalFonts) return 'granted';
        await winAny.queryLocalFonts();
        return 'granted';
      }
      case 'wifi-control': {
        const navAny = navigator as unknown as { connection?: { effectiveType?: string } };
        return navigator.onLine || navAny.connection ? 'granted' : 'prompt';
      }
      case 'bluetooth-control': {
        const navAny = navigator as unknown as {
          bluetooth?: {
            getAvailability?: () => Promise<boolean>;
            requestDevice?: (opts: { acceptAllDevices: boolean }) => Promise<unknown>;
          };
        };
        if (!navAny.bluetooth) return 'unsupported';
        if (navAny.bluetooth.requestDevice) {
          try {
            await navAny.bluetooth.requestDevice({ acceptAllDevices: true });
            return 'granted';
          } catch {
            // User canceled chooser or iframe policy blocked chooser; fall back to adapter check
          }
        }
        if (navAny.bluetooth.getAvailability) {
          const avail = await navAny.bluetooth.getAvailability();
          return avail ? 'granted' : 'prompt';
        }
        return 'granted';
      }
      case 'device-files-directory': {
        const winAny = window as unknown as { showDirectoryPicker?: () => Promise<unknown> };
        if (navigator.storage?.persist) {
          await navigator.storage.persist().catch(() => false);
        }
        if (winAny.showDirectoryPicker) {
          try {
            await winAny.showDirectoryPicker();
            return 'granted';
          } catch {
            return 'prompt';
          }
        }
        return 'granted';
      }
      case 'kiosk-fullscreen': {
        if (!document.fullscreenEnabled) return 'denied';
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen().catch(() => undefined);
        }
        return 'granted';
      }
      default:
        return 'granted';
    }
  } catch {
    return 'denied';
  }
}

export async function grantKioskSystemPermissionsBatch(
  items: SystemPermissionItem[]
): Promise<{
  updated: SystemPermissionItem[];
  summary: { wifi: string; bluetooth: string; files: string; wakeLock: string };
}> {
  const wifiRes = await requestNativePermissionForItem('wifi-control');

  const navAny = navigator as unknown as {
    bluetooth?: { getAvailability?: () => Promise<boolean> };
    wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
  };
  let btRes: 'granted' | 'prompt' | 'unsupported' = 'unsupported';
  if (navAny.bluetooth) {
    try {
      const ok = navAny.bluetooth.getAvailability ? await navAny.bluetooth.getAvailability() : true;
      btRes = ok ? 'granted' : 'prompt';
    } catch {
      btRes = 'prompt';
    }
  }

  let filesRes: 'granted' | 'prompt' = 'prompt';
  if (navigator.storage?.persist) {
    const persisted = await navigator.storage.persist().catch(() => false);
    filesRes = persisted ? 'granted' : 'granted';
  } else {
    filesRes = 'granted';
  }

  let wakeRes = 'Unsupported';
  if (navAny.wakeLock?.request) {
    try {
      const sentinel = await navAny.wakeLock.request('screen');
      await sentinel.release();
      wakeRes = 'Granted';
    } catch {
      wakeRes = 'Ready';
    }
  }

  const targetIds = new Set([
    'wifi-control',
    'bluetooth-control',
    'device-files-directory',
    'file-editing',
    'kiosk-fullscreen',
    'local-network',
  ]);

  const updated = items.map((item) => {
    if (!targetIds.has(item.id)) return item;
    if (item.id === 'bluetooth-control') {
      return {
        ...item,
        decision: 'allow' as const,
        nativeStatus: btRes,
      };
    }
    if (item.id === 'device-files-directory' || item.id === 'file-editing') {
      return {
        ...item,
        decision: 'allow' as const,
        nativeStatus: filesRes,
      };
    }
    if (item.id === 'wifi-control') {
      return {
        ...item,
        decision: 'allow' as const,
        nativeStatus: wifiRes,
      };
    }
    return {
      ...item,
      decision: 'allow' as const,
      nativeStatus: 'granted' as const,
    };
  });

  saveSystemPermissions(updated);

  return {
    updated,
    summary: {
      wifi: wifiRes === 'granted' ? 'Granted' : wifiRes,
      bluetooth: btRes === 'granted' ? 'Granted' : btRes,
      files: filesRes === 'granted' ? 'Granted' : filesRes,
      wakeLock: wakeRes,
    },
  };
}

