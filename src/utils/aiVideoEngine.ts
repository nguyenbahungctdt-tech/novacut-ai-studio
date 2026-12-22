import {
  DEFAULT_COLOR,
  DEFAULT_TRANSFORM,
  type AiSceneData,
  type AiVideoStyle,
  type ApiSettings,
  type AspectRatio,
  type CameraMotion,
  type MediaAsset,
  type SceneEnvironment,
  type TimelineClip,
  type TransitionType,
} from '../types/editor';
import { uid } from './time';
import { getVoiceById } from './voiceCast';

export type ScriptGenre =
  | 'travel-dialogue'
  | 'cinema-story'
  | 'documentary'
  | 'viral-promo'
  | 'podcast-duo';

export interface EditableScriptScene {
  id: string;
  index: number;
  title: string;
  speakerVoiceId: string;
  dialogue: string;
  visualBrief: string;
  duration: number;
  environment: SceneEnvironment;
  camera: CameraMotion;
  transition: TransitionType;
  attachedAssetId?: string;
}

export interface LongFormAiVideoRequest {
  prompt: string;
  style: AiVideoStyle;
  cameraMode: 'auto' | CameraMotion;
  totalDuration: number; // 15..300 seconds (up to 5 minutes)
  aspectRatio: AspectRatio;
  selectedMediaAssets: MediaAsset[];
  customScenes?: EditableScriptScene[];
  includeSubtitles: boolean;
  includeNarration: boolean;
  includeBgm: boolean;
  apiSettings: ApiSettings;
  onProgress?: (pct: number, statusText: string) => void;
}

export interface LongFormAiVideoResult {
  scenes: EditableScriptScene[];
  videoClips: TimelineClip[];
  subtitleClips: TimelineClip[];
  narrationItems: {
    startTime: number;
    duration: number;
    text: string;
    title: string;
    voiceId: string;
    speakerName: string;
  }[];
  totalDuration: number;
}

const AUTO_CAMERAS: CameraMotion[] = ['zoom-in', 'pan-right', 'orbit', 'zoom-out', 'handheld'];
const AUTO_TRANSITIONS: TransitionType[] = ['fade', 'zoom-in', 'slide-left', 'wipe'];

/**
 * Infers the most realistic visual environment directly from the scene's script text & visual brief.
 */
export function inferEnvironmentFromText(text: string, fallbackIndex: number): SceneEnvironment {
  const lower = text.toLowerCase();
  if (/đêm|tối|chợ đêm|ánh đèn|neon|phố đêm|bar|night/.test(lower)) return 'neon-night';
  if (/sao|đêm khuya|trăng|bầu trời đêm|star/.test(lower)) return 'starlight-ridge';
  if (/biển|sóng|vịnh|đảo|bãi cát|ocean|beach/.test(lower)) return 'ocean-waves';
  if (/hồ|bình minh|sáng sớm|nắng sớm|sunrise/.test(lower)) return 'sunrise-bay';
  if (/hoàng hôn|chiều tà|nắng chiều|thành phố|sài gòn|sunset|city/.test(lower)) return 'golden-city';
  if (/rừng|thác|suối|cây xanh|cà phê|ẩm thực|forest/.test(lower)) return 'forest-light';
  if (/núi|mây|săn mây|đèo|cao nguyên|đại ngàn|mountain/.test(lower)) return 'mountain-mist';

  const cycle: SceneEnvironment[] = [
    'sunrise-bay',
    'mountain-mist',
    'forest-light',
    'ocean-waves',
    'golden-city',
    'neon-night',
    'starlight-ridge',
  ];
  return cycle[fallbackIndex % cycle.length];
}

function getScenePalette(style: AiVideoStyle, env: SceneEnvironment) {
  if (style === 'cyberpunk' || env === 'neon-night') {
    return {
      skyTop: '#060c14',
      skyBottom: '#102c40',
      sunColor: '#00d4c8',
      accent1: '#00d4c8',
      accent2: '#f59e0b',
      mountainFar: '#0c1d2b',
      mountainNear: '#08121c',
      waterColor: '#071724',
      particleColor: '#38bdf8',
      fogColor: 'rgba(0, 212, 200, 0.08)',
    };
  }
  if (style === 'anime' || env === 'golden-city') {
    return {
      skyTop: '#1c1926',
      skyBottom: '#8c4427',
      sunColor: '#fde68a',
      accent1: '#f59e0b',
      accent2: '#fb7185',
      mountainFar: '#3d2529',
      mountainNear: '#1e1419',
      waterColor: '#2c1d24',
      particleColor: '#fef08a',
      fogColor: 'rgba(251, 191, 36, 0.12)',
    };
  }
  if (env === 'sunrise-bay' || env === 'ocean-waves') {
    return {
      skyTop: '#0b2233',
      skyBottom: '#2d7280',
      sunColor: '#fcd34d',
      accent1: '#00d4c8',
      accent2: '#f59e0b',
      mountainFar: '#164652',
      mountainNear: '#0d2e36',
      waterColor: '#0c3e4a',
      particleColor: '#a7f3d0',
      fogColor: 'rgba(252, 211, 77, 0.09)',
    };
  }
  if (env === 'forest-light' || style === 'documentary') {
    return {
      skyTop: '#071d18',
      skyBottom: '#1a5c4d',
      sunColor: '#ecfccb',
      accent1: '#10b981',
      accent2: '#38bdf8',
      mountainFar: '#0f3d33',
      mountainNear: '#09241e',
      waterColor: '#0b2e26',
      particleColor: '#bbf7d0',
      fogColor: 'rgba(167, 243, 208, 0.1)',
    };
  }
  if (env === 'starlight-ridge' || style === 'dreamscape') {
    return {
      skyTop: '#050e1c',
      skyBottom: '#153a57',
      sunColor: '#e0f2fe',
      accent1: '#2dd4bf',
      accent2: '#fbbf24',
      mountainFar: '#0c243a',
      mountainNear: '#071524',
      waterColor: '#091f30',
      particleColor: '#e0f2fe',
      fogColor: 'rgba(125, 211, 252, 0.09)',
    };
  }
  return {
    skyTop: '#0b1620',
    skyBottom: '#284a59',
    sunColor: '#fbbf24',
    accent1: '#00d4c8',
    accent2: '#f59e0b',
    mountainFar: '#172f3b',
    mountainNear: '#0d1c24',
    waterColor: '#102630',
    particleColor: '#7dd3fc',
    fogColor: 'rgba(255, 255, 255, 0.08)',
  };
}

/**
 * Photorealistic 60fps Cinema Scene Renderer supporting:
 * - Real moving video clips & high-res photography attached to scenes
 * - Volumetric sunbeams / crepuscular light shafts, aerial perspective haze, specular water ripples
 * - Subtle cinema film grain, anamorphic lens flare, dynamic character speaker indicator
 */
export function renderAiSceneFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  scene: AiSceneData,
  localTime: number,
  progress: number,
  refMedia?: HTMLImageElement | HTMLVideoElement | null
): void {
  const palette = getScenePalette(scene.style, scene.environment);
  const t = localTime + scene.sceneIndex * 1.9;

  let s = (scene.seed + scene.sceneIndex * 7919) % 2147483647;
  if (s <= 0) s = 1337;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  ctx.save();

  // Base atmospheric sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(0.58, palette.skyBottom);
  sky.addColorStop(1, palette.waterColor);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Smooth cinema camera rig
  let camScale = 1.05;
  let camX = 0;
  let camY = 0;
  if (scene.camera === 'zoom-in') {
    camScale = 1.0 + 0.15 * progress;
  } else if (scene.camera === 'zoom-out') {
    camScale = 1.16 - 0.14 * progress;
  } else if (scene.camera === 'pan-right') {
    camScale = 1.13;
    camX = (progress - 0.5) * W * 0.09;
  } else if (scene.camera === 'orbit') {
    camScale = 1.1;
    camX = Math.sin(progress * Math.PI * 2) * W * 0.035;
    camY = Math.cos(progress * Math.PI * 2) * H * 0.022;
  } else if (scene.camera === 'handheld') {
    camScale = 1.07;
    camX = Math.sin(t * 2.0) * 6 + Math.cos(t * 4.1) * 2.5;
    camY = Math.cos(t * 1.7) * 4.5;
  }

  ctx.save();
  ctx.translate(W / 2 + camX, H / 2 + camY);
  ctx.scale(camScale, camScale);

  const hasValidRef =
    refMedia &&
    ((refMedia instanceof HTMLImageElement && refMedia.complete && refMedia.naturalWidth > 0) ||
      (refMedia instanceof HTMLVideoElement && refMedia.videoWidth > 0));

  if (hasValidRef && refMedia) {
    // Render real attached Video footage OR Photo with live cinematic lighting
    const natW =
      refMedia instanceof HTMLVideoElement ? refMedia.videoWidth : refMedia.naturalWidth;
    const natH =
      refMedia instanceof HTMLVideoElement ? refMedia.videoHeight : refMedia.naturalHeight;
    const fit = Math.max(W / natW, H / natH);
    const dw = natW * fit;
    const dh = natH * fit;
    try {
      ctx.drawImage(refMedia, -dw / 2, -dh / 2, dw, dh);
    } catch {
      // frame buffering
    }

    // Subtle volumetric sunbeam + anamorphic flare sweep (photorealistic depth)
    const sweepX = -W * 0.42 + progress * W * 0.84;
    const flare = ctx.createRadialGradient(sweepX, -H * 0.25, 8, sweepX, -H * 0.25, W * 0.52);
    flare.addColorStop(0, `${palette.sunColor}33`);
    flare.addColorStop(0.45, `${palette.accent1}14`);
    flare.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = flare;
    ctx.fillRect(-W / 2, -H / 2, W, H);
    ctx.globalCompositeOperation = 'source-over';
  } else {
    // Realistic multi-plane atmospheric cinema scenery matching script environment
    const horizonY = H * 0.06;

    // 1) Stars for night / starlight scenes
    if (scene.environment === 'starlight-ridge' || scene.environment === 'neon-night') {
      for (let i = 0; i < 60; i++) {
        const sx = (rand() - 0.5) * W * 1.1;
        const sy = -H * 0.5 + rand() * H * 0.52;
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * (1.2 + rand() * 2) + i));
        ctx.fillStyle = `rgba(240, 249, 255, ${twinkle * 0.75})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 0.8 + rand() * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2) Celestial sun/moon + volumetric scattering
    const sunX = (scene.sceneIndex % 2 === 0 ? -0.16 : 0.16) * W + (progress - 0.5) * W * 0.05;
    const sunY = -H * 0.13 - Math.sin(progress * Math.PI) * H * 0.035;
    const halo = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, W * 0.44);
    halo.addColorStop(0, `${palette.sunColor}cc`);
    halo.addColorStop(0.22, `${palette.accent2}44`);
    halo.addColorStop(0.6, `${palette.accent1}14`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(-W / 2, -H / 2, W, H);

    // Volumetric god-rays
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let r = 0; r < 5; r++) {
      const angle = -0.35 + r * 0.18 + Math.sin(t * 0.35 + r) * 0.03;
      ctx.save();
      ctx.translate(sunX, sunY);
      ctx.rotate(angle);
      const rayGrad = ctx.createLinearGradient(0, 0, 0, H * 0.75);
      rayGrad.addColorStop(0, `${palette.sunColor}22`);
      rayGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(12, 0);
      ctx.lineTo(W * 0.08, H * 0.75);
      ctx.lineTo(-W * 0.08, H * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 3) Layered drifting mist / clouds
    for (let c = 0; c < 6; c++) {
      const cx = ((-0.6 + ((c * 0.24 + t * 0.012) % 1.4)) - 0.1) * W;
      const cy = -H * (0.28 - c * 0.045);
      const cw = W * (0.2 + (c % 3) * 0.08);
      const ch = H * 0.045;
      const cGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, cw * 0.65);
      cGrad.addColorStop(0, palette.fogColor);
      cGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4) City buildings for neon-night / golden-city OR organic layered mountains/karsts
    if (scene.environment === 'neon-night' || scene.environment === 'golden-city') {
      const buildingCount = 26;
      const bStep = (W * 1.15) / buildingCount;
      for (let b = 0; b < buildingCount; b++) {
        const bx = -W * 0.58 + b * bStep;
        const bh = H * (0.14 + rand() * 0.34);
        const bw = bStep * (0.72 + rand() * 0.34);
        ctx.fillStyle = b % 2 === 0 ? palette.mountainFar : palette.mountainNear;
        ctx.fillRect(bx, horizonY + H * 0.14 - bh, bw, bh);
        // Subtle glowing window bokeh
        const rows = Math.floor(bh / 18);
        for (let rw = 1; rw < rows; rw += 2) {
          if (rand() > 0.45) {
            ctx.fillStyle = rand() > 0.5 ? `${palette.accent1}66` : `${palette.accent2}66`;
            ctx.fillRect(bx + 5, horizonY + H * 0.14 - bh + rw * 16, bw - 10, 3);
          }
        }
      }
    } else {
      const drawTerrain = (
        baseY: number,
        amp: number,
        freq: number,
        phase: number,
        fill: string,
        mistAlpha: number
      ) => {
        ctx.beginPath();
        ctx.moveTo(-W / 2 - 40, H / 2);
        for (let x = -W / 2 - 40; x <= W / 2 + 40; x += 14) {
          const y =
            baseY -
            Math.abs(Math.sin(x * freq + phase)) * amp -
            Math.sin(x * freq * 2.4 + phase * 1.3) * (amp * 0.28) -
            Math.cos(x * freq * 5.1 + phase) * (amp * 0.08);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W / 2 + 40, H / 2);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();

        // Aerial perspective valley mist band
        if (mistAlpha > 0) {
          const mist = ctx.createLinearGradient(0, baseY - amp * 0.4, 0, baseY + H * 0.12);
          mist.addColorStop(0, 'rgba(255,255,255,0)');
          mist.addColorStop(0.55, `rgba(220,245,248,${mistAlpha})`);
          mist.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = mist;
          ctx.fillRect(-W / 2, baseY - amp * 0.4, W, H * 0.25);
        }
      };

      const pFar = t * 0.05 + scene.sceneIndex * 1.1;
      const pMid = t * 0.09 + scene.sceneIndex * 1.9;
      const pNear = t * 0.15 + scene.sceneIndex * 2.7;
      drawTerrain(horizonY + H * 0.01, H * 0.22, 0.0036, pFar, palette.mountainFar, 0.12);
      drawTerrain(horizonY + H * 0.07, H * 0.17, 0.0049, pMid, palette.mountainNear, 0.08);
      drawTerrain(horizonY + H * 0.13, H * 0.11, 0.0064, pNear, palette.skyTop, 0.04);
    }

    // 5) Water reflections & specular ripples
    const waterY = horizonY + H * 0.13;
    const waterGrad = ctx.createLinearGradient(0, waterY, 0, H / 2);
    waterGrad.addColorStop(0, palette.waterColor);
    waterGrad.addColorStop(1, palette.skyTop);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(-W / 2, waterY, W, H / 2 - waterY);

    ctx.save();
    for (let r = 0; r < 14; r++) {
      const ry = waterY + 10 + r * ((H / 2 - waterY - 10) / 14);
      const rw = (W * 0.06 + r * 15) * (0.75 + 0.25 * Math.sin(t * 2.1 + r));
      const rx = sunX + Math.sin(t * 1.4 + r * 0.85) * 16;
      ctx.strokeStyle = `${palette.sunColor}${r < 5 ? '55' : '30'}`;
      ctx.lineWidth = r < 4 ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.moveTo(rx - rw / 2, ry);
      ctx.lineTo(rx + rw / 2, ry);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore(); // end camera rig

  // Atmospheric depth-of-field bokeh & dust particles
  ctx.save();
  for (let i = 0; i < 28; i++) {
    const baseX = rand() * W;
    const baseY = rand() * H;
    const r = 1.1 + rand() * 3.2;
    const vx = (rand() - 0.5) * 22;
    const vy = -6 - rand() * 16;
    const baseA = 0.12 + rand() * 0.35;
    const px = ((baseX + vx * t) % W + W) % W;
    const py = ((baseY + vy * t) % H + H) % H;
    ctx.globalAlpha = baseA * (0.65 + 0.35 * Math.sin(t * 2.4 + i));
    ctx.fillStyle = palette.particleColor;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Character speaker tag badge (shows WHO is speaking in multi-character AI videos!)
  if (scene.speakerName) {
    const scaleF = Math.min(W, H) / 720;
    const fontSize = Math.max(13, Math.round(16 * scaleF));
    const padX = Math.round(14 * scaleF);
    const padY = Math.round(7 * scaleF);
    ctx.save();
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    const label = `${scene.speakerName}  •  ${scene.sceneTitle}`;
    const textW = ctx.measureText(label).width;
    const bx = Math.round(24 * scaleF);
    const by = Math.round(H * 0.14);
    const bw = textW + padX * 2 + Math.round(12 * scaleF);
    const bh = fontSize + padY * 2;
    ctx.fillStyle = 'rgba(11, 13, 17, 0.72)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, bh / 2);
    ctx.fill();
    ctx.fillStyle = scene.speakerColor || '#00D4C8';
    ctx.beginPath();
    ctx.arc(bx + padX, by + bh / 2, Math.round(4.5 * scaleF), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F3F5F8';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(label, bx + padX + Math.round(11 * scaleF), by + bh / 2 + 1);
    ctx.restore();
  }

  // Cinema vignette
  const vig = ctx.createRadialGradient(
    W / 2,
    H / 2,
    Math.min(W, H) * 0.34,
    W / 2,
    H / 2,
    Math.max(W, H) * 0.74
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  if (scene.style === 'cinematic' || scene.letterbox) {
    const barH = Math.round(H * 0.055);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, barH);
    ctx.fillRect(0, H - barH, W, barH);
  }

  ctx.restore();
}

function buildThumbnailForScene(scene: AiSceneData, refThumbUrl?: string): Promise<string> {
  return new Promise((resolve) => {
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 135;
    const ctx = c.getContext('2d');
    if (!ctx) {
      resolve('');
      return;
    }

    if (refThumbUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        renderAiSceneFrame(ctx, 240, 135, { ...scene, speakerName: undefined }, 1.5, 0.35, img);
        resolve(c.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => {
        renderAiSceneFrame(ctx, 240, 135, { ...scene, speakerName: undefined }, 1.5, 0.35, null);
        resolve(c.toDataURL('image/jpeg', 0.78));
      };
      img.src = refThumbUrl;
    } else {
      renderAiSceneFrame(ctx, 240, 135, { ...scene, speakerName: undefined }, 1.5, 0.35, null);
      resolve(c.toDataURL('image/jpeg', 0.78));
    }
  });
}

function computeSceneCount(totalDuration: number): number {
  if (totalDuration <= 20) return 2;
  if (totalDuration <= 45) return 4;
  if (totalDuration <= 90) return 6;
  if (totalDuration <= 150) return 8;
  if (totalDuration <= 210) return 10;
  return 12;
}

/**
 * Generates an editable multi-character scene-by-scene AI script from any user idea!
 * Uses Gemini / OpenAI if configured, or our built-in Vietnamese Multi-Character Storyboard Director.
 */
export async function generateAiScriptDraft(opts: {
  idea: string;
  genre: ScriptGenre;
  totalDuration: number;
  attachedMedia: MediaAsset[];
  apiSettings: ApiSettings;
}): Promise<EditableScriptScene[]> {
  const safeDuration = Math.max(15, Math.min(300, Math.round(opts.totalDuration)));
  const sceneCount = computeSceneCount(safeDuration);
  const perSceneDur = Math.round((safeDuration / sceneCount) * 10) / 10;
  const cleanedTopic =
    opts.idea.trim().replace(/^(khám phá|review|làm video về)\s+/i, '') || 'Du Lịch Dakken';
  const primaryClause = cleanedTopic.split(/[:–—,\n]/)[0].trim() || cleanedTopic;
  const shortTopic = primaryClause.split(/\s+/).slice(0, 8).join(' ');

  // Distinct character casts per genre so EVERY character genuinely speaks with a different voice!
  const genreCasts: Record<ScriptGenre, string[]> = {
    'travel-dialogue': ['mc-nu-nam', 'mc-nam-nam', 'mc-nu-bac', 'chuyen-gia'],
    'cinema-story': ['mc-nam-bac', 'mc-nu-bac', 'ke-chuyen', 'tiktok-trend'],
    documentary: ['mc-nam-bac', 'chuyen-gia', 'mc-nu-bac'],
    'viral-promo': ['tiktok-trend', 'mc-nam-nam', 'mc-nu-nam'],
    'podcast-duo': ['mc-nu-bac', 'mc-nam-bac', 'chuyen-gia'],
  };
  const cast = genreCasts[opts.genre];

  // Try Cloud AI Scriptwriter (Gemini / OpenAI) if API key is set
  const aiPrompt = `Bạn là biên kịch & đạo diễn video AI chuyên nghiệp. Hãy viết kịch bản phân cảnh CHI TIẾT cho ý tưởng: "${opts.idea}" (thể loại: ${opts.genre}, tổng thời lượng ${safeDuration} giây, đúng ${sceneCount} phân cảnh).
Phân bổ luân phiên các nhân vật có voiceId trong danh sách: ${cast.join(', ')}.
Trả về JSON array gồm đúng ${sceneCount} object có cấu trúc:
[{"title":"Tên cảnh ngắn","speakerVoiceId":"một trong các voiceId trên","dialogue":"Lời thoại tự nhiên 15-25 từ đúng ý tưởng","visualBrief":"Mô tả bối cảnh, góc quay, ánh sáng chân thực"}]
Chỉ trả về JSON thuần, không markdown.`;

  let rawBeats:
    | { title: string; speakerVoiceId: string; dialogue: string; visualBrief: string }[]
    | null = null;

  if (opts.apiSettings.geminiApiKey?.trim()) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          opts.apiSettings.geminiApiKey.trim()
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: aiPrompt }] }] }),
        }
      );
      if (resp.ok) {
        const json = await resp.json();
        const text = (json?.candidates?.[0]?.content?.parts?.[0]?.text || '')
          .replace(/```json|```/g, '')
          .trim();
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed) && parsed.length >= 2) {
          rawBeats = parsed;
        }
      }
    } catch {
      // fallback to local director
    }
  } else if (opts.apiSettings.openaiApiKey?.trim()) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${opts.apiSettings.openaiApiKey.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: aiPrompt }],
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        const text = (json?.choices?.[0]?.message?.content || '')
          .replace(/```json|```/g, '')
          .trim();
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed) && parsed.length >= 2) {
          rawBeats = parsed;
        }
      }
    } catch {
      // fallback
    }
  }

  // Built-in intelligent multi-character Vietnamese script templates when offline/zero-key
  const localTemplates: { title: string; dialogue: string; visualBrief: string }[] = [
    {
      title: 'Mở đầu — Chạm khung cảnh đầu tiên',
      dialogue: `Chào mọi người! Hôm nay tụi mình sẽ đưa bạn khám phá trọn vẹn ${shortTopic} từ góc nhìn chân thật nhất.`,
      visualBrief: 'Toàn cảnh flycam bình minh nắng sớm, ánh sáng xuyên sương mờ chân thực 4K',
    },
    {
      title: 'Đối thoại cảm nhận đầu tiên',
      dialogue: `Nhìn khung cảnh trước mắt kìa, không khí trong lành và đẹp hơn trên ảnh rất nhiều luôn đó!`,
      visualBrief: 'Cảnh trung lia máy chậm theo triền núi mây trôi và ánh nắng vàng ấm',
    },
    {
      title: 'Khám phá điểm nhấn thiên nhiên',
      dialogue: `Điểm đặc biệt nhất của ${shortTopic} nằm ở sự giao hòa giữa rừng xanh, mặt hồ phẳng lặng và nắng gió đại ngàn.`,
      visualBrief: 'Góc quay thấp sát mặt hồ phản chiếu ánh mặt trời lấp lánh, chiều sâu trường ảnh nông',
    },
    {
      title: 'Góc chuyên gia & chiều sâu câu chuyện',
      dialogue: `Nếu đi vào khung giờ 5 giờ 30 đến 7 giờ sáng, bạn sẽ bắt trọn biển mây dày và ánh sáng điện ảnh đẹp nhất trong ngày.`,
      visualBrief: 'Ánh sáng xuyên rừng cây xanh ngọc, sương sớm bay chậm, màu phim tài liệu',
    },
    {
      title: 'Trải nghiệm ẩm thực & văn hóa địa phương',
      dialogue: `Đi chơi xong phải nạp năng lượng ngay! Hương vị đặc sản ở đây đậm đà, nóng hổi và cực kỳ đáng thử.`,
      visualBrief: 'Cận cảnh ấm áp tông vàng mật ong, chuyển động camera cầm tay chân thực',
    },
    {
      title: 'Góc check-in triệu view',
      dialogue: `Đứng ngay góc này thôi là chụp 10 tấm đẹp cả 10, nhớ lưu lại tọa độ để cuối tuần rủ hội bạn đi liền nhé!`,
      visualBrief: 'Zoom tiến chậm làm nổi bật cảnh quan hùng vĩ, ánh nắng chiều rực rỡ',
    },
    {
      title: 'Chiều hoàng hôn cảm xúc',
      dialogue: `Khoảnh khắc hoàng hôn buông xuống nhuộm vàng cả bầu trời thực sự khiến mọi mệt mỏi tan biến hết.`,
      visualBrief: 'Bầu trời hoàng hôn cam vàng rực rỡ phản chiếu trên mặt sông, hiệu ứng anamorphic flare',
    },
    {
      title: 'Nhịp sống lung linh khi lên đèn',
      dialogue: `Khi màn đêm buông xuống, không gian lại khoác lên vẻ lung linh sôi động với ánh đèn phản chiếu cực cuốn.`,
      visualBrief: 'Phố đêm ánh đèn xanh ngọc & hổ phách phản chiếu trên mặt đường ẩm ướt, bokeh mềm',
    },
    {
      title: 'Khoảnh khắc lắng đọng dưới bầu trời sao',
      dialogue: `Đôi khi một chuyến đi không chỉ để ngắm cảnh, mà còn để lưu lại những ký ức thật đẹp bên người thương.`,
      visualBrief: 'Đỉnh núi tĩnh lặng dưới bầu trời ngàn sao lấp lánh, chuyển động orbit chậm',
    },
    {
      title: 'Kinh nghiệm & chi phí thực tế',
      dialogue: `Tổng chi phí cho cả hành trình cực kỳ hợp lý, phù hợp cả đi nhóm bạn lẫn nghỉ dưỡng cùng gia đình.`,
      visualBrief: 'Cảnh toàn cảnh sáng trong, chuyển cảnh mượt, nhịp dựng chuyên nghiệp',
    },
    {
      title: 'Điểm nhấn bất ngờ cuối hành trình',
      dialogue: `Và đây là khung hình đẹp nhất tụi mình giữ lại đến cuối video dành riêng cho bạn xem đó!`,
      visualBrief: 'Flycam lùi ra toàn cảnh đại ngàn rộng lớn trong ánh nắng cuối ngày',
    },
    {
      title: 'Lời kết & Hẹn gặp lại',
      dialogue: `Cảm ơn bạn đã đồng hành cùng Dakken khám phá ${shortTopic}. Đừng quên thả tim và theo dõi hành trình tiếp theo nhé!`,
      visualBrief: 'Cảnh kết điện ảnh mờ dần nhẹ nhàng, ánh sáng vàng ấm áp',
    },
  ];

  const scenes: EditableScriptScene[] = [];
  for (let i = 0; i < sceneCount; i++) {
    const cloudItem = rawBeats?.[i];
    const fallbackItem =
      i === 0
        ? localTemplates[0]
        : i === sceneCount - 1
        ? localTemplates[localTemplates.length - 1]
        : localTemplates[1 + ((i - 1) % (localTemplates.length - 2))];

    const title = cloudItem?.title || fallbackItem.title;
    const dialogue = cloudItem?.dialogue || fallbackItem.dialogue;
    const visualBrief = cloudItem?.visualBrief || fallbackItem.visualBrief;
    const voiceId =
      cloudItem?.speakerVoiceId && getVoiceById(cloudItem.speakerVoiceId)
        ? cloudItem.speakerVoiceId
        : cast[i % cast.length];

    // Assign user's attached Videos/Photos evenly across scenes if provided
    const attached =
      opts.attachedMedia.length > 0 ? opts.attachedMedia[i % opts.attachedMedia.length] : undefined;

    scenes.push({
      id: uid('sc'),
      index: i,
      title: `Cảnh ${i + 1}: ${title.replace(/^Cảnh\s+\d+:\s*/i, '')}`,
      speakerVoiceId: voiceId,
      dialogue,
      visualBrief,
      duration: perSceneDur,
      environment: inferEnvironmentFromText(`${title} ${dialogue} ${visualBrief}`, i),
      camera: AUTO_CAMERAS[i % AUTO_CAMERAS.length],
      transition: i === 0 ? 'none' : AUTO_TRANSITIONS[i % AUTO_TRANSITIONS.length],
      attachedAssetId: attached?.id,
    });
  }

  return scenes;
}

/**
 * Renders the approved multi-character AI script (with attached images/videos & distinct voices)
 * onto a full 15s – 5 minute (300s) multi-track Timeline!
 */
export async function generateLongFormAiVideo(
  req: LongFormAiVideoRequest
): Promise<LongFormAiVideoResult> {
  const safeDuration = Math.max(15, Math.min(300, Math.round(req.totalDuration)));

  let scenes: EditableScriptScene[];
  if (req.customScenes && req.customScenes.length > 0) {
    // Normalize scene durations to match requested totalDuration smoothly
    const sumDur = req.customScenes.reduce((acc, s) => acc + Math.max(3, s.duration), 0);
    const ratio = safeDuration / Math.max(1, sumDur);
    scenes = req.customScenes.map((s, idx) => ({
      ...s,
      index: idx,
      duration: Math.max(4, Math.round(s.duration * ratio * 10) / 10),
      environment: inferEnvironmentFromText(`${s.title} ${s.dialogue} ${s.visualBrief}`, idx),
    }));
  } else {
    req.onProgress?.(12, 'Đang viết kịch bản phân cảnh nhiều nhân vật...');
    scenes = await generateAiScriptDraft({
      idea: req.prompt,
      genre: 'travel-dialogue',
      totalDuration: safeDuration,
      attachedMedia: req.selectedMediaAssets,
      apiSettings: req.apiSettings,
    });
  }

  let baseSeed = 2026;
  for (let i = 0; i < req.prompt.length; i++) {
    baseSeed = (baseSeed * 31 + req.prompt.charCodeAt(i)) % 999983;
  }

  const assetMap = new Map(req.selectedMediaAssets.map((a) => [a.id, a]));
  const videoClips: TimelineClip[] = [];
  const subtitleClips: TimelineClip[] = [];
  const narrationItems: LongFormAiVideoResult['narrationItems'] = [];

  let cursor = 0;
  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    const isLast = i === scenes.length - 1;
    const dur = isLast ? Math.max(4, Math.round((safeDuration - cursor) * 100) / 100) : sc.duration;
    const char = getVoiceById(sc.speakerVoiceId);
    const refAsset = sc.attachedAssetId ? assetMap.get(sc.attachedAssetId) : undefined;
    const cam = req.cameraMode === 'auto' ? sc.camera : req.cameraMode;
    const transition: TransitionType = i === 0 ? 'none' : sc.transition;

    const aiSceneData: AiSceneData = {
      prompt: req.prompt,
      sceneTitle: sc.title,
      visualBrief: sc.visualBrief,
      speakerName: char.name,
      speakerVoiceId: char.id,
      speakerColor: char.badgeColor,
      dialogueText: sc.dialogue,
      sceneIndex: i,
      totalScenes: scenes.length,
      style: req.style,
      camera: cam,
      environment: sc.environment,
      seed: baseSeed + i * 137,
      referenceAssetId: refAsset?.id,
      referenceMediaType: refAsset?.type === 'video' ? 'video' : refAsset ? 'image' : undefined,
      letterbox: req.style === 'cinematic',
    };

    const pct = 20 + Math.round(((i + 1) / scenes.length) * 75);
    req.onProgress?.(pct, `Đang dựng ${sc.title} (${char.name})...`);

    const thumb = await buildThumbnailForScene(
      aiSceneData,
      refAsset?.thumbnailUrl || (refAsset?.type === 'image' ? refAsset.url : undefined)
    );

    videoClips.push({
      id: uid('aiscene'),
      trackId: 'track-video',
      type: 'ai-scene',
      assetId: refAsset?.id,
      name: `${sc.title} • ${char.name}`,
      startTime: Math.round(cursor * 100) / 100,
      duration: dur,
      trimStart: 0,
      speed: 1,
      volume: refAsset?.type === 'video' ? 0.15 : 1, // softly duck raw clip audio under AI voiceover
      fadeIn: i === 0 ? 0 : 0.25,
      fadeOut: isLast ? 0.6 : 0.25,
      transitionIn: transition,
      transform: { ...DEFAULT_TRANSFORM },
      color: { ...DEFAULT_COLOR, vignette: 16 },
      aiSceneData,
      thumbnailUrl: thumb,
    });

    if (req.includeSubtitles && sc.dialogue.trim()) {
      subtitleClips.push({
        id: uid('aisub'),
        trackId: 'track-sub',
        type: 'text',
        name: `${char.name}: ${sc.dialogue.slice(0, 22)}`,
        startTime: Math.round((cursor + 0.3) * 100) / 100,
        duration: Math.max(2.6, Math.min(dur - 0.6, 8.5)),
        trimStart: 0,
        speed: 1,
        volume: 1,
        fadeIn: 0.15,
        fadeOut: 0.2,
        transitionIn: 'none',
        transform: { ...DEFAULT_TRANSFORM, y: 34 },
        color: { ...DEFAULT_COLOR },
        textData: {
          text: `${char.name}: ${sc.dialogue.trim()}`,
          speakerName: char.name,
          lang: char.lang.slice(0, 2),
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 31,
          fontWeight: 800,
          color: '#FFFFFF',
          strokeColor: '#000000',
          strokeWidth: 4,
          bgColor: '#090D12',
          bgOpacity: 0.74,
          align: 'center',
          animation: 'karaoke',
          highlightColor: char.badgeColor,
          isSubtitle: true,
        },
      });
    }

    if (req.includeNarration && sc.dialogue.trim()) {
      narrationItems.push({
        startTime: Math.round((cursor + 0.3) * 100) / 100,
        duration: Math.max(2.6, Math.min(dur - 0.7, 9.5)),
        text: sc.dialogue.trim(),
        title: `${char.name} (Cảnh ${i + 1})`,
        voiceId: char.id,
        speakerName: char.name,
      });
    }

    cursor += dur;
  }

  req.onProgress?.(100, 'Hoàn tất dựng Video AI đúng kịch bản!');

  return {
    scenes,
    videoClips,
    subtitleClips,
    narrationItems,
    totalDuration: Math.round(cursor * 100) / 100,
  };
}
