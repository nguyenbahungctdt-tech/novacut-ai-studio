import React, { useState } from 'react';
import { Download, X, Film, CheckCircle2, Loader2, Subtitles } from 'lucide-react';
import type { AspectRatio, MediaAsset, TimelineClip, Track } from '../../types/editor';
import { exportTimelineToWebM } from '../../engine/videoExporter';
import { exportClipsToSrt, formatTimecode } from '../../utils/time';
import { saveOrShareBlob, saveOrShareTextFile } from '../../utils/nativeExport';

interface ExportModalProps {
  projectTitle: string;
  tracks: Track[];
  clips: TimelineClip[];
  assets: MediaAsset[];
  mediaElementsRef: React.RefObject<Map<string, HTMLVideoElement | HTMLImageElement>>;
  aspectRatio: AspectRatio;
  totalDuration: number;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  projectTitle,
  tracks,
  clips,
  assets,
  mediaElementsRef,
  aspectRatio,
  totalDuration,
  onClose,
}) => {
  const [resolutionScale, setResolutionScale] = useState(1);
  const [fps, setFps] = useState(30);
  const [includeAudio, setIncludeAudio] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [renderedUrl, setRenderedUrl] = useState<string | null>(null);
  const [renderedBlob, setRenderedBlob] = useState<Blob | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const safeFileName = (projectTitle || 'dakken-video')
    .replace(/[^a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF_-]+/g, '_')
    .slice(0, 48);

  const handleStartExport = async () => {
    setExporting(true);
    setProgress(0);
    setErrorMsg(null);
    if (renderedUrl) {
      URL.revokeObjectURL(renderedUrl);
      setRenderedUrl(null);
      setRenderedBlob(null);
    }

    try {
      const blob = await exportTimelineToWebM(
        tracks,
        clips,
        assets,
        mediaElementsRef.current,
        totalDuration,
        {
          aspectRatio,
          fps,
          resolutionScale,
          includeAudio,
          onProgress: (pct) => setProgress(pct),
        }
      );
      setRenderedBlob(blob);
      const url = URL.createObjectURL(blob);
      setRenderedUrl(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi khi xuất video');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadVideo = async () => {
    if (!renderedBlob) return;
    try {
      await saveOrShareBlob(renderedBlob, `${safeFileName}.webm`, projectTitle);
    } catch {
      setErrorMsg('Không thể lưu tệp video trên thiết bị');
    }
  };

  const handleDownloadSrt = async () => {
    const srt = exportClipsToSrt(clips);
    if (!srt) return;
    try {
      await saveOrShareTextFile(srt, `${safeFileName}.srt`);
    } catch {
      setErrorMsg('Không thể lưu tệp phụ đề .SRT');
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => !exporting && onClose()}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-label="Xuất Video" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <Film size={17} color="#00d4c8" /> Xuất Video (Export)
          </h2>
          <button
            className="btn btn-icon btn-ghost"
            disabled={exporting}
            onClick={onClose}
            aria-label="Đóng"
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="panel-card" style={{ gap: 6 }}>
            <div className="field-label">
              <span>Dự án</span>
              <span className="field-value">{projectTitle}</span>
            </div>
            <div className="field-label">
              <span>Tỷ lệ khung hình • Thời lượng</span>
              <span className="field-value">
                {aspectRatio} • {formatTimecode(totalDuration)}
              </span>
            </div>
          </div>

          <div className="two-col">
            <div className="field-group">
              <label className="field-label" htmlFor="export-res-select">Độ phân giải</label>
              <select
                id="export-res-select"
                className="select-box"
                value={resolutionScale}
                disabled={exporting}
                onChange={(e) => setResolutionScale(Number(e.target.value))}
              >
                <option value={0.75}>HD 720p (Nhanh)</option>
                <option value={1}>Full HD 1080p (Sắc nét)</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="export-fps-select">Tốc độ khung hình</label>
              <select
                id="export-fps-select"
                className="select-box"
                value={fps}
                disabled={exporting}
                onChange={(e) => setFps(Number(e.target.value))}
              >
                <option value={24}>24 fps (Điện ảnh)</option>
                <option value={30}>30 fps (Chuẩn)</option>
                <option value={60}>60 fps (Siêu mượt)</option>
              </select>
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={includeAudio}
              disabled={exporting}
              onChange={(e) => setIncludeAudio(e.target.checked)}
            />
            <span>Trộn toàn bộ âm thanh (Video gốc + Lồng tiếng + Nhạc nền)</span>
          </label>

          {exporting && (
            <div className="panel-card">
              <div className="field-label">
                <span>Đang render khung hình & trộn âm thanh...</span>
                <span className="field-value">{progress}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {errorMsg && (
            <div style={{ color: '#fda4af', fontSize: 12, padding: 10, background: 'rgba(244,63,94,0.14)', borderRadius: 6 }}>
              {errorMsg}
            </div>
          )}

          {renderedUrl && (
            <div className="panel-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#34d399', fontWeight: 700, fontSize: 12.5 }}>
                <CheckCircle2 size={15} /> Video đã xuất thành công!
              </div>
              <video
                src={renderedUrl}
                controls
                style={{ width: '100%', maxHeight: 220, borderRadius: 6, background: '#000' }}
              />
              <button
                type="button"
                onClick={handleDownloadVideo}
                className="btn btn-primary btn-full"
              >
                <Download size={14} /> Lưu / Chia sẻ {safeFileName}.webm
              </button>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn" onClick={handleDownloadSrt} disabled={exporting}>
            <Subtitles size={14} /> Tải phụ đề .SRT
          </button>
          <button
            id="btn-confirm-export"
            className="btn btn-primary"
            disabled={exporting}
            onClick={handleStartExport}
          >
            {exporting ? (
              <>
                <Loader2 size={14} /> Đang xuất ({progress}%)
              </>
            ) : (
              <>
                <Download size={14} /> Bắt đầu xuất Video
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
