import React, { useRef, useState } from 'react';
import { Mic, Square, Volume2, Loader2, Play, Sparkles } from 'lucide-react';
import type { ApiSettings, MediaAsset } from '../../types/editor';
import { SUPPORTED_LANGUAGES } from '../../utils/translateEngine';
import { generateSpeechAudio, speakBrowserPreview } from '../../utils/ttsEngine';
import { extractWaveformFromBlob } from '../../utils/audioSynth';
import { uid } from '../../utils/time';

interface VoiceTtsPanelProps {
  apiSettings: ApiSettings;
  currentTime: number;
  onVoiceAssetCreated: (
    asset: MediaAsset,
    startTime: number,
    meta?: { ttsText?: string; ttsLang?: string }
  ) => void;
  onStartPlaybackForDubbing: () => void;
  onPausePlayback: () => void;
  onNotify: (msg: string) => void;
}

export const VoiceTtsPanel: React.FC<VoiceTtsPanelProps> = ({
  apiSettings,
  currentTime,
  onVoiceAssetCreated,
  onStartPlaybackForDubbing,
  onPausePlayback,
  onNotify,
}) => {
  const [text, setText] = useState(
    'Chào mừng các bạn đến với Dakken AI Studio. Hôm nay chúng ta sẽ cùng khám phá hành trình du lịch tuyệt đẹp!'
  );
  const [lang, setLang] = useState('vi-VN');
  const [voicePreset, setVoicePreset] = useState<'nova' | 'alloy' | 'echo' | 'shimmer'>('nova');
  const [rate, setRate] = useState(1.0);
  const [pitch, setPitch] = useState(1.0);
  const [generating, setGenerating] = useState(false);

  // Live microphone dubbing state
  const [isRecording, setIsRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recStartTimelineRef = useRef<number>(0);
  const recTimerRef = useRef<number | null>(null);

  const handleGenerateTts = async () => {
    if (!text.trim()) {
      onNotify('Vui lòng nhập nội dung cần đọc');
      return;
    }
    setGenerating(true);
    try {
      const res = await generateSpeechAudio({
        text: text.trim(),
        lang,
        rate,
        pitch,
        voicePreset,
        apiSettings,
      });

      const asset: MediaAsset = {
        id: uid('tts'),
        name: `TTS: ${text.trim().slice(0, 24)}`,
        type: 'audio',
        url: res.url,
        duration: res.duration,
        waveform: res.waveform,
        sourceTag: 'tts',
        createdAt: Date.now(),
      };

      onVoiceAssetCreated(asset, currentTime, {
        ttsText: text.trim(),
        ttsLang: lang,
      });

      onNotify(
        res.engineUsed === 'browser-speech'
          ? 'Đã tạo giọng đọc AI và thêm vào track Lồng tiếng!'
          : `Đã tạo giọng đọc (${res.engineUsed.toUpperCase()}) chất lượng cao!`
      );
    } catch {
      onNotify('Có lỗi khi tạo giọng đọc TTS');
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleMicDubbing = async () => {
    if (isRecording) {
      recorderRef.current?.stop();
      setIsRecording(false);
      onPausePlayback();
      if (recTimerRef.current) {
        window.clearInterval(recTimerRef.current);
        recTimerRef.current = null;
      }
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream);
      recStartTimelineRef.current = currentTime;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const { waveform, duration } = await extractWaveformFromBlob(blob, 44);
        const asset: MediaAsset = {
          id: uid('mic'),
          name: `Thu âm lồng tiếng ${new Date().toLocaleTimeString('vi-VN')}`,
          type: 'audio',
          url: URL.createObjectURL(blob),
          duration: Math.max(0.5, duration),
          waveform,
          sourceTag: 'recording',
          createdAt: Date.now(),
        };
        onVoiceAssetCreated(asset, recStartTimelineRef.current);
        onNotify('Đã lưu bản thu lồng tiếng vào Timeline!');
      };

      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecSeconds(0);
      onStartPlaybackForDubbing();

      recTimerRef.current = window.setInterval(() => {
        setRecSeconds((prev) => prev + 1);
      }, 1000);
      onNotify('Đang thu âm lồng tiếng đồng bộ cùng video...');
    } catch {
      onNotify('Không thể truy cập Micro. Hãy cấp quyền Micro trong trình duyệt!');
    }
  };

  return (
    <>
      <div className="panel-card">
        <div className="panel-card-title">
          <span>Đọc văn bản AI (Text-to-Speech)</span>
          <Sparkles size={13} color="#00d4c8" />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="tts-text-input">Nội dung lời thoại</label>
          <textarea
            id="tts-text-input"
            className="textarea-box"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Nhập đoạn văn bản bạn muốn AI đọc lồng tiếng..."
          />
        </div>

        <div className="two-col">
          <div className="field-group">
            <label className="field-label" htmlFor="tts-lang-select">Ngôn ngữ</label>
            <select
              id="tts-lang-select"
              className="select-box"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.bcp47} value={l.bcp47}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="tts-voice-select">Giọng đọc</label>
            <select
              id="tts-voice-select"
              className="select-box"
              value={voicePreset}
              onChange={(e) => setVoicePreset(e.target.value as 'nova' | 'alloy' | 'echo' | 'shimmer')}
            >
              <option value="nova">Nova (Nữ tự nhiên)</option>
              <option value="alloy">Alloy (Trung tính)</option>
              <option value="echo">Echo (Nam trầm ấm)</option>
              <option value="shimmer">Shimmer (Nữ truyền cảm)</option>
            </select>
          </div>
        </div>

        <div className="field-group">
          <div className="field-label">
            <span>Tốc độ đọc</span>
            <span className="field-value">{rate.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={0.65}
            max={1.6}
            step={0.05}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="range-slider"
          />
        </div>

        <div className="field-group">
          <div className="field-label">
            <span>Cao độ giọng (Pitch)</span>
            <span className="field-value">{pitch.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.7}
            max={1.4}
            step={0.05}
            value={pitch}
            onChange={(e) => setPitch(Number(e.target.value))}
            className="range-slider"
          />
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            className="btn btn-sm"
            onClick={() => speakBrowserPreview(text, lang, rate, pitch)}
          >
            <Play size={12} /> Nghe thử
          </button>
          <button
            id="tts-generate-btn"
            className="btn btn-primary btn-sm"
            style={{ flex: 1 }}
            disabled={generating}
            onClick={handleGenerateTts}
          >
            {generating ? <Loader2 size={13} /> : <Volume2 size={13} />}
            {generating ? 'Đang tạo...' : 'Tạo giọng & Chèn Timeline'}
          </button>
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-card-title">
          <span>Thu âm Lồng tiếng trực tiếp</span>
          {isRecording && <span className="status-pill recording">REC {recSeconds}s</span>}
        </div>
        <div style={{ fontSize: 11.5, color: '#9ba4b5' }}>
          Video sẽ tự động phát từ vị trí con trỏ hiện tại trong khi bạn thu giọng qua Micro, sau đó tự chèn khớp thời gian vào track Lồng tiếng.
        </div>
        <button
          id="mic-dubbing-btn"
          className={`btn btn-full ${isRecording ? 'btn-danger' : 'btn-amber'}`}
          style={{ padding: '9px 12px' }}
          onClick={handleToggleMicDubbing}
        >
          {isRecording ? (
            <>
              <Square size={14} /> Dừng thu âm ({recSeconds}s)
            </>
          ) : (
            <>
              <Mic size={14} /> Bắt đầu thu âm lồng tiếng
            </>
          )}
        </button>
      </div>
    </>
  );
};
