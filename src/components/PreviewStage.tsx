import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  StepBack,
  StepForward,
  Maximize2,
  Volume2,
  VolumeX,
  Frame,
  Grid3X3,
} from 'lucide-react';
import { type AspectRatio, ASPECT_DIMENSIONS, type MediaAsset, type TimelineClip, type Track } from '../types/editor';
import { renderFrame } from '../engine/canvasRenderer';
import { formatTimecode } from '../utils/time';

interface PreviewStageProps {
  tracks: Track[];
  clips: TimelineClip[];
  assets: MediaAsset[];
  mediaElementsRef: React.RefObject<Map<string, HTMLVideoElement | HTMLImageElement>>;
  mediaVersion: number;
  aspectRatio: AspectRatio;
  currentTime: number;
  totalDuration: number;
  isPlaying: boolean;
  masterVolume: number;
  selectedClipId: string | null;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onChangeMasterVolume: (vol: number) => void;
  onDragSelectedClip: (dxPct: number, dyPct: number) => void;
}

export const PreviewStage: React.FC<PreviewStageProps> = ({
  tracks,
  clips,
  assets,
  mediaElementsRef,
  mediaVersion,
  aspectRatio,
  currentTime,
  totalDuration,
  isPlaying,
  masterVolume,
  selectedClipId,
  onTogglePlay,
  onSeek,
  onChangeMasterVolume,
  onDragSelectedClip,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [displaySize, setDisplaySize] = useState({ width: 640, height: 360 });
  const dragRef = useRef<{ startX: number; startY: number } | null>(null);

  const dims = ASPECT_DIMENSIONS[aspectRatio];

  // Keep preview canvas aspect ratio fitted crisply inside available stage box
  useEffect(() => {
    const updateSize = () => {
      const wrap = stageWrapRef.current;
      if (!wrap) return;
      const availW = Math.max(200, wrap.clientWidth - 36);
      const availH = Math.max(150, wrap.clientHeight - 36);
      const ratio = dims.width / dims.height;
      let w = availW;
      let h = w / ratio;
      if (h > availH) {
        h = availH;
        w = h * ratio;
      }
      setDisplaySize({ width: Math.floor(w), height: Math.floor(h) });
    };
    updateSize();
    const obs = new ResizeObserver(updateSize);
    if (stageWrapRef.current) obs.observe(stageWrapRef.current);
    return () => obs.disconnect();
  }, [dims.width, dims.height]);

  // Render Canvas whenever timeline state, playhead, or media updates
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const assetMap = new Map(assets.map((a) => [a.id, a]));
    renderFrame(ctx, {
      clips,
      tracks,
      assets: assetMap,
      mediaElements: mediaElementsRef.current,
      currentTime,
      aspectRatio,
      selectedClipId,
      showSafeZone,
      showGrid,
      isExporting: false,
    });
  }, [clips, tracks, assets, mediaElementsRef, mediaVersion, currentTime, aspectRatio, selectedClipId, showSafeZone, showGrid]);

  // Pointer drag directly on Canvas to move the selected text / image / sticker clip
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!selectedClipId) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current || !selectedClipId) return;
    const dx = ((e.clientX - dragRef.current.startX) / Math.max(1, displaySize.width)) * 100;
    const dy = ((e.clientY - dragRef.current.startY) / Math.max(1, displaySize.height)) * 100;
    dragRef.current = { startX: e.clientX, startY: e.clientY };
    onDragSelectedClip(dx, dy);
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleFullscreen = () => {
    const el = canvasRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void el.requestFullscreen?.();
    }
  };

  return (
    <section className="preview-stage" aria-label="Màn hình xem trước video">
      <div className="preview-canvas-wrap" ref={stageWrapRef}>
        <div
          className="preview-canvas-frame"
          style={{ width: displaySize.width, height: displaySize.height }}
        >
          <canvas
            ref={canvasRef}
            id="studio-preview-canvas"
            className="preview-canvas"
            style={{ width: displaySize.width, height: displaySize.height }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />
        </div>
      </div>

      <div className="preview-controls">
        <div className="timecode-display">
          <span style={{ color: '#00d4c8', fontWeight: 700 }}>{formatTimecode(currentTime)}</span>
          <span className="timecode-total">/</span>
          <span className="timecode-total">{formatTimecode(totalDuration)}</span>
        </div>

        <div className="transport-group">
          <button
            className="btn btn-icon btn-ghost"
            title="Về đầu (Home)"
            onClick={() => onSeek(0)}
          >
            <SkipBack size={14} />
          </button>
          <button
            className="btn btn-icon btn-ghost"
            title="Lùi 1 khung hình"
            onClick={() => onSeek(Math.max(0, currentTime - 1 / 30))}
          >
            <StepBack size={14} />
          </button>
          <button
            id="btn-play-pause"
            className="play-btn"
            onClick={onTogglePlay}
            title="Phát / Tạm dừng (Space)"
          >
            {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" style={{ marginLeft: 2 }} />}
          </button>
          <button
            className="btn btn-icon btn-ghost"
            title="Tiến 1 khung hình"
            onClick={() => onSeek(Math.min(totalDuration, currentTime + 1 / 30))}
          >
            <StepForward size={14} />
          </button>
          <button
            className="btn btn-icon btn-ghost"
            title="Tới cuối"
            onClick={() => onSeek(totalDuration)}
          >
            <SkipForward size={14} />
          </button>
        </div>

        <div className="transport-group">
          <button
            className={`btn btn-icon btn-sm ${showGrid ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setShowGrid((v) => !v)}
            title="Bật / Tắt lưới bố cục 1/3 (Rule of Thirds)"
          >
            <Grid3X3 size={14} />
          </button>

          <button
            className={`btn btn-icon btn-sm ${showSafeZone ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setShowSafeZone((v) => !v)}
            title="Hiển thị khung an toàn TikTok / Reels"
          >
            <Frame size={14} />
          </button>

          <button
            className="btn btn-icon btn-ghost"
            onClick={() => onChangeMasterVolume(masterVolume > 0 ? 0 : 1)}
            title="Bật / Tắt tiếng"
          >
            {masterVolume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={masterVolume}
            onChange={(e) => onChangeMasterVolume(Number(e.target.value))}
            className="range-slider"
            style={{ width: 68 }}
            aria-label="Âm lượng tổng"
          />

          <button
            className="btn btn-icon btn-ghost"
            onClick={handleFullscreen}
            title="Toàn màn hình"
          >
            <Maximize2 size={13} />
          </button>
        </div>
      </div>
    </section>
  );
};
