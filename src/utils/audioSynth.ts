/**
 * Real Web Audio WAV encoder, waveform analyzer, and procedural royalty-free music/SFX synthesizer.
 */

export function encodeAudioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export function extractWaveformFromBuffer(buffer: AudioBuffer, bars = 48): number[] {
  const data = buffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(data.length / bars));
  const peaks: number[] = [];
  let maxPeak = 0.01;
  for (let i = 0; i < bars; i++) {
    let sum = 0;
    const start = i * blockSize;
    const end = Math.min(data.length, start + blockSize);
    for (let j = start; j < end; j++) {
      sum += Math.abs(data[j]);
    }
    const avg = sum / Math.max(1, end - start);
    peaks.push(avg);
    if (avg > maxPeak) maxPeak = avg;
  }
  return peaks.map((p) => Math.max(0.12, Math.min(1, p / maxPeak)));
}

export async function extractWaveformFromBlob(blob: Blob, bars = 48): Promise<{ waveform: number[]; duration: number }> {
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const waveform = extractWaveformFromBuffer(decoded, bars);
    const duration = decoded.duration;
    await ctx.close();
    return { waveform, duration };
  } catch {
    return {
      waveform: Array.from({ length: bars }, (_, i) => 0.25 + 0.55 * Math.abs(Math.sin(i * 0.45))),
      duration: 4,
    };
  }
}

export type SynthPresetId =
  | 'lofi-chill'
  | 'cinematic-pad'
  | 'upbeat-vlog'
  | 'whoosh-sfx'
  | 'pop-sfx'
  | 'chime-sfx';

export interface SynthTrackResult {
  blob: Blob;
  url: string;
  duration: number;
  waveform: number[];
}

export function generateSynthAudio(preset: SynthPresetId): SynthTrackResult {
  const sampleRate = 22050;
  const isSfx = preset.endsWith('-sfx');
  const duration = isSfx ? 1.1 : 12.0;
  const totalSamples = Math.floor(sampleRate * duration);

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  const buffer = ctx.createBuffer(2, totalSamples, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  if (preset === 'lofi-chill') {
    const chords = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
    ];
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const chordIdx = Math.floor(t / 3) % chords.length;
      const chord = chords[chordIdx];
      const localT = t % 3;
      const env = Math.min(1, localT * 6) * Math.exp(-localT * 0.55);
      let sample = 0;
      for (const freq of chord) {
        sample += Math.sin(2 * Math.PI * freq * t) * 0.085;
        sample += Math.sin(2 * Math.PI * freq * 0.5 * t) * 0.035;
      }
      // Subtle soft kick every 0.75s
      const beatT = t % 0.75;
      const kick = Math.sin(2 * Math.PI * (95 * Math.exp(-beatT * 24) + 38) * beatT) * Math.exp(-beatT * 14) * 0.22;
      const fade = Math.min(1, t * 2) * Math.min(1, (duration - t) * 2);
      const val = (sample * env + kick) * fade;
      left[i] = val;
      right[i] = val * 0.96 + Math.sin(2 * Math.PI * chord[0] * t * 1.003) * 0.02 * env * fade;
    }
  } else if (preset === 'cinematic-pad') {
    const notes = [130.81, 196.0, 261.63, 311.13, 392.0];
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const swell = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.14 * t - Math.PI / 2);
      let sL = 0;
      let sR = 0;
      notes.forEach((f, idx) => {
        const detune = 1 + (idx - 2) * 0.0025;
        sL += Math.sin(2 * Math.PI * f * t) * 0.075;
        sR += Math.sin(2 * Math.PI * f * detune * t + 0.4) * 0.075;
      });
      const shimmer = Math.sin(2 * Math.PI * 523.25 * t) * Math.max(0, Math.sin(t * 0.9)) * 0.035;
      const fade = Math.min(1, t * 1.2) * Math.min(1, (duration - t) * 1.2);
      left[i] = (sL * (0.45 + 0.55 * swell) + shimmer) * fade;
      right[i] = (sR * (0.45 + 0.55 * swell) + shimmer * 0.8) * fade;
    }
  } else if (preset === 'upbeat-vlog') {
    const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99];
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const step = Math.floor(t / 0.375);
      const stepT = t % 0.375;
      const freq = melody[step % melody.length];
      const pluck = Math.sin(2 * Math.PI * freq * stepT) * Math.exp(-stepT * 8) * 0.17;
      const bassFreq = step % 8 < 4 ? 130.81 : 146.83;
      const bass = Math.sin(2 * Math.PI * bassFreq * t) * 0.14;
      const hat = (Math.random() * 2 - 1) * Math.exp(-((t % 0.1875) * 45)) * 0.05;
      const fade = Math.min(1, t * 4) * Math.min(1, (duration - t) * 2);
      const v = (pluck + bass + hat) * fade;
      left[i] = v;
      right[i] = v;
    }
  } else if (preset === 'whoosh-sfx') {
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const env = Math.sin((t / duration) * Math.PI);
      const noise = Math.random() * 2 - 1;
      const sweep = Math.sin(2 * Math.PI * (140 + 620 * env) * t);
      const val = (noise * 0.25 + sweep * 0.22) * env * env;
      left[i] = val;
      right[i] = val * 0.9;
    }
  } else if (preset === 'pop-sfx') {
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const env = Math.exp(-t * 22);
      const freq = 220 + 680 * Math.exp(-t * 32);
      const val = Math.sin(2 * Math.PI * freq * t) * env * 0.55;
      left[i] = val;
      right[i] = val;
    }
  } else {
    // chime-sfx
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const env = Math.exp(-t * 3.5);
      const val =
        (Math.sin(2 * Math.PI * 880 * t) * 0.25 +
          Math.sin(2 * Math.PI * 1318.5 * t) * 0.2 +
          Math.sin(2 * Math.PI * 1760 * t) * 0.14) *
        env;
      left[i] = val;
      right[i] = val;
    }
  }

  const waveform = extractWaveformFromBuffer(buffer, isSfx ? 20 : 56);
  const blob = encodeAudioBufferToWav(buffer);
  const url = URL.createObjectURL(blob);
  void ctx.close();
  return { blob, url, duration, waveform };
}
