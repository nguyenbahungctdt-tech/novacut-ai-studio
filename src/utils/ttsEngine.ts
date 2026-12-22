import type { ApiSettings } from '../types/editor';
import { encodeAudioBufferToWav, extractWaveformFromBlob, extractWaveformFromBuffer } from './audioSynth';

export interface TtsRequest {
  text: string;
  lang: string; // 'vi-VN', 'en-US', 'ja-JP', 'ko-KR', 'zh-CN', 'fr-FR'
  rate: number; // 0.6..1.8
  pitch: number; // 0.6..1.5
  voicePreset: 'nova' | 'alloy' | 'echo' | 'shimmer';
  apiSettings: ApiSettings;
}

export interface TtsResult {
  blob: Blob;
  url: string;
  duration: number;
  waveform: number[];
  engineUsed: 'openai' | 'elevenlabs' | 'browser-speech';
}

/**
 * Generates an exportable speech-cadence WAV track matching the text length & syllables
 * when running in zero-key browser SpeechSynthesis mode, so the timeline always has a real
 * audio clip with accurate duration & waveform, while preview also speaks via Web Speech API.
 */
function buildCadenceVoiceGuideWav(text: string, rate: number, pitch: number): {
  blob: Blob;
  duration: number;
  waveform: number[];
} {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const estDuration = Math.max(1.4, Math.min(25, (words.length / (2.6 * rate)) + 0.6));
  const sampleRate = 22050;
  const length = Math.floor(sampleRate * estDuration);
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const ch = buffer.getChannelData(0);

  const baseFreq = 145 * pitch;
  const syllableDur = estDuration / Math.max(2, words.length * 1.4);

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const sylIdx = Math.floor(t / syllableDur);
    const sylT = (t % syllableDur) / syllableDur;
    // Soft speech-like formant envelope with natural pauses between words
    const isPause = sylIdx % 6 === 5;
    const env = isPause ? 0.02 : Math.sin(sylT * Math.PI) * Math.exp(-sylT * 0.7);
    const intonation = 1 + 0.14 * Math.sin(sylIdx * 1.3 + t * 2.5);
    const f0 = baseFreq * intonation;
    // Very gentle warm vocal tone guide (subtle when SpeechSynthesis speaks on top)
    const formant =
      Math.sin(2 * Math.PI * f0 * t) * 0.09 +
      Math.sin(2 * Math.PI * f0 * 2 * t) * 0.045 +
      Math.sin(2 * Math.PI * f0 * 3 * t) * 0.02;
    ch[i] = formant * env;
  }

  const waveform = extractWaveformFromBuffer(buffer, 44);
  const blob = encodeAudioBufferToWav(buffer);
  void ctx.close();
  return { blob, duration: estDuration, waveform };
}

export function speakBrowserPreview(text: string, lang: string, rate = 1, pitch = 1): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = rate;
    utter.pitch = pitch;
    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
    if (matched) utter.voice = matched;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech synthesis errors
  }
}

export async function generateSpeechAudio(req: TtsRequest): Promise<TtsResult> {
  const cleanText = req.text.trim();
  if (!cleanText) throw new Error('Vui lòng nhập văn bản cần đọc');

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
          voice: req.voicePreset,
          input: cleanText,
          speed: Math.max(0.5, Math.min(2.0, req.rate)),
        }),
      });
      if (resp.ok) {
        const blob = await resp.blob();
        const { waveform, duration } = await extractWaveformFromBlob(blob, 44);
        return {
          blob,
          url: URL.createObjectURL(blob),
          duration,
          waveform,
          engineUsed: 'openai',
        };
      }
    } catch {
      // Fall through to next available engine
    }
  }

  // 2) ElevenLabs Multilingual v2 API if key configured
  if (req.apiSettings.elevenLabsApiKey?.trim()) {
    try {
      const voiceId = '21m00Tcm4TlvDq8ikWAM'; // Rachel multilingual default
      const resp = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
          'xi-api-key': req.apiSettings.elevenLabsApiKey.trim(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: cleanText,
          model_id: 'eleven_multilingual_v2',
        }),
      });
      if (resp.ok) {
        const blob = await resp.blob();
        const { waveform, duration } = await extractWaveformFromBlob(blob, 44);
        return {
          blob,
          url: URL.createObjectURL(blob),
          duration,
          waveform,
          engineUsed: 'elevenlabs',
        };
      }
    } catch {
      // Fall through to zero-key engine
    }
  }

  // 3) Built-in Zero-Key Browser SpeechSynthesis + Cadence Audio Clip
  speakBrowserPreview(cleanText, req.lang, req.rate, req.pitch);
  const synth = buildCadenceVoiceGuideWav(cleanText, req.rate, req.pitch);
  return {
    blob: synth.blob,
    url: URL.createObjectURL(synth.blob),
    duration: synth.duration,
    waveform: synth.waveform,
    engineUsed: 'browser-speech',
  };
}
