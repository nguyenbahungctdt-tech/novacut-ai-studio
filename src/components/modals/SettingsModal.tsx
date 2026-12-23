import React, { useState } from 'react';
import { KeyRound, X, Check, ShieldCheck } from 'lucide-react';
import type { ApiSettings } from '../../types/editor';

interface SettingsModalProps {
  settings: ApiSettings;
  onSave: (next: ApiSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<ApiSettings>(settings);

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <KeyRound size={17} color="#f59e0b" /> Kết nối API AI nâng cao (Tùy chọn)
          </h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose} aria-label="Đóng">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div
            style={{
              display: 'flex',
              gap: 9,
              padding: '10px 12px',
              background: 'rgba(0, 212, 200, 0.09)',
              border: '1px solid rgba(0, 212, 200, 0.25)',
              borderRadius: 8,
              fontSize: 12,
              color: '#d2f7f4',
            }}
          >
            <ShieldCheck size={18} color="#00d4c8" style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              Mọi tính năng của <strong>Dakken AI Studio</strong> đều hoạt động sẵn ngay trên trình duyệt mà <strong>không bắt buộc nhập khóa API</strong>. Nếu bạn nhập thêm khóa bên dưới, ứng dụng sẽ nâng cấp sang mô hình đám mây (chỉ lưu cục bộ trong trình duyệt của bạn).
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="key-apiz">
              <span>APIZ API Key (VNĐ / VietQR — 1 khóa đa mô hình)</span>
              <span style={{ color: '#f59e0b' }}>Từ 60đ/ảnh • 600đ/s video</span>
            </label>
            <input
              id="key-apiz"
              type="password"
              className="input-box"
              placeholder="sk-... (lấy tại api.apiz.vn)"
              value={draft.apizApiKey || ''}
              onChange={(e) => setDraft({ ...draft, apizApiKey: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="key-gemini">
              <span>Google Gemini API Key</span>
              <span style={{ color: '#00d4c8' }}>Helium • 4 Neon • Omni 1.2 Flash</span>
            </label>
            <input
              id="key-gemini"
              type="password"
              className="input-box"
              placeholder="AIzaSy..."
              value={draft.geminiApiKey}
              onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="key-openai">
              <span>OpenAI API Key</span>
              <span style={{ color: '#00d4c8' }}>Đọc văn bản TTS HD & Dịch</span>
            </label>
            <input
              id="key-openai"
              type="password"
              className="input-box"
              placeholder="sk-..."
              value={draft.openaiApiKey}
              onChange={(e) => setDraft({ ...draft, openaiApiKey: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="key-eleven">
              <span>ElevenLabs API Key</span>
              <span style={{ color: '#00d4c8' }}>Giọng lồng tiếng đa ngôn ngữ tự nhiên</span>
            </label>
            <input
              id="key-eleven"
              type="password"
              className="input-box"
              placeholder="xi-..."
              value={draft.elevenLabsApiKey}
              onChange={(e) => setDraft({ ...draft, elevenLabsApiKey: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="key-fal">
              <span>Fal.ai API Key (Kling / Veo 3.1 / Wan 3.0 / FLUX)</span>
              <span style={{ color: '#f59e0b' }}>Khuyên dùng • 1 khóa đa mô hình</span>
            </label>
            <input
              id="key-fal"
              type="password"
              className="input-box"
              placeholder="fal_key_..."
              value={draft.falApiKey || ''}
              onChange={(e) => setDraft({ ...draft, falApiKey: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="key-runway">
              <span>Runway Gen-4 API Key</span>
              <span style={{ color: '#f59e0b' }}>Tạo Video AI Điện ảnh 4K</span>
            </label>
            <input
              id="key-runway"
              type="password"
              className="input-box"
              placeholder="rw-..."
              value={draft.runwayApiKey}
              onChange={(e) => setDraft({ ...draft, runwayApiKey: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="key-pexels">
              <span>Pexels Video API Key (Miễn phí)</span>
              <span style={{ color: '#00d4c8' }}>Kho Video HD MP4 thật</span>
            </label>
            <input
              id="key-pexels"
              type="password"
              className="input-box"
              placeholder="Miễn phí tại pexels.com/api..."
              value={draft.pexelsApiKey || ''}
              onChange={(e) => setDraft({ ...draft, pexelsApiKey: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="key-pixabay">
              <span>Pixabay Video API Key (Miễn phí)</span>
              <span style={{ color: '#00d4c8' }}>Kho Video CC0 MP4</span>
            </label>
            <input
              id="key-pixabay"
              type="password"
              className="input-box"
              placeholder="Miễn phí tại pixabay.com/api/docs..."
              value={draft.pixabayApiKey || ''}
              onChange={(e) => setDraft({ ...draft, pixabayApiKey: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="key-video-model">
              <span>Mô hình Video AI ưu tiên</span>
              <span style={{ color: '#00d4c8' }}>Tự nhận theo khóa</span>
            </label>
            <select
              id="key-video-model"
              className="select-box"
              value={draft.preferredVideoModel || 'fal-ai/kling-video/v2.6/pro/text-to-video'}
              onChange={(e) => setDraft({ ...draft, preferredVideoModel: e.target.value })}
            >
              <option value="fal-ai/kling-video/v2.6/pro/text-to-video">Kling 2.6 Pro (Chuyển động người siêu thật)</option>
              <option value="fal-ai/veo3.1">Google Veo 3.1 (Điện ảnh + Âm thanh gốc)</option>
              <option value="alibaba/wan-3.0/text-to-video">Wan 3.0 (Vật lý & Phong cảnh mượt)</option>
              <option value="minimax/h3-max/text-to-video">MiniMax H3 Max (Tốc độ cao, sắc nét)</option>
            </select>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn" onClick={onClose}>
            Hủy
          </button>
          <button id="btn-save-api-settings" className="btn btn-primary" onClick={handleSave}>
            <Check size={14} /> Lưu cài đặt
          </button>
        </div>
      </div>
    </div>
  );
};
