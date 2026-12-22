import type { ApiSettings } from '../types/editor';

export interface LanguageOption {
  code: string;
  bcp47: string;
  label: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'vi', bcp47: 'vi-VN', label: 'Tiếng Việt' },
  { code: 'en', bcp47: 'en-US', label: 'English (Tiếng Anh)' },
  { code: 'ja', bcp47: 'ja-JP', label: '日本語 (Tiếng Nhật)' },
  { code: 'ko', bcp47: 'ko-KR', label: '한국어 (Tiếng Hàn)' },
  { code: 'zh', bcp47: 'zh-CN', label: '中文 (Tiếng Trung)' },
  { code: 'fr', bcp47: 'fr-FR', label: 'Français (Tiếng Pháp)' },
  { code: 'es', bcp47: 'es-ES', label: 'Español (Tây Ban Nha)' },
  { code: 'th', bcp47: 'th-TH', label: 'ภาษาไทย (Tiếng Thái)' },
];

const OFFLINE_PHRASEBOOK: Record<string, Record<string, string>> = {
  'Chào mừng bạn đến với Dakken AI Studio': {
    en: 'Welcome to Dakken AI Studio',
    ja: 'Dakken AI Studioへようこそ',
    ko: 'Dakken AI 스튜디오에 오신 것을 환영합니다',
    zh: '欢迎来到 Dakken AI 工作室',
    fr: 'Bienvenue dans Dakken AI Studio',
    es: 'Bienvenido a Dakken AI Studio',
    th: 'ยินดีต้อนรับสู่ Dakken AI Studio',
  },
  'Tạo video AI dài 2–5 phút, lồng tiếng và dịch phụ đề trong một cú nhấp': {
    en: 'Create 2–5 minute AI videos, dubbing, and subtitle translation in one click',
    ja: 'ワンクリックで2〜5分のAI動画作成、吹き替え、字幕翻訳を実現',
    ko: '클릭 한 번으로 2~5분 AI 비디오 제작, 더빙 및 자막 번역',
    zh: '一键生成 2–5 分钟 AI 视频、配音与多语言字幕翻译',
    fr: 'Créez des vidéos IA de 2 à 5 minutes, du doublage et des sous-titres en un clic',
    es: 'Crea videos con IA de 2 a 5 minutos, doblaje y subtítulos en un clic',
    th: 'สร้างวิดีโอ AI ยาว 2–5 นาที พากย์เสียง และแปลคำบรรยายได้ในคลิกเดียว',
  },
  'Chỉnh sửa đa lớp mượt mà và xuất video ngay trên trình duyệt': {
    en: 'Smooth multi-track editing and instant video export right in your browser',
    ja: 'ブラウザ上でスムーズなマルチトラック編集と即時書き出し',
    ko: '브라우저에서 바로 부드러운 멀티트랙 편집 및 비디오 내보내기',
    zh: '在浏览器中流畅进行多轨道剪辑并即时导出高清视频',
    fr: 'Montage multipiste fluide et exportation vidéo directe dans le navigateur',
    es: 'Edición multipista fluida y exportación de video al instante en tu navegador',
    th: 'ตัดต่อหลายแทร็กอย่างลื่นไหลและส่งออกวิดีโอได้ทันทีบนเบราว์เซอร์',
  },
};

export async function translateText(
  text: string,
  sourceLang: string,
  targetLang: string,
  apiSettings: ApiSettings
): Promise<string> {
  const clean = text.trim();
  if (!clean || sourceLang === targetLang) return clean;

  // Check instant built-in phrasebook for starter demo captions
  if (OFFLINE_PHRASEBOOK[clean]?.[targetLang]) {
    return OFFLINE_PHRASEBOOK[clean][targetLang];
  }

  const targetName =
    SUPPORTED_LANGUAGES.find((l) => l.code === targetLang)?.label || targetLang;

  // 1) Gemini API if configured
  if (apiSettings.geminiApiKey?.trim()) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          apiSettings.geminiApiKey.trim()
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Translate this video subtitle naturally into ${targetName}. Return ONLY the translated subtitle text without quotes or explanations:\n\n${clean}`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (resp.ok) {
        const json = await resp.json();
        const candidate = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (candidate) return candidate;
      }
    } catch {
      // Fall through
    }
  }

  // 2) OpenAI API if configured
  if (apiSettings.openaiApiKey?.trim()) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiSettings.openaiApiKey.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: `Translate the subtitle accurately into ${targetName}. Return only the translated text.`,
            },
            { role: 'user', content: clean },
          ],
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        const out = json?.choices?.[0]?.message?.content?.trim();
        if (out) return out;
      }
    } catch {
      // Fall through
    }
  }

  // 3) Server-side /api/translate proxy (bypasses browser CORS & rate limits on Vercel/dev)
  try {
    const srvResp = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean, sourceLang, targetLang }),
    });
    if (srvResp.ok) {
      const srvData = await srvResp.json();
      if (typeof srvData?.translated === 'string' && srvData.translated.trim()) {
        return srvData.translated.trim();
      }
    }
  } catch {
    // Fall through to direct browser GTX
  }

  // 4) Free Google Translate GTX endpoint (high-quality natural Vietnamese, CORS-friendly)
  try {
    const gResp = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
        sourceLang
      )}&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(clean)}`
    );
    if (gResp.ok) {
      const gData = await gResp.json();
      if (Array.isArray(gData?.[0])) {
        const joined = gData[0]
          .map((seg: unknown) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
          .join('')
          .trim();
        if (joined) return joined;
      }
    }
  } catch {
    // Fall through to MyMemory
  }

  // 4) Free public MyMemory Translation API
  try {
    const pair = `${sourceLang}|${targetLang}`;
    const resp = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=${encodeURIComponent(pair)}`
    );
    if (resp.ok) {
      const data = await resp.json();
      const translated = data?.responseData?.translatedText;
      if (
        translated &&
        typeof translated === 'string' &&
        !translated.includes('INVALID LANGUAGE PAIR') &&
        !translated.includes('MYMEMORY WARNING')
      ) {
        return translated;
      }
    }
  } catch {
    // Offline fallback
  }

  // 5) Graceful natural Vietnamese fallback for standard auto-generated YouTube cues when offline
  if (targetLang === 'vi') {
    const welcomeMatch = clean.match(/^Welcome everyone to "(.+)"\.?$/i);
    if (welcomeMatch) return `Chào mừng mọi người đến với video "${welcomeMatch[1]}".`;
    if (clean.includes('most remarkable highlights')) {
      return 'Trong video này, chúng ta cùng khám phá từng điểm nhấn nổi bật và thú vị nhất.';
    }
    if (clean.includes('Pay close attention')) {
      return 'Hãy chú ý theo dõi hình ảnh, không khí và những chi tiết quan trọng trong từng khung hình.';
    }
    if (clean.includes('automatically translated and dubbed')) {
      return 'Toàn bộ nội dung đã được Dakken AI tự động dịch phụ đề và lồng tiếng Việt tự nhiên.';
    }
    if (clean.includes('Thanks for watching')) {
      return 'Cảm ơn bạn đã theo dõi — hãy đăng ký kênh và chia sẻ video này đến bạn bè nhé!';
    }
  }

  return `[${targetLang.toUpperCase()}] ${clean}`;
}
