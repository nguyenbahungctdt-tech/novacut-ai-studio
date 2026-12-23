import React, { useRef, useState } from 'react';
import {
  Sparkles,
  Clapperboard,
  Upload,
  Loader2,
  Clock,
  Film,
  FileText,
  Volume2,
  Plus,
  Trash2,
  Camera,
  Wand2,
  Settings,
  Copy,
  ChevronDown,
  ChevronRight,
  ClipboardPaste,
  Link2,
} from 'lucide-react';
import type {
  AiRenderMode,
  AiVideoStyle,
  ApiSettings,
  AspectRatio,
  CameraMotion,
  CharacterAction,
  LightingMood,
  MediaAsset,
  ShotType,
} from '../../types/editor';
import {
  generateGeminiStoryboardWithThoughts,
  generateLongFormAiVideo,
  type EditableScriptScene,
  type LongFormAiVideoResult,
  type ScriptGenre,
} from '../../utils/aiVideoEngine';
import {
  buildDirectorPrompt,
  detectActiveVideoProvider,
  getEnvironmentStockQuery,
  requestRealCloudVideo,
  requestSceneStockVideo,
  type GeminiDirectorNotes,
} from '../../utils/aiDirectorApi';
import { DIRECTOR_PRESET_CATEGORIES } from '../../utils/directorPresets';
import {
  buildContinuationPrompt,
  downloadDataUrl,
  extractVideoLastFrame,
} from '../../utils/videoChainEngine';
import { getVoiceById, VOICE_CAST } from '../../utils/voiceCast';
import { speakBrowserPreview } from '../../utils/ttsEngine';
import { uid } from '../../utils/time';

interface AiVideoPanelProps {
  assets: MediaAsset[];
  aspectRatio: AspectRatio;
  apiSettings: ApiSettings;
  onChangeAspectRatio?: (ratio: AspectRatio) => void;
  onUploadFiles: (files: FileList) => void;
  onOpenSettings?: () => void;
  onOpenGeminiConnect?: () => void;
  onLongFormGenerated: (
    result: LongFormAiVideoResult,
    options: { replaceTimeline: boolean; includeBgm: boolean }
  ) => void;
  onNotify: (msg: string) => void;
}

const STYLES: { id: AiVideoStyle; label: string; desc: string }[] = [
  { id: 'cinematic', label: 'Điện ảnh ARRI 4K', desc: 'Khung 2.39:1 & màu Kodak' },
  { id: 'documentary', label: 'Du lịch Thực tế', desc: 'Ánh sáng tự nhiên sắc nét' },
  { id: 'anime', label: 'Hoàng hôn Vàng', desc: 'Tông nắng ấm rực rỡ' },
  { id: 'cyberpunk', label: 'Phố Đêm Neon', desc: 'Mưa đêm bokeh phản chiếu' },
  { id: 'dreamscape', label: 'Săn Mây Aerial', desc: 'Sương mù thể tích sâu' },
  { id: 'product', label: 'Quảng cáo Tour', desc: 'HDR thương mại sắc nét' },
];

const GENRES: { id: ScriptGenre; label: string }[] = [
  { id: 'travel-dialogue', label: 'Phim Du lịch đa góc máy & nhân vật' },
  { id: 'cinema-story', label: 'Phim ngắn Kể chuyện điện ảnh' },
  { id: 'documentary', label: 'Phim Tài liệu & Chuyên gia' },
  { id: 'viral-promo', label: 'Quảng cáo Tour / Sản phẩm Viral' },
  { id: 'podcast-duo', label: 'Đối thoại Podcast 2–3 nhân vật' },
];

const DURATION_PRESETS = [
  { sec: 60, label: '1 phút' },
  { sec: 120, label: '2 phút' },
  { sec: 180, label: '3 phút' },
  { sec: 240, label: '4 phút' },
  { sec: 300, label: '5 phút' },
];

const SHOT_OPTIONS: ShotType[] = ['DRONE', 'EWS', 'WS', 'MS', 'CU', 'ECU', 'POV', 'OTS'];
const LIGHTING_OPTIONS: { id: LightingMood; label: string }[] = [
  { id: 'golden-hour', label: 'Nắng vàng (Golden Hour)' },
  { id: 'volumetric-fog', label: 'Sương mù thể tích' },
  { id: 'blue-hour', label: 'Chạng vạng (Blue Hour)' },
  { id: 'neon-rain', label: 'Mưa đêm Neon' },
  { id: 'natural-day', label: 'Ánh sáng ban ngày' },
  { id: 'studio-key', label: 'Đèn Studio 3 điểm' },
];

const ACTION_OPTIONS: { id: CharacterAction; label: string }[] = [
  { id: 'walk', label: 'Bước đi / Leo núi' },
  { id: 'row-boat', label: 'Chèo thuyền trên hồ' },
  { id: 'sit-coffee', label: 'Ngồi uống cà phê' },
  { id: 'point', label: 'Chỉ tay ngắm cảnh/thác' },
  { id: 'campfire', label: 'Ngồi bên lửa trại' },
  { id: 'stroll-night', label: 'Dạo chợ đêm đèn lồng' },
  { id: 'podcast-talk', label: 'Thu âm Podcast' },
  { id: 'wave', label: 'Vẫy tay chào / Kết phim' },
  { id: 'present', label: 'Dẫn chuyện linh hoạt' },
];

const IDEA_SUGGESTIONS = [
  'Du Lịch Dakken 3 ngày 2 đêm: flycam săn mây bình minh, chèo thuyền trên mặt hồ ngọc, thác rừng nguyên sinh và quán cà phê đèn vàng',
  'Phim ngắn 2 người bạn phượt xuyên Việt từ Vịnh Hạ Long đến Sài Gòn về đêm theo phong cách ARRI 4K',
  'Quảng cáo tour nghỉ dưỡng sinh thái cao cấp với góc quay Drone, nắng vàng và lời bình chuyên gia',
];

function formatMinutesLabel(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s} giây`;
  return s === 0 ? `${m} phút (${sec}s)` : `${m}p ${s}s`;
}

export const AiVideoPanel: React.FC<AiVideoPanelProps> = ({
  assets,
  aspectRatio,
  apiSettings,
  onChangeAspectRatio,
  onUploadFiles,
  onOpenSettings,
  onOpenGeminiConnect,
  onLongFormGenerated,
  onNotify,
}) => {
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const [idea, setIdea] = useState(IDEA_SUGGESTIONS[0]);
  const [characterLock, setCharacterLock] = useState(
    'Young Vietnamese traveler in beige linen jacket, natural hair moving in the wind'
  );
  const [openCategoryId, setOpenCategoryId] = useState<string>('travel');
  const [renderMode, setRenderMode] = useState<AiRenderMode>('photoreal-cinema');
  const [genre, setGenre] = useState<ScriptGenre>('travel-dialogue');
  const [style, setStyle] = useState<AiVideoStyle>('cinematic');
  const [cameraMode, setCameraMode] = useState<'auto' | CameraMotion>('auto');
  const [duration, setDuration] = useState(180);
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>(() =>
    assets
      .filter((a) => (a.type === 'image' || a.type === 'video') && a.sourceTag === 'upload')
      .map((a) => a.id)
  );
  const [scriptScenes, setScriptScenes] = useState<EditableScriptScene[]>([]);
  const [geminiNotes, setGeminiNotes] = useState<GeminiDirectorNotes | null>(null);
  const [usedRealGemini, setUsedRealGemini] = useState(false);
  const [writingScript, setWritingScript] = useState(false);
  const [busySceneId, setBusySceneId] = useState<string | null>(null);

  const [includeSubtitles, setIncludeSubtitles] = useState(true);
  const [includeNarration, setIncludeNarration] = useState(true);
  const [includeBgm, setIncludeBgm] = useState(true);
  const [replaceTimeline, setReplaceTimeline] = useState(true);
  const [autoFetchKeyframes, setAutoFetchKeyframes] = useState(true);

  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');

  const visualAssets = assets.filter((a) => a.type === 'image' || a.type === 'video');
  const activeProvider = detectActiveVideoProvider(apiSettings);
  const geminiConnected = Boolean(
    apiSettings.apizApiKey?.trim() ||
      apiSettings.geminiApiKey?.trim() ||
      (apiSettings.customApiBaseUrl?.trim() && apiSettings.customApiKey?.trim())
  );

  const handlePasteImageFromClipboard = async () => {
    try {
      const items = await navigator.clipboard?.read?.();
      if (!items) {
        onNotify('Nhấn Ctrl+V sau khi copy ảnh để dán trực tiếp vào khung tham chiếu!');
        return;
      }
      for (const item of items) {
        const imgType = item.types.find((t) => t.startsWith('image/'));
        if (imgType) {
          const blob = await item.getType(imgType);
          const file = new File([blob], `dan-anh-${Date.now()}.png`, { type: imgType });
          const dt = new DataTransfer();
          dt.items.add(file);
          onUploadFiles(dt.files);
          onNotify('Đã dán ảnh tham chiếu từ clipboard!');
          return;
        }
      }
      onNotify('Chưa thấy ảnh trong clipboard — hãy copy 1 ảnh rồi bấm lại!');
    } catch {
      onNotify('Trình duyệt cần cấp quyền clipboard — bạn cũng có thể nhấn nút + Tải tệp.');
    }
  };

  const handleCopyPromptForExternalAi = (target: 'gemini' | 'chatgpt') => {
    const promptText = `## NHIỆM VỤ: ĐẠO DIỄN VIDEO AI CHUYÊN NGHIỆP (${aspectRatio} • ${formatMinutesLabel(duration)})
Ý tưởng: ${idea.trim()}
Khóa nhân vật đồng nhất: ${characterLock.trim() || 'Tự thiết kế nhân vật Việt Nam sống động'}
Thể loại: ${genre} | Phong cách: ${style}
Hãy suy nghĩ mạch truyện 3 hồi, viết Storyboard chi tiết bằng Tiếng Việt (gồm: Tiêu đề cảnh, Lời thoại tự nhiên, Cử động nhân vật, Cỡ cảnh DRONE/WS/MS/CU, Ánh sáng, Chuyển động máy quay) và kèm prompt Tiếng Anh chuẩn tạo video thật (Gemini Omni 1.2 Flash / Kling / Veo / Seedance) có âm thanh & lip-sync.`;
    void navigator.clipboard?.writeText(promptText);
    const url = target === 'chatgpt' ? 'https://chatgpt.com/' : 'https://gemini.google.com/';
    window.open(url, '_blank', 'noopener,noreferrer');
    onNotify(`Đã copy Prompt + Khóa nhân vật & mở ${target === 'chatgpt' ? 'ChatGPT' : 'Gemini'} — bấm Ctrl+V để gửi!`);
  };

  const toggleSelectAsset = (id: string) => {
    setSelectedMediaIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleWriteAiScript = async () => {
    if (!idea.trim()) {
      onNotify('Hãy nhập ý tưởng trước để Gemini suy nghĩ & viết Storyboard!');
      return null;
    }
    setWritingScript(true);
    setStatusText(
      geminiConnected
        ? 'Gemini đang suy nghĩ mạch truyện & thiết kế nhân vật...'
        : 'Đang dựng bản nháp Storyboard đạo diễn...'
    );
    try {
      const chosenAssets = visualAssets.filter((a) => selectedMediaIds.includes(a.id));
      const res = await generateGeminiStoryboardWithThoughts({
        idea: idea.trim(),
        genre,
        style,
        totalDuration: duration,
        characterLock: characterLock.trim() || undefined,
        attachedMedia: chosenAssets,
        apiSettings,
      });
      setGeminiNotes(res.directorNotes);
      setUsedRealGemini(res.usedRealGemini);
      if (res.directorNotes.characterSheet) {
        setCharacterLock(res.directorNotes.characterSheet);
      }
      setScriptScenes(res.scenes.map((s) => ({ ...s, renderMode })));
      onNotify(
        res.usedRealGemini
          ? `Gemini (${res.directorNotes.modelUsed}) đã suy nghĩ xong & dựng Storyboard ${res.scenes.length} cảnh!`
          : `Đã tạo bản nháp ${res.scenes.length} cảnh. Đăng nhập Gemini để AI suy nghĩ sâu & tạo đúng ý bạn!`
      );
      return res;
    } finally {
      setWritingScript(false);
      setStatusText('');
    }
  };

  /**
   * 1-CLICK GEMINI FILMMAKER PIPELINE:
   * Connect check -> Gemini Thinking Script -> Character Sheet -> Real Keyframes (or Veo MP4) -> Vietnamese Dubbing -> Karaoke Subtitles -> Timeline!
   */
  const handleGeminiOneClickFilm = async () => {
    if (!geminiConnected) {
      onOpenGeminiConnect?.();
      onNotify('Hãy đăng nhập Google Gemini để kích hoạt quy trình tạo phim AI 1 chạm!');
      return;
    }
    if (!idea.trim()) {
      onNotify('Hãy nhập ý tưởng phim trước!');
      return;
    }
    setGenerating(true);
    setProgress(8);
    setStatusText('Bước 1/4: Gemini đang suy nghĩ mạch truyện & khóa ngoại hình nhân vật...');
    try {
      const draftRes = await handleWriteAiScript();
      const baseScenes = draftRes?.scenes || scriptScenes;
      if (baseScenes.length === 0) return;

      // Optional auto-AI video rendering with TRUE LAST-FRAME SCENE CHAINING (like Gemini Scene Extension!)
      const scenesReady = [...baseScenes];
      if (apiSettings.geminiAutoVeo) {
        let prevLastFrame: string | undefined;
        let prevScene: EditableScriptScene | undefined;
        const maxChain = Math.min(scenesReady.length, 6);
        for (let i = 0; i < maxChain; i++) {
          const sc = scenesReady[i];
          setProgress(20 + Math.round((i / maxChain) * 35));
          setStatusText(
            prevLastFrame
              ? `Bước 2/4: Đang nối liền mạch từ khung cuối cảnh ${i} → cảnh ${i + 1}/${maxChain}...`
              : `Bước 2/4: Đang render Video AI cảnh ${i + 1}/${maxChain}...`
          );
          const chainPrompt =
            prevScene && prevLastFrame
              ? buildContinuationPrompt({
                  prevTitle: prevScene.title,
                  prevAction: prevScene.actionDesc || prevScene.visualBrief,
                  nextTitle: sc.title,
                  nextAction: sc.actionDesc || sc.visualBrief,
                  characterLock: draftRes?.directorNotes.characterSheet || characterLock.trim() || undefined,
                })
              : sc.directorPrompt || sc.visualBrief;
          try {
            const vRes = await requestRealCloudVideo({
              prompt: chainPrompt,
              imageUrl: prevLastFrame || sc.generatedImageUrl,
              aspectRatio,
              duration: 6,
              apiSettings,
              onStatus: (m) => setStatusText(m),
            });
            scenesReady[i] = {
              ...sc,
              generatedVideoUrl: vRes.videoUrl,
              generatedImageUrl: prevLastFrame || sc.generatedImageUrl,
              videoSourceKind: 'ai-mp4',
            };
            prevScene = scenesReady[i];
            // Extract exact final frame of this clip to seed the next clip seamlessly!
            const extracted = await extractVideoLastFrame(vRes.videoUrl);
            prevLastFrame = extracted || undefined;
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Video AI cần bật thanh toán';
            onNotify(`Cảnh ${i + 1}: ${msg} — tự động chuyển sang Video Stock / Hoạt cảnh sống!`);
          }
        }
      }

      const chosenAssets = visualAssets.filter((a) => selectedMediaIds.includes(a.id));
      const result = await generateLongFormAiVideo({
        prompt: idea.trim(),
        style,
        renderMode,
        characterLock: draftRes?.directorNotes.characterSheet || characterLock.trim() || undefined,
        autoFetchKeyframes: true,
        cameraMode,
        totalDuration: duration,
        aspectRatio,
        selectedMediaAssets: chosenAssets,
        customScenes: scenesReady,
        includeSubtitles,
        includeNarration,
        includeBgm,
        apiSettings,
        onProgress: (p, txt) => {
          setProgress(Math.max(40, p));
          setStatusText(txt);
        },
      });
      setScriptScenes(result.scenes);
      onLongFormGenerated(result, { replaceTimeline, includeBgm });
      const mp4Count = result.scenes.filter((s) => s.videoSourceKind === 'ai-mp4').length;
      const stockCount = result.scenes.filter((s) => s.videoSourceKind === 'stock-video').length;
      const livingCount = result.scenes.filter((s) => s.videoSourceKind === 'living-animation').length;
      onNotify(
        `Hoàn tất VIDEO chuyển động (${mp4Count} AI MP4 • ${stockCount} Stock Video • ${livingCount} Hoạt cảnh sống) + lồng tiếng & phụ đề!`
      );
    } finally {
      setGenerating(false);
      setProgress(0);
      setStatusText('');
    }
  };

  const updateScene = (id: string, patch: Partial<EditableScriptScene>) => {
    setScriptScenes((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleFetchSingleStockVideo = async (sc: EditableScriptScene) => {
    setBusySceneId(sc.id);
    try {
      const sv = await requestSceneStockVideo({
        searchQuery: getEnvironmentStockQuery(sc.environment, `${idea} ${sc.title}`),
        fallbackQuery: getEnvironmentStockQuery(sc.environment, ''),
        aspectRatio,
        apiSettings,
      });
      if (sv.videoUrl) {
        updateScene(sc.id, {
          generatedVideoUrl: sv.videoUrl,
          generatedImageUrl: sv.posterUrl || sc.generatedImageUrl,
          videoSourceKind: 'stock-video',
          keyframeCredit: sv.credit,
        });
        onNotify(`Đã tìm được VIDEO thật cho ${sc.title} (${sv.credit})!`);
      } else {
        updateScene(sc.id, {
          videoSourceKind: 'living-animation',
          keyframeCredit: 'Hoạt cảnh sống 2D/Parallax',
        });
        onNotify('Không tìm thấy stock video ngoài — dùng Hoạt cảnh sống nhân vật & bối cảnh chuyển động!');
      }
    } finally {
      setBusySceneId(null);
    }
  };

  const handleRenderSingleCloudVideo = async (sc: EditableScriptScene) => {
    if (!activeProvider.hasCloudMp4) {
      onNotify('Hãy thêm Fal.ai Key (Kling/Veo 3.1/Wan 3.0) hoặc Runway Gen-4 Key trong Cài đặt AI!');
      onOpenSettings?.();
      return;
    }
    setBusySceneId(sc.id);
    try {
      const prompt = buildDirectorPrompt({
        shotType: sc.shotType || 'WS',
        lensSpec: sc.lensSpec || '35mm f/1.4 Cinema',
        subjectAction: sc.actionDesc || sc.visualBrief,
        environment: sc.environment,
        visualBrief: sc.visualBrief,
        camera: sc.camera,
        lighting: sc.lighting || 'golden-hour',
        style,
        characterLock: characterLock.trim() || undefined,
      });
      const res = await requestRealCloudVideo({
        prompt,
        imageUrl: sc.generatedImageUrl,
        aspectRatio,
        duration: 5,
        apiSettings,
        onStatus: (msg) => setStatusText(msg),
      });
      updateScene(sc.id, {
        generatedVideoUrl: res.videoUrl,
        directorPrompt: prompt,
      });
      onNotify(`Đã render xong Video AI MP4 thật cho ${sc.title} (${res.providerLabel})!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi render video AI.');
    } finally {
      setBusySceneId(null);
      setStatusText('');
    }
  };

  const handleAddBlankScene = () => {
    const idx = scriptScenes.length;
    const nextVoice = VOICE_CAST[idx % VOICE_CAST.length].id;
    setScriptScenes((prev) => [
      ...prev,
      {
        id: uid('sc'),
        index: idx,
        title: `Cảnh ${idx + 1}: Phân cảnh mới`,
        speakerVoiceId: nextVoice,
        dialogue: 'Nhập lời thoại tự nhiên cho phân cảnh này...',
        visualBrief: 'Chủ thể bước đi chậm qua cảnh quan núi mây bình minh, nắng chiếu xuyên sương',
        actionDesc: 'Nhân vật bước đi chậm và xoay nhẹ nhìn khung cảnh, gió thổi nhẹ tóc và áo',
        shotType: 'WS',
        lensSpec: '35mm f/1.4 Cinema',
        lighting: 'golden-hour',
        renderMode,
        duration: 15,
        environment: 'sunrise-bay',
        camera: 'zoom-in',
        transition: 'fade',
        showCharacter: renderMode === '2d-animation',
      },
    ]);
  };

  const handleGenerateVideo = async () => {
    if (!idea.trim() && scriptScenes.length === 0) {
      onNotify('Vui lòng nhập ý tưởng hoặc tạo Storyboard trước');
      return;
    }

    setGenerating(true);
    setProgress(5);
    setStatusText('Khởi tạo Đạo diễn AI & phân cảnh điện ảnh...');

    try {
      const chosenAssets = visualAssets.filter((a) => selectedMediaIds.includes(a.id));
      const result = await generateLongFormAiVideo({
        prompt: idea.trim() || 'Du Lịch Dakken',
        style,
        renderMode,
        characterLock: characterLock.trim() || undefined,
        autoFetchKeyframes,
        cameraMode,
        totalDuration: duration,
        aspectRatio,
        selectedMediaAssets: chosenAssets,
        customScenes: scriptScenes.length > 0 ? scriptScenes : undefined,
        includeSubtitles,
        includeNarration,
        includeBgm,
        apiSettings,
        onProgress: (p, txt) => {
          setProgress(p);
          setStatusText(txt);
        },
      });

      setScriptScenes(result.scenes);
      onLongFormGenerated(result, { replaceTimeline, includeBgm });
      const aiCount = result.scenes.filter((s) => s.videoSourceKind === 'ai-mp4').length;
      const stockCount = result.scenes.filter((s) => s.videoSourceKind === 'stock-video').length;
      const livingCount = result.scenes.filter((s) => s.videoSourceKind === 'living-animation').length;
      onNotify(
        `Đã dựng VIDEO chuyển động ${formatMinutesLabel(
          Math.round(result.totalDuration)
        )} (${aiCount} AI MP4 • ${stockCount} Stock Video • ${livingCount} Hoạt cảnh sống)!`
      );
    } catch {
      onNotify('Không thể tạo video AI. Vui lòng thử lại.');
    } finally {
      setGenerating(false);
      setProgress(0);
      setStatusText('');
    }
  };

  return (
    <>
      {/* Google Gemini Sign-In & 1-Click Filmmaker Card */}
      <div
        className="panel-card"
        style={{
          gap: 7,
          background: geminiConnected
            ? 'linear-gradient(135deg, rgba(56,189,248,0.12), rgba(0,212,200,0.08))'
            : 'linear-gradient(135deg, rgba(245,158,11,0.12), rgba(56,189,248,0.06))',
          borderColor: geminiConnected
            ? 'rgba(56,189,248,0.42)'
            : 'rgba(245,158,11,0.4)',
        }}
      >
        <div className="panel-card-title" style={{ marginBottom: 0 }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: geminiConnected ? '#38bdf8' : '#fbbf24',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Sparkles size={12} />
            {apiSettings.apizApiKey?.trim()
              ? `APIZ VNĐ SẴN SÀNG (${apiSettings.preferredApizVideoModel || 'omni-1.2'})`
              : apiSettings.geminiApiKey?.trim()
              ? `GEMINI ĐÃ KẾT NỐI (${apiSettings.preferredGeminiModel || 'gemini-helium'})`
              : geminiConnected
              ? 'CỔNG AI TÙY CHỈNH SẴN SÀNG'
              : 'CHƯA KẾT NỐI API (DÙNG MIỄN PHÍ)'}
          </span>
          <div style={{ display: 'flex', gap: 4 }}>
            <a
              id="link-gemini-web-panel"
              href="https://gemini.google.com/"
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm btn-ghost"
              style={{ fontSize: 10, padding: '2px 6px', color: '#7dd3fc', textDecoration: 'none' }}
              title="Mở Gemini Web (Helium / 4 Neon)"
            >
              Gemini ↗
            </a>
            {onOpenGeminiConnect && (
              <button
                id="btn-open-gemini-modal"
                className="btn btn-sm btn-ghost"
                style={{ fontSize: 10, padding: '2px 6px', color: '#38bdf8' }}
                onClick={onOpenGeminiConnect}
              >
                {geminiConnected ? 'Đổi cổng' : 'Kết nối AI'}
              </button>
            )}
            {onOpenSettings && (
              <button
                className="btn btn-sm btn-ghost"
                style={{ fontSize: 10, padding: '2px 5px', color: '#9ba4b5' }}
                onClick={onOpenSettings}
                title="Cấu hình thêm APIZ / Kling / Runway / Pexels"
              >
                <Settings size={11} />
              </button>
            )}
          </div>
        </div>
        <div style={{ fontSize: 10.5, color: '#cbd5e1', lineHeight: 1.4 }}>
          {activeProvider.hasCloudMp4
            ? `Đang dùng: ${activeProvider.label}.`
            : 'Hỗ trợ 1 khóa APIZ trả bằng VNĐ (VietQR), Gemini chính hãng, hoặc dùng miễn phí (Stock Video + Hoạt cảnh sống).'}
        </div>
        <button
          id="btn-gemini-one-click"
          className={`btn btn-sm btn-full ${geminiConnected ? 'btn-primary' : 'btn-amber'}`}
          disabled={generating || writingScript}
          onClick={() => void handleGeminiOneClickFilm()}
        >
          <Sparkles size={12} />
          {geminiConnected
            ? '1 Chạm: AI Suy Nghĩ → Tạo Video Hoàn Chỉnh'
            : 'Kết nối AI (APIZ VNĐ / Gemini) → Tạo Video'}
        </button>
      </div>

      {/* Mode Switcher: 3 Genuine Video Modes (zero static slideshows!) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4 }}>
        <button
          id="ai-mode-photoreal"
          className={`btn btn-sm ${renderMode === 'photoreal-cinema' ? 'btn-primary' : ''}`}
          style={{ fontSize: 10, padding: '6px 4px', whiteSpace: 'normal', lineHeight: 1.2 }}
          onClick={() => setRenderMode('photoreal-cinema')}
        >
          <Camera size={11} /> Video Thật / Stock
        </button>
        <button
          id="ai-mode-2d"
          className={`btn btn-sm ${renderMode === '2d-animation' ? 'btn-amber' : ''}`}
          style={{ fontSize: 10, padding: '6px 4px', whiteSpace: 'normal', lineHeight: 1.2 }}
          onClick={() => setRenderMode('2d-animation')}
        >
          <Sparkles size={11} /> Hoạt cảnh Sống
        </button>
        <button
          id="ai-mode-hybrid"
          className={`btn btn-sm ${renderMode === 'hybrid-overlay' ? 'btn-primary' : ''}`}
          style={{ fontSize: 10, padding: '6px 4px', whiteSpace: 'normal', lineHeight: 1.2 }}
          onClick={() => setRenderMode('hybrid-overlay')}
        >
          <Film size={11} /> MC + Video Nền
        </button>
      </div>

      {/* HAIPT-Style Collapsible Filmmaking Preset Accordion */}
      <div className="panel-card" style={{ gap: 4, padding: 8 }}>
        <div className="panel-card-title" style={{ marginBottom: 2 }}>
          <span>Thư viện Mẫu Câu Lệnh Đạo Diễn</span>
          <span style={{ fontSize: 9.5, color: '#00d4c8' }}>Chọn ghép nhanh</span>
        </div>
        {DIRECTOR_PRESET_CATEGORIES.map((cat) => {
          const isOpen = openCategoryId === cat.id;
          return (
            <div key={cat.id} style={{ borderRadius: 6, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)' }}>
              <button
                type="button"
                className="btn btn-sm btn-ghost btn-full"
                style={{
                  justifyContent: 'space-between',
                  padding: '5px 8px',
                  fontSize: 10,
                  fontWeight: 800,
                  background: isOpen ? 'rgba(0,212,200,0.12)' : 'rgba(255,255,255,0.03)',
                  color: isOpen ? '#00d4c8' : '#e2e8f0',
                  borderRadius: 0,
                }}
                onClick={() => setOpenCategoryId(isOpen ? '' : cat.id)}
              >
                <span>{cat.title}</span>
                {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              </button>
              {isOpen && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: 6, background: 'rgba(10,14,22,0.65)' }}>
                  {cat.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="btn btn-sm"
                      style={{ fontSize: 9.5, padding: '3px 7px' }}
                      onClick={() => {
                        setIdea((prev) =>
                          prev.includes(item.promptAppend)
                            ? prev
                            : `${prev.trim() ? `${prev.trim()}; ` : ''}${item.promptAppend}`
                        );
                        if (item.characterHint) setCharacterLock(item.characterHint);
                        onNotify(`Đã chèn mẫu: ${item.label}`);
                      }}
                    >
                      + {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 1. Idea, Ratio Pills, Character Lock & Dual Execution Actions */}
      <div className="panel-card">
        <div className="panel-card-title">
          <span>1. Kịch bản Đạo diễn & Khóa Nhân Vật</span>
          <span className="status-pill ai">2–5 Phút</span>
        </div>

        {/* Aspect Ratio Quick Pills (like HAIPT AI STUDIO) */}
        {onChangeAspectRatio && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
            {(['16:9', '9:16', '1:1', '4:5'] as AspectRatio[]).map((r) => (
              <button
                key={r}
                type="button"
                className={`btn btn-sm ${aspectRatio === r ? 'btn-primary' : ''}`}
                style={{ fontSize: 10, padding: '3px 4px', justifyContent: 'center' }}
                onClick={() => onChangeAspectRatio(r)}
              >
                {r}
              </button>
            ))}
          </div>
        )}

        <textarea
          id="ai-video-prompt"
          className="textarea-box"
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="Mô tả ý tưởng phim AI, hành động nhân vật, bối cảnh và cảm xúc..."
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {IDEA_SUGGESTIONS.map((qp, idx) => (
            <button
              key={idx}
              className="btn btn-sm btn-ghost"
              style={{ fontSize: 10, border: '1px solid rgba(255,255,255,0.08)' }}
              onClick={() => setIdea(qp)}
            >
              Gợi ý #{idx + 1}
            </button>
          ))}
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="ai-char-lock">
            Khóa đồng nhất nhân vật (Omni Reference)
          </label>
          <input
            id="ai-char-lock"
            className="input-box"
            style={{ fontSize: 11 }}
            value={characterLock}
            onChange={(e) => setCharacterLock(e.target.value)}
            placeholder="Mô tả ngoại hình, trang phục để giữ đồng nhất giữa các cảnh..."
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="ai-genre-select">
            Thể loại & Dàn giọng
          </label>
          <select
            id="ai-genre-select"
            className="select-box"
            value={genre}
            onChange={(e) => setGenre(e.target.value as ScriptGenre)}
          >
            {GENRES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </div>

        {/* Dual Action Bridge inspired by HAIPT AI STUDIO */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
          <button
            id="btn-copy-prompt-gemini"
            type="button"
            className="btn btn-sm btn-amber"
            style={{ fontSize: 10, padding: '6px 5px', justifyContent: 'center' }}
            onClick={() => handleCopyPromptForExternalAi('gemini')}
          >
            <Copy size={11} /> Prompt → Gemini ↗
          </button>
          <button
            id="btn-copy-prompt-chatgpt"
            type="button"
            className="btn btn-sm"
            style={{ fontSize: 10, padding: '6px 5px', justifyContent: 'center' }}
            onClick={() => handleCopyPromptForExternalAi('chatgpt')}
          >
            <Copy size={11} /> Prompt → ChatGPT ↗
          </button>
        </div>

        <button
          id="btn-ai-write-script"
          className="btn btn-primary btn-full"
          style={{ whiteSpace: 'normal', lineHeight: 1.25, textAlign: 'center', padding: '7px 10px' }}
          disabled={writingScript}
          onClick={handleWriteAiScript}
        >
          {writingScript ? (
            <>
              <Loader2 size={14} /> AI đang suy nghĩ Storyboard...
            </>
          ) : (
            <>
              <FileText size={14} />{' '}
              {geminiConnected
                ? 'AI Suy Nghĩ & Viết Storyboard'
                : 'Viết Storyboard Theo Kịch Bản'}
            </>
          )}
        </button>
      </div>

      {/* 2. Reference Media / Footage */}
      <div className="panel-card">
        <div className="panel-card-title">
          <span>2. Ảnh / Video Tham Chiếu ({selectedMediaIds.length})</span>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              id="ai-paste-media-btn"
              type="button"
              className="btn btn-sm"
              style={{ padding: '2px 7px', fontSize: 10 }}
              onClick={() => void handlePasteImageFromClipboard()}
              title="Dán ảnh tham chiếu trực tiếp từ Clipboard (Ctrl+V)"
            >
              <ClipboardPaste size={11} /> Dán ảnh
            </button>
            <button
              id="ai-upload-media-btn"
              type="button"
              className="btn btn-sm btn-primary"
              style={{ padding: '2px 7px', fontSize: 10 }}
              onClick={() => mediaInputRef.current?.click()}
            >
              <Upload size={11} /> + Tải tệp
            </button>
          </div>
          <input
            ref={mediaInputRef}
            type="file"
            accept="image/*,video/*"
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

        <div style={{ fontSize: 10.5, color: '#9ba4b5' }}>
          Tải ảnh nhân vật hoặc clip quay thật (dùng cho Image-to-Video như Kling/Runway), hoặc để trống để AI tự tìm/tạo khung hình thực tế cho từng cảnh.
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
          {visualAssets.map((item) => {
            const active = selectedMediaIds.includes(item.id);
            return (
              <button
                key={item.id}
                onClick={() => toggleSelectAsset(item.id)}
                title={item.name}
                style={{
                  position: 'relative',
                  borderRadius: 6,
                  overflow: 'hidden',
                  border: active ? '2px solid #00d4c8' : '1px solid rgba(255,255,255,0.12)',
                  aspectRatio: '16/10',
                  padding: 0,
                  background: 'linear-gradient(135deg,#0f2027,#203a43)',
                  opacity: active ? 1 : 0.65,
                }}
              >
                {item.thumbnailUrl ? (
                  <img
                    src={item.thumbnailUrl}
                    alt={item.name}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                    <Film size={16} color="#00d4c8" />
                  </div>
                )}
                <span
                  style={{
                    position: 'absolute',
                    bottom: 2,
                    left: 2,
                    fontSize: 8.5,
                    fontWeight: 800,
                    padding: '1px 4px',
                    borderRadius: 3,
                    background: item.type === 'video' ? '#f59e0b' : 'rgba(0,0,0,0.75)',
                    color: item.type === 'video' ? '#171002' : '#fff',
                  }}
                >
                  {item.type === 'video' ? 'VIDEO' : 'ẢNH'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Gemini Thinking / Director Reasoning Breakdown */}
      {geminiNotes && (
        <div
          id="gemini-thinking-box"
          className="panel-card"
          style={{
            gap: 6,
            background: 'rgba(56, 189, 248, 0.06)',
            borderColor: 'rgba(56, 189, 248, 0.3)',
          }}
        >
          <div className="panel-card-title" style={{ marginBottom: 0 }}>
            <span style={{ color: '#38bdf8', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={12} /> Suy nghĩ Đạo diễn ({usedRealGemini ? geminiNotes.modelUsed : 'Bản nháp'})
            </span>
          </div>
          <div style={{ fontSize: 10.5, color: '#e2e8f0', lineHeight: 1.48, maxHeight: 110, overflowY: 'auto' }}>
            {geminiNotes.thoughtSummary}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 3, fontSize: 10, color: '#94a3b8' }}>
            <div><strong style={{ color: '#00d4c8' }}>Chủ đề:</strong> {geminiNotes.coreTheme}</div>
            <div><strong style={{ color: '#fbbf24' }}>Mạch cảm xúc:</strong> {geminiNotes.emotionalArc}</div>
            <div><strong style={{ color: '#a7f3d0' }}>Nhạc & Màu:</strong> {geminiNotes.musicMood} • {geminiNotes.colorGrade}</div>
          </div>
        </div>
      )}

      {/* 3. Pro Director Storyboard Cards */}
      {scriptScenes.length > 0 && (
        <div className="panel-card">
          <div className="panel-card-title">
            <span>3. Storyboard ({scriptScenes.length} cảnh quay)</span>
            <button className="btn btn-sm" style={{ padding: '2px 6px', fontSize: 10 }} onClick={handleAddBlankScene}>
              <Plus size={11} /> Thêm cảnh
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 330, overflowY: 'auto' }}>
            {scriptScenes.map((sc) => {
              const char = getVoiceById(sc.speakerVoiceId);
              const isBusy = busySceneId === sc.id;
              return (
                <div key={sc.id} className="sub-row" style={{ gap: 6 }}>
                  <div className="sub-row-meta">
                    <span style={{ color: char.badgeColor, fontWeight: 700, fontSize: 11 }}>
                      {sc.shotType || 'WS'} • {sc.title}
                    </span>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        className="btn btn-icon btn-sm"
                        style={{ width: 22, height: 22, color: '#00d4c8', background: 'rgba(0,212,200,0.12)' }}
                        title={`Nghe thử giọng ${char.name}`}
                        onClick={() =>
                          void speakBrowserPreview(sc.dialogue, char.lang, char.rate, char.pitch, char.id)
                        }
                      >
                        <Volume2 size={11} />
                      </button>
                      {scriptScenes.length > 1 && (
                        <button
                          className="btn btn-icon btn-sm"
                          style={{ width: 22, height: 22, color: '#fda4af', background: 'rgba(244,63,94,0.12)' }}
                          title="Xóa cảnh"
                          onClick={() =>
                            setScriptScenes((prev) => prev.filter((x) => x.id !== sc.id))
                          }
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                  </div>

                  {sc.generatedImageUrl && (
                    <div style={{ position: 'relative', borderRadius: 5, overflow: 'hidden', height: 54, background: '#0b0e14' }}>
                      <img
                        src={sc.generatedImageUrl}
                        alt={sc.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          bottom: 2,
                          right: 4,
                          fontSize: 9,
                          background: 'rgba(0,0,0,0.7)',
                          color: '#00d4c8',
                          padding: '1px 4px',
                          borderRadius: 3,
                        }}
                      >
                        {sc.videoSourceKind === 'ai-mp4'
                          ? 'AI MP4 ✓'
                          : sc.videoSourceKind === 'stock-video'
                          ? 'STOCK VIDEO ✓'
                          : sc.videoSourceKind === 'living-animation'
                          ? 'HOẠT CẢNH SỐNG ✓'
                          : sc.keyframeCredit || 'Sẵn sàng'}
                      </span>
                    </div>
                  )}

                  <div className="two-col" style={{ gap: 5 }}>
                    <select
                      className="select-box"
                      style={{ padding: '4px 5px', fontSize: 10 }}
                      value={sc.shotType || 'WS'}
                      onChange={(e) => updateScene(sc.id, { shotType: e.target.value as ShotType })}
                    >
                      {SHOT_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          Cỡ cảnh: {st}
                        </option>
                      ))}
                    </select>
                    <select
                      className="select-box"
                      style={{ padding: '4px 5px', fontSize: 10 }}
                      value={sc.lighting || 'golden-hour'}
                      onChange={(e) => updateScene(sc.id, { lighting: e.target.value as LightingMood })}
                    >
                      {LIGHTING_OPTIONS.map((lg) => (
                        <option key={lg.id} value={lg.id}>
                          {lg.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="two-col" style={{ gap: 5 }}>
                    <select
                      className="select-box"
                      style={{ padding: '4px 5px', fontSize: 10 }}
                      value={sc.speakerVoiceId}
                      onChange={(e) => updateScene(sc.id, { speakerVoiceId: e.target.value })}
                    >
                      {VOICE_CAST.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                    <select
                      className="select-box"
                      style={{ padding: '4px 5px', fontSize: 10 }}
                      value={sc.characterAction || 'present'}
                      onChange={(e) => updateScene(sc.id, { characterAction: e.target.value as CharacterAction })}
                    >
                      {ACTION_OPTIONS.map((ac) => (
                        <option key={ac.id} value={ac.id}>
                          {ac.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <select
                    className="select-box"
                    style={{ padding: '4px 5px', fontSize: 10 }}
                    value={sc.camera}
                    onChange={(e) => updateScene(sc.id, { camera: e.target.value as CameraMotion })}
                  >
                    <option value="zoom-in">Máy quay: Dolly In (Tiến mượt)</option>
                    <option value="zoom-out">Máy quay: Crane Out (Mở rộng)</option>
                    <option value="pan-right">Máy quay: Tracking Pan (Lia ngang)</option>
                    <option value="orbit">Máy quay: Orbit 180° (Quay vòng)</option>
                    <option value="handheld">Máy quay: Handheld (Tài liệu)</option>
                  </select>

                  <input
                    className="input-box"
                    style={{ padding: '4px 6px', fontSize: 10.5 }}
                    placeholder="Cử động / hành động đúng nội dung..."
                    value={sc.actionDesc || sc.visualBrief}
                    onChange={(e) => updateScene(sc.id, { actionDesc: e.target.value, visualBrief: e.target.value })}
                  />

                  <textarea
                    className="textarea-box"
                    style={{ minHeight: 42, padding: '4px 6px', fontSize: 10.5 }}
                    value={sc.dialogue}
                    onChange={(e) => updateScene(sc.id, { dialogue: e.target.value })}
                  />

                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      className="btn btn-sm"
                      style={{ flex: 1, fontSize: 10, padding: '3px 6px' }}
                      disabled={isBusy}
                      onClick={() => void handleFetchSingleStockVideo(sc)}
                    >
                      {isBusy ? <Loader2 size={10} /> : <Film size={10} />} Tìm Video Stock thật
                    </button>
                    <button
                      className="btn btn-sm btn-amber"
                      style={{ flex: 1, fontSize: 10, padding: '3px 6px' }}
                      disabled={isBusy}
                      onClick={() => void handleRenderSingleCloudVideo(sc)}
                    >
                      {isBusy ? <Loader2 size={10} /> : <Wand2 size={10} />} Render MP4 AI
                    </button>
                  </div>
                  {sc.index > 0 && (
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost btn-full"
                      style={{
                        fontSize: 9.5,
                        padding: '3px 6px',
                        justifyContent: 'center',
                        border: '1px dashed rgba(56,189,248,0.45)',
                        color: '#7dd3fc',
                      }}
                      onClick={async () => {
                        const prev = scriptScenes.find((x) => x.index === sc.index - 1);
                        if (!prev) return;
                        const contPrompt = buildContinuationPrompt({
                          prevTitle: prev.title,
                          prevAction: prev.actionDesc || prev.visualBrief,
                          nextTitle: sc.title,
                          nextAction: sc.actionDesc || sc.visualBrief,
                          characterLock: characterLock.trim() || undefined,
                        });
                        void navigator.clipboard?.writeText(contPrompt);
                        if (prev.generatedVideoUrl) {
                          const frame = await extractVideoLastFrame(prev.generatedVideoUrl);
                          if (frame) {
                            updateScene(sc.id, { generatedImageUrl: frame, directorPrompt: contPrompt });
                            downloadDataUrl(frame, `noi-canh-${prev.index + 1}-sang-${sc.index + 1}.jpg`);
                            onNotify(
                              `Đã trích khung cuối Cảnh ${prev.index + 1} làm khung đầu Cảnh ${sc.index + 1} & copy Prompt nối tiếp!`
                            );
                            return;
                          }
                        }
                        onNotify(`Đã copy Prompt nối tiếp Cảnh ${prev.index + 1} → Cảnh ${sc.index + 1}!`);
                      }}
                    >
                      <Link2 size={10} /> Nối liền mạch từ khung cuối Cảnh {sc.index} (Copy + Tải khung)
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Duration & Cinema Color Style */}
      <div className="panel-card">
        <div className="panel-card-title">
          <span>Thời lượng Phim AI (2–5 phút)</span>
          <Clock size={13} color="#f59e0b" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 }}>
          {DURATION_PRESETS.map((p) => (
            <button
              key={p.sec}
              id={`ai-dur-${p.sec}`}
              className={`btn btn-sm ${duration === p.sec ? 'btn-amber' : ''}`}
              style={{ padding: '5px 2px', fontSize: 11 }}
              onClick={() => setDuration(p.sec)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="field-group" style={{ marginTop: 4 }}>
          <div className="field-label">
            <span>Tùy chỉnh thời lượng</span>
            <span className="field-value" style={{ color: '#f59e0b', fontWeight: 700 }}>
              {formatMinutesLabel(duration)}
            </span>
          </div>
          <input
            id="ai-duration-slider"
            type="range"
            min={15}
            max={300}
            step={15}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="range-slider"
          />
        </div>
      </div>

      <div className="field-group">
        <span className="field-label">Phong cách Điện ảnh & Ống kính</span>
        <div className="preset-grid">
          {STYLES.map((st) => (
            <button
              key={st.id}
              className={`preset-btn ${style === st.id ? 'active' : ''}`}
              onClick={() => setStyle(st.id)}
            >
              <span>{st.label}</span>
              <span className="preset-sub">{st.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="ai-camera-select">Đạo diễn Chuyển động Máy quay</label>
        <select
          id="ai-camera-select"
          className="select-box"
          value={cameraMode}
          onChange={(e) => setCameraMode(e.target.value as 'auto' | CameraMotion)}
        >
          <option value="auto">Tự động phối hợp đa góc máy (Dolly/Tracking/Orbit)</option>
          <option value="zoom-in">Dolly In (Tiến mượt vào chủ thể)</option>
          <option value="zoom-out">Crane Out (Nâng máy mở rộng cảnh)</option>
          <option value="pan-right">Tracking Pan (Lia theo chuyển động)</option>
          <option value="orbit">Orbit 180° (Quay vòng Steadicam)</option>
          <option value="handheld">Handheld (Cầm tay tài liệu chân thực)</option>
        </select>
      </div>

      <div className="panel-card" style={{ gap: 6 }}>
        <div className="panel-card-title">Hậu kỳ tự động</div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={autoFetchKeyframes}
            onChange={(e) => setAutoFetchKeyframes(e.target.checked)}
          />
          <span>Tự động tìm Video thật (MP4/WebM) hoặc dựng Hoạt cảnh sống chuyển động</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={includeSubtitles}
            onChange={(e) => setIncludeSubtitles(e.target.checked)}
          />
          <span>Phụ đề Karaoke phân màu từng nhân vật</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={includeNarration}
            onChange={(e) => setIncludeNarration(e.target.checked)}
          />
          <span>Lồng tiếng Tiếng Việt riêng từng nhân vật</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={includeBgm}
            onChange={(e) => setIncludeBgm(e.target.checked)}
          />
          <span>Nhạc nền tự giảm âm (Audio Ducking)</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={replaceTimeline}
            onChange={(e) => setReplaceTimeline(e.target.checked)}
          />
          <span>Thay mới Timeline bằng bộ phim AI này</span>
        </label>
      </div>

      {(generating || statusText) && (
        <div className="panel-card">
          <div className="field-label">
            <span>{statusText || 'Đang dựng phân cảnh AI...'}</span>
            {generating && <span className="field-value">{progress}%</span>}
          </div>
          {generating && (
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          )}
        </div>
      )}

      <button
        id="ai-generate-video-btn"
        className="btn btn-amber btn-full"
        style={{ padding: '10px 14px', fontSize: 13 }}
        disabled={generating}
        onClick={handleGenerateVideo}
      >
        {generating ? (
          <>
            <Loader2 size={15} /> Đang dựng Phim AI ({progress}%)
          </>
        ) : (
          <>
            <Clapperboard size={15} />{' '}
            {scriptScenes.length > 0
              ? `Dựng Phim AI từ Storyboard (${formatMinutesLabel(duration)})`
              : `Tạo Phim AI Chân Thực (${formatMinutesLabel(duration)})`}
          </>
        )}
      </button>
    </>
  );
};
