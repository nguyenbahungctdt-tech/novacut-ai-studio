export type MediaType = 'video' | 'image' | 'audio';

export type TrackType = 'subtitle' | 'overlay' | 'video' | 'voice' | 'audio';

export type AspectRatio = '16:9' | '9:16' | '1:1' | '4:5';

export type LeftTab =
  | 'media'
  | 'templates'
  | 'ai-video'
  | 'text'
  | 'voice'
  | 'translate'
  | 'overlay'
  | 'filter'
  | 'audio';

export type LanguageCode = 'vi' | 'en';

export type TransitionType = 'none' | 'fade' | 'slide-left' | 'zoom-in' | 'wipe';

export type MotionPreset = 'none' | 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right' | 'ken-burns';

export type FilterPreset =
  | 'none'
  | 'cinematic'
  | 'teal-orange'
  | 'vintage'
  | 'noir'
  | 'vivid'
  | 'cyber-teal'
  | 'warm-gold'
  | 'pastel';

export type TextAnimation = 'none' | 'fade' | 'pop' | 'slide-up' | 'typewriter' | 'karaoke';

export type AiVideoStyle =
  | 'cinematic'
  | 'cyberpunk'
  | 'anime'
  | 'documentary'
  | 'product'
  | 'dreamscape';

export type CameraMotion = 'zoom-in' | 'zoom-out' | 'pan-right' | 'orbit' | 'handheld';

export type SpeedCurvePreset =
  | 'none'
  | 'montage'
  | 'hero-time'
  | 'bullet'
  | 'jump-cut'
  | 'flash-in'
  | 'flash-out';

export type ShotType = 'EWS' | 'WS' | 'MS' | 'CU' | 'ECU' | 'DRONE' | 'POV' | 'OTS';

export type LightingMood =
  | 'golden-hour'
  | 'blue-hour'
  | 'volumetric-fog'
  | 'neon-rain'
  | 'natural-day'
  | 'studio-key';

export type AiRenderMode = 'photoreal-cinema' | '2d-animation' | 'hybrid-overlay';

export type CharacterAction =
  | 'walk'
  | 'wave'
  | 'point'
  | 'sit-coffee'
  | 'row-boat'
  | 'podcast-talk'
  | 'campfire'
  | 'stroll-night'
  | 'present';

export type VideoAiProvider = 'auto-free' | 'apiz' | 'custom' | 'fal' | 'runway' | 'gemini-veo';

export type ApiGateway = 'apiz' | 'gemini' | 'openai' | 'fal' | 'custom';

export type EffectPreset =
  | 'none'
  | 'beat-shake'
  | 'flash-white'
  | 'rgb-glitch'
  | 'film-frame'
  | 'cinema-bars'
  | 'light-leaks'
  | 'countdown-321'
  | 'split-before-after'
  | 'snow-petals'
  | 'glow-bloom';

export type SceneEnvironment =
  | 'sunrise-bay'
  | 'mountain-mist'
  | 'golden-city'
  | 'neon-night'
  | 'ocean-waves'
  | 'forest-light'
  | 'starlight-ridge'
  | 'cafe-food'
  | 'studio-podcast'
  | 'forest-waterfall';

export interface AiSceneData {
  prompt: string;
  sceneTitle: string;
  visualBrief?: string;
  directorPrompt?: string;
  shotType?: ShotType;
  lensSpec?: string;
  lighting?: LightingMood;
  actionDesc?: string;
  characterAction?: CharacterAction;
  renderMode?: AiRenderMode;
  videoSourceKind?: 'ai-mp4' | 'stock-video' | 'living-animation' | 'upload-video' | 'upload-image';
  speakerName?: string;
  speakerVoiceId?: string;
  speakerGender?: 'female' | 'male' | 'child';
  speakerColor?: string;
  dialogueText?: string;
  characterLock?: string;
  showCharacter?: boolean;
  characterPose?: 'host-left' | 'host-right' | 'center-talk' | 'duo-dialogue';
  sceneIndex: number;
  totalScenes: number;
  style: AiVideoStyle;
  camera: CameraMotion;
  environment: SceneEnvironment;
  seed: number;
  referenceAssetId?: string;
  referenceMediaType?: 'image' | 'video';
  keyframeCredit?: string;
  generatedVideoUrl?: string;
  filmGrain?: number;
  letterbox?: boolean;
}

export interface MediaAsset {
  id: string;
  name: string;
  type: MediaType;
  url: string;
  thumbnailUrl?: string;
  duration: number; // seconds
  width?: number;
  height?: number;
  waveform?: number[]; // normalized 0..1 amplitude samples for audio
  sourceTag?: 'upload' | 'sample' | 'ai-video' | 'tts' | 'recording' | 'synth-audio' | 'url-import';
  createdAt: number;
}

export interface ClipTransform {
  x: number; // percentage offset from center (-50..50)
  y: number; // percentage offset from center (-50..50)
  scale: number; // 0.1..3.0
  rotation: number; // degrees -180..180
  opacity: number; // 0..1
  flipH?: boolean;
  flipV?: boolean;
}

export interface ColorAdjustments {
  filter: FilterPreset;
  brightness: number; // -100..100
  contrast: number; // -100..100
  saturation: number; // -100..100
  blur: number; // 0..20
  vignette: number; // 0..100
}

export interface TextClipData {
  text: string;
  translatedFrom?: string;
  speakerName?: string;
  lang?: string;
  fontFamily: string;
  fontSize: number; // base px at 1080p
  fontWeight: number;
  color: string;
  strokeColor: string;
  strokeWidth: number;
  bgColor: string;
  bgOpacity: number;
  align: 'left' | 'center' | 'right';
  animation: TextAnimation;
  highlightColor?: string;
  isSubtitle?: boolean;
}

export interface StickerClipData {
  emoji?: string;
  badgeText?: string;
  badgeBg?: string;
  badgeColor?: string;
  shape?: 'pill' | 'tag' | 'arrow' | 'frame';
}

export interface TimelineClip {
  id: string;
  trackId: string;
  type: 'video' | 'image' | 'audio' | 'text' | 'sticker' | 'ai-scene';
  assetId?: string;
  name: string;
  startTime: number; // timeline position in seconds
  duration: number; // duration on timeline in seconds
  trimStart: number; // source in-point in seconds
  speed: number; // 0.25..4
  speedCurve?: SpeedCurvePreset;
  volume: number; // 0..2
  muted?: boolean;
  loop?: boolean; // loop audio smoothly for long 2-5 minute projects
  fadeIn: number; // seconds
  fadeOut: number; // seconds
  transitionIn: TransitionType;
  motion?: MotionPreset;
  effect?: EffectPreset;
  effectBpm?: number;
  chromaKey?: boolean;
  transform: ClipTransform;
  color: ColorAdjustments;
  textData?: TextClipData;
  stickerData?: StickerClipData;
  aiSceneData?: AiSceneData;
  waveform?: number[];
  thumbnailUrl?: string;
  ttsText?: string;
  ttsLang?: string;
  ttsVoiceId?: string;
  ttsPitch?: number;
  ttsRate?: number;
  speakerName?: string;
  isRealAudioSpeech?: boolean;
}

export interface Track {
  id: string;
  name: string;
  type: TrackType;
  muted: boolean;
  hidden: boolean;
  locked: boolean;
}

export interface ApiSettings {
  geminiApiKey: string;
  openaiApiKey: string;
  elevenLabsApiKey: string;
  runwayApiKey: string;
  falApiKey?: string;
  pexelsApiKey?: string;
  pixabayApiKey?: string;
  preferredGateway?: ApiGateway;
  apizApiKey?: string;
  customApiBaseUrl?: string;
  customApiKey?: string;
  preferredApizScriptModel?: string;
  preferredApizImageModel?: string;
  preferredApizVideoModel?: string;
  preferredVideoProvider?: VideoAiProvider;
  preferredVideoModel?: string;
  preferredGeminiModel?: string;
  preferredGeminiThinkingLevel?: 'MINIMAL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH';
  geminiAutoVeo?: boolean;
}

export interface ProjectSnapshot {
  tracks: Track[];
  clips: TimelineClip[];
  aspectRatio: AspectRatio;
}

export interface AspectDimensions {
  width: number;
  height: number;
  label: string;
}

export const ASPECT_DIMENSIONS: Record<AspectRatio, AspectDimensions> = {
  '16:9': { width: 1280, height: 720, label: '16:9 YouTube' },
  '9:16': { width: 720, height: 1280, label: '9:16 TikTok / Reels' },
  '1:1': { width: 1080, height: 1080, label: '1:1 Vuông' },
  '4:5': { width: 864, height: 1080, label: '4:5 Feed' },
};

export const DEFAULT_TRANSFORM: ClipTransform = {
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  opacity: 1,
  flipH: false,
  flipV: false,
};

export const DEFAULT_COLOR: ColorAdjustments = {
  filter: 'none',
  brightness: 0,
  contrast: 0,
  saturation: 0,
  blur: 0,
  vignette: 0,
};
