import React, { useRef, useState } from 'react';
import {
  Sparkles,
  Clapperboard,
  Upload,
  Loader2,
  Clock,
  Film,
  FileText,
  Volume2,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  AiVideoStyle,
  ApiSettings,
  AspectRatio,
  CameraMotion,
  MediaAsset,
} from '../../types/editor';
import {
  generateAiScriptDraft,
  generateLongFormAiVideo,
  type EditableScriptScene,
  type LongFormAiVideoResult,
  type ScriptGenre,
} from '../../utils/aiVideoEngine';
import { getVoiceById, VOICE_CAST } from '../../utils/voiceCast';
import { speakBrowserPreview } from '../../utils/ttsEngine';
import { uid } from '../../utils/time';

interface AiVideoPanelProps {
  assets: MediaAsset[];
  aspectRatio: AspectRatio;
  apiSettings: ApiSettings;
  onUploadFiles: (files: FileList) => void;
  onLongFormGenerated: (
    result: LongFormAiVideoResult,
    options: { replaceTimeline: boolean; includeBgm: boolean }
  ) => void;
  onNotify: (msg: string) => void;
}

const STYLES: { id: AiVideoStyle; label: string; desc: string }[] = [
  { id: 'cinematic', label: 'Điện ảnh 4K', desc: 'Khung 2.39:1 & màu phim' },
  { id: 'documentary', label: 'Du lịch Chân thực', desc: 'Ánh sáng tự nhiên sắc nét' },
  { id: 'anime', label: 'Hoàng hôn Vàng', desc: 'Tông ấm rực rỡ' },
  { id: 'cyberpunk', label: 'Phố Đêm Thực Tế', desc: 'Ánh đèn bokeh lung linh' },
  { id: 'dreamscape', label: 'Săn Mây & Sao Đêm', desc: 'Sương mờ chiều sâu' },
  { id: 'product', label: 'Quảng cáo Tour', desc: 'Rõ nét, hiện đại' },
];

const GENRES: { id: ScriptGenre; label: string }[] = [
  { id: 'travel-dialogue', label: 'Review Du lịch nhiều nhân vật' },
  { id: 'cinema-story', label: 'Phim ngắn Kể chuyện điện ảnh' },
  { id: 'documentary', label: 'Phim Tài liệu & Chuyên gia' },
  { id: 'viral-promo', label: 'Quảng cáo Tour / Sản phẩm Viral' },
  { id: 'podcast-duo', label: 'Đối thoại Podcast 2–3 nhân vật' },
];

const DURATION_PRESETS = [
  { sec: 60, label: '1 phút' },
  { sec: 120, label: '2 phút' },
  { sec: 180, label: '3 phút' },
  { sec: 240, label: '4 phút' },
  { sec: 300, label: '5 phút' },
];

const IDEA_SUGGESTIONS = [
  'Du Lịch Dakken 3 ngày 2 đêm: săn mây bình minh, chèo thuyền mặt hồ, ẩm thực bản địa và hoàng hôn đại ngàn',
  'Câu chuyện 2 người bạn phượt xuyên Việt từ Vịnh Hạ Long đến Sài Gòn về đêm đầy cảm xúc',
  'Giới thiệu tour nghỉ dưỡng sinh thái cao cấp kèm đánh giá chân thực của khách du lịch và chuyên gia',
];

function formatMinutesLabel(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s} giây`;
  return s === 0 ? `${m} phút (${sec}s)` : `${m}p ${s}s`;
}

export const AiVideoPanel: React.FC<AiVideoPanelProps> = ({
  assets,
  aspectRatio,
  apiSettings,
  onUploadFiles,
  onLongFormGenerated,
  onNotify,
}) => {
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const [idea, setIdea] = useState(IDEA_SUGGESTIONS[0]);
  const [genre, setGenre] = useState<ScriptGenre>('travel-dialogue');
  const [style, setStyle] = useState<AiVideoStyle>('documentary');
  const [cameraMode, setCameraMode] = useState<'auto' | CameraMotion>('auto');
  const [duration, setDuration] = useState(180); // Default 3 minutes (2-5 min!)
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>(() =>
    assets
      .filter((a) => (a.type === 'image' || a.type === 'video') && a.sourceTag === 'upload')
      .map((a) => a.id)
  );
  const [scriptScenes, setScriptScenes] = useState<EditableScriptScene[]>([]);
  const [writingScript, setWritingScript] = useState(false);

  const [includeSubtitles, setIncludeSubtitles] = useState(true);
  const [includeNarration, setIncludeNarration] = useState(true);
  const [includeBgm, setIncludeBgm] = useState(true);
  const [replaceTimeline, setReplaceTimeline] = useState(true);

  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');

  const visualAssets = assets.filter((a) => a.type === 'image' || a.type === 'video');

  const toggleSelectAsset = (id: string) => {
    setSelectedMediaIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleWriteAiScript = async () => {
    if (!idea.trim()) {
      onNotify('Hãy nhập ý tưởng trước để AI gợi ý kịch bản!');
      return;
    }
    setWritingScript(true);
    try {
      const chosenAssets = visualAssets.filter((a) => selectedMediaIds.includes(a.id));
      const draft = await generateAiScriptDraft({
        idea: idea.trim(),
        genre,
        totalDuration: duration,
        attachedMedia: chosenAssets,
        apiSettings,
      });
      setScriptScenes(draft);
      onNotify(
        `AI đã viết xong kịch bản ${draft.length} phân cảnh có nhân vật AI & bối cảnh riêng — bạn có thể sửa từng cảnh!`
      );
    } finally {
      setWritingScript(false);
    }
  };

  const updateScene = (id: string, patch: Partial<EditableScriptScene>) => {
    setScriptScenes((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleAddBlankScene = () => {
    const idx = scriptScenes.length;
    const nextVoice = VOICE_CAST[idx % VOICE_CAST.length].id;
    setScriptScenes((prev) => [
      ...prev,
      {
        id: uid('sc'),
        index: idx,
        title: `Cảnh ${idx + 1}: Phân cảnh mới`,
        speakerVoiceId: nextVoice,
        dialogue: 'Nhập lời thoại mới cho nhân vật tại phân cảnh này...',
        visualBrief: 'Nhân vật AI diễn thuyết trực tiếp trên bối cảnh thiên nhiên 4K',
        duration: 15,
        environment: 'sunrise-bay',
        camera: 'zoom-in',
        transition: 'fade',
        showCharacter: true,
      },
    ]);
  };

  const handleGenerateVideo = async () => {
    if (!idea.trim() && scriptScenes.length === 0) {
      onNotify('Vui lòng nhập ý tưởng hoặc tạo kịch bản trước');
      return;
    }

    setGenerating(true);
    setProgress(5);
    setStatusText('Khởi tạo đạo diễn nhân vật & bối cảnh AI...');

    try {
      const chosenAssets = visualAssets.filter((a) => selectedMediaIds.includes(a.id));
      const result = await generateLongFormAiVideo({
        prompt: idea.trim() || 'Du Lịch Dakken',
        style,
        cameraMode,
        totalDuration: duration,
        aspectRatio,
        selectedMediaAssets: chosenAssets,
        customScenes: scriptScenes.length > 0 ? scriptScenes : undefined,
        includeSubtitles,
        includeNarration,
        includeBgm,
        apiSettings,
        onProgress: (p, txt) => {
          setProgress(p);
          setStatusText(txt);
        },
      });

      setScriptScenes(result.scenes);
      onLongFormGenerated(result, { replaceTimeline, includeBgm });
      onNotify(
        `Đã dựng xong Video AI ${formatMinutesLabel(Math.round(result.totalDuration))} đúng kịch bản (${result.scenes.length} cảnh • đa giọng nhân vật)!`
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
      {/* 1. Idea & AI Script Writer */}
      <div className="panel-card">
        <div className="panel-card-title">
          <span>1. Ý tưởng & Viết Kịch Bản AI</span>
          <span className="status-pill ai">2–5 Phút</span>
        </div>

        <textarea
          id="ai-video-prompt"
          className="textarea-box"
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="Nhập ý tưởng video của bạn (vd: Review Du Lịch Dakken 3 ngày 2 đêm có 2 nhân vật đối thoại)..."
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {IDEA_SUGGESTIONS.map((qp, idx) => (
            <button
              key={idx}
              className="btn btn-sm btn-ghost"
              style={{ fontSize: 10, border: '1px solid rgba(255,255,255,0.08)' }}
              onClick={() => setIdea(qp)}
            >
              Ý tưởng #{idx + 1}
            </button>
          ))}
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="ai-genre-select">
            Thể loại & Dàn nhân vật
          </label>
          <select
            id="ai-genre-select"
            className="select-box"
            value={genre}
            onChange={(e) => setGenre(e.target.value as ScriptGenre)}
          >
            {GENRES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </div>

        <button
          id="btn-ai-write-script"
          className="btn btn-primary btn-full"
          disabled={writingScript}
          onClick={handleWriteAiScript}
        >
          {writingScript ? (
            <>
              <Loader2 size={14} /> Đang viết kịch bản phân cảnh...
            </>
          ) : (
            <>
              <FileText size={14} /> AI Viết Kịch Bản Gợi Ý (Đa nhân vật)
            </>
          )}
        </button>
      </div>

      {/* 2. Attach Real Images & Videos for AI Video */}
      <div className="panel-card">
        <div className="panel-card-title">
          <span>2. Thêm Ảnh / Video thật vào AI ({selectedMediaIds.length})</span>
          <button
            id="ai-upload-media-btn"
            className="btn btn-sm btn-primary"
            style={{ padding: '2px 7px', fontSize: 10 }}
            onClick={() => mediaInputRef.current?.click()}
          >
            <Upload size={11} /> + Tải Ảnh/Video
          </button>
          <input
            ref={mediaInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            style={{ display: 'none' }}
            onChange={(e) => {
              if (e.target.files?.length) {
                onUploadFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
        </div>

        <div style={{ fontSize: 10.5, color: '#9ba4b5' }}>
          Bỏ chọn để AI tự dựng <strong>nhân vật hoạt hình + bối cảnh theo kịch bản</strong>, hoặc bấm chọn ảnh/video thật để lồng ghép:
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
          {visualAssets.map((item) => {
            const active = selectedMediaIds.includes(item.id);
            return (
              <button
                key={item.id}
                onClick={() => toggleSelectAsset(item.id)}
                title={item.name}
                style={{
                  position: 'relative',
                  borderRadius: 6,
                  overflow: 'hidden',
                  border: active ? '2px solid #00d4c8' : '1px solid rgba(255,255,255,0.12)',
                  aspectRatio: '16/10',
                  padding: 0,
                  opacity: active ? 1 : 0.55,
                }}
              >
                {item.thumbnailUrl ? (
                  <img
                    src={item.thumbnailUrl}
                    alt={item.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: '#0e1117' }}>
                    <Film size={16} color="#00d4c8" />
                  </div>
                )}
                <span
                  style={{
                    position: 'absolute',
                    bottom: 2,
                    left: 2,
                    fontSize: 8.5,
                    fontWeight: 800,
                    padding: '1px 4px',
                    borderRadius: 3,
                    background: item.type === 'video' ? '#f59e0b' : 'rgba(0,0,0,0.75)',
                    color: item.type === 'video' ? '#171002' : '#fff',
                  }}
                >
                  {item.type === 'video' ? 'VIDEO' : 'ẢNH'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Editable Multi-Character Script Preview */}
      {scriptScenes.length > 0 && (
        <div className="panel-card">
          <div className="panel-card-title">
            <span>3. Kịch bản chi tiết ({scriptScenes.length} cảnh)</span>
            <button className="btn btn-sm" style={{ padding: '2px 6px', fontSize: 10 }} onClick={handleAddBlankScene}>
              <Plus size={11} /> Thêm cảnh
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 280, overflowY: 'auto' }}>
            {scriptScenes.map((sc) => {
              const char = getVoiceById(sc.speakerVoiceId);
              return (
                <div key={sc.id} className="sub-row" style={{ gap: 6 }}>
                  <div className="sub-row-meta">
                    <span style={{ color: char.badgeColor, fontWeight: 700 }}>{sc.title}</span>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        className="btn btn-icon btn-sm"
                        style={{ width: 20, height: 20 }}
                        title={`Nghe thử giọng ${char.name}`}
                        onClick={() =>
                          speakBrowserPreview(sc.dialogue, char.lang, char.rate, char.pitch, char.id)
                        }
                      >
                        <Volume2 size={10} />
                      </button>
                      {scriptScenes.length > 1 && (
                        <button
                          className="btn btn-icon btn-sm"
                          style={{ width: 20, height: 20, color: '#fda4af' }}
                          title="Xóa cảnh"
                          onClick={() =>
                            setScriptScenes((prev) => prev.filter((x) => x.id !== sc.id))
                          }
                        >
                          <Trash2 size={10} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="two-col" style={{ gap: 5 }}>
                    <select
                      className="select-box"
                      style={{ padding: '4px 6px', fontSize: 10.5 }}
                      value={sc.speakerVoiceId}
                      onChange={(e) => updateScene(sc.id, { speakerVoiceId: e.target.value })}
                    >
                      {VOICE_CAST.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.role.split('•')[0].trim()})
                        </option>
                      ))}
                    </select>

                    <select
                      className="select-box"
                      style={{ padding: '4px 6px', fontSize: 10.5 }}
                      value={sc.attachedAssetId || ''}
                      onChange={(e) =>
                        updateScene(sc.id, { attachedAssetId: e.target.value || undefined })
                      }
                    >
                      <option value="">Bối cảnh AI tự dựng</option>
                      {visualAssets.map((a) => (
                        <option key={a.id} value={a.id}>
                          [{a.type === 'video' ? 'VID' : 'ẢNH'}] {a.name.slice(0, 18)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <textarea
                    className="textarea-box"
                    style={{ minHeight: 46, padding: '5px 7px', fontSize: 11 }}
                    value={sc.dialogue}
                    onChange={(e) => updateScene(sc.id, { dialogue: e.target.value })}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 10, color: '#656f82' }}>
                      Góc quay: {sc.visualBrief}
                    </span>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#00d4c8', cursor: 'pointer', flexShrink: 0 }}>
                      <input
                        type="checkbox"
                        checked={sc.showCharacter !== false}
                        onChange={(e) => updateScene(sc.id, { showCharacter: e.target.checked })}
                      />
                      <span>Nhân vật AI</span>
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Duration (2-5 minutes) & Visual Style */}
      <div className="panel-card">
        <div className="panel-card-title">
          <span>Thời lượng Video AI (2–5 phút)</span>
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
        <span className="field-label">Phong cách hình ảnh chân thực</span>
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
          <option value="auto">Đa góc máy điện ảnh tự động</option>
          <option value="zoom-in">Zoom tiến vào (Dolly In)</option>
          <option value="zoom-out">Zoom lùi ra (Dolly Out)</option>
          <option value="pan-right">Lia máy sang phải (Pan)</option>
          <option value="orbit">Quay vòng quỹ đạo (Orbit)</option>
          <option value="handheld">Cầm tay chân thực (Handheld)</option>
        </select>
      </div>

      <div className="panel-card" style={{ gap: 6 }}>
        <div className="panel-card-title">Tùy chọn hoàn thiện tự động</div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={includeSubtitles}
            onChange={(e) => setIncludeSubtitles(e.target.checked)}
          />
          <span>Phụ đề Karaoke phân màu theo từng nhân vật</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={includeNarration}
            onChange={(e) => setIncludeNarration(e.target.checked)}
          />
          <span>Lồng tiếng AI riêng từng nhân vật</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={includeBgm}
            onChange={(e) => setIncludeBgm(e.target.checked)}
          />
          <span>Nhạc nền tự giảm âm (Audio Ducking) xuyên suốt</span>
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
        onClick={handleGenerateVideo}
      >
        {generating ? (
          <>
            <Loader2 size={15} /> Đang dựng Video AI ({progress}%)
          </>
        ) : (
          <>
            <Clapperboard size={15} />{' '}
            {scriptScenes.length > 0
              ? `Dựng Video AI đúng kịch bản (${formatMinutesLabel(duration)})`
              : `Tạo Video AI (${formatMinutesLabel(duration)})`}
          </>
        )}
      </button>

      <div style={{ fontSize: 10.5, color: '#656f82', lineHeight: 1.45 }}>
        <Sparkles size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
        Mẹo: Nhấn <strong>AI Viết Kịch Bản Gợi Ý</strong> trước để chọn giọng riêng cho từng nhân vật và gán từng ảnh/video quay thật vào đúng phân cảnh.
      </div>
    </>
  );
};
