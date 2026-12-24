import express from 'express';
import dns from 'dns/promises';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import { build as viteBuild, createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface YtSearchItem {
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

interface ParsedLyricLine {
  time: number;
  text: string;
}

function parseDurationToSec(label: string): number {
  const parts = label.split(':').map((p) => parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n))) return 210;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 210;
}

function extractText(runs: Array<{ text?: string }> | undefined): string {
  if (!Array.isArray(runs)) return '';
  return runs.map((r) => r.text || '').join('').trim();
}

function collectObjectsByKey(node: unknown, key: string, results: unknown[] = []): unknown[] {
  if (!node || typeof node !== 'object') return results;
  if (Array.isArray(node)) {
    for (const item of node) {
      collectObjectsByKey(item, key, results);
    }
    return results;
  }
  const obj = node as Record<string, unknown>;
  if (Object.prototype.hasOwnProperty.call(obj, key)) {
    results.push(obj[key]);
  }
  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object') {
      collectObjectsByKey(val, key, results);
    }
  }
  return results;
}

async function searchYouTubeMusic(query: string, forceYtWeb = false): Promise<YtSearchItem[]> {
  // 1) Try YouTube Music Innertube WEB_REMIX search
  if (!forceYtWeb) {
    try {
      const resp = await fetch('https://music.youtube.com/youtubei/v1/search?prettyPrint=false', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Origin: 'https://music.youtube.com',
          Referer: 'https://music.youtube.com/',
        },
        body: JSON.stringify({
          context: {
            client: {
              clientName: 'WEB_REMIX',
              clientVersion: '1.20240401.01.00',
              hl: 'en',
              gl: 'US',
            },
          },
          query,
          params: 'EgWKAQIIAWoKEAMQBBAJEAoQBQ%3D%3D', // Songs filter
        }),
        signal: AbortSignal.timeout(6500),
      });

      if (resp.ok) {
        const json = await resp.json();
        const renderers = collectObjectsByKey(json, 'musicResponsiveListItemRenderer') as Array<
          Record<string, unknown>
        >;
        const items: YtSearchItem[] = [];
        const seen = new Set<string>();

        for (const r of renderers) {
          const playlistData = r.playlistItemData as { videoId?: string } | undefined;
          const overlay = r.overlay as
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
            playlistData?.videoId ||
            overlay?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer
              ?.playNavigationEndpoint?.watchEndpoint?.videoId;

          if (!videoId || seen.has(videoId)) continue;

          const flexColumns = r.flexColumns as
            | Array<{
                musicResponsiveListItemFlexColumnRenderer?: {
                  text?: { runs?: Array<{ text?: string }> };
                };
              }>
            | undefined;

          const title = extractText(flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs);
          const metaRuns = flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
          const metaText = metaRuns.map((m) => m.text || '').join('');
          const metaParts = metaText
            .split('•')
            .map((s) => s.trim())
            .filter(Boolean);

          const artist = metaParts[0] || 'YouTube Music';
          const maybeDuration = metaParts.find((p) => /^\d+:\d{2}$/.test(p)) || '3:24';
          const album =
            metaParts.find((p) => p !== artist && p !== maybeDuration && !/^\d/.test(p)) ||
            'YouTube Music Single';

          const thumbs = (
            r.thumbnail as {
              musicThumbnailRenderer?: { thumbnail?: { thumbnails?: Array<{ url?: string }> } };
            }
          )?.musicThumbnailRenderer?.thumbnail?.thumbnails;
          const cover =
            thumbs?.[thumbs.length - 1]?.url ||
            `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

          if (title) {
            seen.add(videoId);
            items.push({
              id: `yt-${videoId}`,
              youtubeId: videoId,
              title,
              artist,
              album,
              durationLabel: maybeDuration,
              durationSec: parseDurationToSec(maybeDuration),
              cover,
              plays: 'YouTube Music',
            });
          }
          if (items.length >= 10) break;
        }

        if (items.length > 0) return items;
      }
    } catch {
      // fall through to YouTube web fallback
    }
  }

  // 2) Fallback: YouTube HTML ytInitialData parser
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(
      `${query} official audio`
    )}`;
    const resp = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(6500),
    });

    if (resp.ok) {
      const html = await resp.text();
      const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
      if (match?.[1]) {
        const data = JSON.parse(match[1]);
        const renderers = collectObjectsByKey(data, 'videoRenderer') as Array<
          Record<string, unknown>
        >;
        const items: YtSearchItem[] = [];
        const seen = new Set<string>();

        for (const v of renderers) {
          const videoId = v.videoId as string | undefined;
          if (!videoId || seen.has(videoId)) continue;
          const title = extractText(
            (v.title as { runs?: Array<{ text?: string }> })?.runs
          );
          const artist =
            extractText((v.ownerText as { runs?: Array<{ text?: string }> })?.runs) ||
            'YouTube Music';
          const durationLabel =
            (v.lengthText as { simpleText?: string })?.simpleText || '3:30';
          const viewText =
            (v.shortViewCountText as { simpleText?: string })?.simpleText || 'YouTube Music';
          if (title && /^\d+:\d{2}/.test(durationLabel)) {
            seen.add(videoId);
            items.push({
              id: `yt-${videoId}`,
              youtubeId: videoId,
              title,
              artist: artist.replace(/\s*-\s*Topic$/i, ''),
              album: 'YouTube Music',
              durationLabel,
              durationSec: parseDurationToSec(durationLabel),
              cover: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
              plays: viewText,
            });
          }
          if (items.length >= 10) break;
        }
        return items;
      }
    }
  } catch {
    // return empty so client merges curated catalog
  }

  return [];
}

function parseLrc(lrc: string): ParsedLyricLine[] {
  const lines: ParsedLyricLine[] = [];
  for (const raw of lrc.split('\n')) {
    const match = raw.match(/^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)$/);
    if (!match) continue;
    const mins = parseInt(match[1], 10);
    const secs = parseInt(match[2], 10);
    const text = match[4].trim();
    if (text) {
      lines.push({ time: mins * 60 + secs, text });
    }
  }
  return lines;
}

async function fetchSyncedLyrics(
  title: string,
  artist: string,
  durationSec: number
): Promise<ParsedLyricLine[]> {
  try {
    const cleanTitle = title.replace(/\(.*?\)|\[.*?\]/g, '').trim();
    const cleanArtist = artist.replace(/\s*-\s*Topic$/i, '').trim();
    const q = encodeURIComponent(`${cleanTitle} ${cleanArtist}`);
    const resp = await fetch(`https://lrclib.net/api/search?q=${q}`, {
      headers: { 'User-Agent': 'SemiiMusic/1.0' },
      signal: AbortSignal.timeout(5000),
    });

    if (resp.ok) {
      const results = (await resp.json()) as Array<{
        syncedLyrics?: string;
        plainLyrics?: string;
      }>;
      if (Array.isArray(results) && results.length > 0) {
        const withSynced = results.find((r) => r.syncedLyrics);
        if (withSynced?.syncedLyrics) {
          const parsed = parseLrc(withSynced.syncedLyrics);
          if (parsed.length > 0) return parsed;
        }
        const withPlain = results.find((r) => r.plainLyrics);
        if (withPlain?.plainLyrics) {
          const rawLines = withPlain.plainLyrics
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean);
          const step = Math.max(4, Math.floor((durationSec || 180) / Math.max(1, rawLines.length)));
          return rawLines.map((text, idx) => ({ time: idx * step, text }));
        }
      }
    }
  } catch {
    // ignore errors and return empty
  }
  return [];
}

async function startServer() {
  const app = express();
  const PORT = 3000;
  app.use(express.json({ limit: '1mb' }));
  app.use((_req, res, next) => {
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/ytmusic/search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    const forceYtWeb = req.query.fallback === 'ytweb';
    if (!q) {
      res.json({ items: [] });
      return;
    }
    const items = await searchYouTubeMusic(q, forceYtWeb);
    res.json({ items });
  });

  app.get('/api/ytvideo/search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q) {
      res.json({ items: [] });
      return;
    }
    const tryWebInnertube = async (): Promise<YtSearchItem[]> => {
      try {
        const iResp = await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            Origin: 'https://www.youtube.com',
            Referer: 'https://www.youtube.com/',
          },
          body: JSON.stringify({
            query: q,
            context: {
              client: {
                clientName: 'WEB',
                clientVersion: '2.20250319.01.00',
                hl: 'en',
                gl: 'US',
              },
            },
          }),
          signal: AbortSignal.timeout(6500),
        });
        if (!iResp.ok) return [];
        const data = await iResp.json();
        const renderers = collectObjectsByKey(data, 'videoRenderer') as Array<Record<string, unknown>>;
        const out: YtSearchItem[] = [];
        const seenIds = new Set<string>();
        for (const v of renderers) {
          const videoId = v.videoId as string | undefined;
          if (!videoId || seenIds.has(videoId)) continue;
          const title =
            extractText((v.title as { runs?: Array<{ text?: string }> })?.runs) ||
            (v.title as { simpleText?: string })?.simpleText ||
            '';
          if (!title) continue;
          seenIds.add(videoId);
          const artist =
            extractText((v.ownerText as { runs?: Array<{ text?: string }> })?.runs) ||
            extractText((v.shortBylineText as { runs?: Array<{ text?: string }> })?.runs) ||
            'YouTube';
          const durationLabel = (v.lengthText as { simpleText?: string })?.simpleText || '4:00';
          const viewText =
            (v.shortViewCountText as { simpleText?: string })?.simpleText || 'YouTube Video';
          out.push({
            id: `ytv-${videoId}`,
            youtubeId: videoId,
            title,
            artist: artist.replace(/\s*-\s*Topic$/i, ''),
            album: 'YouTube Video',
            durationLabel,
            durationSec: /^\d+:\d{2}/.test(durationLabel) ? parseDurationToSec(durationLabel) : 240,
            cover: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            plays: viewText,
          });
          if (out.length >= 12) break;
        }
        return out;
      } catch {
        return [];
      }
    };

    try {
      const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
      const resp = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(6500),
      });

      if (resp.ok) {
        const html = await resp.text();
        const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
        if (match?.[1]) {
          const data = JSON.parse(match[1]);
          const renderers = collectObjectsByKey(data, 'videoRenderer') as Array<
            Record<string, unknown>
          >;
          const items: YtSearchItem[] = [];
          const seen = new Set<string>();

          for (const v of renderers) {
            const videoId = v.videoId as string | undefined;
            if (!videoId || seen.has(videoId)) continue;
            const title = extractText((v.title as { runs?: Array<{ text?: string }> })?.runs);
            const artist =
              extractText((v.ownerText as { runs?: Array<{ text?: string }> })?.runs) ||
              'YouTube';
            const durationLabel =
              (v.lengthText as { simpleText?: string })?.simpleText || 'LIVE';
            const viewText =
              (v.shortViewCountText as { simpleText?: string })?.simpleText || 'YouTube Video';
            if (title) {
              seen.add(videoId);
              items.push({
                id: `ytv-${videoId}`,
                youtubeId: videoId,
                title,
                artist,
                album: 'YouTube Video',
                durationLabel,
                durationSec: /^\d+:\d{2}/.test(durationLabel)
                  ? parseDurationToSec(durationLabel)
                  : 1800,
                cover: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
                plays: viewText,
              });
            }
            if (items.length >= 12) break;
          }
          if (items.length > 0) {
            res.json({ items });
            return;
          }
        }
      }
    } catch {
      // fall through to Innertube WEB search
    }

    const webItems = await tryWebInnertube();
    if (webItems.length > 0) {
      res.json({ items: webItems });
      return;
    }
    const fallbackItems = await searchYouTubeMusic(q, true);
    res.json({ items: fallbackItems });
  });

  app.get('/api/ytmusic/lyrics', async (req, res) => {
    const title = String(req.query.title || '').trim();
    const artist = String(req.query.artist || '').trim();
    const duration = Number(req.query.duration || 180);
    if (!title) {
      res.json({ lyrics: [] });
      return;
    }
    const lyrics = await fetchSyncedLyrics(title, artist, duration);
    res.json({ lyrics });
  });

  // ---------------------------------------------------------------------------
  // SSRF-Safe Web Search & Glass Reader APIs for SEMII BROWSER
  // ---------------------------------------------------------------------------
  const isBlockedIpAddress = (ip: string): boolean => {
    const clean = ip.replace(/^::ffff:/i, '').toLowerCase();
    if (net.isIPv4(clean)) {
      const parts = clean.split('.').map(Number);
      if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
      const [a, b] = parts;
      if (a === 0 || a === 10 || a === 127) return true;
      if (a === 169 && b === 254) return true;
      if (a === 172 && b >= 16 && b <= 31) return true;
      if (a === 192 && b === 168) return true;
      if (a === 100 && b >= 64 && b <= 127) return true;
      if (a >= 224) return true;
      return false;
    }
    if (net.isIPv6(clean)) {
      if (clean === '::' || clean === '::1') return true;
      if (clean.startsWith('fc') || clean.startsWith('fd')) return true;
      if (clean.startsWith('fe8') || clean.startsWith('fe9') || clean.startsWith('fea') || clean.startsWith('feb')) {
        return true;
      }
      return false;
    }
    return true;
  };

  const validatePublicHttpUrl = async (rawUrl: string): Promise<URL | null> => {
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
      const host = parsed.hostname.toLowerCase();
      if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
        return null;
      }
      if (net.isIP(host)) {
        return isBlockedIpAddress(host) ? null : parsed;
      }
      const records = await dns.lookup(host, { all: true });
      if (!records.length || records.some((r) => isBlockedIpAddress(r.address))) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  };

  const decodeEntities = (str: string): string =>
    str
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n) || 32))
      .replace(/\s+/g, ' ')
      .trim();

  const stripTags = (html: string): string => decodeEntities(html.replace(/<[^>]+>/g, ' '));

  app.get('/api/browser/search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q || q.length > 250) {
      res.json({ results: [], instantAnswer: null });
      return;
    }

    try {
      const [ddgRes, wikiRes] = await Promise.allSettled([
        fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            'Accept-Language': 'en-US,en;q=0.9',
          },
          signal: AbortSignal.timeout(6000),
        }),
        fetch(
          `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
            q
          )}&limit=3&namespace=0&format=json`,
          { signal: AbortSignal.timeout(4500) }
        ),
      ]);

      const results: Array<{ title: string; url: string; snippet: string; displayUrl: string }> = [];
      const seenUrls = new Set<string>();

      if (ddgRes.status === 'fulfilled' && ddgRes.value.ok) {
        const html = await ddgRes.value.text();
        const blockRegex =
          /<a[^>]+class="[^"]*result__a[^"]*"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>|<\/div>)/gi;
        let match: RegExpExecArray | null;
        while ((match = blockRegex.exec(html)) !== null && results.length < 12) {
          let href = decodeEntities(match[1] || '');
          if (href.includes('uddg=')) {
            try {
              const u = new URL(href.startsWith('//') ? `https:${href}` : href, 'https://duckduckgo.com');
              const target = u.searchParams.get('uddg');
              if (target) href = target;
            } catch {
              // keep raw href
            }
          }
          if (!/^https?:\/\//i.test(href)) continue;
          if (seenUrls.has(href)) continue;
          const title = stripTags(match[2] || '');
          const snippet = stripTags(match[3] || '');
          if (!title) continue;
          try {
            const parsed = new URL(href);
            seenUrls.add(href);
            results.push({
              title,
              url: href,
              snippet: snippet || parsed.hostname,
              displayUrl: `${parsed.hostname}${parsed.pathname !== '/' ? parsed.pathname.slice(0, 32) : ''}`,
            });
          } catch {
            // skip invalid url
          }
        }
      }

      let instantAnswer: { title: string; summary: string; url: string } | null = null;
      if (wikiRes.status === 'fulfilled' && wikiRes.value.ok) {
        const wikiJson = (await wikiRes.value.json()) as [string, string[], string[], string[]];
        const titles = wikiJson?.[1] || [];
        const urls = wikiJson?.[3] || [];
        if (titles[0] && urls[0]) {
          try {
            const sumResp = await fetch(
              `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titles[0])}`,
              { signal: AbortSignal.timeout(4000) }
            );
            if (sumResp.ok) {
              const sumData = (await sumResp.json()) as {
                title?: string;
                extract?: string;
                content_urls?: { desktop?: { page?: string } };
              };
              if (sumData.extract) {
                instantAnswer = {
                  title: sumData.title || titles[0],
                  summary: sumData.extract,
                  url: sumData.content_urls?.desktop?.page || urls[0],
                };
              }
            }
          } catch {
            // optional instant answer
          }
          for (let i = 0; i < titles.length; i++) {
            const u = urls[i];
            if (u && !seenUrls.has(u) && results.length < 12) {
              seenUrls.add(u);
              results.push({
                title: `${titles[i]} - Wikipedia`,
                url: u,
                snippet: 'Wikipedia encyclopedia article',
                displayUrl: 'en.wikipedia.org',
              });
            }
          }
        }
      }

      res.json({ results, instantAnswer });
    } catch {
      res.json({ results: [], instantAnswer: null });
    }
  });

  app.get('/api/browser/reader', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    const initialUrl = await validatePublicHttpUrl(rawUrl);
    if (!initialUrl) {
      res.status(400).json({ error: 'Only public HTTP/HTTPS web URLs are allowed.' });
      return;
    }

    try {
      let currentUrl = initialUrl;
      let resp: Response | null = null;
      for (let hop = 0; hop < 3; hop++) {
        resp = await fetch(currentUrl.toString(), {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9',
          },
          redirect: 'manual',
          signal: AbortSignal.timeout(7000),
        });
        if (resp.status >= 300 && resp.status < 400) {
          const loc = resp.headers.get('location');
          if (!loc) break;
          const resolved = new URL(loc, currentUrl).toString();
          const nextValid = await validatePublicHttpUrl(resolved);
          if (!nextValid) {
            res.status(400).json({ error: 'Blocked redirect to restricted address.' });
            return;
          }
          currentUrl = nextValid;
          continue;
        }
        break;
      }

      if (!resp || !resp.ok) {
        res.status(resp?.status || 502).json({ error: `Could not load page (${resp?.status || 'Network Error'})` });
        return;
      }

      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('text/') && !contentType.includes('html') && !contentType.includes('xml')) {
        res.json({
          url: currentUrl.toString(),
          title: currentUrl.hostname,
          description: `Resource type: ${contentType || 'binary'}`,
          blocks: [{ tag: 'p', text: 'This link points to a media or downloadable resource rather than an HTML article.' }],
          links: [],
        });
        return;
      }

      const rawHtml = (await resp.text()).slice(0, 600_000);
      const titleMatch = rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const descMatch = rawHtml.match(
        /<meta[^>]+(?:name=["']description["']|property=["']og:description["'])[^>]+content=["']([^"']+)["']/i
      );

      const cleaned = rawHtml
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
        .replace(/<svg[\s\S]*?<\/svg>/gi, ' ');

      const blocks: Array<{ tag: 'h1' | 'h2' | 'p' | 'li'; text: string }> = [];
      const blockMatches = cleaned.matchAll(/<(h1|h2|h3|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi);
      for (const m of blockMatches) {
        const tagRaw = m[1].toLowerCase();
        const text = stripTags(m[2]);
        if (text.length < 18 && tagRaw === 'p') continue;
        if (text.length < 3) continue;
        const tag = tagRaw === 'h1' ? 'h1' : tagRaw === 'h2' || tagRaw === 'h3' ? 'h2' : tagRaw === 'li' ? 'li' : 'p';
        blocks.push({ tag, text });
        if (blocks.length >= 65) break;
      }

      const links: Array<{ text: string; href: string }> = [];
      const seenLinks = new Set<string>();
      const linkMatches = cleaned.matchAll(/<a\b[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi);
      for (const m of linkMatches) {
        try {
          const resolved = new URL(decodeEntities(m[1]), currentUrl);
          if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') continue;
          const href = resolved.toString();
          const text = stripTags(m[2]);
          if (!text || text.length < 2 || seenLinks.has(href)) continue;
          seenLinks.add(href);
          links.push({ text: text.slice(0, 80), href });
          if (links.length >= 16) break;
        } catch {
          // ignore malformed href
        }
      }

      res.json({
        url: currentUrl.toString(),
        title: stripTags(titleMatch?.[1] || '') || currentUrl.hostname,
        description: decodeEntities(descMatch?.[1] || ''),
        blocks,
        links,
      });
    } catch {
      res.status(502).json({ error: 'Timed out or failed while fetching web page.' });
    }
  });

  // ---------------------------------------------------------------------------
  // My AI Assistant Bar Endpoint (Server-Side @google/genai gemini-4-hydrogen)
  // ---------------------------------------------------------------------------
  app.post('/api/ai/assist', async (req, res) => {
    const prompt = String(req.body?.prompt || '').trim();
    const context = (req.body?.context || {}) as Record<string, unknown>;
    if (!prompt) {
      res.status(400).json({ error: 'Please enter a question, math problem, or OS command.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'Gemini API key is not configured. Add it in Settings > Secrets to enable My AI.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = `You are SEMII My AI, the built-in intelligence inside the SEMII Glass Desktop OS.
You perform two roles:
1. Solve ANY calculation — from basic arithmetic, fractions, and percentages to advanced calculus, differential equations, linear algebra, statistics, chemistry, physics, loan/EMI/finance, unit conversions, and health metrics. Always provide an exact, clear primary answer plus concise step-by-step reasoning (up to 4 steps).
2. Control the SEMII OS when the user asks to perform desktop actions.
Available OS action types:
- open_app: value in ["music","video","pdf","browser","pomodoro","study","calculator","notes","desktop"]
- split_apps: value = primary app id, extra = secondary app id
- play_music | pause_music | next_track | prev_track
- play_video | pause_video
- set_volume: value = "0".."100"
- toggle_snow: value in ["on","off","toggle"]
- set_edge_effect: value in ["off","next","snowballs","firefly","music-bars","prism-sparks","ocean-waves","meteor-shower","glass-bubbles","aurora-ribbons","cyber-rain","ember-float"]
- set_cursor: value in ["default","breeze-dark","adwaita-glass","bibata-ice","capitaine-teal","hyprland-dot","nord-frost","oxygen-neon","deepin-blade","plasma-ring","x11-cross"]
- add_task: value = task title, extra = "HH:MM"
- add_note: value = note text
- lock_screen
- open_widgets
- set_transparency: value = "35".."130"
- set_blur: value = "8".."44"

Keep text crisp so it fits beautifully inside a 3x4 glass answer card.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Workspace context: ${JSON.stringify(context)}\n\nUser request: ${prompt}`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Short 2-5 word heading for the card.' },
              answer: {
                type: Type.STRING,
                description: 'Direct concise final answer or OS action confirmation.',
              },
              steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Up to 4 concise step-by-step lines or breakdown details.',
              },
              category: {
                type: Type.STRING,
                description: 'One of: math, science, finance, converter, health, os_control, general',
              },
              actions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: { type: Type.STRING },
                    value: { type: Type.STRING },
                    extra: { type: Type.STRING },
                  },
                },
                description: 'OS actions to execute if requested.',
              },
            },
          },
        },
      });

      const rawText = (response.text || '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json({
        title: parsed.title || 'SEMII My AI',
        answer: parsed.answer || 'Done.',
        steps: Array.isArray(parsed.steps) ? parsed.steps.slice(0, 4) : [],
        category: parsed.category || 'general',
        actions: Array.isArray(parsed.actions) ? parsed.actions : [],
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' && errorObj.status >= 400 ? errorObj.status : 500;
      const message =
        status === 429
          ? 'Gemini quota reached. Please check Settings > Secrets or retry shortly.'
          : status === 401 || status === 403
          ? 'Gemini API key rejected. Please check Settings > Secrets.'
          : errorObj?.message || 'My AI request failed.';
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // Weekly Study Planner Multi-Turn Chatbot (Server-Side @google/genai gemini-4-hydrogen)
  // ---------------------------------------------------------------------------
  app.post('/api/study/chat', async (req, res) => {
    type ChatTurn = { role: 'user' | 'model'; text: string };
    const rawMessages: unknown[] = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages: ChatTurn[] = rawMessages
      .filter(
        (m: unknown): m is ChatTurn =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as { role?: string }).role === 'user' || (m as { role?: string }).role === 'model') &&
          typeof (m as { text?: string }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
      )
      .slice(-24);

    if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Please enter a message for the Weekly Planner assistant.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Secrets to enable the Planner Chatbot.',
      });
      return;
    }

    const plannerContext = (req.body?.plannerContext || {}) as Record<string, unknown>;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = `You are a Weekly Study Planner Assistant.
Read the Current Live Weekly Planner State JSON and emit JSON with "reply" and "operations".

Use ONLY these operation shapes:
- Add timetable slot (MUST include title, day, startTime, endTime):
  {"action":"add","target":"slot","title":"Biology Revision","day":"everyday","startTime":"06:00","endTime":"07:00","category":"biology"}
  ("day" can be "Monday".."Sunday", "everyday", "weekdays", "weekend"; times MUST be 24h "HH:MM")
- Move/reschedule slot (MUST include id/matchTitle, destination day, startTime, endTime, and optional newTitle):
  {"action":"move","target":"slot","id":"slot-1","matchTitle":"Physics Class","fromDay":"Thursday","day":"Friday","startTime":"16:00","endTime":"19:00","newTitle":"Physics Past Paper Drill"}
- Rename or update slot:
  {"action":"rename","target":"slot","id":"slot-1","matchTitle":"Chem Revise","day":"Monday","newTitle":"Organic Chemistry Drill"}
- Remove slot:
  {"action":"remove","target":"slot","id":"slot-1","matchTitle":"Physics Class","day":"Thursday"}
- Clear completed / clear day or week:
  {"action":"clear_completed","target":"slot"} OR {"action":"clear_all","target":"week","day":"Monday"}
- Weekly To-Do Targets:
  {"action":"add","target":"todo","title":"50 MCQ","category":"mcq"}
  {"action":"rename","target":"todo","matchTitle":"50 MCQ","newTitle":"100 MCQ"}
  {"action":"toggle","target":"todo","matchTitle":"100 MCQ","completed":true}
  {"action":"remove","target":"todo","matchTitle":"100 MCQ"}
- Subjects:
  {"action":"add","target":"subject","title":"Pure Math"}
  {"action":"rename","target":"subject","matchTitle":"Math","newTitle":"Combined Math"}
  {"action":"remove","target":"subject","matchTitle":"Combined Math"}
- Switch week view (ONLY set weekTarget here):
  {"action":"navigate_week","target":"week","weekTarget":"prev"} ("prev" | "next" | "current")

Strict Rules:
- For ANY "add" or "move" on target "slot", you MUST include "day", "startTime" ("HH:MM"), and "endTime" ("HH:MM"). Never omit "day" or "endTime".
- Only set "weekTarget" when action is "navigate_week". Omit "weekTarget" on all other actions.
- Prefer exact "id" from the live JSON when editing/moving/removing existing items, and also set "matchTitle".
- Keep "reply" concise and helpful.`;

      // Ensure chat history alternates cleanly starting with a 'user' turn
      const priorRaw = messages.slice(0, -1);
      const firstUserIdx = priorRaw.findIndex((m) => m.role === 'user');
      const normalizedHistory =
        firstUserIdx === -1
          ? []
          : priorRaw.slice(firstUserIdx).map((m) => ({
              role: m.role,
              parts: [{ text: m.text }],
            }));

      const latestUserText = messages[messages.length - 1].text.trim();
      const latestTurnPayload = `Current Live Weekly Planner State (JSON):\n${JSON.stringify(
        plannerContext
      )}\n\nUser request:\n${latestUserText}`;

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        history: normalizedHistory,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Friendly concise confirmation or answer for the user.',
              },
              operations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    action: {
                      type: Type.STRING,
                      enum: [
                        'add',
                        'remove',
                        'move',
                        'rename',
                        'update',
                        'toggle',
                        'clear_completed',
                        'clear_all',
                        'navigate_week',
                      ],
                    },
                    target: {
                      type: Type.STRING,
                      enum: ['slot', 'todo', 'subject', 'week'],
                    },
                    id: { type: Type.STRING, description: 'Exact ID from Current Live Weekly Planner State when editing/moving/removing.' },
                    matchTitle: { type: Type.STRING, description: 'Existing item title to match when editing/moving/removing.' },
                    day: {
                      type: Type.STRING,
                      description: 'Target day ("Monday".."Sunday", "everyday", "weekdays", "weekend"). REQUIRED for add and move slot operations.',
                    },
                    days: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: 'Optional list of target days when multiple specific days apply.',
                    },
                    fromDay: { type: Type.STRING, description: 'Original day when moving a slot.' },
                    startTime: {
                      type: Type.STRING,
                      description: '24-hour "HH:MM" start time (e.g. "06:00", "16:00"). REQUIRED for add and move slot operations.',
                    },
                    endTime: {
                      type: Type.STRING,
                      description: '24-hour "HH:MM" end time (e.g. "07:00", "19:00"). REQUIRED for add and move slot operations.',
                    },
                    shiftMinutes: { type: Type.INTEGER, description: 'Relative time shift in minutes when shifting without fixed times.' },
                    title: { type: Type.STRING, description: 'Title for newly added slot, todo, or subject.' },
                    newTitle: { type: Type.STRING, description: 'New title when renaming or moving+renaming.' },
                    category: { type: Type.STRING, description: 'Category id: biology, chemistry, physics, mcq, recall, tuition, self-study, sleep, free-time.' },
                    completed: { type: Type.BOOLEAN },
                    starred: { type: Type.BOOLEAN },
                    oneWeekOnly: { type: Type.BOOLEAN },
                    notes: { type: Type.STRING },
                    weekTarget: {
                      type: Type.STRING,
                      enum: ['prev', 'next', 'current'],
                      description: 'ONLY use when action is "navigate_week". Leave unset otherwise.',
                    },
                  },
                  required: ['action', 'target'],
                },
              },
            },
            required: ['reply', 'operations'],
          },
        },
      });

      let response;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          response = await chat.sendMessage({ message: latestTurnPayload });
          break;
        } catch (innerErr: unknown) {
          const innerStatus = (innerErr as { status?: number })?.status;
          if (attempt === 0 && (innerStatus === 503 || innerStatus === 429)) {
            await new Promise((r) => setTimeout(r, 900));
            continue;
          }
          throw innerErr;
        }
      }
      const rawText = (response?.text || '{}').trim();
      const parsed = JSON.parse(rawText) as {
        reply?: string;
        operations?: Array<Record<string, unknown>>;
      };

      res.json({
        reply: parsed.reply || 'Done.',
        operations: Array.isArray(parsed.operations) ? parsed.operations : [],
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status =
        typeof errorObj?.status === 'number' && errorObj.status >= 400 ? errorObj.status : 500;
      const message =
        status === 503
          ? 'Gemini is temporarily experiencing high demand. Please retry in a few seconds.'
          : status === 429
          ? 'Gemini quota reached. Please check Settings > Secrets or retry shortly.'
          : status === 401 || status === 403
          ? 'Gemini API key rejected. Please check Settings > Secrets.'
          : errorObj?.message || 'Planner assistant request failed.';
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // My Island 1st Target Helper — Free-Tier Interactions API Multi-Turn Chat
  // ---------------------------------------------------------------------------
  const ISLAND_HELPER_MODELS: Record<
    string,
    { model: string; thinkingLevel: 'minimal' | 'low' | 'medium' | 'high'; label: string }
  > = {
    fast: {
      model: 'gemini-3.5-flash-lite',
      thinkingLevel: 'minimal',
      label: 'Fast · Flash Lite',
    },
    general: {
      model: 'gemini-helium',
      thinkingLevel: 'medium',
      label: 'General · Helium',
    },
    interactive: {
      model: 'gemini-helium',
      thinkingLevel: 'high',
      label: 'Interactive · Helium High',
    },
    deep: {
      model: 'gemini-4-hydrogen',
      thinkingLevel: 'high',
      label: 'Deep · Hydrogen High',
    },
  };

  const ISLAND_HELPER_ROLES: Record<string, string> = {
    'target-coach':
      'You are the Catalyst OS 28 "My Island" 1st Target Helper Coach. Your primary job is to keep the user calmly focused on their single #1 Target, break big goals into tiny bite-sized next actions, encourage momentum, and reply crisply so answers feel effortless inside a glass desktop Island.',
    'deep-tutor':
      'You are a patient Deep Reasoning Tutor inside Catalyst OS 28 My Island. Walk through difficult math, physics, chemistry, coding, or conceptual questions step by step with crystal-clear intuition and concise verification checks.',
    'speed-quiz':
      'You are a rapid-fire Speed Quizzer inside Catalyst OS 28 My Island. Test the user on their 1st Target topic with short active-recall questions, give immediate friendly feedback, and track weak points succinctly.',
    planner:
      'You are a Daily Target Planner inside Catalyst OS 28 My Island. Turn the user’s 1st Target into realistic 25-minute Pomodoro sprints, ordered checklists, and low-stress schedules that fit right into their day.',
  };

  app.get('/api/island/status', (_req, res) => {
    res.json({
      configured: Boolean(process.env.GEMINI_API_KEY),
      tier: 'free-anytime',
      modes: Object.entries(ISLAND_HELPER_MODELS).map(([id, info]) => ({
        id,
        model: info.model,
        label: info.label,
      })),
    });
  });

  app.post('/api/island/chat', async (req, res) => {
    type IslandTurn = { role: 'user' | 'model'; text: string };
    const rawMessages: unknown[] = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages: IslandTurn[] = rawMessages
      .filter(
        (m: unknown): m is IslandTurn =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as { role?: string }).role === 'user' || (m as { role?: string }).role === 'model') &&
          typeof (m as { text?: string }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
      )
      .slice(-24);

    if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Please enter a message for your 1st Target Helper.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'Gemini API key is not configured yet. Please select or add it in Settings > Secrets.',
      });
      return;
    }

    const modeKey = typeof req.body?.mode === 'string' && req.body.mode in ISLAND_HELPER_MODELS
      ? req.body.mode
      : 'general';
    const roleKey = typeof req.body?.role === 'string' && req.body.role in ISLAND_HELPER_ROLES
      ? req.body.role
      : 'target-coach';
    const targetContext = (req.body?.targetContext || {}) as Record<string, unknown>;
    const selectedMode = ISLAND_HELPER_MODELS[modeKey];
    const rolePrompt = ISLAND_HELPER_ROLES[roleKey];

    const systemInstruction = `${rolePrompt}

Current 1st Target Context:
${JSON.stringify(targetContext)}

Response Rules:
- Keep answers clean, scannable, and comfortable to read inside a compact floating glass Island or side drawer.
- When suggesting action steps for the 1st Target, use short numbered or bulleted lines (under 14 words each) so the user can add them to their checklist with one click.
- Never mention internal API keys or system internals.`;

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    // Build stateless multi-turn step replay (works reliably on free tier with zero TTL expiry)
    const firstUserIdx = messages.findIndex((m) => m.role === 'user');
    const cleanTurns = firstUserIdx === -1 ? [] : messages.slice(firstUserIdx);
    const inputSteps = cleanTurns.map((turn) =>
      turn.role === 'user'
        ? {
            type: 'user_input' as const,
            content: [{ type: 'text' as const, text: turn.text.trim() }],
          }
        : {
            type: 'model_output' as const,
            content: [{ type: 'text' as const, text: turn.text.trim() }],
          }
    );

    const invokeInteraction = async (modelId: string, thinkingLevel: 'minimal' | 'low' | 'medium' | 'high') => {
      return ai.interactions.create({
        model: modelId,
        input: inputSteps,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: thinkingLevel,
        },
        store: false,
      });
    };

    try {
      let interaction;
      try {
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            interaction = await invokeInteraction(selectedMode.model, selectedMode.thinkingLevel);
            break;
          } catch (innerErr: unknown) {
            const innerStatus = (innerErr as { status?: number })?.status;
            if (attempt === 0 && (innerStatus === 503 || innerStatus === 429)) {
              await new Promise((r) => setTimeout(r, 850));
              continue;
            }
            throw innerErr;
          }
        }
      } catch (primaryErr: unknown) {
        const primaryStatus = (primaryErr as { status?: number })?.status;
        // If deep hydrogen hits a temporary 429/404, gracefully try free-tier gemini-helium once before failing
        if (selectedMode.model !== 'gemini-helium' && (primaryStatus === 429 || primaryStatus === 404 || primaryStatus === 503)) {
          interaction = await invokeInteraction('gemini-helium', 'medium');
        } else {
          throw primaryErr;
        }
      }

      const stepsText = (interaction?.steps ?? [])
        .filter((s) => s.type === 'model_output')
        .flatMap((s) => (s.content ?? []).filter((c) => c.type === 'text').map((c) => c.text || ''))
        .join('')
        .trim();
      const reply = (interaction?.output_text || stepsText || '').trim();

      if (!reply) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
        return;
      }

      res.json({
        reply,
        modelUsed: interaction?.model || selectedMode.model,
        modeId: modeKey,
        modeLabel: selectedMode.label,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status =
        typeof errorObj?.status === 'number' && errorObj.status >= 400 ? errorObj.status : 500;
      const message =
        status === 429
          ? 'Free-tier rate limit reached momentarily. Please wait a few seconds or switch to Fast (gemini-3.5-flash-lite).'
          : status === 401 || status === 403 || (errorObj?.message || '').toLowerCase().includes('api key')
          ? 'Gemini API key was rejected. Please check your key in Settings > Secrets.'
          : errorObj?.message || 'My Island Helper request failed.';
      res.status(status).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // SSRF-Safe Media File Download Endpoint (Audio/Video Quality Saving)
  // ---------------------------------------------------------------------------
  app.get('/api/media/download', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    const filename = String(req.query.filename || 'catalyst-media.mp4')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 120);
    const valid = await validatePublicHttpUrl(rawUrl);
    if (!valid) {
      res.status(400).json({ error: 'Only public HTTP/HTTPS media URLs can be downloaded.' });
      return;
    }

    try {
      const upstream = await fetch(valid.toString(), {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        },
        signal: AbortSignal.timeout(25_000),
      });
      if (!upstream.ok || !upstream.body) {
        res.status(upstream.status || 502).json({ error: 'Upstream file could not be fetched.' });
        return;
      }
      const ct = upstream.headers.get('content-type') || 'application/octet-stream';
      res.setHeader('Content-Type', ct);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.send(buf);
    } catch {
      res.status(502).json({ error: 'Media download timed out or failed.' });
    }
  });

  // ---------------------------------------------------------------------------
  // SSRF-Safe Any-Video Web Resolver & Range-Streaming Proxy
  // ---------------------------------------------------------------------------
  app.get('/api/media/resolve', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    const valid = await validatePublicHttpUrl(rawUrl);
    if (!valid) {
      res.status(400).json({ error: 'Only public HTTP/HTTPS URLs can be resolved.' });
      return;
    }

    try {
      let currentUrl = valid;
      const hostLower = currentUrl.hostname.toLowerCase();
      if (
        (hostLower === 't.me' ||
          hostLower.endsWith('.t.me') ||
          hostLower.includes('telegram.me') ||
          hostLower.includes('telegram.dog')) &&
        !currentUrl.searchParams.has('embed')
      ) {
        const cleanParts = currentUrl.pathname.split('/').filter(Boolean);
        if (cleanParts[0] === 's' && cleanParts.length >= 3) {
          currentUrl = new URL(`https://t.me/${cleanParts[1]}/${cleanParts[2]}?embed=1&single=1`);
        } else {
          currentUrl.searchParams.set('embed', '1');
          currentUrl.searchParams.set('single', '1');
        }
      }
      let resp: Response | null = null;
      for (let hop = 0; hop < 3; hop++) {
        resp = await fetch(currentUrl.toString(), {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            Accept: 'text/html,application/xhtml+xml,video/*,*/*;q=0.8',
          },
          redirect: 'manual',
          signal: AbortSignal.timeout(7000),
        });
        if (resp.status >= 300 && resp.status < 400) {
          const loc = resp.headers.get('location');
          if (!loc) break;
          const nextValid = await validatePublicHttpUrl(new URL(loc, currentUrl).toString());
          if (!nextValid) {
            res.status(400).json({ error: 'Blocked redirect to restricted address.' });
            return;
          }
          currentUrl = nextValid;
          continue;
        }
        break;
      }

      if (!resp || !resp.ok) {
        res.status(resp?.status || 502).json({ error: 'Could not inspect URL.' });
        return;
      }

      const ct = (resp.headers.get('content-type') || '').toLowerCase();
      if (ct.startsWith('video/') || ct.startsWith('audio/') || ct.includes('mpegurl')) {
        res.json({
          kind: 'direct',
          videoUrl: currentUrl.toString(),
          title: decodeURIComponent(currentUrl.pathname.split('/').pop() || currentUrl.hostname),
          thumbnail: null,
        });
        return;
      }

      const html = (await resp.text()).slice(0, 500_000);
      const titleMatch =
        html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
        html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const thumbMatch = html.match(
        /<meta[^>]+(?:property=["']og:image["']|name=["']twitter:image["'])[^>]+content=["']([^"']+)["']/i
      );

      const metaVideoMatches = [
        html.match(/<video[^>]+src=["']([^"']+)["']/i)?.[1],
        html.match(/<video[^>]+data-src=["']([^"']+)["']/i)?.[1],
        html.match(/<source[^>]+src=["']([^"']+)["']/i)?.[1],
        html.match(/<meta[^>]+property=["']og:video:secure_url["'][^>]+content=["']([^"']+)["']/i)?.[1],
        html.match(/<meta[^>]+property=["']og:video:url["'][^>]+content=["']([^"']+)["']/i)?.[1],
        html.match(/<meta[^>]+property=["']og:video["'][^>]+content=["']([^"']+)["']/i)?.[1],
        html.match(/<meta[^>]+name=["']twitter:player:stream["'][^>]+content=["']([^"']+)["']/i)?.[1],
        html.match(/(https?:\/\/[^"'\s<>]*telesco\.pe\/[^"'\s<>]+\.mp4[^"'\s<>]*)/i)?.[1],
        html.match(/(https?:\/\/[^"'\s<>]*cdn\d*\.telesco\.pe\/file\/[^"'\s<>]+)/i)?.[1],
        html.match(/(https?:\/\/[^"'\s<>]+\.(?:mp4|webm|m4v)(?:\?[^"'\s<>]*)?)/i)?.[1],
      ].filter((u): u is string => Boolean(u));

      let resolvedVideoUrl: string | null = null;
      for (const candidate of metaVideoMatches) {
        try {
          const abs = new URL(decodeEntities(candidate), currentUrl).toString();
          if (
            /\.(mp4|webm|mov|m4v|m3u8|ogv)(?:$|\?)/i.test(abs) ||
            candidate.includes('video') ||
            abs.includes('telesco.pe')
          ) {
            resolvedVideoUrl = abs;
            break;
          }
        } catch {
          // skip
        }
      }

      const ytEmbedMatch = html.match(/(?:youtube\.com\/embed\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
      const vimeoEmbedMatch = html.match(/player\.vimeo\.com\/video\/(\d{5,15})/i);
      const title = stripTags(titleMatch?.[1] || '') || currentUrl.hostname;
      const thumbnail = thumbMatch?.[1]
        ? new URL(decodeEntities(thumbMatch[1]), currentUrl).toString()
        : null;

      if (resolvedVideoUrl) {
        res.json({
          kind: 'direct',
          videoUrl: resolvedVideoUrl,
          embedUrl: currentUrl.toString(),
          title,
          thumbnail,
        });
        return;
      }
      if (ytEmbedMatch?.[1]) {
        res.json({ kind: 'youtube', youtubeId: ytEmbedMatch[1], title, thumbnail });
        return;
      }
      if (vimeoEmbedMatch?.[1]) {
        res.json({
          kind: 'embed',
          embedUrl: `https://player.vimeo.com/video/${vimeoEmbedMatch[1]}?autoplay=1`,
          title,
          thumbnail,
        });
        return;
      }

      res.json({
        kind: 'embed',
        embedUrl: currentUrl.toString(),
        title,
        thumbnail,
      });
    } catch {
      res.status(502).json({ error: 'Timed out resolving media URL.' });
    }
  });

  app.get('/api/media/proxy', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    const valid = await validatePublicHttpUrl(rawUrl);
    if (!valid) {
      res.status(400).json({ error: 'Only public HTTP/HTTPS media streams can be proxied.' });
      return;
    }

    const upstreamCtrl = new AbortController();
    req.on('close', () => {
      upstreamCtrl.abort();
    });

    try {
      const headers: Record<string, string> = {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      };
      if (typeof req.headers.range === 'string') {
        headers.Range = req.headers.range;
      }

      const upstream = await fetch(valid.toString(), {
        headers,
        signal: AbortSignal.any([upstreamCtrl.signal, AbortSignal.timeout(45_000)]),
      });

      if (!upstream.ok && upstream.status !== 206) {
        if (!res.headersSent) res.status(upstream.status || 502).end();
        return;
      }

      res.status(upstream.status);
      const passHeaders = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'cache-control'];
      for (const h of passHeaders) {
        const val = upstream.headers.get(h);
        if (val) res.setHeader(h, val);
      }
      if (!upstream.headers.get('accept-ranges')) {
        res.setHeader('Accept-Ranges', 'bytes');
      }

      if (upstream.body) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const nodeStream = Readable.fromWeb(upstream.body as any);
        nodeStream.on('error', () => {
          if (!res.headersSent) res.status(502).end();
          else res.end();
        });
        req.on('close', () => {
          nodeStream.destroy();
        });
        nodeStream.pipe(res);
      } else {
        res.end();
      }
    } catch {
      if (!res.headersSent) res.status(502).json({ error: 'Proxy stream failed.' });
      else res.end();
    }
  });

  // ---------------------------------------------------------------------------
  // YouTube Direct Stream & Download Resolver (ANDROID_VR / ANDROID / IOS)
  // ---------------------------------------------------------------------------
  interface YtFormatNode {
    url?: string;
    mimeType?: string;
    qualityLabel?: string;
    height?: number;
    bitrate?: number;
  }

  interface YtStreamCacheEntry {
    expiresAt: number;
    streamUrl: string;
    mimeType: string;
    qualityLabel: string;
    durationSec: number;
    title: string;
    author: string;
  }

  const ytStreamServerCache = new Map<string, YtStreamCacheEntry>();

  async function resolveYouTubeDirectStream(
    videoId: string,
    kind: 'audio' | 'video',
    quality = '720p'
  ): Promise<YtStreamCacheEntry | null> {
    const cacheKey = `${videoId}:${kind}:${kind === 'video' ? quality : 'audio'}`;
    const cached = ytStreamServerCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached;
    }

    const clients = [
      {
        clientName: 'ANDROID_VR',
        clientVersion: '1.60.19',
        hdrId: '28',
        userAgent:
          'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip',
        extra: {
          deviceMake: 'Oculus',
          deviceModel: 'Quest 3',
          osName: 'Android',
          osVersion: '12L',
          androidSdkVersion: 32,
        },
      },
      {
        clientName: 'ANDROID',
        clientVersion: '20.10.38',
        hdrId: '3',
        userAgent: 'com.google.android.youtube/20.10.38 (Linux; U; Android 14) gzip',
        extra: { androidSdkVersion: 34 },
      },
      {
        clientName: 'IOS',
        clientVersion: '20.10.4',
        hdrId: '5',
        userAgent: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)',
        extra: {},
      },
    ];

    const tryClient = async (c: (typeof clients)[number]): Promise<YtStreamCacheEntry> => {
      const resp = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': c.userAgent,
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
        signal: AbortSignal.timeout(4000),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

      const json = (await resp.json()) as {
        playabilityStatus?: { status?: string };
        videoDetails?: { title?: string; author?: string; lengthSeconds?: string };
        streamingData?: {
          formats?: YtFormatNode[];
          adaptiveFormats?: YtFormatNode[];
        };
      };

      const muxed = (json.streamingData?.formats || []).filter((f) => Boolean(f.url));
      const adaptive = (json.streamingData?.adaptiveFormats || []).filter((f) => Boolean(f.url));
      const title = json.videoDetails?.title || `YouTube_${videoId}`;
      const author = (json.videoDetails?.author || 'YouTube').replace(/\s*-\s*Topic$/i, '');
      const durationSec = Number(json.videoDetails?.lengthSeconds || 0) || 210;

      let pick: YtFormatNode | undefined;
      if (kind === 'audio') {
        const audioOnly = adaptive.filter((f) => (f.mimeType || '').startsWith('audio/'));
        const mp4a = audioOnly
          .filter((f) => (f.mimeType || '').includes('mp4a'))
          .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
        const anyAudio = [...audioOnly].sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
        pick = mp4a[0] || anyAudio[0] || muxed[0];
      } else {
        if (muxed.length > 0) {
          const targetHeight = quality.includes('360')
            ? 360
            : quality.includes('480')
            ? 480
            : quality.includes('1080')
            ? 1080
            : 720;
          const sorted = [...muxed].sort(
            (a, b) =>
              Math.abs((a.height || 720) - targetHeight) -
              Math.abs((b.height || 720) - targetHeight)
          );
          pick = sorted[0];
        }
      }

      if (!pick?.url) throw new Error('No playable stream URL');

      const entry: YtStreamCacheEntry = {
        expiresAt: Date.now() + 10 * 60_000,
        streamUrl: pick.url,
        mimeType: pick.mimeType || (kind === 'audio' ? 'audio/mp4' : 'video/mp4'),
        qualityLabel: pick.qualityLabel || (kind === 'audio' ? '128kbps AAC' : quality),
        durationSec,
        title,
        author,
      };
      ytStreamServerCache.set(cacheKey, entry);
      return entry;
    };

    try {
      return await Promise.any(clients.map(tryClient));
    } catch {
      return null;
    }
  }

  app.get('/api/yt/resolve-stream', async (req, res) => {
    const videoId = String(req.query.videoId || '').trim();
    const kind = String(req.query.kind || 'audio') === 'video' ? 'video' : 'audio';
    const quality = String(req.query.quality || '720p').trim();
    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      res.status(400).json({ ok: false, error: 'Invalid YouTube video ID.' });
      return;
    }

    const resolved = await resolveYouTubeDirectStream(videoId, kind, quality);
    if (!resolved) {
      res.json({
        ok: false,
        title: `YouTube (${videoId})`,
        thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      });
      return;
    }

    res.json({
      ok: true,
      streamUrl: resolved.streamUrl,
      proxiedUrl: `/api/media/proxy?url=${encodeURIComponent(resolved.streamUrl)}`,
      mimeType: resolved.mimeType,
      qualityLabel: resolved.qualityLabel,
      durationSec: resolved.durationSec,
      title: resolved.title,
      author: resolved.author,
    });
  });

  app.get('/api/yt/resolve-download', async (req, res) => {
    const videoId = String(req.query.videoId || '').trim();
    const quality = String(req.query.quality || '720p').trim();
    const isAudio = String(req.query.kind || '') === 'audio' || quality.toLowerCase().startsWith('audio');
    const kind = isAudio ? 'audio' : 'video';
    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      res.status(400).json({ error: 'Invalid YouTube video ID.' });
      return;
    }

    const ssyoutubeUrl = `https://www.ssyoutube.com/watch?v=${encodeURIComponent(videoId)}`;
    const resolved = await resolveYouTubeDirectStream(videoId, kind, quality);
    if (resolved) {
      const safeName = resolved.title.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 64);
      const ext = quality.toLowerCase().includes('mp3') ? 'mp3' : isAudio ? 'm4a' : 'mp4';
      res.json({
        ok: true,
        directUrl: resolved.streamUrl,
        ssyoutubeUrl,
        title: resolved.title,
        author: resolved.author,
        qualityLabel: resolved.qualityLabel,
        filename: `${safeName}_${resolved.qualityLabel}.${ext}`,
      });
      return;
    }

    res.json({
      ok: false,
      ssyoutubeUrl,
      title: `YouTube Video (${videoId})`,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    });
  });

  app.get('/api/yt/download', async (req, res) => {
    const videoId = String(req.query.videoId || '').trim();
    const quality = String(req.query.quality || '720p').trim();
    const fallback = String(req.query.fallback || '').trim();
    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      res.status(400).json({ error: 'Invalid YouTube video ID.' });
      return;
    }

    const ssyoutubeUrl = `https://www.ssyoutube.com/watch?v=${encodeURIComponent(videoId)}`;
    const isAudio = quality.toLowerCase().startsWith('audio');
    const resolved = await resolveYouTubeDirectStream(
      videoId,
      isAudio ? 'audio' : 'video',
      quality
    );

    if (!resolved) {
      if (fallback === 'ssyoutube') {
        res.redirect(302, ssyoutubeUrl);
        return;
      }
      res.status(404).json({
        ok: false,
        ssyoutubeUrl,
        error: 'Direct stream requires ssyoutube.com download server.',
      });
      return;
    }

    const ext = quality.toLowerCase().includes('mp3') ? 'mp3' : isAudio ? 'm4a' : 'mp4';
    const safeName = resolved.title.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 64) || `catalyst_${videoId}`;
    const filename = `${safeName}_${quality}.${ext}`;

    try {
      const upstream = await fetch(resolved.streamUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        },
        signal: AbortSignal.timeout(30_000),
      });
      if (!upstream.ok || !upstream.body) {
        if (fallback === 'ssyoutube') {
          res.redirect(302, ssyoutubeUrl);
          return;
        }
        res.status(502).json({ ok: false, ssyoutubeUrl, error: 'Stream unavailable.' });
        return;
      }
      res.setHeader('Content-Type', upstream.headers.get('content-type') || (isAudio ? 'audio/mp4' : 'video/mp4'));
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      const len = upstream.headers.get('content-length');
      if (len) res.setHeader('Content-Length', len);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const nodeStream = Readable.fromWeb(upstream.body as any);
      nodeStream.on('error', () => {
        if (!res.headersSent) res.status(502).end();
        else res.end();
      });
      req.on('close', () => nodeStream.destroy());
      nodeStream.pipe(res);
    } catch {
      if (!res.headersSent) {
        res.status(502).json({ ok: false, ssyoutubeUrl, error: 'Download interrupted.' });
      }
    }
  });

  // ---------------------------------------------------------------------------
  // YouTube Auto-Captions Extractor (/api/yt/captions)
  // ---------------------------------------------------------------------------
  interface CaptionCue {
    id: string;
    start: number;
    end: number;
    text: string;
  }

  function decodeCaptionText(raw: string): string {
    return decodeEntities(raw)
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseJson3Captions(jsonStr: string): CaptionCue[] {
    try {
      const parsed = JSON.parse(jsonStr) as {
        events?: Array<{
          tStartMs?: number;
          dDurationMs?: number;
          segs?: Array<{ utf8?: string }>;
        }>;
      };
      const cues: CaptionCue[] = [];
      for (const ev of parsed.events || []) {
        if (typeof ev.tStartMs !== 'number' || !Array.isArray(ev.segs)) continue;
        const text = ev.segs
          .map((s) => s.utf8 || '')
          .join('')
          .replace(/\s+/g, ' ')
          .trim();
        if (!text || text === '\n') continue;
        const start = Math.max(0, ev.tStartMs / 1000);
        const dur = Math.max(1.2, (ev.dDurationMs || 2600) / 1000);
        cues.push({
          id: `ytcc-${cues.length + 1}`,
          start: Number(start.toFixed(2)),
          end: Number((start + dur).toFixed(2)),
          text: decodeCaptionText(text),
        });
      }
      return cues;
    } catch {
      return [];
    }
  }

  function parseXmlTimedText(xml: string): CaptionCue[] {
    const cues: CaptionCue[] = [];
    const regex = /<text\b[^>]*start=["']([\d.]+)["'](?:[^>]*dur=["']([\d.]+)["'])?[^>]*>([\s\S]*?)<\/text>/gi;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(xml)) !== null) {
      const start = Math.max(0, parseFloat(m[1]) || 0);
      const dur = Math.max(1.2, parseFloat(m[2]) || 2.8);
      const text = decodeCaptionText(m[3] || '');
      if (!text) continue;
      cues.push({
        id: `ytcc-${cues.length + 1}`,
        start: Number(start.toFixed(2)),
        end: Number((start + dur).toFixed(2)),
        text,
      });
    }
    return cues;
  }

  app.get('/api/yt/captions', async (req, res) => {
    const videoId = String(req.query.videoId || '').trim();
    const prefLang = String(req.query.lang || 'en').trim().toLowerCase();
    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      res.status(400).json({ ok: false, cues: [], error: 'Invalid YouTube video ID.' });
      return;
    }

    try {
      let tracks: Array<{ baseUrl?: string; languageCode?: string; kind?: string; name?: { simpleText?: string; runs?: Array<{ text?: string }> } }> = [];

      // 1) Try youtubei WEB & ANDROID player endpoints for captionTracks
      const playerConfigs = [
        {
          name: 'ANDROID',
          version: '20.10.38',
          hdrId: '3',
          ua: 'com.google.android.youtube/20.10.38 (Linux; U; Android 14) gzip',
        },
        {
          name: 'WEB',
          version: '2.20250226.01.00',
          hdrId: '1',
          ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        },
      ];

      for (const cfg of playerConfigs) {
        if (tracks.length > 0) break;
        try {
          const pResp = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'User-Agent': cfg.ua,
              'X-YouTube-Client-Name': cfg.hdrId,
              'X-YouTube-Client-Version': cfg.version,
            },
            body: JSON.stringify({
              videoId,
              context: {
                client: { clientName: cfg.name, clientVersion: cfg.version, hl: 'en', gl: 'US' },
              },
            }),
            signal: AbortSignal.timeout(4500),
          });
          if (pResp.ok) {
            const pj = (await pResp.json()) as {
              captions?: {
                playerCaptionsTracklistRenderer?: {
                  captionTracks?: typeof tracks;
                };
              };
            };
            tracks = pj.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
          }
        } catch {
          // continue fallback
        }
      }

      // 2) Fallback: watch HTML scrape for captionTracks
      if (tracks.length === 0) {
        try {
          const watchResp = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, {
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
              'Accept-Language': 'en-US,en;q=0.9',
            },
            signal: AbortSignal.timeout(5000),
          });
          if (watchResp.ok) {
            const html = await watchResp.text();
            const m = html.match(/"captionTracks"\s*:\s*(\[[\s\S]*?\])/);
            if (m?.[1]) {
              tracks = JSON.parse(m[1]) as typeof tracks;
            }
          }
        } catch {
          // ignore
        }
      }

      if (tracks.length === 0) {
        res.json({ ok: false, cues: [], language: prefLang, trackName: '' });
        return;
      }

      // Prefer manual track in requested language, then ASR in requested lang, then any English, then first available
      const picked =
        tracks.find((t) => t.languageCode?.toLowerCase() === prefLang && t.kind !== 'asr') ||
        tracks.find((t) => t.languageCode?.toLowerCase().startsWith(prefLang) && t.kind !== 'asr') ||
        tracks.find((t) => t.languageCode?.toLowerCase().startsWith(prefLang)) ||
        tracks.find((t) => t.languageCode?.toLowerCase().startsWith('en')) ||
        tracks[0];

      if (!picked?.baseUrl) {
        res.json({ ok: false, cues: [], language: prefLang, trackName: '' });
        return;
      }

      const trackUrl = new URL(picked.baseUrl);
      trackUrl.searchParams.set('fmt', 'json3');
      let cues: CaptionCue[] = [];
      const json3Resp = await fetch(trackUrl.toString(), { signal: AbortSignal.timeout(5000) });
      if (json3Resp.ok) {
        cues = parseJson3Captions(await json3Resp.text());
      }
      if (cues.length === 0) {
        trackUrl.searchParams.delete('fmt');
        const xmlResp = await fetch(trackUrl.toString(), { signal: AbortSignal.timeout(5000) });
        if (xmlResp.ok) {
          cues = parseXmlTimedText(await xmlResp.text());
        }
      }

      const trackName =
        picked.name?.simpleText ||
        picked.name?.runs?.map((r) => r.text || '').join('') ||
        picked.languageCode ||
        'Auto Captions';

      res.json({
        ok: cues.length > 0,
        language: picked.languageCode || prefLang,
        trackName,
        isAutoGenerated: picked.kind === 'asr',
        cues,
      });
    } catch {
      res.json({ ok: false, cues: [], language: prefLang, trackName: '' });
    }
  });

  app.post('/api/yt/import', async (req, res) => {
    const playlistOrChannelUrl = String(req.body?.playlistOrChannelUrl || '').trim();
    const accessToken = String(req.body?.accessToken || '').trim();

    const importedTracks: YtSearchItem[] = [];
    const seenIds = new Set<string>();
    let playlistName = 'YouTube Synced Mix';

    try {
      // 1) If Google OAuth Access Token is provided, call official YouTube Data API v3
      if (accessToken) {
        const authHeaders = { Authorization: `Bearer ${accessToken}` };
        const [likedRes, plRes] = await Promise.allSettled([
          fetch(
            'https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&myRating=like&maxResults=20',
            { headers: authHeaders, signal: AbortSignal.timeout(7000) }
          ),
          fetch(
            'https://www.googleapis.com/youtube/v3/playlists?part=snippet,contentDetails&mine=true&maxResults=10',
            { headers: authHeaders, signal: AbortSignal.timeout(7000) }
          ),
        ]);

        if (likedRes.status === 'fulfilled' && likedRes.value.ok) {
          const likedJson = (await likedRes.value.json()) as {
            items?: Array<{
              id?: string;
              snippet?: {
                title?: string;
                channelTitle?: string;
                thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
              };
            }>;
          };
          for (const item of likedJson.items || []) {
            if (!item.id || seenIds.has(item.id)) continue;
            seenIds.add(item.id);
            importedTracks.push({
              id: `yt-${item.id}`,
              youtubeId: item.id,
              title: item.snippet?.title || 'Liked Video',
              artist: (item.snippet?.channelTitle || 'YouTube').replace(/\s*-\s*Topic$/i, ''),
              album: 'Google Liked Sync',
              durationLabel: '3:30',
              durationSec: 210,
              cover:
                item.snippet?.thumbnails?.high?.url ||
                item.snippet?.thumbnails?.medium?.url ||
                `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`,
              plays: 'Liked Sync',
            });
          }
        }

        if (plRes.status === 'fulfilled' && plRes.value.ok) {
          const plJson = (await plRes.value.json()) as {
            items?: Array<{ id?: string; snippet?: { title?: string } }>;
          };
          const firstPl = plJson.items?.[0];
          if (firstPl?.id) {
            playlistName = firstPl.snippet?.title || playlistName;
            const itemsResp = await fetch(
              `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${encodeURIComponent(
                firstPl.id
              )}&maxResults=20`,
              { headers: authHeaders, signal: AbortSignal.timeout(7000) }
            );
            if (itemsResp.ok) {
              const itemsJson = (await itemsResp.json()) as {
                items?: Array<{
                  snippet?: {
                    title?: string;
                    videoOwnerChannelTitle?: string;
                    channelTitle?: string;
                    resourceId?: { videoId?: string };
                    thumbnails?: { high?: { url?: string } };
                  };
                }>;
              };
              for (const row of itemsJson.items || []) {
                const vid = row.snippet?.resourceId?.videoId;
                if (!vid || seenIds.has(vid)) continue;
                seenIds.add(vid);
                importedTracks.push({
                  id: `yt-${vid}`,
                  youtubeId: vid,
                  title: row.snippet?.title || 'Playlist Item',
                  artist: (
                    row.snippet?.videoOwnerChannelTitle ||
                    row.snippet?.channelTitle ||
                    'YouTube Music'
                  ).replace(/\s*-\s*Topic$/i, ''),
                  album: playlistName,
                  durationLabel: '3:30',
                  durationSec: 210,
                  cover:
                    row.snippet?.thumbnails?.high?.url ||
                    `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
                  plays: playlistName,
                });
              }
            }
          }
        }
      }

      // 2) Public YouTube Playlist / @Handle / Channel URL scraping
      if (playlistOrChannelUrl) {
        let targetUrl = playlistOrChannelUrl;
        if (targetUrl.startsWith('@')) {
          targetUrl = `https://www.youtube.com/${targetUrl}/videos`;
        } else if (/^[a-zA-Z0-9_-]{12,}$/.test(targetUrl) && targetUrl.startsWith('PL')) {
          targetUrl = `https://www.youtube.com/playlist?list=${targetUrl}`;
        }
        const valid = await validatePublicHttpUrl(targetUrl);
        if (valid && (valid.hostname.includes('youtube.com') || valid.hostname.includes('youtu.be'))) {
          const pageResp = await fetch(valid.toString(), {
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
              'Accept-Language': 'en-US,en;q=0.9',
            },
            signal: AbortSignal.timeout(7000),
          });
          if (pageResp.ok) {
            const html = await pageResp.text();
            const titleM = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
            if (titleM?.[1]) {
              playlistName = stripTags(titleM[1]).replace(/\s*-\s*YouTube$/i, '') || playlistName;
            }
            const dataMatch = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
            if (dataMatch?.[1]) {
              const data = JSON.parse(dataMatch[1]);
              const playlistNodes = collectObjectsByKey(data, 'playlistVideoRenderer') as Array<
                Record<string, unknown>
              >;
              const gridNodes = collectObjectsByKey(data, 'gridVideoRenderer') as Array<
                Record<string, unknown>
              >;
              const videoNodes = collectObjectsByKey(data, 'videoRenderer') as Array<
                Record<string, unknown>
              >;

              for (const v of [...playlistNodes, ...gridNodes, ...videoNodes]) {
                const videoId = v.videoId as string | undefined;
                if (!videoId || seenIds.has(videoId)) continue;
                const title =
                  extractText((v.title as { runs?: Array<{ text?: string }> })?.runs) ||
                  (v.title as { simpleText?: string })?.simpleText ||
                  '';
                if (!title) continue;
                const artist =
                  extractText((v.shortBylineText as { runs?: Array<{ text?: string }> })?.runs) ||
                  extractText((v.ownerText as { runs?: Array<{ text?: string }> })?.runs) ||
                  'YouTube';
                const durationLabel =
                  (v.lengthText as { simpleText?: string })?.simpleText || '3:30';
                seenIds.add(videoId);
                importedTracks.push({
                  id: `yt-${videoId}`,
                  youtubeId: videoId,
                  title,
                  artist: artist.replace(/\s*-\s*Topic$/i, ''),
                  album: playlistName,
                  durationLabel,
                  durationSec: parseDurationToSec(durationLabel),
                  cover: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
                  plays: 'Synced YT',
                });
                if (importedTracks.length >= 25) break;
              }
            }
          }
        }
      }

      res.json({
        playlistName,
        items: importedTracks,
      });
    } catch {
      res.status(502).json({ error: 'Failed to sync YouTube playlists or history.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Full Offline Dashboard Copy Chrome Extension (.zip) Builder
  // ---------------------------------------------------------------------------
  const crcTable = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[i] = c;
    }
    return t;
  })();

  const crc32Buf = (buf: Buffer): number => {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  };

  const buildNodeStoreZip = (entries: Array<{ name: string; data: Buffer }>): Buffer => {
    const localParts: Buffer[] = [];
    const centralParts: Buffer[] = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBuf = Buffer.from(entry.name, 'utf8');
      const dataBuf = entry.data;
      const crc = crc32Buf(dataBuf);

      const localHeader = Buffer.alloc(30 + nameBuf.length);
      localHeader.writeUInt32LE(0x04034b50, 0);
      localHeader.writeUInt16LE(20, 4);
      localHeader.writeUInt16LE(0, 6);
      localHeader.writeUInt16LE(0, 8);
      localHeader.writeUInt16LE(0, 10);
      localHeader.writeUInt16LE(0, 12);
      localHeader.writeUInt32LE(crc, 14);
      localHeader.writeUInt32LE(dataBuf.length, 18);
      localHeader.writeUInt32LE(dataBuf.length, 22);
      localHeader.writeUInt16LE(nameBuf.length, 26);
      localHeader.writeUInt16LE(0, 28);
      nameBuf.copy(localHeader, 30);

      localParts.push(localHeader, dataBuf);

      const centralHeader = Buffer.alloc(46 + nameBuf.length);
      centralHeader.writeUInt32LE(0x02014b50, 0);
      centralHeader.writeUInt16LE(20, 4);
      centralHeader.writeUInt16LE(20, 6);
      centralHeader.writeUInt16LE(0, 8);
      centralHeader.writeUInt16LE(0, 10);
      centralHeader.writeUInt16LE(0, 12);
      centralHeader.writeUInt16LE(0, 14);
      centralHeader.writeUInt32LE(crc, 16);
      centralHeader.writeUInt32LE(dataBuf.length, 20);
      centralHeader.writeUInt32LE(dataBuf.length, 24);
      centralHeader.writeUInt16LE(nameBuf.length, 28);
      centralHeader.writeUInt16LE(0, 30);
      centralHeader.writeUInt16LE(0, 32);
      centralHeader.writeUInt16LE(0, 34);
      centralHeader.writeUInt16LE(0, 36);
      centralHeader.writeUInt32LE(0, 38);
      centralHeader.writeUInt32LE(offset, 42);
      nameBuf.copy(centralHeader, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + dataBuf.length;
    }

    const centralBuf = Buffer.concat(centralParts);
    const endRecord = Buffer.alloc(22);
    endRecord.writeUInt32LE(0x06054b50, 0);
    endRecord.writeUInt16LE(0, 4);
    endRecord.writeUInt16LE(0, 6);
    endRecord.writeUInt16LE(entries.length, 8);
    endRecord.writeUInt16LE(entries.length, 10);
    endRecord.writeUInt32LE(centralBuf.length, 12);
    endRecord.writeUInt32LE(offset, 16);
    endRecord.writeUInt16LE(0, 20);

    return Buffer.concat([...localParts, centralBuf, endRecord]);
  };

  app.get('/api/extension/full-offline-bundle.zip', async (_req, res) => {
    try {
      const distDir = path.resolve(__dirname, 'dist');
      const distIndex = path.join(distDir, 'index.html');
      const getLatestMtime = (dir: string): number => {
        if (!fs.existsSync(dir)) return 0;
        let max = 0;
        for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, item.name);
          if (item.isDirectory()) {
            max = Math.max(max, getLatestMtime(full));
          } else {
            max = Math.max(max, fs.statSync(full).mtimeMs);
          }
        }
        return max;
      };
      const latestSourceMtime = Math.max(
        getLatestMtime(path.resolve(__dirname, 'src')),
        getLatestMtime(path.resolve(__dirname, 'public'))
      );
      const distMtime = fs.existsSync(distIndex) ? fs.statSync(distIndex).mtimeMs : 0;
      if (!fs.existsSync(distIndex) || distMtime < latestSourceMtime) {
        await viteBuild({ configFile: path.resolve(__dirname, 'vite.config.ts') });
      }

      const entries: Array<{ name: string; data: Buffer }> = [];
      const seenNames = new Set<string>();

      const addEntry = (name: string, data: Buffer) => {
        const normalized = name.replace(/\\/g, '/').replace(/^\/+/, '');
        if (!normalized || seenNames.has(normalized)) return;
        seenNames.add(normalized);
        entries.push({ name: normalized, data });
      };

      const walk = (dir: string, relBase = '') => {
        for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, item.name);
          const rel = relBase ? `${relBase}/${item.name}` : item.name;
          if (item.isDirectory()) {
            walk(full, rel);
          } else {
            // Skip sw.js/workbox precache scripts inside Chrome Extension bundle so MV3 stays strict
            if (rel === 'sw.js' || rel.startsWith('workbox-') || rel === 'registerSW.js') continue;
            let buf = fs.readFileSync(full);
            if (rel === 'index.html') {
              let html = buf.toString('utf8');
              // Rewrite root-relative paths and strip external online-only scripts for 100% offline chrome-extension:// loading
              html = html
                .replace(/(href|src)=["']\/(assets|src|pwa-|apple-|ext-icon-|favicon|manifest)/g, '$1="./$2')
                .replace(/<script[^>]+src=["'][^"']*registerSW\.js["'][^>]*><\/script>/gi, '')
                .replace(/<script id="vite-plugin-pwa:inline-sw">[\s\S]*?<\/script>/gi, '')
                .replace(/<script[^>]+src=["']https:\/\/www\.youtube\.com\/iframe_api["'][^>]*><\/script>/gi, '')
                .replace(/<link rel="manifest"[^>]*>/gi, '');
              buf = Buffer.from(html, 'utf8');
            } else if (rel.endsWith('.js') || rel.endsWith('.css')) {
              // Ensure asset paths resolve relative inside chrome-extension://
              const text = buf
                .toString('utf8')
                .replace(/(["'`(])\/src\/assets\//g, '$1./src/assets/')
                .replace(/(["'`(])\/assets\//g, '$1./assets/')
                .replace(/(["'`(])\/(pwa-[^"'`)]+|apple-touch-icon\.png|ext-icon-128\.png|favicon\.ico)/g, '$1./$2')
                .replace(/https:\/\/www\.youtube\.com\/iframe_api/g, '');
              buf = Buffer.from(text, 'utf8');
            }
            addEntry(rel, buf);
          }
        }
      };

      walk(distDir);

      // Explicitly package ALL files/images inside public/ (icons, PWA images, assets/aistudio/*)
      const publicDir = path.resolve(__dirname, 'public');
      if (fs.existsSync(publicDir)) {
        const walkPublicAll = (dir: string, relBase = '') => {
          for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, item.name);
            const rel = relBase ? `${relBase}/${item.name}` : item.name;
            if (item.isDirectory()) walkPublicAll(full, rel);
            else addEntry(rel, fs.readFileSync(full));
          }
        };
        walkPublicAll(publicDir);
      }

      // Also include any uninlined source images inside src/assets/
      const srcAssetsDir = path.resolve(__dirname, 'src/assets');
      if (fs.existsSync(srcAssetsDir)) {
        const walkSrcAssets = (dir: string, relBase = 'src/assets') => {
          for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, item.name);
            const rel = `${relBase}/${item.name}`;
            if (item.isDirectory()) walkSrcAssets(full, rel);
            else addEntry(rel, fs.readFileSync(full));
          }
        };
        walkSrcAssets(srcAssetsDir);
      }

      const iconPath = path.resolve(__dirname, 'public/ext-icon-128.png');
      if (fs.existsSync(iconPath)) {
        addEntry('icon128.png', fs.readFileSync(iconPath));
      }

      const dnrYtRules = JSON.stringify(
        [
          {
            id: 1,
            priority: 1,
            action: {
              type: 'modifyHeaders',
              requestHeaders: [
                { header: 'Referer', operation: 'set', value: 'https://www.youtube.com/' },
              ],
            },
            condition: {
              urlFilter: '||youtube.com/embed',
              resourceTypes: ['sub_frame', 'xmlhttprequest'],
            },
          },
          {
            id: 2,
            priority: 1,
            action: {
              type: 'modifyHeaders',
              requestHeaders: [
                { header: 'Referer', operation: 'set', value: 'https://www.youtube-nocookie.com/' },
              ],
            },
            condition: {
              urlFilter: '||youtube-nocookie.com/embed',
              resourceTypes: ['sub_frame', 'xmlhttprequest'],
            },
          },
          {
            id: 3,
            priority: 1,
            action: {
              type: 'modifyHeaders',
              requestHeaders: [
                { header: 'Referer', operation: 'set', value: 'https://music.youtube.com/' },
                { header: 'Origin', operation: 'set', value: 'https://music.youtube.com' },
              ],
            },
            condition: {
              urlFilter: '||music.youtube.com/youtubei/',
              resourceTypes: ['xmlhttprequest'],
            },
          },
          {
            id: 10,
            priority: 10,
            action: {
              type: 'modifyHeaders',
              requestHeaders: [
                { header: 'Origin', operation: 'remove' },
                { header: 'Referer', operation: 'remove' },
                {
                  header: 'User-Agent',
                  operation: 'set',
                  value:
                    'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip',
                },
              ],
            },
            condition: {
              urlFilter: '||youtube.com/youtubei/v1/player*semiiClient=ANDROID_VR',
              resourceTypes: ['xmlhttprequest', 'other'],
            },
          },
          {
            id: 11,
            priority: 10,
            action: {
              type: 'modifyHeaders',
              requestHeaders: [
                { header: 'Origin', operation: 'remove' },
                { header: 'Referer', operation: 'remove' },
                {
                  header: 'User-Agent',
                  operation: 'set',
                  value: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)',
                },
              ],
            },
            condition: {
              urlFilter: '||youtube.com/youtubei/v1/player*semiiClient=IOS',
              resourceTypes: ['xmlhttprequest', 'other'],
            },
          },
          {
            id: 12,
            priority: 10,
            action: {
              type: 'modifyHeaders',
              requestHeaders: [
                { header: 'Origin', operation: 'remove' },
                { header: 'Referer', operation: 'remove' },
                {
                  header: 'User-Agent',
                  operation: 'set',
                  value: 'com.google.android.youtube/20.10.38 (Linux; U; Android 14) gzip',
                },
              ],
            },
            condition: {
              urlFilter: '||youtube.com/youtubei/v1/player*semiiClient=ANDROID',
              resourceTypes: ['xmlhttprequest', 'other'],
            },
          },
          {
            id: 13,
            priority: 10,
            action: {
              type: 'modifyHeaders',
              requestHeaders: [
                { header: 'Origin', operation: 'remove' },
                { header: 'Referer', operation: 'remove' },
              ],
            },
            condition: {
              urlFilter: '||googlevideo.com',
              resourceTypes: ['media', 'xmlhttprequest', 'other'],
            },
          },
        ],
        null,
        2
      );
      addEntry('dnr_yt_rules.json', Buffer.from(dnrYtRules, 'utf8'));

      const mv3Manifest = JSON.stringify(
        {
          manifest_version: 3,
          name: 'Catalyst — webOS Offline Glass OS & Chrome Homepage',
          version: '3.3.1',
          offline_enabled: true,
          description:
            'Complete self-contained offline copy of Catalyst webOS with all bundled images, adaptive depth clock, and live online YouTube search & playback as your Chrome Homepage.',
          icons: { '128': 'icon128.png' },
          chrome_url_overrides: { newtab: 'newtab.html' },
          action: {
            default_popup: 'popup.html',
            default_title: 'Catalyst webOS',
            default_icon: { '128': 'icon128.png' },
          },
          side_panel: { default_path: 'sidepanel.html' },
          background: { service_worker: 'background.js' },
          permissions: ['storage', 'sidePanel', 'tabs', 'declarativeNetRequest'],
          host_permissions: [
            'https://*.youtube.com/*',
            'https://music.youtube.com/*',
            'https://*.youtube-nocookie.com/*',
            'https://*.googlevideo.com/*',
            'https://i.ytimg.com/*',
            'https://static.doubleclick.net/*',
            'https://lrclib.net/*',
            'https://en.wikipedia.org/*',
            'https://html.duckduckgo.com/*',
          ],
          declarative_net_request: {
            rule_resources: [
              {
                id: 'yt_headers',
                enabled: true,
                path: 'dnr_yt_rules.json',
              },
            ],
          },
          web_accessible_resources: [
            {
              resources: ['assets/*', 'src/assets/*', '*.png', '*.ico'],
              matches: ['<all_urls>'],
            },
          ],
        },
        null,
        2
      );
      addEntry('manifest.json', Buffer.from(mv3Manifest, 'utf8'));

      const makeFrameWrapper = (title: string, query: string) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <link rel="icon" type="image/png" href="icon128.png" />
  <style>html,body,iframe{margin:0;padding:0;width:100%;height:100%;border:0;overflow:hidden;background:#07131a;}</style>
</head>
<body>
  <iframe src="index.html${query}" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; fullscreen; picture-in-picture; web-share; microphone"></iframe>
</body>
</html>`;

      addEntry('newtab.html', Buffer.from(makeFrameWrapper('Catalyst webOS — Chrome Homepage', '?ext=1&newtab=1'), 'utf8'));
      addEntry('app.html', Buffer.from(makeFrameWrapper('Catalyst webOS — Full Dashboard', '?ext=1'), 'utf8'));
      addEntry('sidepanel.html', Buffer.from(makeFrameWrapper('Catalyst webOS — Side Panel', '?ext=1&panel=1'), 'utf8'));

      addEntry(
        'background.js',
        Buffer.from(
          `chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: false }).catch(() => {});
});`,
          'utf8'
        )
      );

      addEntry(
        'popup.html',
        Buffer.from(
          `<!doctype html><html><head><meta charset="UTF-8"/><title>Catalyst webOS</title><style>body{width:310px;padding:14px;background:linear-gradient(145deg,#163844,#0f172a);color:#fff;font-family:system-ui,sans-serif;margin:0}h1{font-size:15px;margin:0 0 6px}p{font-size:12px;opacity:.75;margin:0 0 12px}button{width:100%;padding:9px 12px;border-radius:12px;border:0;font-weight:700;cursor:pointer;margin-top:6px}.p{background:#6ee7b7;color:#052e16}.s{background:rgba(255,255,255,.14);color:#fff}</style></head><body><h1>Catalyst webOS Offline</h1><p>Full infotainment &amp; productivity OS packaged locally inside this extension.</p><button id="openFull" class="p">Open Full Dashboard</button><button id="openPanel" class="s">Open Side Panel</button><script src="popup.js"></script></body></html>`,
          'utf8'
        )
      );

      addEntry(
        'popup.js',
        Buffer.from(
          `document.getElementById('openFull').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('app.html') });
document.getElementById('openPanel').onclick = async () => {
  const win = await chrome.windows.getCurrent();
  await chrome.sidePanel.open({ windowId: win.id });
  window.close();
};`,
          'utf8'
        )
      );

      const zipBuf = buildNodeStoreZip(entries);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="catalyst-webos-offline-extension.zip"');
      res.send(zipBuf);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to build full offline extension bundle.';
      res.status(500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Catalyst webOS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
