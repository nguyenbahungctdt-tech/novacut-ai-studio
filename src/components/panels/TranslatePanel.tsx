import React, { useState } from 'react';
import { Languages, Loader2, Sparkles, Volume2, Link2, Video, Play } from 'lucide-react';
import type { ApiSettings, MediaAsset, TimelineClip } from '../../types/editor';
import { SUPPORTED_LANGUAGES, translateText } from '../../utils/translateEngine';
import { generateSpeechAudio, speakBrowserPreview } from '../../utils/ttsEngine';
import { getVoiceById, VOICE_CAST } from '../../utils/voiceCast';
import { processUrlTranslateAndDub, type UrlVideoDubResult } from '../../utils/urlVideoDubber';
import { uid } from '../../utils/time';

interface TranslatePanelProps {
  clips: TimelineClip[];
  apiSettings: ApiSettings;
  onUpdateClip: (clipId: string, updater: (c: TimelineClip) => TimelineClip) => void;
  onVoiceAssetCreated: (
    asset: MediaAsset,
    startTime: number,
    meta?: {
      ttsText?: string;
      ttsLang?: string;
      ttsVoiceId?: string;
      ttsPitch?: number;
      ttsRate?: number;
      speakerName?: string;
      isRealAudioSpeech?: boolean;
    }
  ) => void;
  onUrlVideoDubbed: (
    result: UrlVideoDubResult,
    options: { muteOriginalVideo: boolean; targetLang: string }
  ) => void;
  onNotify: (msg: string) => void;
}

export const TranslatePanel: React.FC<TranslatePanelProps> = ({
  clips,
  apiSettings,
  onUpdateClip,
  onVoiceAssetCreated,
  onUrlVideoDubbed,
  onNotify,
}) => {
  const [subMode, setSubMode] = useState<'url-dub' | 'timeline'>('url-dub');

  // Shared language & dubbing voice settings
  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState('vi');
  const [voiceId, setVoiceId] = useState('mc-nu-nam'); // Thảo Vy (Tiếng Việt tự nhiên)
  const [bilingual, setBilingual] = useState(false);
  const [autoDub, setAutoDub] = useState(true);
  const [muteOriginal, setMuteOriginal] = useState(true);

  // URL / YouTube Dubbing state
  const [videoUrl, setVideoUrl] = useState('');
  const [customTranscript, setCustomTranscript] = useState('');

  const [working, setWorking] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');

  const subClips = clips
    .filter((c) => c.type === 'text' && c.textData?.text.trim())
    .sort((a, b) => a.startTime - b.startTime);

  const selectedVoice = getVoiceById(voiceId);

  const handleDubFromUrl = async () => {
    if (!videoUrl.trim()) {
      onNotify('Hãy dán link YouTube hoặc link video (.mp4 / .webm) vào ô trên!');
      return;
    }
    setWorking(true);
    setProgress(5);
    setStatusMsg('Đang đọc liên kết & trích xuất phụ đề YouTube...');
    const targetObj =
      SUPPORTED_LANGUAGES.find((l) => l.code === targetLang) || SUPPORTED_LANGUAGES[0];

    try {
      const result = await processUrlTranslateAndDub({
        url: videoUrl.trim(),
        sourceLang,
        targetLang,
        targetBcp47: targetObj.bcp47,
        voiceId,
        bilingual,
        customTranscript,
        apiSettings,
        onProgress: (p, msg) => {
          setProgress(p);
          setStatusMsg(msg);
        },
      });

      onUrlVideoDubbed(result, {
        muteOriginalVideo: muteOriginal,
        targetLang,
      });

      onNotify(
        `Đã dịch & lồng tiếng ${result.cues.length} đoạn sang ${targetObj.label} bằng giọng ${selectedVoice.name}!`
      );
    } catch {
      onNotify('Không thể xử lý liên kết video. Hãy kiểm tra lại URL.');
    } finally {
      setWorking(false);
      setProgress(0);
      setStatusMsg('');
    }
  };

  const handleTranslateTimeline = async () => {
    if (subClips.length === 0) {
      onNotify('Chưa có phụ đề nào trên Timeline để dịch. Hãy thêm phụ đề ở tab Chữ & Sub trước!');
      return;
    }

    setWorking(true);
    setProgress(5);
    const targetObj =
      SUPPORTED_LANGUAGES.find((l) => l.code === targetLang) || SUPPORTED_LANGUAGES[0];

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
            rate: selectedVoice.rate,
            pitch: selectedVoice.pitch,
            voiceId: selectedVoice.id,
            apiSettings,
            previewImmediately: false,
          });

          const asset: MediaAsset = {
            id: uid('dub'),
            name: `Lồng tiếng ${selectedVoice.name} #${i + 1}`,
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
            ttsVoiceId: selectedVoice.id,
            ttsPitch: selectedVoice.pitch,
            ttsRate: selectedVoice.rate,
            speakerName: selectedVoice.name,
            isRealAudioSpeech: tts.isRealAudioSpeech,
          });
        }

        setProgress(Math.round(((i + 1) / subClips.length) * 100));
      }

      onNotify(
        autoDub
          ? `Đã dịch ${subClips.length} phụ đề sang ${targetObj.label} và lồng tiếng giọng ${selectedVoice.name}!`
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
      <div style={{ display: 'flex', gap: 5 }}>
        <button
          id="trans-tab-url"
          className={`btn btn-sm ${subMode === 'url-dub' ? 'btn-amber' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setSubMode('url-dub')}
        >
          <Video size={13} /> Link YouTube / Video
        </button>
        <button
          id="trans-tab-timeline"
          className={`btn btn-sm ${subMode === 'timeline' ? 'btn-primary' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setSubMode('timeline')}
        >
          <Languages size={13} /> Sub trên Timeline
        </button>
      </div>

      {/* Shared Language & Voice Actor Picker */}
      <div className="panel-card">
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
            <label className="field-label" htmlFor="trans-tgt-lang">Dịch & Lồng tiếng ra</label>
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

        <div className="field-group">
          <label className="field-label" htmlFor="trans-voice-select">
            <span>Chọn giọng lồng tiếng AI</span>
            <button
              className="btn btn-sm btn-ghost"
              style={{ padding: '1px 5px', fontSize: 10, color: '#00d4c8' }}
              onClick={() =>
                speakBrowserPreview(
                  selectedVoice.sampleLine,
                  selectedVoice.lang,
                  selectedVoice.rate,
                  selectedVoice.pitch,
                  selectedVoice.id
                )
              }
            >
              <Play size={10} /> Nghe thử
            </button>
          </label>
          <select
            id="trans-voice-select"
            className="select-box"
            value={voiceId}
            onChange={(e) => setVoiceId(e.target.value)}
          >
            {VOICE_CAST.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} — {v.role} ({v.region})
              </option>
            ))}
          </select>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={bilingual}
            onChange={(e) => setBilingual(e.target.checked)}
          />
          <span>Hiển thị phụ đề song ngữ (Gốc + Tiếng Việt)</span>
        </label>
      </div>

      {subMode === 'url-dub' ? (
        <div className="panel-card">
          <div className="panel-card-title">
            <span>Dán Link YouTube / Link Video bất kỳ</span>
            <Link2 size={13} color="#f59e0b" />
          </div>

          <input
            id="youtube-video-url-input"
            className="input-box"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... hoặc https://.../video.mp4"
          />

          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className="btn btn-sm btn-ghost"
              style={{ fontSize: 10, border: '1px solid rgba(255,255,255,0.08)' }}
              onClick={() => setVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')}
            >
              Thử Link YouTube mẫu
            </button>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="url-transcript-box">
              <span>Lời thoại / Phụ đề gốc (tùy chọn — bỏ trống AI tự nhận)</span>
            </label>
            <textarea
              id="url-transcript-box"
              className="textarea-box"
              style={{ minHeight: 62 }}
              value={customTranscript}
              onChange={(e) => setCustomTranscript(e.target.value)}
              placeholder="Dán phụ đề .SRT hoặc lời thoại gốc của video YouTube (nếu có) để dịch sát từng giây..."
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={muteOriginal}
              onChange={(e) => setMuteOriginal(e.target.checked)}
            />
            <span>Tắt tiếng gốc & Thay toàn bộ bằng lồng tiếng Tiếng Việt</span>
          </label>

          {working && (
            <div className="field-group">
              <div className="field-label">
                <span>{statusMsg || 'Đang dịch & lồng tiếng...'}</span>
                <span className="field-value">{progress}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <button
            id="btn-dub-youtube-url"
            className="btn btn-amber btn-full"
            style={{ padding: '10px 12px' }}
            disabled={working}
            onClick={handleDubFromUrl}
          >
            {working ? (
              <>
                <Loader2 size={14} /> Đang xử lý ({progress}%)
              </>
            ) : (
              <>
                <Volume2 size={14} /> Dịch Sub & Lồng Tiếng Việt Toàn Bộ
              </>
            )}
          </button>
        </div>
      ) : (
        <>
          <div className="panel-card">
            <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={autoDub}
                onChange={(e) => setAutoDub(e.target.checked)}
              />
              <span>Tự động tạo giọng lồng tiếng ({selectedVoice.name})</span>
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
              onClick={handleTranslateTimeline}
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
              <span>Phụ đề trên Timeline ({subClips.length})</span>
            </div>
            {subClips.length === 0 ? (
              <div style={{ fontSize: 11.5, color: '#656f82' }}>
                Chưa có phụ đề nào. Thêm phụ đề trong mục <strong>Chữ & Sub</strong>.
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
      )}
    </>
  );
};
