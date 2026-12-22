import React, { useRef } from 'react';
import { ImagePlus, Layers, Sparkles } from 'lucide-react';
import type { MediaAsset, StickerClipData } from '../../types/editor';

interface OverlayPanelProps {
  assets: MediaAsset[];
  onUploadFiles: (files: FileList) => void;
  onAddAssetAsOverlay: (asset: MediaAsset) => void;
  onAddSticker: (name: string, data: StickerClipData) => void;
}

const BADGE_PRESETS: { name: string; data: StickerClipData }[] = [
  { name: 'Nhãn: ĐĂNG KÝ KÊNH', data: { badgeText: 'ĐĂNG KÝ KÊNH', badgeBg: '#f43f5e', badgeColor: '#ffffff', shape: 'pill' } },
  { name: 'Nhãn: NEW VIDEO', data: { badgeText: 'NEW VIDEO', badgeBg: '#00d4c8', badgeColor: '#061314', shape: 'pill' } },
  { name: 'Nhãn: AI GENERATED', data: { badgeText: 'AI STUDIO 4K', badgeBg: '#f59e0b', badgeColor: '#171002', shape: 'pill' } },
  { name: 'Nhãn: LIKE & SHARE', data: { badgeText: 'LIKE & SHARE', badgeBg: '#10b981', badgeColor: '#04140e', shape: 'pill' } },
];

const EMOJI_STICKERS = ['🔥', '✨', '🎬', '❤️', '⚡', '🎯', '🚀', '💎', '🎵', '📌', '👏', '🌟'];

export const OverlayPanel: React.FC<OverlayPanelProps> = ({
  assets,
  onUploadFiles,
  onAddAssetAsOverlay,
  onAddSticker,
}) => {
  const imgInputRef = useRef<HTMLInputElement>(null);
  const imageAssets = assets.filter((a) => a.type === 'image');

  return (
    <>
      <div className="panel-card">
        <div className="panel-card-title">
          <span>Thêm Ảnh phủ / Logo (PiP)</span>
          <Layers size={13} color="#f59e0b" />
        </div>
        <button
          id="upload-overlay-img-btn"
          className="btn btn-primary btn-full"
          onClick={() => imgInputRef.current?.click()}
        >
          <ImagePlus size={14} /> Tải ảnh PNG / JPG từ máy
        </button>
        <input
          ref={imgInputRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files?.length) {
              onUploadFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />

        {imageAssets.length > 0 && (
          <div className="media-grid">
            {imageAssets.map((img) => (
              <button
                key={img.id}
                className="media-card"
                style={{ padding: 0, textAlign: 'left' }}
                onClick={() => onAddAssetAsOverlay(img)}
                title="Nhấp để chèn làm ảnh lớp phủ PiP"
              >
                <div className="media-thumb">
                  <img src={img.thumbnailUrl || img.url} alt={img.name} />
                </div>
                <div className="media-info">
                  <span className="media-name">{img.name}</span>
                  <span style={{ fontSize: 10, color: '#f59e0b', fontWeight: 700 }}>+PiP</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="panel-card">
        <div className="panel-card-title">
          <span>Nhãn kêu gọi (Callout Badges)</span>
          <Sparkles size={13} color="#00d4c8" />
        </div>
        <div className="preset-grid">
          {BADGE_PRESETS.map((b, i) => (
            <button
              key={i}
              className="preset-btn"
              onClick={() => onAddSticker(b.name, b.data)}
            >
              <span
                style={{
                  display: 'inline-block',
                  padding: '2px 7px',
                  borderRadius: 99,
                  background: b.data.badgeBg,
                  color: b.data.badgeColor,
                  fontSize: 10,
                  fontWeight: 800,
                  width: 'fit-content',
                }}
              >
                {b.data.badgeText}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-card-title">
          <span>Nhãn dán biểu cảm (Stickers)</span>
        </div>
        <div className="sticker-grid">
          {EMOJI_STICKERS.map((emoji) => (
            <button
              key={emoji}
              className="sticker-btn"
              onClick={() => onAddSticker(`Sticker ${emoji}`, { emoji })}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </>
  );
};
