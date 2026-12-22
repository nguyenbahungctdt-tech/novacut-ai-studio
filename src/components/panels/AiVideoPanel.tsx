import React, { useState } from 'react';
import { Sparkles, Clapperboard, Image as ImageIcon, Loader2 } from 'lucide-react';
import type { AspectRatio, MediaAsset } from '../../types/editor';
import { type AiVideoStyle, type CameraMotion, generateAiVideoClip } from '../../utils/aiVideoEngine';
import { uid } from '../../utils/time';

interface AiVideoPanelProps {
  assets: MediaAsset[];
  aspectRatio: AspectRatio;
  onAssetGenerated: (asset: MediaAsset, addToTimeline: boolean) => void;
  onNotify: (msg: string) => void;
}

const STYLES: { id: AiVideoStyle; label: string; desc: string }[] = [
  { id: 'cinematic', label: 'Điện ảnh', desc: 'Khung 2.39:1 & màu phim' },
  { id: 'cyberpunk', label: 'Cyber Neon', desc: 'Ánh sáng đêm tương lai' },
  { id: 'anime', label: 'Hoàng hôn Anime', desc: 'Tông ấm rực rỡ' },
  { id: 'documentary', label: 'Thiên nhiên 4K', desc: 'Xanh ngọc & ánh sáng dịu' },
  { id: 'product', label: 'Quảng cáo SP', desc: 'Studio sang trọng' },
  { id: 'dreamscape', label: 'Mơ màng AI', desc: 'Sóng ánh sáng nghệ thuật' },
];

const CAMERAS: { id: CameraMotion; label: string }[] = [
  { id: 'zoom-in', label: 'Zoom tiến vào (Dolly In)' },
  { id: 'zoom-out', label: 'Zoom lùi ra (Dolly Out)' },
  { id: 'pan-right', label: 'Lia máy sang phải (Pan)' },
  { id: 'orbit', label: 'Quay vòng quỹ đạo (Orbit)' },
  { id: 'handheld', label: 'Cầm tay chân thực (Handheld)' },
];

const QUICK_PROMPTS = [
  'Cảnh hoàng hôn thành phố tương lai phản chiếu trên mặt nước lấp lánh',
  'Rừng đêm huyền bí với đom đóm phát sáng chuyển động chậm điện ảnh',
  'Chuyển động camera mượt mà qua bờ biển nhiệt đới nắng sớm',
];

export const AiVideoPanel: React.FC<AiVideoPanelProps> = ({
  assets,
  aspectRatio,
  onAssetGenerated,
  onNotify,
}) => {
  const [mode, setMode] = useState<'text-to-video' | 'image-to-video'>('text-to-video');
  const [prompt, setPrompt] = useState(QUICK_PROMPTS[0]);
  const [style, setStyle] = useState<AiVideoStyle>('cinematic');
  const [camera, setCamera] = useState<CameraMotion>('zoom-in');
  const [duration, setDuration] = useState(4);
  const [selectedRefId, setSelectedRefId] = useState<string>('');
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  const imageAssets = assets.filter((a) => a.type === 'image');

  const handleGenerate = async () => {
    if (!prompt.trim() && mode === 'text-to-video') {
      onNotify('Vui lòng nhập mô tả (prompt) cho video AI');
      return;
    }
    const refAsset = mode === 'image-to-video'
      ? imageAssets.find((a) => a.id === selectedRefId) || imageAssets[0]
      : undefined;

    setGenerating(true);
    setProgress(2);
    try {
      const result = await generateAiVideoClip({
        prompt: prompt.trim() || 'Cinematic AI motion shot',
        style,
        camera,
        duration,
        aspectRatio,
        referenceImageUrl: refAsset?.url,
        onProgress: (p) => setProgress(p),
      });

      const shortTitle = (prompt.trim() || refAsset?.name || 'AI Scene').slice(0, 26);
      const newAsset: MediaAsset = {
        id: uid('aivid'),
        name: `AI: ${shortTitle}.webm`,
        type: 'video',
        url: result.url,
        thumbnailUrl: result.thumbnailUrl,
        duration: result.duration,
        width: result.width,
        height: result.height,
        sourceTag: 'ai-video',
        createdAt: Date.now(),
      };

      onAssetGenerated(newAsset, true);
      onNotify('Đã tạo xong Video AI và thêm vào Timeline!');
    } catch {
      onNotify('Không thể tạo video AI trên trình duyệt này');
    } finally {
      setGenerating(false);
      setProgress(0);
    }
  };

  return (
    <>
      <div style={{ display: 'flex', gap: 6 }}>
        <button
          id="ai-mode-t2v"
          className={`btn btn-sm ${mode === 'text-to-video' ? 'btn-amber' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setMode('text-to-video')}
        >
          <Sparkles size={13} /> Văn bản → Video
        </button>
        <button
          id="ai-mode-i2v"
          className={`btn btn-sm ${mode === 'image-to-video' ? 'btn-amber' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setMode('image-to-video')}
        >
          <ImageIcon size={13} /> Ảnh → Video
        </button>
      </div>

      {mode === 'image-to-video' && (
        <div className="panel-card">
          <div className="panel-card-title">Chọn ảnh gốc để làm chuyển động AI</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            {imageAssets.map((img) => {
              const active = (selectedRefId || imageAssets[0]?.id) === img.id;
              return (
                <button
                  key={img.id}
                  onClick={() => setSelectedRefId(img.id)}
                  style={{
                    borderRadius: 6,
                    overflow: 'hidden',
                    border: active ? '2px solid #f59e0b' : '1px solid rgba(255,255,255,0.1)',
                    aspectRatio: '16/10',
                    padding: 0,
                  }}
                >
                  <img
                    src={img.thumbnailUrl || img.url}
                    alt={img.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="field-group">
        <label className="field-label" htmlFor="ai-video-prompt">
          <span>Mô tả cảnh quay (Prompt)</span>
          <span className="status-pill ai">AI Engine</span>
        </label>
        <textarea
          id="ai-video-prompt"
          className="textarea-box"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Mô tả chi tiết khung cảnh, ánh sáng, chuyển động camera..."
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {QUICK_PROMPTS.map((qp, idx) => (
            <button
              key={idx}
              className="btn btn-sm btn-ghost"
              style={{ fontSize: 10.5, border: '1px solid rgba(255,255,255,0.08)' }}
              onClick={() => setPrompt(qp)}
            >
              Gợi ý #{idx + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="field-group">
        <span className="field-label">Phong cách hình ảnh</span>
        <div className="preset-grid">
          {STYLES.map((st) => (
            <button
              key={st.id}
              className={`preset-btn ${style === st.id ? 'active' : ''}`}
              onClick={() => setStyle(st.id)}
            >
              <span>{st.label}</span>
              <span className="preset-sub">{st.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="ai-camera-select">Chuyển động Camera</label>
        <select
          id="ai-camera-select"
          className="select-box"
          value={camera}
          onChange={(e) => setCamera(e.target.value as CameraMotion)}
        >
          {CAMERAS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="field-group">
        <div className="field-label">
          <span>Thời lượng clip</span>
          <span className="field-value">{duration} giây</span>
        </div>
        <input
          type="range"
          min={3}
          max={8}
          step={1}
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className="range-slider"
        />
      </div>

      {generating && (
        <div className="panel-card">
          <div className="field-label">
            <span>Đang dựng khung hình AI...</span>
            <span className="field-value">{progress}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      <button
        id="ai-generate-video-btn"
        className="btn btn-amber btn-full"
        style={{ padding: '10px 14px', fontSize: 13 }}
        disabled={generating}
        onClick={handleGenerate}
      >
        {generating ? (
          <>
            <Loader2 size={15} className="spin" /> Đang tạo Video AI ({progress}%)
          </>
        ) : (
          <>
            <Clapperboard size={15} /> Tạo Video AI & Thêm vào Timeline
          </>
        )}
      </button>

      <div style={{ fontSize: 11, color: '#656f82', lineHeight: 1.45 }}>
        Tích hợp sẵn bộ máy dựng video chuyển động cục bộ (chạy ngay không cần API key) và hỗ trợ kết nối khóa Gemini / Runway trong mục <strong>Cài đặt AI</strong>.
      </div>
    </>
  );
};
