import React, { useRef, useState } from 'react';
import { Type, Subtitles, Upload, Download, Mic, Square, Wand2 } from 'lucide-react';
import type { TextAnimation, TimelineClip } from '../../types/editor';
import { exportClipsToSrt, formatTimecode, parseSrtContent } from '../../utils/time';

interface TextSubPanelProps {
  clips: TimelineClip[];
  currentTime: number;
  onAddTextClip: (opts: {
    text: string;
    startTime?: number;
    duration?: number;
    y?: number;
    fontSize?: number;
    color?: string;
    bgOpacity?: number;
    animation?: TextAnimation;
    highlightColor?: string;
    isSubtitle?: boolean;
  }) => void;
  onSelectClip: (clipId: string) => void;
  onNotify: (msg: string) => void;
}

const TEXT_PRESETS: {
  label: string;
  desc: string;
  sample: string;
  fontSize: number;
  y: number;
  color: string;
  bgOpacity: number;
  animation: TextAnimation;
  highlightColor?: string;
  isSubtitle: boolean;
}[] = [
  {
    label: 'Phụ đề Karaoke CapCut',
    desc: 'Tô sáng từng từ nổi bật',
    sample: 'Phụ đề tự động nổi bật từng chữ',
    fontSize: 34,
    y: 34,
    color: '#FFFFFF',
    bgOpacity: 0.72,
    animation: 'karaoke',
    highlightColor: '#00D4C8',
    isSubtitle: true,
  },
  {
    label: 'Tiêu đề Lớn (Title)',
    desc: 'Giữa màn hình, hiệu ứng Pop',
    sample: 'TIÊU ĐỀ NỔI BẬT',
    fontSize: 54,
    y: 0,
    color: '#FFFFFF',
    bgOpacity: 0,
    animation: 'pop',
    isSubtitle: false,
  },
  {
    label: 'Phụ đề Vàng Điện Ảnh',
    desc: 'Phong cách phim chiếu rạp',
    sample: 'Một hành trình đáng nhớ bắt đầu từ đây',
    fontSize: 30,
    y: 36,
    color: '#FDE047',
    bgOpacity: 0.45,
    animation: 'fade',
    isSubtitle: true,
  },
  {
    label: 'Máy đánh chữ (Typewriter)',
    desc: 'Hiện từng ký tự tinh tế',
    sample: 'Góc nhìn mới cho video của bạn...',
    fontSize: 32,
    y: -26,
    color: '#00D4C8',
    bgOpacity: 0.65,
    animation: 'typewriter',
    isSubtitle: false,
  },
];

export const TextSubPanel: React.FC<TextSubPanelProps> = ({
  clips,
  currentTime,
  onAddTextClip,
  onSelectClip,
  onNotify,
}) => {
  const [scriptText, setScriptText] = useState(
    'Xin chào mọi người!\nHôm nay mình sẽ chia sẻ cách chỉnh sửa video siêu nhanh.\nChỉ cần vài thao tác là có ngay phụ đề chuyên nghiệp.'
  );
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const srtInputRef = useRef<HTMLInputElement>(null);

  const textClips = clips
    .filter((c) => c.type === 'text')
    .sort((a, b) => a.startTime - b.startTime);

  const handleAutoSplitScript = () => {
    const lines = scriptText
      .split(/\n+|(?<=[.!?])\s+/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      onNotify('Hãy nhập kịch bản để tự động chia phụ đề');
      return;
    }

    let cursor = currentTime;
    lines.forEach((line) => {
      const words = line.split(/\s+/).length;
      const dur = Math.max(1.8, Math.min(5.5, words * 0.42));
      onAddTextClip({
        text: line,
        startTime: cursor,
        duration: dur,
        y: 34,
        fontSize: 33,
        color: '#FFFFFF',
        bgOpacity: 0.72,
        animation: 'karaoke',
        highlightColor: '#00D4C8',
        isSubtitle: true,
      });
      cursor += dur + 0.15;
    });
    onNotify(`Đã tạo tự động ${lines.length} dòng phụ đề vào Timeline!`);
  };

  const handleToggleSpeechToSub = () => {
    const Win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const SpeechRec = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!SpeechRec) {
      onNotify('Trình duyệt không hỗ trợ nhận diện giọng nói trực tiếp. Hãy dùng tính năng chia kịch bản tự động!');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'vi-VN';
    rec.continuous = true;
    rec.interimResults = false;
    let cursor = currentTime;

    rec.onresult = (event) => {
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          const transcript = res[0].transcript.trim();
          if (transcript) {
            const dur = Math.max(2.0, transcript.split(/\s+/).length * 0.45);
            onAddTextClip({
              text: transcript,
              startTime: cursor,
              duration: dur,
              y: 34,
              fontSize: 33,
              animation: 'karaoke',
              highlightColor: '#00D4C8',
              isSubtitle: true,
            });
            cursor += dur + 0.1;
          }
        }
      }
    };
    rec.onerror = () => {
      setListening(false);
      onNotify('Đã dừng nhận diện micro');
    };
    rec.onend = () => setListening(false);

    recognitionRef.current = rec;
    rec.start();
    setListening(true);
    onNotify('Đang nghe micro để tạo phụ đề tự động...');
  };

  const handleImportSrt = async (file: File) => {
    const content = await file.text();
    const cues = parseSrtContent(content);
    if (cues.length === 0) {
      onNotify('Không tìm thấy dòng phụ đề hợp lệ trong tệp SRT/VTT');
      return;
    }
    cues.forEach((cue) => {
      onAddTextClip({
        text: cue.text,
        startTime: cue.startTime,
        duration: cue.duration,
        y: 34,
        fontSize: 32,
        animation: 'karaoke',
        highlightColor: '#00D4C8',
        isSubtitle: true,
      });
    });
    onNotify(`Đã nhập ${cues.length} dòng phụ đề từ ${file.name}`);
  };

  const handleExportSrt = () => {
    const srt = exportClipsToSrt(clips);
    if (!srt) {
      onNotify('Chưa có phụ đề nào trên Timeline để xuất');
      return;
    }
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'novacut-subtitles.srt';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Đã tải xuống tệp phụ đề .SRT!');
  };

  return (
    <>
      <div className="panel-card">
        <div className="panel-card-title">
          <span>Mẫu Chữ & Phụ đề nhanh</span>
          <Type size={13} />
        </div>
        <div className="preset-grid">
          {TEXT_PRESETS.map((p, idx) => (
            <button
              key={idx}
              className="preset-btn"
              onClick={() =>
                onAddTextClip({
                  text: p.sample,
                  y: p.y,
                  fontSize: p.fontSize,
                  color: p.color,
                  bgOpacity: p.bgOpacity,
                  animation: p.animation,
                  highlightColor: p.highlightColor,
                  isSubtitle: p.isSubtitle,
                })
              }
            >
              <span>{p.label}</span>
              <span className="preset-sub">{p.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-card-title">
          <span>Tự động tạo Phụ đề (Auto-Sub)</span>
          <Subtitles size={13} />
        </div>
        <textarea
          id="auto-sub-script"
          className="textarea-box"
          value={scriptText}
          onChange={(e) => setScriptText(e.target.value)}
          placeholder="Dán lời thoại từng dòng vào đây để tự động chia thời gian phụ đề..."
        />
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            id="auto-split-sub-btn"
            className="btn btn-primary btn-sm"
            style={{ flex: 1 }}
            onClick={handleAutoSplitScript}
          >
            <Wand2 size={13} /> Chia phụ đề tự động
          </button>
          <button
            id="mic-to-sub-btn"
            className={`btn btn-sm ${listening ? 'btn-danger' : ''}`}
            onClick={handleToggleSpeechToSub}
            title="Nói qua micro để tạo phụ đề trực tiếp"
          >
            {listening ? <Square size={12} /> : <Mic size={13} />}
            {listening ? 'Dừng' : 'Nói → Sub'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            className="btn btn-sm"
            style={{ flex: 1 }}
            onClick={() => srtInputRef.current?.click()}
          >
            <Upload size={12} /> Nhập .SRT / .VTT
          </button>
          <button className="btn btn-sm" style={{ flex: 1 }} onClick={handleExportSrt}>
            <Download size={12} /> Xuất .SRT
          </button>
          <input
            ref={srtInputRef}
            type="file"
            accept=".srt,.vtt,.txt"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportSrt(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-card-title">
          <span>Danh sách phụ đề ({textClips.length})</span>
        </div>
        {textClips.length === 0 ? (
          <div style={{ fontSize: 11.5, color: '#656f82' }}>Chưa có phụ đề nào trên Timeline</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {textClips.map((c) => (
              <button
                key={c.id}
                className="sub-row"
                style={{ textAlign: 'left', width: '100%' }}
                onClick={() => onSelectClip(c.id)}
              >
                <div className="sub-row-meta">
                  <span>
                    {formatTimecode(c.startTime)} → {formatTimecode(c.startTime + c.duration)}
                  </span>
                  <span>{c.textData?.lang?.toUpperCase() || 'SUB'}</span>
                </div>
                <div style={{ fontSize: 12, color: '#f3f5f8' }}>{c.textData?.text}</div>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
};
