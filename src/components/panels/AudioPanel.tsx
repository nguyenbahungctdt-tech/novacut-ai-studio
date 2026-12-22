import React, { useRef } from 'react';
import { Music, Plus, Play, Upload, Sparkles } from 'lucide-react';
import type { MediaAsset } from '../../types/editor';
import { generateSynthAudio, type SynthPresetId } from '../../utils/audioSynth';
import { uid } from '../../utils/time';

interface AudioPanelProps {
  onAddAudioAsset: (asset: MediaAsset) => void;
  onUploadFiles: (files: FileList) => void;
  onNotify: (msg: string) => void;
}

const SYNTH_CATALOG: { id: SynthPresetId; name: string; tag: string; desc: string }[] = [
  { id: 'vinahouse-drop', name: 'Vinahouse Bass Drop 136 BPM', tag: 'EDM • 12s', desc: 'Nhạc giật mạnh, nhảy trend TikTok' },
  { id: 'velocity-phonk', name: 'Velocity Phonk Drift 140 BPM', tag: 'PHONK • 12s', desc: 'Cowbell & sub-bass cho edit siêu mượt' },
  { id: 'nature-flute', name: 'Sáo Trúc Săn Mây 82 BPM', tag: 'DU LỊCH • 12s', desc: 'Ngũ cung du dương cho cảnh núi mây' },
  { id: 'travel-acoustic', name: 'Acoustic Guitar Biển Xanh 104 BPM', tag: 'VLOG • 12s', desc: 'Guitar rải tươi sáng cho Vlog du lịch' },
  { id: 'romantic-piano', name: 'Romantic Piano Ballad 76 BPM', tag: 'TÂM TRẠNG • 12s', desc: 'Piano trữ tình cho video cặp đôi & kỷ niệm' },
  { id: 'deep-quote', name: 'Deep Night Quote 72 BPM', tag: 'CHỮA LÀNH • 12s', desc: 'Sâu lắng cho quote đêm khuya & kể chuyện' },
  { id: 'street-hiphop', name: 'Street Hip-Hop BoomBap 96 BPM', tag: 'PHỐ ĐÊM • 12s', desc: 'Nhịp đường phố cho OOTD, xe cộ, ẩm thực' },
  { id: 'pastel-kpop', name: 'Pastel K-Pop Bounce 122 BPM', tag: 'DỄ THƯƠNG • 12s', desc: 'Nhí nhảnh cho cafe, review đồ ăn, thú cưng' },
  { id: 'promo-energy', name: 'Promo Flash Sale 128 BPM', tag: 'QUẢNG CÁO • 12s', desc: 'Năng lượng chốt đơn, giới thiệu tour & SP' },
  { id: 'lofi-chill', name: 'Lo-Fi Sunset Chill 86 BPM', tag: 'CHILL • 12s', desc: 'Nhẹ nhàng, ấm áp cho Vlog & Review' },
  { id: 'cinematic-pad', name: 'Cinematic Horizon 88 BPM', tag: 'ĐIỆN ẢNH • 12s', desc: 'Hùng tráng, sâu lắng cho phim ngắn & flycam' },
  { id: 'upbeat-vlog', name: 'Upbeat Energy Vlog 118 BPM', tag: 'SÔI ĐỘNG • 12s', desc: 'Nhịp nhanh vui tươi cho Shorts & Reels' },
  { id: 'whoosh-sfx', name: 'Chuyển cảnh Whoosh', tag: 'SFX • 1.1s', desc: 'Hiệu ứng lướt chuyển cảnh' },
  { id: 'pop-sfx', name: 'Nảy Pop Sticker', tag: 'SFX • 1.1s', desc: 'Âm thanh hiện chữ / nhãn' },
  { id: 'chime-sfx', name: 'Chuông Tinh Tế Chime', tag: 'SFX • 1.1s', desc: 'Nhấn mạnh thông tin quan trọng' },
];

export const AudioPanel: React.FC<AudioPanelProps> = ({
  onAddAudioAsset,
  onUploadFiles,
  onNotify,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const handlePreview = (id: SynthPresetId) => {
    const res = generateSynthAudio(id);
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    const audio = new Audio(res.url);
    audio.volume = 0.7;
    previewAudioRef.current = audio;
    void audio.play();
  };

  const handleAddSynth = (item: (typeof SYNTH_CATALOG)[number]) => {
    const res = generateSynthAudio(item.id);
    const asset: MediaAsset = {
      id: uid('synth'),
      name: `${item.name}.wav`,
      type: 'audio',
      url: res.url,
      duration: res.duration,
      waveform: res.waveform,
      sourceTag: 'synth-audio',
      createdAt: Date.now(),
    };
    onAddAudioAsset(asset);
    onNotify(`Đã thêm "${item.name}" vào track Nhạc nền!`);
  };

  return (
    <>
      <div className="panel-card">
        <div className="panel-card-title">
          <span>Nhập tệp âm thanh từ máy</span>
          <Music size={13} color="#38bdf8" />
        </div>
        <button className="btn btn-full" onClick={() => fileRef.current?.click()}>
          <Upload size={13} /> Tải lên MP3 / WAV / M4A
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="audio/*"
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

      <div className="panel-card">
        <div className="panel-card-title">
          <span>Kho nhạc & SFX không bản quyền</span>
          <Sparkles size={13} color="#00d4c8" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {SYNTH_CATALOG.map((item) => (
            <div key={item.id} className="audio-row">
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#f3f5f8' }}>{item.name}</div>
                <div style={{ fontSize: 10.5, color: '#9ba4b5' }}>
                  {item.tag} — {item.desc}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                <button
                  className="btn btn-icon btn-sm"
                  title="Nghe thử"
                  onClick={() => handlePreview(item.id)}
                >
                  <Play size={11} />
                </button>
                <button
                  className="btn btn-primary btn-icon btn-sm"
                  title="Thêm vào Timeline"
                  onClick={() => handleAddSynth(item)}
                >
                  <Plus size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};
