import type { TimelineClip } from '../types/editor';

export function formatTimecode(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const frames = Math.floor((safe - Math.floor(safe)) * 30);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(frames).padStart(2, '0')}`;
}

export function formatSrtTimestamp(seconds: number): string {
  const safe = Math.max(0, seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function parseSrtTimestamp(ts: string): number {
  const clean = ts.trim().replace(',', '.');
  const parts = clean.split(':');
  if (parts.length === 3) {
    return parseFloat(parts[0]) * 3600 + parseFloat(parts[1]) * 60 + parseFloat(parts[2]);
  }
  if (parts.length === 2) {
    return parseFloat(parts[0]) * 60 + parseFloat(parts[1]);
  }
  return parseFloat(clean) || 0;
}

export interface ParsedSubtitleCue {
  startTime: number;
  duration: number;
  text: string;
}

export function parseSrtContent(content: string): ParsedSubtitleCue[] {
  const blocks = content
    .replace(/\r\n/g, '\n')
    .replace(/^WEBVTT\s*\n+/i, '')
    .trim()
    .split(/\n{2,}/);

  const cues: ParsedSubtitleCue[] = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx === -1) continue;
    const [rawStart, rawEnd] = lines[timeIdx].split('-->');
    const start = parseSrtTimestamp(rawStart);
    const end = parseSrtTimestamp(rawEnd.split(' ')[0]);
    const text = lines.slice(timeIdx + 1).join('\n').trim();
    if (text && end > start) {
      cues.push({
        startTime: start,
        duration: Math.max(0.5, end - start),
        text,
      });
    }
  }
  return cues;
}

export function exportClipsToSrt(clips: TimelineClip[]): string {
  const subClips = clips
    .filter((c) => c.type === 'text' && c.textData?.text.trim())
    .sort((a, b) => a.startTime - b.startTime);

  return subClips
    .map((clip, idx) => {
      const start = formatSrtTimestamp(clip.startTime);
      const end = formatSrtTimestamp(clip.startTime + clip.duration);
      return `${idx + 1}\n${start} --> ${end}\n${clip.textData!.text.trim()}`;
    })
    .join('\n\n');
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36).slice(-4)}`;
}
