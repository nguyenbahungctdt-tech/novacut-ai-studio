import {
  DEFAULT_COLOR,
  DEFAULT_TRANSFORM,
  type AiRenderMode,
  type AiSceneData,
  type AiVideoStyle,
  type ApiSettings,
  type AspectRatio,
  type CameraMotion,
  type LightingMood,
  type MediaAsset,
  type SceneEnvironment,
  type ShotType,
  type TimelineClip,
  type TransitionType,
} from '../types/editor';
import { uid } from './time';
import { getVoiceById } from './voiceCast';
import {
  buildDirectorPrompt,
  getEnvironmentStockQuery,
  requestGeminiThinkingScript,
  requestSceneKeyframe,
  type GeminiDirectorNotes,
} from './aiDirectorApi';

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
  actionDesc?: string;
  directorPrompt?: string;
  shotType?: ShotType;
  lensSpec?: string;
  lighting?: LightingMood;
  renderMode?: AiRenderMode;
  duration: number;
  environment: SceneEnvironment;
  camera: CameraMotion;
  transition: TransitionType;
  showCharacter: boolean;
  attachedAssetId?: string;
  generatedImageUrl?: string;
  generatedVideoUrl?: string;
  keyframeCredit?: string;
}

export interface LongFormAiVideoRequest {
  prompt: string;
  style: AiVideoStyle;
  renderMode?: AiRenderMode;
  characterLock?: string;
  autoFetchKeyframes?: boolean;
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
  generatedAssets: MediaAsset[];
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
 * Matches each scene's script text & visual brief to a rich, recognizable environment with props.
 */
export function inferEnvironmentFromText(text: string, fallbackIndex: number): SceneEnvironment {
  const lower = text.toLowerCase();
  if (/cà phê|ẩm thực|đặc sản|quán|món|ăn uống|nóng hổi|coffee|food/.test(lower)) return 'cafe-food';
  if (/chuyên gia|podcast|phân tích|phòng thu|chi phí|kinh nghiệm|studio/.test(lower)) return 'studio-podcast';
  if (/săn mây|biển mây|đỉnh núi|cao nguyên|bình minh|mountain/.test(lower)) return 'mountain-mist';
  if (/thác|suối|rừng|cây xanh|đại ngàn|hoang sơ|waterfall|forest/.test(lower)) return 'forest-waterfall';
  if (/đêm|tối|chợ đêm|ánh đèn|neon|phố đêm|night/.test(lower)) return 'neon-night';
  if (/sao|đêm khuya|trăng|bầu trời đêm|star/.test(lower)) return 'starlight-ridge';
  if (/biển|sóng|vịnh|đảo|thuyền|hồ|chèo|ocean|bay|lake/.test(lower)) return 'sunrise-bay';
  if (/hoàng hôn|chiều tà|nắng chiều|thành phố|sài gòn|sunset|city/.test(lower)) return 'golden-city';
  if (/núi|mây|đèo/.test(lower)) return 'mountain-mist';

  const cycle: SceneEnvironment[] = [
    'mountain-mist',
    'sunrise-bay',
    'forest-waterfall',
    'cafe-food',
    'studio-podcast',
    'golden-city',
    'neon-night',
    'starlight-ridge',
  ];
  return cycle[fallbackIndex % cycle.length];
}

function getCharacterAppearance(voiceId?: string, gender?: 'female' | 'male' | 'child') {
  const id = voiceId || 'mc-nu-bac';
  const paletteMap: Record<
    string,
    {
      skin: string;
      skinShadow: string;
      hair: string;
      outfit: string;
      outfitAccent: string;
      hasGlasses?: boolean;
      hairStyle: 'long' | 'bob' | 'short' | 'silver' | 'cap';
    }
  > = {
    'mc-nu-bac': { skin: '#f5cfa8', skinShadow: '#d9a77c', hair: '#1d181a', outfit: '#0e7490', outfitAccent: '#00d4c8', hairStyle: 'long' },
    'mc-nam-bac': { skin: '#ecc098', skinShadow: '#c9976c', hair: '#1b1d24', outfit: '#1e293b', outfitAccent: '#f59e0b', hairStyle: 'short' },
    'mc-nu-nam': { skin: '#f7d3b0', skinShadow: '#dba87d', hair: '#3b2417', outfit: '#be123c', outfitAccent: '#fda4af', hairStyle: 'bob' },
    'mc-nam-nam': { skin: '#e8b990', skinShadow: '#c79367', hair: '#18181b', outfit: '#0369a1', outfitAccent: '#38bdf8', hairStyle: 'short' },
    'chuyen-gia': { skin: '#e6ba95', skinShadow: '#c4946d', hair: '#27272a', outfit: '#064e3b', outfitAccent: '#10b981', hasGlasses: true, hairStyle: 'short' },
    'tiktok-trend': { skin: '#fae0c3', skinShadow: '#dfb48a', hair: '#5c2d16', outfit: '#e11d48', outfitAccent: '#fde047', hairStyle: 'bob' },
    'ke-chuyen': { skin: '#dfb18c', skinShadow: '#b88964', hair: '#cbd5e1', outfit: '#78350f', outfitAccent: '#f59e0b', hasGlasses: true, hairStyle: 'silver' },
    'thieu-nhi': { skin: '#f8d8ba', skinShadow: '#d9ae89', hair: '#1e1b18', outfit: '#d97706', outfitAccent: '#fde047', hairStyle: 'cap' },
    'en-alex': { skin: '#f2c8a4', skinShadow: '#cfa078', hair: '#452b18', outfit: '#1e3a8a', outfitAccent: '#60a5fa', hairStyle: 'short' },
    'en-emma': { skin: '#f8d5b8', skinShadow: '#d6aa87', hair: '#7c4a1d', outfit: '#0f766e', outfitAccent: '#2dd4bf', hairStyle: 'long' },
  };
  if (paletteMap[id]) return paletteMap[id];
  return gender === 'male' ? paletteMap['mc-nam-bac'] : gender === 'child' ? paletteMap['thieu-nhi'] : paletteMap['mc-nu-bac'];
}

/**
 * Draws a rich, cinematic animated character with breathing motion, blinking eyes,
 * real lip-sync mouth movement when speaking, rim lighting, and distinct outfit/hair/accessories.
 */
function drawAnimatedCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  voiceId: string | undefined,
  gender: 'female' | 'male' | 'child' | undefined,
  t: number,
  isSpeaking: boolean,
  facing: 1 | -1
) {
  const look = getCharacterAppearance(voiceId, gender);
  const breatheY = Math.sin(t * 2.2) * 3.5;
  const headTilt = isSpeaking ? Math.sin(t * 3.4) * 0.045 : Math.sin(t * 1.1) * 0.02;
  const blink = (t % 3.8) > 3.66;
  const mouthOpen = isSpeaking ? Math.max(0.08, Math.abs(Math.sin(t * 13.5) * Math.cos(t * 5.2))) : 0.05;
  const sizeMul = gender === 'child' ? 0.82 : 1;

  ctx.save();
  ctx.translate(x, baseY + breatheY);
  ctx.scale(scale * sizeMul * facing, scale * sizeMul);

  // Soft cinematic ground/depth shadow halo behind character
  const rimGrad = ctx.createRadialGradient(0, -140, 20, 0, -140, 170);
  rimGrad.addColorStop(0, `${look.outfitAccent}35`);
  rimGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(0, -140, 170, 0, Math.PI * 2);
  ctx.fill();

  // Back hair layer for long/bob hairstyles
  if (look.hairStyle === 'long' || look.hairStyle === 'bob') {
    ctx.fillStyle = look.hair;
    ctx.beginPath();
    const hairLen = look.hairStyle === 'long' ? -55 : -115;
    ctx.ellipse(0, -165, 58, 72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-56, -185, 112, Math.abs(hairLen - -185), 28);
    ctx.fill();
  }

  // Torso / Jacket / Outfit with gradient lighting
  const bodyGrad = ctx.createLinearGradient(-75, -135, 75, 40);
  bodyGrad.addColorStop(0, look.outfit);
  bodyGrad.addColorStop(1, '#0d1117');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-78, 30);
  ctx.quadraticCurveTo(-74, -95, -42, -124);
  ctx.lineTo(42, -124);
  ctx.quadraticCurveTo(74, -95, 78, 30);
  ctx.closePath();
  ctx.fill();

  // Rim light edge on shoulder
  ctx.strokeStyle = `${look.outfitAccent}88`;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Shirt collar / scarf accent
  ctx.fillStyle = look.outfitAccent;
  ctx.beginPath();
  ctx.moveTo(-24, -124);
  ctx.lineTo(0, -86);
  ctx.lineTo(24, -124);
  ctx.closePath();
  ctx.fill();

  // Subtle speaking hand gesture
  if (isSpeaking) {
    const waveY = -52 + Math.sin(t * 4.5) * 10;
    const waveX = 56 + Math.cos(t * 3.1) * 6;
    ctx.fillStyle = look.outfit;
    ctx.beginPath();
    ctx.ellipse(waveX - 6, waveY + 20, 16, 30, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = look.skin;
    ctx.beginPath();
    ctx.arc(waveX + 4, waveY - 2, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  // Neck
  ctx.fillStyle = look.skinShadow;
  ctx.beginPath();
  ctx.roundRect(-16, -152, 32, 34, 10);
  ctx.fill();

  // Head group with subtle tilt
  ctx.save();
  ctx.translate(0, -188);
  ctx.rotate(headTilt);

  // Ears
  ctx.fillStyle = look.skinShadow;
  ctx.beginPath();
  ctx.arc(-44, 2, 9, 0, Math.PI * 2);
  ctx.arc(44, 2, 9, 0, Math.PI * 2);
  ctx.fill();

  // Face oval with soft 3D shading
  const faceGrad = ctx.createRadialGradient(-12, -10, 6, 0, 0, 56);
  faceGrad.addColorStop(0, look.skin);
  faceGrad.addColorStop(1, look.skinShadow);
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 52, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft blush cheeks
  ctx.fillStyle = 'rgba(244, 114, 128, 0.18)';
  ctx.beginPath();
  ctx.ellipse(-22, 12, 9, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(22, 12, 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyebrows
  ctx.strokeStyle = look.hair;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  const browLift = isSpeaking ? -2 * mouthOpen : 0;
  ctx.beginPath();
  ctx.moveTo(-26, -17 + browLift);
  ctx.quadraticCurveTo(-17, -21 + browLift, -8, -17 + browLift);
  ctx.moveTo(8, -17 + browLift);
  ctx.quadraticCurveTo(17, -21 + browLift, 26, -17 + browLift);
  ctx.stroke();

  // Eyes (blinking!)
  if (blink) {
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.lineTo(-10, -4);
    ctx.moveTo(10, -4);
    ctx.lineTo(24, -4);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-17, -4, 8, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(17, -4, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(-16, -4, 4.2, 0, Math.PI * 2);
    ctx.arc(18, -4, 4.2, 0, Math.PI * 2);
    ctx.fill();
    // Eye sparkle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-14.5, -5.5, 1.6, 0, Math.PI * 2);
    ctx.arc(19.5, -5.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Optional glasses for Expert / Storyteller
  if (look.hasGlasses) {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(-29, -12, 23, 15);
    ctx.strokeRect(6, -12, 23, 15);
    ctx.beginPath();
    ctx.moveTo(-6, -5);
    ctx.lineTo(6, -5);
    ctx.stroke();
  }

  // Nose
  ctx.strokeStyle = 'rgba(130, 82, 50, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1, -2);
  ctx.lineTo(4, 10);
  ctx.lineTo(-1, 12);
  ctx.stroke();

  // Animated Lip-Sync Mouth!
  ctx.fillStyle = '#8b2635';
  ctx.beginPath();
  const mouthH = 2.5 + mouthOpen * 11;
  ctx.ellipse(0, 24, 12, mouthH, 0, 0, Math.PI * 2);
  ctx.fill();
  if (mouthOpen > 0.35) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-7, 24 - mouthH + 1, 14, 3);
  }

  // Front hair / bangs / cap
  ctx.fillStyle = look.hair;
  ctx.beginPath();
  ctx.arc(0, -14, 47, Math.PI * 1.04, Math.PI * 1.96);
  ctx.quadraticCurveTo(22, -32, 0, -28);
  ctx.quadraticCurveTo(-24, -22, -46, -14);
  ctx.closePath();
  ctx.fill();

  if (look.hairStyle === 'cap') {
    ctx.fillStyle = look.outfit;
    ctx.beginPath();
    ctx.arc(0, -18, 48, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = look.outfitAccent;
    ctx.fillRect(-46, -24, 96, 8);
  }

  ctx.restore(); // end head
  ctx.restore();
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
    };
  }
  if (env === 'cafe-food') {
    return {
      skyTop: '#1f1510',
      skyBottom: '#4a2e1d',
      sunColor: '#fde68a',
      accent1: '#f59e0b',
      accent2: '#fb923c',
      mountainFar: '#2e1d14',
      mountainNear: '#1a110c',
      waterColor: '#261811',
      particleColor: '#fef3c7',
    };
  }
  if (env === 'studio-podcast') {
    return {
      skyTop: '#0b111b',
      skyBottom: '#162436',
      sunColor: '#38bdf8',
      accent1: '#00d4c8',
      accent2: '#f59e0b',
      mountainFar: '#121b29',
      mountainNear: '#0a0f17',
      waterColor: '#0e1522',
      particleColor: '#7dd3fc',
    };
  }
  if (env === 'forest-waterfall' || env === 'forest-light' || style === 'documentary') {
    return {
      skyTop: '#071d18',
      skyBottom: '#1a5c4d',
      sunColor: '#ecfccb',
      accent1: '#10b981',
      accent2: '#38bdf8',
      mountainFar: '#0f3d33',
      mountainNear: '#09241e',
      waterColor: '#0b3830',
      particleColor: '#bbf7d0',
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
  };
}

/**
 * Renders a complete script-accurate AI video scene featuring:
 * 1) Real attached video/photo OR rich script-matched scenery with props (wooden boat, waterfall, cafe steam, studio mics, lanterns, sea of clouds)
 * 2) Animated expressive AI character(s) with blinking eyes, gestures, and lip-sync speaking!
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

  // Base sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(0.58, palette.skyBottom);
  sky.addColorStop(1, palette.waterColor);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Camera movement rig
  let camScale = 1.04;
  let camX = 0;
  let camY = 0;
  if (scene.camera === 'zoom-in') camScale = 1.0 + 0.12 * progress;
  else if (scene.camera === 'zoom-out') camScale = 1.14 - 0.12 * progress;
  else if (scene.camera === 'pan-right') {
    camScale = 1.1;
    camX = (progress - 0.5) * W * 0.07;
  } else if (scene.camera === 'orbit') {
    camScale = 1.08;
    camX = Math.sin(progress * Math.PI * 2) * W * 0.03;
    camY = Math.cos(progress * Math.PI * 2) * H * 0.018;
  } else if (scene.camera === 'handheld') {
    camScale = 1.05;
    camX = Math.sin(t * 2.0) * 5;
    camY = Math.cos(t * 1.7) * 3.5;
  }

  ctx.save();
  ctx.translate(W / 2 + camX, H / 2 + camY);
  ctx.scale(camScale, camScale);

  const hasValidRef =
    refMedia &&
    ((refMedia instanceof HTMLImageElement && refMedia.complete && refMedia.naturalWidth > 0) ||
      (refMedia instanceof HTMLVideoElement && refMedia.videoWidth > 0));

  if (hasValidRef && refMedia) {
    // Draw attached real photo/video footage as backdrop
    const natW = refMedia instanceof HTMLVideoElement ? refMedia.videoWidth : refMedia.naturalWidth;
    const natH = refMedia instanceof HTMLVideoElement ? refMedia.videoHeight : refMedia.naturalHeight;
    const fit = Math.max(W / natW, H / natH);
    const dw = natW * fit;
    const dh = natH * fit;
    try {
      ctx.drawImage(refMedia, -dw / 2, -dh / 2, dw, dh);
    } catch {
      // frame buffering
    }
    // Subtle sunbeam sweep
    const sweepX = -W * 0.4 + progress * W * 0.8;
    const flare = ctx.createRadialGradient(sweepX, -H * 0.25, 10, sweepX, -H * 0.25, W * 0.5);
    flare.addColorStop(0, `${palette.sunColor}30`);
    flare.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = flare;
    ctx.fillRect(-W / 2, -H / 2, W, H);
    ctx.globalCompositeOperation = 'source-over';
  } else if (scene.environment === 'cafe-food') {
    // Cozy Highland Cafe + Steaming Coffee & Hanging Warm Lanterns!
    // Panoramic sunrise mountain window behind
    ctx.fillStyle = '#334e5e';
    ctx.fillRect(-W * 0.44, -H * 0.42, W * 0.88, H * 0.52);
    const winGrad = ctx.createLinearGradient(0, -H * 0.42, 0, H * 0.1);
    winGrad.addColorStop(0, '#f59e0b55');
    winGrad.addColorStop(1, '#1e3a4c');
    ctx.fillStyle = winGrad;
    ctx.fillRect(-W * 0.44, -H * 0.42, W * 0.88, H * 0.52);

    // Warm Edison lanterns hanging from ceiling
    for (let l = -2; l <= 2; l++) {
      const lx = l * W * 0.18;
      const ly = -H * 0.28 + Math.abs(l) * 12;
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, -H * 0.5);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 65);
      glow.addColorStop(0, 'rgba(253, 224, 71, 0.9)');
      glow.addColorStop(0.4, 'rgba(245, 158, 11, 0.35)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 65, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(lx, ly, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden foreground table
    const tableGrad = ctx.createLinearGradient(0, H * 0.18, 0, H * 0.5);
    tableGrad.addColorStop(0, '#5c3a21');
    tableGrad.addColorStop(1, '#26170d');
    ctx.fillStyle = tableGrad;
    ctx.fillRect(-W / 2, H * 0.18, W, H * 0.34);

    // Steaming Vietnamese coffee mug on the table
    const cupX = W * 0.16;
    const cupY = H * 0.22;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(cupX - 24, cupY - 26, 48, 44, 8);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cupX + 26, cupY - 4, 11, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    // Rising animated steam wisps
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    for (let st = 0; st < 3; st++) {
      const sx = cupX - 10 + st * 10;
      ctx.beginPath();
      for (let sy = 0; sy < 52; sy += 6) {
        const wave = Math.sin(t * 3.5 + sy * 0.15 + st) * 6;
        if (sy === 0) ctx.moveTo(sx + wave, cupY - 30 - sy);
        else ctx.lineTo(sx + wave, cupY - 30 - sy);
      }
      ctx.stroke();
    }
  } else if (scene.environment === 'studio-podcast') {
    // Pro Broadcast Podcast Studio with acoustic panels & glowing condenser mics!
    ctx.fillStyle = '#0e1522';
    ctx.fillRect(-W / 2, -H / 2, W, H);
    // Acoustic wall slats with teal/amber studio rim bars
    for (let x = -W / 2; x < W / 2; x += 48) {
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fillRect(x, -H / 2, 22, H * 0.72);
    }
    // Glowing neon studio accent tubes
    ctx.fillStyle = '#00d4c8';
    ctx.fillRect(-W * 0.36, -H * 0.32, 6, H * 0.42);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(W * 0.36, -H * 0.32, 6, H * 0.42);
    // Studio desk
    ctx.fillStyle = '#1a2232';
    ctx.fillRect(-W / 2, H * 0.22, W, H * 0.3);
    // Condenser mic arm
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(W * 0.28, H * 0.34);
    ctx.lineTo(W * 0.14, H * 0.1);
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(W * 0.11, H * 0.04, 24, 38, 12);
    ctx.fill();
    ctx.fillStyle = '#00d4c8';
    ctx.fillRect(W * 0.11, H * 0.11, 24, 3);
  } else if (scene.environment === 'forest-waterfall') {
    // Lush Forest + Animated Cascading Waterfall + Rising Mist!
    // Mountain cliff behind waterfall
    ctx.fillStyle = '#0e362e';
    ctx.beginPath();
    ctx.moveTo(-W / 2, H / 2);
    ctx.lineTo(-W / 2, -H * 0.18);
    ctx.lineTo(W * 0.08, -H * 0.22);
    ctx.lineTo(W * 0.26, H * 0.14);
    ctx.lineTo(W / 2, -H * 0.14);
    ctx.lineTo(W / 2, H / 2);
    ctx.closePath();
    ctx.fill();

    // Animated white cascading waterfall stream
    const wfX = W * 0.06;
    const wfW = W * 0.12;
    const wfGrad = ctx.createLinearGradient(wfX, -H * 0.2, wfX, H * 0.24);
    wfGrad.addColorStop(0, 'rgba(224, 247, 250, 0.92)');
    wfGrad.addColorStop(1, 'rgba(167, 243, 208, 0.72)');
    ctx.fillStyle = wfGrad;
    ctx.fillRect(wfX - wfW / 2, -H * 0.2, wfW, H * 0.44);
    // Moving falling water streaks
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    for (let st = 0; st < 7; st++) {
      const sx = wfX - wfW * 0.4 + st * (wfW * 0.13);
      const sy = -H * 0.2 + (((t * 180 + st * 47) % (H * 0.42)));
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, Math.min(H * 0.24, sy + 42));
      ctx.stroke();
    }
    // Emerald pool & rising mist puffs
    ctx.fillStyle = '#0c4a42';
    ctx.fillRect(-W / 2, H * 0.22, W, H * 0.3);
    for (let m = 0; m < 6; m++) {
      const mx = wfX + Math.sin(t * 1.4 + m) * wfW * 0.7;
      const my = H * 0.22 - Math.abs(Math.sin(t * 1.1 + m * 1.3)) * 28;
      const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 48);
      mg.addColorStop(0, 'rgba(236, 253, 245, 0.45)');
      mg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, 48, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Rich Scenic Landscape (Mountain Sea of Clouds / Sunrise Bay with Boat / Night Market / Golden City)
    const horizonY = H * 0.06;

    // Celestial orb + sunbeams
    const sunX = (scene.sceneIndex % 2 === 0 ? -0.14 : 0.16) * W + (progress - 0.5) * W * 0.04;
    const sunY = -H * 0.14;
    const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, W * 0.4);
    halo.addColorStop(0, `${palette.sunColor}cc`);
    halo.addColorStop(0.35, `${palette.accent2}38`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(-W / 2, -H / 2, W, H);

    // Layered mountains OR city skyline
    if (scene.environment === 'neon-night' || scene.environment === 'golden-city') {
      const count = 22;
      const bStep = (W * 1.1) / count;
      for (let b = 0; b < count; b++) {
        const bx = -W * 0.55 + b * bStep;
        const bh = H * (0.14 + rand() * 0.34);
        const bw = bStep * 0.85;
        ctx.fillStyle = b % 2 === 0 ? palette.mountainFar : palette.mountainNear;
        ctx.fillRect(bx, horizonY + H * 0.14 - bh, bw, bh);
        for (let rw = 1; rw < Math.floor(bh / 18); rw += 2) {
          if (rand() > 0.45) {
            ctx.fillStyle = rand() > 0.5 ? `${palette.accent1}77` : `${palette.accent2}77`;
            ctx.fillRect(bx + 5, horizonY + H * 0.14 - bh + rw * 16, bw - 10, 3);
          }
        }
      }
      // Swaying glowing lanterns for Night Market
      if (scene.environment === 'neon-night') {
        for (let l = -3; l <= 3; l++) {
          const lx = l * W * 0.14 + Math.sin(t * 2 + l) * 4;
          const ly = -H * 0.3 + Math.abs(l) * 8;
          ctx.fillStyle = l % 2 === 0 ? '#f59e0b' : '#f43f5e';
          ctx.beginPath();
          ctx.ellipse(lx, ly, 12, 16, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      const drawRidge = (baseY: number, amp: number, freq: number, phase: number, fill: string) => {
        ctx.beginPath();
        ctx.moveTo(-W / 2 - 40, H / 2);
        for (let x = -W / 2 - 40; x <= W / 2 + 40; x += 14) {
          const y =
            baseY -
            Math.abs(Math.sin(x * freq + phase)) * amp -
            Math.sin(x * freq * 2.3 + phase) * (amp * 0.25);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W / 2 + 40, H / 2);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      };
      drawRidge(horizonY + H * 0.02, H * 0.22, 0.0038, t * 0.04 + scene.sceneIndex, palette.mountainFar);
      drawRidge(horizonY + H * 0.09, H * 0.15, 0.0052, t * 0.09 + scene.sceneIndex * 1.7, palette.mountainNear);

      // Rolling Sea of Clouds for Mountain Mist (Săn Mây Dakken!)
      if (scene.environment === 'mountain-mist') {
        for (let c = 0; c < 10; c++) {
          const cx = ((-0.65 + ((c * 0.16 + t * 0.022) % 1.4))) * W;
          const cy = horizonY + H * 0.12 + (c % 3) * 16;
          const cg = ctx.createRadialGradient(cx, cy, 8, cx, cy, W * 0.18);
          cg.addColorStop(0, 'rgba(240, 249, 255, 0.45)');
          cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.ellipse(cx, cy, W * 0.18, H * 0.07, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Water + Animated Wooden Boat for Bay/Lake scenes
    const waterY = horizonY + H * 0.13;
    ctx.fillStyle = palette.waterColor;
    ctx.fillRect(-W / 2, waterY, W, H / 2 - waterY);
    for (let r = 0; r < 10; r++) {
      const ry = waterY + 12 + r * ((H / 2 - waterY - 12) / 10);
      const rw = (W * 0.06 + r * 14) * (0.8 + 0.2 * Math.sin(t * 2 + r));
      ctx.strokeStyle = `${palette.sunColor}44`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sunX - rw / 2, ry);
      ctx.lineTo(sunX + rw / 2, ry);
      ctx.stroke();
    }

    if (scene.environment === 'sunrise-bay' || scene.environment === 'ocean-waves') {
      const boatX = -W * 0.15 + progress * W * 0.38;
      const boatY = waterY + H * 0.09 + Math.sin(t * 2.6) * 3;
      ctx.save();
      ctx.translate(boatX, boatY);
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.lineTo(42, 0);
      ctx.lineTo(28, 14);
      ctx.lineTo(-28, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-16, -16, 28, 16);
      ctx.restore();
    }
  }

  ctx.restore(); // end camera rig

  // === RENDER OPTIONAL 2D CHARACTERS ONLY IN '2d-animation' MODE ===
  const isPhotoreal = scene.renderMode !== '2d-animation';
  const speakingNow = progress > 0.04 && progress < 0.94;

  if (!isPhotoreal && scene.showCharacter !== false && scene.speakerName) {
    const charScale = Math.min(W, H) / 720;
    const pose = scene.characterPose || (scene.sceneIndex % 2 === 0 ? 'host-left' : 'host-right');

    if (pose === 'duo-dialogue') {
      drawAnimatedCharacter(
        ctx,
        W * 0.74,
        H * 0.94,
        charScale * 0.88,
        scene.speakerGender === 'male' ? 'mc-nu-nam' : 'mc-nam-nam',
        scene.speakerGender === 'male' ? 'female' : 'male',
        t + 1.2,
        false,
        -1
      );
      drawAnimatedCharacter(
        ctx,
        W * 0.26,
        H * 0.96,
        charScale * 1.0,
        scene.speakerVoiceId,
        scene.speakerGender,
        t,
        speakingNow,
        1
      );
    } else if (pose === 'host-right') {
      drawAnimatedCharacter(
        ctx,
        W * 0.76,
        H * 0.97,
        charScale * 0.98,
        scene.speakerVoiceId,
        scene.speakerGender,
        t,
        speakingNow,
        -1
      );
    } else {
      drawAnimatedCharacter(
        ctx,
        W * 0.24,
        H * 0.97,
        charScale * 0.98,
        scene.speakerVoiceId,
        scene.speakerGender,
        t,
        speakingNow,
        1
      );
    }
  }

  // === PHOTOREALISTIC CINEMA ATMOSPHERE & PHYSICS LAYER ===
  if (isPhotoreal) {
    // 1) Volumetric drifting fog / mist bands for depth parallax
    if (
      scene.environment === 'mountain-mist' ||
      scene.environment === 'forest-waterfall' ||
      scene.environment === 'sunrise-bay' ||
      scene.lighting === 'volumetric-fog'
    ) {
      for (let m = 0; m < 4; m++) {
        const mx = (((m * 0.34 + t * (0.016 + m * 0.005)) % 1.6) - 0.3) * W;
        const my = H * (0.52 + m * 0.11);
        const mg = ctx.createRadialGradient(mx, my, 12, mx, my, W * 0.34);
        mg.addColorStop(0, 'rgba(240, 248, 255, 0.18)');
        mg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(mx, my, W * 0.34, H * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2) Anamorphic diagonal golden sun shafts
    if (
      scene.lighting === 'golden-hour' ||
      scene.environment === 'golden-city' ||
      scene.environment === 'cafe-food'
    ) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const rayGrad = ctx.createLinearGradient(0, 0, W * 0.72, H * 0.72);
      rayGrad.addColorStop(0, 'rgba(251, 191, 36, 0.18)');
      rayGrad.addColorStop(0.45, 'rgba(245, 158, 11, 0.06)');
      rayGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rayGrad;
      const sway = Math.sin(t * 0.4) * W * 0.05;
      ctx.beginPath();
      ctx.moveTo(W * 0.05 + sway, 0);
      ctx.lineTo(W * 0.36 + sway, 0);
      ctx.lineTo(W * 0.85 + sway, H);
      ctx.lineTo(W * 0.42 + sway, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 3) Glistening rain streaks for neon-night / rain moods
    if (scene.lighting === 'neon-rain' || scene.environment === 'neon-night') {
      ctx.save();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.lineWidth = 1.2;
      for (let r = 0; r < 28; r++) {
        const rx = ((rand() * W + t * 90) % W + W) % W;
        const ry = ((rand() * H + t * (480 + (r % 5) * 60)) % H + H) % H;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 5, ry + 20);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4) Ambient cinema dust motes / fireflies
    ctx.save();
    for (let d = 0; d < 18; d++) {
      const dx = ((d * 83 + Math.sin(t * 0.6 + d) * 45) % W + W) % W;
      const dy = ((d * 57 - t * (10 + (d % 4) * 5)) % H + H) % H;
      const alphaP = 0.2 + 0.35 * Math.abs(Math.sin(t * 1.6 + d * 1.3));
      ctx.fillStyle = palette.particleColor;
      ctx.globalAlpha = alphaP;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.5 + (d % 2) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Character speaker badge pill with live animated voice waveform (top-right, never overlaps left badge)
  if (scene.speakerName) {
    const scaleF = Math.min(W, H) / 720;
    const fontSize = Math.max(14, Math.round(16 * scaleF));
    const padX = Math.round(14 * scaleF);
    const padY = Math.round(7 * scaleF);
    const eqW = Math.round(24 * scaleF);
    ctx.save();
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    const shortTitle = scene.sceneTitle.replace(/^Cảnh\s*\d+:\s*/i, '');
    const shotPrefix = scene.shotType ? `${scene.shotType} • ` : '';
    const label = `${shotPrefix}${scene.speakerName}  •  ${shortTitle}`;
    const textW = ctx.measureText(label).width;
    const bw = Math.min(W * 0.62, textW + padX * 2 + eqW + Math.round(14 * scaleF));
    const bh = fontSize + padY * 2;
    const bx = Math.max(Math.round(20 * scaleF), W - bw - Math.round(22 * scaleF));
    const by = scene.style === 'cinematic' || scene.letterbox ? Math.round(H * 0.075) : Math.round(H * 0.048);
    ctx.fillStyle = 'rgba(11, 13, 17, 0.72)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, bh / 2);
    ctx.fill();
    ctx.strokeStyle = `${scene.speakerColor || '#00D4C8'}55`;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Animated voice equalizer bars
    const barBaseX = bx + padX;
    for (let b = 0; b < 4; b++) {
      const level = speakingNow ? 0.25 + 0.75 * Math.abs(Math.sin(t * 10 + b * 1.4)) : 0.22;
      const barH = Math.max(3, Math.round((fontSize * 0.95) * level));
      ctx.fillStyle = scene.speakerColor || '#00D4C8';
      ctx.fillRect(
        barBaseX + b * Math.round(5.5 * scaleF),
        by + bh / 2 - barH / 2,
        Math.round(3.2 * scaleF),
        barH
      );
    }

    ctx.fillStyle = '#F3F5F8';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(
      label,
      barBaseX + eqW + Math.round(6 * scaleF),
      by + bh / 2 + 1,
      bw - padX * 2 - eqW - 8
    );
    ctx.restore();
  }

  // Subtle camera spec footer tag (24mm • DOLLY IN • 24FPS) placed cleanly ABOVE letterbox bar
  if (isPhotoreal && W >= 480) {
    const scaleF = Math.min(W, H) / 720;
    const lens = scene.lensSpec || '35mm f/1.8';
    const camTag = `${lens.toUpperCase()}  •  ${scene.camera.toUpperCase()}  •  24FPS`;
    const letterboxOffset = scene.style === 'cinematic' || scene.letterbox ? Math.round(H * 0.068) : Math.round(14 * scaleF);
    ctx.save();
    ctx.font = `600 ${Math.max(11, Math.round(12 * scaleF))}px "JetBrains Mono", monospace`;
    ctx.fillStyle = 'rgba(243, 245, 248, 0.72)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(camTag, W - Math.round(22 * scaleF), H - letterboxOffset);
    ctx.restore();
  }

  // Cinema vignette
  const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.max(W, H) * 0.74);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  if (scene.style === 'cinematic' || scene.letterbox) {
    const barH = Math.round(H * 0.058);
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
        renderAiSceneFrame(ctx, 240, 135, { ...scene, speakerName: scene.speakerName }, 1.5, 0.35, img);
        resolve(c.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => {
        renderAiSceneFrame(ctx, 240, 135, scene, 1.5, 0.35, null);
        resolve(c.toDataURL('image/jpeg', 0.78));
      };
      img.src = refThumbUrl;
    } else {
      renderAiSceneFrame(ctx, 240, 135, scene, 1.5, 0.35, null);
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

  const genreCasts: Record<ScriptGenre, string[]> = {
    'travel-dialogue': ['mc-nu-nam', 'mc-nam-nam', 'mc-nu-bac', 'chuyen-gia'],
    'cinema-story': ['mc-nam-bac', 'mc-nu-bac', 'ke-chuyen', 'tiktok-trend'],
    documentary: ['mc-nam-bac', 'chuyen-gia', 'mc-nu-bac'],
    'viral-promo': ['tiktok-trend', 'mc-nam-nam', 'mc-nu-nam'],
    'podcast-duo': ['mc-nu-bac', 'mc-nam-bac', 'chuyen-gia'],
  };
  const cast = genreCasts[opts.genre];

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
        if (Array.isArray(parsed) && parsed.length >= 2) rawBeats = parsed;
      }
    } catch {
      // fallback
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
        if (Array.isArray(parsed) && parsed.length >= 2) rawBeats = parsed;
      }
    } catch {
      // fallback
    }
  }

  const localTemplates: { title: string; dialogue: string; visualBrief: string }[] = [
    {
      title: 'Săn mây bình minh đại ngàn',
      dialogue: `Chào mọi người! Hôm nay tụi mình sẽ đưa bạn khám phá trọn vẹn ${shortTopic} giữa biển mây bình minh tuyệt đẹp.`,
      visualBrief: 'Nhân vật dẫn chuyện đứng giữa đồi săn mây bình minh nắng vàng, mây trôi cuộn qua núi',
    },
    {
      title: 'Chèo thuyền trên mặt hồ xanh ngọc',
      dialogue: `Nhìn mặt hồ trong vắt và con thuyền trôi êm đềm kìa, không khí ở đây trong lành và thích quá đi mất!`,
      visualBrief: 'Hai nhân vật trò chuyện bên mặt hồ xanh ngọc, thuyền gỗ lướt nhẹ phản chiếu nắng sớm',
    },
    {
      title: 'Khám phá thác nước rừng sâu',
      dialogue: `Điểm đặc biệt nhất của ${shortTopic} là dòng thác trắng xóa đổ xuống giữa tán rừng nguyên sinh mát lạnh.`,
      visualBrief: 'Thác nước tung bọt trắng xóa giữa rừng xanh, tia nắng xuyên qua sương mù',
    },
    {
      title: 'Phân tích góc chuyên gia phòng thu',
      dialogue: `Theo kinh nghiệm thực tế, khung giờ 5 giờ 30 đến 7 giờ sáng là lúc mây dày và ánh sáng đẹp nhất để quay phim.`,
      visualBrief: 'Chuyên gia chia sẻ trong phòng thu podcast chuyên nghiệp với ánh sáng xanh ngọc & hổ phách',
    },
    {
      title: 'Thưởng thức cà phê nóng & ẩm thực',
      dialogue: `Đi chơi xong ghé ngay quán cà phê view núi, làm một ly cà phê nóng bốc khói cùng đặc sản địa phương cực đã!`,
      visualBrief: 'Quán cà phê gỗ ấm cúng, đèn vàng lung linh, tách cà phê nóng bốc khói trước cửa sổ nhìn ra núi',
    },
    {
      title: 'Góc check-in hoàng hôn thành phố',
      dialogue: `Khi ánh chiều tà nhuộm vàng cả bầu trời và mặt sông, đứng góc nào cũng có ngay khung hình điện ảnh triệu view!`,
      visualBrief: 'Hoàng hôn cam vàng rực rỡ phía chân trời thành phố phản chiếu trên mặt nước',
    },
    {
      title: 'Dạo phố chợ đêm lung linh ánh đèn',
      dialogue: `Đêm xuống là lúc khu chợ đêm rực sáng đèn lồng, âm thanh rộn ràng và vô vàn món ngon chờ mình khám phá!`,
      visualBrief: 'Phố chợ đêm rực rỡ đèn lồng đung đưa và ánh sáng neon phản chiếu lung linh',
    },
    {
      title: 'Tâm sự dưới bầu trời ngàn sao',
      dialogue: `Đôi khi một chuyến đi không chỉ để ngắm cảnh, mà còn để lưu giữ những ký ức thật đẹp bên những người thân yêu.`,
      visualBrief: 'Đỉnh núi yên bình dưới bầu trời đầy sao lấp lánh, không gian sâu lắng',
    },
    {
      title: 'Tổng kết kinh nghiệm & chi phí',
      dialogue: `Tổng chi phí cho cả chuyến đi cực kỳ hợp lý, phù hợp cả đi nhóm bạn lẫn gia đình nghỉ dưỡng cuối tuần.`,
      visualBrief: 'Hai nhân vật tổng kết lịch trình rõ ràng trong khung cảnh sáng trong',
    },
    {
      title: 'Lời kết & Hẹn gặp lại',
      dialogue: `Cảm ơn bạn đã đồng hành cùng Dakken khám phá ${shortTopic}. Hẹn gặp lại bạn ở hành trình tuyệt vời tiếp theo nhé!`,
      visualBrief: 'Cảnh kết điện ảnh hai nhân vật vẫy tay chào giữa ánh hoàng hôn ấm áp',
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

    // Only attach user's uploaded media automatically when user explicitly uploaded/selected custom media
    // Otherwise let AI build rich distinct script-matched scenes with animated characters!
    const userUploaded = opts.attachedMedia.filter((a) => a.sourceTag === 'upload');
    const attached = userUploaded.length > 0 ? userUploaded[i % userUploaded.length] : undefined;

    const SHOT_CYCLE: ShotType[] = ['DRONE', 'WS', 'MS', 'CU', 'OTS', 'EWS', 'POV', 'MS'];
    const LENS_CYCLE = ['24mm f/1.8 Anamorphic', '35mm f/1.4 Cinema', '50mm f/1.2 Prime', '85mm f/1.4 Portrait'];
    const env = inferEnvironmentFromText(`${title} ${dialogue} ${visualBrief}`, i);
    const lighting: LightingMood =
      env === 'neon-night'
        ? 'neon-rain'
        : env === 'starlight-ridge'
        ? 'blue-hour'
        : env === 'studio-podcast'
        ? 'studio-key'
        : env === 'mountain-mist' || env === 'forest-waterfall'
        ? 'volumetric-fog'
        : 'golden-hour';
    const shotType = SHOT_CYCLE[i % SHOT_CYCLE.length];
    const lensSpec = LENS_CYCLE[i % LENS_CYCLE.length];
    const camera = AUTO_CAMERAS[i % AUTO_CAMERAS.length];
    const directorPrompt = buildDirectorPrompt({
      shotType,
      lensSpec,
      subjectAction: visualBrief,
      environment: env,
      visualBrief,
      camera,
      lighting,
      style: 'cinematic',
    });

    scenes.push({
      id: uid('sc'),
      index: i,
      title: `Cảnh ${i + 1}: ${title.replace(/^Cảnh\s+\d+:\s*/i, '')}`,
      speakerVoiceId: voiceId,
      dialogue,
      visualBrief,
      actionDesc: visualBrief,
      directorPrompt,
      shotType,
      lensSpec,
      lighting,
      renderMode: 'photoreal-cinema',
      duration: perSceneDur,
      environment: env,
      camera,
      transition: i === 0 ? 'none' : AUTO_TRANSITIONS[i % AUTO_TRANSITIONS.length],
      showCharacter: false,
      attachedAssetId: attached?.id,
    });
  }

  return scenes;
}

export interface StoryboardDraftWithThoughts {
  scenes: EditableScriptScene[];
  directorNotes: GeminiDirectorNotes;
  usedRealGemini: boolean;
}

/**
 * Generates a complete Storyboard guided by Gemini 2.5 Thinking reasoning.
 * When connected via Gemini API Key, uses server-side /api/gemini-script (thinkingConfig: includeThoughts)
 * to produce genuine creative reasoning, locked characterSheet, 3-act emotional arc, and Veo/Imagen prompts.
 */
export async function generateGeminiStoryboardWithThoughts(opts: {
  idea: string;
  genre: ScriptGenre;
  style: AiVideoStyle;
  totalDuration: number;
  characterLock?: string;
  attachedMedia: MediaAsset[];
  apiSettings: ApiSettings;
}): Promise<StoryboardDraftWithThoughts> {
  const safeDuration = Math.max(15, Math.min(300, Math.round(opts.totalDuration)));
  const sceneCount = computeSceneCount(safeDuration);
  const perSceneDur = Math.round((safeDuration / sceneCount) * 10) / 10;

  const genreCasts: Record<ScriptGenre, string[]> = {
    'travel-dialogue': ['mc-nu-nam', 'mc-nam-nam', 'mc-nu-bac', 'chuyen-gia'],
    'cinema-story': ['mc-nam-bac', 'mc-nu-bac', 'ke-chuyen', 'tiktok-trend'],
    documentary: ['mc-nam-bac', 'chuyen-gia', 'mc-nu-bac'],
    'viral-promo': ['tiktok-trend', 'mc-nam-nam', 'mc-nu-nam'],
    'podcast-duo': ['mc-nu-bac', 'mc-nam-bac', 'chuyen-gia'],
  };
  const cast = genreCasts[opts.genre];

  // 1) Try REAL Gemini 2.5 Thinking via /api/gemini-script!
  const geminiRes = await requestGeminiThinkingScript({
    idea: opts.idea,
    genre: opts.genre,
    totalDuration: safeDuration,
    sceneCount,
    style: opts.style,
    characterLock: opts.characterLock,
    castIds: cast,
    apiSettings: opts.apiSettings,
  });

  if (geminiRes && geminiRes.scenes.length >= 2) {
    const userUploaded = opts.attachedMedia.filter((a) => a.sourceTag === 'upload');
    const scenes: EditableScriptScene[] = geminiRes.scenes.map((sc, i) => {
      const env =
        sc.environment ||
        inferEnvironmentFromText(`${sc.title || ''} ${sc.dialogue || ''} ${sc.actionDesc || ''}`, i);
      const voiceId =
        sc.speakerVoiceId && cast.includes(sc.speakerVoiceId)
          ? sc.speakerVoiceId
          : cast[i % cast.length];
      const shotType: ShotType = sc.shotType || (i === 0 ? 'DRONE' : i % 2 === 0 ? 'WS' : 'MS');
      const lensSpec = sc.lensSpec || '35mm f/1.4 Cinema';
      const lighting: LightingMood = sc.lighting || 'golden-hour';
      const camera: CameraMotion = sc.camera || AUTO_CAMERAS[i % AUTO_CAMERAS.length];
      const actionDesc = sc.actionDesc || sc.dialogue || 'Chủ thể di chuyển tự nhiên trong khung hình';
      const directorPrompt =
        sc.visualPromptEn?.trim() ||
        buildDirectorPrompt({
          shotType,
          lensSpec,
          subjectAction: actionDesc,
          environment: env,
          visualBrief: actionDesc,
          camera,
          lighting,
          style: opts.style,
          characterLock: geminiRes.notes.characterSheet || opts.characterLock,
        });

      return {
        id: uid('sc'),
        index: i,
        title: `Cảnh ${i + 1}: ${(sc.title || `Phân cảnh ${i + 1}`).replace(/^Cảnh\s+\d+:\s*/i, '')}`,
        speakerVoiceId: voiceId,
        dialogue: sc.dialogue || '',
        visualBrief: actionDesc,
        actionDesc,
        directorPrompt,
        shotType,
        lensSpec,
        lighting,
        renderMode: 'photoreal-cinema',
        duration: perSceneDur,
        environment: env,
        camera,
        transition: i === 0 ? 'none' : AUTO_TRANSITIONS[i % AUTO_TRANSITIONS.length],
        showCharacter: false,
        attachedAssetId: userUploaded.length > 0 ? userUploaded[i % userUploaded.length]?.id : undefined,
      };
    });

    return {
      scenes,
      directorNotes: geminiRes.notes,
      usedRealGemini: true,
    };
  }

  // 2) Graceful local director plan when Gemini key is not connected yet
  const fallbackScenes = await generateAiScriptDraft({
    idea: opts.idea,
    genre: opts.genre,
    totalDuration: safeDuration,
    attachedMedia: opts.attachedMedia,
    apiSettings: opts.apiSettings,
  });
  const shortTopic = opts.idea.trim().split(/[:–—,\n]/)[0].trim().slice(0, 60) || 'Hành trình Dakken';
  return {
    scenes: fallbackScenes,
    directorNotes: {
      modelUsed: 'Dakken Director (Chưa đăng nhập Gemini)',
      thoughtSummary: `Đề xuất cấu trúc 3 hồi cho "${shortTopic}": Mở đầu bằng cảnh Drone săn mây gây ấn tượng → giữa phim đan xen góc cận trải nghiệm & đối thoại đa nhân vật → kết thúc lắng đọng dưới hoàng hôn. Đăng nhập Google Gemini để AI suy nghĩ sâu & cá nhân hóa toàn bộ kịch bản + tạo ảnh Imagen 3 / Video Veo thật!`,
      reasoning: 'Bản nháp đạo diễn mẫu cục bộ — kết nối Gemini để AI tự viết sâu theo đúng ý tưởng của bạn.',
      coreTheme: `Trải nghiệm chân thực & cảm xúc về ${shortTopic}`,
      emotionalArc: 'Tò mò (Mở đầu) → Choáng ngợp (Cao trào) → Bình yên (Kết)',
      characterSheet:
        opts.characterLock?.trim() ||
        'Young Vietnamese traveler in beige linen jacket, natural hair moving in wind, photorealistic cinema look',
      musicMood: 'Sáo Trúc / Acoustic Du Lịch kết hợp Cinematic Pad',
      colorGrade: 'ARRI Teal & Warm Gold',
    },
    usedRealGemini: false,
  };
}

const FALLBACK_SAMPLE_URLS = [
  '/samples/halong_aerial.jpg',
  '/samples/saigon_sunset.jpg',
  '/samples/neon_street.jpg',
];

export async function generateLongFormAiVideo(
  req: LongFormAiVideoRequest
): Promise<LongFormAiVideoResult> {
  const safeDuration = Math.max(15, Math.min(300, Math.round(req.totalDuration)));
  const activeRenderMode: AiRenderMode = req.renderMode || 'photoreal-cinema';

  let scenes: EditableScriptScene[];
  if (req.customScenes && req.customScenes.length > 0) {
    const sumDur = req.customScenes.reduce((acc, s) => acc + Math.max(3, s.duration), 0);
    const ratio = safeDuration / Math.max(1, sumDur);
    scenes = req.customScenes.map((s, idx) => ({
      ...s,
      index: idx,
      renderMode: activeRenderMode,
      duration: Math.max(4, Math.round(s.duration * ratio * 10) / 10),
      environment: inferEnvironmentFromText(`${s.title} ${s.dialogue} ${s.visualBrief}`, idx),
    }));
  } else {
    req.onProgress?.(10, 'Đang biên kịch phân cảnh điện ảnh & thông số máy quay...');
    scenes = await generateAiScriptDraft({
      idea: req.prompt,
      genre: 'travel-dialogue',
      totalDuration: safeDuration,
      attachedMedia: req.selectedMediaAssets,
      apiSettings: req.apiSettings,
    });
    scenes = scenes.map((s) => ({ ...s, renderMode: activeRenderMode }));
  }

  let baseSeed = 2026;
  for (let i = 0; i < req.prompt.length; i++) {
    baseSeed = (baseSeed * 31 + req.prompt.charCodeAt(i)) % 999983;
  }

  const assetMap = new Map(req.selectedMediaAssets.map((a) => [a.id, a]));
  const generatedAssets: MediaAsset[] = [];
  const videoClips: TimelineClip[] = [];
  const subtitleClips: TimelineClip[] = [];
  const narrationItems: LongFormAiVideoResult['narrationItems'] = [];

  let cursor = 0;
  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    const isLast = i === scenes.length - 1;
    const dur = isLast ? Math.max(4, Math.round((safeDuration - cursor) * 100) / 100) : sc.duration;
    const char = getVoiceById(sc.speakerVoiceId);
    let refAsset = sc.attachedAssetId ? assetMap.get(sc.attachedAssetId) : undefined;
    const cam = req.cameraMode === 'auto' ? sc.camera : req.cameraMode;
    const transition: TransitionType = i === 0 ? 'none' : sc.transition;
    const pose: AiSceneData['characterPose'] =
      i % 3 === 1 ? 'duo-dialogue' : i % 2 === 0 ? 'host-left' : 'host-right';

    const directorPrompt =
      sc.directorPrompt ||
      buildDirectorPrompt({
        shotType: sc.shotType || 'WS',
        lensSpec: sc.lensSpec || '35mm f/1.4 Cinema',
        subjectAction: sc.actionDesc || sc.visualBrief,
        environment: sc.environment,
        visualBrief: sc.visualBrief,
        camera: cam,
        lighting: sc.lighting || 'golden-hour',
        style: req.style,
        characterLock: req.characterLock,
      });

    const pct = 15 + Math.round(((i + 0.5) / scenes.length) * 78);
    req.onProgress?.(
      pct,
      activeRenderMode === 'photoreal-cinema'
        ? `Đang tạo khung hình thực tế ${sc.shotType || 'WS'} • ${sc.title}...`
        : `Đang dựng nhân vật 2D ${char.name} • ${sc.title}...`
    );

    // If user uploaded/selected a video or image, keep it.
    // Otherwise in photoreal-cinema mode, auto-fetch a unique real keyframe photo or AI FLUX/Imagen image!
    let keyframeCredit = sc.keyframeCredit;
    if (!refAsset && sc.generatedVideoUrl) {
      const vidAsset: MediaAsset = {
        id: uid('aivid'),
        name: `AI MP4: ${sc.title}`,
        type: 'video',
        url: sc.generatedVideoUrl,
        duration: dur,
        sourceTag: 'ai-video',
        createdAt: Date.now(),
      };
      generatedAssets.push(vidAsset);
      assetMap.set(vidAsset.id, vidAsset);
      refAsset = vidAsset;
    } else if (!refAsset && sc.generatedImageUrl) {
      const imgAsset: MediaAsset = {
        id: uid('aikf'),
        name: `Keyframe: ${sc.title}`,
        type: 'image',
        url: sc.generatedImageUrl,
        thumbnailUrl: sc.generatedImageUrl,
        duration: dur,
        sourceTag: 'ai-video',
        createdAt: Date.now(),
      };
      generatedAssets.push(imgAsset);
      assetMap.set(imgAsset.id, imgAsset);
      refAsset = imgAsset;
    } else if (!refAsset && activeRenderMode === 'photoreal-cinema' && req.autoFetchKeyframes !== false) {
      const searchQ = getEnvironmentStockQuery(sc.environment, `${req.prompt} ${sc.title}`);
      const kf = await requestSceneKeyframe({
        prompt: directorPrompt,
        searchQuery: searchQ,
        aspectRatio: req.aspectRatio,
        apiSettings: req.apiSettings,
      });
      const resolvedUrl = kf.imageUrl || FALLBACK_SAMPLE_URLS[i % FALLBACK_SAMPLE_URLS.length];
      keyframeCredit = kf.imageUrl ? kf.credit : 'Dakken Cinema Sample';
      const imgAsset: MediaAsset = {
        id: uid('aikf'),
        name: `Shot #${i + 1}: ${sc.title}`,
        type: 'image',
        url: resolvedUrl,
        thumbnailUrl: resolvedUrl,
        duration: dur,
        sourceTag: 'ai-video',
        createdAt: Date.now(),
      };
      generatedAssets.push(imgAsset);
      assetMap.set(imgAsset.id, imgAsset);
      refAsset = imgAsset;
      sc.generatedImageUrl = resolvedUrl;
      sc.keyframeCredit = keyframeCredit;
    }

    const aiSceneData: AiSceneData = {
      prompt: req.prompt,
      sceneTitle: sc.title,
      visualBrief: sc.visualBrief,
      directorPrompt,
      shotType: sc.shotType || 'WS',
      lensSpec: sc.lensSpec || '35mm f/1.4 Cinema',
      lighting: sc.lighting || 'golden-hour',
      actionDesc: sc.actionDesc || sc.visualBrief,
      renderMode: activeRenderMode,
      speakerName: char.name,
      speakerVoiceId: char.id,
      speakerGender: char.gender,
      speakerColor: char.badgeColor,
      dialogueText: sc.dialogue,
      showCharacter: activeRenderMode === '2d-animation' && sc.showCharacter !== false,
      characterPose: pose,
      sceneIndex: i,
      totalScenes: scenes.length,
      style: req.style,
      camera: cam,
      environment: sc.environment,
      seed: baseSeed + i * 137,
      referenceAssetId: refAsset?.id,
      referenceMediaType: refAsset?.type === 'video' ? 'video' : refAsset ? 'image' : undefined,
      keyframeCredit,
      generatedVideoUrl: sc.generatedVideoUrl,
      letterbox: req.style === 'cinematic',
    };

    const thumb = await buildThumbnailForScene(
      aiSceneData,
      refAsset?.thumbnailUrl || (refAsset?.type === 'image' ? refAsset.url : undefined)
    );

    videoClips.push({
      id: uid('aiscene'),
      trackId: 'track-video',
      type: 'ai-scene',
      assetId: refAsset?.id,
      name: `${sc.shotType || 'SHOT'} • ${sc.title}`,
      startTime: Math.round(cursor * 100) / 100,
      duration: dur,
      trimStart: 0,
      speed: 1,
      speedCurve: req.style === 'cinematic' ? 'hero-time' : 'none',
      volume: refAsset?.type === 'video' ? 0.15 : 1,
      fadeIn: i === 0 ? 0 : 0.25,
      fadeOut: isLast ? 0.6 : 0.25,
      transitionIn: transition,
      transform: { ...DEFAULT_TRANSFORM },
      color: {
        ...DEFAULT_COLOR,
        filter: req.style === 'cinematic' ? 'cinematic' : req.style === 'cyberpunk' ? 'cyber-teal' : 'teal-orange',
        vignette: 18,
      },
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
        duration: Math.max(2.6, Math.min(dur - 0.6, 9.0)),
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
        duration: Math.max(2.6, Math.min(dur - 0.7, 10.0)),
        text: sc.dialogue.trim(),
        title: `${char.name} (Cảnh ${i + 1})`,
        voiceId: char.id,
        speakerName: char.name,
      });
    }

    cursor += dur;
  }

  req.onProgress?.(
    100,
    activeRenderMode === 'photoreal-cinema'
      ? 'Hoàn tất dựng Phim AI chân thực theo Storyboard!'
      : 'Hoàn tất dựng Video AI hoạt hình 2D đúng kịch bản!'
  );

  return {
    scenes,
    videoClips,
    subtitleClips,
    generatedAssets,
    narrationItems,
    totalDuration: Math.round(cursor * 100) / 100,
  };
}
