import React, { useState } from 'react';
import { Languages, Loader2, Sparkles, Volume2 } from 'lucide-react';
import type { ApiSettings, MediaAsset, TimelineClip } from '../../types/editor';
import { SUPPORTED_LANGUAGES, translateText } from '../../utils/translateEngine';
import { generateSpeechAudio } from '../../utils/ttsEngine';
import { uid } from '../../utils/time';

interface TranslatePanelProps {
  clips: TimelineClip[];
  apiSettings: ApiSettings;
  onUpdateClip: (clipId: string, updater: (c: TimelineClip) => TimelineClip) => void;
  onVoiceAssetCreated: (
    asset: MediaAsset,
    startTime: number,
    meta?: { ttsText?: string; ttsLang?: string }
  ) => void;
  onNotify: (msg: string) => void;
}

export const TranslatePanel: React.FC<TranslatePanelProps> = ({
  clips,
  apiSettings,
  onUpdateClip,
  onVoiceAssetCreated,
  onNotify,
}) => {
  const [sourceLang, setSourceLang] = useState('vi');
  const [targetLang, setTargetLang] = useState('en');
  const [bilingual, setBilingual] = useState(false);
  const [autoDub, setAutoDub] = useState(true);
  const [working, setWorking] = useState(false);
  const [progress, setProgress] = useState(0);

  const subClips = clips
    .filter((c) => c.type === 'text' && c.textData?.text.trim())
    .sort((a, b) => a.startTime - b.startTime);

  const handleTranslateAll = async () => {
    if (subClips.length === 0) {
      onNotify('Chưa có phụ đề nào trên Timeline để dịch. Hãy thêm phụ đề ở tab Chữ & Sub trước!');
      return;
    }

    setWorking(true);
    setProgress(5);
    const targetObj = SUPPORTED_LANGUAGES.find((l) => l.code === targetLang) || SUPPORTED_LANGUAGES[1];

    try {
      for (let i = 0; i < subClips.length; i++) {
        const clip = subClips[i];
        const originalText = clip.textData!.translatedFrom || clip.textData!.text;
        const translated = await translateText(originalText, sourceLang, targetLang, apiSettings);

        const finalDisplay = bilingual ? `${originalText}\n${translated}` : translated;

        onUpdateClip(clip.id, (prev) => ({
          ...prev,
          name: `Sub (${targetLang.toUpperCase()}): ${translated.slice(0, 22)}`,
          textData: prev.textData
            ? {
                ...prev.textData,
                text: finalDisplay,
                translatedFrom: originalText,
                lang: targetLang,
              }
            : prev.textData,
        }));

        if (autoDub) {
          const tts = await generateSpeechAudio({
            text: translated,
            lang: targetObj.bcp47,
            rate: 1.0,
            pitch: 1.0,
            voicePreset: 'nova',
            apiSettings,
          });

          const asset: MediaAsset = {
            id: uid('dub'),
            name: `Lồng tiếng ${targetLang.toUpperCase()} #${i + 1}`,
            type: 'audio',
            url: tts.url,
            duration: Math.min(clip.duration + 0.4, tts.duration),
            waveform: tts.waveform,
            sourceTag: 'tts',
            createdAt: Date.now(),
          };

          onVoiceAssetCreated(asset, clip.startTime, {
            ttsText: translated,
            ttsLang: targetObj.bcp47,
          });
        }

        setProgress(Math.round(((i + 1) / subClips.length) * 100));
      }

      onNotify(
        autoDub
          ? `Đã dịch ${subClips.length} phụ đề sang ${targetObj.label} và tự động lồng tiếng!`
          : `Đã dịch xong ${subClips.length} phụ đề sang ${targetObj.label}!`
      );
    } catch {
      onNotify('Có lỗi trong quá trình dịch video');
    } finally {
      setWorking(false);
      setProgress(0);
    }
  };

  return (
    <>
      <div className="panel-card">
        <div className="panel-card-title">
          <span>Dịch Video & Phụ đề tự động</span>
          <Languages size={14} color="#00d4c8" />
        </div>

        <div className="two-col">
          <div className="field-group">
            <label className="field-label" htmlFor="trans-src-lang">Ngôn ngữ gốc</label>
            <select
              id="trans-src-lang"
              className="select-box"
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="trans-tgt-lang">Dịch sang</label>
            <select
              id="trans-tgt-lang"
              className="select-box"
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12,
            cursor: 'pointer',
            color: '#f3f5f8',
          }}
        >
          <input
            type="checkbox"
            checked={bilingual}
            onChange={(e) => setBilingual(e.target.checked)}
          />
          <span>Hiển thị phụ đề song ngữ (Gốc + Dịch)</span>
        </label>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12,
            cursor: 'pointer',
            color: '#f3f5f8',
          }}
        >
          <input
            type="checkbox"
            checked={autoDub}
            onChange={(e) => setAutoDub(e.target.checked)}
          />
          <span>Tự động tạo giọng đọc lồng tiếng (AI Dubbing)</span>
        </label>

        {working && (
          <div className="field-group">
            <div className="field-label">
              <span>Đang dịch & lồng tiếng...</span>
              <span className="field-value">{progress}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <button
          id="translate-all-video-btn"
          className="btn btn-primary btn-full"
          style={{ padding: '10px 12px' }}
          disabled={working}
          onClick={handleTranslateAll}
        >
          {working ? (
            <>
              <Loader2 size={14} /> Đang xử lý ({progress}%)
            </>
          ) : autoDub ? (
            <>
              <Volume2 size={14} /> Dịch & Lồng tiếng toàn bộ ({subClips.length} sub)
            </>
          ) : (
            <>
              <Sparkles size={14} /> Dịch toàn bộ phụ đề ({subClips.length} sub)
            </>
          )}
        </button>
      </div>

      <div className="panel-card">
        <div className="panel-card-title">
          <span>Phụ đề sẽ được dịch ({subClips.length})</span>
        </div>
        {subClips.length === 0 ? (
          <div style={{ fontSize: 11.5, color: '#656f82' }}>
            Chưa có phụ đề nào. Thêm phụ đề trong mục <strong>Chữ & Sub</strong> để dịch.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {subClips.map((c, idx) => (
              <div key={c.id} className="sub-row">
                <div className="sub-row-meta">
                  <span>#{idx + 1}</span>
                  <span>{c.textData?.lang?.toUpperCase() || sourceLang.toUpperCase()}</span>
                </div>
                <div style={{ fontSize: 12, whiteSpace: 'pre-wrap' }}>{c.textData?.text}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};
