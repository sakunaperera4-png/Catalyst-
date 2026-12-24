export interface CatalystAlarm {
  id: string;
  time24: string; // "HH:MM"
  label: string;
  enabled: boolean;
  repeatDays: number[]; // 0=Sun .. 6=Sat; [] = Once
  snoozeMin: number;
  fadeInSec: number; // 0 - 60
  maxRingMinutes: number; // 1 - 30
  songSource: 'library' | 'custom-file' | 'chime';
  songId?: string;
  songTitle: string;
  customAudioId?: string;
  customAudioName?: string;
  startOffsetSec: number;
  loopFullSong: boolean;
  lastTriggeredKey?: string; // "YYYY-MM-DD-HH:MM"
}

export interface CustomAlarmAudioMeta {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  durationLabel?: string;
  createdAt: number;
}

const ALARMS_STORAGE_KEY = 'catalyst_alarms_v1';
const ALARM_DB_NAME = 'catalyst_alarm_audio_db';
const ALARM_STORE_NAME = 'alarm_songs';

export const DEFAULT_ALARMS: CatalystAlarm[] = [
  {
    id: 'alarm-morning-focus',
    time24: '07:00',
    label: 'Morning Sunrise Focus',
    enabled: false,
    repeatDays: [1, 2, 3, 4, 5],
    snoozeMin: 9,
    fadeInSec: 18,
    maxRingMinutes: 15,
    songSource: 'chime',
    songTitle: 'Catalyst Aurora Long Chime',
    startOffsetSec: 0,
    loopFullSong: true,
  },
  {
    id: 'alarm-study-session',
    time24: '18:30',
    label: 'Evening Study Block',
    enabled: false,
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    snoozeMin: 5,
    fadeInSec: 10,
    maxRingMinutes: 10,
    songSource: 'chime',
    songTitle: 'Sequoia Dawn Harmonic',
    startOffsetSec: 0,
    loopFullSong: true,
  },
];

export function loadAlarms(): CatalystAlarm[] {
  if (typeof window === 'undefined') return DEFAULT_ALARMS;
  try {
    const raw = window.localStorage.getItem(ALARMS_STORAGE_KEY);
    if (!raw) return DEFAULT_ALARMS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_ALARMS;
    return parsed as CatalystAlarm[];
  } catch {
    return DEFAULT_ALARMS;
  }
}

export function saveAlarms(alarms: CatalystAlarm[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ALARMS_STORAGE_KEY, JSON.stringify(alarms));
  } catch {
    // ignore quota
  }
}

export function formatTime24To12(time24: string): { display: string; period: 'AM' | 'PM' } {
  const [hStr, mStr] = time24.split(':');
  const h24 = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    display: `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
    period,
  };
}

export function getNextEnabledAlarm(alarms: CatalystAlarm[], now = new Date()): {
  alarm: CatalystAlarm;
  countdownLabel: string;
} | null {
  const enabled = alarms.filter((a) => a.enabled);
  if (enabled.length === 0) return null;

  let bestAlarm: CatalystAlarm | null = null;
  let bestDeltaMs = Number.POSITIVE_INFINITY;

  for (const alarm of enabled) {
    const [hStr, mStr] = alarm.time24.split(':');
    const targetH = Number(hStr) || 0;
    const targetM = Number(mStr) || 0;

    for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
      const candidate = new Date(now);
      candidate.setDate(now.getDate() + dayOffset);
      candidate.setHours(targetH, targetM, 0, 0);
      const delta = candidate.getTime() - now.getTime();
      if (delta <= 0) continue;

      const dayOfWeek = candidate.getDay();
      if (alarm.repeatDays.length > 0 && !alarm.repeatDays.includes(dayOfWeek)) {
        continue;
      }

      if (delta < bestDeltaMs) {
        bestDeltaMs = delta;
        bestAlarm = alarm;
      }
      break;
    }
  }

  if (!bestAlarm || !Number.isFinite(bestDeltaMs)) return null;
  const totalMin = Math.ceil(bestDeltaMs / 60000);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  const countdownLabel = hrs > 0 ? `in ${hrs}h ${mins}m` : `in ${mins}m`;
  return { alarm: bestAlarm, countdownLabel };
}

function openAlarmDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(ALARM_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(ALARM_STORE_NAME)) {
        db.createObjectStore(ALARM_STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCustomAlarmAudio(file: File): Promise<CustomAlarmAudioMeta> {
  const id = `alarm-song-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const record = {
    id,
    name: file.name,
    mimeType: file.type || 'audio/mpeg',
    sizeBytes: file.size,
    createdAt: Date.now(),
    blob: file,
  };
  const db = await openAlarmDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ALARM_STORE_NAME, 'readwrite');
    tx.objectStore(ALARM_STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return {
    id: record.id,
    name: record.name,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    createdAt: record.createdAt,
  };
}

export async function listCustomAlarmAudios(): Promise<CustomAlarmAudioMeta[]> {
  try {
    const db = await openAlarmDb();
    return await new Promise<CustomAlarmAudioMeta[]>((resolve, reject) => {
      const tx = db.transaction(ALARM_STORE_NAME, 'readonly');
      const req = tx.objectStore(ALARM_STORE_NAME).getAll();
      req.onsuccess = () => {
        const list = (req.result || []) as Array<CustomAlarmAudioMeta & { blob?: Blob }>;
        resolve(
          list
            .map(({ id, name, mimeType, sizeBytes, createdAt }) => ({
              id,
              name,
              mimeType,
              sizeBytes,
              createdAt,
            }))
            .sort((a, b) => b.createdAt - a.createdAt)
        );
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getCustomAlarmAudioUrl(id: string): Promise<string | null> {
  try {
    const db = await openAlarmDb();
    return await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(ALARM_STORE_NAME, 'readonly');
      const req = tx.objectStore(ALARM_STORE_NAME).get(id);
      req.onsuccess = () => {
        const rec = req.result as { blob?: Blob } | undefined;
        if (!rec?.blob) {
          resolve(null);
          return;
        }
        resolve(URL.createObjectURL(rec.blob));
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteCustomAlarmAudio(id: string): Promise<void> {
  try {
    const db = await openAlarmDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ALARM_STORE_NAME, 'readwrite');
      tx.objectStore(ALARM_STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}
