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

function toRunwayRatio(aspectRatio: string): string {
  if (aspectRatio === '9:16') return '720:1280';
  if (aspectRatio === '1:1') return '960:960';
  if (aspectRatio === '4:5') return '832:1104';
  return '1280:720';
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
    const action = String(body.action || 'submit'); // 'submit' | 'status'
    const provider = String(body.provider || 'fal'); // 'fal' | 'runway' | 'gemini-veo'
    const prompt = String(body.prompt || '').trim();
    const imageUrl = typeof body.imageUrl === 'string' && body.imageUrl.trim() ? body.imageUrl.trim() : undefined;
    const aspectRatio = String(body.aspectRatio || '16:9');
    const duration = Math.max(4, Math.min(10, Number(body.duration || 5)));

    const falApiKey = String(body.falApiKey || process.env.FAL_KEY || '').trim();
    const runwayApiKey = String(body.runwayApiKey || process.env.RUNWAY_API_KEY || '').trim();
    const geminiApiKey = String(body.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
    const apizApiKey = String(body.apizApiKey || process.env.APIZ_API_KEY || '').trim();
    const customApiBaseUrl = String(body.customApiBaseUrl || '').trim().replace(/\/+$/, '');
    const customApiKey = String(body.customApiKey || '').trim();

    // === APIZ (VNĐ / VietQR) & CUSTOM OPENAI-COMPATIBLE VIDEO GATEWAY ===
    // Supports gemini-omni-1.2-flash (600đ/s), grok-imagine-video-1.5 (850đ/s),
    // seedance-2.0-mini (900đ/s), minimax-h3 (1.000đ/s), seedance-2.6-flash (1.000đ/s), wan3.0-video (2.140đ/s)
    if (provider === 'apiz' || provider === 'custom') {
      const base = provider === 'apiz' ? 'https://api.apiz.vn' : customApiBaseUrl;
      const token = provider === 'apiz' ? apizApiKey : customApiKey;
      if (!token || !base) {
        sendJson(res, 400, {
          error:
            provider === 'apiz'
              ? 'Thiếu APIZ API Key (VNĐ / VietQR). Hãy mở mục Kết nối AI để nhập khóa.'
              : 'Thiếu Base URL hoặc API Key cho cổng tùy chỉnh.',
        });
        return;
      }
      const v1 = base.endsWith('/v1') ? base : `${base}/v1`;
      const modelId = String(body.model || 'gemini-omni-1.2-flash').trim();

      if (action === 'submit') {
        const payload: Record<string, unknown> = {
          model: modelId,
          prompt,
          aspect_ratio: aspectRatio === '4:5' ? '3:4' : aspectRatio,
          duration: Math.max(4, Math.min(10, duration)),
        };
        if (imageUrl) payload.image_url = imageUrl;

        let resp = await fetch(`${v1}/videos/generations`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
        if (resp.status === 404) {
          resp = await fetch(`${v1}/videos`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
          });
        }
        const data = (await resp.json()) as {
          id?: string;
          task_id?: string;
          request_id?: string;
          video_url?: string;
          data?: { url?: string }[];
          error?: { message?: string } | string;
        };
        if (!resp.ok) {
          const msg =
            typeof data?.error === 'string'
              ? data.error
              : data?.error?.message || `HTTP ${resp.status} khi gọi ${modelId}`;
          sendJson(res, resp.status || 502, { error: msg });
          return;
        }
        const directUrl = data.video_url || data.data?.[0]?.url;
        if (directUrl) {
          sendJson(res, 200, { provider, modelId, status: 'COMPLETED', videoUrl: directUrl });
          return;
        }
        const jobId = data.id || data.task_id || data.request_id;
        if (jobId) {
          sendJson(res, 200, { provider, modelId, requestId: jobId, status: 'IN_QUEUE' });
          return;
        }
        sendJson(res, 502, { error: 'Cổng API không trả về video_url hoặc mã tác vụ.' });
        return;
      }

      if (action === 'status') {
        const requestId = String(body.requestId || '').trim();
        let stResp = await fetch(`${v1}/videos/generations/${encodeURIComponent(requestId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (stResp.status === 404) {
          stResp = await fetch(`${v1}/videos/${encodeURIComponent(requestId)}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
        }
        const stData = (await stResp.json()) as {
          status?: string;
          video_url?: string;
          output?: { url?: string } | string[];
          url?: string;
          error?: { message?: string } | string;
        };
        const outUrl =
          stData.video_url ||
          stData.url ||
          (Array.isArray(stData.output) ? stData.output[0] : stData.output?.url);
        if (outUrl || /succeed|complet/i.test(String(stData.status || ''))) {
          if (outUrl) {
            sendJson(res, 200, { status: 'COMPLETED', videoUrl: outUrl });
            return;
          }
        }
        if (/fail|error/i.test(String(stData.status || ''))) {
          sendJson(res, 200, {
            status: 'FAILED',
            error: typeof stData.error === 'string' ? stData.error : stData.error?.message || 'Render thất bại',
          });
          return;
        }
        sendJson(res, 200, { status: stData.status || 'IN_PROGRESS' });
        return;
      }
    }

    // === FAL.AI QUEUE (Kling Pro / Google Veo 3.1 / MiniMax H3 / Wan 3.0) ===
    if (provider === 'fal') {
      if (!falApiKey) {
        sendJson(res, 400, { error: 'Thiếu FAL_KEY. Hãy thêm Fal.ai API Key trong Cài đặt AI để render video MP4 thật.' });
        return;
      }

      const requestedModel = String(body.model || 'fal-ai/kling-video/v2.6/pro/text-to-video');
      const modelId = imageUrl && requestedModel.includes('text-to-video')
        ? requestedModel.replace('text-to-video', 'image-to-video')
        : requestedModel;

      if (action === 'submit') {
        const payload: Record<string, unknown> = {
          prompt,
          aspect_ratio: aspectRatio === '4:5' ? '3:4' : aspectRatio,
          duration: modelId.includes('kling') ? (duration >= 8 ? '10' : '5') : `${Math.min(8, duration)}s`,
        };
        if (imageUrl) {
          payload.image_url = imageUrl;
        }
        if (modelId.includes('veo3.1')) {
          payload.generate_audio = true;
        }

        const qResp = await fetch(`https://queue.fal.run/${modelId}`, {
          method: 'POST',
          headers: {
            Authorization: `Key ${falApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
        const data = (await qResp.json()) as { request_id?: string; status_url?: string; response_url?: string; detail?: unknown; error?: string };
        if (!qResp.ok || !data.request_id) {
          sendJson(res, qResp.status || 502, {
            error: data?.error || JSON.stringify(data?.detail || data),
          });
          return;
        }
        sendJson(res, 200, {
          provider: 'fal',
          requestId: data.request_id,
          statusUrl: data.status_url,
          responseUrl: data.response_url,
          modelId,
          status: 'IN_QUEUE',
        });
        return;
      }

      if (action === 'status') {
        const statusUrl = String(body.statusUrl || '');
        const responseUrl = String(body.responseUrl || '');
        if (!statusUrl) {
          sendJson(res, 400, { error: 'Missing statusUrl' });
          return;
        }
        const sResp = await fetch(statusUrl, {
          headers: { Authorization: `Key ${falApiKey}` },
        });
        const sData = (await sResp.json()) as { status?: string; error?: string };
        if (sData.status === 'COMPLETED' && responseUrl) {
          const rResp = await fetch(responseUrl, {
            headers: { Authorization: `Key ${falApiKey}` },
          });
          const rData = (await rResp.json()) as { video?: { url?: string }; output?: { url?: string } };
          const videoUrl = rData?.video?.url || rData?.output?.url;
          sendJson(res, 200, { status: 'COMPLETED', videoUrl });
          return;
        }
        if (sData.status === 'FAILED') {
          sendJson(res, 200, { status: 'FAILED', error: sData.error || 'Generation failed' });
          return;
        }
        sendJson(res, 200, { status: sData.status || 'IN_PROGRESS' });
        return;
      }
    }

    // === RUNWAY GEN-4 TURBO ===
    if (provider === 'runway') {
      if (!runwayApiKey) {
        sendJson(res, 400, { error: 'Thiếu Runway API Key. Hãy thêm trong Cài đặt AI.' });
        return;
      }
      if (action === 'submit') {
        const endpoint = imageUrl
          ? 'https://api.dev.runwayml.com/v1/image_to_video'
          : 'https://api.dev.runwayml.com/v1/text_to_video';
        const payload: Record<string, unknown> = {
          model: imageUrl ? 'gen4_turbo' : 'gen4.5',
          promptText: prompt.slice(0, 990),
          ratio: toRunwayRatio(aspectRatio),
          duration: duration >= 8 ? 10 : 5,
        };
        if (imageUrl) payload.promptImage = imageUrl;

        const rResp = await fetch(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${runwayApiKey}`,
            'X-Runway-Version': '2024-11-06',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
        const data = (await rResp.json()) as { id?: string; error?: string };
        if (!rResp.ok || !data.id) {
          sendJson(res, rResp.status || 502, { error: data?.error || JSON.stringify(data) });
          return;
        }
        sendJson(res, 200, { provider: 'runway', requestId: data.id, status: 'IN_QUEUE' });
        return;
      }
      if (action === 'status') {
        const requestId = String(body.requestId || '');
        const tResp = await fetch(`https://api.dev.runwayml.com/v1/tasks/${encodeURIComponent(requestId)}`, {
          headers: {
            Authorization: `Bearer ${runwayApiKey}`,
            'X-Runway-Version': '2024-11-06',
          },
        });
        const data = (await tResp.json()) as { status?: string; output?: string[]; failure?: string };
        if (data.status === 'SUCCEEDED' && data.output?.[0]) {
          sendJson(res, 200, { status: 'COMPLETED', videoUrl: data.output[0] });
          return;
        }
        if (data.status === 'FAILED') {
          sendJson(res, 200, { status: 'FAILED', error: data.failure || 'Runway task failed' });
          return;
        }
        sendJson(res, 200, { status: data.status || 'IN_PROGRESS' });
        return;
      }
    }

    // === GOOGLE GEMINI OMNI 1.2 FLASH (Official Interactions API) -> VEO 3.0/2.0 Fallback ===
    if (provider === 'gemini-veo') {
      if (!geminiApiKey) {
        sendJson(res, 400, { error: 'Thiếu Gemini API Key. Hãy bấm "Đăng nhập Gemini" để kết nối.' });
        return;
      }
      if (action === 'submit') {
        // 1) Try official Gemini Omni 1.2 Flash via Interactions API (supports 3-15s video + native audio & lip sync!)
        try {
          const omniInput: unknown =
            imageUrl && imageUrl.startsWith('data:image/')
              ? [
                  { type: 'text', text: prompt },
                  (() => {
                    const m = imageUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
                    return m ? { type: 'image', mime_type: m[1], data: m[2] } : { type: 'text', text: '' };
                  })(),
                ]
              : prompt;

          const omniResp = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(
              geminiApiKey
            )}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                model: 'gemini-omni-1.2-flash',
                input: omniInput,
              }),
            }
          );
          if (omniResp.ok) {
            const oData = (await omniResp.json()) as {
              id?: string;
              status?: string;
              steps?: { content?: { type?: string; data?: string; mime_type?: string; file_uri?: string }[] }[];
              outputs?: { type?: string; data?: string; mime_type?: string; uri?: string }[];
            };
            const allParts = [
              ...(oData.steps?.flatMap((s) => s.content || []) || []),
              ...(oData.outputs || []),
            ];
            const vidPart = allParts.find((p) => p?.mime_type?.startsWith('video') || p?.type === 'video');
            if (vidPart?.data) {
              sendJson(res, 200, {
                provider: 'gemini-omni',
                modelId: 'gemini-omni-1.2-flash',
                status: 'COMPLETED',
                videoUrl: `data:${vidPart.mime_type || 'video/mp4'};base64,${vidPart.data}`,
              });
              return;
            }
            const uri =
              (vidPart as { file_uri?: string; uri?: string } | undefined)?.file_uri ||
              (vidPart as { file_uri?: string; uri?: string } | undefined)?.uri;
            if (uri) {
              sendJson(res, 200, {
                provider: 'gemini-omni',
                modelId: 'gemini-omni-1.2-flash',
                status: 'COMPLETED',
                videoUrl: uri.includes('key=') ? uri : `${uri}${uri.includes('?') ? '&' : '?'}key=${encodeURIComponent(geminiApiKey)}`,
              });
              return;
            }
            if (oData.id) {
              sendJson(res, 200, {
                provider: 'gemini-veo',
                modelId: 'gemini-omni-1.2-flash',
                requestId: `interactions/${oData.id}`,
                status: 'IN_QUEUE',
              });
              return;
            }
          }
        } catch {
          // Fall through to Veo predictLongRunning
        }

        // 2) Fallback: Veo 3.0 -> Veo 2.0 predictLongRunning
        const instance: Record<string, unknown> = { prompt };
        if (imageUrl && imageUrl.startsWith('data:image/')) {
          const m = imageUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
          if (m) {
            instance.image = { mimeType: m[1], bytesBase64Encoded: m[2] };
          }
        }
        const veoModels = ['veo-3.0-generate-001', 'veo-2.0-generate-001'];
        let lastErr = 'Gemini Omni 1.2 Flash / Veo không khả dụng trên khóa này.';
        for (const vm of veoModels) {
          const vResp = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${vm}:predictLongRunning?key=${encodeURIComponent(
              geminiApiKey
            )}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                instances: [instance],
                parameters: {
                  aspectRatio: aspectRatio === '4:5' ? '3:4' : aspectRatio,
                  durationSeconds: Math.min(8, Math.max(5, duration)),
                },
              }),
            }
          );
          const data = (await vResp.json()) as { name?: string; error?: { message?: string } };
          if (vResp.ok && data.name) {
            sendJson(res, 200, { provider: 'gemini-veo', modelId: vm, requestId: data.name, status: 'IN_QUEUE' });
            return;
          }
          lastErr = data?.error?.message || `HTTP ${vResp.status} (${vm})`;
        }
        sendJson(res, 502, { error: lastErr });
        return;
      }
      if (action === 'status') {
        const opName = String(body.requestId || '');
        if (opName.startsWith('interactions/')) {
          const iResp = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/${opName}?key=${encodeURIComponent(geminiApiKey)}`
          );
          const iData = (await iResp.json()) as {
            status?: string;
            error?: { message?: string };
            steps?: { content?: { type?: string; data?: string; mime_type?: string; file_uri?: string; uri?: string }[] }[];
            outputs?: { type?: string; data?: string; mime_type?: string; uri?: string; file_uri?: string }[];
          };
          if (iData.error || iData.status === 'failed') {
            sendJson(res, 200, { status: 'FAILED', error: iData.error?.message || 'Omni video failed' });
            return;
          }
          const allParts = [
            ...(iData.steps?.flatMap((s) => s.content || []) || []),
            ...(iData.outputs || []),
          ];
          const vidPart = allParts.find((p) => p?.mime_type?.startsWith('video') || p?.type === 'video');
          if (vidPart?.data) {
            sendJson(res, 200, {
              status: 'COMPLETED',
              videoUrl: `data:${vidPart.mime_type || 'video/mp4'};base64,${vidPart.data}`,
            });
            return;
          }
          const uri = vidPart?.file_uri || vidPart?.uri;
          if (uri) {
            sendJson(res, 200, {
              status: 'COMPLETED',
              videoUrl: uri.includes('key=') ? uri : `${uri}${uri.includes('?') ? '&' : '?'}key=${encodeURIComponent(geminiApiKey)}`,
            });
            return;
          }
          sendJson(res, 200, { status: iData.status === 'completed' ? 'FAILED' : 'IN_PROGRESS' });
          return;
        }
        const sResp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/${opName}?key=${encodeURIComponent(geminiApiKey)}`
        );
        const data = (await sResp.json()) as {
          done?: boolean;
          error?: { message?: string };
          response?: { generateVideoResponse?: { generatedSamples?: { video?: { uri?: string } }[] } };
        };
        if (data.error) {
          sendJson(res, 200, { status: 'FAILED', error: data.error.message });
          return;
        }
        if (data.done) {
          const uri = data.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri;
          sendJson(res, 200, {
            status: uri ? 'COMPLETED' : 'FAILED',
            videoUrl: uri ? `${uri}&key=${encodeURIComponent(geminiApiKey)}` : undefined,
          });
          return;
        }
        sendJson(res, 200, { status: 'IN_PROGRESS' });
        return;
      }
    }

    sendJson(res, 400, { error: 'Unsupported provider or action' });
  } catch (err) {
    sendJson(res, 502, { error: err instanceof Error ? err.message : 'AI video request failed' });
  }
}
