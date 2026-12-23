import type { SpeedCurvePreset } from '../types/editor';

export interface SpeedCurveMeta {
  id: SpeedCurvePreset;
  label: string;
  desc: string;
  /** Control points [progress 0..1, speedMultiplier 0.25..3.2] */
  points: [number, number][];
}

/**
 * Real CapCut Speed Ramp / Curve presets matching CapCut Desktop & Mobile:
 * Montage, Hero Time, Bullet, Jump Cut, Flash In, Flash Out.
 */
export const SPEED_CURVES: Record<SpeedCurvePreset, SpeedCurveMeta> = {
  none: {
    id: 'none',
    label: 'Đều (1.0x)',
    desc: 'Tốc độ cố định',
    points: [
      [0, 1.0],
      [0.5, 1.0],
      [1, 1.0],
    ],
  },
  montage: {
    id: 'montage',
    label: 'Montage',
    desc: 'Nhanh → Slow-mo giữa → Nhanh',
    points: [
      [0, 2.2],
      [0.2, 1.6],
      [0.5, 0.4],
      [0.8, 1.5],
      [1, 2.4],
    ],
  },
  'hero-time': {
    id: 'hero-time',
    label: 'Hero Time',
    desc: 'Lướt nhanh vào điểm nhấn cực chậm',
    points: [
      [0, 2.8],
      [0.28, 0.3],
      [0.68, 0.32],
      [0.85, 1.8],
      [1, 2.6],
    ],
  },
  bullet: {
    id: 'bullet',
    label: 'Bullet',
    desc: 'Chậm dần siêu mượt như đạn bay',
    points: [
      [0, 2.6],
      [0.25, 1.1],
      [0.55, 0.38],
      [0.85, 0.55],
      [1, 1.9],
    ],
  },
  'jump-cut': {
    id: 'jump-cut',
    label: 'Jump Cut',
    desc: 'Giật tốc liên tục theo nhịp beat',
    points: [
      [0, 2.4],
      [0.18, 0.45],
      [0.36, 2.3],
      [0.54, 0.45],
      [0.72, 2.5],
      [0.9, 0.5],
      [1, 2.2],
    ],
  },
  'flash-in': {
    id: 'flash-in',
    label: 'Flash In',
    desc: 'Bứt tốc cực nhanh đầu clip → chậm mượt',
    points: [
      [0, 3.0],
      [0.22, 1.15],
      [0.55, 0.55],
      [1, 0.45],
    ],
  },
  'flash-out': {
    id: 'flash-out',
    label: 'Flash Out',
    desc: 'Bình thường → vút nhanh chuyển cảnh',
    points: [
      [0, 0.65],
      [0.55, 0.85],
      [0.82, 1.9],
      [1, 3.0],
    ],
  },
};

export const SPEED_CURVE_LIST: SpeedCurveMeta[] = Object.values(SPEED_CURVES);

/** Linearly interpolates instantaneous playback speed at normalized clip progress (0..1). */
export function evaluateSpeedCurve(preset: SpeedCurvePreset | undefined, progress: number): number {
  const curve = SPEED_CURVES[preset || 'none'];
  const p = Math.max(0, Math.min(1, progress));
  const pts = curve.points;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    if (p >= x0 && p <= x1) {
      const t = x1 === x0 ? 0 : (p - x0) / (x1 - x0);
      // Smooth cosine easing
      const ease = (1 - Math.cos(t * Math.PI)) / 2;
      return y0 + (y1 - y0) * ease;
    }
  }
  return 1.0;
}

/**
 * Integrates the speed curve to map linear clip progress (0..1) to warped motion progress (0..1)
 * so Ken Burns camera choreography and video frames genuinely slow-mo & burst!
 */
export function mapCurveProgress(preset: SpeedCurvePreset | undefined, progress: number): number {
  if (!preset || preset === 'none') return Math.max(0, Math.min(1, progress));
  const steps = 24;
  const p = Math.max(0, Math.min(1, progress));
  let total = 0;
  let upToP = 0;
  for (let i = 0; i < steps; i++) {
    const xMid = (i + 0.5) / steps;
    const spd = evaluateSpeedCurve(preset, xMid);
    total += spd;
    if (xMid <= p) {
      upToP += spd;
    }
  }
  return total > 0 ? Math.min(1, upToP / total) : p;
}

/** Builds an SVG path string (width x height viewBox) for displaying the curve graph cleanly. */
export function buildCurveSvgPath(preset: SpeedCurvePreset, width = 88, height = 28): string {
  const samples = 22;
  const maxSpeed = 3.2;
  const parts: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const p = i / samples;
    const spd = evaluateSpeedCurve(preset, p);
    const x = Math.round(p * width * 10) / 10;
    const y = Math.round((height - 3 - (Math.min(maxSpeed, spd) / maxSpeed) * (height - 6)) * 10) / 10;
    parts.push(`${i === 0 ? 'M' : 'L'}${x},${y}`);
  }
  return parts.join(' ');
}
