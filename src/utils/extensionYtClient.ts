export interface DirectYtSearchItem {
  id: string;
  youtubeId: string;
  title: string;
  artist: string;
  album: string;
  durationLabel: string;
  durationSec: number;
  cover: string;
  plays: string;
}

export interface DirectLyricLine {
  time: number;
  text: string;
}

export interface DirectWebSearchResponse {
  results: Array<{
    title: string;
    url: string;
    snippet: string;
    displayUrl: string;
  }>;
  instantAnswer: { title: string; summary: string; url: string } | null;
}

export function isExtensionContext(): boolean {
  return typeof window !== 'undefined' && window.location.protocol === 'chrome-extension:';
}

function extractText(runs?: Array<{ text?: string }>): string {
  if (!Array.isArray(runs)) return '';
  return runs.map((r) => r.text || '').join('').trim();
}

function parseDurationToSec(label: string): number {
  const parts = label
    .trim()
    .split(':')
    .map((p) => Number(p.replace(/[^\d]/g, '')));
  if (parts.some((n) => Number.isNaN(n))) return 210;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 210;
}

function collectObjectsByKey(obj: unknown, key: string, acc: unknown[] = []): unknown[] {
  if (!obj || typeof obj !== 'object') return acc;
  if (Array.isArray(obj)) {
    for (const item of obj) collectObjectsByKey(item, key, acc);
    return acc;
  }
  const rec = obj as Record<string, unknown>;
  if (key in rec && rec[key]) acc.push(rec[key]);
  for (const val of Object.values(rec)) collectObjectsByKey(val, key, acc);
  return acc;
}

async function searchYtMusicInnertube(query: string): Promise<DirectYtSearchItem[]> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return [];
  try {
    const resp = await fetch('https://music.youtube.com/youtubei/v1/search?prettyPrint=false', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        params: 'EgWKAQIIAWoMEAMQBBAJEAoQBRAV',
        context: {
          client: {
            clientName: 'WEB_REMIX',
            clientVersion: '1.20240415.01.00',
            hl: 'en',
            gl: 'US',
          },
        },
      }),
      signal: AbortSignal.timeout(6500),
    });
    if (!resp.ok) return [];
    const data = (await resp.json()) as unknown;
    const renderers = collectObjectsByKey(
      data,
      'musicResponsiveListItemRenderer'
    ) as Array<Record<string, unknown>>;

    const seen = new Set<string>();
    const results: DirectYtSearchItem[] = [];

    for (const item of renderers) {
      const playlistItemData = item.playlistItemData as { videoId?: string } | undefined;
      const overlay = item.overlay as
        | {
            musicItemThumbnailOverlayRenderer?: {
              content?: {
                musicPlayButtonRenderer?: {
                  playNavigationEndpoint?: { watchEndpoint?: { videoId?: string } };
                };
              };
            };
          }
        | undefined;

      const videoId =
        playlistItemData?.videoId ||
        overlay?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer
          ?.playNavigationEndpoint?.watchEndpoint?.videoId;

      if (!videoId || seen.has(videoId)) continue;
      seen.add(videoId);

      const flexCols = (item.flexColumns as Array<{
        musicResponsiveListItemFlexColumnRenderer?: { text?: { runs?: Array<{ text?: string }> } };
      }>) || [];

      const title = extractText(flexCols[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs);
      const subText = extractText(flexCols[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs);
      if (!title) continue;

      const subParts = subText
        .split('•')
        .map((s) => s.trim())
        .filter(Boolean);
      const artist = (subParts[0] || 'YouTube Music').replace(/\s*-\s*Topic$/i, '');
      const durationCandidate =
        subParts.find((p) => /^\d{1,2}:\d{2}(:\d{2})?$/.test(p)) || '3:25';
      const album =
        subParts.find(
          (p, i) =>
            i > 0 &&
            !/^\d{1,2}:\d{2}/.test(p) &&
            !/views|plays/i.test(p) &&
            !/^(song|video)$/i.test(p)
        ) || 'YouTube Music';

      results.push({
        id: `yt-${videoId}`,
        youtubeId: videoId,
        title,
        artist,
        album,
        durationLabel: durationCandidate,
        durationSec: parseDurationToSec(durationCandidate),
        cover: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        plays: subParts.find((p) => /plays|views/i.test(p)) || 'YouTube Music',
      });

      if (results.length >= 14) break;
    }
    return results;
  } catch {
    return [];
  }
}

async function searchYouTubeHtml(query: string): Promise<DirectYtSearchItem[]> {
  try {
    const resp = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      { signal: AbortSignal.timeout(7000) }
    );
    if (!resp.ok) return [];
    const html = await resp.text();
    const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
    if (!match?.[1]) return [];
    const data = JSON.parse(match[1]) as unknown;
    const nodes = collectObjectsByKey(data, 'videoRenderer') as Array<Record<string, unknown>>;

    const seen = new Set<string>();
    const results: DirectYtSearchItem[] = [];

    for (const v of nodes) {
      const videoId = v.videoId as string | undefined;
      if (!videoId || seen.has(videoId)) continue;
      seen.add(videoId);

      const title =
        extractText((v.title as { runs?: Array<{ text?: string }> })?.runs) ||
        (v.title as { simpleText?: string })?.simpleText ||
        '';
      if (!title) continue;

      const artist =
        extractText((v.ownerText as { runs?: Array<{ text?: string }> })?.runs) ||
        extractText((v.shortBylineText as { runs?: Array<{ text?: string }> })?.runs) ||
        'YouTube';

      const durationLabel =
        (v.lengthText as { simpleText?: string })?.simpleText ||
        extractText((v.lengthText as { runs?: Array<{ text?: string }> })?.runs) ||
        '3:30';

      const views =
        (v.shortViewCountText as { simpleText?: string })?.simpleText ||
        (v.viewCountText as { simpleText?: string })?.simpleText ||
        'YouTube';

      results.push({
        id: `yt-${videoId}`,
        youtubeId: videoId,
        title,
        artist: artist.replace(/\s*-\s*Topic$/i, ''),
        album: 'YouTube',
        durationLabel,
        durationSec: parseDurationToSec(durationLabel),
        cover: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        plays: views,
      });

      if (results.length >= 14) break;
    }
    return results;
  } catch {
    return [];
  }
}

export interface DirectYtStreamInfo {
  streamUrl: string;
  mimeType: string;
  durationSec: number;
  title?: string;
  author?: string;
  qualityLabel?: string;
}

export interface ParsedYtEmbedMessage {
  type: 'onReady' | 'infoDelivery' | 'onStateChange' | 'onError';
  playerState?: number;
  currentTime?: number;
  duration?: number;
  errorCode?: number;
}

const directStreamCache = new Map<string, { expiresAt: number; info: DirectYtStreamInfo }>();

async function searchYouTubeInnertubeWeb(query: string): Promise<DirectYtSearchItem[]> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return [];
  try {
    const resp = await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        context: {
          client: {
            clientName: 'WEB',
            clientVersion: '2.20250319.01.00',
            hl: 'en',
            gl: 'US',
          },
        },
      }),
      signal: AbortSignal.timeout(7000),
    });
    if (!resp.ok) return [];
    const data = (await resp.json()) as unknown;
    const nodes = collectObjectsByKey(data, 'videoRenderer') as Array<Record<string, unknown>>;
    const seen = new Set<string>();
    const results: DirectYtSearchItem[] = [];
    for (const v of nodes) {
      const videoId = v.videoId as string | undefined;
      if (!videoId || seen.has(videoId)) continue;
      seen.add(videoId);
      const title =
        extractText((v.title as { runs?: Array<{ text?: string }> })?.runs) ||
        (v.title as { simpleText?: string })?.simpleText ||
        '';
      if (!title) continue;
      const artist =
        extractText((v.ownerText as { runs?: Array<{ text?: string }> })?.runs) ||
        extractText((v.shortBylineText as { runs?: Array<{ text?: string }> })?.runs) ||
        'YouTube';
      const durationLabel =
        (v.lengthText as { simpleText?: string })?.simpleText ||
        extractText((v.lengthText as { runs?: Array<{ text?: string }> })?.runs) ||
        '3:30';
      const views =
        (v.shortViewCountText as { simpleText?: string })?.simpleText ||
        (v.viewCountText as { simpleText?: string })?.simpleText ||
        'YouTube';
      results.push({
        id: `yt-${videoId}`,
        youtubeId: videoId,
        title,
        artist: artist.replace(/\s*-\s*Topic$/i, ''),
        album: 'YouTube',
        durationLabel,
        durationSec: parseDurationToSec(durationLabel),
        cover: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        plays: views,
      });
      if (results.length >= 14) break;
    }
    return results;
  } catch {
    return [];
  }
}

/**
 * Build a compliant YouTube embed URL supporting standard youtube.com, clean official embed (no origin/jsapi),
 * and youtube-nocookie.com hosts to eliminate Error 152-4 / 153 across direct tabs, nested iframes, and extensions.
 */
export function buildYouTubeEmbedUrl(
  videoId: string,
  opts?: {
    host?: 'nocookie' | 'youtube';
    autoplay?: boolean;
    enableJsApi?: boolean;
    cleanMode?: boolean;
  }
): string {
  const baseHost =
    opts?.host === 'nocookie' ? 'https://www.youtube-nocookie.com' : 'https://www.youtube.com';
  const params = new URLSearchParams({
    autoplay: opts?.autoplay === false ? '0' : '1',
    playsinline: '1',
    rel: '0',
  });

  if (!opts?.cleanMode) {
    params.set('iv_load_policy', '3');
    if (opts?.enableJsApi !== false) {
      params.set('enablejsapi', '1');
    }

    // Only pass origin/widget_referrer when top-level HTTP(S) (never inside nested iframes like AI Studio or chrome-extension://)
    if (typeof window !== 'undefined' && !isExtensionContext()) {
      try {
        const isTopLevel = window.self === window.top;
        const origin = window.location.origin;
        if (isTopLevel && origin && (origin.startsWith('https://') || origin.startsWith('http://'))) {
          params.set('origin', origin);
          params.set('widget_referrer', window.location.href);
        }
      } catch {
        // nested cross-origin iframe: omit origin param so YouTube validates via Referer header cleanly
      }
    }
  }

  const cleanId = encodeURIComponent(videoId.trim());
  return `${baseHost}/embed/${cleanId}?${params.toString()}`;
}

/**
 * Resolve direct playable audio/video CDN stream URL inside Chrome Extension context
 * (using MV3 host_permissions + declarativeNetRequest + parallel ANDROID_VR / IOS / ANDROID Innertube player clients).
 */
export async function resolveYouTubeStreamDirect(
  videoId: string,
  kind: 'audio' | 'video' = 'audio'
): Promise<DirectYtStreamInfo | null> {
  if (!videoId) return null;
  const cacheKey = `${videoId}:${kind}`;
  const cached = directStreamCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.info;
  }

  const clients = [
    {
      clientName: 'ANDROID_VR',
      clientVersion: '1.60.19',
      hdrId: '28',
      extra: {
        deviceMake: 'Oculus',
        deviceModel: 'Quest 3',
        osName: 'Android',
        osVersion: '12L',
        androidSdkVersion: 32,
      },
    },
    {
      clientName: 'IOS',
      clientVersion: '20.10.4',
      hdrId: '5',
      extra: {},
    },
    {
      clientName: 'ANDROID',
      clientVersion: '20.10.38',
      hdrId: '3',
      extra: { androidSdkVersion: 34 },
    },
  ];

  const tryClient = async (c: (typeof clients)[number]): Promise<DirectYtStreamInfo> => {
    const resp = await fetch(
      `https://www.youtube.com/youtubei/v1/player?prettyPrint=false&semiiClient=${c.clientName}`,
      {
        method: 'POST',
        credentials: 'omit',
        headers: {
          'Content-Type': 'application/json',
          'X-YouTube-Client-Name': c.hdrId,
          'X-YouTube-Client-Version': c.clientVersion,
        },
        body: JSON.stringify({
          videoId,
          contentCheckOk: true,
          racyCheckOk: true,
          context: {
            client: {
              clientName: c.clientName,
              clientVersion: c.clientVersion,
              ...c.extra,
              hl: 'en',
              gl: 'US',
            },
          },
        }),
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!resp.ok) throw new Error('HTTP ' + resp.status);

    const json = (await resp.json()) as {
      videoDetails?: { lengthSeconds?: string; title?: string; author?: string };
      streamingData?: {
        formats?: Array<{ url?: string; mimeType?: string; qualityLabel?: string; height?: number }>;
        adaptiveFormats?: Array<{ url?: string; mimeType?: string; bitrate?: number }>;
      };
    };

    const muxed = (json.streamingData?.formats || []).filter((f) => Boolean(f.url));
    const adaptive = (json.streamingData?.adaptiveFormats || []).filter((f) => Boolean(f.url));
    const durationSec = Number(json.videoDetails?.lengthSeconds || 0) || 210;

    let pickedUrl: string | undefined;
    let pickedMime = kind === 'audio' ? 'audio/mp4' : 'video/mp4';

    if (kind === 'audio') {
      const audioOnly = adaptive.filter((f) => (f.mimeType || '').startsWith('audio/'));
      const mp4a = audioOnly
        .filter((f) => (f.mimeType || '').includes('mp4a'))
        .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
      const anyAudio = [...audioOnly].sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
      const pick = mp4a[0] || anyAudio[0] || muxed[0];
      if (pick?.url) {
        pickedUrl = pick.url;
        pickedMime = pick.mimeType || 'audio/mp4';
      }
    } else {
      const sortedMuxed = [...muxed].sort((a, b) => (b.height || 360) - (a.height || 360));
      const bestMuxed = sortedMuxed[0];
      if (bestMuxed?.url) {
        pickedUrl = bestMuxed.url;
        pickedMime = bestMuxed.mimeType || 'video/mp4';
      }
    }

    if (!pickedUrl) throw new Error('No direct URL');

    const info: DirectYtStreamInfo = {
      streamUrl: pickedUrl,
      mimeType: pickedMime,
      durationSec,
      title: json.videoDetails?.title,
      author: json.videoDetails?.author,
    };
    directStreamCache.set(cacheKey, { expiresAt: Date.now() + 12 * 60_000, info });
    return info;
  };

  try {
    return await Promise.any(clients.map(tryClient));
  } catch {
    return null;
  }
}

export function getCachedYouTubeStream(
  videoId: string,
  kind: 'audio' | 'video' = 'audio',
  quality = '720p'
): DirectYtStreamInfo | null {
  if (!videoId) return null;
  const now = Date.now();
  const keys = isExtensionContext()
    ? [`${videoId}:${kind}:ext`, `${videoId}:${kind}`]
    : [`${videoId}:${kind}:${quality}:web`, `${videoId}:${kind}`];
  for (const key of keys) {
    const cached = directStreamCache.get(key);
    if (cached && cached.expiresAt > now) {
      return cached.info;
    }
  }
  return null;
}

/**
 * Unified stream resolver for BOTH Chrome Extension (direct Innertube) and Web App (/api/yt/resolve-stream -> Range proxy).
 * Fast-fails within ~4.2s so compliant embed playback starts immediately when bot-gated.
 */
export async function resolveYouTubeStreamUnified(
  videoId: string,
  kind: 'audio' | 'video' = 'audio',
  quality = '720p'
): Promise<DirectYtStreamInfo | null> {
  if (!videoId) return null;
  if (isExtensionContext()) {
    return resolveYouTubeStreamDirect(videoId, kind);
  }
  const webCacheKey = `${videoId}:${kind}:${quality}:web`;
  const cached = directStreamCache.get(webCacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.info;
  }
  try {
    const resp = await fetch(
      `/api/yt/resolve-stream?videoId=${encodeURIComponent(videoId)}&kind=${kind}&quality=${encodeURIComponent(quality)}`,
      { signal: AbortSignal.timeout(1600) }
    );
    if (resp.ok) {
      const data = (await resp.json()) as {
        ok?: boolean;
        proxiedUrl?: string;
        streamUrl?: string;
        mimeType?: string;
        durationSec?: number;
        title?: string;
        author?: string;
        qualityLabel?: string;
      };
      if (data.ok && (data.proxiedUrl || data.streamUrl)) {
        const info: DirectYtStreamInfo = {
          streamUrl: data.proxiedUrl || data.streamUrl || '',
          mimeType: data.mimeType || (kind === 'audio' ? 'audio/mp4' : 'video/mp4'),
          durationSec: data.durationSec || 210,
          title: data.title,
          author: data.author,
          qualityLabel: data.qualityLabel,
        };
        directStreamCache.set(webCacheKey, {
          expiresAt: Date.now() + 12 * 60 * 1000,
          info,
        });
        return info;
      }
    }
  } catch {
    // fall back to embed immediately
  }
  return null;
}

export function sendYtEmbedListening(iframe: HTMLIFrameElement | null, id = 1): void {
  try {
    iframe?.contentWindow?.postMessage(
      JSON.stringify({ event: 'listening', id, channel: 'widget' }),
      '*'
    );
  } catch {
    // ignore
  }
}

export function postYtEmbedCommand(
  iframe: HTMLIFrameElement | null,
  func: string,
  args: unknown[] = []
): void {
  try {
    iframe?.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func, args }),
      '*'
    );
  } catch {
    // ignore
  }
}

export function parseYtEmbedMessage(
  ev: MessageEvent,
  expectedIframe?: HTMLIFrameElement | null
): ParsedYtEmbedMessage | null {
  if (expectedIframe && ev.source && ev.source !== expectedIframe.contentWindow) {
    return null;
  }
  if (
    typeof ev.origin === 'string' &&
    ev.origin &&
    !ev.origin.includes('youtube.com') &&
    !ev.origin.includes('youtube-nocookie.com')
  ) {
    return null;
  }
  let data: Record<string, unknown> | null = null;
  if (typeof ev.data === 'string') {
    if (!ev.data.startsWith('{')) return null;
    try {
      data = JSON.parse(ev.data) as Record<string, unknown>;
    } catch {
      return null;
    }
  } else if (ev.data && typeof ev.data === 'object') {
    data = ev.data as Record<string, unknown>;
  }
  if (!data) return null;

  const eventName = String(data.event || '');
  const info = (data.info && typeof data.info === 'object' ? data.info : {}) as Record<
    string,
    unknown
  >;

  if (eventName === 'onReady') {
    return { type: 'onReady' };
  }
  if (eventName === 'onStateChange') {
    return {
      type: 'onStateChange',
      playerState: typeof data.info === 'number' ? data.info : (info.playerState as number | undefined),
    };
  }
  if (eventName === 'onError') {
    return {
      type: 'onError',
      errorCode: typeof data.info === 'number' ? data.info : Number(info.errorCode || 150),
    };
  }
  if (eventName === 'infoDelivery') {
    return {
      type: 'infoDelivery',
      playerState: typeof info.playerState === 'number' ? info.playerState : undefined,
      currentTime: typeof info.currentTime === 'number' ? info.currentTime : undefined,
      duration: typeof info.duration === 'number' ? info.duration : undefined,
    };
  }
  return null;
}

/**
 * Direct client-side online YouTube Music & Video search.
 * Enables full online search inside the downloaded Chrome Extension
 * (where /api/* localhost backend is absent, using MV3 host_permissions).
 */
export async function searchYouTubeDirect(
  query: string,
  mode: 'music' | 'video' = 'music'
): Promise<DirectYtSearchItem[]> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return [];
  const q = query.trim();
  if (q.length < 2) return [];

  if (mode === 'music') {
    const musicItems = await searchYtMusicInnertube(q);
    if (musicItems.length >= 4) return musicItems;
    const ytInnertube = await searchYouTubeInnertubeWeb(`${q} official audio`);
    if (ytInnertube.length > 0) {
      const merged = [...musicItems];
      for (const item of ytInnertube) {
        if (!merged.some((m) => m.youtubeId === item.youtubeId)) merged.push(item);
      }
      return merged;
    }
    const ytFallback = await searchYouTubeHtml(`${q} official audio`);
    const merged = [...musicItems];
    for (const item of ytFallback) {
      if (!merged.some((m) => m.youtubeId === item.youtubeId)) merged.push(item);
    }
    return merged;
  }

  const innertubeVid = await searchYouTubeInnertubeWeb(q);
  if (innertubeVid.length > 0) return innertubeVid;
  return searchYouTubeHtml(q);
}

export async function fetchLyricsDirect(
  title: string,
  artist: string
): Promise<DirectLyricLine[]> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return [];
  try {
    const q = `${title} ${artist}`.trim();
    const resp = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`, {
      signal: AbortSignal.timeout(5500),
    });
    if (!resp.ok) return [];
    const list = (await resp.json()) as Array<{ syncedLyrics?: string; plainLyrics?: string }>;
    const first = Array.isArray(list)
      ? list.find((r) => Boolean(r.syncedLyrics)) || list[0]
      : undefined;
    if (!first) return [];

    if (first.syncedLyrics) {
      const lines: DirectLyricLine[] = [];
      for (const raw of first.syncedLyrics.split('\n')) {
        const m = raw.match(/\[(\d{1,2}):(\d{2})(?:\.\d+)?\]\s*(.*)/);
        if (m) {
          const text = m[3].trim();
          if (text) lines.push({ time: Number(m[1]) * 60 + Number(m[2]), text });
        }
      }
      if (lines.length > 0) return lines;
    }

    if (first.plainLyrics) {
      return first.plainLyrics
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 40)
        .map((text, idx) => ({ time: idx * 6, text }));
    }
    return [];
  } catch {
    return [];
  }
}

export async function searchWebDirect(query: string): Promise<DirectWebSearchResponse> {
  const results: DirectWebSearchResponse['results'] = [];
  let instantAnswer: DirectWebSearchResponse['instantAnswer'] = null;

  const [wikiRes, ddgRes] = await Promise.allSettled([
    fetch(
      `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
        query
      )}&limit=6&namespace=0&format=json&origin=*`,
      { signal: AbortSignal.timeout(5000) }
    ),
    fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`, {
      signal: AbortSignal.timeout(6000),
    }),
  ]);

  if (wikiRes.status === 'fulfilled' && wikiRes.value.ok) {
    try {
      const tuple = (await wikiRes.value.json()) as [string, string[], string[], string[]];
      const titles = tuple[1] || [];
      const descs = tuple[2] || [];
      const urls = tuple[3] || [];
      if (titles[0] && urls[0]) {
        const sumResp = await fetch(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titles[0])}`,
          { signal: AbortSignal.timeout(3500) }
        ).catch(() => null);
        if (sumResp?.ok) {
          const sumJson = (await sumResp.json()) as {
            title?: string;
            extract?: string;
            content_urls?: { desktop?: { page?: string } };
          };
          if (sumJson.extract) {
            instantAnswer = {
              title: sumJson.title || titles[0],
              summary: sumJson.extract,
              url: sumJson.content_urls?.desktop?.page || urls[0],
            };
          }
        }
      }
      for (let i = 0; i < titles.length; i++) {
        if (!urls[i]) continue;
        results.push({
          title: titles[i],
          url: urls[i],
          snippet: descs[i] || 'Wikipedia article',
          displayUrl: urls[i],
        });
      }
    } catch {
      // ignore
    }
  }

  if (ddgRes.status === 'fulfilled' && ddgRes.value.ok) {
    try {
      const html = await ddgRes.value.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      doc.querySelectorAll('.result').forEach((node) => {
        const a = node.querySelector<HTMLAnchorElement>('.result__a');
        const snip = node.querySelector('.result__snippet')?.textContent?.trim() || '';
        const href = a?.getAttribute('href') || '';
        const title = a?.textContent?.trim() || '';
        if (!title || !href) return;
        let realUrl = href;
        const uddg = href.match(/[?&]uddg=([^&]+)/);
        if (uddg?.[1]) realUrl = decodeURIComponent(uddg[1]);
        if (!realUrl.startsWith('http')) return;
        if (!results.some((r) => r.url === realUrl)) {
          results.push({
            title,
            url: realUrl,
            snippet: snip || title,
            displayUrl: realUrl,
          });
        }
      });
    } catch {
      // ignore
    }
  }

  return { results, instantAnswer };
}
