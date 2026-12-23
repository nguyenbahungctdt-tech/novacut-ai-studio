import type {
  AiVideoStyle,
  ApiSettings,
  AspectRatio,
  CameraMotion,
  LightingMood,
  SceneEnvironment,
  ShotType,
} from '../types/editor';

export interface DirectorPromptInput {
  shotType: ShotType;
  lensSpec: string;
  subjectAction: string;
  environment: SceneEnvironment;
  visualBrief: string;
  camera: CameraMotion;
  lighting: LightingMood;
  style: AiVideoStyle;
  characterLock?: string;
}

const CAMERA_EN: Record<CameraMotion, string> = {
  'zoom-in': 'smooth slow dolly-in push toward subject',
  'zoom-out': 'cinematic pull-back crane reveal widening the frame',
  'pan-right': 'fluid lateral tracking pan following the action from left to right',
  orbit: 'stabilized 180-degree orbital steadicam shot around the subject',
  handheld: 'organic documentary handheld camera with subtle micro-motion',
};

const LIGHTING_EN: Record<LightingMood, string> = {
  'golden-hour': 'warm golden hour sunlight, soft volumetric rays, long natural shadows',
  'blue-hour': 'twilight blue hour ambient sky, crisp rim lighting, deep atmospheric contrast',
  'volumetric-fog': 'dense drifting volumetric mountain mist, diffused backlight through clouds',
  'neon-rain': 'wet asphalt reflections, glowing neon lantern rim light, night bokeh',
  'natural-day': 'soft diffused natural daylight, realistic skin tones and true foliage color',
  'studio-key': 'cinematic three-point studio key lighting, warm practical background accents',
};

const ENV_SEARCH_EN: Record<SceneEnvironment, string> = {
  'mountain-mist': 'Vietnam highland sunrise sea of clouds mountain landscape',
  'sunrise-bay': 'Ha Long Bay Vietnam sunrise wooden boat emerald water',
  'forest-waterfall': 'Vietnam tropical jungle waterfall mist lush forest',
  'cafe-food': 'cozy Vietnamese coffee shop mountain view warm lighting',
  'studio-podcast': 'modern podcast recording studio microphone moody lighting',
  'golden-city': 'Ho Chi Minh City Saigon sunset skyline river golden hour',
  'neon-night': 'Hoi An Vietnam night market glowing lanterns street',
  'starlight-ridge': 'milky way starry night sky mountains camp Vietnam',
  'ocean-waves': 'Vietnam tropical beach turquoise ocean waves aerial',
  'forest-light': 'sunbeams pine forest Da Lat Vietnam morning fog',
};

const STYLE_EN: Record<AiVideoStyle, string> = {
  cinematic: 'shot on ARRI Alexa 65, 24fps, Kodak Vision3 500T film grain, shallow depth of field, photorealistic',
  documentary: 'National Geographic documentary cinematography, crisp natural textures, authentic colors, photorealistic',
  cyberpunk: 'anamorphic neon cinematography, rain reflections, sharp contrast, photorealistic',
  anime: 'warm sunset cinematic film color grading, dreamy golden atmosphere, photorealistic',
  dreamscape: 'ethereal misty aerial landscape cinematography, soft halation, photorealistic',
  product: 'commercial luxury travel film, ultra-sharp 4K HDR, clean studio highlights, photorealistic',
};

/**
 * Builds an industry-standard generative video prompt following Google Veo 3.1 / Kling 4.0 structure:
 * [Shot Size + Lens] + [Subject & Consistent Lock] + [Physical Action & Motion] +
 * [Environment/Context] + [Camera Rig] + [Lighting/Atmosphere] + [Film Stock].
 */
export function buildDirectorPrompt(input: DirectorPromptInput): string {
  const parts = [
    `${input.shotType} shot, ${input.lensSpec}`,
    input.characterLock ? `Subject: ${input.characterLock}` : '',
    `Action: ${input.subjectAction || input.visualBrief}`,
    `Setting: ${ENV_SEARCH_EN[input.environment]}`,
    `Camera: ${CAMERA_EN[input.camera]}`,
    `Lighting: ${LIGHTING_EN[input.lighting]}`,
    STYLE_EN[input.style],
  ].filter(Boolean);
  return parts.join('. ');
}

export function getEnvironmentStockQuery(env: SceneEnvironment, extraHint = ''): string {
  const base = ENV_SEARCH_EN[env] || 'Vietnam landscape sunrise';
  const cleanHint = extraHint.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
  if (/ha long|hạ long/i.test(cleanHint)) return 'Ha Long Bay sunrise boat';
  if (/sài gòn|saigon|hồ chí minh/i.test(cleanHint)) return 'Ho Chi Minh City sunset skyline';
  if (/đà lạt|da lat/i.test(cleanHint)) return 'Da Lat pine forest morning fog';
  if (/hội an|hoi an/i.test(cleanHint)) return 'Hoi An lanterns night Vietnam';
  if (/sapa|sa pa|mù cang chải|ruộng bậc thang/i.test(cleanHint)) return 'Sapa rice terraces clouds sunrise';
  if (/cà phê|coffee/i.test(cleanHint)) return 'Vietnamese coffee cup wooden table';
  return base;
}

export interface KeyframeResult {
  imageUrl: string | null;
  provider: string;
  credit: string;
}

/**
 * Calls serverless /api/ai-image (Fal FLUX -> OpenAI -> Gemini Imagen -> Wikimedia real photo fallback).
 */
export async function requestSceneKeyframe(opts: {
  prompt: string;
  searchQuery: string;
  aspectRatio: AspectRatio;
  apiSettings: ApiSettings;
}): Promise<KeyframeResult> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 14000);
    const resp = await fetch('/api/ai-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        prompt: opts.prompt,
        searchQuery: opts.searchQuery,
        aspectRatio: opts.aspectRatio,
        apizApiKey: opts.apiSettings.apizApiKey || '',
        apizImageModel: opts.apiSettings.preferredApizImageModel || 'gpt-image-2.6-sunburst',
        customApiBaseUrl: opts.apiSettings.customApiBaseUrl || '',
        customApiKey: opts.apiSettings.customApiKey || '',
        falApiKey: opts.apiSettings.falApiKey || '',
        geminiApiKey: opts.apiSettings.geminiApiKey || '',
        openaiApiKey: opts.apiSettings.openaiApiKey || '',
      }),
    });
    window.clearTimeout(timer);
    if (!resp.ok) return { imageUrl: null, provider: 'offline', credit: 'Dakken 2.5D Engine' };
    const data = (await resp.json()) as KeyframeResult;
    return {
      imageUrl: data.imageUrl || null,
      provider: data.provider || 'cinema-procedural',
      credit: data.credit || 'Dakken 2.5D Engine',
    };
  } catch {
    return { imageUrl: null, provider: 'offline', credit: 'Dakken 2.5D Engine' };
  }
}

export interface StockVideoResult {
  videoUrl: string | null;
  posterUrl?: string;
  duration?: number;
  provider: string;
  credit: string;
}

/**
 * Calls serverless /api/ai-stock-video (Pexels HD MP4 -> Pixabay CC0 MP4 -> Wikimedia Commons WebM/MP4).
 * Never returns still images!
 */
export async function requestSceneStockVideo(opts: {
  searchQuery: string;
  fallbackQuery?: string;
  aspectRatio: AspectRatio;
  apiSettings: ApiSettings;
}): Promise<StockVideoResult> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 14000);
    const resp = await fetch('/api/ai-stock-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        searchQuery: opts.searchQuery,
        fallbackQuery: opts.fallbackQuery || 'Vietnam nature landscape',
        aspectRatio: opts.aspectRatio,
        pexelsApiKey: opts.apiSettings.pexelsApiKey || '',
        pixabayApiKey: opts.apiSettings.pixabayApiKey || '',
      }),
    });
    window.clearTimeout(timer);
    if (!resp.ok) {
      return { videoUrl: null, provider: 'living-animation', credit: 'Dakken Living Engine' };
    }
    const data = (await resp.json()) as StockVideoResult;
    return {
      videoUrl: data.videoUrl || null,
      posterUrl: data.posterUrl,
      duration: data.duration,
      provider: data.provider || 'living-animation',
      credit: data.credit || 'Dakken Living Engine',
    };
  } catch {
    return { videoUrl: null, provider: 'living-animation', credit: 'Dakken Living Engine' };
  }
}

export function detectActiveVideoProvider(apiSettings: ApiSettings): {
  provider: 'apiz' | 'custom' | 'fal' | 'runway' | 'gemini-veo' | 'auto-free';
  label: string;
  hasCloudMp4: boolean;
} {
  if (apiSettings.apizApiKey?.trim() && (apiSettings.preferredGateway === 'apiz' || !apiSettings.preferredGateway)) {
    const m = apiSettings.preferredApizVideoModel || 'gemini-omni-1.2-flash';
    return { provider: 'apiz', label: `APIZ VNĐ • ${m}`, hasCloudMp4: true };
  }
  if (apiSettings.customApiBaseUrl?.trim() && apiSettings.customApiKey?.trim() && apiSettings.preferredGateway === 'custom') {
    return { provider: 'custom', label: `Custom Gateway • ${apiSettings.preferredApizVideoModel || 'video'}`, hasCloudMp4: true };
  }
  if (apiSettings.falApiKey?.trim()) {
    const m = apiSettings.preferredVideoModel || '';
    const modelName = m.includes('veo3.1')
      ? 'Google Veo 3.1'
      : m.includes('wan-3.0')
      ? 'Wan 3.0'
      : m.includes('minimax')
      ? 'MiniMax H3 Max'
      : 'Kling 2.6 Pro';
    return { provider: 'fal', label: `${modelName} (MP4 thật qua Fal.ai)`, hasCloudMp4: true };
  }
  if (apiSettings.runwayApiKey?.trim()) {
    return { provider: 'runway', label: 'Runway Gen-4 Turbo (MP4 thật)', hasCloudMp4: true };
  }
  if (apiSettings.geminiApiKey?.trim()) {
    return { provider: 'gemini-veo', label: 'Gemini Omni 1.2 Flash / Veo (MP4 thật)', hasCloudMp4: true };
  }
  if (apiSettings.apizApiKey?.trim()) {
    const m = apiSettings.preferredApizVideoModel || 'gemini-omni-1.2-flash';
    return { provider: 'apiz', label: `APIZ VNĐ • ${m}`, hasCloudMp4: true };
  }
  if (apiSettings.pexelsApiKey?.trim() || apiSettings.pixabayApiKey?.trim()) {
    return {
      provider: 'auto-free',
      label: 'Video Chuyển Động Thật (Pexels / Pixabay HD MP4 + Hoạt cảnh)',
      hasCloudMp4: false,
    };
  }
  return {
    provider: 'auto-free',
    label: 'Video Chuyển Động (Stock WebM/MP4 + Hoạt cảnh Nhân vật 2D)',
    hasCloudMp4: false,
  };
}

/**
 * Submits & polls a real generative AI video job (APIZ VNĐ / Custom / Kling / Veo 3.1 / Runway Gen-4 / Wan 3.0 / MiniMax H3).
 */
export async function requestRealCloudVideo(opts: {
  prompt: string;
  imageUrl?: string;
  aspectRatio: AspectRatio;
  duration: number;
  apiSettings: ApiSettings;
  onStatus?: (msg: string) => void;
}): Promise<{ videoUrl: string; providerLabel: string }> {
  const detected = detectActiveVideoProvider(opts.apiSettings);
  if (!detected.hasCloudMp4) {
    throw new Error('Chưa nhập API Key video AI (APIZ VNĐ / Gemini / Fal.ai / Runway) trong Kết nối AI.');
  }

  const chosenModel =
    detected.provider === 'apiz' || detected.provider === 'custom'
      ? opts.apiSettings.preferredApizVideoModel || 'gemini-omni-1.2-flash'
      : opts.apiSettings.preferredVideoModel;

  opts.onStatus?.(`Đang gửi lệnh render đến ${detected.label}...`);
  const submitResp = await fetch('/api/ai-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'submit',
      provider: detected.provider,
      model: chosenModel,
      prompt: opts.prompt,
      imageUrl: opts.imageUrl,
      aspectRatio: opts.aspectRatio,
      duration: opts.duration,
      apizApiKey: opts.apiSettings.apizApiKey || '',
      customApiBaseUrl: opts.apiSettings.customApiBaseUrl || '',
      customApiKey: opts.apiSettings.customApiKey || '',
      falApiKey: opts.apiSettings.falApiKey || '',
      runwayApiKey: opts.apiSettings.runwayApiKey || '',
      geminiApiKey: opts.apiSettings.geminiApiKey || '',
    }),
  });
  const submitData = (await submitResp.json()) as {
    requestId?: string;
    statusUrl?: string;
    responseUrl?: string;
    status?: string;
    videoUrl?: string;
    error?: string;
  };
  if (submitResp.ok && submitData.status === 'COMPLETED' && submitData.videoUrl) {
    return { videoUrl: submitData.videoUrl, providerLabel: detected.label };
  }
  if (!submitResp.ok || !submitData.requestId) {
    throw new Error(submitData.error || 'Không thể khởi tạo tác vụ render video AI.');
  }

  // Poll up to ~3 minutes
  for (let attempt = 1; attempt <= 45; attempt++) {
    await new Promise((r) => window.setTimeout(r, 4000));
    opts.onStatus?.(`Đang render video AI (${detected.label})... ${Math.min(96, attempt * 4)}%`);
    const stResp = await fetch('/api/ai-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'status',
        provider: detected.provider,
        requestId: submitData.requestId,
        statusUrl: submitData.statusUrl,
        responseUrl: submitData.responseUrl,
        apizApiKey: opts.apiSettings.apizApiKey || '',
        customApiBaseUrl: opts.apiSettings.customApiBaseUrl || '',
        customApiKey: opts.apiSettings.customApiKey || '',
        falApiKey: opts.apiSettings.falApiKey || '',
        runwayApiKey: opts.apiSettings.runwayApiKey || '',
        geminiApiKey: opts.apiSettings.geminiApiKey || '',
      }),
    });
    const stData = (await stResp.json()) as { status?: string; videoUrl?: string; error?: string };
    if (stData.status === 'COMPLETED' && stData.videoUrl) {
      return { videoUrl: stData.videoUrl, providerLabel: detected.label };
    }
    if (stData.status === 'FAILED') {
      throw new Error(stData.error || 'Render video AI thất bại.');
    }
  }
  throw new Error('Hết thời gian chờ render video AI — vui lòng thử lại.');
}

export interface GeminiDirectorNotes {
  modelUsed: string;
  thoughtSummary: string;
  reasoning: string;
  coreTheme: string;
  emotionalArc: string;
  characterSheet: string;
  musicMood: string;
  colorGrade: string;
}

export interface GeminiScriptResult {
  notes: GeminiDirectorNotes;
  scenes: {
    title?: string;
    speakerVoiceId?: string;
    dialogue?: string;
    actionDesc?: string;
    shotType?: ShotType;
    lensSpec?: string;
    lighting?: LightingMood;
    camera?: CameraMotion;
    environment?: SceneEnvironment;
    visualPromptEn?: string;
  }[];
}

/**
 * Calls server-side /api/gemini-script using Gemini Helium / Gemini 4 Neon thinking
 * to reason through story, lock a consistent characterSheet, and generate a complete multi-shot storyboard!
 */
export async function requestGeminiThinkingScript(opts: {
  idea: string;
  genre: string;
  totalDuration: number;
  sceneCount: number;
  style: AiVideoStyle;
  characterLock?: string;
  castIds: string[];
  apiSettings: ApiSettings;
}): Promise<GeminiScriptResult | null> {
  const useApiz =
    Boolean(opts.apiSettings.apizApiKey?.trim()) &&
    (opts.apiSettings.preferredGateway === 'apiz' || !opts.apiSettings.geminiApiKey?.trim());
  const useCustom =
    Boolean(opts.apiSettings.customApiBaseUrl?.trim() && opts.apiSettings.customApiKey?.trim()) &&
    opts.apiSettings.preferredGateway === 'custom';
  const useGemini = Boolean(opts.apiSettings.geminiApiKey?.trim()) && !useApiz && !useCustom;

  if (!useApiz && !useCustom && !useGemini) return null;

  const gateway = useApiz ? 'apiz' : useCustom ? 'custom' : 'gemini';
  const model =
    useApiz || useCustom
      ? opts.apiSettings.preferredApizScriptModel || 'gemini-4-neon'
      : opts.apiSettings.preferredGeminiModel || 'gemini-helium';

  try {
    const resp = await fetch('/api/gemini-script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'script',
        gateway,
        apizApiKey: opts.apiSettings.apizApiKey?.trim() || '',
        customApiBaseUrl: opts.apiSettings.customApiBaseUrl?.trim() || '',
        customApiKey: opts.apiSettings.customApiKey?.trim() || '',
        geminiApiKey: opts.apiSettings.geminiApiKey?.trim() || '',
        model,
        thinkingLevel: opts.apiSettings.preferredGeminiThinkingLevel || 'HIGH',
        idea: opts.idea,
        genre: opts.genre,
        totalDuration: opts.totalDuration,
        sceneCount: opts.sceneCount,
        style: opts.style,
        characterLock: opts.characterLock || '',
        castIds: opts.castIds,
      }),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      modelUsed?: string;
      thoughtSummary?: string;
      directorNotes?: Partial<GeminiDirectorNotes>;
      scenes?: GeminiScriptResult['scenes'];
    };
    if (!Array.isArray(data.scenes) || data.scenes.length < 2) return null;
    return {
      notes: {
        modelUsed: data.modelUsed || model,
        thoughtSummary: data.thoughtSummary || data.directorNotes?.reasoning || '',
        reasoning: data.directorNotes?.reasoning || '',
        coreTheme: data.directorNotes?.coreTheme || '',
        emotionalArc: data.directorNotes?.emotionalArc || '',
        characterSheet: data.directorNotes?.characterSheet || '',
        musicMood: data.directorNotes?.musicMood || '',
        colorGrade: data.directorNotes?.colorGrade || '',
      },
      scenes: data.scenes,
    };
  } catch {
    return null;
  }
}
