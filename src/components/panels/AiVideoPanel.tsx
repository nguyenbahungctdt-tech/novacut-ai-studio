import React, { useState } from 'react';
import { Sparkles, Clapperboard, Image as ImageIcon, Loader2, Clock, Film } from 'lucide-react';
import type {
  AiVideoStyle,
  ApiSettings,
  AspectRatio,
  CameraMotion,
  MediaAsset,
} from '../../types/editor';
import {
  generateLongFormAiVideo,
  type AiStoryboardScene,
  type LongFormAiVideoResult,
} from '../../utils/aiVideoEngine';
import { formatTimecode } from '../../utils/time';

interface AiVideoPanelProps {
  assets: MediaAsset[];
  aspectRatio: AspectRatio;
  apiSettings: ApiSettings;
  onLongFormGenerated: (
    result: LongFormAiVideoResult,
    options: { replaceTimeline: boolean; includeBgm: boolean }
  ) => void;
  onNotify: (msg: string) => void;
}

const STYLES: { id: AiVideoStyle; label: string; desc: string }[] = [
  { id: 'cinematic', label: 'Điện ảnh', desc: 'Khung 2.39:1 & màu phim' },
  { id: 'documentary', label: 'Du lịch 4K', desc: 'Xanh ngọc & ánh sáng dịu' },
  { id: 'anime', label: 'Hoàng hôn Vàng', desc: 'Tông ấm rực rỡ' },
  { id: 'cyberpunk', label: 'Phố Đêm Neon', desc: 'Ánh sáng đêm tương lai' },
  { id: 'dreamscape', label: 'Mơ màng AI', desc: 'Bầu trời sao & sương sớm' },
  { id: 'product', label: 'Quảng cáo Tour', desc: 'Sắc nét, hiện đại' },
];

const DURATION_PRESETS: { sec: number; label: string }[] = [
  { sec: 60, label: '1 phút' },
  { sec: 120, label: '2 phút' },
  { sec: 180, label: '3 phút' },
  { sec: 240, label: '4 phút' },
  { sec: 300, label: '5 phút' },
];

const QUICK_PROMPTS = [
  'Khám phá Du Lịch Dakken — hành trình săn mây, hồ nước trong xanh, ẩm thực bản địa và hoàng hôn đại ngàn',
  'Review du lịch Việt Nam 3 phút từ bình minh Vịnh Hạ Long đến hoàng hôn sông Sài Gòn và phố đêm rực rỡ',
  'Video giới thiệu tour nghỉ dưỡng cao cấp, cảnh flycam núi rừng hùng vĩ và trải nghiệm văn hóa địa phương',
];

function formatMinutesLabel(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s} giây`;
  return s === 0 ? `${m} phút (${sec}s)` : `${m} phút ${s} giây`;
}

export const AiVideoPanel: React.FC<AiVideoPanelProps> = ({
  assets,
  aspectRatio,
  apiSettings,
  onLongFormGenerated,
  onNotify,
}) => {
  const [mode, setMode] = useState<'text-to-video' | 'image-to-video'>('text-to-video');
  const [prompt, setPrompt] = useState(QUICK_PROMPTS[0]);
  const [style, setStyle] = useState<AiVideoStyle>('documentary');
  const [cameraMode, setCameraMode] = useState<'auto' | CameraMotion>('auto');
  const [duration, setDuration] = useState(180); // Default 3 minutes (within 2-5 min!)
  const [selectedRefId, setSelectedRefId] = useState<string>('');
  const [useLibraryImages, setUseLibraryImages] = useState(true);
  const [includeSubtitles, setIncludeSubtitles] = useState(true);
  const [includeNarration, setIncludeNarration] = useState(true);
  const [includeBgm, setIncludeBgm] = useState(true);
  const [replaceTimeline, setReplaceTimeline] = useState(true);

  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [lastScenes, setLastScenes] = useState<AiStoryboardScene[]>([]);

  const imageAssets = assets.filter((a) => a.type === 'image');

  const handleGenerate = async () => {
    if (!prompt.trim() && mode === 'text-to-video') {
      onNotify('Vui lòng nhập chủ đề hoặc kịch bản cho video AI');
      return;
    }

    setGenerating(true);
    setProgress(5);
    setStatusText('Khởi tạo đạo diễn phân cảnh AI...');

    try {
      const result = await generateLongFormAiVideo({
        prompt: prompt.trim() || 'Hành trình khám phá Du Lịch Dakken',
        style,
        cameraMode,
        totalDuration: duration,
        aspectRatio,
        useLibraryImages: mode === 'text-to-video' ? useLibraryImages : false,
        referenceImageId:
          mode === 'image-to-video' ? selectedRefId || imageAssets[0]?.id : undefined,
        imageAssets,
        includeSubtitles,
        includeNarration,
        includeBgm,
        apiSettings,
        onProgress: (p, text) => {
          setProgress(p);
          setStatusText(text);
        },
      });

      setLastScenes(result.scenes);
      onLongFormGenerated(result, { replaceTimeline, includeBgm });
      onNotify(
        `Đã tạo xong Video AI ${formatMinutesLabel(result.totalDuration)} gồm ${result.scenes.length} phân cảnh!`
      );
    } catch {
      onNotify('Không thể tạo video AI. Vui lòng thử lại.');
    } finally {
      setGenerating(false);
      setProgress(0);
      setStatusText('');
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
          <Sparkles size={13} /> Kịch bản → Video
        </button>
        <button
          id="ai-mode-i2v"
          className={`btn btn-sm ${mode === 'image-to-video' ? 'btn-amber' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setMode('image-to-video')}
        >
          <ImageIcon size={13} /> Ảnh → Video dài
        </button>
      </div>

      {mode === 'image-to-video' && (
        <div className="panel-card">
          <div className="panel-card-title">Chọn ảnh gốc làm trung tâm</div>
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
          <span>Chủ đề / Mô tả Video AI</span>
          <span className="status-pill ai">2–5 Phút</span>
        </label>
        <textarea
          id="ai-video-prompt"
          className="textarea-box"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Nhập chủ đề, địa điểm du lịch hoặc kịch bản chi tiết..."
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {QUICK_PROMPTS.map((qp, idx) => (
            <button
              key={idx}
              className="btn btn-sm btn-ghost"
              style={{ fontSize: 10.5, border: '1px solid rgba(255,255,255,0.08)' }}
              onClick={() => setPrompt(qp)}
            >
              Mẫu #{idx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Duration selector: 15s up to 5 minutes (300s) */}
      <div className="panel-card">
        <div className="panel-card-title">
          <span>Thời lượng Video AI (tới 5 phút)</span>
          <Clock size={13} color="#f59e0b" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 }}>
          {DURATION_PRESETS.map((p) => (
            <button
              key={p.sec}
              id={`ai-dur-${p.sec}`}
              className={`btn btn-sm ${duration === p.sec ? 'btn-amber' : ''}`}
              style={{ padding: '5px 2px', fontSize: 11 }}
              onClick={() => setDuration(p.sec)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="field-group" style={{ marginTop: 4 }}>
          <div className="field-label">
            <span>Tùy chỉnh thời lượng</span>
            <span className="field-value" style={{ color: '#f59e0b', fontWeight: 700 }}>
              {formatMinutesLabel(duration)}
            </span>
          </div>
          <input
            id="ai-duration-slider"
            type="range"
            min={15}
            max={300}
            step={15}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="range-slider"
          />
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
          value={cameraMode}
          onChange={(e) => setCameraMode(e.target.value as 'auto' | CameraMotion)}
        >
          <option value="auto">Đa góc máy tự động (Đổi theo từng cảnh)</option>
          <option value="zoom-in">Zoom tiến vào (Dolly In)</option>
          <option value="zoom-out">Zoom lùi ra (Dolly Out)</option>
          <option value="pan-right">Lia máy sang phải (Pan)</option>
          <option value="orbit">Quay vòng quỹ đạo (Orbit)</option>
          <option value="handheld">Cầm tay chân thực (Handheld)</option>
        </select>
      </div>

      <div className="panel-card" style={{ gap: 6 }}>
        <div className="panel-card-title">Tự động hoàn thiện phim</div>
        {mode === 'text-to-video' && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={useLibraryImages}
              onChange={(e) => setUseLibraryImages(e.target.checked)}
            />
            <span>Xen kẽ ảnh thật từ Thư viện vào phân cảnh</span>
          </label>
        )}
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={includeSubtitles}
            onChange={(e) => setIncludeSubtitles(e.target.checked)}
          />
          <span>Tự động tạo phụ đề Karaoke khớp từng cảnh</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={includeNarration}
            onChange={(e) => setIncludeNarration(e.target.checked)}
          />
          <span>Tự động lồng tiếng đọc thuyết minh (AI TTS)</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={includeBgm}
            onChange={(e) => setIncludeBgm(e.target.checked)}
          />
          <span>Tự động chèn nhạc nền xuyên suốt {Math.round(duration / 60 * 10) / 10} phút</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={replaceTimeline}
            onChange={(e) => setReplaceTimeline(e.target.checked)}
          />
          <span>Thay mới Timeline bằng dự án AI này</span>
        </label>
      </div>

      {generating && (
        <div className="panel-card">
          <div className="field-label">
            <span>{statusText || 'Đang dựng phân cảnh AI...'}</span>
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
            <Loader2 size={15} /> Đang dựng Video AI ({progress}%)
          </>
        ) : (
          <>
            <Clapperboard size={15} /> Tạo Video AI ({formatMinutesLabel(duration)})
          </>
        )}
      </button>

      {lastScenes.length > 0 && (
        <div className="panel-card">
          <div className="panel-card-title">
            <span>Phân cảnh vừa tạo ({lastScenes.length} cảnh)</span>
            <Film size={13} color="#00d4c8" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 190, overflowY: 'auto' }}>
            {lastScenes.map((sc) => (
              <div key={sc.index} className="sub-row">
                <div className="sub-row-meta">
                  <span>{sc.title}</span>
                  <span>{formatTimecode(sc.duration)}</span>
                </div>
                <div style={{ fontSize: 11, color: '#9ba4b5' }}>{sc.narration}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
