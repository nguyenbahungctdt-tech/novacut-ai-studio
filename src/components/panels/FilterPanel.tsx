import React from 'react';
import { Sliders, CheckCircle2 } from 'lucide-react';
import type { FilterPreset, TimelineClip } from '../../types/editor';

interface FilterPanelProps {
  selectedClip: TimelineClip | null;
  onApplyFilterToSelected: (filter: FilterPreset) => void;
  onApplyFilterToAllVisuals: (filter: FilterPreset) => void;
}

const FILTER_PRESETS: { id: FilterPreset; label: string; desc: string; swatch: string }[] = [
  { id: 'none', label: 'Màu gốc', desc: 'Không áp bộ lọc', swatch: 'linear-gradient(135deg,#64748b,#94a3b8)' },
  { id: 'cinematic', label: 'Điện ảnh', desc: 'Tương phản sâu, trầm ấm', swatch: 'linear-gradient(135deg,#1e3a4c,#b45309)' },
  { id: 'teal-orange', label: 'Teal & Orange', desc: 'Hollywood blockbuster', swatch: 'linear-gradient(135deg,#0d9488,#ea580c)' },
  { id: 'warm-gold', label: 'Nắng Vàng', desc: 'Hoàng hôn dịu mắt', swatch: 'linear-gradient(135deg,#d97706,#fcd34d)' },
  { id: 'vintage', label: 'Phim Cổ Điển', desc: 'Hoài cổ Kodak 90s', swatch: 'linear-gradient(135deg,#78350f,#d6d3d1)' },
  { id: 'noir', label: 'Đen Trắng Noir', desc: 'Nghệ thuật tương phản cao', swatch: 'linear-gradient(135deg,#111827,#e5e7eb)' },
  { id: 'vivid', label: 'Rực Rỡ Vivid', desc: 'Tăng màu tươi cho Vlog', swatch: 'linear-gradient(135deg,#06b6d4,#10b981)' },
  { id: 'cyber-teal', label: 'Neon Cyber', desc: 'Tông lạnh tương lai', swatch: 'linear-gradient(135deg,#0284c7,#00d4c8)' },
  { id: 'pastel', label: 'Pastel Dịu', desc: 'Sáng nhẹ phong cách Hàn', swatch: 'linear-gradient(135deg,#93c5fd,#fde68a)' },
];

export const FilterPanel: React.FC<FilterPanelProps> = ({
  selectedClip,
  onApplyFilterToSelected,
  onApplyFilterToAllVisuals,
}) => {
  const activeFilter = selectedClip?.color.filter || 'none';

  return (
    <>
      <div className="panel-card">
        <div className="panel-card-title">
          <span>Bộ lọc màu chuyên nghiệp</span>
          <Sliders size={13} color="#00d4c8" />
        </div>
        <div style={{ fontSize: 11.5, color: '#9ba4b5' }}>
          {selectedClip &&
          (selectedClip.type === 'video' ||
            selectedClip.type === 'image' ||
            selectedClip.type === 'ai-scene')
            ? `Đang áp dụng cho: ${selectedClip.name}`
            : 'Chọn 1 clip video/ảnh trên Timeline hoặc áp dụng cho toàn bộ video.'}
        </div>

        <div className="preset-grid">
          {FILTER_PRESETS.map((f) => {
            const isActive = activeFilter === f.id;
            return (
              <button
                key={f.id}
                className={`preset-btn ${isActive ? 'active' : ''}`}
                onClick={() => onApplyFilterToSelected(f.id)}
              >
                <div
                  style={{
                    width: '100%',
                    height: 28,
                    borderRadius: 4,
                    background: f.swatch,
                    marginBottom: 4,
                  }}
                />
                <span>{f.label}</span>
                <span className="preset-sub">{f.desc}</span>
              </button>
            );
          })}
        </div>

        <button
          className="btn btn-sm btn-full"
          onClick={() => onApplyFilterToAllVisuals(activeFilter)}
        >
          <CheckCircle2 size={13} /> Áp dụng bộ lọc này cho mọi clip Video/Ảnh
        </button>
      </div>
    </>
  );
};
