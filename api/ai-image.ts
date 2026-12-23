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

function extractDimensions(aspectRatio: string): { width: number; height: number; runwaySize: string } {
  if (aspectRatio === '9:16') return { width: 768, height: 1344, runwaySize: '1024x1536' };
  if (aspectRatio === '1:1') return { width: 1024, height: 1024, runwaySize: '1024x1024' };
  if (aspectRatio === '4:5') return { width: 896, height: 1120, runwaySize: '1024x1536' };
  return { width: 1280, height: 720, runwaySize: '1536x1024' };
}

/**
 * Free fallback: searches Wikimedia Commons high-resolution real photographs
 * matching the scene query so every storyboard shot gets a genuine photo instead of a cartoon.
 */
async function searchRealStockPhoto(query: string): Promise<{ url: string; credit: string } | null> {
  const cleanQuery = query
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 72);
  if (!cleanQuery) return null;

  const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    `${cleanQuery} filetype:bitmap`
  )}&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1280&format=json&origin=*`;

  const resp = await fetch(apiUrl, {
    headers: { 'User-Agent': 'DakkenAIStudio/2.0 (https://dulichdakken.vercel.app)' },
  });
  if (!resp.ok) return null;
  const data = (await resp.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          imageinfo?: { url?: string; thumburl?: string; width?: number; height?: number; mime?: string }[];
        }
      >;
    };
  };
  const pages = Object.values(data?.query?.pages || {});
  const valid = pages
    .map((p) => ({ title: p.title || 'Wikimedia Photo', info: p.imageinfo?.[0] }))
    .filter(
      (x) =>
        x.info &&
        (x.info.mime === 'image/jpeg' || x.info.mime === 'image/png' || x.info.mime === 'image/webp') &&
        (x.info.width || 0) >= 640 &&
        (x.info.height || 0) >= 400
    );

  if (valid.length === 0) return null;
  const pick = valid[0];
  return {
    url: pick.info!.thumburl || pick.info!.url || '',
    credit: pick.title.replace(/^File:/i, '').slice(0, 60),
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
    const prompt = String(body.prompt || '').trim();
    const searchQuery = String(body.searchQuery || prompt).trim();
    const aspectRatio = String(body.aspectRatio || '16:9');
    const falApiKey = String(body.falApiKey || process.env.FAL_KEY || '').trim();
    const geminiApiKey = String(body.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
    const openaiApiKey = String(body.openaiApiKey || process.env.OPENAI_API_KEY || '').trim();
    const apizApiKey = String(body.apizApiKey || process.env.APIZ_API_KEY || '').trim();
    const apizImageModel = String(body.apizImageModel || 'gpt-image-2.6-sunburst').trim();
    const customApiBaseUrl = String(body.customApiBaseUrl || '').trim().replace(/\/+$/, '');
    const customApiKey = String(body.customApiKey || '').trim();

    if (!prompt && !searchQuery) {
      sendJson(res, 400, { error: 'Missing prompt' });
      return;
    }

    const dims = extractDimensions(aspectRatio);

    // 0) APIZ (VNĐ / VietQR) or Custom OpenAI-compatible Gateway
    if (apizApiKey || (customApiBaseUrl && customApiKey)) {
      const base = apizApiKey ? 'https://api.apiz.vn' : customApiBaseUrl;
      const v1 = base.endsWith('/v1') ? base : `${base}/v1`;
      const token = apizApiKey || customApiKey;
      try {
        const gResp = await fetch(`${v1}/images/generations`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: apizImageModel,
            prompt,
            size: dims.runwaySize,
            n: 1,
          }),
        });
        if (gResp.ok) {
          const data = (await gResp.json()) as { data?: { url?: string; b64_json?: string }[] };
          const first = data?.data?.[0];
          if (first?.url) {
            sendJson(res, 200, {
              imageUrl: first.url,
              provider: apizApiKey ? 'apiz-image' : 'custom-image',
              credit: apizApiKey ? `APIZ • ${apizImageModel}` : apizImageModel,
            });
            return;
          }
          if (first?.b64_json) {
            sendJson(res, 200, {
              imageUrl: `data:image/png;base64,${first.b64_json}`,
              provider: apizApiKey ? 'apiz-image' : 'custom-image',
              credit: apizApiKey ? `APIZ • ${apizImageModel}` : apizImageModel,
            });
            return;
          }
        }
      } catch {
        // fall through
      }
    }

    // 1) Fal.ai FLUX.1 Schnell / Dev photorealistic keyframe
    if (falApiKey) {
      try {
        const falResp = await fetch('https://fal.run/fal-ai/flux/schnell', {
          method: 'POST',
          headers: {
            Authorization: `Key ${falApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            prompt,
            image_size: { width: dims.width, height: dims.height },
            num_inference_steps: 4,
            num_images: 1,
            enable_safety_checker: true,
          }),
        });
        if (falResp.ok) {
          const data = (await falResp.json()) as { images?: { url?: string }[] };
          const url = data?.images?.[0]?.url;
          if (url) {
            sendJson(res, 200, { imageUrl: url, provider: 'fal-flux', credit: 'FLUX.1 Photorealistic' });
            return;
          }
        }
      } catch {
        // fall through
      }
    }

    // 2) OpenAI gpt-image-1
    if (openaiApiKey) {
      try {
        const oaResp = await fetch('https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openaiApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-image-1',
            prompt,
            size: dims.runwaySize,
            n: 1,
          }),
        });
        if (oaResp.ok) {
          const data = (await oaResp.json()) as { data?: { url?: string; b64_json?: string }[] };
          const first = data?.data?.[0];
          if (first?.url) {
            sendJson(res, 200, { imageUrl: first.url, provider: 'openai-gpt-image', credit: 'OpenAI Image' });
            return;
          }
          if (first?.b64_json) {
            sendJson(res, 200, {
              imageUrl: `data:image/png;base64,${first.b64_json}`,
              provider: 'openai-gpt-image',
              credit: 'OpenAI Image',
            });
            return;
          }
        }
      } catch {
        // fall through
      }
    }

    // 3) Google Gemini Imagen 3
    if (geminiApiKey) {
      try {
        const gResp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(
            geminiApiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              instances: [{ prompt }],
              parameters: {
                sampleCount: 1,
                aspectRatio: aspectRatio === '4:5' ? '3:4' : aspectRatio,
              },
            }),
          }
        );
        if (gResp.ok) {
          const data = (await gResp.json()) as {
            predictions?: { bytesBase64Encoded?: string; mimeType?: string }[];
          };
          const pred = data?.predictions?.[0];
          if (pred?.bytesBase64Encoded) {
            sendJson(res, 200, {
              imageUrl: `data:${pred.mimeType || 'image/jpeg'};base64,${pred.bytesBase64Encoded}`,
              provider: 'gemini-imagen',
              credit: 'Google Imagen 3',
            });
            return;
          }
        }
      } catch {
        // fall through
      }
    }

    // 4) Free real photography lookup via Wikimedia Commons (no API key, no watermark!)
    const stock = await searchRealStockPhoto(searchQuery);
    if (stock?.url) {
      sendJson(res, 200, { imageUrl: stock.url, provider: 'wikimedia-real-photo', credit: stock.credit });
      return;
    }

    sendJson(res, 200, { imageUrl: null, provider: 'cinema-procedural', credit: 'Dakken 2.5D Engine' });
  } catch (err) {
    sendJson(res, 502, { error: err instanceof Error ? err.message : 'AI image generation failed' });
  }
}
