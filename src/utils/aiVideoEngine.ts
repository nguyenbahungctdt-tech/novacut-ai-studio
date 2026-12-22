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

export interface AiStoryboardScene {
  index: number;
  title: string;
  narration: string;
  duration: number;
  environment: SceneEnvironment;
  camera: CameraMotion;
  transition: TransitionType;
  referenceAssetId?: string;
}

export interface LongFormAiVideoRequest {
  prompt: string;
  style: AiVideoStyle;
  cameraMode: 'auto' | CameraMotion;
  totalDuration: number; // 15..300 seconds (up to 5 minutes)
  aspectRatio: AspectRatio;
  useLibraryImages: boolean;
  referenceImageId?: string;
  imageAssets: MediaAsset[];
  includeSubtitles: boolean;
  includeNarration: boolean;
  includeBgm: boolean;
  apiSettings: ApiSettings;
  onProgress?: (pct: number, statusText: string) => void;
}

export interface LongFormAiVideoResult {
  scenes: AiStoryboardScene[];
  videoClips: TimelineClip[];
  subtitleClips: TimelineClip[];
  narrationItems: { startTime: number; duration: number; text: string; title: string }[];
  totalDuration: number;
}

const ENVIRONMENTS: SceneEnvironment[] = [
  'sunrise-bay',
  'mountain-mist',
  'golden-city',
  'ocean-waves',
  'forest-light',
  'neon-night',
  'starlight-ridge',
];

const AUTO_CAMERAS: CameraMotion[] = ['zoom-in', 'pan-right', 'orbit', 'zoom-out', 'handheld'];
const AUTO_TRANSITIONS: TransitionType[] = ['fade', 'zoom-in', 'slide-left', 'wipe'];

function getScenePalette(
  style: AiVideoStyle,
  env: SceneEnvironment
): {
  skyTop: string;
  skyBottom: string;
  sunColor: string;
  accent1: string;
  accent2: string;
  mountainFar: string;
  mountainNear: string;
  waterColor: string;
  particleColor: string;
} {
  if (style === 'cyberpunk' || env === 'neon-night') {
    return {
      skyTop: '#060c14',
      skyBottom: '#0f2738',
      sunColor: '#00d4c8',
      accent1: '#00d4c8',
      accent2: '#f59e0b',
      mountainFar: '#0c1d2b',
      mountainNear: '#09131d',
      waterColor: '#071724',
      particleColor: '#38bdf8',
    };
  }
  if (style === 'anime' || env === 'golden-city') {
    return {
      skyTop: '#1d1824',
      skyBottom: '#7c3f2c',
      sunColor: '#fde047',
      accent1: '#f59e0b',
      accent2: '#fb7185',
      mountainFar: '#3d2428',
      mountainNear: '#1e1419',
      waterColor: '#2c1d24',
      particleColor: '#fef08a',
    };
  }
  if (env === 'sunrise-bay' || env === 'ocean-waves') {
    return {
      skyTop: '#0b2230',
      skyBottom: '#2d6a75',
      sunColor: '#fcd34d',
      accent1: '#00d4c8',
      accent2: '#f59e0b',
      mountainFar: '#16424a',
      mountainNear: '#0d2b30',
      waterColor: '#0d3b46',
      particleColor: '#a7f3d0',
    };
  }
  if (env === 'forest-light' || style === 'documentary') {
    return {
      skyTop: '#071b18',
      skyBottom: '#164e44',
      sunColor: '#d9f99d',
      accent1: '#10b981',
      accent2: '#38bdf8',
      mountainFar: '#0f3831',
      mountainNear: '#09221e',
      waterColor: '#0a2924',
      particleColor: '#bbf7d0',
    };
  }
  if (env === 'starlight-ridge' || style === 'dreamscape') {
    return {
      skyTop: '#06111f',
      skyBottom: '#153954',
      sunColor: '#bae6fd',
      accent1: '#2dd4bf',
      accent2: '#fbbf24',
      mountainFar: '#0d263b',
      mountainNear: '#071624',
      waterColor: '#091f30',
      particleColor: '#e0f2fe',
    };
  }
  // Default cinematic mountain mist / product
  return {
    skyTop: '#0b141c',
    skyBottom: '#213f4d',
    sunColor: '#fbbf24',
    accent1: '#00d4c8',
    accent2: '#f59e0b',
    mountainFar: '#162b36',
    mountainNear: '#0d1a22',
    waterColor: '#10242e',
    particleColor: '#7dd3fc',
  };
}

/**
 * Renders a 60fps procedural cinematic AI scene frame directly onto any HTML5 Canvas.
 * Used for both real-time Preview playback and WebM Export (supporting 2-5+ minute videos seamlessly).
 */
export function renderAiSceneFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  scene: AiSceneData,
  localTime: number,
  progress: number,
  refImage?: HTMLImageElement | HTMLVideoElement | null
): void {
  const palette = getScenePalette(scene.style, scene.environment);
  const t = localTime + scene.sceneIndex * 1.7;

  // Deterministic pseudo-random helper per scene
  let s = (scene.seed + scene.sceneIndex * 7919) % 2147483647;
  if (s <= 0) s = 1337;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  ctx.save();

  // Base sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(0.62, palette.skyBottom);
  sky.addColorStop(1, palette.waterColor);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Camera movement transform
  let camScale = 1.06;
  let camX = 0;
  let camY = 0;
  if (scene.camera === 'zoom-in') {
    camScale = 1.0 + 0.16 * progress;
  } else if (scene.camera === 'zoom-out') {
    camScale = 1.18 - 0.16 * progress;
  } else if (scene.camera === 'pan-right') {
    camScale = 1.14;
    camX = (progress - 0.5) * W * 0.1;
  } else if (scene.camera === 'orbit') {
    camScale = 1.12;
    camX = Math.sin(progress * Math.PI * 2) * W * 0.04;
    camY = Math.cos(progress * Math.PI * 2) * H * 0.025;
  } else if (scene.camera === 'handheld') {
    camScale = 1.08;
    camX = Math.sin(t * 2.1) * 7 + Math.cos(t * 4.3) * 3;
    camY = Math.cos(t * 1.8) * 5;
  }

  ctx.save();
  ctx.translate(W / 2 + camX, H / 2 + camY);
  ctx.scale(camScale, camScale);

  const hasValidRef =
    refImage &&
    ((refImage instanceof HTMLImageElement && refImage.complete && refImage.naturalWidth > 0) ||
      (refImage instanceof HTMLVideoElement && refImage.videoWidth > 0));

  if (hasValidRef && refImage) {
    // Animate real photography / reference asset with atmospheric lighting & parallax
    const natW = refImage instanceof HTMLVideoElement ? refImage.videoWidth : refImage.naturalWidth;
    const natH = refImage instanceof HTMLVideoElement ? refImage.videoHeight : refImage.naturalHeight;
    const fit = Math.max(W / natW, H / natH);
    const dw = natW * fit;
    const dh = natH * fit;
    ctx.drawImage(refImage, -dw / 2, -dh / 2, dw, dh);

    // Dynamic volumetric sunbeam / color grade sweep
    const sweepX = -W * 0.45 + progress * W * 0.9;
    const flare = ctx.createRadialGradient(sweepX, -H * 0.28, 10, sweepX, -H * 0.28, W * 0.55);
    flare.addColorStop(0, `${palette.accent2}44`);
    flare.addColorStop(0.5, `${palette.accent1}1f`);
    flare.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = flare;
    ctx.fillRect(-W / 2, -H / 2, W, H);
    ctx.globalCompositeOperation = 'source-over';
  } else {
    // Rich multi-layered generative cinematic landscape
    const horizonY = H * 0.08;

    // 1) Celestial orb (sun / moon) with atmospheric halo
    const sunX = (scene.sceneIndex % 2 === 0 ? -0.18 : 0.18) * W + (progress - 0.5) * W * 0.06;
    const sunY = -H * 0.14 - Math.sin(progress * Math.PI) * H * 0.04;
    const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, W * 0.36);
    halo.addColorStop(0, `${palette.sunColor}aa`);
    halo.addColorStop(0.35, `${palette.accent2}38`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(-W / 2, -H / 2, W, H);

    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.min(W, H) * 0.055, 0, Math.PI * 2);
    ctx.fillStyle = `${palette.sunColor}dd`;
    ctx.fill();

    // 2) Drifting soft clouds / volumetric light rays
    for (let c = 0; c < 4; c++) {
      const cx = ((-0.5 + ((c * 0.32 + t * 0.015) % 1.3)) - 0.15) * W;
      const cy = -H * (0.28 - c * 0.06);
      const cw = W * (0.24 + (c % 2) * 0.1);
      const ch = H * 0.055;
      const cGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, cw * 0.6);
      cGrad.addColorStop(0, `${palette.accent1}28`);
      cGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3) Far mountain / karst ridge silhouette (parallax 0.35x)
    const drawRidge = (
      baseY: number,
      amp: number,
      freq: number,
      phase: number,
      fill: string,
      stroke?: string
    ) => {
      ctx.beginPath();
      ctx.moveTo(-W / 2 - 40, H / 2);
      for (let x = -W / 2 - 40; x <= W / 2 + 40; x += 18) {
        const y =
          baseY -
          Math.abs(Math.sin(x * freq + phase)) * amp -
          Math.sin(x * freq * 2.3 + phase * 1.4) * (amp * 0.32);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W / 2 + 40, H / 2);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    };

    const pFar = t * 0.08 + scene.sceneIndex * 1.1;
    const pNear = t * 0.16 + scene.sceneIndex * 2.3;
    drawRidge(horizonY + H * 0.02, H * 0.19, 0.0042, pFar, palette.mountainFar);
    drawRidge(
      horizonY + H * 0.11,
      H * 0.14,
      0.0058,
      pNear,
      palette.mountainNear,
      `${palette.accent1}33`
    );

    // 4) Shimmering water / mist reflections below horizon
    const waterY = horizonY + H * 0.12;
    const waterGrad = ctx.createLinearGradient(0, waterY, 0, H / 2);
    waterGrad.addColorStop(0, palette.waterColor);
    waterGrad.addColorStop(1, palette.skyTop);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(-W / 2, waterY, W, H / 2 - waterY);

    // Animated light ripples on water
    ctx.save();
    ctx.strokeStyle = `${palette.sunColor}44`;
    ctx.lineWidth = 2;
    for (let r = 0; r < 10; r++) {
      const ry = waterY + 14 + r * ((H / 2 - waterY - 14) / 10);
      const rw = (W * 0.08 + r * 14) * (0.8 + 0.25 * Math.sin(t * 2.2 + r));
      const rx = sunX + Math.sin(t * 1.6 + r * 0.9) * 14;
      ctx.beginPath();
      ctx.moveTo(rx - rw / 2, ry);
      ctx.lineTo(rx + rw / 2, ry);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore(); // end camera transform

  // 5) Floating atmospheric dust / fireflies / mist sparks (deterministic per scene)
  ctx.save();
  for (let i = 0; i < 36; i++) {
    const baseX = rand() * W;
    const baseY = rand() * H;
    const r = 1.2 + rand() * 3.8;
    const vx = (rand() - 0.5) * 28;
    const vy = -8 - rand() * 20;
    const baseA = 0.16 + rand() * 0.45;
    const px = ((baseX + vx * t) % W + W) % W;
    const py = ((baseY + vy * t) % H + H) % H;
    ctx.globalAlpha = baseA * (0.6 + 0.4 * Math.sin(t * 2.8 + i));
    ctx.fillStyle = palette.particleColor;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle cinema vignette
  const vig = ctx.createRadialGradient(
    W / 2,
    H / 2,
    Math.min(W, H) * 0.32,
    W / 2,
    H / 2,
    Math.max(W, H) * 0.74
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.44)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  // Subtle cinema letterbox for cinematic preset
  if (scene.style === 'cinematic') {
    const barH = Math.round(H * 0.055);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, barH);
    ctx.fillRect(0, H - barH, W, barH);
  }

  ctx.restore();
}

function buildThumbnailForScene(
  scene: AiSceneData,
  refImgUrl?: string
): Promise<string> {
  return new Promise((resolve) => {
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 135;
    const ctx = c.getContext('2d');
    if (!ctx) {
      resolve('');
      return;
    }

    if (refImgUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        renderAiSceneFrame(ctx, 240, 135, scene, 1.5, 0.35, img);
        resolve(c.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => {
        renderAiSceneFrame(ctx, 240, 135, scene, 1.5, 0.35, null);
        resolve(c.toDataURL('image/jpeg', 0.78));
      };
      img.src = refImgUrl;
    } else {
      renderAiSceneFrame(ctx, 240, 135, scene, 1.5, 0.35, null);
      resolve(c.toDataURL('image/jpeg', 0.78));
    }
  });
}

function buildLocalStoryboardScript(
  prompt: string,
  sceneCount: number
): { title: string; narration: string }[] {
  const cleaned = prompt.trim().replace(/^khám phá\s+/i, '') || 'Du Lịch Dakken';
  const words = cleaned.split(/\s+/);
  const shortTopic = words.length > 10 ? words.slice(0, 10).join(' ') : cleaned;

  const beats = [
    {
      title: 'Mở đầu ấn tượng',
      narration: `Chào mừng bạn cùng Dakken khám phá ${shortTopic}.`,
    },
    {
      title: 'Bình minh rực rỡ',
      narration: 'Những tia nắng đầu ngày đánh thức không gian hùng vĩ và tràn đầy sức sống.',
    },
    {
      title: 'Góc nhìn toàn cảnh Flycam',
      narration: 'Từ trên cao nhìn xuống, thiên nhiên hiện lên như một bức tranh thủy mặc tuyệt đẹp.',
    },
    {
      title: 'Hòa mình vào thiên nhiên',
      narration: 'Không khí trong lành cùng sắc xanh dịu mát mang lại cảm giác thư thái khó quên.',
    },
    {
      title: 'Trải nghiệm bản địa độc đáo',
      narration: 'Mỗi cung đường đều ẩn chứa những nét văn hóa đặc sắc và con người thân thiện.',
    },
    {
      title: 'Điểm dừng chân sống ảo',
      narration: 'Những góc chụp triệu view nơi ánh sáng và cảnh sắc hòa quyện hoàn hảo.',
    },
    {
      title: 'Hương vị ẩm thực đặc sản',
      narration: 'Thưởng thức tinh hoa ẩm thực địa phương đậm đà hương vị núi rừng và biển cả.',
    },
    {
      title: 'Khoảnh khắc phiêu lưu',
      narration: 'Chạm tới những trải nghiệm mới mẻ để lưu giữ trọn vẹn thanh xuân rực rỡ.',
    },
    {
      title: 'Nắng chiều êm đềm',
      narration: 'Khi ánh chiều tà buông xuống, mặt nước ánh lên sắc vàng ấm áp đầy mê hoặc.',
    },
    {
      title: 'Hoàng hôn rực lửa',
      narration: 'Khoảnh khắc hoàng hôn nhuộm đỏ chân trời khiến bất cứ ai cũng phải lặng ngắm.',
    },
    {
      title: 'Nhịp sống về đêm',
      narration: 'Ánh đèn lung linh mở ra một không gian sôi động, trẻ trung và đầy sắc màu.',
    },
    {
      title: 'Góc chill thư giãn',
      narration: 'Dừng lại một nhịp giữa hành trình để tận hưởng sự bình yên tuyệt đối.',
    },
    {
      title: 'Bầu trời sao đêm',
      narration: 'Đêm xuống tĩnh lặng, ngàn sao lấp lánh như lời thì thầm của đại ngàn.',
    },
    {
      title: 'Ký ức đáng nhớ',
      narration: 'Mỗi thước phim là một kỷ niệm tuyệt đẹp đồng hành cùng bạn trên mọi nẻo đường.',
    },
    {
      title: 'Lời kết & Hẹn gặp lại',
      narration: 'Cảm ơn bạn đã đồng hành cùng Du Lịch Dakken — hẹn gặp lại ở hành trình tiếp theo!',
    },
  ];

  const out: { title: string; narration: string }[] = [];
  for (let i = 0; i < sceneCount; i++) {
    const template =
      i === 0
        ? beats[0]
        : i === sceneCount - 1
        ? beats[beats.length - 1]
        : beats[1 + ((i - 1) % (beats.length - 2))];
    out.push({
      title: `Cảnh ${i + 1}: ${template.title}`,
      narration: template.narration,
    });
  }
  return out;
}

async function tryCloudStoryboardScript(
  prompt: string,
  sceneCount: number,
  apiSettings: ApiSettings
): Promise<{ title: string; narration: string }[] | null> {
  const sysPrompt = `Bạn là đạo diễn phim du lịch chuyên nghiệp. Hãy chia chủ đề "${prompt}" thành đúng ${sceneCount} phân cảnh ngắn cho video dài 2–5 phút. Trả về đúng JSON array gồm ${sceneCount} phần tử dạng [{"title":"...","narration":"..."}] bằng tiếng Việt súc tích (mỗi narration 12–22 từ). Không thêm markdown.`;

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
            contents: [{ parts: [{ text: sysPrompt }] }],
          }),
        }
      );
      if (resp.ok) {
        const json = await resp.json();
        const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleaned = raw.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        if (Array.isArray(parsed) && parsed.length >= 2) {
          return parsed.slice(0, sceneCount).map((item, idx) => ({
            title: `Cảnh ${idx + 1}: ${String(item.title || 'Phân cảnh')}`,
            narration: String(item.narration || ''),
          }));
        }
      }
    } catch {
      // fallback to built-in director
    }
  }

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
          messages: [{ role: 'user', content: sysPrompt }],
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        const raw = json?.choices?.[0]?.message?.content || '';
        const cleaned = raw.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        if (Array.isArray(parsed) && parsed.length >= 2) {
          return parsed.slice(0, sceneCount).map((item, idx) => ({
            title: `Cảnh ${idx + 1}: ${String(item.title || 'Phân cảnh')}`,
            narration: String(item.narration || ''),
          }));
        }
      }
    } catch {
      // fallback
    }
  }

  return null;
}

/**
 * Generates a full 15s – 5 minute (300s) multi-scene AI video directly onto the Timeline!
 * Automatically builds scene clips, thumbnails, synced Karaoke subtitles, and narration cues.
 */
export async function generateLongFormAiVideo(
  req: LongFormAiVideoRequest
): Promise<LongFormAiVideoResult> {
  const safeDuration = Math.max(10, Math.min(300, Math.round(req.totalDuration)));
  // Pick a cinematic pacing: ~12-20 seconds per scene for 2-5 min films
  const sceneCount =
    safeDuration <= 20
      ? 2
      : safeDuration <= 45
      ? 4
      : safeDuration <= 90
      ? 6
      : safeDuration <= 150
      ? 9
      : safeDuration <= 210
      ? 12
      : 15;

  req.onProgress?.(12, `Đang viết kịch bản ${sceneCount} phân cảnh cho video ${Math.floor(safeDuration / 60)}p${safeDuration % 60}s...`);

  const cloudBeats = await tryCloudStoryboardScript(req.prompt, sceneCount, req.apiSettings);
  const beats = cloudBeats || buildLocalStoryboardScript(req.prompt, sceneCount);

  const baseSceneDur = Math.round((safeDuration / sceneCount) * 100) / 100;
  let baseSeed = 2026;
  for (let i = 0; i < req.prompt.length; i++) {
    baseSeed = (baseSeed * 31 + req.prompt.charCodeAt(i)) % 999983;
  }

  const scenes: AiStoryboardScene[] = [];
  const videoClips: TimelineClip[] = [];
  const subtitleClips: TimelineClip[] = [];
  const narrationItems: { startTime: number; duration: number; text: string; title: string }[] = [];

  let cursor = 0;
  for (let i = 0; i < sceneCount; i++) {
    const isLast = i === sceneCount - 1;
    const dur = isLast ? Math.max(4, Math.round((safeDuration - cursor) * 100) / 100) : baseSceneDur;
    const beat = beats[i] || { title: `Cảnh ${i + 1}`, narration: req.prompt };

    const env = ENVIRONMENTS[i % ENVIRONMENTS.length];
    const cam = req.cameraMode === 'auto' ? AUTO_CAMERAS[i % AUTO_CAMERAS.length] : req.cameraMode;
    const transition: TransitionType = i === 0 ? 'none' : AUTO_TRANSITIONS[i % AUTO_TRANSITIONS.length];

    // Optionally weave real library images into scenes (or chosen reference image)
    let refAsset: MediaAsset | undefined;
    if (req.referenceImageId) {
      refAsset = req.imageAssets.find((a) => a.id === req.referenceImageId);
    } else if (req.useLibraryImages && req.imageAssets.length > 0 && i % 2 === 0) {
      refAsset = req.imageAssets[(i / 2) % req.imageAssets.length];
    }

    const aiSceneData: AiSceneData = {
      prompt: req.prompt,
      sceneTitle: beat.title,
      sceneIndex: i,
      totalScenes: sceneCount,
      style: req.style,
      camera: cam,
      environment: env,
      seed: baseSeed + i * 131,
      referenceAssetId: refAsset?.id,
    };

    const pct = 20 + Math.round(((i + 1) / sceneCount) * 75);
    req.onProgress?.(pct, `Đang dựng cảnh ${i + 1}/${sceneCount}: ${beat.title}...`);

    const thumb = await buildThumbnailForScene(aiSceneData, refAsset?.thumbnailUrl || refAsset?.url);

    scenes.push({
      index: i,
      title: beat.title,
      narration: beat.narration,
      duration: dur,
      environment: env,
      camera: cam,
      transition,
      referenceAssetId: refAsset?.id,
    });

    videoClips.push({
      id: uid('aiscene'),
      trackId: 'track-video',
      type: 'ai-scene',
      assetId: refAsset?.id,
      name: beat.title,
      startTime: Math.round(cursor * 100) / 100,
      duration: dur,
      trimStart: 0,
      speed: 1,
      volume: 1,
      fadeIn: i === 0 ? 0 : 0.25,
      fadeOut: isLast ? 0.6 : 0.25,
      transitionIn: transition,
      transform: { ...DEFAULT_TRANSFORM },
      color: { ...DEFAULT_COLOR, vignette: 16 },
      aiSceneData,
      thumbnailUrl: thumb,
    });

    if (req.includeSubtitles && beat.narration) {
      subtitleClips.push({
        id: uid('aisub'),
        trackId: 'track-sub',
        type: 'text',
        name: `Sub ${i + 1}: ${beat.narration.slice(0, 22)}`,
        startTime: Math.round((cursor + 0.35) * 100) / 100,
        duration: Math.max(2.5, Math.min(dur - 0.7, 7.5)),
        trimStart: 0,
        speed: 1,
        volume: 1,
        fadeIn: 0.15,
        fadeOut: 0.2,
        transitionIn: 'none',
        transform: { ...DEFAULT_TRANSFORM, y: 34 },
        color: { ...DEFAULT_COLOR },
        textData: {
          text: beat.narration,
          lang: 'vi',
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 33,
          fontWeight: 800,
          color: '#FFFFFF',
          strokeColor: '#000000',
          strokeWidth: 4,
          bgColor: '#090D12',
          bgOpacity: 0.72,
          align: 'center',
          animation: 'karaoke',
          highlightColor: i % 2 === 0 ? '#00D4C8' : '#F59E0B',
          isSubtitle: true,
        },
      });
    }

    if (req.includeNarration && beat.narration) {
      narrationItems.push({
        startTime: Math.round((cursor + 0.35) * 100) / 100,
        duration: Math.max(2.5, Math.min(dur - 0.8, 7.5)),
        text: beat.narration,
        title: `AI Lồng tiếng #${i + 1}`,
      });
    }

    cursor += dur;
  }

  req.onProgress?.(100, 'Hoàn tất dựng phim AI!');

  return {
    scenes,
    videoClips,
    subtitleClips,
    narrationItems,
    totalDuration: safeDuration,
  };
}
