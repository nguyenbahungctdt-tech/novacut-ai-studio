import React, { useRef, useState } from 'react';
import { Mic, Square, Volume2, Loader2, Play, Sparkles, Users } from 'lucide-react';
import type { ApiSettings, MediaAsset } from '../../types/editor';
import { generateSpeechAudio, speakBrowserPreview } from '../../utils/ttsEngine';
import {
  EMOTION_MODIFIERS,
  getVoiceById,
  VOICE_CAST,
  type VoiceEmotion,
} from '../../utils/voiceCast';
import { extractWaveformFromBlob } from '../../utils/audioSynth';
import { uid } from '../../utils/time';

interface VoiceTtsPanelProps {
  apiSettings: ApiSettings;
  currentTime: number;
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
  const [selectedVoiceId, setSelectedVoiceId] = useState(VOICE_CAST[0].id);
  const [emotion, setEmotion] = useState<VoiceEmotion>('natural');
  const [text, setText] = useState(
    'Chào mừng các bạn đến với Dakken AI Studio. Hôm nay chúng ta sẽ cùng khám phá hành trình du lịch tuyệt đẹp!'
  );
  const [rate, setRate] = useState(1.0);
  const [pitch, setPitch] = useState(1.0);
  const [generating, setGenerating] = useState(false);

  // Live microphone dubbing state
  const [isRecording, setIsRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recStartTimelineRef = useRef<number>(0);
  const recTimerRef = useRef<number | null>(null);

  const activeChar = getVoiceById(selectedVoiceId);

  const handleSelectVoice = (id: string) => {
    const ch = getVoiceById(id);
    setSelectedVoiceId(id);
    setRate(ch.rate);
    setPitch(ch.pitch);
  };

  const handleGenerateTts = async () => {
    if (!text.trim()) {
      onNotify('Vui lòng nhập nội dung cần đọc');
      return;
    }
    setGenerating(true);
    try {
      const res = await generateSpeechAudio({
        text: text.trim(),
        lang: activeChar.lang,
        rate,
        pitch,
        voiceId: activeChar.id,
        emotion,
        apiSettings,
      });

      const asset: MediaAsset = {
        id: uid('tts'),
        name: `${activeChar.name}: ${text.trim().slice(0, 20)}`,
        type: 'audio',
        url: res.url,
        duration: res.duration,
        waveform: res.waveform,
        sourceTag: 'tts',
        createdAt: Date.now(),
      };

      onVoiceAssetCreated(asset, currentTime, {
        ttsText: text.trim(),
        ttsLang: activeChar.lang,
        ttsVoiceId: activeChar.id,
        ttsPitch: res.appliedPitch,
        ttsRate: res.appliedRate,
        speakerName: activeChar.name,
        isRealAudioSpeech: res.isRealAudioSpeech,
      });

      onNotify(
        res.engineUsed === 'neural-vietnamese'
          ? `Đã tạo giọng Tiếng Việt chuẩn (${activeChar.name} • ${EMOTION_MODIFIERS[emotion].label}) và chèn vào Timeline!`
          : res.engineUsed === 'browser-speech'
          ? `Đã tạo lời thoại ${activeChar.name} (${EMOTION_MODIFIERS[emotion].label}) — nhấn Phát để nghe!`
          : `Đã tạo giọng ${activeChar.name} chất lượng cao (${res.engineUsed.toUpperCase()})!`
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
      {/* Pro 10-Character Voice Casting Selector */}
      <div className="panel-card">
        <div className="panel-card-title">
          <span>Chọn Giọng Đọc Nhân Vật ({VOICE_CAST.length} giọng)</span>
          <Users size={13} color="#00d4c8" />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 200, overflowY: 'auto' }}>
          {VOICE_CAST.map((v) => {
            const active = v.id === selectedVoiceId;
            return (
              <div
                key={v.id}
                onClick={() => handleSelectVoice(v.id)}
                className="audio-row"
                style={{
                  cursor: 'pointer',
                  borderColor: active ? v.badgeColor : undefined,
                  background: active ? 'rgba(0, 212, 200, 0.1)' : undefined,
                  padding: '6px 8px',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: v.badgeColor,
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#f3f5f8' }}>
                      {v.name}
                    </span>
                    <span style={{ fontSize: 9.5, color: '#9ba4b5' }}>• {v.region}</span>
                  </div>
                  <div style={{ fontSize: 10, color: '#9ba4b5', marginLeft: 14 }}>{v.role}</div>
                </div>
                <button
                  className="btn btn-icon btn-sm"
                  style={{ width: 24, height: 24, flexShrink: 0 }}
                  title={`Nghe thử giọng ${v.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    speakBrowserPreview(v.sampleLine, v.lang, v.rate, v.pitch, v.id);
                  }}
                >
                  <Play size={10} />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* TTS Composer */}
      <div className="panel-card">
        <div className="panel-card-title">
          <span>Đọc văn bản AI — {activeChar.name}</span>
          <Sparkles size={13} color="#00d4c8" />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="tts-text-input">Lời thoại cần đọc</label>
          <textarea
            id="tts-text-input"
            className="textarea-box"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Nhập đoạn văn bản bạn muốn nhân vật đọc lồng tiếng..."
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="tts-emotion-select">Chế độ cảm xúc giọng đọc</label>
          <select
            id="tts-emotion-select"
            className="select-box"
            value={emotion}
            onChange={(e) => setEmotion(e.target.value as VoiceEmotion)}
          >
            {(Object.keys(EMOTION_MODIFIERS) as VoiceEmotion[]).map((em) => (
              <option key={em} value={em}>
                {EMOTION_MODIFIERS[em].label}
              </option>
            ))}
          </select>
        </div>

        <div className="two-col">
          <div className="field-group">
            <div className="field-label">
              <span>Tốc độ</span>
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
              <span>Cao độ</span>
              <span className="field-value">{pitch.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.65}
              max={1.5}
              step={0.05}
              value={pitch}
              onChange={(e) => setPitch(Number(e.target.value))}
              className="range-slider"
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            className="btn btn-sm"
            onClick={() =>
              speakBrowserPreview(
                text,
                activeChar.lang,
                rate * EMOTION_MODIFIERS[emotion].rateMul,
                pitch * EMOTION_MODIFIERS[emotion].pitchMul,
                activeChar.id
              )
            }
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
            {generating ? 'Đang tạo...' : `Đọc giọng ${activeChar.name}`}
          </button>
        </div>
      </div>

      {/* Live Microphone Dubbing */}
      <div className="panel-card">
        <div className="panel-card-title">
          <span>Thu âm Lồng tiếng trực tiếp</span>
          {isRecording && <span className="status-pill recording">REC {recSeconds}s</span>}
        </div>
        <div style={{ fontSize: 11.5, color: '#9ba4b5' }}>
          Video sẽ tự động phát đồng bộ khi bạn thu giọng qua Micro và chèn thẳng vào track Lồng tiếng.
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
