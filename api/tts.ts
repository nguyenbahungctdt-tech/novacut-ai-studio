import type { IncomingMessage, ServerResponse } from 'node:http';

function splitTextForTts(text: string, maxLen = 175): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const chunks: string[] = [];
  const sentences = clean.split(/(?<=[.!?,;:\n])\s+/);
  let current = '';

  for (const part of sentences) {
    if (part.length > maxLen) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      const words = part.split(' ');
      let buf = '';
      for (const w of words) {
        if ((buf + ' ' + w).trim().length > maxLen) {
          if (buf) chunks.push(buf.trim());
          buf = w;
        } else {
          buf = (buf + ' ' + w).trim();
        }
      }
      if (buf) chunks.push(buf.trim());
    } else if ((current + ' ' + part).trim().length > maxLen) {
      if (current) chunks.push(current.trim());
      current = part;
    } else {
      current = (current + ' ' + part).trim();
    }
  }
  if (current) chunks.push(current.trim());
  return chunks;
}

async function fetchGoogleTtsChunk(chunk: string, lang: string, slow: boolean): Promise<Buffer> {
  const tl = (lang || 'vi').split('-')[0].toLowerCase();
  const ttsspeed = slow ? '0.24' : '1';
  const urls = [
    `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&ttsspeed=${ttsspeed}&q=${encodeURIComponent(chunk)}`,
    `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(chunk)}`,
  ];

  for (const url of urls) {
    try {
      const resp = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Referer: 'https://translate.google.com/',
        },
      });
      if (resp.ok) {
        const arr = await resp.arrayBuffer();
        if (arr.byteLength > 128) {
          return Buffer.from(arr);
        }
      }
    } catch {
      // try next mirror
    }
  }
  throw new Error('Upstream Vietnamese TTS unreachable');
}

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

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  try {
    let text = '';
    let lang = 'vi';
    let slow = false;

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      text = String(body.text || '');
      lang = String(body.lang || 'vi');
      slow = Boolean(body.slow);
    } else {
      const parsed = new URL(req.url || '/', 'http://localhost');
      text = parsed.searchParams.get('text') || '';
      lang = parsed.searchParams.get('lang') || 'vi';
      slow = parsed.searchParams.get('slow') === '1';
    }

    const parts = splitTextForTts(text);
    if (parts.length === 0) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Missing text' }));
      return;
    }

    const buffers: Buffer[] = [];
    for (const part of parts.slice(0, 12)) {
      const buf = await fetchGoogleTtsChunk(part, lang, slow);
      buffers.push(buf);
    }

    const combined = Buffer.concat(buffers);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.end(combined);
  } catch (err) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'TTS proxy failed',
      })
    );
  }
}
