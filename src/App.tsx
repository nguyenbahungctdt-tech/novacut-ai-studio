import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderKanban,
  Flame,
  Sparkles,
  Type,
  Mic,
  Languages,
  Layers,
  Sliders,
  SlidersHorizontal,
  Music,
  CheckCircle2,
  X,
} from 'lucide-react';
import { type ApiSettings, type AspectRatio, DEFAULT_COLOR, DEFAULT_TRANSFORM, type FilterPreset, type LanguageCode, type LeftTab, type MediaAsset, type ProjectSnapshot, type StickerClipData, type TextAnimation, type TimelineClip, type Track } from './types/editor';
import { TRANSLATIONS } from './i18n/translations';
import { createStarterProject, INITIAL_TRACKS } from './utils/sampleProject';
import { extractWaveformFromBlob, generateSynthAudio } from './utils/audioSynth';
import { generateSpeechAudio, speakBrowserPreview } from './utils/ttsEngine';
import type { LongFormAiVideoResult } from './utils/aiVideoEngine';
import type { CapCutTemplate } from './utils/capcutTemplates';
import type { UrlVideoDubResult } from './utils/urlVideoDubber';
import { getVoiceById } from './utils/voiceCast';
import { initNativeMobileShell, saveOrShareTextFile } from './utils/nativeExport';
import { stitchVideoAssetsToClips } from './utils/videoChainEngine';
import { uid } from './utils/time';
import { TopBar } from './components/TopBar';
import { PreviewStage } from './components/PreviewStage';
import { InspectorPanel } from './components/InspectorPanel';
import { Timeline } from './components/Timeline';
import { MediaPanel } from './components/panels/MediaPanel';
import { TemplatesPanel } from './components/panels/TemplatesPanel';
import { AiVideoPanel } from './components/panels/AiVideoPanel';
import { TextSubPanel } from './components/panels/TextSubPanel';
import { VoiceTtsPanel } from './components/panels/VoiceTtsPanel';
import { TranslatePanel } from './components/panels/TranslatePanel';
import { OverlayPanel } from './components/panels/OverlayPanel';
import { FilterPanel } from './components/panels/FilterPanel';
import { AudioPanel } from './components/panels/AudioPanel';
import { ExportModal } from './components/modals/ExportModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { GeminiConnectModal } from './components/modals/GeminiConnectModal';

const STORAGE_API_KEY = 'dakken_ai_api_settings_v1';

function loadApiSettings(): ApiSettings {
  try {
    const raw = localStorage.getItem(STORAGE_API_KEY);
    if (raw) return JSON.parse(raw) as ApiSettings;
  } catch {
    // ignore
  }
  return {
    geminiApiKey: '',
    openaiApiKey: '',
    elevenLabsApiKey: '',
    runwayApiKey: '',
    falApiKey: '',
    preferredVideoModel: 'fal-ai/kling-video/v2.6/pro/text-to-video',
    preferredGeminiModel: 'gemini-helium',
    preferredGeminiThinkingLevel: 'HIGH',
  };
}

export function App() {
  const starter = useMemo(() => createStarterProject(), []);

  const [lang, setLang] = useState<LanguageCode>('vi');
  const t = TRANSLATIONS[lang];

  const [projectTitle, setProjectTitle] = useState('Du Lịch Dakken — Phim AI');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [activeTab, setActiveTab] = useState<LeftTab>('media');

  const [assets, setAssets] = useState<MediaAsset[]>(starter.assets);
  const [tracks, setTracks] = useState<Track[]>(INITIAL_TRACKS);
  const [clips, setClips] = useState<TimelineClip[]>(starter.clips);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(starter.clips[0]?.id || null);

  // Undo / Redo history
  const [past, setPast] = useState<ProjectSnapshot[]>([]);
  const [future, setFuture] = useState<ProjectSnapshot[]>([]);

  // Playback state
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [masterVolume, setMasterVolume] = useState(0.85);

  // Modals & notifications
  const [apiSettings, setApiSettings] = useState<ApiSettings>(loadApiSettings);
  const [showSettings, setShowSettings] = useState(false);
  const [showGeminiConnect, setShowGeminiConnect] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<'none' | 'tool' | 'inspector'>('none');
  const [toast, setToast] = useState<string | null>(null);
  const [mediaVersion, setMediaVersion] = useState(0);

  useEffect(() => {
    void initNativeMobileShell();
  }, []);

  // Loaded media DOM elements cache for Canvas rendering & Audio playback
  const mediaElementsRef = useRef<Map<string, HTMLVideoElement | HTMLImageElement>>(new Map());
  const audioElementsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const spokenTtsRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const totalDuration = useMemo(() => {
    if (clips.length === 0) return 10;
    return Math.max(5, ...clips.map((c) => c.startTime + c.duration));
  }, [clips]);

  // Preload image/video/audio HTML elements whenever assets list changes
  useEffect(() => {
    assets.forEach((asset) => {
      if (asset.type === 'image' && !mediaElementsRef.current.has(asset.id)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => setMediaVersion((v) => v + 1);
        img.src = asset.url;
        mediaElementsRef.current.set(asset.id, img);
      } else if (asset.type === 'video' && !mediaElementsRef.current.has(asset.id)) {
        const vid = document.createElement('video');
        vid.crossOrigin = 'anonymous';
        vid.src = asset.url;
        vid.playsInline = true;
        vid.loop = true;
        vid.muted = asset.sourceTag === 'ai-video';
        vid.preload = 'auto';
        vid.onloadeddata = () => setMediaVersion((v) => v + 1);
        mediaElementsRef.current.set(asset.id, vid);
      } else if (asset.type === 'audio' && !audioElementsRef.current.has(asset.id)) {
        const aud = new Audio(asset.url);
        aud.preload = 'auto';
        audioElementsRef.current.set(asset.id, aud);
      }
    });
  }, [assets]);

  // Snapshot helpers for Undo/Redo
  const pushHistory = useCallback(() => {
    setPast((prev) => [...prev.slice(-29), { tracks, clips, aspectRatio }]);
    setFuture([]);
  }, [tracks, clips, aspectRatio]);

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setFuture((f) => [{ tracks, clips, aspectRatio }, ...f]);
    setPast((p) => p.slice(0, -1));
    setTracks(previous.tracks);
    setClips(previous.clips);
    setAspectRatio(previous.aspectRatio);
  }, [past, tracks, clips, aspectRatio]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setPast((p) => [...p, { tracks, clips, aspectRatio }]);
    setFuture((f) => f.slice(1));
    setTracks(next.tracks);
    setClips(next.clips);
    setAspectRatio(next.aspectRatio);
  }, [future, tracks, clips, aspectRatio]);

  // Real-time playback animation loop
  useEffect(() => {
    if (!isPlaying) {
      // Pause all playing video & audio elements
      mediaElementsRef.current.forEach((el) => {
        if (el instanceof HTMLVideoElement && !el.paused) el.pause();
      });
      audioElementsRef.current.forEach((aud) => {
        if (!aud.paused) aud.pause();
      });
      spokenTtsRef.current.clear();
      return;
    }

    let rafId = 0;
    let lastPerf = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastPerf) / 1000);
      lastPerf = now;

      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDuration]);

  // Sync HTMLVideoElement & HTMLAudioElement + Audio Ducking + Distinct Character Web Speech TTS
  useEffect(() => {
    const mutedTrackIds = new Set(tracks.filter((tr) => tr.muted).map((tr) => tr.id));
    const voiceTrackSpeaking = clips.some(
      (c) =>
        c.trackId === 'track-voice' &&
        !c.muted &&
        !mutedTrackIds.has(c.trackId) &&
        currentTime >= c.startTime &&
        currentTime < c.startTime + c.duration
    );

    clips.forEach((clip) => {
      const active =
        currentTime >= clip.startTime && currentTime < clip.startTime + clip.duration;
      const isMuted = clip.muted || mutedTrackIds.has(clip.trackId) || masterVolume === 0;

      const videoAssetId =
        clip.type === 'video'
          ? clip.assetId
          : clip.type === 'ai-scene' && clip.aiSceneData?.referenceMediaType === 'video'
          ? clip.aiSceneData.referenceAssetId || clip.assetId
          : undefined;

      if (videoAssetId) {
        const el = mediaElementsRef.current.get(videoAssetId);
        if (el instanceof HTMLVideoElement) {
          if (active) {
            const rawTime = clip.trimStart + (currentTime - clip.startTime) * clip.speed;
            const targetTime =
              el.duration && Number.isFinite(el.duration) && el.duration > 0
                ? rawTime % el.duration
                : rawTime;
            if (Math.abs(el.currentTime - targetTime) > 0.25) {
              el.currentTime = Math.max(0, targetTime);
            }
            el.playbackRate = clip.speed;
            const duckMul = voiceTrackSpeaking ? 0.22 : 1;
            el.volume = isMuted ? 0 : Math.min(1, clip.volume * masterVolume * duckMul);
            if (isPlaying && el.paused) {
              el.play().catch(() => {});
            } else if (!isPlaying && !el.paused) {
              el.pause();
            }
          } else if (!el.paused) {
            el.pause();
          }
        }
      } else if (clip.type === 'audio' && clip.assetId) {
        const aud = audioElementsRef.current.get(clip.assetId);
        if (aud) {
          if (active && isPlaying && !isMuted) {
            const rawTarget = clip.trimStart + (currentTime - clip.startTime) * clip.speed;
            const targetTime =
              clip.loop && aud.duration && Number.isFinite(aud.duration) && aud.duration > 0
                ? rawTarget % aud.duration
                : rawTarget;
            if (Math.abs(aud.currentTime - targetTime) > 0.28) {
              aud.currentTime = Math.max(0, targetTime);
            }
            aud.loop = Boolean(clip.loop);
            aud.playbackRate = clip.speed;
            // Pro Audio Ducking: automatically soften BGM to 35% while a voiceover character is speaking
            const duckMul = clip.trackId === 'track-audio' && voiceTrackSpeaking ? 0.35 : 1;
            aud.volume = Math.min(1, clip.volume * masterVolume * duckMul);
            if (aud.paused) {
              aud.play().catch(() => {});
            }
            // Only trigger browser speech fallback if the clip does NOT already contain real spoken MP3/WAV speech
            if (clip.ttsText && !clip.isRealAudioSpeech && !spokenTtsRef.current.has(clip.id)) {
              spokenTtsRef.current.add(clip.id);
              void speakBrowserPreview(
                clip.ttsText,
                clip.ttsLang || 'vi-VN',
                (clip.ttsRate || 1.0) * clip.speed,
                clip.ttsPitch || 1.0,
                clip.ttsVoiceId
              );
            }
          } else if (!aud.paused) {
            aud.pause();
          }
        }
      }
    });
  }, [currentTime, isPlaying, clips, tracks, masterVolume]);

  // Upload local video/image/audio files
  const handleUploadFiles = useCallback(
    async (fileList: FileList) => {
      const files = Array.from(fileList);
      for (const file of files) {
        const url = URL.createObjectURL(file);
        if (file.type.startsWith('image/')) {
          const newAsset: MediaAsset = {
            id: uid('img'),
            name: file.name,
            type: 'image',
            url,
            thumbnailUrl: url,
            duration: 4.5,
            sourceTag: 'upload',
            createdAt: Date.now(),
          };
          setAssets((prev) => [newAsset, ...prev]);
        } else if (file.type.startsWith('video/')) {
          const meta = await new Promise<{ duration: number; thumb?: string; w: number; h: number }>(
            (resolve) => {
              const v = document.createElement('video');
              v.preload = 'metadata';
              v.muted = true;
              v.src = url;
              v.onloadeddata = () => {
                v.currentTime = Math.min(0.4, v.duration / 2 || 0);
              };
              v.onseeked = () => {
                const c = document.createElement('canvas');
                c.width = 320;
                c.height = 180;
                const cctx = c.getContext('2d');
                cctx?.drawImage(v, 0, 0, c.width, c.height);
                resolve({
                  duration: Math.max(1, v.duration || 5),
                  thumb: c.toDataURL('image/jpeg', 0.75),
                  w: v.videoWidth || 1280,
                  h: v.videoHeight || 720,
                });
              };
              v.onerror = () => resolve({ duration: 5, w: 1280, h: 720 });
            }
          );
          const newAsset: MediaAsset = {
            id: uid('vid'),
            name: file.name,
            type: 'video',
            url,
            thumbnailUrl: meta.thumb,
            duration: meta.duration,
            width: meta.w,
            height: meta.h,
            sourceTag: 'upload',
            createdAt: Date.now(),
          };
          setAssets((prev) => [newAsset, ...prev]);
        } else if (file.type.startsWith('audio/')) {
          const { waveform, duration } = await extractWaveformFromBlob(file, 48);
          const newAsset: MediaAsset = {
            id: uid('aud'),
            name: file.name,
            type: 'audio',
            url,
            duration: Math.max(1, duration),
            waveform,
            sourceTag: 'upload',
            createdAt: Date.now(),
          };
          setAssets((prev) => [newAsset, ...prev]);
        }
      }
      showToast(`Đã nhập ${files.length} tệp vào Thư viện!`);
    },
    [showToast]
  );

  // Add asset onto timeline
  const handleAddAssetToTimeline = useCallback(
    (asset: MediaAsset, asOverlay = false) => {
      pushHistory();
      const targetTrackId =
        asset.type === 'audio'
          ? 'track-audio'
          : asOverlay
          ? 'track-overlay'
          : 'track-video';

      // Place at end of main video track if main video, else at playhead
      let startAt = currentTime;
      if (targetTrackId === 'track-video') {
        const videoClips = clips.filter((c) => c.trackId === 'track-video');
        startAt = videoClips.reduce((max, c) => Math.max(max, c.startTime + c.duration), 0);
      }

      const newClip: TimelineClip = {
        id: uid('clip'),
        trackId: targetTrackId,
        type: asset.type,
        assetId: asset.id,
        name: asset.name.replace(/\.[^.]+$/, ''),
        startTime: Math.round(startAt * 100) / 100,
        duration: asset.duration,
        trimStart: 0,
        speed: 1,
        volume: asset.type === 'audio' ? 0.8 : 1,
        fadeIn: 0.25,
        fadeOut: 0.25,
        transitionIn: targetTrackId === 'track-video' ? 'fade' : 'none',
        motion: asset.type === 'image' && !asOverlay ? 'ken-burns' : 'none',
        transform: asOverlay ? { ...DEFAULT_TRANSFORM, scale: 0.7 } : { ...DEFAULT_TRANSFORM },
        color: { ...DEFAULT_COLOR },
        thumbnailUrl: asset.thumbnailUrl,
        waveform: asset.waveform,
      };

      setClips((prev) => [...prev, newClip]);
      setSelectedClipId(newClip.id);
      showToast(`Đã thêm "${newClip.name}" vào Timeline`);
    },
    [clips, currentTime, pushHistory, showToast]
  );

  // Add Text / Subtitle Clip
  const handleAddTextClip = useCallback(
    (opts: {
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
    }) => {
      pushHistory();
      const clip: TimelineClip = {
        id: uid('sub'),
        trackId: 'track-sub',
        type: 'text',
        name: `Sub: ${opts.text.slice(0, 24)}`,
        startTime: opts.startTime ?? currentTime,
        duration: opts.duration ?? 3.5,
        trimStart: 0,
        speed: 1,
        volume: 1,
        fadeIn: 0.15,
        fadeOut: 0.15,
        transitionIn: 'none',
        transform: { ...DEFAULT_TRANSFORM, y: opts.y ?? 34 },
        color: { ...DEFAULT_COLOR },
        textData: {
          text: opts.text,
          lang: 'vi',
          fontFamily: 'Plus Jakarta Sans',
          fontSize: opts.fontSize ?? 33,
          fontWeight: 800,
          color: opts.color ?? '#FFFFFF',
          strokeColor: '#000000',
          strokeWidth: 4,
          bgColor: '#090D12',
          bgOpacity: opts.bgOpacity ?? 0.72,
          align: 'center',
          animation: opts.animation ?? 'karaoke',
          highlightColor: opts.highlightColor ?? '#00D4C8',
          isSubtitle: opts.isSubtitle ?? true,
        },
      };
      setClips((prev) => [...prev, clip]);
      setSelectedClipId(clip.id);
    },
    [currentTime, pushHistory]
  );

  // Add Voice / TTS / Recorded Dubbing Clip
  const handleVoiceAssetCreated = useCallback(
    (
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
    ) => {
      pushHistory();
      setAssets((prev) => [asset, ...prev]);
      const clip: TimelineClip = {
        id: uid('vclip'),
        trackId: 'track-voice',
        type: 'audio',
        assetId: asset.id,
        name: asset.name,
        startTime: Math.round(startTime * 100) / 100,
        duration: asset.duration,
        trimStart: 0,
        speed: 1,
        volume: 1.0,
        fadeIn: 0.08,
        fadeOut: 0.12,
        transitionIn: 'none',
        transform: { ...DEFAULT_TRANSFORM },
        color: { ...DEFAULT_COLOR },
        waveform: asset.waveform,
        ttsText: meta?.ttsText,
        ttsLang: meta?.ttsLang,
        ttsVoiceId: meta?.ttsVoiceId,
        ttsPitch: meta?.ttsPitch,
        ttsRate: meta?.ttsRate,
        speakerName: meta?.speakerName,
        isRealAudioSpeech: meta?.isRealAudioSpeech,
      };
      setClips((prev) => [...prev, clip]);
      setSelectedClipId(clip.id);
    },
    [pushHistory]
  );

  // Add Sticker / Callout Badge
  const handleAddSticker = useCallback(
    (name: string, stickerData: StickerClipData) => {
      pushHistory();
      const clip: TimelineClip = {
        id: uid('stk'),
        trackId: 'track-overlay',
        type: 'sticker',
        name,
        startTime: currentTime,
        duration: 4.0,
        trimStart: 0,
        speed: 1,
        volume: 1,
        fadeIn: 0.2,
        fadeOut: 0.2,
        transitionIn: 'fade',
        transform: { ...DEFAULT_TRANSFORM, x: 0, y: -22, scale: 1 },
        color: { ...DEFAULT_COLOR },
        stickerData,
      };
      setClips((prev) => [...prev, clip]);
      setSelectedClipId(clip.id);
      showToast(`Đã thêm ${name}`);
    },
    [currentTime, pushHistory, showToast]
  );

  // Clip Editing Operations
  const handleUpdateClip = useCallback(
    (clipId: string, updater: (prev: TimelineClip) => TimelineClip) => {
      setClips((prev) => prev.map((c) => (c.id === clipId ? updater(c) : c)));
    },
    []
  );

  const handleMoveClip = useCallback((clipId: string, newStartTime: number) => {
    setClips((prev) =>
      prev.map((c) => (c.id === clipId ? { ...c, startTime: Math.max(0, newStartTime) } : c))
    );
  }, []);

  const handleTrimClip = useCallback(
    (clipId: string, newStartTime: number, newDuration: number, newTrimStart: number) => {
      setClips((prev) =>
        prev.map((c) =>
          c.id === clipId
            ? {
                ...c,
                startTime: Math.max(0, newStartTime),
                duration: Math.max(0.4, newDuration),
                trimStart: Math.max(0, newTrimStart),
              }
            : c
        )
      );
    },
    []
  );

  const handleSplitAtPlayhead = useCallback(() => {
    if (!selectedClipId) return;
    const clip = clips.find((c) => c.id === selectedClipId);
    if (!clip) return;
    const cutOffset = currentTime - clip.startTime;
    if (cutOffset <= 0.25 || cutOffset >= clip.duration - 0.25) {
      showToast('Hãy di chuyển con trỏ vàng vào giữa clip đang chọn để tách!');
      return;
    }

    pushHistory();
    const firstPart: TimelineClip = {
      ...clip,
      duration: Math.round(cutOffset * 100) / 100,
    };
    const secondPart: TimelineClip = {
      ...clip,
      id: uid('clip'),
      name: `${clip.name} (2)`,
      startTime: Math.round(currentTime * 100) / 100,
      duration: Math.round((clip.duration - cutOffset) * 100) / 100,
      trimStart: clip.trimStart + cutOffset * clip.speed,
    };

    setClips((prev) => prev.flatMap((c) => (c.id === clip.id ? [firstPart, secondPart] : [c])));
    setSelectedClipId(secondPart.id);
    showToast('Đã tách clip thành 2 phần tại vị trí con trỏ!');
  }, [clips, currentTime, pushHistory, selectedClipId, showToast]);

  const handleDuplicateSelected = useCallback(() => {
    if (!selectedClipId) return;
    const clip = clips.find((c) => c.id === selectedClipId);
    if (!clip) return;
    pushHistory();
    const copy: TimelineClip = {
      ...clip,
      id: uid('clip'),
      name: `${clip.name} (Copy)`,
      startTime: Math.round((clip.startTime + clip.duration + 0.15) * 100) / 100,
      transform: { ...clip.transform },
      color: { ...clip.color },
      textData: clip.textData ? { ...clip.textData } : undefined,
      stickerData: clip.stickerData ? { ...clip.stickerData } : undefined,
    };
    setClips((prev) => [...prev, copy]);
    setSelectedClipId(copy.id);
    showToast('Đã nhân bản clip!');
  }, [clips, pushHistory, selectedClipId, showToast]);

  const handleDeleteClip = useCallback(
    (clipId: string) => {
      pushHistory();
      setClips((prev) => prev.filter((c) => c.id !== clipId));
      if (selectedClipId === clipId) setSelectedClipId(null);
      showToast('Đã xóa clip khỏi Timeline');
    },
    [pushHistory, selectedClipId, showToast]
  );

  const handleToggleTrackFlag = useCallback(
    (trackId: string, flag: 'muted' | 'hidden' | 'locked') => {
      setTracks((prev) =>
        prev.map((tr) => (tr.id === trackId ? { ...tr, [flag]: !tr[flag] } : tr))
      );
    },
    []
  );

  // Drag selected overlay / text directly on Preview Canvas
  const handleDragSelectedClip = useCallback(
    (dxPct: number, dyPct: number) => {
      if (!selectedClipId) return;
      setClips((prev) =>
        prev.map((c) =>
          c.id === selectedClipId
            ? {
                ...c,
                transform: {
                  ...c.transform,
                  x: Math.max(-50, Math.min(50, c.transform.x + dxPct)),
                  y: Math.max(-50, Math.min(50, c.transform.y + dyPct)),
                },
              }
            : c
        )
      );
    },
    [selectedClipId]
  );

  // Handle 2-5 minute multi-scene AI video generation
  const handleLongFormGenerated = useCallback(
    async (
      result: LongFormAiVideoResult,
      options: { replaceTimeline: boolean; includeBgm: boolean }
    ) => {
      pushHistory();
      setIsPlaying(false);
      if (options.replaceTimeline) {
        setProjectTitle(`Video AI — ${result.scenes[0]?.title.replace(/^Cảnh\s*\d+:\s*/i, '') || 'Du Lịch Dakken'}`);
      }

      const baseOffset = options.replaceTimeline
        ? 0
        : clips
            .filter((c) => c.trackId === 'track-video')
            .reduce((max, c) => Math.max(max, c.startTime + c.duration), 0);

      const shiftedVideoClips = result.videoClips.map((c) => ({
        ...c,
        startTime: Math.round((c.startTime + baseOffset) * 100) / 100,
      }));
      const shiftedSubClips = result.subtitleClips.map((c) => ({
        ...c,
        startTime: Math.round((c.startTime + baseOffset) * 100) / 100,
      }));

      const newAssets: MediaAsset[] = [];
      const newVoiceClips: TimelineClip[] = [];

      // Synthesize DISTINCT character voice tracks for each scene!
      for (const item of result.narrationItems) {
        try {
          const char = getVoiceById(item.voiceId);
          const ttsRes = await generateSpeechAudio({
            text: item.text,
            lang: char.lang,
            rate: char.rate,
            pitch: char.pitch,
            voiceId: char.id,
            apiSettings,
            previewImmediately: false,
          });
          const vAsset: MediaAsset = {
            id: uid('aitv'),
            name: item.title,
            type: 'audio',
            url: ttsRes.url,
            duration: Math.min(item.duration, ttsRes.duration),
            waveform: ttsRes.waveform,
            sourceTag: 'tts',
            createdAt: Date.now(),
          };
          newAssets.push(vAsset);
          newVoiceClips.push({
            id: uid('vclip'),
            trackId: 'track-voice',
            type: 'audio',
            assetId: vAsset.id,
            name: item.title,
            startTime: Math.round((item.startTime + baseOffset) * 100) / 100,
            duration: Math.min(item.duration, ttsRes.duration),
            trimStart: 0,
            speed: 1,
            volume: 1,
            fadeIn: 0.08,
            fadeOut: 0.12,
            transitionIn: 'none',
            transform: { ...DEFAULT_TRANSFORM },
            color: { ...DEFAULT_COLOR },
            waveform: ttsRes.waveform,
            ttsText: item.text,
            ttsLang: char.lang,
            ttsVoiceId: char.id,
            ttsPitch: char.pitch,
            ttsRate: char.rate,
            speakerName: char.name,
            isRealAudioSpeech: ttsRes.isRealAudioSpeech,
          });
        } catch {
          // continue cleanly
        }
      }

      const extraClips: TimelineClip[] = [];

      // Brand watermark badge spanning full 2-5 minute video
      if (options.replaceTimeline) {
        extraClips.push({
          id: uid('badge'),
          trackId: 'track-overlay',
          type: 'sticker',
          name: 'Nhãn: DAKKEN AI STUDIO',
          startTime: 0,
          duration: result.totalDuration,
          trimStart: 0,
          speed: 1,
          volume: 1,
          fadeIn: 0,
          fadeOut: 0.5,
          transitionIn: 'none',
          transform: { ...DEFAULT_TRANSFORM, x: -34, y: -39, scale: 0.85 },
          color: { ...DEFAULT_COLOR },
          stickerData: {
            badgeText: 'DAKKEN AI STUDIO',
            badgeBg: '#00D4C8',
            badgeColor: '#061314',
            shape: 'pill',
          },
        });
      }

      // Seamless looped BGM covering full 2-5 minute duration
      if (options.includeBgm) {
        const synth = generateSynthAudio('cinematic-pad');
        const bgmAsset: MediaAsset = {
          id: uid('bgm'),
          name: `Nhạc nền Dakken (${Math.round(result.totalDuration / 60)}p).wav`,
          type: 'audio',
          url: synth.url,
          duration: synth.duration,
          waveform: synth.waveform,
          sourceTag: 'synth-audio',
          createdAt: Date.now(),
        };
        newAssets.push(bgmAsset);
        extraClips.push({
          id: uid('bgmclip'),
          trackId: 'track-audio',
          type: 'audio',
          assetId: bgmAsset.id,
          name: `Nhạc nền xuyên suốt (${Math.floor(result.totalDuration / 60)}:${String(
            Math.round(result.totalDuration) % 60
          ).padStart(2, '0')})`,
          startTime: baseOffset,
          duration: result.totalDuration,
          trimStart: 0,
          speed: 1,
          volume: 0.58,
          loop: true,
          fadeIn: 1.0,
          fadeOut: 2.0,
          transitionIn: 'none',
          transform: { ...DEFAULT_TRANSFORM },
          color: { ...DEFAULT_COLOR },
          waveform: synth.waveform,
        });
      }

      if (newAssets.length > 0) {
        setAssets((prev) => [...newAssets, ...prev]);
      }

      const mergedNewClips = [
        ...shiftedVideoClips,
        ...shiftedSubClips,
        ...newVoiceClips,
        ...extraClips,
      ];

      setClips((prev) => (options.replaceTimeline ? mergedNewClips : [...prev, ...mergedNewClips]));
      setSelectedClipId(shiftedVideoClips[0]?.id || null);
      setCurrentTime(baseOffset);
    },
    [apiSettings, clips, pushHistory]
  );

  // Apply one of the 50 CapCut Trending Templates onto the Timeline with REAL beat-cuts, FX & music
  const handleApplyCapCutTemplate = useCallback(
    (tpl: CapCutTemplate, keepExistingMedia: boolean) => {
      pushHistory();
      setIsPlaying(false);
      setAspectRatio(tpl.aspectRatio);
      setProjectTitle(`${tpl.name} — Dakken AI`);

      const mediaSource = assets.filter((a) => a.type === 'video' || a.type === 'image');
      const existingVisuals = clips.filter(
        (c) =>
          c.trackId === 'track-video' &&
          (c.type === 'video' || c.type === 'image' || c.type === 'ai-scene')
      );

      const beatPattern =
        tpl.cutPattern && tpl.cutPattern.length > 0 ? tpl.cutPattern : [3.2, 3.2, 3.2, 3.2];

      let nextVideoClips: TimelineClip[] = [];
      let totalDur = tpl.duration;

      if (keepExistingMedia && existingVisuals.length > 0) {
        let cursor = 0;
        const slotCount = Math.max(existingVisuals.length, beatPattern.length);
        for (let idx = 0; idx < slotCount; idx++) {
          const base = existingVisuals[idx % existingVisuals.length];
          const segDur = beatPattern[idx % beatPattern.length] || 2.8;
          nextVideoClips.push({
            ...base,
            id: uid('tplv'),
            name: `${tpl.code} Beat #${idx + 1}`,
            startTime: Math.round(cursor * 100) / 100,
            duration: segDur,
            transitionIn: idx === 0 ? 'none' : tpl.transition,
            motion: base.type === 'image' ? tpl.motion : base.motion,
            speedCurve: tpl.speedCurve,
            effect: tpl.effect,
            effectBpm: tpl.bpm,
            color: { ...base.color, filter: tpl.filter, vignette: 20 },
          });
          cursor += segDur;
        }
        totalDur = Math.round(cursor * 100) / 100;
      } else {
        let cursor = 0;
        for (let i = 0; i < beatPattern.length; i++) {
          const asset = mediaSource[i % Math.max(1, mediaSource.length)];
          const segDur = beatPattern[i] || 2.8;
          nextVideoClips.push({
            id: uid('tplv'),
            trackId: 'track-video',
            type: asset?.type === 'video' ? 'video' : 'image',
            assetId: asset?.id,
            name: `${tpl.code} Beat #${i + 1}`,
            startTime: Math.round(cursor * 100) / 100,
            duration: segDur,
            trimStart: 0,
            speed: 1,
            speedCurve: tpl.speedCurve,
            volume: 1,
            fadeIn: i === 0 ? 0 : Math.min(0.12, segDur * 0.15),
            fadeOut: Math.min(0.16, segDur * 0.2),
            transitionIn: i === 0 ? 'none' : tpl.transition,
            motion: tpl.motion,
            effect: tpl.effect,
            effectBpm: tpl.bpm,
            transform: { ...DEFAULT_TRANSFORM },
            color: { ...DEFAULT_COLOR, filter: tpl.filter, vignette: 22 },
            thumbnailUrl: asset?.thumbnailUrl,
          });
          cursor += segDur;
        }
        totalDur = Math.round(cursor * 100) / 100;
      }

      // Template captions
      const capPer = Math.max(2.0, totalDur / Math.max(1, tpl.captionLines.length));
      const subClips: TimelineClip[] = tpl.captionLines.map((line, i) => ({
        id: uid('tplsub'),
        trackId: 'track-sub',
        type: 'text',
        name: `Sub ${i + 1}: ${line.slice(0, 20)}`,
        startTime: Math.round((i * capPer + 0.08) * 100) / 100,
        duration: Math.max(1.6, capPer - 0.25),
        trimStart: 0,
        speed: 1,
        volume: 1,
        fadeIn: 0.12,
        fadeOut: 0.12,
        transitionIn: 'none',
        transform: { ...DEFAULT_TRANSFORM, y: 32 },
        color: { ...DEFAULT_COLOR },
        textData: {
          text: line,
          lang: 'vi',
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 34,
          fontWeight: 800,
          color: tpl.textColor,
          strokeColor: '#000000',
          strokeWidth: 4,
          bgColor: '#090D12',
          bgOpacity: 0.68,
          align: 'center',
          animation: tpl.textAnimation,
          highlightColor: tpl.highlightColor,
          isSubtitle: true,
        },
      }));

      // Template trendy badge
      const badgeClip: TimelineClip = {
        id: uid('tplbadge'),
        trackId: 'track-overlay',
        type: 'sticker',
        name: `Nhãn: ${tpl.badgeText}`,
        startTime: 0,
        duration: totalDur,
        trimStart: 0,
        speed: 1,
        volume: 1,
        fadeIn: 0,
        fadeOut: 0.3,
        transitionIn: 'none',
        transform: { ...DEFAULT_TRANSFORM, x: -30, y: -38, scale: 0.85 },
        color: { ...DEFAULT_COLOR },
        stickerData: {
          badgeText: tpl.badgeText,
          badgeBg: tpl.badgeBg,
          badgeColor: '#061314',
          shape: 'pill',
        },
      };

      // Template genre-matched BGM
      const synth = generateSynthAudio(tpl.bgm);
      const bgmAsset: MediaAsset = {
        id: uid('tplbgm'),
        name: `Nhạc ${tpl.musicLabel} (${tpl.bpm} BPM).wav`,
        type: 'audio',
        url: synth.url,
        duration: synth.duration,
        waveform: synth.waveform,
        sourceTag: 'synth-audio',
        createdAt: Date.now(),
      };
      setAssets((prev) => [bgmAsset, ...prev]);

      const bgmClip: TimelineClip = {
        id: uid('tplbgmc'),
        trackId: 'track-audio',
        type: 'audio',
        assetId: bgmAsset.id,
        name: `BGM: ${tpl.musicLabel} • ${tpl.bpm} BPM`,
        startTime: 0,
        duration: totalDur,
        trimStart: 0,
        speed: 1,
        volume: 0.78,
        loop: true,
        fadeIn: 0.3,
        fadeOut: 0.9,
        transitionIn: 'none',
        transform: { ...DEFAULT_TRANSFORM },
        color: { ...DEFAULT_COLOR },
        waveform: synth.waveform,
      };

      setClips([...nextVideoClips, ...subClips, badgeClip, bgmClip]);
      setSelectedClipId(nextVideoClips[0]?.id || null);
      setCurrentTime(0);
      setMobileSheet('none');
      setIsPlaying(true);
      showToast(
        `Đã áp Mẫu ${tpl.code}: ${tpl.name} (${tpl.effectLabel} • ${tpl.speedCurve} • ${tpl.musicLabel} ${tpl.bpm} BPM • ${nextVideoClips.length} nhịp)!`
      );
    },
    [assets, clips, pushHistory, showToast]
  );

  // Import & Dub YouTube or Direct Video Link onto Timeline
  const handleUrlVideoDubbed = useCallback(
    (
      result: UrlVideoDubResult,
      options: { muteOriginalVideo: boolean; targetLang: string }
    ) => {
      pushHistory();
      setIsPlaying(false);
      setProjectTitle(`${result.info.title.slice(0, 38)} (Lồng tiếng Việt)`);

      const newAssets: MediaAsset[] = [
        result.visualAsset,
        ...result.cues.map((c) => c.voiceAsset),
      ];
      setAssets((prev) => [...newAssets, ...prev]);

      const mainClip: TimelineClip = {
        id: uid('urlmain'),
        trackId: 'track-video',
        type: result.visualAsset.type === 'video' ? 'video' : 'image',
        assetId: result.visualAsset.id,
        name: result.info.title,
        startTime: 0,
        duration: result.totalDuration,
        trimStart: 0,
        speed: 1,
        volume: options.muteOriginalVideo ? 0 : 0.3,
        muted: options.muteOriginalVideo,
        fadeIn: 0,
        fadeOut: 0.4,
        transitionIn: 'none',
        motion: result.visualAsset.type === 'image' ? 'ken-burns' : 'none',
        transform: { ...DEFAULT_TRANSFORM },
        color: { ...DEFAULT_COLOR },
        thumbnailUrl: result.visualAsset.thumbnailUrl,
      };

      const subClips: TimelineClip[] = result.cues.map((cue, idx) => ({
        id: uid('urlsub'),
        trackId: 'track-sub',
        type: 'text',
        name: `Sub VI #${idx + 1}: ${cue.translatedText.slice(0, 20)}`,
        startTime: cue.startTime,
        duration: cue.duration,
        trimStart: 0,
        speed: 1,
        volume: 1,
        fadeIn: 0.12,
        fadeOut: 0.15,
        transitionIn: 'none',
        transform: { ...DEFAULT_TRANSFORM, y: 34 },
        color: { ...DEFAULT_COLOR },
        textData: {
          text: cue.translatedText,
          translatedFrom: cue.originalText,
          speakerName: cue.speakerName,
          lang: options.targetLang,
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 32,
          fontWeight: 800,
          color: '#FFFFFF',
          strokeColor: '#000000',
          strokeWidth: 4,
          bgColor: '#090D12',
          bgOpacity: 0.76,
          align: 'center',
          animation: 'karaoke',
          highlightColor: '#00D4C8',
          isSubtitle: true,
        },
      }));

      const voiceClips: TimelineClip[] = result.cues.map((cue) => {
        const char = getVoiceById(cue.voiceId);
        return {
          id: uid('urlvoc'),
          trackId: 'track-voice',
          type: 'audio',
          assetId: cue.voiceAsset.id,
          name: cue.voiceAsset.name,
          startTime: cue.startTime,
          duration: cue.voiceAsset.duration,
          trimStart: 0,
          speed: 1,
          volume: 1,
          fadeIn: 0.06,
          fadeOut: 0.1,
          transitionIn: 'none',
          transform: { ...DEFAULT_TRANSFORM },
          color: { ...DEFAULT_COLOR },
          waveform: cue.voiceAsset.waveform,
          ttsText: cue.translatedText,
          ttsLang: char.lang,
          ttsVoiceId: char.id,
          ttsPitch: char.pitch,
          ttsRate: char.rate,
          speakerName: char.name,
          isRealAudioSpeech: cue.isRealAudioSpeech,
        };
      });

      setClips([mainClip, ...subClips, ...voiceClips]);
      setSelectedClipId(mainClip.id);
      setCurrentTime(0);
      setMobileSheet('none');
    },
    [pushHistory]
  );

  // Filter application
  const handleApplyFilterToSelected = useCallback(
    (filter: FilterPreset) => {
      pushHistory();
      const isMedia = (c: TimelineClip) =>
        c.type === 'video' || c.type === 'image' || c.type === 'ai-scene';
      const target =
        clips.find((c) => c.id === selectedClipId && isMedia(c)) || clips.find(isMedia);
      if (!target) {
        showToast('Chưa có clip Video hoặc Ảnh trên Timeline');
        return;
      }
      handleUpdateClip(target.id, (prev) => ({
        ...prev,
        color: { ...prev.color, filter },
      }));
      setSelectedClipId(target.id);
      showToast(`Đã áp bộ lọc "${filter}" cho ${target.name}`);
    },
    [clips, handleUpdateClip, pushHistory, selectedClipId, showToast]
  );

  const handleApplyFilterToAllVisuals = useCallback(
    (filter: FilterPreset) => {
      pushHistory();
      setClips((prev) =>
        prev.map((c) =>
          c.type === 'video' || c.type === 'image' || c.type === 'ai-scene'
            ? { ...c, color: { ...c.color, filter } }
            : c
        )
      );
      showToast(`Đã áp bộ lọc "${filter}" cho toàn bộ video!`);
    },
    [pushHistory, showToast]
  );

  // Save / Load Project JSON
  const handleSaveJson = async () => {
    const payload = {
      version: 1,
      projectTitle,
      aspectRatio,
      tracks,
      clips,
      savedAt: new Date().toISOString(),
    };
    try {
      await saveOrShareTextFile(
        JSON.stringify(payload, null, 2),
        `${projectTitle.replace(/\s+/g, '_')}.dakken.json`,
        'application/json'
      );
      showToast('Đã lưu tệp dự án .dakken.json');
    } catch {
      showToast('Không thể lưu tệp dự án');
    }
  };

  const handleLoadJson = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.tracks && parsed.clips) {
        pushHistory();
        setProjectTitle(parsed.projectTitle || 'Dự án đã mở');
        setAspectRatio(parsed.aspectRatio || '16:9');
        setTracks(parsed.tracks);
        setClips(parsed.clips);
        showToast('Đã mở dự án thành công!');
      }
    } catch {
      showToast('Tệp dự án JSON không hợp lệ');
    }
  };

  // Global Keyboard Shortcuts (Space, S, Del, Ctrl+Z, Ctrl+Y, Ctrl+D)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleSplitAtPlayhead();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedClipId) {
          e.preventDefault();
          handleDeleteClip(selectedClipId);
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDeleteClip, handleDuplicateSelected, handleRedo, handleSplitAtPlayhead, handleUndo, selectedClipId]);

  const selectedClip = useMemo(
    () => clips.find((c) => c.id === selectedClipId) || null,
    [clips, selectedClipId]
  );

  const hasApiKeys = Boolean(
    apiSettings.apizApiKey?.trim() ||
      apiSettings.customApiKey?.trim() ||
      apiSettings.geminiApiKey?.trim() ||
      apiSettings.openaiApiKey?.trim() ||
      apiSettings.elevenLabsApiKey?.trim() ||
      apiSettings.falApiKey?.trim() ||
      apiSettings.runwayApiKey?.trim() ||
      apiSettings.pexelsApiKey?.trim() ||
      apiSettings.pixabayApiKey?.trim()
  );

  const navItems: { id: LeftTab; label: string; icon: React.ReactNode; ai?: boolean }[] = [
    { id: 'media', label: t.tabMedia, icon: <FolderKanban size={18} /> },
    { id: 'templates', label: t.tabTemplates, icon: <Flame size={18} />, ai: true },
    { id: 'ai-video', label: t.tabAiVideo, icon: <Sparkles size={18} />, ai: true },
    { id: 'text', label: t.tabText, icon: <Type size={18} /> },
    { id: 'voice', label: t.tabVoice, icon: <Mic size={18} /> },
    { id: 'translate', label: t.tabTranslate, icon: <Languages size={18} />, ai: true },
    { id: 'overlay', label: t.tabOverlay, icon: <Layers size={18} /> },
    { id: 'filter', label: t.tabFilter, icon: <Sliders size={18} /> },
    { id: 'audio', label: t.tabAudio, icon: <Music size={18} /> },
  ];

  const activeNav = navItems.find((n) => n.id === activeTab)!;

  return (
    <div className="studio-shell">
      <TopBar
        projectTitle={projectTitle}
        onChangeTitle={setProjectTitle}
        aspectRatio={aspectRatio}
        onChangeAspectRatio={(r) => {
          pushHistory();
          setAspectRatio(r);
        }}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'vi' ? 'en' : 'vi'))}
        onOpenSettings={() => setShowSettings(true)}
        onOpenGeminiConnect={() => setShowGeminiConnect(true)}
        geminiConnected={Boolean(
          apiSettings.apizApiKey?.trim() ||
            apiSettings.geminiApiKey?.trim() ||
            (apiSettings.customApiBaseUrl?.trim() && apiSettings.customApiKey?.trim())
        )}
        onOpenExport={() => {
          setIsPlaying(false);
          setShowExport(true);
        }}
        onSaveJson={handleSaveJson}
        onLoadJson={handleLoadJson}
        hasApiKeys={hasApiKeys}
        t={t}
      />

      <main className="workspace-main">
        {/* Left Navigation Rail */}
        <nav className="left-rail" aria-label="Công cụ chỉnh sửa">
          {navItems.map((item) => (
            <button
              key={item.id}
              id={`nav-tab-${item.id}`}
              className={`rail-btn ${activeTab === item.id ? 'active' : ''} ${
                item.ai ? 'ai-highlight' : ''
              }`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Left Tool Drawer (side panel on desktop, slide-up sheet on mobile) */}
        {mobileSheet !== 'none' && (
          <div
            className="mobile-sheet-backdrop"
            onClick={() => setMobileSheet('none')}
          />
        )}
        <aside className={`left-drawer ${mobileSheet === 'tool' ? 'mobile-open' : ''}`}>
          <div className="drawer-header">
            <h2 className="drawer-title">
              {activeNav.icon}
              <span>{activeNav.label}</span>
            </h2>
            <button
              className="btn btn-icon btn-ghost mobile-sheet-close"
              onClick={() => setMobileSheet('none')}
              aria-label="Đóng bảng công cụ"
            >
              <X size={16} />
            </button>
          </div>
          <div className="drawer-body">
            {activeTab === 'media' && (
              <MediaPanel
                assets={assets}
                onUploadFiles={handleUploadFiles}
                onAddAssetToTimeline={handleAddAssetToTimeline}
                onStitchAllVideos={(videoAssets) => {
                  pushHistory();
                  const stitched = stitchVideoAssetsToClips(videoAssets, 'fade');
                  setClips((prev) => [
                    ...prev.filter((c) => c.trackId !== 'track-video'),
                    ...stitched,
                  ]);
                  setCurrentTime(0);
                  const total = stitched.reduce((acc, c) => acc + c.duration, 0);
                  showToast(
                    `Đã ghép liền mạch ${stitched.length} clip thành 1 phim dài (${Math.round(total)}s) với chuyển cảnh & màu điện ảnh đồng nhất!`
                  );
                }}
                onNotify={showToast}
              />
            )}
            {activeTab === 'templates' && (
              <TemplatesPanel
                onApplyTemplate={handleApplyCapCutTemplate}
                onNotify={showToast}
              />
            )}
            {activeTab === 'ai-video' && (
              <AiVideoPanel
                assets={assets}
                aspectRatio={aspectRatio}
                apiSettings={apiSettings}
                onChangeAspectRatio={(r) => {
                  pushHistory();
                  setAspectRatio(r);
                }}
                onUploadFiles={handleUploadFiles}
                onOpenSettings={() => setShowSettings(true)}
                onOpenGeminiConnect={() => setShowGeminiConnect(true)}
                onLongFormGenerated={(res, opts) => {
                  void handleLongFormGenerated(res, opts);
                  setMobileSheet('none');
                }}
                onNotify={showToast}
              />
            )}
            {activeTab === 'text' && (
              <TextSubPanel
                clips={clips}
                currentTime={currentTime}
                onAddTextClip={handleAddTextClip}
                onSelectClip={(id) => {
                  setSelectedClipId(id);
                  const found = clips.find((c) => c.id === id);
                  if (found) setCurrentTime(found.startTime + 0.1);
                }}
                onNotify={showToast}
              />
            )}
            {activeTab === 'voice' && (
              <VoiceTtsPanel
                apiSettings={apiSettings}
                currentTime={currentTime}
                onVoiceAssetCreated={handleVoiceAssetCreated}
                onStartPlaybackForDubbing={() => setIsPlaying(true)}
                onPausePlayback={() => setIsPlaying(false)}
                onNotify={showToast}
              />
            )}
            {activeTab === 'translate' && (
              <TranslatePanel
                clips={clips}
                apiSettings={apiSettings}
                onUpdateClip={handleUpdateClip}
                onVoiceAssetCreated={handleVoiceAssetCreated}
                onUrlVideoDubbed={handleUrlVideoDubbed}
                onNotify={showToast}
              />
            )}
            {activeTab === 'overlay' && (
              <OverlayPanel
                assets={assets}
                onUploadFiles={handleUploadFiles}
                onAddAssetAsOverlay={(asset) => handleAddAssetToTimeline(asset, true)}
                onAddSticker={handleAddSticker}
              />
            )}
            {activeTab === 'filter' && (
              <FilterPanel
                selectedClip={selectedClip}
                onApplyFilterToSelected={handleApplyFilterToSelected}
                onApplyFilterToAllVisuals={handleApplyFilterToAllVisuals}
              />
            )}
            {activeTab === 'audio' && (
              <AudioPanel
                onAddAudioAsset={(asset) => {
                  setAssets((prev) => [asset, ...prev]);
                  handleAddAssetToTimeline(asset, false);
                }}
                onUploadFiles={handleUploadFiles}
                onNotify={showToast}
              />
            )}
          </div>
        </aside>

        {/* Center Live Video Preview */}
        <PreviewStage
          tracks={tracks}
          clips={clips}
          assets={assets}
          mediaElementsRef={mediaElementsRef}
          mediaVersion={mediaVersion}
          aspectRatio={aspectRatio}
          currentTime={currentTime}
          totalDuration={totalDuration}
          isPlaying={isPlaying}
          masterVolume={masterVolume}
          selectedClipId={selectedClipId}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onSeek={(time) => {
            setCurrentTime(Math.max(0, time));
            spokenTtsRef.current.clear();
          }}
          onChangeMasterVolume={setMasterVolume}
          onDragSelectedClip={handleDragSelectedClip}
        />

        {/* Right Properties Inspector (side panel on desktop, slide-up sheet on mobile) */}
        <div className={`inspector-shell ${mobileSheet === 'inspector' ? 'mobile-open' : ''}`}>
          <button
            className="btn btn-icon btn-ghost mobile-sheet-close mobile-inspector-close"
            onClick={() => setMobileSheet('none')}
            aria-label="Đóng thuộc tính"
          >
            <X size={16} />
          </button>
          <InspectorPanel
            clip={selectedClip}
            onUpdateClip={handleUpdateClip}
            onDeleteClip={handleDeleteClip}
            t={t}
          />
        </div>
      </main>

      {/* Bottom Multi-Track Timeline */}
      <Timeline
        tracks={tracks}
        clips={clips}
        currentTime={currentTime}
        totalDuration={totalDuration}
        selectedClipId={selectedClipId}
        onSelectClip={setSelectedClipId}
        onSeek={(time) => {
          setCurrentTime(Math.max(0, time));
          spokenTtsRef.current.clear();
        }}
        onMoveClip={handleMoveClip}
        onTrimClip={handleTrimClip}
        onSplitAtPlayhead={handleSplitAtPlayhead}
        onDuplicateSelected={handleDuplicateSelected}
        onDeleteSelected={() => selectedClipId && handleDeleteClip(selectedClipId)}
        onToggleTrackFlag={handleToggleTrackFlag}
        t={t}
      />

      {/* Unified Mobile Bottom Tool Bar (Android / iOS / Small Screens <= 900px) */}
      <nav className="mobile-bottom-bar" aria-label="Thanh công cụ di động">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`mobile-bar-btn ${
              mobileSheet === 'tool' && activeTab === item.id ? 'active' : ''
            } ${item.ai ? 'ai-highlight' : ''}`}
            onClick={() => {
              if (mobileSheet === 'tool' && activeTab === item.id) {
                setMobileSheet('none');
              } else {
                setActiveTab(item.id);
                setMobileSheet('tool');
              }
            }}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
        <button
          className={`mobile-bar-btn ${mobileSheet === 'inspector' ? 'active' : ''}`}
          onClick={() =>
            setMobileSheet((prev) => (prev === 'inspector' ? 'none' : 'inspector'))
          }
        >
          <SlidersHorizontal size={18} />
          <span>{t.inspectorTitle}</span>
        </button>
      </nav>

      {/* Modals */}
      {showGeminiConnect && (
        <GeminiConnectModal
          settings={apiSettings}
          onSave={(next) => {
            setApiSettings(next);
            try {
              localStorage.setItem(STORAGE_API_KEY, JSON.stringify(next));
            } catch {
              // ignore storage quota
            }
          }}
          onClose={() => setShowGeminiConnect(false)}
          onNotify={showToast}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={apiSettings}
          onSave={(next) => {
            setApiSettings(next);
            try {
              localStorage.setItem(STORAGE_API_KEY, JSON.stringify(next));
            } catch {
              // ignore storage quota
            }
            showToast('Đã lưu cài đặt API AI!');
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showExport && (
        <ExportModal
          projectTitle={projectTitle}
          tracks={tracks}
          clips={clips}
          assets={assets}
          mediaElementsRef={mediaElementsRef}
          aspectRatio={aspectRatio}
          totalDuration={totalDuration}
          onClose={() => setShowExport(false)}
        />
      )}

      {toast && (
        <div className="toast-banner" role="status">
          <CheckCircle2 size={14} color="#00d4c8" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
