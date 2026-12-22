import React, { useRef, useState } from 'react';
import { Film, Image as ImageIcon, Music, Plus, Upload, Layers } from 'lucide-react';
import type { MediaAsset } from '../../types/editor';
import { formatTimecode } from '../../utils/time';

interface MediaPanelProps {
  assets: MediaAsset[];
  onUploadFiles: (files: FileList) => void;
  onAddAssetToTimeline: (asset: MediaAsset, asOverlay?: boolean) => void;
}

export const MediaPanel: React.FC<MediaPanelProps> = ({
  assets,
  onUploadFiles,
  onAddAssetToTimeline,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [filter, setFilter] = useState<'all' | 'video' | 'image' | 'audio'>('all');

  const filtered = assets.filter((a) => (filter === 'all' ? true : a.type === filter));

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <>
      <div
        id="media-upload-dropzone"
        className={`dropzone ${dragging ? 'dragging' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <Upload size={20} color="#00d4c8" />
        <div style={{ fontWeight: 700, fontSize: 12.5 }}>Nhập Video, Ảnh hoặc Âm thanh</div>
        <div className="dropzone-sub">Kéo thả tệp vào đây hoặc nhấp để chọn (MP4, WebM, JPG, PNG, MP3, WAV)</div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="video/*,image/*,audio/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files?.length) {
              onUploadFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
      </div>

      <div style={{ display: 'flex', gap: 5 }}>
        {(['all', 'video', 'image', 'audio'] as const).map((tab) => (
          <button
            key={tab}
            className={`btn btn-sm ${filter === tab ? 'btn-primary' : ''}`}
            style={{ flex: 1 }}
            onClick={() => setFilter(tab)}
          >
            {tab === 'all' ? 'Tất cả' : tab === 'video' ? 'Video' : tab === 'image' ? 'Ảnh' : 'Audio'}
          </button>
        ))}
      </div>

      <div className="media-grid">
        {filtered.map((asset) => (
          <div key={asset.id} className="media-card">
            <div className="media-thumb">
              {asset.type === 'audio' ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, color: '#38bdf8' }}>
                  <Music size={24} />
                  <span style={{ fontSize: 10, color: '#9ba4b5' }}>AUDIO</span>
                </div>
              ) : asset.thumbnailUrl ? (
                <img src={asset.thumbnailUrl} alt={asset.name} />
              ) : (
                <Film size={24} color="#9ba4b5" />
              )}

              <span className={`media-tag ${asset.sourceTag === 'ai-video' ? 'ai' : ''}`}>
                {asset.sourceTag === 'ai-video'
                  ? 'AI Video'
                  : asset.sourceTag === 'tts'
                  ? 'AI TTS'
                  : asset.sourceTag === 'recording'
                  ? 'Mic'
                  : asset.type}
              </span>
              <span className="media-duration">{formatTimecode(asset.duration)}</span>
            </div>

            <div className="media-info">
              <span className="media-name" title={asset.name}>
                {asset.name}
              </span>
              <div style={{ display: 'flex', gap: 4 }}>
                {(asset.type === 'image' || asset.type === 'video') && (
                  <button
                    className="btn btn-sm"
                    style={{ padding: '2px 5px', height: 22 }}
                    title="Thêm làm lớp phủ ảnh (PiP)"
                    onClick={() => onAddAssetToTimeline(asset, true)}
                  >
                    <Layers size={11} />
                  </button>
                )}
                <button
                  className="media-add-btn"
                  title="Thêm vào Timeline"
                  onClick={() => onAddAssetToTimeline(asset, false)}
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: 24, color: '#656f82', fontSize: 12 }}>
          <ImageIcon size={22} style={{ marginBottom: 6, opacity: 0.6 }} />
          <div>Chưa có tệp nào trong mục này</div>
        </div>
      )}
    </>
  );
};
