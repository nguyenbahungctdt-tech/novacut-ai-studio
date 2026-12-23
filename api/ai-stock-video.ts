import type { IncomingMessage, ServerResponse } from 'node:http';

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const c of req) {
    chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function sanitizeQuery(q: string): string {
  return q
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 72);
}

/**
 * 1) Pexels HD Stock Video Search (free API key, returns real H.264 MP4 playable on Web, iOS & Android)
 */
async function searchPexelsVideo(
  query: string,
  aspectRatio: string,
  apiKey: string
): Promise<{ videoUrl: string; posterUrl?: string; duration?: number; credit: string } | null> {
  const orientation =
    aspectRatio === '9:16' || aspectRatio === '4:5'
      ? 'portrait'
      : aspectRatio === '1:1'
      ? 'square'
      : 'landscape';

  const url = `https://api.pexels.com/v1/videos/search?query=${encodeURIComponent(
    query
  )}&orientation=${orientation}&per_page=8&size=medium`;

  const resp = await fetch(url, {
    headers: { Authorization: apiKey },
  });
  if (!resp.ok) return null;

  const data = (await resp.json()) as {
    videos?: {
      duration?: number;
      image?: string;
      user?: { name?: string };
      video_files?: {
        quality?: string;
        file_type?: string;
        width?: number;
        height?: number;
        link?: string;
      }[];
    }[];
  };

  const videos = data.videos || [];
  for (const v of videos) {
    const mp4s = (v.video_files || []).filter(
      (f) => f.file_type === 'video/mp4' && Boolean(f.link) && (f.width || 0) >= 640
    );
    if (mp4s.length === 0) continue;
    // Prefer 720p-1080p HD for smooth mobile & web Canvas rendering
    mp4s.sort((a, b) => {
      const aScore = Math.abs((a.width || 0) - 1280);
      const bScore = Math.abs((b.width || 0) - 1280);
      return aScore - bScore;
    });
    return {
      videoUrl: mp4s[0].link!,
      posterUrl: v.image,
      duration: v.duration,
      credit: `Pexels Video • ${v.user?.name || 'Creator'}`,
    };
  }
  return null;
}

/**
 * 2) Pixabay HD Stock Video Search (free API key, returns real CC0 H.264 MP4)
 */
async function searchPixabayVideo(
  query: string,
  apiKey: string
): Promise<{ videoUrl: string; posterUrl?: string; duration?: number; credit: string } | null> {
  const url = `https://pixabay.com/api/videos/?key=${encodeURIComponent(
    apiKey
  )}&q=${encodeURIComponent(query)}&per_page=8&safesearch=true&video_type=film`;

  const resp = await fetch(url);
  if (!resp.ok) return null;

  const data = (await resp.json()) as {
    hits?: {
      duration?: number;
      user?: string;
      picture_id?: string;
      videos?: {
        large?: { url?: string; width?: number; thumbnail?: string };
        medium?: { url?: string; width?: number; thumbnail?: string };
        small?: { url?: string; width?: number; thumbnail?: string };
      };
    }[];
  };

  for (const hit of data.hits || []) {
    const chosen = hit.videos?.medium?.url
      ? hit.videos.medium
      : hit.videos?.large?.url
      ? hit.videos.large
      : hit.videos?.small;
    if (!chosen?.url) continue;
    return {
      videoUrl: chosen.url,
      posterUrl: chosen.thumbnail,
      duration: hit.duration,
      credit: `Pixabay Video • ${hit.user || 'Creator'}`,
    };
  }
  return null;
}

/**
 * 3) Zero-key Wikimedia Commons REAL video search (returns genuine moving .webm / .ogv videos!)
 */
async function searchWikimediaVideo(
  query: string
): Promise<{ videoUrl: string; posterUrl?: string; duration?: number; credit: string } | null> {
  const cleanQ = sanitizeQuery(query);
  if (!cleanQ) return null;

  const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    `${cleanQ} filetype:video`
  )}&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=960&format=json&origin=*`;

  const resp = await fetch(apiUrl, {
    headers: { 'User-Agent': 'DakkenAIStudio/2.5 (https://dulichdakken.vercel.app)' },
  });
  if (!resp.ok) return null;

  const data = (await resp.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          imageinfo?: {
            url?: string;
            thumburl?: string;
            width?: number;
            height?: number;
            mime?: string;
            size?: number;
            duration?: number;
          }[];
        }
      >;
    };
  };

  const pages = Object.values(data?.query?.pages || {});
  const valid = pages
    .map((p) => ({ title: p.title || 'Wikimedia Video', info: p.imageinfo?.[0] }))
    .filter(
      (x) =>
        x.info &&
        Boolean(x.info.url) &&
        (x.info.mime === 'video/webm' || x.info.mime === 'video/mp4') &&
        (x.info.width || 0) >= 480 &&
        (x.info.size || 0) > 200_000 &&
        (x.info.size || 0) < 45_000_000
    );

  if (valid.length === 0) return null;
  const pick = valid[0];
  return {
    videoUrl: pick.info!.url!,
    posterUrl: pick.info!.thumburl,
    duration: pick.info!.duration,
    credit: `Wikimedia Video • ${pick.title.replace(/^File:/i, '').slice(0, 44)}`,
  };
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  try {
    const body = await readJsonBody(req);
    const query = sanitizeQuery(String(body.searchQuery || body.query || ''));
    const fallbackQuery = sanitizeQuery(String(body.fallbackQuery || 'Vietnam landscape drone'));
    const aspectRatio = String(body.aspectRatio || '16:9');
    const pexelsApiKey = String(body.pexelsApiKey || process.env.PEXELS_API_KEY || '').trim();
    const pixabayApiKey = String(body.pixabayApiKey || process.env.PIXABAY_API_KEY || '').trim();

    if (!query) {
      sendJson(res, 400, { error: 'Missing searchQuery' });
      return;
    }

    const queries = Array.from(new Set([query, fallbackQuery].filter(Boolean)));

    // 1) Pexels HD MP4
    if (pexelsApiKey) {
      for (const q of queries) {
        try {
          const hit = await searchPexelsVideo(q, aspectRatio, pexelsApiKey);
          if (hit) {
            sendJson(res, 200, { ...hit, provider: 'pexels-video' });
            return;
          }
        } catch {
          // fall through
        }
      }
    }

    // 2) Pixabay CC0 MP4
    if (pixabayApiKey) {
      for (const q of queries) {
        try {
          const hit = await searchPixabayVideo(q, pixabayApiKey);
          if (hit) {
            sendJson(res, 200, { ...hit, provider: 'pixabay-video' });
            return;
          }
        } catch {
          // fall through
        }
      }
    }

    // 3) Free zero-key Wikimedia Commons WebM/MP4 videos
    for (const q of queries) {
      try {
        const hit = await searchWikimediaVideo(q);
        if (hit) {
          sendJson(res, 200, { ...hit, provider: 'wikimedia-video' });
          return;
        }
      } catch {
        // fall through
      }
    }

    sendJson(res, 200, { videoUrl: null, provider: 'living-animation', credit: 'Dakken Living Engine' });
  } catch (err) {
    sendJson(res, 502, { error: err instanceof Error ? err.message : 'Stock video lookup failed' });
  }
}
