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
  const [model, setModel] = useState(settings.preferredGeminiModel || 'gemini-2.5-flash');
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
            data.hasImagen ? 'Imagen 3 ✓' : 'Imagen'
          } • ${data.hasVeo ? 'Veo Video ✓' : 'Cần bật Billing để dùng Veo'}).`,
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
      geminiAutoVeo: autoVeo,
    });
    onNotify(
      apiKey.trim()
        ? 'Đã kết nối Google Gemini! Sẵn sàng suy nghĩ & tạo video AI hoàn chỉnh.'
        : 'Đã ngắt kết nối Gemini API Key.'
    );
    onClose();
  };

  const handleCopyWebPrompt = () => {
    const prompt =
      'Hãy đóng vai Đạo diễn phim AI chuyên nghiệp. Dựa vào ý tưởng của tôi, viết kịch bản 6 phân cảnh bằng Tiếng Việt (gồm: tiêu đề cảnh, lời thoại nhân vật tự nhiên, cỡ cảnh DRONE/WS/MS/CU, ánh sáng, chuyển động máy quay) và prompt Tiếng Anh chuẩn Veo 3 để tạo video chân thật.';
    void navigator.clipboard?.writeText(prompt);
    onNotify('Đã sao chép Prompt Đạo diễn cho Gemini Web!');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} color="#38bdf8" /> Đăng nhập & Kết nối Google Gemini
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
              <ShieldCheck size={15} color="#38bdf8" /> Quy trình 1 chạm sau khi kết nối Gemini:
            </div>
            <div>
              <strong>1. Gemini Thinking</strong> tự suy nghĩ mạch truyện & khóa ngoại hình nhân vật →{' '}
              <strong>2. Imagen 3</strong> tạo khung hình chân thật →{' '}
              <strong>3. Veo (tùy chọn)</strong> tạo chuyển động MP4 thật →{' '}
              <strong>4. Lồng tiếng Việt + Phụ đề Karaoke + Nhạc nền</strong> tự động lên Timeline!
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
              style={{ flex: 1, textDecoration: 'none', justifyContent: 'center' }}
            >
              <ExternalLink size={14} /> 1. Đăng nhập Google AI Studio lấy Key (Miễn phí)
            </a>
            <button className="btn" onClick={handleCopyWebPrompt} title="Copy prompt dùng trên gemini.google.com">
              <Copy size={14} /> Copy Prompt Web
            </button>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="gemini-connect-key-input">
              <span>2. Dán Gemini API Key của bạn</span>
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

          <div className="field-group">
            <label className="field-label" htmlFor="gemini-model-select">
              Mô hình suy nghĩ (Gemini Thinking)
            </label>
            <select
              id="gemini-model-select"
              className="select-box"
              value={model}
              onChange={(e) => setModel(e.target.value)}
            >
              <option value="gemini-2.5-flash">Gemini 2.5 Flash Thinking (Nhanh, suy nghĩ sâu — Khuyên dùng)</option>
              <option value="gemini-2.5-pro">Gemini 2.5 Pro Thinking (Đạo diễn chuyên sâu nhất)</option>
              <option value="gemini-2.0-flash">Gemini 2.0 Flash (Ổn định, tương thích cao)</option>
              <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash-Lite (Dự án mới nhất)</option>
            </select>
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
                <Video size={13} /> Tự động render Video MP4 bằng Google Veo (nếu tài khoản bật Billing)
              </div>
              <div style={{ color: '#9ba4b5', fontSize: 10.5, marginTop: 2 }}>
                Nếu tắt hoặc chưa bật Billing cho Veo, hệ thống tự động dùng ảnh thực tế <strong>Imagen 3</strong> + chuyển động 2.5D điện ảnh mượt mà!
              </div>
            </div>
          </label>

          <div style={{ fontSize: 10.5, color: '#656f82', lineHeight: 1.45 }}>
            Lưu ý bảo mật: Trình duyệt không được phép lấy trực tiếp cookie đăng nhập từ <code>gemini.google.com</code>. Vì vậy kết nối chính thức qua <strong>Google AI Studio Key</strong> là cách an toàn & hoạt động đồng nhất trên cả Web, Android (<code>.apk</code>) và iOS (<code>.ipa</code>).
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
