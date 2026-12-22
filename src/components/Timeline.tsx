import React, { useRef, useState } from 'react';
import {
  Scissors,
  Copy,
  Trash2,
  Magnet,
  ZoomIn,
  ZoomOut,
  Volume2,
  VolumeX,
  Eye,
  EyeOff,
  Lock,
  Unlock,
} from 'lucide-react';
import type { TimelineClip, Track } from '../types/editor';
import type { TranslationDict } from '../i18n/translations';
import { formatTimecode } from '../utils/time';

interface TimelineProps {
  tracks: Track[];
  clips: TimelineClip[];
  currentTime: number;
  totalDuration: number;
  selectedClipId: string | null;
  onSelectClip: (id: string | null) => void;
  onSeek: (time: number) => void;
  onMoveClip: (clipId: string, newStartTime: number) => void;
  onTrimClip: (clipId: string, newStartTime: number, newDuration: number, newTrimStart: number) => void;
  onSplitAtPlayhead: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onToggleTrackFlag: (trackId: string, flag: 'muted' | 'hidden' | 'locked') => void;
  t: TranslationDict;
}

const TRACK_BADGE: Record<Track['type'], string> = {
  subtitle: 'T',
  overlay: 'PiP',
  video: 'V1',
  voice: 'MIC',
  audio: 'BGM',
};

export const Timeline: React.FC<TimelineProps> = ({
  tracks,
  clips,
  currentTime,
  totalDuration,
  selectedClipId,
  onSelectClip,
  onSeek,
  onMoveClip,
  onTrimClip,
  onSplitAtPlayhead,
  onDuplicateSelected,
  onDeleteSelected,
  onToggleTrackFlag,
  t,
}) => {
  const [pxPerSec, setPxPerSec] = useState(56);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const timelineSeconds = Math.max(24, Math.ceil(totalDuration + 10));
  const timelineWidth = timelineSeconds * pxPerSec;

  const snapTime = (rawTime: number, ignoreClipId?: string): number => {
    const clamped = Math.max(0, rawTime);
    if (!snapEnabled) return Math.round(clamped * 100) / 100;
    const threshold = 10 / pxPerSec;
    const candidates = [0, currentTime];
    clips.forEach((c) => {
      if (c.id === ignoreClipId) return;
      candidates.push(c.startTime, c.startTime + c.duration);
    });
    for (const target of candidates) {
      if (Math.abs(clamped - target) <= threshold) {
        return Math.round(target * 100) / 100;
      }
    }
    return Math.round(clamped * 100) / 100;
  };

  // Scrub playhead on ruler drag
  const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const updateFromClientX = (clientX: number) => {
      const x = Math.max(0, clientX - rect.left);
      onSeek(Math.min(timelineSeconds, x / pxPerSec));
    };
    updateFromClientX(e.clientX);

    const onMove = (ev: PointerEvent) => updateFromClientX(ev.clientX);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Drag clip horizontally
  const handleClipDragStart = (e: React.PointerEvent, clip: TimelineClip, locked: boolean) => {
    e.stopPropagation();
    onSelectClip(clip.id);
    if (locked) return;

    const startX = e.clientX;
    const origStart = clip.startTime;

    const onMove = (ev: PointerEvent) => {
      const dt = (ev.clientX - startX) / pxPerSec;
      onMoveClip(clip.id, snapTime(origStart + dt, clip.id));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Trim left/right handles
  const handleTrimStart = (
    e: React.PointerEvent,
    clip: TimelineClip,
    edge: 'left' | 'right',
    locked: boolean
  ) => {
    e.stopPropagation();
    onSelectClip(clip.id);
    if (locked) return;

    const startX = e.clientX;
    const origStart = clip.startTime;
    const origDur = clip.duration;
    const origTrim = clip.trimStart;

    const onMove = (ev: PointerEvent) => {
      const dt = (ev.clientX - startX) / pxPerSec;
      if (edge === 'right') {
        const nextDur = Math.max(0.4, snapTime(origStart + origDur + dt, clip.id) - origStart);
        onTrimClip(clip.id, origStart, Math.max(0.4, nextDur), origTrim);
      } else {
        const maxShift = origDur - 0.4;
        const shift = Math.max(-origStart, Math.min(maxShift, dt));
        const nextStart = snapTime(origStart + shift, clip.id);
        const appliedShift = nextStart - origStart;
        const nextDur = Math.max(0.4, origDur - appliedShift);
        const nextTrim = Math.max(0, origTrim + appliedShift);
        onTrimClip(clip.id, nextStart, nextDur, nextTrim);
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Ruler ticks adaptive for short clips AND 5-minute timelines
  const majorStep =
    pxPerSec >= 70
      ? 1
      : pxPerSec >= 35
      ? 2
      : pxPerSec >= 16
      ? 5
      : pxPerSec >= 8
      ? 15
      : 30;
  const ticks: number[] = [];
  for (let s = 0; s <= timelineSeconds; s += majorStep) {
    ticks.push(s);
  }

  const handleFitTimeline = () => {
    const viewW = scrollRef.current?.clientWidth || 900;
    const ideal = Math.max(3, Math.min(80, Math.floor((viewW - 40) / Math.max(10, totalDuration))));
    setPxPerSec(ideal);
  };

  return (
    <section className="timeline-panel" aria-label="Timeline chỉnh sửa đa lớp">
      <div className="timeline-toolbar">
        <div className="timeline-tools-left">
          <button
            id="btn-split-clip"
            className="btn btn-sm"
            disabled={!selectedClipId}
            onClick={onSplitAtPlayhead}
            title={`${t.split} (S)`}
          >
            <Scissors size={13} color="#00d4c8" /> {t.split}
          </button>
          <button
            id="btn-duplicate-clip"
            className="btn btn-sm"
            disabled={!selectedClipId}
            onClick={onDuplicateSelected}
            title={`${t.duplicate} (Ctrl+D)`}
          >
            <Copy size={13} /> {t.duplicate}
          </button>
          <button
            id="btn-delete-clip"
            className="btn btn-sm btn-danger"
            disabled={!selectedClipId}
            onClick={onDeleteSelected}
            title={`${t.delete} (Del)`}
          >
            <Trash2 size={13} /> {t.delete}
          </button>

          <div className="tool-divider" />

          <button
            className={`btn btn-sm ${snapEnabled ? 'btn-primary' : ''}`}
            onClick={() => setSnapEnabled((v) => !v)}
            title={t.snap}
          >
            <Magnet size={13} /> {t.snap}
          </button>
        </div>

        <div className="timeline-tools-right">
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#9ba4b5', marginRight: 6 }}>
            {clips.length} clips
          </span>
          <button
            className="btn btn-sm"
            onClick={handleFitTimeline}
            title="Thu phóng vừa toàn bộ thời lượng video"
          >
            Vừa khung
          </button>
          <button
            className="btn btn-icon btn-sm"
            onClick={() => setPxPerSec((z) => Math.max(3, z > 20 ? z - 12 : z - 3))}
            title={t.zoomOut}
          >
            <ZoomOut size={13} />
          </button>
          <input
            type="range"
            min={3}
            max={130}
            value={pxPerSec}
            onChange={(e) => setPxPerSec(Number(e.target.value))}
            className="range-slider"
            style={{ width: 90 }}
            aria-label="Thu phóng timeline"
          />
          <button
            className="btn btn-icon btn-sm"
            onClick={() => setPxPerSec((z) => Math.min(130, z < 20 ? z + 4 : z + 12))}
            title={t.zoomIn}
          >
            <ZoomIn size={13} />
          </button>
        </div>
      </div>

      <div className="timeline-body">
        {/* Left Track Headers */}
        <div className="track-headers">
          {tracks.map((track) => (
            <div key={track.id} className="track-header-row">
              <div className="track-header-label" title={track.name}>
                <span className="track-badge">{TRACK_BADGE[track.type]}</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {track.name}
                </span>
              </div>
              <div className="track-actions">
                {(track.type === 'audio' || track.type === 'voice' || track.type === 'video') && (
                  <button
                    className={`track-action-btn ${track.muted ? 'active' : ''}`}
                    onClick={() => onToggleTrackFlag(track.id, 'muted')}
                    title={track.muted ? 'Bật tiếng track' : 'Tắt tiếng track'}
                  >
                    {track.muted ? <VolumeX size={12} /> : <Volume2 size={12} />}
                  </button>
                )}
                {(track.type === 'video' || track.type === 'overlay' || track.type === 'subtitle') && (
                  <button
                    className={`track-action-btn ${track.hidden ? 'active' : ''}`}
                    onClick={() => onToggleTrackFlag(track.id, 'hidden')}
                    title={track.hidden ? 'Hiện track' : 'Ẩn track'}
                  >
                    {track.hidden ? <EyeOff size={12} /> : <Eye size={12} />}
                  </button>
                )}
                <button
                  className={`track-action-btn ${track.locked ? 'active' : ''}`}
                  onClick={() => onToggleTrackFlag(track.id, 'locked')}
                  title={track.locked ? 'Mở khóa track' : 'Khóa track'}
                >
                  {track.locked ? <Lock size={12} /> : <Unlock size={12} />}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Scrollable Tracks & Clips */}
        <div
          className="timeline-scroll"
          ref={scrollRef}
          onClick={() => onSelectClip(null)}
        >
          <div className="timeline-canvas-inner" style={{ width: timelineWidth }}>
            {/* Time Ruler */}
            <div className="timeline-ruler" onPointerDown={handleRulerPointerDown}>
              {ticks.map((sec) => (
                <div
                  key={sec}
                  className="ruler-tick major"
                  style={{ left: sec * pxPerSec }}
                >
                  <span className="ruler-label">{formatTimecode(sec).slice(0, 5)}</span>
                </div>
              ))}
            </div>

            {/* Track Lanes */}
            {tracks.map((track) => {
              const trackClips = clips.filter((c) => c.trackId === track.id);
              return (
                <div
                  key={track.id}
                  className={`track-lane ${track.muted || track.hidden ? 'muted' : ''}`}
                >
                  {trackClips.map((clip) => {
                    const left = clip.startTime * pxPerSec;
                    const width = Math.max(26, clip.duration * pxPerSec);
                    const isSelected = clip.id === selectedClipId;
                    const clipClass =
                      track.type === 'voice'
                        ? 'voice'
                        : clip.type === 'sticker'
                        ? 'sticker'
                        : clip.type === 'ai-scene'
                        ? 'video'
                        : clip.type;

                    return (
                      <div
                        key={clip.id}
                        className={`timeline-clip ${clipClass} ${isSelected ? 'selected' : ''}`}
                        style={{ left, width }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectClip(clip.id);
                        }}
                        onPointerDown={(e) => handleClipDragStart(e, clip, track.locked)}
                      >
                        {clip.thumbnailUrl && (
                          <div
                            className="clip-bg-thumb"
                            style={{ backgroundImage: `url(${clip.thumbnailUrl})` }}
                          />
                        )}

                        {clip.waveform && clip.waveform.length > 0 && (
                          <div className="clip-waveform">
                            {clip.waveform.map((amp, i) => (
                              <div
                                key={i}
                                className="clip-wave-bar"
                                style={{ height: `${Math.max(15, amp * 100)}%` }}
                              />
                            ))}
                          </div>
                        )}

                        <span className="clip-label">
                          {clip.type === 'text' ? clip.textData?.text || clip.name : clip.name}
                        </span>

                        <div
                          className="clip-handle left"
                          onPointerDown={(e) => handleTrimStart(e, clip, 'left', track.locked)}
                        />
                        <div
                          className="clip-handle right"
                          onPointerDown={(e) => handleTrimStart(e, clip, 'right', track.locked)}
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {/* Draggable Playhead */}
            <div
              className="playhead-line"
              style={{ left: currentTime * pxPerSec }}
            >
              <div className="playhead-head" onPointerDown={handleRulerPointerDown} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
