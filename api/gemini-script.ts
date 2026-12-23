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

interface GeminiPart {
  thought?: boolean;
  text?: string;
}

interface GeminiResponse {
  candidates?: {
    content?: {
      parts?: GeminiPart[];
    };
  }[];
  error?: { message?: string; status?: string };
}

function extractThoughtsAndText(data: GeminiResponse): { thoughtSummary: string; text: string } {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const thoughts: string[] = [];
  const outputs: string[] = [];
  for (const p of parts) {
    if (!p?.text) continue;
    if (p.thought) thoughts.push(p.text.trim());
    else outputs.push(p.text.trim());
  }
  return {
    thoughtSummary: thoughts.join('\n\n').trim(),
    text: outputs.join('\n').trim(),
  };
}

function cleanJsonString(raw: string): string {
  const stripped = raw.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start !== -1 && end > start) {
    return stripped.slice(start, end + 1);
  }
  return stripped;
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
    const action = String(body.action || 'script');
    const apiKey = String(body.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
    const requestedModel = String(body.model || 'gemini-2.5-flash').trim();

    if (!apiKey) {
      sendJson(res, 400, {
        error: 'Chưa kết nối Gemini API Key. Hãy bấm "Đăng nhập Gemini" để kết nối 1 chạm!',
      });
      return;
    }

    // === ACTION: PING (Verify Gemini Connection Live & List Available Models) ===
    if (action === 'ping') {
      const mResp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
      );
      const mData = (await mResp.json()) as {
        models?: { name?: string; displayName?: string }[];
        error?: { message?: string };
      };
      if (!mResp.ok) {
        sendJson(res, mResp.status, {
          ok: false,
          error: mData?.error?.message || 'Khóa Gemini không hợp lệ hoặc đã hết hạn.',
        });
        return;
      }
      const names = (mData.models || []).map((m) => (m.name || '').replace(/^models\//, ''));
      const available = names.filter((n) => /gemini|imagen|veo/i.test(n)).slice(0, 18);
      const hasVeo = names.some((n) => /veo|omni/i.test(n));
      const hasImagen = names.some((n) => /imagen/i.test(n));
      sendJson(res, 200, {
        ok: true,
        availableModels: available,
        hasVeo,
        hasImagen,
      });
      return;
    }

    // === ACTION: SCRIPT (Gemini Thinking -> Creative Breakdown + Character Sheet + Full Storyboard) ===
    const idea = String(body.idea || '').trim();
    const genre = String(body.genre || 'travel-dialogue');
    const totalDuration = Math.max(15, Math.min(300, Number(body.totalDuration || 120)));
    const sceneCount = Math.max(2, Math.min(12, Number(body.sceneCount || 6)));
    const style = String(body.style || 'cinematic');
    const characterLockHint = String(body.characterLock || '').trim();
    const castIds = Array.isArray(body.castIds) && body.castIds.length > 0
      ? body.castIds.map(String)
      : ['mc-nu-nam', 'mc-nam-nam', 'mc-nu-bac', 'chuyen-gia'];

    const systemPrompt = `Bạn là Đạo diễn Điện ảnh AI & Biên kịch trưởng hàng đầu (phong cách ARRI Alexa, Google Veo 3.1, Kling 4.0).
Hãy SUY NGHĨ SÂU trước khi viết kịch bản: phân tích thông điệp cốt lõi, mạch cảm xúc 3 hồi (Mở đầu gây tò mò → Cao trào trải nghiệm → Lắng đọng/CTA), thiết kế ngoại hình đồng nhất cho từng nhân vật (characterSheet bằng tiếng Anh ngắn gọn để Imagen 3 & Veo vẽ giống hệt nhau ở mọi cảnh), chọn cỡ cảnh (DRONE/EWS/WS/MS/CU/ECU/POV/OTS), góc máy (zoom-in/zoom-out/pan-right/orbit/handheld), ánh sáng (golden-hour/blue-hour/volumetric-fog/neon-rain/natural-day/studio-key), và bối cảnh (mountain-mist/sunrise-bay/forest-waterfall/cafe-food/studio-podcast/golden-city/neon-night/starlight-ridge/ocean-waves/forest-light).

Ý tưởng của người dùng: "${idea}"
Thể loại: ${genre}
Phong cách: ${style}
Tổng thời lượng: ${totalDuration} giây (${sceneCount} phân cảnh)
Nhân vật khóa tham chiếu (nếu có): "${characterLockHint || 'Tự thiết kế nhân vật Việt Nam tự nhiên, chân thực'}"
Danh sách voiceId nhân vật khả dụng: ${castIds.join(', ')}

BẮT BUỘC trả về JSON thuần đúng cấu trúc sau (không kèm markdown):
{
  "reasoning": "Tóm tắt 3-4 câu suy nghĩ đạo diễn của Gemini bằng tiếng Việt: vì sao chọn mạch truyện, góc quay, ánh sáng và nhịp dựng này",
  "coreTheme": "Chủ đề & thông điệp cốt lõi (1 câu ngắn)",
  "emotionalArc": "Mạch cảm xúc 3 hồi (vd: Tò mò → Ngỡ ngàng → Bình yên)",
  "characterSheet": "Mô tả tiếng Anh cố định ngoại hình & trang phục nhân vật chính để giữ đồng nhất giữa mọi cảnh",
  "musicMood": "Thể loại nhạc nền phù hợp nhất",
  "colorGrade": "Tông màu điện ảnh đề xuất",
  "scenes": [
    {
      "title": "Tên cảnh ngắn tiếng Việt",
      "speakerVoiceId": "một trong các voiceId trên",
      "dialogue": "Lời thoại tiếng Việt tự nhiên, giàu cảm xúc, 16-26 từ, đúng nội dung ý tưởng",
      "actionDesc": "Mô tả cử động & di chuyển cụ thể của chủ thể trong cảnh bằng tiếng Việt",
      "shotType": "DRONE | EWS | WS | MS | CU | ECU | POV | OTS",
      "lensSpec": "vd: 24mm f/1.8 Anamorphic",
      "lighting": "golden-hour | blue-hour | volumetric-fog | neon-rain | natural-day | studio-key",
      "camera": "zoom-in | zoom-out | pan-right | orbit | handheld",
      "environment": "mountain-mist | sunrise-bay | forest-waterfall | cafe-food | studio-podcast | golden-city | neon-night | starlight-ridge | ocean-waves | forest-light",
      "visualPromptEn": "Complete photorealistic English prompt for Veo/Imagen 3 combining shot size, consistent characterSheet, specific physical movement, setting, camera rig, lighting, ARRI 24fps film realism"
    }
  ]
}`;

    const modelCandidates = Array.from(
      new Set([
        requestedModel,
        'gemini-2.5-flash',
        'gemini-2.5-pro',
        'gemini-2.0-flash',
        'gemini-3.5-flash-lite',
      ])
    );

    let lastError = 'Không gọi được mô hình Gemini.';
    for (const model of modelCandidates) {
      const supportsThinking = /gemini-2\.5|gemini-3/i.test(model);
      const requestBody: Record<string, unknown> = {
        contents: [{ role: 'user', parts: [{ text: systemPrompt }] }],
        generationConfig: {
          temperature: 0.8,
          responseMimeType: 'application/json',
          ...(supportsThinking
            ? {
                thinkingConfig: {
                  includeThoughts: true,
                  ...(model.includes('2.5') ? { thinkingBudget: 2048 } : {}),
                },
              }
            : {}),
        },
      };

      const gResp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        }
      );
      const gJson = (await gResp.json()) as GeminiResponse;
      if (!gResp.ok) {
        lastError = gJson?.error?.message || `HTTP ${gResp.status} (${model})`;
        // Retry without thinkingConfig if model rejected thinkingConfig specifically
        if (supportsThinking && /thinking|budget/i.test(lastError)) {
          delete (requestBody.generationConfig as Record<string, unknown>).thinkingConfig;
          const retryResp = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
              model
            )}:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(requestBody),
            }
          );
          const retryJson = (await retryResp.json()) as GeminiResponse;
          if (retryResp.ok) {
            const { thoughtSummary, text } = extractThoughtsAndText(retryJson);
            const parsed = JSON.parse(cleanJsonString(text)) as Record<string, unknown>;
            sendJson(res, 200, {
              modelUsed: model,
              thoughtSummary: thoughtSummary || String(parsed.reasoning || ''),
              directorNotes: {
                reasoning: String(parsed.reasoning || ''),
                coreTheme: String(parsed.coreTheme || ''),
                emotionalArc: String(parsed.emotionalArc || ''),
                characterSheet: String(parsed.characterSheet || ''),
                musicMood: String(parsed.musicMood || ''),
                colorGrade: String(parsed.colorGrade || ''),
              },
              scenes: Array.isArray(parsed.scenes) ? parsed.scenes : [],
            });
            return;
          }
        }
        continue;
      }

      const { thoughtSummary, text } = extractThoughtsAndText(gJson);
      if (!text) {
        lastError = `Mô hình ${model} trả về nội dung rỗng.`;
        continue;
      }

      const parsed = JSON.parse(cleanJsonString(text)) as Record<string, unknown>;
      sendJson(res, 200, {
        modelUsed: model,
        thoughtSummary: thoughtSummary || String(parsed.reasoning || ''),
        directorNotes: {
          reasoning: String(parsed.reasoning || ''),
          coreTheme: String(parsed.coreTheme || ''),
          emotionalArc: String(parsed.emotionalArc || ''),
          characterSheet: String(parsed.characterSheet || ''),
          musicMood: String(parsed.musicMood || ''),
          colorGrade: String(parsed.colorGrade || ''),
        },
        scenes: Array.isArray(parsed.scenes) ? parsed.scenes : [],
      });
      return;
    }

    sendJson(res, 502, { error: lastError });
  } catch (err) {
    sendJson(res, 502, { error: err instanceof Error ? err.message : 'Gemini script error' });
  }
}
