/**
 * Real Web Audio WAV encoder, waveform analyzer, and 12-genre procedural CapCut music/SFX synthesizer.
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
  view.setUint16(20, 1, true);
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
  | 'vinahouse-drop'
  | 'velocity-phonk'
  | 'travel-acoustic'
  | 'romantic-piano'
  | 'deep-quote'
  | 'street-hiphop'
  | 'pastel-kpop'
  | 'promo-energy'
  | 'nature-flute'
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

  const softClip = (x: number) => Math.tanh(x);

  if (preset === 'vinahouse-drop') {
    // 132 BPM EDM / Vinahouse Beat Drop (giật nhạc cực mạnh!)
    const beatDur = 60 / 132;
    const bassNotes = [55.0, 55.0, 65.41, 73.42, 49.0, 49.0, 55.0, 61.74];
    const leadNotes = [440, 523.25, 659.25, 587.33, 440, 392, 493.88, 523.25];
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const beatIdx = Math.floor(t / beatDur);
      const bT = t % beatDur;
      const kick = Math.sin(2 * Math.PI * (150 * Math.exp(-bT * 32) + 46) * bT) * Math.exp(-bT * 11) * 0.45;
      // Off-beat bouncy Vinahouse sub-bass
      const offT = (t + beatDur * 0.5) % beatDur;
      const bassFreq = bassNotes[Math.floor(beatIdx / 2) % bassNotes.length];
      const bass = Math.sin(2 * Math.PI * bassFreq * t) * Math.exp(-offT * 8) * 0.34;
      // Supersaw stab on beat
      const leadFreq = leadNotes[beatIdx % leadNotes.length];
      const lead = (Math.sin(2 * Math.PI * leadFreq * t) + 0.5 * Math.sin(2 * Math.PI * leadFreq * 2.004 * t)) * Math.exp(-bT * 7) * 0.14;
      const hat = (Math.random() * 2 - 1) * Math.exp(-offT * 42) * 0.08;
      const fade = Math.min(1, t * 4) * Math.min(1, (duration - t) * 4);
      const val = softClip((kick + bass + lead + hat) * fade);
      left[i] = val;
      right[i] = softClip((kick + bass + lead * 0.9 + hat) * fade);
    }
  } else if (preset === 'velocity-phonk') {
    // 128 BPM TikTok Velocity Phonk (808 cowbell + heavy bass)
    const beatDur = 60 / 128;
    const cowbellSeq = [587.33, 0, 587.33, 698.46, 587.33, 523.25, 440, 523.25];
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const step = Math.floor(t / (beatDur / 2));
      const sT = t % (beatDur / 2);
      const bT = t % beatDur;
      const kick808 = Math.sin(2 * Math.PI * (120 * Math.exp(-bT * 20) + 42) * bT) * Math.exp(-bT * 4.5) * 0.48;
      const cbFreq = cowbellSeq[step % cowbellSeq.length];
      const cowbell = cbFreq > 0 ? (Math.sin(2 * Math.PI * cbFreq * sT) + 0.6 * Math.sin(2 * Math.PI * cbFreq * 1.48 * sT)) * Math.exp(-sT * 14) * 0.22 : 0;
      const snare = step % 4 === 2 ? (Math.random() * 2 - 1) * Math.exp(-sT * 18) * 0.18 : 0;
      const fade = Math.min(1, t * 4) * Math.min(1, (duration - t) * 4);
      const v = softClip((kick808 + cowbell + snare) * fade);
      left[i] = v;
      right[i] = v;
    }
  } else if (preset === 'travel-acoustic') {
    // 110 BPM Bright Travel Acoustic Guitar + Warm Kick
    const chords = [
      [196.0, 246.94, 293.66, 392.0], // G
      [146.83, 220.0, 293.66, 369.99], // D
      [164.81, 246.94, 329.63, 392.0], // Em
      [130.81, 196.0, 261.63, 329.63], // C
    ];
    const beatDur = 60 / 110;
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const chord = chords[Math.floor(t / 3) % chords.length];
      const arpIdx = Math.floor(t / (beatDur / 2)) % chord.length;
      const aT = t % (beatDur / 2);
      const pluck = (Math.sin(2 * Math.PI * chord[arpIdx] * aT) + 0.35 * Math.sin(2 * Math.PI * chord[arpIdx] * 2 * aT)) * Math.exp(-aT * 7.5) * 0.24;
      const strumT = t % (beatDur * 2);
      let strum = 0;
      chord.forEach((f) => {
        strum += Math.sin(2 * Math.PI * f * t) * Math.exp(-strumT * 3.5) * 0.055;
      });
      const bT = t % beatDur;
      const kick = Math.sin(2 * Math.PI * (85 * Math.exp(-bT * 22) + 45) * bT) * Math.exp(-bT * 12) * 0.2;
      const fade = Math.min(1, t * 2) * Math.min(1, (duration - t) * 2);
      left[i] = softClip((pluck + strum + kick) * fade);
      right[i] = softClip((pluck * 0.85 + strum * 1.1 + kick) * fade);
    }
  } else if (preset === 'nature-flute') {
    // 88 BPM Dakken Highland Bamboo Flute (Ngũ cung Tây Nguyên mượt mà)
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const noteIdx = Math.floor(t / 1.5) % pentatonic.length;
      const nT = t % 1.5;
      const freq = pentatonic[noteIdx];
      const vibrato = 1 + 0.008 * Math.sin(2 * Math.PI * 5.2 * t);
      const env = Math.min(1, nT * 3.5) * Math.exp(-nT * 0.65);
      const flute = (Math.sin(2 * Math.PI * freq * vibrato * t) * 0.16 + Math.sin(2 * Math.PI * freq * 2 * vibrato * t) * 0.04) * env;
      const drone = Math.sin(2 * Math.PI * 130.81 * t) * 0.07 + Math.sin(2 * Math.PI * 196.0 * t) * 0.05;
      const breeze = (Math.random() * 2 - 1) * 0.008 * (0.5 + 0.5 * Math.sin(t * 0.8));
      const fade = Math.min(1, t * 1.5) * Math.min(1, (duration - t) * 1.5);
      left[i] = (flute + drone + breeze) * fade;
      right[i] = (flute * 0.92 + drone + breeze) * fade;
    }
  } else if (preset === 'romantic-piano') {
    // 76 BPM Wedding / Couple Romantic Arpeggio Piano
    const notes = [261.63, 329.63, 392.0, 523.25, 220.0, 261.63, 329.63, 440.0, 174.61, 220.0, 261.63, 349.23, 196.0, 246.94, 293.66, 392.0];
    const stepDur = 0.375;
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const idx = Math.floor(t / stepDur);
      const nT = t % stepDur;
      const f = notes[idx % notes.length];
      const piano = (Math.sin(2 * Math.PI * f * t) * 0.2 + Math.sin(2 * Math.PI * f * 2 * t) * 0.06) * Math.exp(-nT * 4.5);
      const pad = Math.sin(2 * Math.PI * (f * 0.5) * t) * 0.06;
      const fade = Math.min(1, t * 1.5) * Math.min(1, (duration - t) * 1.5);
      left[i] = (piano + pad) * fade;
      right[i] = (piano * 0.95 + pad) * fade;
    }
  } else if (preset === 'deep-quote') {
    // 70 BPM Melancholic Deep Quote Piano + Soft Rain
    const chords = [
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [130.81, 196.0, 261.63],
      [164.81, 196.0, 246.94],
    ];
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const chord = chords[Math.floor(t / 3) % chords.length];
      const cT = t % 3;
      const env = Math.min(1, cT * 5) * Math.exp(-cT * 0.85);
      let s = 0;
      chord.forEach((f) => {
        s += Math.sin(2 * Math.PI * f * t) * 0.095;
      });
      const rain = (Math.random() * 2 - 1) * 0.016;
      const fade = Math.min(1, t * 1.2) * Math.min(1, (duration - t) * 1.2);
      left[i] = (s * env + rain) * fade;
      right[i] = (s * env * 0.94 + rain) * fade;
    }
  } else if (preset === 'street-hiphop') {
    // 98 BPM Street Food / Roadtrip Boom-Bap
    const beatDur = 60 / 98;
    const bassLine = [98.0, 98.0, 110.0, 82.41];
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const beat = Math.floor(t / beatDur);
      const bT = t % beatDur;
      const kick = beat % 2 === 0 ? Math.sin(2 * Math.PI * (110 * Math.exp(-bT * 26) + 42) * bT) * Math.exp(-bT * 10) * 0.36 : 0;
      const snare = beat % 2 === 1 ? (Math.random() * 2 - 1) * Math.exp(-bT * 22) * 0.2 : 0;
      const bf = bassLine[Math.floor(beat / 4) % bassLine.length];
      const bass = Math.sin(2 * Math.PI * bf * t) * 0.16;
      const rhodes = Math.sin(2 * Math.PI * bf * 3 * t) * Math.exp(-bT * 5) * 0.08;
      const fade = Math.min(1, t * 3) * Math.min(1, (duration - t) * 3);
      const v = softClip((kick + snare + bass + rhodes) * fade);
      left[i] = v;
      right[i] = v;
    }
  } else if (preset === 'pastel-kpop') {
    // 116 BPM Korean Aesthetic Dreamy Synth Bells
    const beatDur = 60 / 116;
    const bells = [659.25, 783.99, 880.0, 1046.5, 880.0, 783.99, 659.25, 587.33];
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const step = Math.floor(t / (beatDur / 2));
      const sT = t % (beatDur / 2);
      const f = bells[step % bells.length];
      const bell = (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 3 * t)) * Math.exp(-sT * 10) * 0.17;
      const snap = step % 4 === 2 ? (Math.random() * 2 - 1) * Math.exp(-sT * 45) * 0.12 : 0;
      const pad = Math.sin(2 * Math.PI * 261.63 * t) * 0.05;
      const fade = Math.min(1, t * 2.5) * Math.min(1, (duration - t) * 2.5);
      left[i] = (bell + snap + pad) * fade;
      right[i] = (bell * 0.92 + snap + pad) * fade;
    }
  } else if (preset === 'promo-energy') {
    // 136 BPM Flash Sale / Viral Promo Hype Beat
    const beatDur = 60 / 136;
    const arp = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const bT = t % beatDur;
      const sIdx = Math.floor(t / (beatDur / 2));
      const sT = t % (beatDur / 2);
      const kick = Math.sin(2 * Math.PI * (140 * Math.exp(-bT * 30) + 48) * bT) * Math.exp(-bT * 12) * 0.38;
      const synth = Math.sin(2 * Math.PI * arp[sIdx % arp.length] * t) * Math.exp(-sT * 9) * 0.18;
      const clap = Math.floor(t / beatDur) % 2 === 1 ? (Math.random() * 2 - 1) * Math.exp(-bT * 28) * 0.15 : 0;
      const fade = Math.min(1, t * 4) * Math.min(1, (duration - t) * 4);
      const v = softClip((kick + synth + clap) * fade);
      left[i] = v;
      right[i] = v;
    }
  } else if (preset === 'lofi-chill') {
    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
    ];
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const chord = chords[Math.floor(t / 3) % chords.length];
      const localT = t % 3;
      const env = Math.min(1, localT * 6) * Math.exp(-localT * 0.55);
      let sample = 0;
      for (const freq of chord) {
        sample += Math.sin(2 * Math.PI * freq * t) * 0.085;
        sample += Math.sin(2 * Math.PI * freq * 0.5 * t) * 0.035;
      }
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
      const boomT = t % 3.0;
      const boom = Math.sin(2 * Math.PI * (72 * Math.exp(-boomT * 8) + 34) * boomT) * Math.exp(-boomT * 3.5) * 0.28;
      const shimmer = Math.sin(2 * Math.PI * 523.25 * t) * Math.max(0, Math.sin(t * 0.9)) * 0.035;
      const fade = Math.min(1, t * 1.2) * Math.min(1, (duration - t) * 1.2);
      left[i] = softClip((sL * (0.45 + 0.55 * swell) + shimmer + boom) * fade);
      right[i] = softClip((sR * (0.45 + 0.55 * swell) + shimmer * 0.8 + boom) * fade);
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
