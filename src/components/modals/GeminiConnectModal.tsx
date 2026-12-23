import React, { useState } from 'react';
import {
  Sparkles,
  X,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Copy,
  ShieldCheck,
  AlertCircle,
  Video,
} from 'lucide-react';
import type { ApiSettings } from '../../types/editor';

interface GeminiConnectModalProps {
  settings: ApiSettings;
  onSave: (next: ApiSettings) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const GeminiConnectModal: React.FC<GeminiConnectModalProps> = ({
  settings,
  onSave,
  onClose,
  onNotify,
}) => {
  const [apiKey, setApiKey] = useState(settings.geminiApiKey || '');
  const [model, setModel] = useState(settings.preferredGeminiModel || 'gemini-helium');
  const [thinkingLevel, setThinkingLevel] = useState<
    'MINIMAL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH'
  >(settings.preferredGeminiThinkingLevel || 'HIGH');
  const [autoVeo, setAutoVeo] = useState(Boolean(settings.geminiAutoVeo));
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
    hasVeo?: boolean;
    hasImagen?: boolean;
  } | null>(null);

  const handleTestConnection = async () => {
    const cleanKey = apiKey.trim();
    if (!cleanKey) {
      setTestResult({ ok: false, message: 'Hãy dán khóa Gemini (AIzaSy...) vào ô bên trên trước.' });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const resp = await fetch('/api/gemini-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'ping', geminiApiKey: cleanKey }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        hasHelium?: boolean;
        hasNeon?: boolean;
        hasOmni?: boolean;
        hasVeo?: boolean;
        hasImagen?: boolean;
        availableModels?: string[];
        error?: string;
      };
      if (resp.ok && data.ok) {
        setTestResult({
          ok: true,
          hasVeo: data.hasVeo,
          hasImagen: data.hasImagen,
          message: `Kết nối thành công! Phát hiện ${data.availableModels?.length || 0} mô hình (${
            data.hasHelium ? 'Helium ✓' : 'Helium'
          } • ${data.hasNeon ? 'Neon ✓' : 'Neon'} • ${
            data.hasOmni ? 'Omni 1.2 Flash ✓' : data.hasVeo ? 'Veo ✓' : 'Cần Billing cho Video'
          } • ${data.hasImagen ? 'Imagen ✓' : 'Imagen'}).`,
        });
      } else {
        setTestResult({
          ok: false,
          message: data.error || 'Không xác thực được khóa Gemini. Vui lòng kiểm tra lại.',
        });
      }
    } catch {
      setTestResult({
        ok: false,
        message: 'Không kết nối được máy chủ kiểm tra — vẫn có thể lưu và thử trên Vercel.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    onSave({
      ...settings,
      geminiApiKey: apiKey.trim(),
      preferredGeminiModel: model,
      preferredGeminiThinkingLevel: thinkingLevel,
      geminiAutoVeo: autoVeo,
    });
    onNotify(
      apiKey.trim()
        ? `Đã kết nối Google Gemini (${model} • ${thinkingLevel})! Sẵn sàng tạo video hoàn chỉnh.`
        : 'Đã ngắt kết nối Gemini API Key.'
    );
    onClose();
  };

  const handleCopyWebPrompt = () => {
    const prompt =
      'Hãy đóng vai Đạo diễn phim AI chuyên nghiệp (sử dụng suy nghĩ sâu của Gemini Helium / Gemini 4 Neon). Dựa vào ý tưởng của tôi, viết kịch bản 6 phân cảnh bằng Tiếng Việt (gồm: tiêu đề cảnh, lời thoại nhân vật tự nhiên, cỡ cảnh DRONE/WS/MS/CU, ánh sáng, chuyển động máy quay) và prompt Tiếng Anh chuẩn Gemini Omni 1.2 Flash / Veo để tạo video chân thật có âm thanh gốc.';
    void navigator.clipboard?.writeText(prompt);
    onNotify('Đã sao chép Prompt Đạo diễn cho https://gemini.google.com/ !');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} color="#38bdf8" /> Liên kết Google Gemini (Helium • Neon • Omni 1.2)
          </h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose} aria-label="Đóng">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ gap: 12 }}>
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: 'linear-gradient(135deg, rgba(56,189,248,0.12), rgba(0,212,200,0.08))',
              border: '1px solid rgba(56,189,248,0.32)',
              fontSize: 12,
              lineHeight: 1.5,
              color: '#e0f2fe',
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={15} color="#38bdf8" /> Quy trình 1 chạm với Gemini thế hệ mới:
            </div>
            <div>
              <strong>1. Gemini Helium / 4 Neon</strong> suy nghĩ sâu mạch truyện & khóa ngoại hình nhân vật →{' '}
              <strong>2. Gemini Omni 1.2 Flash (15s + Âm thanh & Lip-Sync)</strong> hoặc <strong>Imagen</strong> →{' '}
              <strong>3. Lồng tiếng Việt + Phụ đề Karaoke + Nhạc nền</strong> tự động lên Timeline!
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary btn-sm"
              style={{ flex: 1, textDecoration: 'none', justifyContent: 'center' }}
            >
              <ExternalLink size={13} /> Lấy Key AI Studio (Miễn phí)
            </a>
            <a
              href="https://gemini.google.com/"
              target="_blank"
              rel="noreferrer"
              className="btn btn-amber btn-sm"
              style={{ textDecoration: 'none', justifyContent: 'center' }}
            >
              <ExternalLink size={13} /> Mở gemini.google.com
            </a>
            <button className="btn btn-sm" onClick={handleCopyWebPrompt} title="Copy prompt dùng trên https://gemini.google.com/">
              <Copy size={13} /> Copy Prompt
            </button>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="gemini-connect-key-input">
              <span>Dán Gemini API Key của bạn</span>
              <span style={{ color: '#00d4c8' }}>Chỉ lưu trên máy bạn</span>
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                id="gemini-connect-key-input"
                type="password"
                className="input-box"
                style={{ flex: 1 }}
                placeholder="AIzaSy..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <button
                id="btn-test-gemini"
                className="btn"
                disabled={testing}
                onClick={() => void handleTestConnection()}
              >
                {testing ? <Loader2 size={13} /> : <CheckCircle2 size={13} />}
                Kiểm tra
              </button>
            </div>
          </div>

          {testResult && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 7,
                padding: '8px 10px',
                borderRadius: 8,
                fontSize: 11.5,
                background: testResult.ok ? 'rgba(16,185,129,0.12)' : 'rgba(244,63,94,0.12)',
                border: `1px solid ${testResult.ok ? 'rgba(16,185,129,0.4)' : 'rgba(244,63,94,0.4)'}`,
                color: testResult.ok ? '#a7f3d0' : '#fecdd3',
              }}
            >
              {testResult.ok ? (
                <CheckCircle2 size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              ) : (
                <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              )}
              <span>{testResult.message}</span>
            </div>
          )}

          <div className="two-col" style={{ gap: 8 }}>
            <div className="field-group">
              <label className="field-label" htmlFor="gemini-model-select">
                Mô hình Gemini
              </label>
              <select
                id="gemini-model-select"
                className="select-box"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              >
                <option value="gemini-helium">Gemini Helium (Nhanh, Free $0 — Khuyên dùng)</option>
                <option value="gemini-4-neon">Gemini 4 Neon (Suy nghĩ đạo diễn sâu nhất)</option>
                <option value="gemini-4-carbon">Gemini 4 Carbon (Phân tích đa cảnh dài)</option>
                <option value="gemini-4-hydrogen">Gemini 4 Hydrogen</option>
                <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash-Lite</option>
                <option value="gemini-2.5-flash">Gemini 2.5 Flash (Legacy)</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="gemini-thinking-level">
                Mức suy nghĩ (Thinking)
              </label>
              <select
                id="gemini-thinking-level"
                className="select-box"
                value={thinkingLevel}
                onChange={(e) =>
                  setThinkingLevel(e.target.value as 'MINIMAL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH')
                }
              >
                <option value="HIGH">HIGH — Cân bằng đạo diễn (Mặc định)</option>
                <option value="XHIGH">XHIGH — Suy nghĩ sâu tối đa</option>
                <option value="MEDIUM">MEDIUM — Nhanh hơn</option>
                <option value="LOW">LOW — Tiết kiệm token</option>
                {model === 'gemini-helium' && <option value="MINIMAL">MINIMAL — Tức thì</option>}
              </select>
            </div>
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
              padding: '8px 10px',
              borderRadius: 8,
              background: '#0f131a',
              border: '1px solid rgba(255,255,255,0.08)',
              fontSize: 11.5,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={autoVeo}
              onChange={(e) => setAutoVeo(e.target.checked)}
              style={{ marginTop: 2 }}
            />
            <div>
              <div style={{ fontWeight: 700, color: '#fbbf24', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Video size={13} /> Tự động render Video MP4 bằng Gemini Omni 1.2 Flash / Veo
              </div>
              <div style={{ color: '#9ba4b5', fontSize: 10.5, marginTop: 2 }}>
                Tạo video 3–15s có <strong>âm thanh & nhép miệng gốc</strong> (khi tài khoản bật Billing). Nếu tắt, hệ thống tự động dùng ảnh thực tế <strong>Imagen</strong> + chuyển động 2.5D điện ảnh mượt mà!
              </div>
            </div>
          </label>

          <div style={{ fontSize: 10.5, color: '#656f82', lineHeight: 1.45 }}>
            Lưu ý bảo mật: Trình duyệt không được phép lấy trực tiếp cookie đăng nhập từ <code>gemini.google.com</code>. Bạn có thể dùng nút <strong>Mở gemini.google.com</strong> + <strong>Copy Prompt</strong> bên trên, hoặc dán khóa chính thức từ <strong>Google AI Studio</strong> để tự động hóa 100% trên cả Web, Android (<code>.apk</code>) và iOS (<code>.ipa</code>).
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn" onClick={onClose}>
            Đóng
          </button>
          <button id="btn-save-gemini-connect" className="btn btn-primary" onClick={handleSave}>
            <Sparkles size={14} /> Lưu & Kết nối Gemini
          </button>
        </div>
      </div>
    </div>
  );
};
