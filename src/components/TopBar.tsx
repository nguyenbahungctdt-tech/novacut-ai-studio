import React, { useRef } from 'react';
import {
  Scissors,
  Undo2,
  Redo2,
  Download,
  KeyRound,
  Save,
  FolderOpen,
  Globe,
  Sparkles,
} from 'lucide-react';
import { type AspectRatio, ASPECT_DIMENSIONS, type LanguageCode } from '../types/editor';
import type { TranslationDict } from '../i18n/translations';

interface TopBarProps {
  projectTitle: string;
  onChangeTitle: (val: string) => void;
  aspectRatio: AspectRatio;
  onChangeAspectRatio: (ratio: AspectRatio) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  lang: LanguageCode;
  onToggleLang: () => void;
  onOpenSettings: () => void;
  onOpenGeminiConnect: () => void;
  geminiConnected: boolean;
  onOpenExport: () => void;
  onSaveJson: () => void;
  onLoadJson: (file: File) => void;
  hasApiKeys: boolean;
  t: TranslationDict;
}

export const TopBar: React.FC<TopBarProps> = ({
  projectTitle,
  onChangeTitle,
  aspectRatio,
  onChangeAspectRatio,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  lang,
  onToggleLang,
  onOpenSettings,
  onOpenGeminiConnect,
  geminiConnected,
  onOpenExport,
  onSaveJson,
  onLoadJson,
  hasApiKeys,
  t,
}) => {
  const jsonRef = useRef<HTMLInputElement>(null);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand-mark">
          <div className="brand-icon">
            <Scissors size={16} strokeWidth={2.5} />
          </div>
          <h1 className="brand-title">{t.appName}</h1>
          <span className="brand-badge">STUDIO</span>
        </div>

        <input
          id="project-title-input"
          className="project-title-input"
          value={projectTitle}
          onChange={(e) => onChangeTitle(e.target.value)}
          aria-label="Tên dự án"
        />
      </div>

      <div className="topbar-center">
        <button
          id="btn-undo"
          className="btn btn-icon hide-mobile"
          disabled={!canUndo}
          onClick={onUndo}
          title={`${t.undo} (Ctrl+Z)`}
        >
          <Undo2 size={14} />
        </button>
        <button
          id="btn-redo"
          className="btn btn-icon hide-mobile"
          disabled={!canRedo}
          onClick={onRedo}
          title={`${t.redo} (Ctrl+Y)`}
        >
          <Redo2 size={14} />
        </button>

        <div className="tool-divider hide-mobile" />

        <select
          id="aspect-ratio-select"
          className="select-pill"
          value={aspectRatio}
          onChange={(e) => onChangeAspectRatio(e.target.value as AspectRatio)}
          title="Tỷ lệ khung hình"
        >
          {(Object.keys(ASPECT_DIMENSIONS) as AspectRatio[]).map((ratio) => (
            <option key={ratio} value={ratio}>
              {ASPECT_DIMENSIONS[ratio].label}
            </option>
          ))}
        </select>
      </div>

      <div className="topbar-right">
        <button
          id="btn-lang-toggle"
          className="btn btn-sm hide-mobile"
          onClick={onToggleLang}
          title="Chuyển ngôn ngữ giao diện VI / EN"
        >
          <Globe size={13} /> {lang.toUpperCase()}
        </button>

        <button className="btn btn-sm hide-mobile" onClick={onSaveJson} title={t.saveProject}>
          <Save size={13} /> {t.saveProject}
        </button>

        <button
          className="btn btn-sm hide-mobile"
          onClick={() => jsonRef.current?.click()}
          title={t.loadProject}
        >
          <FolderOpen size={13} />
        </button>
        <input
          ref={jsonRef}
          type="file"
          accept=".json"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onLoadJson(f);
            e.target.value = '';
          }}
        />

        <button
          id="btn-gemini-connect-top"
          className={`btn btn-sm ${geminiConnected ? 'btn-primary' : 'btn-amber'}`}
          onClick={onOpenGeminiConnect}
          title="Kết nối AI Đa cổng: APIZ (VNĐ/VietQR), Gemini Helium/Neon, Omni 1.2 Flash & Custom"
        >
          <Sparkles size={13} />{' '}
          <span className="hide-mobile">{geminiConnected ? 'AI Đã Kết Nối ✓' : 'Kết nối AI'}</span>
        </button>

        <button
          id="btn-api-settings"
          className={`btn btn-sm ${hasApiKeys ? 'btn-ghost' : ''}`}
          onClick={onOpenSettings}
          title={t.apiSettings}
        >
          <KeyRound size={13} /> <span className="hide-mobile">{t.apiSettings}</span>
        </button>

        <button
          id="btn-open-export"
          className="btn btn-primary"
          onClick={onOpenExport}
        >
          <Download size={14} /> {t.exportVideo}
        </button>
      </div>
    </header>
  );
};
