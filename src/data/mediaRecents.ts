import type { Track } from './musicData';
import type { VideoItem } from './videoData';

const RECENT_TRACKS_KEY = 'semii_recent_tracks_v1';
const RECENT_TRACK_IDS_KEY = 'semii_recent_track_ids_v1';
const CUSTOM_PLAYLISTS_KEY = 'semii_custom_playlists_v1';
const RECENT_VIDEOS_KEY = 'semii_recent_videos_v1';
const RECENT_VIDEO_IDS_KEY = 'semii_recent_video_ids_v1';

export function loadRecentTracks(): Track[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_TRACKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Track[];
    if (!Array.isArray(parsed)) return [];
    // Ephemeral blob URLs do not survive reload
    return parsed.filter((t) => t && !t.localAudioUrl);
  } catch {
    return [];
  }
}

export function saveRecentTracks(tracks: Track[]): void {
  if (typeof window === 'undefined') return;
  try {
    const persistable = tracks.filter((t) => !t.localAudioUrl).slice(0, 60);
    window.localStorage.setItem(RECENT_TRACKS_KEY, JSON.stringify(persistable));
  } catch {
    // ignore quota errors
  }
}

export function loadRecentTrackIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_TRACK_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveRecentTrackIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RECENT_TRACK_IDS_KEY, JSON.stringify(ids.slice(0, 30)));
  } catch {
    // ignore
  }
}

export function loadCustomPlaylists(): { name: string; trackIds: string[] }[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_PLAYLISTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomPlaylists(lists: { name: string; trackIds: string[] }[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_PLAYLISTS_KEY, JSON.stringify(lists));
  } catch {
    // ignore
  }
}

export function loadRecentVideos(): VideoItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_VIDEOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as VideoItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v) => v && v.sourceKind !== 'local');
  } catch {
    return [];
  }
}

export function saveRecentVideos(videos: VideoItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    const persistable = videos.filter((v) => v.sourceKind !== 'local').slice(0, 40);
    window.localStorage.setItem(RECENT_VIDEOS_KEY, JSON.stringify(persistable));
  } catch {
    // ignore
  }
}

export function loadRecentVideoIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_VIDEO_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveRecentVideoIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RECENT_VIDEO_IDS_KEY, JSON.stringify(ids.slice(0, 30)));
  } catch {
    // ignore
  }
}
