import type { IncomingMessage, ServerResponse } from 'node:http';

function extractYouTubeId(url: string): string | null {
  const m = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/
  );
  return m?.[1] || null;
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  try {
    const parsed = new URL(req.url || '/', 'http://localhost');
    const rawUrl = parsed.searchParams.get('url') || '';
    const ytId = extractYouTubeId(rawUrl);

    if (!ytId) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Invalid YouTube URL' }));
      return;
    }

    const watchResp = await fetch(`https://www.youtube.com/watch?v=${ytId}&hl=en`, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9,vi;q=0.8',
      },
    });

    const html = await watchResp.text();
    let title = `YouTube Video (${ytId})`;
    let author = 'YouTube';
    let duration = 30;
    const cues: { startTime: number; duration: number; text: string }[] = [];

    const playerMatch = html.match(/ytInitialPlayerResponse\s*=\s*(\{.+?\});/s);
    if (playerMatch?.[1]) {
      try {
        const player = JSON.parse(playerMatch[1]);
        if (player?.videoDetails?.title) title = String(player.videoDetails.title);
        if (player?.videoDetails?.author) author = String(player.videoDetails.author);
        if (player?.videoDetails?.lengthSeconds) {
          duration = Math.max(5, Math.min(360, Number(player.videoDetails.lengthSeconds) || 30));
        }

        const tracks: { baseUrl?: string; languageCode?: string }[] =
          player?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];

        const chosenTrack =
          tracks.find((t) => t.languageCode?.startsWith('en')) ||
          tracks.find((t) => t.languageCode?.startsWith('vi')) ||
          tracks[0];

        if (chosenTrack?.baseUrl) {
          const capResp = await fetch(`${chosenTrack.baseUrl}&fmt=json3`);
          if (capResp.ok) {
            const capJson = (await capResp.json()) as {
              events?: { tStartMs?: number; dDurationMs?: number; segs?: { utf8?: string }[] }[];
            };
            const events = Array.isArray(capJson?.events) ? capJson.events : [];
            for (const ev of events) {
              if (!Array.isArray(ev.segs)) continue;
              const line = decodeHtmlEntities(
                ev.segs.map((sg: { utf8?: string }) => sg.utf8 || '').join('')
              );
              if (!line) continue;
              const startSec = Math.round(((ev.tStartMs || 0) / 1000) * 100) / 100;
              const durSec = Math.max(1.2, Math.round(((ev.dDurationMs || 2800) / 1000) * 100) / 100);
              cues.push({ startTime: startSec, duration: durSec, text: line });
              if (cues.length >= 45) break; // cap cleanly for browser performance
            }
          }
        }
      } catch {
        // Fallback to oEmbed below
      }
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        youtubeId: ytId,
        title,
        author,
        duration,
        thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
        cues,
      })
    );
  } catch (err) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'YouTube fetch failed' }));
  }
}
