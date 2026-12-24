export interface SubtitleCue {
  id: number;
  start: number; // seconds
  end: number; // seconds
  text: string;
}

function parseTimestamp(raw: string): number {
  const cleaned = raw.trim().replace(',', '.');
  const parts = cleaned.split(':').map((p) => parseFloat(p));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return parts[0] || 0;
}

function stripTags(text: string): string {
  return text
    .replace(/\{\\[^}]*\}/g, '') // ASS style overrides
    .replace(/<[^>]+>/g, '') // HTML/SRT tags
    .replace(/\\N/gi, '\n')
    .trim();
}

/**
 * Parses local .srt, .vtt, or .ass/.ssa subtitle files into timestamped cues.
 */
export function parseSubtitleFile(content: string, filename = ''): SubtitleCue[] {
  const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/^\uFEFF/, '');
  const lower = filename.toLowerCase();

  // ASS / SSA subtitle format
  if (lower.endsWith('.ass') || lower.endsWith('.ssa') || normalized.includes('[Events]')) {
    const cues: SubtitleCue[] = [];
    let idx = 1;
    for (const line of normalized.split('\n')) {
      if (!line.startsWith('Dialogue:')) continue;
      const body = line.slice('Dialogue:'.length).trim();
      const cols = body.split(',');
      if (cols.length < 10) continue;
      const start = parseTimestamp(cols[1]);
      const end = parseTimestamp(cols[2]);
      const text = stripTags(cols.slice(9).join(','));
      if (text) {
        cues.push({ id: idx++, start, end: Math.max(end, start + 1), text });
      }
    }
    if (cues.length > 0) return cues;
  }

  // SRT & WebVTT subtitle formats
  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];
  let idx = 1;

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;
    if (lines[0].startsWith('WEBVTT') || lines[0].startsWith('NOTE')) continue;

    const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx === -1) continue;

    const timeLine = lines[timeLineIdx];
    const [startRaw, endAndSettings] = timeLine.split('-->');
    if (!startRaw || !endAndSettings) continue;

    const endRaw = endAndSettings.trim().split(/\s+/)[0];
    const start = parseTimestamp(startRaw);
    const end = parseTimestamp(endRaw);
    const text = stripTags(lines.slice(timeLineIdx + 1).join('\n'));
    if (text) {
      cues.push({
        id: idx++,
        start,
        end: Math.max(end, start + 0.8),
        text,
      });
    }
  }

  return cues;
}

export type ParsedVideoSource =
  | { kind: 'youtube'; youtubeId: string; titleHint: string }
  | { kind: 'drive'; driveId: string; embedUrl: string; titleHint: string }
  | { kind: 'telegram'; channel: string; postId: string; url: string; embedUrl: string; titleHint: string }
  | { kind: 'embed'; embedUrl: string; provider: string; titleHint: string }
  | { kind: 'direct'; url: string; titleHint: string; isDirectMediaFile?: boolean };

const DIRECT_MEDIA_EXT_RE = /\.(mp4|webm|mov|m4v|m3u8|ogv|ogg|mkv|mp3|wav|aac)(?:$|\?)/i;

/**
 * Parses pasted YouTube, Google Drive, Telegram, Vimeo, Dailymotion, Loom, Streamable, or any web/direct video link.
 */
export function parseVideoUrl(rawUrl: string): ParsedVideoSource | null {
  const input = rawUrl.trim();
  if (!input) return null;

  // Bare 11-char YouTube video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return {
      kind: 'youtube',
      youtubeId: input,
      titleHint: `YouTube Video (${input})`,
    };
  }

  let url: URL | null = null;
  try {
    url = new URL(input.startsWith('http') ? input : `https://${input}`);
  } catch {
    return null;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase();

  // 1. YouTube links (watch, youtu.be, shorts, embed, live, music.youtube)
  if (
    host.includes('youtube.com') ||
    host.includes('youtu.be') ||
    host.includes('youtube-nocookie.com')
  ) {
    let ytId = url.searchParams.get('v') || '';
    if (!ytId && host.includes('youtu.be')) {
      ytId = url.pathname.replace(/^\/+/, '').split('/')[0] || '';
    }
    if (!ytId) {
      const segs = url.pathname.split('/').filter(Boolean);
      const markerIdx = segs.findIndex((s) => ['shorts', 'embed', 'live', 'v'].includes(s));
      if (markerIdx !== -1 && segs[markerIdx + 1]) {
        ytId = segs[markerIdx + 1];
      }
    }
    if (ytId && /^[a-zA-Z0-9_-]{6,20}$/.test(ytId)) {
      return {
        kind: 'youtube',
        youtubeId: ytId,
        titleHint: `YouTube Video (${ytId})`,
      };
    }
  }

  // 2. Google Drive links (/file/d/<ID>/view, ?id=<ID>, /uc?id=<ID>)
  if (host.includes('drive.google.com') || host.includes('docs.google.com')) {
    let driveId = url.searchParams.get('id') || '';
    if (!driveId) {
      const match = url.pathname.match(/\/(?:file\/)?d\/([a-zA-Z0-9_-]+)/);
      if (match?.[1]) driveId = match[1];
    }
    if (driveId) {
      return {
        kind: 'drive',
        driveId,
        embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
        titleHint: `Google Drive Video (${driveId.slice(0, 8)}...)`,
      };
    }
  }

  // 2b. Telegram post/video links (t.me/channel/123, t.me/s/channel/123, t.me/c/123456/789)
  if (host === 't.me' || host.endsWith('.t.me') || host.includes('telegram.me') || host.includes('telegram.dog')) {
    const segs = url.pathname.split('/').filter(Boolean);
    let channel = '';
    let postId = '';
    if (segs[0] === 's' && segs.length >= 3 && /^\d+$/.test(segs[2])) {
      channel = segs[1];
      postId = segs[2];
    } else if (segs[0] === 'c' && segs.length >= 3 && /^\d+$/.test(segs[2])) {
      channel = `c/${segs[1]}`;
      postId = segs[2];
    } else if (segs.length >= 2 && /^\d+$/.test(segs[1])) {
      channel = segs[0];
      postId = segs[1];
    }
    if (channel && postId) {
      const cleanPath = `${channel}/${postId}`;
      return {
        kind: 'telegram',
        channel: channel.replace(/^c\//, 'Channel '),
        postId,
        url: `https://t.me/${cleanPath}?embed=1&single=1`,
        embedUrl: `https://t.me/${cleanPath}?embed=1&single=1&dark=1`,
        titleHint: `Telegram · @${channel.replace(/^c\//, '')} #${postId}`,
      };
    }
  }

  // 3. Vimeo
  if (host.includes('vimeo.com')) {
    const m = url.pathname.match(/\/(\d{5,15})/);
    if (m?.[1]) {
      return {
        kind: 'embed',
        provider: 'Vimeo',
        embedUrl: `https://player.vimeo.com/video/${m[1]}?autoplay=1`,
        titleHint: `Vimeo Video (${m[1]})`,
      };
    }
  }

  // 4. Dailymotion / dai.ly
  if (host.includes('dailymotion.com') || host === 'dai.ly') {
    const dm =
      host === 'dai.ly'
        ? url.pathname.replace(/^\/+/, '').split('/')[0]
        : url.pathname.match(/\/video\/([a-zA-Z0-9]+)/)?.[1] || '';
    if (dm) {
      return {
        kind: 'embed',
        provider: 'Dailymotion',
        embedUrl: `https://www.dailymotion.com/embed/video/${dm}?autoplay=1`,
        titleHint: `Dailymotion Video (${dm})`,
      };
    }
  }

  // 5. Streamable
  if (host.includes('streamable.com')) {
    const code = url.pathname.replace(/^\/+/, '').split('/')[0];
    if (code) {
      return {
        kind: 'embed',
        provider: 'Streamable',
        embedUrl: `https://streamable.com/e/${code}?autoplay=1`,
        titleHint: `Streamable (${code})`,
      };
    }
  }

  // 6. Loom
  if (host.includes('loom.com')) {
    const id = url.pathname.match(/\/(?:share|embed)\/([a-zA-Z0-9]+)/)?.[1];
    if (id) {
      return {
        kind: 'embed',
        provider: 'Loom',
        embedUrl: `https://www.loom.com/embed/${id}?autoplay=1`,
        titleHint: `Loom Video (${id.slice(0, 8)})`,
      };
    }
  }

  // 7. Direct MP4 / WebM / Stream URL or general web video page
  const fullUrl = url.toString();
  const filePart = url.pathname.split('/').pop() || host;
  return {
    kind: 'direct',
    url: fullUrl,
    isDirectMediaFile: DIRECT_MEDIA_EXT_RE.test(fullUrl),
    titleHint: decodeURIComponent(filePart.replace(/\.[^/.]+$/, '')) || host,
  };
}
