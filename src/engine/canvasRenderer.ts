import { type AspectRatio, ASPECT_DIMENSIONS, type ColorAdjustments, type FilterPreset, type MediaAsset, type TimelineClip, type Track } from '../types/editor';
import { renderAiSceneFrame } from '../utils/aiVideoEngine';
import { mapCurveProgress } from '../utils/speedCurve';

export interface RenderContextData {
  clips: TimelineClip[];
  tracks: Track[];
  assets: Map<string, MediaAsset>;
  mediaElements: Map<string, HTMLVideoElement | HTMLImageElement>;
  currentTime: number;
  aspectRatio: AspectRatio;
  selectedClipId?: string | null;
  showSafeZone?: boolean;
  showGrid?: boolean;
  isExporting?: boolean;
}

let chromaCanvas: HTMLCanvasElement | null = null;
function drawWithChromaKey(
  ctx: CanvasRenderingContext2D,
  el: HTMLVideoElement | HTMLImageElement,
  drawW: number,
  drawH: number
) {
  const kw = Math.min(480, Math.max(64, Math.round(drawW)));
  const kh = Math.min(480, Math.max(64, Math.round(drawH)));
  if (!chromaCanvas) chromaCanvas = document.createElement('canvas');
  if (chromaCanvas.width !== kw || chromaCanvas.height !== kh) {
    chromaCanvas.width = kw;
    chromaCanvas.height = kh;
  }
  const kctx = chromaCanvas.getContext('2d', { willReadFrequently: true });
  if (!kctx) {
    ctx.drawImage(el, -drawW / 2, -drawH / 2, drawW, drawH);
    return;
  }
  kctx.clearRect(0, 0, kw, kh);
  kctx.drawImage(el, 0, 0, kw, kh);
  try {
    const imgData = kctx.getImageData(0, 0, kw, kh);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      // Detect green-screen pixels and apply smooth alpha spill suppression
      if (g > 95 && g > r * 1.28 && g > b * 1.28) {
        d[i + 3] = 0;
      }
    }
    kctx.putImageData(imgData, 0, 0);
    ctx.drawImage(chromaCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
  } catch {
    ctx.drawImage(el, -drawW / 2, -drawH / 2, drawW, drawH);
  }
}

function buildFilterString(color: ColorAdjustments): string {
  const parts: string[] = [];
  const filterPresets: Record<FilterPreset, string> = {
    none: '',
    cinematic: 'contrast(1.18) saturate(0.92) sepia(0.12)',
    'teal-orange': 'contrast(1.16) saturate(1.25) hue-rotate(-8deg)',
    vintage: 'sepia(0.45) contrast(0.95) brightness(1.04) saturate(0.82)',
    noir: 'grayscale(1) contrast(1.32) brightness(0.96)',
    vivid: 'saturate(1.45) contrast(1.1)',
    'cyber-teal': 'contrast(1.22) saturate(1.3) hue-rotate(155deg)',
    'warm-gold': 'sepia(0.28) saturate(1.22) brightness(1.06)',
    pastel: 'brightness(1.08) contrast(0.88) saturate(0.85)',
  };

  if (filterPresets[color.filter]) {
    parts.push(filterPresets[color.filter]);
  }
  if (color.brightness !== 0) {
    parts.push(`brightness(${(100 + color.brightness) / 100})`);
  }
  if (color.contrast !== 0) {
    parts.push(`contrast(${(100 + color.contrast) / 100})`);
  }
  if (color.saturation !== 0) {
    parts.push(`saturate(${Math.max(0, 100 + color.saturation) / 100})`);
  }
  if (color.blur > 0) {
    parts.push(`blur(${color.blur}px)`);
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(' ');
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  data: RenderContextData
): void {
  const dims = ASPECT_DIMENSIONS[data.aspectRatio];
  const W = dims.width;
  const H = dims.height;

  if (ctx.canvas.width !== W || ctx.canvas.height !== H) {
    ctx.canvas.width = W;
    ctx.canvas.height = H;
  }

  // Clear stage to pure cinema black
  ctx.save();
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  const hiddenTracks = new Set(data.tracks.filter((t) => t.hidden).map((t) => t.id));
  const trackOrder = new Map<string, number>();
  // Render bottom visual tracks first, top tracks (overlay, subtitle) last
  data.tracks.forEach((track, idx) => {
    trackOrder.set(track.id, data.tracks.length - idx);
  });

  const activeClips = data.clips
    .filter((clip) => {
      if (hiddenTracks.has(clip.trackId)) return false;
      if (clip.type === 'audio') return false;
      return (
        data.currentTime >= clip.startTime &&
        data.currentTime <= clip.startTime + clip.duration
      );
    })
    .sort((a, b) => (trackOrder.get(a.trackId) ?? 0) - (trackOrder.get(b.trackId) ?? 0));

  for (const clip of activeClips) {
    const localTime = Math.max(0, data.currentTime - clip.startTime);
    const progress = clip.duration > 0 ? Math.min(1, localTime / clip.duration) : 0;

    // Calculate fade & transition alpha/transform
    let alpha = clip.transform.opacity;
    if (clip.fadeIn > 0 && localTime < clip.fadeIn) {
      alpha *= localTime / clip.fadeIn;
    }
    if (clip.fadeOut > 0 && localTime > clip.duration - clip.fadeOut) {
      alpha *= Math.max(0, (clip.duration - localTime) / clip.fadeOut);
    }

    const transDur = 0.55;
    let transX = 0;
    let transScale = 1;
    let wipeProgress = 1;
    if (clip.transitionIn !== 'none' && localTime < transDur) {
      const p = Math.min(1, localTime / transDur);
      const ease = 1 - Math.pow(1 - p, 3);
      if (clip.transitionIn === 'fade') {
        alpha *= ease;
      } else if (clip.transitionIn === 'slide-left') {
        transX = (1 - ease) * W * 0.45;
        alpha *= ease;
      } else if (clip.transitionIn === 'zoom-in') {
        transScale = 0.8 + 0.2 * ease;
        alpha *= ease;
      } else if (clip.transitionIn === 'wipe') {
        wipeProgress = ease;
      }
    }

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

    if (wipeProgress < 1) {
      ctx.beginPath();
      ctx.rect(0, 0, W * wipeProgress, H);
      ctx.clip();
    }

    if (clip.type === 'video' || clip.type === 'image') {
      const el = clip.assetId ? data.mediaElements.get(clip.assetId) : undefined;
      if (el) {
        const naturalW =
          el instanceof HTMLVideoElement ? el.videoWidth || W : el.naturalWidth || W;
        const naturalH =
          el instanceof HTMLVideoElement ? el.videoHeight || H : el.naturalHeight || H;

        // Fit cover for main video track, contain/scaled for overlays
        const track = data.tracks.find((t) => t.id === clip.trackId);
        const isOverlay = track?.type === 'overlay';
        const baseFit = isOverlay
          ? Math.min((W * 0.55) / naturalW, (H * 0.55) / naturalH)
          : Math.max(W / naturalW, H / naturalH);

        // Apply Ken Burns / image motion presets with REAL CapCut Speed Curve warping!
        const warpedP = mapCurveProgress(clip.speedCurve, progress);
        let motionScale = 1;
        let motionOffsetX = 0;
        let motionOffsetY = 0;
        if (clip.motion === 'zoom-in') {
          motionScale = 1 + 0.16 * warpedP;
        } else if (clip.motion === 'zoom-out') {
          motionScale = 1.16 - 0.16 * warpedP;
        } else if (clip.motion === 'pan-left') {
          motionScale = 1.13;
          motionOffsetX = (0.5 - warpedP) * W * 0.085;
        } else if (clip.motion === 'pan-right') {
          motionScale = 1.13;
          motionOffsetX = (warpedP - 0.5) * W * 0.085;
        } else if (clip.motion === 'ken-burns') {
          motionScale = 1.02 + 0.14 * warpedP;
          motionOffsetX = (warpedP - 0.5) * W * 0.055;
          motionOffsetY = (0.5 - warpedP) * H * 0.032;
        }

        // Beat-shake CapCut bass punch synced to BPM!
        let fxScale = 1;
        let fxX = 0;
        let fxY = 0;
        if (clip.effect === 'beat-shake' || clip.effect === 'rgb-glitch') {
          const bpm = clip.effectBpm || 128;
          const beatPhase = ((data.currentTime * bpm) / 60) % 1;
          const punch = Math.exp(-beatPhase * 9);
          fxScale = 1 + punch * 0.085;
          fxX = Math.sin(data.currentTime * 48) * punch * 10;
          fxY = Math.cos(data.currentTime * 42) * punch * 7;
        }

        const drawW = naturalW * baseFit * clip.transform.scale * transScale * motionScale * fxScale;
        const drawH = naturalH * baseFit * clip.transform.scale * transScale * motionScale * fxScale;
        const centerX = W / 2 + (clip.transform.x / 100) * W + transX + motionOffsetX + fxX;
        const centerY = H / 2 + (clip.transform.y / 100) * H + motionOffsetY + fxY;

        ctx.translate(centerX, centerY);
        ctx.rotate((clip.transform.rotation * Math.PI) / 180);
        ctx.scale(clip.transform.flipH ? -1 : 1, clip.transform.flipV ? -1 : 1);
        ctx.filter = buildFilterString(clip.color);

        try {
          if (clip.chromaKey) {
            drawWithChromaKey(ctx, el, drawW, drawH);
          } else if (clip.effect === 'split-before-after') {
            // Left half = grayscale/raw Before, Right half = color-graded After!
            const splitX = (-0.5 + Math.min(0.92, Math.max(0.08, 0.15 + progress * 0.72))) * W;
            ctx.save();
            ctx.filter = 'grayscale(0.9) contrast(0.9)';
            ctx.beginPath();
            ctx.rect(-W, -H, W + splitX, H * 2);
            ctx.clip();
            ctx.drawImage(el, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.restore();

            ctx.save();
            ctx.filter = buildFilterString(clip.color);
            ctx.beginPath();
            ctx.rect(splitX, -H, W * 2, H * 2);
            ctx.clip();
            ctx.drawImage(el, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.restore();
          } else {
            ctx.drawImage(el, -drawW / 2, -drawH / 2, drawW, drawH);
          }
        } catch {
          // Video frame not ready yet
        }

        ctx.filter = 'none';

        // === REAL CAPCUT VISUAL FX OVERLAYS ===
        if (clip.effect && clip.effect !== 'none' && !isOverlay) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          const bpm = clip.effectBpm || 126;
          const beatPhase = ((data.currentTime * bpm) / 60) % 1;
          const pulse = Math.exp(-beatPhase * 10);

          if (clip.effect === 'flash-white') {
            const flashAlpha = Math.max(localTime < 0.22 ? (1 - localTime / 0.22) * 0.85 : 0, pulse * 0.35);
            if (flashAlpha > 0.02) {
              ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
              ctx.fillRect(0, 0, W, H);
            }
          } else if (clip.effect === 'rgb-glitch') {
            if (pulse > 0.22) {
              ctx.save();
              ctx.globalCompositeOperation = 'screen';
              ctx.fillStyle = `rgba(0, 212, 200, ${pulse * 0.22})`;
              ctx.fillRect(pulse * 12, H * 0.22, W, H * 0.14);
              ctx.fillStyle = `rgba(244, 63, 94, ${pulse * 0.22})`;
              ctx.fillRect(-pulse * 12, H * 0.56, W, H * 0.11);
              ctx.restore();
            }
          } else if (clip.effect === 'cinema-bars') {
            const barH = Math.round(H * 0.09);
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, W, barH);
            ctx.fillRect(0, H - barH, W, barH);
          } else if (clip.effect === 'film-frame') {
            const barW = Math.round(W * 0.045);
            ctx.fillStyle = 'rgba(0,0,0,0.85)';
            ctx.fillRect(0, 0, barW, H);
            ctx.fillRect(W - barW, 0, barW, H);
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            for (let y = 18; y < H - 18; y += 36) {
              ctx.fillRect(Math.round(barW * 0.25), y, Math.round(barW * 0.5), 18);
              ctx.fillRect(W - Math.round(barW * 0.75), y, Math.round(barW * 0.5), 18);
            }
            ctx.fillStyle = '#fb923c';
            ctx.font = `700 ${Math.round(Math.min(W, H) * 0.032)}px "JetBrains Mono", monospace`;
            ctx.textAlign = 'right';
            ctx.fillText("'98 12 22", W - barW - 18, H - 28);
          } else if (clip.effect === 'light-leaks') {
            const lx = W * (0.15 + 0.7 * Math.abs(Math.sin(data.currentTime * 0.6)));
            const lg = ctx.createRadialGradient(lx, H * 0.2, 10, lx, H * 0.2, W * 0.55);
            lg.addColorStop(0, 'rgba(251, 191, 36, 0.34)');
            lg.addColorStop(0.5, 'rgba(244, 63, 94, 0.14)');
            lg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalCompositeOperation = 'screen';
            ctx.fillStyle = lg;
            ctx.fillRect(0, 0, W, H);
            ctx.globalCompositeOperation = 'source-over';
          } else if (clip.effect === 'snow-petals') {
            ctx.fillStyle = 'rgba(255, 245, 235, 0.72)';
            for (let p = 0; p < 24; p++) {
              const px = ((p * 97 + data.currentTime * (28 + (p % 4) * 10)) % W + W) % W;
              const py = ((p * 61 + data.currentTime * (36 + (p % 3) * 14)) % H + H) % H;
              ctx.beginPath();
              ctx.ellipse(px, py, 3 + (p % 3), 2 + (p % 2), data.currentTime + p, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (clip.effect === 'glow-bloom') {
            const bg = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * 0.65);
            bg.addColorStop(0, 'rgba(255, 250, 240, 0.16)');
            bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.globalCompositeOperation = 'screen';
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);
            ctx.globalCompositeOperation = 'source-over';
          } else if (clip.effect === 'countdown-321' && data.currentTime < 3.0) {
            const num = Math.max(1, 3 - Math.floor(data.currentTime));
            const frac = data.currentTime % 1;
            const ringR = Math.min(W, H) * (0.14 + (1 - frac) * 0.04);
            ctx.save();
            ctx.strokeStyle = '#00d4c8';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(W / 2, H / 2, ringR, -Math.PI / 2, -Math.PI / 2 + (1 - frac) * Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = `800 ${Math.round(Math.min(W, H) * 0.18)}px "Plus Jakarta Sans", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(num), W / 2, H / 2);
            ctx.restore();
          } else if (clip.effect === 'split-before-after') {
            const divX = W * Math.min(0.92, Math.max(0.08, 0.15 + progress * 0.72));
            ctx.fillStyle = '#00d4c8';
            ctx.fillRect(divX - 2, 0, 4, H);
            ctx.font = `700 ${Math.round(Math.min(W, H) * 0.026)}px "Plus Jakarta Sans", sans-serif`;
            ctx.fillStyle = 'rgba(0,0,0,0.65)';
            ctx.fillRect(16, 16, 86, 28);
            ctx.fillRect(W - 96, 16, 80, 28);
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'left';
            ctx.fillText('BEFORE', 26, 35);
            ctx.fillStyle = '#00d4c8';
            ctx.fillText('AFTER', W - 84, 35);
          }
        }

        // Vignette overlay
        if (clip.color.vignette > 0 && !isOverlay) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          const grad = ctx.createRadialGradient(
            W / 2,
            H / 2,
            Math.min(W, H) * 0.3,
            W / 2,
            H / 2,
            Math.max(W, H) * 0.72
          );
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(1, `rgba(0,0,0,${(clip.color.vignette / 100) * 0.85})`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, W, H);
        }
      }
    } else if (clip.type === 'ai-scene' && clip.aiSceneData) {
      const refAssetId = clip.aiSceneData.referenceAssetId || clip.assetId;
      const refEl = refAssetId ? data.mediaElements.get(refAssetId) : undefined;
      ctx.save();
      const centerX = W / 2 + (clip.transform.x / 100) * W + transX;
      const centerY = H / 2 + (clip.transform.y / 100) * H;
      ctx.translate(centerX, centerY);
      ctx.rotate((clip.transform.rotation * Math.PI) / 180);
      ctx.scale(
        (clip.transform.flipH ? -1 : 1) * clip.transform.scale * transScale,
        (clip.transform.flipV ? -1 : 1) * clip.transform.scale * transScale
      );
      ctx.translate(-W / 2, -H / 2);
      ctx.filter = buildFilterString(clip.color);
      renderAiSceneFrame(
        ctx,
        W,
        H,
        clip.aiSceneData,
        localTime,
        mapCurveProgress(clip.speedCurve, progress),
        refEl || null
      );
      ctx.filter = 'none';
      ctx.restore();

      if (clip.color.vignette > 0) {
        const grad = ctx.createRadialGradient(
          W / 2,
          H / 2,
          Math.min(W, H) * 0.3,
          W / 2,
          H / 2,
          Math.max(W, H) * 0.72
        );
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, `rgba(0,0,0,${(clip.color.vignette / 100) * 0.85})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }
    } else if (clip.type === 'sticker' && clip.stickerData) {
      const centerX = W / 2 + (clip.transform.x / 100) * W + transX;
      const centerY = H / 2 + (clip.transform.y / 100) * H;
      const scale = clip.transform.scale * transScale;
      ctx.translate(centerX, centerY);
      ctx.rotate((clip.transform.rotation * Math.PI) / 180);
      ctx.scale(scale, scale);

      if (clip.stickerData.badgeText) {
        const fontSize = Math.round(W * 0.026);
        ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
        const metrics = ctx.measureText(clip.stickerData.badgeText);
        const padX = fontSize * 0.9;
        const padY = fontSize * 0.48;
        const bw = metrics.width + padX * 2;
        const bh = fontSize + padY * 2;
        ctx.fillStyle = clip.stickerData.badgeBg || '#00D4C8';
        drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
        ctx.fill();
        ctx.fillStyle = clip.stickerData.badgeColor || '#061314';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(clip.stickerData.badgeText, 0, 1);
      } else if (clip.stickerData.emoji) {
        const size = Math.round(Math.min(W, H) * 0.14);
        ctx.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(clip.stickerData.emoji, 0, 0);
      }
    } else if (clip.type === 'text' && clip.textData) {
      const td = clip.textData;
      const scaleFactor = Math.min(W, H) / 720;
      const fontSize = Math.max(14, Math.round(td.fontSize * scaleFactor));
      const lineHeight = fontSize * 1.32;

      let animScale = 1;
      let animY = 0;
      let animAlpha = 1;
      let displayText = td.text;

      if (td.animation === 'pop' && localTime < 0.25) {
        const p = localTime / 0.25;
        animScale = 0.65 + 0.42 * Math.sin((p * Math.PI) / 1.6);
      } else if (td.animation === 'slide-up' && localTime < 0.3) {
        const p = 1 - Math.pow(1 - localTime / 0.3, 3);
        animY = (1 - p) * 28 * scaleFactor;
        animAlpha = p;
      } else if (td.animation === 'fade' && localTime < 0.3) {
        animAlpha = localTime / 0.3;
      } else if (td.animation === 'typewriter') {
        const chars = Math.max(1, Math.floor(td.text.length * Math.min(1, progress * 1.4)));
        displayText = td.text.slice(0, chars);
      }

      ctx.globalAlpha = Math.max(0, Math.min(1, alpha * animAlpha));

      const centerX = W / 2 + (clip.transform.x / 100) * W + transX;
      const centerY = H / 2 + (clip.transform.y / 100) * H + animY;

      ctx.translate(centerX, centerY);
      ctx.rotate((clip.transform.rotation * Math.PI) / 180);
      ctx.scale(clip.transform.scale * animScale, clip.transform.scale * animScale);

      ctx.font = `${td.fontWeight} ${fontSize}px ${td.fontFamily}, "Plus Jakarta Sans", sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = td.align;

      const maxWidth = W * 0.84;
      const lines = wrapTextLines(ctx, displayText, maxWidth);
      const totalH = lines.length * lineHeight;
      let maxLineW = 0;
      lines.forEach((line) => {
        const w = ctx.measureText(line).width;
        if (w > maxLineW) maxLineW = w;
      });

      // Background pill behind subtitle/text
      if (td.bgOpacity > 0) {
        const padX = fontSize * 0.55;
        const padY = fontSize * 0.28;
        ctx.save();
        ctx.globalAlpha *= td.bgOpacity;
        ctx.fillStyle = td.bgColor;
        drawRoundedRect(
          ctx,
          -maxLineW / 2 - padX,
          -totalH / 2 - padY,
          maxLineW + padX * 2,
          totalH + padY * 2,
          10 * scaleFactor
        );
        ctx.fill();
        ctx.restore();
      }

      // Draw text lines (with optional karaoke highlight!)
      const allWords = displayText.split(/\s+/).filter(Boolean);
      const activeWordIdx = Math.min(
        allWords.length - 1,
        Math.floor(progress * allWords.length)
      );

      let runningWordIndex = 0;
      lines.forEach((line, lineIdx) => {
        const y = -totalH / 2 + lineHeight * (lineIdx + 0.5);
        if (td.animation === 'karaoke' && td.align === 'center') {
          const lineWords = line.split(' ');
          const lineWidth = ctx.measureText(line).width;
          let cursorX = -lineWidth / 2;
          ctx.textAlign = 'left';
          lineWords.forEach((word, wIdx) => {
            const wordStr = wIdx < lineWords.length - 1 ? `${word} ` : word;
            const isHighlighted = runningWordIndex <= activeWordIdx;
            if (td.strokeWidth > 0) {
              ctx.lineWidth = td.strokeWidth * scaleFactor * 2;
              ctx.strokeStyle = td.strokeColor;
              ctx.lineJoin = 'round';
              ctx.strokeText(wordStr, cursorX, y);
            }
            ctx.fillStyle = isHighlighted ? td.highlightColor || '#00D4C8' : td.color;
            ctx.fillText(wordStr, cursorX, y);
            cursorX += ctx.measureText(wordStr).width;
            runningWordIndex++;
          });
          ctx.textAlign = td.align;
        } else {
          if (td.strokeWidth > 0) {
            ctx.lineWidth = td.strokeWidth * scaleFactor * 2;
            ctx.strokeStyle = td.strokeColor;
            ctx.lineJoin = 'round';
            ctx.strokeText(line, 0, y);
          }
          ctx.fillStyle = td.color;
          ctx.fillText(line, 0, y);
        }
      });
    }

    ctx.restore();
  }

  // Optional Rule-of-Thirds Pro Composition Grid (preview only)
  if (data.showGrid && !data.isExporting) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo((W * i) / 3, 0);
      ctx.lineTo((W * i) / 3, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, (H * i) / 3);
      ctx.lineTo(W, (H * i) / 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Optional 9:16 TikTok / Reels Safe Zone guide (only in preview, never in export)
  if (data.showSafeZone && !data.isExporting) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 212, 200, 0.45)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    const marginX = W * 0.08;
    const marginTop = H * 0.1;
    const marginBottom = H * 0.18;
    ctx.strokeRect(marginX, marginTop, W - marginX * 2, H - marginTop - marginBottom);
    ctx.fillStyle = 'rgba(0, 212, 200, 0.7)';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('SAFE ZONE', marginX + 10, marginTop + 26);
    ctx.restore();
  }
}
