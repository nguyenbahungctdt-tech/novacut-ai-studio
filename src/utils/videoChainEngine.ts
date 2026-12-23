import {
  DEFAULT_COLOR,
  DEFAULT_TRANSFORM,
  type MediaAsset,
  type TimelineClip,
  type TransitionType,
} from '../types/editor';
import { uid } from './time';

/**
 * Extracts the exact FINAL frame of any HTMLVideoElement source URL (mp4/webm/blob)
 * as a JPEG data URL so it can be used as the starting image-to-video frame for the next AI scene
 * (the exact technique used by Gemini Omni / Veo Scene Extension to maintain visual continuity!).
 */
export function extractVideoLastFrame(videoUrl: string, maxWidth = 1280): Promise<string | null> {
  return new Promise((resolve) => {
    const vid = document.createElement('video');
    vid.crossOrigin = 'anonymous';
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = 'auto';

    let settled = false;
    const finish = (val: string | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      vid.src = '';
      resolve(val);
    };

    const timer = window.setTimeout(() => finish(null), 9000);

    vid.onerror = () => finish(null);
    vid.onloadedmetadata = () => {
      const target = Math.max(0, (Number.isFinite(vid.duration) ? vid.duration : 1) - 0.12);
      try {
        vid.currentTime = target;
      } catch {
        finish(null);
      }
    };
    vid.onseeked = () => {
      try {
        const vw = vid.videoWidth || 1280;
        const vh = vid.videoHeight || 720;
        const scale = Math.min(1, maxWidth / vw);
        const c = document.createElement('canvas');
        c.width = Math.max(64, Math.round(vw * scale));
        c.height = Math.max(64, Math.round(vh * scale));
        const ctx = c.getContext('2d');
        if (!ctx) {
          finish(null);
          return;
        }
        ctx.drawImage(vid, 0, 0, c.width, c.height);
        finish(c.toDataURL('image/jpeg', 0.88));
      } catch {
        // Cross-origin tainted canvas
        finish(null);
      }
    };
    vid.src = videoUrl;
  });
}

/**
 * Triggers a clean download of a captured last-frame JPEG so creators can upload it directly
 * into gemini.google.com / Kling / Runway for seamless manual Scene Extension.
 */
export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Builds an industry-standard Scene Extension continuity prompt referencing the previous clip's final frame.
 */
export function buildContinuationPrompt(opts: {
  prevTitle: string;
  prevAction?: string;
  nextTitle: string;
  nextAction: string;
  characterLock?: string;
}): string {
  return [
    'Seamless continuous shot starting EXACTLY from the provided final frame of the previous scene.',
    opts.characterLock ? `Maintain IDENTICAL character identity, face, hair, and outfit: ${opts.characterLock}.` : '',
    opts.prevAction ? `Smoothly continue motion from: ${opts.prevAction}.` : '',
    `Next beat (${opts.nextTitle}): ${opts.nextAction}.`,
    'Preserve matching lighting, color temperature, lens depth, and natural physics. No abrupt jump cut, 24fps ARRI cinema realism.',
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * Stitches multiple short video clips (e.g., 5-15s clips exported from Gemini Omni / Veo / Kling)
 * sequentially onto the Timeline V1 with smooth cross-transitions and unified cinema color grading
 * so they export as ONE seamless long video.
 */
export function stitchVideoAssetsToClips(
  videoAssets: MediaAsset[],
  transition: TransitionType = 'fade'
): TimelineClip[] {
  const sorted = [...videoAssets].filter((a) => a.type === 'video');
  let cursor = 0;
  return sorted.map((asset, idx) => {
    const dur = Math.max(1.5, Math.round((asset.duration || 6) * 100) / 100);
    const isLast = idx === sorted.length - 1;
    const clip: TimelineClip = {
      id: uid('stitch'),
      trackId: 'track-video',
      type: 'video',
      assetId: asset.id,
      name: asset.name,
      startTime: Math.round(cursor * 100) / 100,
      duration: dur,
      trimStart: 0,
      speed: 1,
      volume: 1,
      fadeIn: idx === 0 ? 0 : 0.35,
      fadeOut: isLast ? 0.5 : 0.35,
      transitionIn: idx === 0 ? 'none' : transition,
      transform: { ...DEFAULT_TRANSFORM },
      color: {
        ...DEFAULT_COLOR,
        filter: 'cinematic',
        vignette: 12,
      },
      thumbnailUrl: asset.thumbnailUrl,
    };
    cursor += dur;
    return clip;
  });
}
