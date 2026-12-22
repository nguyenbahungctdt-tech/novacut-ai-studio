import React, { useEffect, useMemo, useState } from 'react';
import { Flame, RefreshCw, Search, Upload, Sparkles, Play } from 'lucide-react';
import {
  BUILTIN_50_TEMPLATES,
  fetchTrendingTemplateFeed,
  loadCustomTemplates,
  saveCustomTemplate,
  TEMPLATE_CATEGORIES,
  type CapCutTemplate,
  type TemplateCategory,
} from '../../utils/capcutTemplates';
import { uid } from '../../utils/time';

interface TemplatesPanelProps {
  onApplyTemplate: (template: CapCutTemplate, keepExistingMedia: boolean) => void;
  onNotify: (msg: string) => void;
}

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

  // Quick custom template uploader state
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<Exclude<TemplateCategory, 'all'>>('travel');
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
      if (q && !t.name.toLowerCase().includes(q) && !t.badgeText.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [allTemplates, category, search]);

  const handleRefreshFeed = async (silent = false) => {
    setSyncing(true);
    try {
      const feed = await fetchTrendingTemplateFeed();
      setFeedTemplates(feed.extraTemplates);
      setLastUpdated(feed.lastUpdated);
      if (!silent) {
        onNotify(
          `Đã đồng bộ kho ${BUILTIN_50_TEMPLATES.length + feed.extraTemplates.length + customTemplates.length} mẫu CapCut thịnh hành (${feed.lastUpdated})!`
        );
      }
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    let active = true;
    void fetchTrendingTemplateFeed().then((feed) => {
      if (!active) return;
      setFeedTemplates(feed.extraTemplates);
      setLastUpdated(feed.lastUpdated);
    });
    return () => {
      active = false;
    };
  }, []);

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
      duration: 18,
      filter: 'teal-orange',
      transition: 'zoom-in',
      motion: 'ken-burns',
      textAnimation: 'karaoke',
      textColor: '#FFFFFF',
      highlightColor: '#00D4C8',
      badgeText: newBadge.trim() || 'DAKKEN TREND',
      badgeBg: '#00D4C8',
      bgm: 'upbeat-vlog',
      captionLines: newCaption
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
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
              placeholder="Tìm trong 50 mẫu hot..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            id="btn-sync-templates"
            className="btn btn-icon"
            onClick={() => void handleRefreshFeed(false)}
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
          <span>Giữ nguyên video/ảnh của tôi và lồng phong cách mẫu</span>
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
              Đăng tải Mẫu CapCut Mới vào kho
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
              <input
                className="input-box"
                placeholder="Nhãn nổi bật"
                value={newBadge}
                onChange={(e) => setNewBadge(e.target.value)}
              />
            </div>
            <textarea
              className="textarea-box"
              style={{ minHeight: 48 }}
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

      {/* 50 CapCut Templates Grid */}
      <div className="media-grid">
        {filtered.map((tpl) => (
          <div key={tpl.id} className="media-card">
            <div
              className="media-thumb"
              style={{
                background: tpl.previewGradient,
                flexDirection: 'column',
                padding: 8,
                alignItems: 'flex-start',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  className="media-tag ai"
                  style={{ position: 'static', fontSize: 8.5, padding: '2px 5px' }}
                >
                  {tpl.code} {tpl.tag}
                </span>
                <span
                  style={{
                    fontSize: 9,
                    fontFamily: 'var(--font-mono)',
                    background: 'rgba(0,0,0,0.62)',
                    padding: '1px 5px',
                    borderRadius: 3,
                    color: '#fff',
                  }}
                >
                  {tpl.aspectRatio}
                </span>
              </div>

              <div
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  color: '#fff',
                  textShadow: '0 1px 4px rgba(0,0,0,0.8)',
                  lineHeight: 1.25,
                }}
              >
                {tpl.badgeText}
              </div>

              <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.85)' }}>
                  {tpl.uses} dùng
                </span>
                <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: '#fff' }}>
                  {tpl.duration}s
                </span>
              </div>
            </div>

            <div className="media-info" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 5 }}>
              <span className="media-name" title={tpl.name} style={{ fontWeight: 700 }}>
                {tpl.name}
              </span>
              <button
                id={`apply-tpl-${tpl.id}`}
                className="btn btn-primary btn-sm btn-full"
                style={{ padding: '4px 6px', fontSize: 10.5 }}
                onClick={() => onApplyTemplate(tpl, keepMedia)}
              >
                <Play size={10} fill="currentColor" /> Dùng mẫu ngay
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
};
