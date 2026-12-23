import React from 'react';
import {
  SlidersHorizontal,
  RotateCcw,
  FlipHorizontal2,
  FlipVertical2,
  Volume2,
  Type,
  Sparkles,
  Film,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_COLOR,
  DEFAULT_TRANSFORM,
  type EffectPreset,
  type MotionPreset,
  type SpeedCurvePreset,
  type TextAnimation,
  type TimelineClip,
  type TransitionType,
} from '../types/editor';
import type { TranslationDict } from '../i18n/translations';
import { buildCurveSvgPath, SPEED_CURVE_LIST } from '../utils/speedCurve';

interface InspectorPanelProps {
  clip: TimelineClip | null;
  onUpdateClip: (clipId: string, updater: (prev: TimelineClip) => TimelineClip) => void;
  onDeleteClip: (clipId: string) => void;
  t: TranslationDict;
}

const SWATCHES = ['#FFFFFF', '#00D4C8', '#F59E0B', '#FDE047', '#F43F5E', '#38BDF8', '#10B981', '#0B0D11'];

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  clip,
  onUpdateClip,
  onDeleteClip,
  t,
}) => {
  if (!clip) {
    return (
      <aside className="inspector-panel">
        <div className="drawer-header">
          <h2 className="drawer-title">
            <SlidersHorizontal size={14} color="#00d4c8" /> {t.inspectorTitle}
          </h2>
        </div>
        <div className="inspector-empty">
          <Film size={28} style={{ opacity: 0.35 }} />
          <div style={{ fontSize: 12.5 }}>{t.noClipSelected}</div>
          <div style={{ fontSize: 11, color: '#656f82' }}>
            Mẹo: Nhấp vào clip bất kỳ trên Timeline hoặc kéo trực tiếp Chữ / Ảnh trên màn hình xem trước.
          </div>
        </div>
      </aside>
    );
  }

  const updateTransform = (patch: Partial<TimelineClip['transform']>) => {
    onUpdateClip(clip.id, (prev) => ({
      ...prev,
      transform: { ...prev.transform, ...patch },
    }));
  };

  const updateColor = (patch: Partial<TimelineClip['color']>) => {
    onUpdateClip(clip.id, (prev) => ({
      ...prev,
      color: { ...prev.color, ...patch },
    }));
  };

  const updateText = (patch: Partial<NonNullable<TimelineClip['textData']>>) => {
    onUpdateClip(clip.id, (prev) => ({
      ...prev,
      name: patch.text ? `Sub: ${patch.text.slice(0, 22)}` : prev.name,
      textData: prev.textData ? { ...prev.textData, ...patch } : prev.textData,
    }));
  };

  const isVisual =
    clip.type === 'video' ||
    clip.type === 'image' ||
    clip.type === 'ai-scene' ||
    clip.type === 'text' ||
    clip.type === 'sticker';
  const isMediaVisual = clip.type === 'video' || clip.type === 'image' || clip.type === 'ai-scene';
  const hasAudio = clip.type === 'audio' || clip.type === 'video';

  return (
    <aside className="inspector-panel">
      <div className="drawer-header">
        <h2 className="drawer-title" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          <SlidersHorizontal size={14} color="#00d4c8" />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{clip.name}</span>
        </h2>
        <button
          className="btn btn-icon btn-sm btn-danger"
          title="Xóa clip này"
          onClick={() => onDeleteClip(clip.id)}
        >
          <Trash2 size={12} />
        </button>
      </div>

      <div className="inspector-body">
        {/* Text / Subtitle Editor */}
        {clip.type === 'text' && clip.textData && (
          <div className="panel-card">
            <div className="panel-card-title">
              <span>{t.textProps}</span>
              <Type size={13} color="#00d4c8" />
            </div>

            <textarea
              id="inspector-text-content"
              className="textarea-box"
              value={clip.textData.text}
              onChange={(e) => updateText({ text: e.target.value })}
            />

            <div className="field-group">
              <div className="field-label">
                <span>Cỡ chữ</span>
                <span className="field-value">{clip.textData.fontSize}px</span>
              </div>
              <input
                type="range"
                min={16}
                max={96}
                value={clip.textData.fontSize}
                onChange={(e) => updateText({ fontSize: Number(e.target.value) })}
                className="range-slider"
              />
            </div>

            <div className="field-group">
              <span className="field-label">Màu chữ</span>
              <div className="color-swatch-row">
                {SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    className={`color-swatch ${clip.textData?.color === hex ? 'active' : ''}`}
                    style={{ background: hex }}
                    onClick={() => updateText({ color: hex })}
                  />
                ))}
              </div>
            </div>

            <div className="field-group">
              <span className="field-label">Màu tô sáng Karaoke</span>
              <div className="color-swatch-row">
                {['#00D4C8', '#F59E0B', '#FDE047', '#F43F5E', '#38BDF8', '#10B981'].map((hex) => (
                  <button
                    key={hex}
                    className={`color-swatch ${clip.textData?.highlightColor === hex ? 'active' : ''}`}
                    style={{ background: hex }}
                    onClick={() => updateText({ highlightColor: hex })}
                  />
                ))}
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="inspector-text-anim">Hiệu ứng chữ</label>
              <select
                id="inspector-text-anim"
                className="select-box"
                value={clip.textData.animation}
                onChange={(e) => updateText({ animation: e.target.value as TextAnimation })}
              >
                <option value="karaoke">Karaoke nổi bật từng từ</option>
                <option value="pop">Nảy bật (Pop)</option>
                <option value="slide-up">Trượt lên (Slide Up)</option>
                <option value="typewriter">Máy đánh chữ (Typewriter)</option>
                <option value="fade">Hiện mờ (Fade)</option>
                <option value="none">Không hiệu ứng</option>
              </select>
            </div>

            <div className="field-group">
              <div className="field-label">
                <span>Nền hộp phụ đề</span>
                <span className="field-value">{Math.round(clip.textData.bgOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={clip.textData.bgOpacity}
                onChange={(e) => updateText({ bgOpacity: Number(e.target.value) })}
                className="range-slider"
              />
            </div>
          </div>
        )}

        {/* Transform controls */}
        {isVisual && (
          <div className="panel-card">
            <div className="panel-card-title">
              <span>{t.transform}</span>
              <button
                className="btn btn-sm btn-ghost"
                style={{ padding: '2px 5px' }}
                onClick={() => updateTransform({ ...DEFAULT_TRANSFORM })}
                title={t.resetAll}
              >
                <RotateCcw size={11} />
              </button>
            </div>

            <div className="two-col">
              <div className="field-group">
                <div className="field-label">
                  <span>{t.positionX}</span>
                  <span className="field-value">{Math.round(clip.transform.x)}%</span>
                </div>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  value={clip.transform.x}
                  onChange={(e) => updateTransform({ x: Number(e.target.value) })}
                  className="range-slider"
                />
              </div>
              <div className="field-group">
                <div className="field-label">
                  <span>{t.positionY}</span>
                  <span className="field-value">{Math.round(clip.transform.y)}%</span>
                </div>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  value={clip.transform.y}
                  onChange={(e) => updateTransform({ y: Number(e.target.value) })}
                  className="range-slider"
                />
              </div>
            </div>

            <div className="field-group">
              <div className="field-label">
                <span>{t.scale}</span>
                <span className="field-value">{Math.round(clip.transform.scale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={2.5}
                step={0.05}
                value={clip.transform.scale}
                onChange={(e) => updateTransform({ scale: Number(e.target.value) })}
                className="range-slider"
              />
            </div>

            <div className="two-col">
              <div className="field-group">
                <div className="field-label">
                  <span>{t.rotation}</span>
                  <span className="field-value">{clip.transform.rotation}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={clip.transform.rotation}
                  onChange={(e) => updateTransform({ rotation: Number(e.target.value) })}
                  className="range-slider"
                />
              </div>
              <div className="field-group">
                <div className="field-label">
                  <span>{t.opacity}</span>
                  <span className="field-value">{Math.round(clip.transform.opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={clip.transform.opacity}
                  onChange={(e) => updateTransform({ opacity: Number(e.target.value) })}
                  className="range-slider"
                />
              </div>
            </div>

            {isMediaVisual && (
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className={`btn btn-sm ${clip.transform.flipH ? 'btn-primary' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => updateTransform({ flipH: !clip.transform.flipH })}
                >
                  <FlipHorizontal2 size={12} /> Lật ngang
                </button>
                <button
                  className={`btn btn-sm ${clip.transform.flipV ? 'btn-primary' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => updateTransform({ flipV: !clip.transform.flipV })}
                >
                  <FlipVertical2 size={12} /> Lật dọc
                </button>
              </div>
            )}
          </div>
        )}

        {/* Timing, Speed, Transitions & Ken Burns Motion */}
        <div className="panel-card">
          <div className="panel-card-title">
            <span>{t.timing}</span>
            <Sparkles size={13} color="#f59e0b" />
          </div>

          {(clip.type === 'video' || clip.type === 'audio') && (
            <div className="field-group">
              <div className="field-label">
                <span>{t.speed}</span>
                <span className="field-value">{clip.speed.toFixed(2)}x</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
                {[0.5, 1, 1.5, 2].map((sp) => (
                  <button
                    key={sp}
                    className={`btn btn-sm ${Math.abs(clip.speed - sp) < 0.01 ? 'btn-primary' : ''}`}
                    style={{ padding: '3px 2px', fontSize: 10 }}
                    onClick={() =>
                      onUpdateClip(clip.id, (prev) => ({ ...prev, speed: sp }))
                    }
                  >
                    {sp}x
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={0.25}
                max={3.0}
                step={0.05}
                value={clip.speed}
                onChange={(e) =>
                  onUpdateClip(clip.id, (prev) => ({ ...prev, speed: Number(e.target.value) }))
                }
                className="range-slider"
              />
            </div>
          )}

          {isMediaVisual && (
            <div className="field-group">
              <div className="field-label">
                <span>Đường cong tốc độ (CapCut Curve)</span>
                <span className="field-value" style={{ color: '#00d4c8' }}>
                  {SPEED_CURVE_LIST.find((c) => c.id === (clip.speedCurve || 'none'))?.label}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
                {SPEED_CURVE_LIST.map((curve) => {
                  const active = (clip.speedCurve || 'none') === curve.id;
                  return (
                    <button
                      key={curve.id}
                      title={curve.desc}
                      onClick={() =>
                        onUpdateClip(clip.id, (prev) => ({
                          ...prev,
                          speedCurve: curve.id as SpeedCurvePreset,
                        }))
                      }
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 2,
                        padding: '4px 2px',
                        borderRadius: 6,
                        background: active ? 'rgba(0,212,200,0.16)' : '#11151d',
                        border: active ? '1px solid #00d4c8' : '1px solid rgba(255,255,255,0.1)',
                        color: active ? '#00d4c8' : '#cbd5e1',
                        fontSize: 9.5,
                        cursor: 'pointer',
                      }}
                    >
                      <svg width={44} height={16} viewBox="0 0 88 28">
                        <path
                          d={buildCurveSvgPath(curve.id, 88, 28)}
                          fill="none"
                          stroke={active ? '#00d4c8' : '#f59e0b'}
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span>{curve.label.replace(' (1.0x)', '')}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(clip.type === 'video' || clip.type === 'image') && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={Boolean(clip.chromaKey)}
                onChange={(e) =>
                  onUpdateClip(clip.id, (prev) => ({ ...prev, chromaKey: e.target.checked }))
                }
              />
              <span>Xóa phông xanh (Chroma Key Pro)</span>
            </label>
          )}

          {isVisual && (
            <div className="field-group">
              <label className="field-label" htmlFor="inspector-transition">
                {t.transition}
              </label>
              <select
                id="inspector-transition"
                className="select-box"
                value={clip.transitionIn}
                onChange={(e) =>
                  onUpdateClip(clip.id, (prev) => ({
                    ...prev,
                    transitionIn: e.target.value as TransitionType,
                  }))
                }
              >
                <option value="none">Không có</option>
                <option value="fade">Mờ dần (Crossfade)</option>
                <option value="slide-left">Trượt sang trái (Slide)</option>
                <option value="zoom-in">Phóng to (Zoom In)</option>
                <option value="wipe">Quét màn hình (Wipe)</option>
              </select>
            </div>
          )}

          {isMediaVisual && (
            <div className="field-group">
              <label className="field-label" htmlFor="inspector-effect-fx">
                Hiệu ứng CapCut (FX)
              </label>
              <select
                id="inspector-effect-fx"
                className="select-box"
                value={clip.effect || 'none'}
                onChange={(e) =>
                  onUpdateClip(clip.id, (prev) => ({
                    ...prev,
                    effect: e.target.value as EffectPreset,
                    effectBpm: prev.effectBpm || 128,
                  }))
                }
              >
                <option value="none">Không hiệu ứng FX</option>
                <option value="beat-shake">Giật Beat Zoom-Punch</option>
                <option value="flash-white">Nháy Sáng Flash-Cut</option>
                <option value="rgb-glitch">Nhiễu RGB Glitch Cyberpunk</option>
                <option value="film-frame">Khung Phim Kodak &apos;98</option>
                <option value="cinema-bars">Viền Điện Ảnh 2.39:1</option>
                <option value="light-leaks">Lóa Nắng Film Burn</option>
                <option value="snow-petals">Mưa Tuyết / Cánh Hoa Bay</option>
                <option value="glow-bloom">Phát Sáng Soft Glow</option>
                <option value="countdown-321">Đếm Ngược 3-2-1 Bùng Nổ</option>
                <option value="split-before-after">Chia Đôi Trước / Sau</option>
              </select>
            </div>
          )}

          {clip.type === 'image' && (
            <div className="field-group">
              <label className="field-label" htmlFor="inspector-motion">
                {t.motion}
              </label>
              <select
                id="inspector-motion"
                className="select-box"
                value={clip.motion || 'none'}
                onChange={(e) =>
                  onUpdateClip(clip.id, (prev) => ({
                    ...prev,
                    motion: e.target.value as MotionPreset,
                  }))
                }
              >
                <option value="none">Ảnh tĩnh</option>
                <option value="ken-burns">Ken Burns điện ảnh</option>
                <option value="zoom-in">Zoom tiến vào</option>
                <option value="zoom-out">Zoom lùi ra</option>
                <option value="pan-left">Lia trái</option>
                <option value="pan-right">Lia phải</option>
              </select>
            </div>
          )}

          <div className="two-col">
            <div className="field-group">
              <div className="field-label">
                <span>{t.fadeIn}</span>
                <span className="field-value">{clip.fadeIn.toFixed(1)}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={0.1}
                value={clip.fadeIn}
                onChange={(e) =>
                  onUpdateClip(clip.id, (prev) => ({ ...prev, fadeIn: Number(e.target.value) }))
                }
                className="range-slider"
              />
            </div>
            <div className="field-group">
              <div className="field-label">
                <span>{t.fadeOut}</span>
                <span className="field-value">{clip.fadeOut.toFixed(1)}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={0.1}
                value={clip.fadeOut}
                onChange={(e) =>
                  onUpdateClip(clip.id, (prev) => ({ ...prev, fadeOut: Number(e.target.value) }))
                }
                className="range-slider"
              />
            </div>
          </div>
        </div>

        {/* Audio Volume */}
        {hasAudio && (
          <div className="panel-card">
            <div className="panel-card-title">
              <span>{t.audioProps}</span>
              <Volume2 size={13} color="#38bdf8" />
            </div>
            <div className="field-group">
              <div className="field-label">
                <span>{t.volume}</span>
                <span className="field-value">{Math.round(clip.volume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={clip.volume}
                onChange={(e) =>
                  onUpdateClip(clip.id, (prev) => ({ ...prev, volume: Number(e.target.value) }))
                }
                className="range-slider"
              />
            </div>
          </div>
        )}

        {/* Color Grading Sliders */}
        {isMediaVisual && (
          <div className="panel-card">
            <div className="panel-card-title">
              <span>{t.colorGrading}</span>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className="btn btn-sm btn-primary"
                  style={{ padding: '2px 6px', fontSize: 10 }}
                  onClick={() =>
                    updateColor({
                      filter: 'cinematic',
                      brightness: 4,
                      contrast: 12,
                      saturation: 14,
                      vignette: 18,
                    })
                  }
                  title="Tự động cân bằng màu điện ảnh Pro"
                >
                  Auto Pro
                </button>
                <button
                  className="btn btn-sm btn-ghost"
                  style={{ padding: '2px 5px' }}
                  onClick={() => updateColor({ ...DEFAULT_COLOR })}
                  title={t.resetAll}
                >
                  <RotateCcw size={11} />
                </button>
              </div>
            </div>

            {(
              [
                ['brightness', t.brightness, -50, 50],
                ['contrast', t.contrast, -50, 50],
                ['saturation', t.saturation, -100, 100],
                ['blur', t.blur, 0, 14],
                ['vignette', t.vignette, 0, 100],
              ] as const
            ).map(([key, label, min, max]) => (
              <div className="field-group" key={key}>
                <div className="field-label">
                  <span>{label}</span>
                  <span className="field-value">{clip.color[key]}</span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  value={clip.color[key]}
                  onChange={(e) => updateColor({ [key]: Number(e.target.value) })}
                  className="range-slider"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
