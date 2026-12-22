import type { ApiSettings } from '../types/editor';
import { encodeAudioBufferToWav, extractWaveformFromBlob, extractWaveformFromBuffer } from './audioSynth';
import { EMOTION_MODIFIERS, getVoiceById, type VoiceEmotion } from './voiceCast';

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
  engineUsed: 'openai' | 'elevenlabs' | 'browser-speech';
  voiceName: string;
  appliedPitch: number;
  appliedRate: number;
}

/**
 * Generates an exportable speech-cadence WAV track with a character-specific vocal timbre
 * so every character has an audibly distinct voice signature even in zero-key offline mode.
 */
function buildCharacterCadenceWav(
  text: string,
  rate: number,
  pitch: number,
  baseFreqHz: number
): {
  blob: Blob;
  duration: number;
  waveform: number[];
} {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const estDuration = Math.max(1.5, Math.min(28, words.length / (2.55 * rate) + 0.6));
  const sampleRate = 22050;
  const length = Math.floor(sampleRate * estDuration);
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const ch = buffer.getChannelData(0);

  const f0Base = Math.max(75, Math.min(360, baseFreqHz * (0.65 + 0.35 * pitch)));
  const syllableDur = estDuration / Math.max(2, words.length * 1.45);

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const sylIdx = Math.floor(t / syllableDur);
    const sylT = (t % syllableDur) / syllableDur;
    const isPause = sylIdx % 7 === 6;
    const env = isPause ? 0.015 : Math.sin(sylT * Math.PI) * Math.exp(-sylT * 0.65);
    const contour = 1 + 0.16 * Math.sin(sylIdx * 1.47 + t * 2.8);
    const f0 = f0Base * contour;
    // Distinct harmonic profile per voice gender/timbre
    const h2Weight = f0Base > 180 ? 0.055 : 0.04;
    const h3Weight = f0Base < 130 ? 0.032 : 0.018;
    const formant =
      Math.sin(2 * Math.PI * f0 * t) * 0.085 +
      Math.sin(2 * Math.PI * f0 * 2 * t) * h2Weight +
      Math.sin(2 * Math.PI * f0 * 3 * t) * h3Weight;
    ch[i] = formant * env;
  }

  const waveform = extractWaveformFromBuffer(buffer, 44);
  const blob = encodeAudioBufferToWav(buffer);
  void ctx.close();
  return { blob, duration: estDuration, waveform };
}

/**
 * Picks a distinct browser SpeechSynthesisVoice per character index/gender when multiple
 * system voices are available, and applies exact character pitch & rate so each character
 * genuinely sounds different during preview.
 */
export function speakBrowserPreview(
  text: string,
  lang: string,
  rate = 1,
  pitch = 1,
  voiceId?: string
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const char = voiceId ? getVoiceById(voiceId) : undefined;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang || char?.lang || 'vi-VN';
    utter.rate = Math.max(0.55, Math.min(1.85, rate));
    utter.pitch = Math.max(0.5, Math.min(1.8, pitch));

    const voices = window.speechSynthesis.getVoices();
    const langPrefix = utter.lang.slice(0, 2).toLowerCase();
    const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
    if (matching.length > 0) {
      if (char) {
        // Prefer gender-matched or deterministically distinct voice per character
        const genderHint = char.gender === 'male' ? /nam|male|minh|an|david|alex|daniel/i : /nu|female|hoai|linh|samantha|victoria|google/i;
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
  const appliedRate = Math.max(0.6, Math.min(1.75, req.rate * emotionMod.rateMul));
  const appliedPitch = Math.max(0.6, Math.min(1.6, req.pitch * emotionMod.pitchMul));
  const openaiVoice = req.voicePreset || char.openaiVoice;

  // 1) OpenAI TTS API if key configured (real neural distinct voices per character!)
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
        return {
          blob,
          url: URL.createObjectURL(blob),
          duration,
          waveform,
          engineUsed: 'openai',
          voiceName: char.name,
          appliedPitch,
          appliedRate,
        };
      }
    } catch {
      // Fall through to next available engine
    }
  }

  // 2) ElevenLabs Multilingual v2 API if key configured (distinct voice ID per character!)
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
        return {
          blob,
          url: URL.createObjectURL(blob),
          duration,
          waveform,
          engineUsed: 'elevenlabs',
          voiceName: char.name,
          appliedPitch,
          appliedRate,
        };
      }
    } catch {
      // Fall through to zero-key engine
    }
  }

  // 3) Built-in Zero-Key Browser SpeechSynthesis + Character-Timbre WAV Clip
  if (req.previewImmediately !== false) {
    speakBrowserPreview(cleanText, req.lang || char.lang, appliedRate, appliedPitch, char.id);
  }
  const synth = buildCharacterCadenceWav(cleanText, appliedRate, appliedPitch, char.baseFreqHz);
  return {
    blob: synth.blob,
    url: URL.createObjectURL(synth.blob),
    duration: synth.duration,
    waveform: synth.waveform,
    engineUsed: 'browser-speech',
    voiceName: char.name,
    appliedPitch,
    appliedRate,
  };
}
