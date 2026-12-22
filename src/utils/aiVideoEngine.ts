import { type AspectRatio, ASPECT_DIMENSIONS } from '../types/editor';

export type AiVideoStyle =
  | 'cinematic'
  | 'cyberpunk'
  | 'anime'
  | 'documentary'
  | 'product'
  | 'dreamscape';

export type CameraMotion = 'zoom-in' | 'zoom-out' | 'pan-right' | 'orbit' | 'handheld';

export interface AiVideoRequest {
  prompt: string;
  style: AiVideoStyle;
  camera: CameraMotion;
  duration: number; // 3..8 seconds
  aspectRatio: AspectRatio;
  referenceImageUrl?: string;
  onProgress?: (pct: number) => void;
}

export interface AiVideoResult {
  blob: Blob;
  url: string;
  thumbnailUrl: string;
  duration: number;
  width: number;
  height: number;
}

function getStylePalette(style: AiVideoStyle, prompt: string): {
  bg1: string;
  bg2: string;
  accent1: string;
  accent2: string;
  particleColor: string;
} {
  const lower = prompt.toLowerCase();
  if (style === 'cyberpunk' || lower.includes('neon') || lower.includes('đêm') || lower.includes('cyber')) {
    return {
      bg1: '#07131a',
      bg2: '#0f2836',
      accent1: '#00d4c8',
      accent2: '#f59e0b',
      particleColor: '#38bdf8',
    };
  }
  if (style === 'anime' || lower.includes('hoàng hôn') || lower.includes('sunset')) {
    return {
      bg1: '#1a1216',
      bg2: '#47261f',
      accent1: '#f59e0b',
      accent2: '#fb7185',
      particleColor: '#fde68a',
    };
  }
  if (style === 'documentary' || lower.includes('biển') || lower.includes('núi') || lower.includes('nature')) {
    return {
      bg1: '#071c1b',
      bg2: '#134e4a',
      accent1: '#10b981',
      accent2: '#38bdf8',
      particleColor: '#a7f3d0',
    };
  }
  if (style === 'product') {
    return {
      bg1: '#0d1016',
      bg2: '#1e2633',
      accent1: '#00d4c8',
      accent2: '#e2e8f0',
      particleColor: '#94a3b8',
    };
  }
  if (style === 'dreamscape') {
    return {
      bg1: '#0b1929',
      bg2: '#133a54',
      accent1: '#2dd4bf',
      accent2: '#fbbf24',
      particleColor: '#bae6fd',
    };
  }
  return {
    bg1: '#0a1219',
    bg2: '#1a2f3d',
    accent1: '#00d4c8',
    accent2: '#f59e0b',
    particleColor: '#7dd3fc',
  };
}

/**
 * Generates a real playable WebM video clip using either:
 * 1) Image-to-Video cinematic camera & atmospheric lighting engine (if referenceImageUrl provided)
 * 2) Text-to-Video procedural cinematic motion synthesizer (works 100% locally without API keys)
 */
export async function generateAiVideoClip(req: AiVideoRequest): Promise<AiVideoResult> {
  const baseDims = ASPECT_DIMENSIONS[req.aspectRatio];
  const W = Math.round(baseDims.width * 0.75);
  const H = Math.round(baseDims.height * 0.75);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  // Optional reference image for Image-to-Video
  let refImage: HTMLImageElement | null = null;
  if (req.referenceImageUrl) {
    refImage = await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = req.referenceImageUrl!;
    });
  }

  const palette = getStylePalette(req.style, req.prompt);

  // Deterministic pseudo-random particles seeded from prompt
  let seed = 1337;
  for (let i = 0; i < req.prompt.length; i++) {
    seed = (seed * 31 + req.prompt.charCodeAt(i)) % 999983;
  }
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const particles = Array.from({ length: 46 }, () => ({
    x: rand() * W,
    y: rand() * H,
    r: 1.5 + rand() * 5.5,
    vx: (rand() - 0.5) * 38,
    vy: -12 - rand() * 26,
    alpha: 0.18 + rand() * 0.55,
  }));

  const ribbons = Array.from({ length: 5 }, (_, idx) => ({
    baseY: H * (0.28 + idx * 0.13),
    amp: 24 + rand() * 38,
    freq: 0.004 + rand() * 0.005,
    speed: 0.8 + rand() * 1.4,
    color: idx % 2 === 0 ? palette.accent1 : palette.accent2,
  }));

  const drawScene = (t: number, progress: number) => {
    ctx.save();
    // Base atmospheric gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, palette.bg1);
    bgGrad.addColorStop(1, palette.bg2);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Camera motion matrix
    let camScale = 1.06;
    let camX = 0;
    let camY = 0;
    if (req.camera === 'zoom-in') {
      camScale = 1.0 + 0.18 * progress;
    } else if (req.camera === 'zoom-out') {
      camScale = 1.18 - 0.16 * progress;
    } else if (req.camera === 'pan-right') {
      camScale = 1.14;
      camX = (progress - 0.5) * W * 0.1;
    } else if (req.camera === 'orbit') {
      camScale = 1.12;
      camX = Math.sin(progress * Math.PI * 2) * W * 0.04;
      camY = Math.cos(progress * Math.PI * 2) * H * 0.03;
    } else if (req.camera === 'handheld') {
      camScale = 1.08;
      camX = Math.sin(t * 2.4) * 9 + Math.cos(t * 5.1) * 4;
      camY = Math.cos(t * 2.1) * 7;
    }

    ctx.save();
    ctx.translate(W / 2 + camX, H / 2 + camY);
    ctx.scale(camScale, camScale);

    if (refImage) {
      // Image-to-Video render with smooth parallax motion
      const fit = Math.max(W / refImage.naturalWidth, H / refImage.naturalHeight);
      const dw = refImage.naturalWidth * fit;
      const dh = refImage.naturalHeight * fit;
      ctx.drawImage(refImage, -dw / 2, -dh / 2, dw, dh);

      // Cinematic light leak sweep
      const sweepX = -W * 0.6 + progress * W * 1.2;
      const flare = ctx.createRadialGradient(sweepX, -H * 0.25, 10, sweepX, -H * 0.25, W * 0.55);
      flare.addColorStop(0, 'rgba(245, 158, 11, 0.26)');
      flare.addColorStop(0.5, 'rgba(0, 212, 200, 0.1)');
      flare.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = flare;
      ctx.fillRect(-W / 2, -H / 2, W, H);
      ctx.globalCompositeOperation = 'source-over';
    } else {
      // Procedural cinematic scene layers (light orbs + horizon waves + volumetric beams)
      const orb1X = Math.sin(t * 0.65) * W * 0.24;
      const orb1Y = Math.cos(t * 0.5) * H * 0.16;
      const grad1 = ctx.createRadialGradient(orb1X, orb1Y, 10, orb1X, orb1Y, W * 0.45);
      grad1.addColorStop(0, `${palette.accent1}66`);
      grad1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad1;
      ctx.fillRect(-W / 2, -H / 2, W, H);

      const orb2X = Math.cos(t * 0.55 + 1.4) * W * 0.28;
      const orb2Y = Math.sin(t * 0.72) * H * 0.18;
      const grad2 = ctx.createRadialGradient(orb2X, orb2Y, 10, orb2X, orb2Y, W * 0.42);
      grad2.addColorStop(0, `${palette.accent2}55`);
      grad2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad2;
      ctx.fillRect(-W / 2, -H / 2, W, H);

      // Flowing depth terrain / light ribbons
      ribbons.forEach((rb, idx) => {
        ctx.beginPath();
        const yBase = rb.baseY - H / 2;
        ctx.moveTo(-W / 2, H / 2);
        for (let x = -W / 2; x <= W / 2; x += 24) {
          const wave =
            Math.sin(x * rb.freq + t * rb.speed + idx) * rb.amp +
            Math.cos(x * rb.freq * 1.7 - t * rb.speed * 0.6) * (rb.amp * 0.45);
          ctx.lineTo(x, yBase + wave);
        }
        ctx.lineTo(W / 2, H / 2);
        ctx.closePath();
        ctx.fillStyle = `${rb.color}${idx % 2 === 0 ? '26' : '1c'}`;
        ctx.fill();
        ctx.strokeStyle = `${rb.color}66`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      });
    }

    ctx.restore();

    // Floating atmospheric bokeh & sparks
    ctx.save();
    for (const p of particles) {
      const px = ((p.x + p.vx * t) % W + W) % W;
      const py = ((p.y + p.vy * t) % H + H) % H;
      ctx.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(t * 3 + p.r));
      ctx.fillStyle = palette.particleColor;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Subtle cinema vignette & film bars for cinematic style
    const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.48)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    if (req.style === 'cinematic') {
      const barH = Math.round(H * 0.06);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, barH);
      ctx.fillRect(0, H - barH, W, barH);
    }

    ctx.restore();
  };

  // Capture crisp thumbnail at 35% progress
  drawScene(req.duration * 0.35, 0.35);
  const thumbnailUrl = canvas.toDataURL('image/jpeg', 0.85);

  const stream = canvas.captureStream(30);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_500_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });

  recorder.start(100);
  const startTime = performance.now();

  await new Promise<void>((resolve) => {
    const loop = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      const progress = Math.min(1, elapsed / req.duration);
      drawScene(elapsed, progress);
      req.onProgress?.(Math.min(99, Math.round(progress * 100)));
      if (elapsed < req.duration) {
        requestAnimationFrame(loop);
      } else {
        resolve();
      }
    };
    requestAnimationFrame(loop);
  });

  recorder.stop();
  const blob = await done;
  req.onProgress?.(100);

  return {
    blob,
    url: URL.createObjectURL(blob),
    thumbnailUrl,
    duration: req.duration,
    width: W,
    height: H,
  };
}
