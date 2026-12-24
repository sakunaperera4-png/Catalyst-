import type { SubtitleCue } from '../utils/subtitleParser';

export type VideoSourceKind = 'youtube' | 'drive' | 'telegram' | 'direct' | 'local' | 'embed';

export interface VideoItem {
  id: string;
  sourceKind: VideoSourceKind;
  youtubeId?: string;
  driveId?: string;
  telegramUrl?: string;
  embedUrl?: string;
  videoUrl?: string;
  title: string;
  channel: string;
  views: string;
  durationSec: number;
  durationLabel: string;
  thumbnail: string;
  category: 'Trending' | 'Music Video' | 'Cinema' | 'Drive' | 'Local';
  bookmarked?: boolean;
  subtitles?: SubtitleCue[];
  subtitleName?: string;
}

// Built-in sample videos removed: SEMII VIDEO populates strictly from the user's recent, pasted, searched, and local videos.
export const INITIAL_VIDEOS: VideoItem[] = [];
