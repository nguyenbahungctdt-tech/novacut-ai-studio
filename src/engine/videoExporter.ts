import { type AspectRatio, ASPECT_DIMENSIONS, type MediaAsset, type TimelineClip, type Track } from '../types/editor';
import { renderFrame } from './canvasRenderer';

export interface ExportOptions {
  aspectRatio: AspectRatio;
  fps: number;
  resolutionScale: number; // 0.75 = 720p-ish, 1 = full
  includeAudio: boolean;
  onProgress: (percent: number, currentSec: number, totalSec: number) => void;
}

export async function exportTimelineToWebM(
  tracks: Track[],
  clips: TimelineClip[],
  assets: MediaAsset[],
  mediaElements: Map<string, HTMLVideoElement | HTMLImageElement>,
  totalDuration: number,
  options: ExportOptions
): Promise<Blob> {
  const safeDuration = Math.max(1, totalDuration);
  const baseDims = ASPECT_DIMENSIONS[options.aspectRatio];
  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = Math.round(baseDims.width * options.resolutionScale);
  exportCanvas.height = Math.round(baseDims.height * options.resolutionScale);
  const ctx = exportCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const stream = exportCanvas.captureStream(options.fps);

  // Mix audio tracks using Web Audio API -> MediaStreamDestination
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  let audioCtx: AudioContext | null = null;
  const scheduledSources: AudioBufferSourceNode[] = [];

  if (options.includeAudio) {
    try {
      audioCtx = new AudioCtx();
      const dest = audioCtx.createMediaStreamDestination();
      const mutedTrackIds = new Set(tracks.filter((t) => t.muted).map((t) => t.id));
      const assetMap = new Map(assets.map((a) => [a.id, a]));

      const audioClips = clips.filter(
        (c) => (c.type === 'audio' || c.type === 'video') && !c.muted && !mutedTrackIds.has(c.trackId) && c.assetId
      );

      for (const clip of audioClips) {
        const asset = assetMap.get(clip.assetId!);
        if (!asset) continue;
        try {
          const resp = await fetch(asset.url);
          const arrBuf = await resp.arrayBuffer();
          const audioBuf = await audioCtx.decodeAudioData(arrBuf);
          const source = audioCtx.createBufferSource();
          source.buffer = audioBuf;
          source.playbackRate.value = clip.speed || 1;
          if (clip.loop) {
            source.loop = true;
          }
          const gain = audioCtx.createGain();
          gain.gain.value = clip.volume ?? 1;
          source.connect(gain);
          gain.connect(dest);
          source.start(audioCtx.currentTime + clip.startTime, clip.trimStart || 0, clip.duration);
          scheduledSources.push(source);
        } catch {
          // Video without audio stream or undecodable audio — skip cleanly
        }
      }

      dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
    } catch {
      // Fallback to video-only stream
    }
  }

  const mimeCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 6_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const recordingDone = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = (e) => reject(e);
  });

  const assetMap = new Map(assets.map((a) => [a.id, a]));
  recorder.start(120);

  const startPerf = performance.now();
  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = (performance.now() - startPerf) / 1000;
      const t = Math.min(safeDuration, elapsed);

      // Sync video elements for current export frame
      for (const clip of clips) {
        if (clip.type === 'video' && clip.assetId) {
          const el = mediaElements.get(clip.assetId);
          if (el instanceof HTMLVideoElement) {
            if (t >= clip.startTime && t <= clip.startTime + clip.duration) {
              const targetSrcTime = clip.trimStart + (t - clip.startTime) * clip.speed;
              if (Math.abs(el.currentTime - targetSrcTime) > 0.2) {
                el.currentTime = targetSrcTime;
              }
              if (el.paused) {
                el.play().catch(() => {});
              }
            } else if (!el.paused) {
              el.pause();
            }
          }
        }
      }

      renderFrame(ctx, {
        clips,
        tracks,
        assets: assetMap,
        mediaElements,
        currentTime: t,
        aspectRatio: options.aspectRatio,
        showSafeZone: false,
        isExporting: true,
      });

      options.onProgress(Math.min(99, Math.round((t / safeDuration) * 100)), t, safeDuration);

      if (elapsed < safeDuration) {
        requestAnimationFrame(step);
      } else {
        resolve();
      }
    };
    requestAnimationFrame(step);
  });

  // Pause videos and stop audio sources
  mediaElements.forEach((el) => {
    if (el instanceof HTMLVideoElement && !el.paused) el.pause();
  });
  scheduledSources.forEach((s) => {
    try {
      s.stop();
    } catch {
      // ignore
    }
  });
  if (audioCtx) {
    void audioCtx.close();
  }

  recorder.stop();
  const blob = await recordingDone;
  options.onProgress(100, safeDuration, safeDuration);
  return blob;
}
