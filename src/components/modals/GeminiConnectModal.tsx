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
  Globe,
  Coins,
} from 'lucide-react';
import type { ApiGateway, ApiSettings } from '../../types/editor';
import {
  APIZ_IMAGE_MODELS,
  APIZ_SCRIPT_MODELS,
  APIZ_VIDEO_MODELS,
} from '../../utils/directorPresets';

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
  const [gateway, setGateway] = useState<ApiGateway>(
    settings.preferredGateway || (settings.apizApiKey?.trim() ? 'apiz' : 'gemini')
  );
  const [apiKey, setApiKey] = useState(settings.geminiApiKey || '');
  const [apizKey, setApizKey] = useState(settings.apizApiKey || '');
  const [customBaseUrl, setCustomBaseUrl] = useState(settings.customApiBaseUrl || '');
  const [customKey, setCustomKey] = useState(settings.customApiKey || '');

  const [apizScriptModel, setApizScriptModel] = useState(
    settings.preferredApizScriptModel || 'gemini-4-neon'
  );
  const [apizImageModel, setApizImageModel] = useState(
    settings.preferredApizImageModel || 'gpt-image-2.6-sunburst'
  );
  const [apizVideoModel, setApizVideoModel] = useState(
    settings.preferredApizVideoModel || 'gemini-omni-1.2-flash'
  );

  const [model, setModel] = useState(settings.preferredGeminiModel || 'gemini-helium');
  const [thinkingLevel, setThinkingLevel] = useState<
    'MINIMAL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH'
  >(settings.preferredGeminiThinkingLevel || 'HIGH');
  const [autoVeo, setAutoVeo] = useState(Boolean(settings.geminiAutoVeo));

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const activeTab: 'apiz' | 'gemini' | 'custom' =
    gateway === 'apiz' ? 'apiz' : gateway === 'custom' ? 'custom' : 'gemini';

  const handleTestConnection = async () => {
    const keyToCheck =
      activeTab === 'apiz'
        ? apizKey.trim()
        : activeTab === 'custom'
        ? customKey.trim()
        : apiKey.trim();

    if (!keyToCheck) {
      setTestResult({
        ok: false,
        message:
          activeTab === 'apiz'
            ? 'Hãy dán khóa APIZ (VNĐ / VietQR) vào ô bên trên trước.'
            : activeTab === 'custom'
            ? 'Hãy nhập Base URL và API Key trước khi kiểm tra.'
            : 'Hãy dán khóa Gemini (AIzaSy...) vào ô bên trên trước.',
      });
      return;
    }

    setTesting(true);
    setTestResult(null);
    try {
      const resp = await fetch('/api/gemini-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ping',
          gateway: activeTab,
          apizApiKey: apizKey.trim(),
          customApiBaseUrl: customBaseUrl.trim(),
          customApiKey: customKey.trim(),
          geminiApiKey: apiKey.trim(),
        }),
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
          message: `Kết nối ${activeTab.toUpperCase()} thành công! Phát hiện ${
            data.availableModels?.length || 0
          } mô hình (${data.hasHelium ? 'Helium ✓ • ' : ''}${data.hasNeon ? 'Neon ✓ • ' : ''}${
            data.hasOmni || data.hasVeo ? 'Video AI ✓ • ' : 'Video: kiểm tra hạn mức • '
          }${data.hasImagen ? 'Tạo ảnh ✓' : 'Ảnh'}).`,
        });
      } else {
        setTestResult({
          ok: false,
          message: data.error || 'Không xác thực được khóa API. Vui lòng kiểm tra lại.',
        });
      }
    } catch {
      setTestResult({
        ok: false,
        message: 'Không kết nối được máy chủ kiểm tra — vẫn có thể lưu và dùng trên Vercel.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    onSave({
      ...settings,
      preferredGateway: activeTab,
      apizApiKey: apizKey.trim(),
      customApiBaseUrl: customBaseUrl.trim(),
      customApiKey: customKey.trim(),
      preferredApizScriptModel: apizScriptModel,
      preferredApizImageModel: apizImageModel,
      preferredApizVideoModel: apizVideoModel,
      geminiApiKey: apiKey.trim(),
      preferredGeminiModel: model,
      preferredGeminiThinkingLevel: thinkingLevel,
      geminiAutoVeo: autoVeo,
    });
    const label =
      activeTab === 'apiz' && apizKey.trim()
        ? `APIZ VNĐ (${apizVideoModel})`
        : activeTab === 'custom' && customKey.trim()
        ? `Cổng tùy chỉnh`
        : apiKey.trim()
        ? `Google Gemini (${model} • ${thinkingLevel})`
        : 'Chế độ Miễn phí (Stock + Hoạt cảnh sống)';
    onNotify(`Đã lưu kết nối AI: ${label}`);
    onClose();
  };

  const handleCopyWebPrompt = () => {
    const prompt =
      'Hãy đóng vai Đạo diễn Điện ảnh AI chuyên nghiệp. Dựa vào ý tưởng của tôi, viết kịch bản 6 phân cảnh bằng Tiếng Việt (gồm: tiêu đề cảnh, lời thoại nhân vật tự nhiên, hành động cụ thể, cỡ cảnh DRONE/WS/MS/CU, ánh sáng, chuyển động máy quay) kèm Character Sheet đồng nhất và prompt Tiếng Anh chuẩn Gemini Omni 1.2 Flash / Veo / Kling.';
    void navigator.clipboard?.writeText(prompt);
    onNotify('Đã sao chép Prompt Đạo diễn cho Gemini / ChatGPT!');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 600 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} color="#38bdf8" /> Kết nối AI Tạo Video (Đa cổng • Hỗ trợ VNĐ)
          </h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose} aria-label="Đóng">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ gap: 11 }}>
          {/* 3-Tab Gateway Switcher inspired by HAIPT AI STUDIO */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
            <button
              id="gw-tab-apiz"
              className={`btn btn-sm ${activeTab === 'apiz' ? 'btn-amber' : ''}`}
              style={{ justifyContent: 'center', fontSize: 11 }}
              onClick={() => {
                setGateway('apiz');
                setTestResult(null);
              }}
            >
              <Coins size={13} /> APIZ (VNĐ / VietQR)
            </button>
            <button
              id="gw-tab-gemini"
              className={`btn btn-sm ${activeTab === 'gemini' ? 'btn-primary' : ''}`}
              style={{ justifyContent: 'center', fontSize: 11 }}
              onClick={() => {
                setGateway('gemini');
                setTestResult(null);
              }}
            >
              <Sparkles size={13} /> Google Gemini
            </button>
            <button
              id="gw-tab-custom"
              className={`btn btn-sm ${activeTab === 'custom' ? 'btn-primary' : ''}`}
              style={{ justifyContent: 'center', fontSize: 11 }}
              onClick={() => {
                setGateway('custom');
                setTestResult(null);
              }}
            >
              <Globe size={13} /> Cổng tùy chỉnh
            </button>
          </div>

          {/* Direct Web Bridge Bar: Gemini & ChatGPT */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <a
              href="https://gemini.google.com/"
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm"
              style={{ flex: 1, textDecoration: 'none', justifyContent: 'center', borderColor: 'rgba(56,189,248,0.4)' }}
            >
              <ExternalLink size={12} /> Mở gemini.google.com
            </a>
            <a
              href="https://chatgpt.com/"
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm"
              style={{ flex: 1, textDecoration: 'none', justifyContent: 'center' }}
            >
              <ExternalLink size={12} /> Mở chatgpt.com
            </a>
            <button className="btn btn-sm" onClick={handleCopyWebPrompt}>
              <Copy size={12} /> Copy Prompt
            </button>
          </div>

          {activeTab === 'apiz' && (
            <>
              <div
                style={{
                  padding: '9px 11px',
                  borderRadius: 9,
                  background: 'rgba(245,158,11,0.1)',
                  border: '1px solid rgba(245,158,11,0.34)',
                  fontSize: 11.5,
                  lineHeight: 1.48,
                  color: '#fef3c7',
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Coins size={14} color="#fbbf24" /> 1 khóa duy nhất trả bằng VNĐ (VietQR) — không cần thẻ Visa:
                </div>
                <div>
                  Chọn riêng model viết kịch bản, tạo ảnh nhân vật (từ <strong>60đ/ảnh</strong>) và tạo video AI thật (<strong>Gemini Omni 1.2 Flash 600đ/s</strong>, <strong>MiniMax H3 1.000đ/s</strong>, <strong>Wan 3.0</strong>).{' '}
                  <a
                    href="https://api.apiz.vn"
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: '#38bdf8', textDecoration: 'underline' }}
                  >
                    Lấy khóa tại api.apiz.vn ↗
                  </a>
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="apiz-key-input">
                  <span>Khóa APIZ của bạn</span>
                  <span style={{ color: '#00d4c8' }}>Chỉ lưu trên máy bạn</span>
                </label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    id="apiz-key-input"
                    type="password"
                    className="input-box"
                    style={{ flex: 1 }}
                    placeholder="sk-..."
                    value={apizKey}
                    onChange={(e) => setApizKey(e.target.value)}
                  />
                  <button
                    id="btn-test-apiz"
                    className="btn"
                    disabled={testing}
                    onClick={() => void handleTestConnection()}
                  >
                    {testing ? <Loader2 size={13} /> : <CheckCircle2 size={13} />} Kiểm tra
                  </button>
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="apiz-video-select">
                  Model Tạo Video AI (MP4 thật)
                </label>
                <select
                  id="apiz-video-select"
                  className="select-box"
                  value={apizVideoModel}
                  onChange={(e) => setApizVideoModel(e.target.value)}
                >
                  {APIZ_VIDEO_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="two-col" style={{ gap: 8 }}>
                <div className="field-group">
                  <label className="field-label" htmlFor="apiz-image-select">
                    Model Tạo Ảnh Keyframe
                  </label>
                  <select
                    id="apiz-image-select"
                    className="select-box"
                    value={apizImageModel}
                    onChange={(e) => setApizImageModel(e.target.value)}
                  >
                    {APIZ_IMAGE_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="apiz-script-select">
                    Model Biên Kịch / Thinking
                  </label>
                  <select
                    id="apiz-script-select"
                    className="select-box"
                    value={apizScriptModel}
                    onChange={(e) => setApizScriptModel(e.target.value)}
                  >
                    {APIZ_SCRIPT_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {activeTab === 'gemini' && (
            <>
              <div
                style={{
                  padding: '9px 11px',
                  borderRadius: 9,
                  background: 'rgba(56,189,248,0.1)',
                  border: '1px solid rgba(56,189,248,0.32)',
                  fontSize: 11.5,
                  lineHeight: 1.48,
                  color: '#e0f2fe',
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheck size={14} color="#38bdf8" /> Google Gemini chính hãng (Helium • 4 Neon • Omni 1.2 Flash):
                </div>
                <div>
                  Miễn phí tầng viết kịch bản trên AI Studio.{' '}
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: '#7dd3fc', textDecoration: 'underline' }}
                  >
                    Lấy Gemini Key miễn phí ↗
                  </a>
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="gemini-connect-key-input">
                  <span>Gemini API Key</span>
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
                    {testing ? <Loader2 size={13} /> : <CheckCircle2 size={13} />} Kiểm tra
                  </button>
                </div>
              </div>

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
                    <option value="gemini-helium">Gemini Helium (Nhanh, Free $0)</option>
                    <option value="gemini-4-neon">Gemini 4 Neon (Suy nghĩ sâu nhất)</option>
                    <option value="gemini-4-carbon">Gemini 4 Carbon (Đa cảnh dài)</option>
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
                    <option value="HIGH">HIGH — Đạo diễn cân bằng</option>
                    <option value="XHIGH">XHIGH — Suy nghĩ tối đa</option>
                    <option value="MEDIUM">MEDIUM — Nhanh hơn</option>
                    <option value="LOW">LOW — Tiết kiệm token</option>
                    {model === 'gemini-helium' && <option value="MINIMAL">MINIMAL — Tức thì</option>}
                  </select>
                </div>
              </div>
            </>
          )}

          {activeTab === 'custom' && (
            <>
              <div className="field-group">
                <label className="field-label" htmlFor="custom-base-url">
                  Base URL (Chuẩn OpenAI `/v1`)
                </label>
                <input
                  id="custom-base-url"
                  className="input-box"
                  placeholder="https://api.your-gateway.com"
                  value={customBaseUrl}
                  onChange={(e) => setCustomBaseUrl(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="custom-api-key">
                  API Key cổng tùy chỉnh
                </label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    id="custom-api-key"
                    type="password"
                    className="input-box"
                    style={{ flex: 1 }}
                    placeholder="sk-..."
                    value={customKey}
                    onChange={(e) => setCustomKey(e.target.value)}
                  />
                  <button
                    id="btn-test-custom"
                    className="btn"
                    disabled={testing}
                    onClick={() => void handleTestConnection()}
                  >
                    {testing ? <Loader2 size={13} /> : <CheckCircle2 size={13} />} Kiểm tra
                  </button>
                </div>
              </div>
            </>
          )}

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 11.5,
              padding: '8px 10px',
              borderRadius: 8,
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={autoVeo}
              onChange={(e) => setAutoVeo(e.target.checked)}
            />
            <span>
              <Video size={12} style={{ verticalAlign: 'middle', marginRight: 4, color: '#f59e0b' }} />
              Tự động render Video AI MP4 khi bấm <strong>Chạy API 1 chạm</strong> (tự chuyển về Stock/Hoạt cảnh nếu hết hạn mức)
            </span>
          </label>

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
        </div>

        <div className="modal-footer">
          <button className="btn" onClick={onClose}>
            Đóng
          </button>
          <button id="btn-save-gemini-connect" className="btn btn-primary" onClick={handleSave}>
            <CheckCircle2 size={14} /> Lưu cấu hình AI
          </button>
        </div>
      </div>
    </div>
  );
};
