import type { ApiSettings } from '../types/editor';
import { encodeAudioBufferToWav, extractWaveformFromBlob, extractWaveformFromBuffer } from './audioSynth';
import { EMOTION_MODIFIERS, getVoiceById, type VoiceCharacter, type VoiceEmotion } from './voiceCast';

export interface TtsRequest {
  text: string;
  lang: string; // 'vi-VN', 'en-US', etc.
  rate: number; // 0.6..1.8
  pitch: number; // 0.6..1.5
  voiceId?: string;
  emotion?: VoiceEmotion;
  voicePreset?: 'nova' | 'alloy' | 'echo' | 'fable' | 'onyx' | 'shimmer';
  apiSettings: ApiSettings;
  previewImmediately?: boolean;
}

export interface TtsResult {
  blob: Blob;
  url: string;
  duration: number;
  waveform: number[];
  engineUsed: 'openai' | 'elevenlabs' | 'neural-vietnamese' | 'browser-speech';
  voiceName: string;
  appliedPitch: number;
  appliedRate: number;
  isRealAudioSpeech: boolean;
}

let activePreviewAudio: HTMLAudioElement | null = null;

/**
 * Shapes a real Vietnamese MP3 AudioBuffer with character-specific vocal EQ & pitch/speed
 * (deeper warm bass for Male characters, crisp clarity for Female characters, lighter tone for Child)
 * while keeping 100% genuine human Vietnamese pronunciation!
 */
async function shapeRealSpeechForCharacter(
  rawMp3Blob: Blob,
  char: VoiceCharacter,
  rate: number,
  pitch: number
): Promise<{ blob: Blob; duration: number; waveform: number[] }> {
  const arr = await rawMp3Blob.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const decodeCtx = new AudioCtx();
  const decoded = await decodeCtx.decodeAudioData(arr.slice(0));
  await decodeCtx.close();

  // Compute subtle, natural playbackRate shift so Vietnamese words stay clear & intelligible
  // while Male / Female / Child voices sound distinctly different
  const pitchFactor = Math.max(0.84, Math.min(1.22, 1 + (pitch - 1) * 0.45));
  const speedFactor = Math.max(0.82, Math.min(1.28, rate * pitchFactor));
  const outDuration = Math.max(0.4, decoded.duration / speedFactor);
  const sampleRate = decoded.sampleRate;
  const outLength = Math.ceil(outDuration * sampleRate);

  const offline = new OfflineAudioContext(
    decoded.numberOfChannels,
    outLength,
    sampleRate
  );
  const src = offline.createBufferSource();
  src.buffer = decoded;
  src.playbackRate.value = speedFactor;

  // Vocal character EQ filter (warm low-shelf for male, bright presence for female/child)
  const lowShelf = offline.createBiquadFilter();
  lowShelf.type = 'lowshelf';
  lowShelf.frequency.value = 260;
  lowShelf.gain.value = char.gender === 'male' ? 6.5 : char.gender === 'child' ? -5.0 : -1.5;

  const highShelf = offline.createBiquadFilter();
  highShelf.type = 'highshelf';
  highShelf.frequency.value = 2600;
  highShelf.gain.value = char.gender === 'male' ? -2.5 : char.gender === 'child' ? 4.5 : 2.5;

  const compressor = offline.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.ratio.value = 3;

  src.connect(lowShelf);
  lowShelf.connect(highShelf);
  highShelf.connect(compressor);
  compressor.connect(offline.destination);
  src.start(0);

  const rendered = await offline.startRendering();
  const waveform = extractWaveformFromBuffer(rendered, 44);
  const wavBlob = encodeAudioBufferToWav(rendered);
  return { blob: wavBlob, duration: rendered.duration, waveform };
}

/**
 * Creates a clean silent timing WAV placeholder (NO annoying sine-wave beeps!)
 * used ONLY if both cloud APIs and /api/tts are unreachable in an offline sandbox.
 */
function buildSilentTimingWav(text: string, rate: number): {
  blob: Blob;
  duration: number;
  waveform: number[];
} {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const estDuration = Math.max(1.8, Math.min(28, words.length / (2.5 * rate) + 0.6));
  const sampleRate = 8000;
  const length = Math.floor(sampleRate * estDuration);
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  const buffer = ctx.createBuffer(1, length, sampleRate);
  // Keep channel silent (zeros) so no ugly beep/hum ever plays over Vietnamese speech!
  const blob = encodeAudioBufferToWav(buffer);
  void ctx.close();

  // Visual speech-envelope waveform for timeline display
  const waveform = Array.from({ length: 44 }, (_, i) =>
    i % 7 === 6 ? 0.14 : 0.28 + 0.62 * Math.abs(Math.sin(i * 0.72 + words.length))
  );
  return { blob, duration: estDuration, waveform };
}

/**
 * Plays real Vietnamese voice preview:
 * 1) First tries /api/tts (genuine neural Vietnamese MP3!)
 * 2) Falls back to browser SpeechSynthesis ONLY with a real matching Vietnamese voice
 */
export async function speakBrowserPreview(
  text: string,
  lang: string,
  rate = 1,
  pitch = 1,
  voiceId?: string
): Promise<void> {
  const clean = text.trim();
  if (!clean) return;
  const char = voiceId ? getVoiceById(voiceId) : undefined;
  const targetLang = (lang || char?.lang || 'vi-VN').split('-')[0].toLowerCase();

  // Stop any previous preview audio
  if (activePreviewAudio) {
    activePreviewAudio.pause();
    activePreviewAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }

  // 1) Try real neural Vietnamese MP3 from /api/tts
  try {
    const resp = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean, lang: targetLang }),
    });
    if (resp.ok && resp.headers.get('content-type')?.includes('audio')) {
      const mp3Blob = await resp.blob();
      if (mp3Blob.size > 200) {
        const shaped = char
          ? await shapeRealSpeechForCharacter(mp3Blob, char, rate, pitch)
          : { blob: mp3Blob };
        const url = URL.createObjectURL(shaped.blob);
        const audio = new Audio(url);
        audio.onended = () => URL.revokeObjectURL(url);
        activePreviewAudio = audio;
        await audio.play();
        return;
      }
    }
  } catch {
    // Fallback to browser SpeechSynthesis below
  }

  // 2) Strict Vietnamese Web Speech fallback (only use real matching language voice!)
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = lang || char?.lang || 'vi-VN';
    utter.rate = Math.max(0.65, Math.min(1.65, rate));
    utter.pitch = Math.max(0.65, Math.min(1.55, pitch));

    const voices = window.speechSynthesis.getVoices();
    const matching = voices.filter((v) =>
      v.lang.toLowerCase().replace('_', '-').startsWith(targetLang)
    );
    if (matching.length > 0) {
      if (char) {
        const genderHint =
          char.gender === 'male'
            ? /nam|minh|an|male|david|alex|daniel/i
            : /nu|hoai|my|linh|female|samantha|victoria|google/i;
        const genderMatch = matching.find((v) => genderHint.test(v.name));
        if (genderMatch) {
          utter.voice = genderMatch;
        } else {
          const hash = char.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
          utter.voice = matching[hash % matching.length];
        }
      } else {
        utter.voice = matching[0];
      }
    }
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech synthesis errors
  }
}

export async function generateSpeechAudio(req: TtsRequest): Promise<TtsResult> {
  const cleanText = req.text.trim();
  if (!cleanText) throw new Error('Vui lòng nhập văn bản cần đọc');

  const char = getVoiceById(req.voiceId);
  const emotionMod = EMOTION_MODIFIERS[req.emotion || 'natural'];
  const appliedRate = Math.max(0.65, Math.min(1.6, req.rate * emotionMod.rateMul));
  const appliedPitch = Math.max(0.65, Math.min(1.5, req.pitch * emotionMod.pitchMul));
  const openaiVoice = req.voicePreset || char.openaiVoice;
  const langShort = (req.lang || char.lang || 'vi-VN').split('-')[0].toLowerCase();

  // 1) OpenAI TTS API if key configured
  if (req.apiSettings.openaiApiKey?.trim()) {
    try {
      const resp = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${req.apiSettings.openaiApiKey.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'tts-1',
          voice: openaiVoice,
          input: cleanText,
          speed: Math.max(0.5, Math.min(2.0, appliedRate)),
        }),
      });
      if (resp.ok) {
        const blob = await resp.blob();
        const { waveform, duration } = await extractWaveformFromBlob(blob, 44);
        const url = URL.createObjectURL(blob);
        if (req.previewImmediately) {
          const a = new Audio(url);
          void a.play();
        }
        return {
          blob,
          url,
          duration,
          waveform,
          engineUsed: 'openai',
          voiceName: char.name,
          appliedPitch,
          appliedRate,
          isRealAudioSpeech: true,
        };
      }
    } catch {
      // Fall through
    }
  }

  // 2) ElevenLabs Multilingual v2 API if key configured
  if (req.apiSettings.elevenLabsApiKey?.trim()) {
    try {
      const resp = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${char.elevenLabsVoiceId}`,
        {
          method: 'POST',
          headers: {
            'xi-api-key': req.apiSettings.elevenLabsApiKey.trim(),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text: cleanText,
            model_id: 'eleven_multilingual_v2',
          }),
        }
      );
      if (resp.ok) {
        const blob = await resp.blob();
        const { waveform, duration } = await extractWaveformFromBlob(blob, 44);
        const url = URL.createObjectURL(blob);
        if (req.previewImmediately) {
          const a = new Audio(url);
          void a.play();
        }
        return {
          blob,
          url,
          duration,
          waveform,
          engineUsed: 'elevenlabs',
          voiceName: char.name,
          appliedPitch,
          appliedRate,
          isRealAudioSpeech: true,
        };
      }
    } catch {
      // Fall through
    }
  }

  // 3) Built-in Zero-Key Real Neural Vietnamese MP3 via /api/tts + Character Vocal Shaping!
  try {
    const resp = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleanText, lang: langShort }),
    });
    if (resp.ok && resp.headers.get('content-type')?.includes('audio')) {
      const mp3Blob = await resp.blob();
      if (mp3Blob.size > 200) {
        const shaped = await shapeRealSpeechForCharacter(mp3Blob, char, appliedRate, appliedPitch);
        const url = URL.createObjectURL(shaped.blob);
        if (req.previewImmediately) {
          if (activePreviewAudio) activePreviewAudio.pause();
          const a = new Audio(url);
          activePreviewAudio = a;
          void a.play();
        }
        return {
          blob: shaped.blob,
          url,
          duration: shaped.duration,
          waveform: shaped.waveform,
          engineUsed: 'neural-vietnamese',
          voiceName: char.name,
          appliedPitch,
          appliedRate,
          isRealAudioSpeech: true,
        };
      }
    }
  } catch {
    // Fall through to offline SpeechSynthesis fallback
  }

  // 4) Offline fallback: NO sine waves! Clean silent timing clip + strict vi-VN SpeechSynthesis
  if (req.previewImmediately !== false) {
    void speakBrowserPreview(cleanText, req.lang || char.lang, appliedRate, appliedPitch, char.id);
  }
  const silent = buildSilentTimingWav(cleanText, appliedRate);
  return {
    blob: silent.blob,
    url: URL.createObjectURL(silent.blob),
    duration: silent.duration,
    waveform: silent.waveform,
    engineUsed: 'browser-speech',
    voiceName: char.name,
    appliedPitch,
    appliedRate,
    isRealAudioSpeech: false,
  };
}
