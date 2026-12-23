import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, RefreshCw, Search, Upload, Sparkles, Play, Volume2, Square } from 'lucide-react';
import {
  BUILTIN_50_TEMPLATES,
  fetchTrendingTemplateFeed,
  loadCustomTemplates,
  saveCustomTemplate,
  TEMPLATE_CATEGORIES,
  type CapCutTemplate,
  type TemplateCategory,
} from '../../utils/capcutTemplates';
import { generateSynthAudio, type SynthPresetId } from '../../utils/audioSynth';
import { buildCurveSvgPath, SPEED_CURVES } from '../../utils/speedCurve';
import type { EffectPreset } from '../../types/editor';
import { uid } from '../../utils/time';

interface TemplatesPanelProps {
  onApplyTemplate: (template: CapCutTemplate, keepExistingMedia: boolean) => void;
  onNotify: (msg: string) => void;
}

const PREVIEW_FILTERS: Record<string, string> = {
  none: 'none',
  cinematic: 'contrast(1.18) saturate(0.92) sepia(0.12)',
  'teal-orange': 'contrast(1.16) saturate(1.25) hue-rotate(-8deg)',
  vintage: 'sepia(0.45) contrast(0.95) brightness(1.04)',
  noir: 'grayscale(1) contrast(1.3)',
  vivid: 'saturate(1.45) contrast(1.1)',
  'cyber-teal': 'contrast(1.2) saturate(1.3) hue-rotate(155deg)',
  'warm-gold': 'sepia(0.28) saturate(1.22) brightness(1.06)',
  pastel: 'brightness(1.08) contrast(0.88) saturate(0.85)',
};

export const TemplatesPanel: React.FC<TemplatesPanelProps> = ({
  onApplyTemplate,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<TemplateCategory>('all');
  const [keepMedia, setKeepMedia] = useState(true);
  const [customTemplates, setCustomTemplates] = useState<CapCutTemplate[]>(() =>
    loadCustomTemplates()
  );
  const [feedTemplates, setFeedTemplates] = useState<CapCutTemplate[]>([]);
  const [lastUpdated, setLastUpdated] = useState('2026-12-22');
  const [syncing, setSyncing] = useState(false);
  const [showUploadBox, setShowUploadBox] = useState(false);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);

  // Quick custom template uploader state
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<Exclude<TemplateCategory, 'all'>>('travel');
  const [newEffect, setNewEffect] = useState<EffectPreset>('beat-shake');
  const [newBgm, setNewBgm] = useState<SynthPresetId>('vinahouse-drop');
  const [newBadge, setNewBadge] = useState('DAKKEN HOT');
  const [newCaption, setNewCaption] = useState('Mẫu CapCut thịnh hành mới cập nhật!');

  const allTemplates = useMemo(() => {
    const map = new Map<string, CapCutTemplate>();
    [...customTemplates, ...feedTemplates, ...BUILTIN_50_TEMPLATES].forEach((tpl) => {
      map.set(tpl.id, tpl);
    });
    return Array.from(map.values());
  }, [customTemplates, feedTemplates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTemplates.filter((t) => {
      if (category !== 'all' && t.category !== category) return false;
      if (
        q &&
        !t.name.toLowerCase().includes(q) &&
        !t.badgeText.toLowerCase().includes(q) &&
        !t.effectLabel.toLowerCase().includes(q) &&
        !t.musicLabel.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allTemplates, category, search]);

  useEffect(() => {
    let active = true;
    void fetchTrendingTemplateFeed().then((feed) => {
      if (!active) return;
      setFeedTemplates(feed.extraTemplates);
      setLastUpdated(feed.lastUpdated);
    });
    return () => {
      active = false;
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
      }
    };
  }, []);

  const handleToggleMusicPreview = (tpl: CapCutTemplate) => {
    if (audioPreviewRef.current) {
      audioPreviewRef.current.pause();
      audioPreviewRef.current = null;
    }
    if (previewingId === tpl.id) {
      setPreviewingId(null);
      return;
    }
    const res = generateSynthAudio(tpl.bgm);
    const aud = new Audio(res.url);
    aud.volume = 0.72;
    aud.onended = () => setPreviewingId(null);
    audioPreviewRef.current = aud;
    setPreviewingId(tpl.id);
    void aud.play();
  };

  const handleRefreshFeed = async () => {
    setSyncing(true);
    try {
      const feed = await fetchTrendingTemplateFeed();
      setFeedTemplates(feed.extraTemplates);
      setLastUpdated(feed.lastUpdated);
      onNotify(
        `Đã đồng bộ ${BUILTIN_50_TEMPLATES.length + feed.extraTemplates.length + customTemplates.length} mẫu CapCut thịnh hành (${feed.lastUpdated})!`
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveNewTemplate = () => {
    if (!newName.trim()) {
      onNotify('Vui lòng nhập tên mẫu CapCut mới');
      return;
    }
    const created: CapCutTemplate = {
      id: uid('tpl_custom'),
      code: `#${allTemplates.length + 1}`,
      name: newName.trim(),
      category: newCategory,
      tag: 'MỚI',
      uses: 'Mới đăng',
      aspectRatio: '9:16',
      duration: 14,
      slotCount: 5,
      filter: 'teal-orange',
      transition: 'zoom-in',
      motion: 'ken-burns',
      speedCurve: 'hero-time',
      effect: newEffect,
      effectLabel: newEffect,
      bpm: 128,
      musicLabel: newBgm,
      cutPattern: [2.2, 1.4, 1.4, 2.4, 3.0],
      textAnimation: 'karaoke',
      textColor: '#FFFFFF',
      highlightColor: '#00D4C8',
      badgeText: newBadge.trim() || 'DAKKEN TREND',
      badgeBg: '#00D4C8',
      bgm: newBgm,
      captionLines: newCaption
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
      previewImage: '/samples/saigon_sunset.jpg',
      previewGradient: 'linear-gradient(135deg,#0f3a44,#00d4c8)',
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setCustomTemplates(saveCustomTemplate(created));
    setNewName('');
    setShowUploadBox(false);
    onNotify(`Đã đăng tải mẫu "${created.name}" vào kho thịnh hành!`);
  };

  return (
    <>
      <div className="panel-card" style={{ gap: 8 }}>
        <div className="panel-card-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Flame size={13} color="#f59e0b" /> {allTemplates.length} Mẫu CapCut Thịnh Hành
          </span>
          <span style={{ fontSize: 10, color: '#00d4c8' }}>Cập nhật: {lastUpdated}</span>
        </div>

        <div style={{ display: 'flex', gap: 5 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={13}
              color="#656f82"
              style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              id="template-search-input"
              className="input-box"
              style={{ paddingLeft: 28 }}
              placeholder="Tìm mẫu, nhạc, hiệu ứng..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            id="btn-sync-templates"
            className="btn btn-icon"
            onClick={() => void handleRefreshFeed()}
            disabled={syncing}
            title="Cập nhật mẫu thịnh hành mới nhất"
          >
            <RefreshCw size={13} />
          </button>
          <button
            className={`btn btn-icon ${showUploadBox ? 'btn-amber' : ''}`}
            onClick={() => setShowUploadBox((v) => !v)}
            title="Đăng tải thêm mẫu CapCut mới"
          >
            <Upload size={13} />
          </button>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11, color: '#9ba4b5', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={keepMedia}
            onChange={(e) => setKeepMedia(e.target.checked)}
          />
          <span>Lồng vào video/ảnh của tôi (giữ nguyên nhịp cắt & hiệu ứng mẫu)</span>
        </label>

        {showUploadBox && (
          <div
            style={{
              padding: 9,
              borderRadius: 8,
              background: '#0e1117',
              border: '1px solid rgba(245,158,11,0.35)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, color: '#f59e0b' }}>
              Đăng tải Mẫu CapCut Mới
            </div>
            <input
              className="input-box"
              placeholder="Tên mẫu (vd: Giật nhạc Dakken 2026)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <div className="two-col">
              <select
                className="select-box"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as Exclude<TemplateCategory, 'all'>)}
              >
                {TEMPLATE_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <select
                className="select-box"
                value={newEffect}
                onChange={(e) => setNewEffect(e.target.value as EffectPreset)}
              >
                <option value="beat-shake">Giật Bass Shake</option>
                <option value="flash-white">Chớp Trắng Flash</option>
                <option value="rgb-glitch">RGB Glitch</option>
                <option value="film-frame">Khung Phim Kodak 98</option>
                <option value="cinema-bars">Khung Điện Ảnh 2.39:1</option>
                <option value="light-leaks">Tia Nắng Light Leak</option>
              </select>
            </div>
            <div className="two-col">
              <select
                className="select-box"
                value={newBgm}
                onChange={(e) => setNewBgm(e.target.value as SynthPresetId)}
              >
                <option value="vinahouse-drop">Vinahouse Giật Nhạc</option>
                <option value="velocity-phonk">Velocity Phonk 808</option>
                <option value="nature-flute">Sáo Trúc Tây Nguyên</option>
                <option value="travel-acoustic">Acoustic Du Lịch</option>
                <option value="romantic-piano">Piano Lãng Mạn</option>
              </select>
              <input
                className="input-box"
                placeholder="Nhãn nổi bật"
                value={newBadge}
                onChange={(e) => setNewBadge(e.target.value)}
              />
            </div>
            <textarea
              className="textarea-box"
              style={{ minHeight: 44 }}
              value={newCaption}
              onChange={(e) => setNewCaption(e.target.value)}
              placeholder="Các dòng chữ mẫu (mỗi dòng 1 cảnh)..."
            />
            <button className="btn btn-amber btn-sm btn-full" onClick={handleSaveNewTemplate}>
              <Sparkles size={12} /> Lưu vào kho Mẫu thịnh hành
            </button>
          </div>
        )}
      </div>

      {/* Category Filter Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {TEMPLATE_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            className={`btn btn-sm ${category === cat.id ? 'btn-primary' : ''}`}
            style={{ padding: '4px 8px', fontSize: 10.5 }}
            onClick={() => setCategory(cat.id)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* 56 CapCut-Faithful Trending Template Cards with Speed Curve & Beat-Cut Bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {filtered.map((tpl) => {
          const isPreviewing = previewingId === tpl.id;
          const curveMeta = SPEED_CURVES[tpl.speedCurve || 'none'];
          return (
            <div key={tpl.id} className="media-card" style={{ flexDirection: 'row', gap: 0 }}>
              {/* Visual Preview with Real Photo + Filter + Graceful Gradient Fallback */}
              <div
                style={{
                  width: 98,
                  minHeight: 102,
                  position: 'relative',
                  flexShrink: 0,
                  overflow: 'hidden',
                  background: tpl.previewGradient,
                }}
              >
                <img
                  src={tpl.previewImage}
                  alt={tpl.name}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    filter: PREVIEW_FILTERS[tpl.filter] || 'none',
                    opacity: 0.9,
                    display: 'block',
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    top: 4,
                    left: 4,
                    fontSize: 8.5,
                    fontWeight: 800,
                    background: 'rgba(11,13,17,0.85)',
                    color: '#f59e0b',
                    padding: '1px 5px',
                    borderRadius: 3,
                  }}
                >
                  {tpl.code} {tpl.tag}
                </span>
                <span
                  style={{
                    position: 'absolute',
                    top: 22,
                    left: 4,
                    fontSize: 8,
                    fontWeight: 700,
                    background: 'rgba(0,0,0,0.68)',
                    color: '#e2e8f0',
                    padding: '1px 4px',
                    borderRadius: 3,
                  }}
                >
                  {tpl.uses} dùng
                </span>
                <span
                  style={{
                    position: 'absolute',
                    bottom: 4,
                    left: 4,
                    right: 4,
                    fontSize: 8.5,
                    fontWeight: 800,
                    textAlign: 'center',
                    background: tpl.badgeBg,
                    color: '#061314',
                    padding: '1px 4px',
                    borderRadius: 3,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {tpl.badgeText}
                </span>
              </div>

              {/* Template Details: FX + Speed Curve SVG + Beat Timeline Bar + Music + Apply */}
              <div style={{ flex: 1, padding: '6px 8px', minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 4 }}>
                <div>
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: '#f3f5f8',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    title={tpl.name}
                  >
                    {tpl.name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, marginTop: 2 }}>
                    <span style={{ fontSize: 9.5, color: '#00d4c8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {tpl.effectLabel} • {tpl.slotCount} ảnh/clip
                    </span>
                    <span
                      title={`Đường cong tốc độ: ${curveMeta.label} (${curveMeta.desc})`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        background: 'rgba(245,158,11,0.12)',
                        border: '1px solid rgba(245,158,11,0.32)',
                        borderRadius: 4,
                        padding: '1px 4px',
                        fontSize: 8.5,
                        color: '#fbbf24',
                        flexShrink: 0,
                      }}
                    >
                      <svg width={24} height={9} viewBox="0 0 88 28">
                        <path
                          d={buildCurveSvgPath(tpl.speedCurve || 'none', 88, 28)}
                          fill="none"
                          stroke="#fbbf24"
                          strokeWidth="4.5"
                          strokeLinecap="round"
                        />
                      </svg>
                      {curveMeta.label.split(' ')[0]}
                    </span>
                  </div>

                  {/* Proportional Mini Beat-Cut Timeline Strip */}
                  <div style={{ display: 'flex', gap: 2, height: 4, marginTop: 4, borderRadius: 2, overflow: 'hidden' }}>
                    {tpl.cutPattern.map((seg, i) => (
                      <div
                        key={i}
                        style={{
                          flex: seg,
                          background: i % 2 === 0 ? '#00d4c8' : '#f59e0b',
                          opacity: i === 0 ? 0.95 : 0.72,
                        }}
                        title={`Nhịp ${i + 1}: ${seg}s`}
                      />
                    ))}
                  </div>

                  <div style={{ fontSize: 9.5, color: '#9ba4b5', marginTop: 3 }}>
                    ♪ {tpl.musicLabel} ({tpl.bpm} BPM) • {tpl.aspectRatio} • {tpl.duration}s
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 5 }}>
                  <button
                    className={`btn btn-sm ${isPreviewing ? 'btn-amber' : ''}`}
                    style={{ padding: '3px 7px', fontSize: 10 }}
                    onClick={() => handleToggleMusicPreview(tpl)}
                    title="Nghe thử nhạc nền của mẫu này"
                  >
                    {isPreviewing ? <Square size={10} /> : <Volume2 size={10} />}
                    {isPreviewing ? 'Dừng' : 'Nhạc'}
                  </button>
                  <button
                    id={`apply-tpl-${tpl.id}`}
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1, padding: '3px 7px', fontSize: 10.5 }}
                    onClick={() => {
                      if (audioPreviewRef.current) {
                        audioPreviewRef.current.pause();
                        setPreviewingId(null);
                      }
                      onApplyTemplate(tpl, keepMedia);
                    }}
                  >
                    <Play size={10} fill="currentColor" /> Dùng mẫu ngay
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
};
