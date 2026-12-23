import type { AiSceneData, AiVideoStyle, CharacterAction, SceneEnvironment } from '../types/editor';

export interface CharacterLook {
  skin: string;
  skinShadow: string;
  hair: string;
  outfit: string;
  outfitSecondary: string;
  pants: string;
  shoe: string;
  accent: string;
  hairStyle: 'long' | 'bob' | 'short' | 'silver' | 'cap' | 'ponytail';
  hasGlasses?: boolean;
  hasBackpack?: boolean;
  hasNonLa?: boolean;
  hasScarf?: boolean;
  isDressOrAoDai?: boolean;
}

/**
 * Infers a concrete physical action from the Vietnamese/English scene script & environment.
 */
export function inferCharacterAction(text: string, env: SceneEnvironment): CharacterAction {
  const lower = text.toLowerCase();
  if (/chèo thuyền|thuyền gỗ|trên thuyền|kayak|row|boat|paddle/.test(lower)) return 'row-boat';
  if (/cà phê|coffee|uống|quán|bàn|ăn sáng|món ngon|đặc sản|nhâm nhi/.test(lower)) return 'sit-coffee';
  if (/lửa trại|cắm trại|đêm sao|trăng|ngàn sao|tâm sự|campfire|camping/.test(lower)) return 'campfire';
  if (/podcast|phòng thu|chuyên gia|phân tích|chi phí|studio|micro/.test(lower)) return 'podcast-talk';
  if (/chợ đêm|dạo phố|phố đêm|đèn lồng|neon|night market|stroll/.test(lower)) return 'stroll-night';
  if (/vẫy tay|hẹn gặp|chào tạm biệt|lời kết|tổng kết|wave|goodbye/.test(lower)) return 'wave';
  if (/chỉ tay|ngắm|thác nước|nhìn kìa|bên kia|point|waterfall/.test(lower)) return 'point';
  if (/đi bộ|leo núi|phượt|săn mây|khám phá|hành trình|bước đi|hiking|walk|trek/.test(lower)) return 'walk';

  switch (env) {
    case 'sunrise-bay':
    case 'ocean-waves':
      return 'row-boat';
    case 'cafe-food':
      return 'sit-coffee';
    case 'studio-podcast':
      return 'podcast-talk';
    case 'starlight-ridge':
      return 'campfire';
    case 'neon-night':
      return 'stroll-night';
    case 'forest-waterfall':
      return 'point';
    case 'mountain-mist':
    case 'forest-light':
      return 'walk';
    default:
      return 'present';
  }
}

/**
 * Builds a script-consistent CharacterLook combining voice actor identity + text hints
 * from characterLock & dialogue (e.g. "áo dài", "nón lá", "ba lô", "áo khoác trắng", "kính").
 */
export function resolveCharacterLook(
  voiceId: string | undefined,
  gender: 'female' | 'male' | 'child' | undefined,
  hintText = ''
): CharacterLook {
  const baseMap: Record<string, CharacterLook> = {
    'mc-nu-bac': {
      skin: '#f6d2af',
      skinShadow: '#d8a67c',
      hair: '#1f181a',
      outfit: '#0e7490',
      outfitSecondary: '#155e75',
      pants: '#1e293b',
      shoe: '#0f172a',
      accent: '#2dd4bf',
      hairStyle: 'long',
      hasScarf: true,
    },
    'mc-nam-bac': {
      skin: '#ecc198',
      skinShadow: '#c7956a',
      hair: '#1a1c22',
      outfit: '#1e293b',
      outfitSecondary: '#334155',
      pants: '#0f172a',
      shoe: '#27272a',
      accent: '#f59e0b',
      hairStyle: 'short',
      hasBackpack: true,
    },
    'mc-nu-nam': {
      skin: '#f8d5b3',
      skinShadow: '#dca97e',
      hair: '#3d2417',
      outfit: '#be123c',
      outfitSecondary: '#9f1239',
      pants: '#1e293b',
      shoe: '#3f3f46',
      accent: '#fda4af',
      hairStyle: 'ponytail',
    },
    'mc-nam-nam': {
      skin: '#e8b990',
      skinShadow: '#c69366',
      hair: '#18181b',
      outfit: '#0369a1',
      outfitSecondary: '#075985',
      pants: '#1f2937',
      shoe: '#111827',
      accent: '#38bdf8',
      hairStyle: 'short',
      hasBackpack: true,
    },
    'chuyen-gia': {
      skin: '#e7bb96',
      skinShadow: '#c3926b',
      hair: '#262626',
      outfit: '#064e3b',
      outfitSecondary: '#065f46',
      pants: '#18181b',
      shoe: '#09090b',
      accent: '#10b981',
      hairStyle: 'short',
      hasGlasses: true,
    },
    'tiktok-trend': {
      skin: '#fbe1c5',
      skinShadow: '#dfb38a',
      hair: '#5c2d16',
      outfit: '#e11d48',
      outfitSecondary: '#f43f5e',
      pants: '#0f172a',
      shoe: '#e2e8f0',
      accent: '#fde047',
      hairStyle: 'bob',
    },
    'ke-chuyen': {
      skin: '#e0b28d',
      skinShadow: '#b88964',
      hair: '#cbd5e1',
      outfit: '#78350f',
      outfitSecondary: '#92400e',
      pants: '#1c1917',
      shoe: '#292524',
      accent: '#f59e0b',
      hairStyle: 'silver',
      hasGlasses: true,
      hasScarf: true,
    },
    'thieu-nhi': {
      skin: '#f8d8ba',
      skinShadow: '#d9ae89',
      hair: '#1e1b18',
      outfit: '#d97706',
      outfitSecondary: '#f59e0b',
      pants: '#1e3a8a',
      shoe: '#f8fafc',
      accent: '#fde047',
      hairStyle: 'cap',
    },
    'en-alex': {
      skin: '#f2c8a4',
      skinShadow: '#cfa078',
      hair: '#452b18',
      outfit: '#1e3a8a',
      outfitSecondary: '#1d4ed8',
      pants: '#111827',
      shoe: '#1f2937',
      accent: '#60a5fa',
      hairStyle: 'short',
    },
    'en-emma': {
      skin: '#f8d5b8',
      skinShadow: '#d6aa87',
      hair: '#7c4a1d',
      outfit: '#0f766e',
      outfitSecondary: '#14b8a6',
      pants: '#1f2937',
      shoe: '#334155',
      accent: '#99f6e4',
      hairStyle: 'long',
    },
  };

  const base =
    baseMap[voiceId || ''] ||
    (gender === 'male'
      ? baseMap['mc-nam-bac']
      : gender === 'child'
      ? baseMap['thieu-nhi']
      : baseMap['mc-nu-bac']);

  const look: CharacterLook = { ...base };
  const h = hintText.toLowerCase();

  // Dynamic costume parsing from script / Gemini Character Sheet
  if (/beige|linen|kem|trắng|white/.test(h)) {
    look.outfit = '#d6c7b2';
    look.outfitSecondary = '#b8a58d';
    look.accent = '#f59e0b';
  } else if (/áo đỏ|red jacket|đỏ|crimson/.test(h)) {
    look.outfit = '#b91c1c';
    look.outfitSecondary = '#991b1b';
  } else if (/áo xanh|blue jacket|navy|denim/.test(h)) {
    look.outfit = '#1d4ed8';
    look.outfitSecondary = '#1e40af';
  } else if (/xanh lá|rừng|olive|green/.test(h)) {
    look.outfit = '#15803d';
    look.outfitSecondary = '#166534';
  } else if (/đen|black coat|vest|suit/.test(h)) {
    look.outfit = '#18181b';
    look.outfitSecondary = '#27272a';
  } else if (/vàng|yellow|amber|cam/.test(h)) {
    look.outfit = '#d97706';
    look.outfitSecondary = '#b45309';
  }

  if (/áo dài|ao dai|váy|dress/.test(h)) look.isDressOrAoDai = true;
  if (/nón lá|non la|conical hat/.test(h)) look.hasNonLa = true;
  if (/ba lô|balo|backpack|phượt|leo núi|trek/.test(h)) look.hasBackpack = true;
  if (/kính|glasses|chuyên gia/.test(h)) look.hasGlasses = true;
  if (/khăn|scarf/.test(h)) look.hasScarf = true;

  return look;
}

interface EnvPalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sun: string;
  farRidge: string;
  midRidge: string;
  nearGround: string;
  water: string;
  accent: string;
  accent2: string;
  isNight: boolean;
  fog: string;
}

function getEnvPalette(env: SceneEnvironment, style: AiVideoStyle): EnvPalette {
  if (env === 'neon-night' || style === 'cyberpunk') {
    return {
      skyTop: '#070614',
      skyMid: '#181036',
      skyBottom: '#311a4f',
      sun: '#f43f5e',
      farRidge: '#14102b',
      midRidge: '#0e0b20',
      nearGround: '#11101d',
      water: '#0c1626',
      accent: '#00f5d4',
      accent2: '#f43f5e',
      isNight: true,
      fog: 'rgba(139,92,246,0.16)',
    };
  }
  if (env === 'starlight-ridge') {
    return {
      skyTop: '#030712',
      skyMid: '#0b1930',
      skyBottom: '#1c3354',
      sun: '#fef08a',
      farRidge: '#0f1f36',
      midRidge: '#091426',
      nearGround: '#070f1d',
      water: '#0a1929',
      accent: '#38bdf8',
      accent2: '#fb923c',
      isNight: true,
      fog: 'rgba(148,163,184,0.14)',
    };
  }
  if (env === 'forest-waterfall' || env === 'forest-light') {
    return {
      skyTop: '#0a2520',
      skyMid: '#1f5e4f',
      skyBottom: '#65a38d',
      sun: '#fef3c7',
      farRidge: '#134438',
      midRidge: '#0d3129',
      nearGround: '#071f1a',
      water: '#0b4e4c',
      accent: '#6ee7b7',
      accent2: '#fbbf24',
      isNight: false,
      fog: 'rgba(236,253,245,0.22)',
    };
  }
  if (env === 'golden-city' || style === 'anime') {
    return {
      skyTop: '#1d1830',
      skyMid: '#8a3d30',
      skyBottom: '#e59a54',
      sun: '#fef08a',
      farRidge: '#4a2936',
      midRidge: '#2c1824',
      nearGround: '#1a1019',
      water: '#361f29',
      accent: '#fbbf24',
      accent2: '#fb7185',
      isNight: false,
      fog: 'rgba(253,186,116,0.18)',
    };
  }
  if (env === 'cafe-food') {
    return {
      skyTop: '#1c120d',
      skyMid: '#4f2f1c',
      skyBottom: '#8c5a32',
      sun: '#fde68a',
      farRidge: '#36221a',
      midRidge: '#241610',
      nearGround: '#170d08',
      water: '#2b1b12',
      accent: '#f59e0b',
      accent2: '#fef08a',
      isNight: false,
      fog: 'rgba(253,230,138,0.14)',
    };
  }
  if (env === 'studio-podcast') {
    return {
      skyTop: '#070b14',
      skyMid: '#0f172a',
      skyBottom: '#16243d',
      sun: '#38bdf8',
      farRidge: '#0f172a',
      midRidge: '#0a101d',
      nearGround: '#070c17',
      water: '#0c1322',
      accent: '#00d4c8',
      accent2: '#f59e0b',
      isNight: true,
      fog: 'rgba(0,212,200,0.1)',
    };
  }
  if (env === 'mountain-mist') {
    return {
      skyTop: '#0f2538',
      skyMid: '#3a6f8f',
      skyBottom: '#f2c18d',
      sun: '#fde68a',
      farRidge: '#234459',
      midRidge: '#152e3f',
      nearGround: '#0d1e2b',
      water: '#1e3e52',
      accent: '#fbbf24',
      accent2: '#7dd3fc',
      isNight: false,
      fog: 'rgba(248,250,252,0.34)',
    };
  }
  // sunrise-bay / ocean-waves
  return {
    skyTop: '#0b2538',
    skyMid: '#287285',
    skyBottom: '#f0b67f',
    sun: '#fef08a',
    farRidge: '#194f5c',
    midRidge: '#0f3640',
    nearGround: '#0a242c',
    water: '#0e4c5c',
    accent: '#2dd4bf',
    accent2: '#fbbf24',
    isNight: false,
    fog: 'rgba(255,247,237,0.2)',
  };
}

function drawBirdFlock(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const bx = (((i * 0.14 + t * (0.045 + (i % 3) * 0.008)) % 1.3) - 0.15) * W;
    const by = H * (0.18 + (i % 3) * 0.045) + Math.sin(t * 2 + i) * 8;
    const flap = Math.sin(t * 8.5 + i * 1.4) * 6;
    const wing = 8 + (i % 2) * 3;
    ctx.beginPath();
    ctx.moveTo(bx - wing, by + flap);
    ctx.quadraticCurveTo(bx - wing * 0.4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + wing * 0.4, by - 4, bx + wing, by + flap);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  height: number,
  color: string,
  sway: number
) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.fillStyle = color;
  // Trunk
  ctx.fillRect(-height * 0.03, -height * 0.2, height * 0.06, height * 0.22);
  // 3 swaying pine tiers
  for (let tier = 0; tier < 3; tier++) {
    const ty = -height * (0.28 + tier * 0.22);
    const tw = height * (0.34 - tier * 0.08);
    const th = height * 0.34;
    const tipX = sway * (tier + 1) * 3.5;
    ctx.beginPath();
    ctx.moveTo(tipX, ty - th);
    ctx.lineTo(-tw, ty);
    ctx.lineTo(tw, ty);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawDriftingClouds(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  yRatio: number,
  color: string,
  count: number,
  speed: number
) {
  for (let c = 0; c < count; c++) {
    const cx = (((c * (1.3 / count) + t * speed) % 1.45) - 0.22) * W;
    const cy = H * yRatio + Math.sin(c * 2.1 + t * 0.3) * H * 0.015;
    const rx = W * (0.14 + (c % 3) * 0.045);
    const ry = H * (0.048 + (c % 2) * 0.025);
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLivingLandscape(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  env: SceneEnvironment,
  p: EnvPalette,
  t: number,
  progress: number,
  seed: number
) {
  let s = seed % 2147483647;
  if (s <= 0) s = 4242;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // 1) Dynamic sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.78);
  sky.addColorStop(0, p.skyTop);
  sky.addColorStop(0.55, p.skyMid);
  sky.addColorStop(1, p.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Night twinkling stars + shooting star
  if (p.isNight && env !== 'studio-podcast') {
    for (let i = 0; i < 65; i++) {
      const sx = rand() * W;
      const sy = rand() * H * 0.56;
      const sr = 0.8 + rand() * 1.9;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (1.2 + rand() * 2.4) + i));
      ctx.fillStyle = `rgba(255,255,255,${tw.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    if (env === 'starlight-ridge') {
      const meteorCycle = (t * 0.32) % 1;
      if (meteorCycle < 0.25) {
        const mp = meteorCycle / 0.25;
        const mx = W * (0.15 + mp * 0.45);
        const my = H * (0.08 + mp * 0.16);
        const grad = ctx.createLinearGradient(mx - 80, my - 28, mx, my);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(1, 'rgba(255,255,240,0.95)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(mx - 80, my - 28);
        ctx.lineTo(mx, my);
        ctx.stroke();
      }
    }
  }

  // Sun / Moon glow & rays
  if (env !== 'studio-podcast' && env !== 'cafe-food') {
    const sunX = env === 'starlight-ridge' ? W * 0.78 : W * (0.28 + progress * 0.12);
    const sunY = env === 'starlight-ridge' ? H * 0.18 : H * 0.34;
    const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, W * 0.36);
    halo.addColorStop(0, `${p.sun}ee`);
    halo.addColorStop(0.28, `${p.accent2}55`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H * 0.85);

    ctx.fillStyle = p.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.min(W, H) * (env === 'starlight-ridge' ? 0.036 : 0.06), 0, Math.PI * 2);
    ctx.fill();
  }

  // === ENVIRONMENT-SPECIFIC LIVING ARCHITECTURE & PROPS ===
  if (env === 'cafe-food') {
    // Panoramic mountain window + sunrise clouds behind
    ctx.fillStyle = '#2d1c13';
    ctx.fillRect(0, 0, W, H);
    const wx = W * 0.08;
    const wy = H * 0.08;
    const ww = W * 0.84;
    const wh = H * 0.56;
    const winSky = ctx.createLinearGradient(0, wy, 0, wy + wh);
    winSky.addColorStop(0, '#36607a');
    winSky.addColorStop(0.65, '#f0b67f');
    winSky.addColorStop(1, '#5c3c28');
    ctx.fillStyle = winSky;
    ctx.fillRect(wx, wy, ww, wh);
    drawDriftingClouds(ctx, W, H, t, 0.25, 'rgba(255,250,240,0.45)', 5, 0.018);
    // Distant mountains inside window
    ctx.fillStyle = '#2b4757';
    ctx.beginPath();
    ctx.moveTo(wx, wy + wh);
    for (let x = wx; x <= wx + ww; x += 24) {
      ctx.lineTo(x, wy + wh * 0.68 - Math.abs(Math.sin(x * 0.008)) * wh * 0.26);
    }
    ctx.lineTo(wx + ww, wy + wh);
    ctx.closePath();
    ctx.fill();
    // Window wooden mullions
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 10;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.stroke();

    // Hanging swaying warm Edison lamps
    for (let l = 0; l < 5; l++) {
      const lx = W * (0.14 + l * 0.18) + Math.sin(t * 1.4 + l) * 5;
      const ly = H * (0.14 + (l % 2) * 0.05);
      ctx.strokeStyle = '#1c120d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W * (0.14 + l * 0.18), 0);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      const lg = ctx.createRadialGradient(lx, ly, 3, lx, ly, 72);
      lg.addColorStop(0, 'rgba(254,240,138,0.95)');
      lg.addColorStop(0.35, 'rgba(245,158,11,0.35)');
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(lx, ly, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden terrace table foreground
    const tg = ctx.createLinearGradient(0, H * 0.68, 0, H);
    tg.addColorStop(0, '#6e4526');
    tg.addColorStop(1, '#2a180d');
    ctx.fillStyle = tg;
    ctx.fillRect(0, H * 0.68, W, H * 0.32);
    // Phin coffee filter & steaming mug
    const cx = W * 0.56;
    const cy = H * 0.72;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(cx - 22, cy - 28, 44, 40, 7);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx + 24, cy - 8, 9, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    // Rising animated steam
    ctx.strokeStyle = 'rgba(255,255,255,0.52)';
    ctx.lineWidth = 2.6;
    for (let st = 0; st < 3; st++) {
      ctx.beginPath();
      for (let sy = 0; sy < 56; sy += 6) {
        const wave = Math.sin(t * 3.8 + sy * 0.14 + st * 1.5) * 7;
        const px = cx - 10 + st * 10 + wave;
        const py = cy - 32 - sy;
        if (sy === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    return;
  }

  if (env === 'studio-podcast') {
    // Acoustic slats wall + animated VU equalizer glow + podcast desk + mic booms
    for (let x = 0; x < W; x += 42) {
      ctx.fillStyle = x % 84 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, 0, 22, H * 0.74);
    }
    // Live LED studio acoustic bars reacting softly
    for (let b = 0; b < 16; b++) {
      const barH = 18 + Math.abs(Math.sin(t * 5.2 + b * 0.7)) * 68;
      ctx.fillStyle = b % 2 === 0 ? 'rgba(0,212,200,0.32)' : 'rgba(245,158,11,0.32)';
      ctx.fillRect(W * 0.18 + b * (W * 0.04), H * 0.44 - barH / 2, W * 0.022, barH);
    }
    ctx.fillStyle = '#00d4c8';
    ctx.fillRect(W * 0.08, H * 0.14, 6, H * 0.48);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(W * 0.92 - 6, H * 0.14, 6, H * 0.48);
    // Broadcast desk
    const dg = ctx.createLinearGradient(0, H * 0.68, 0, H);
    dg.addColorStop(0, '#1e293b');
    dg.addColorStop(1, '#090e1a');
    ctx.fillStyle = dg;
    ctx.fillRect(0, H * 0.68, W, H * 0.32);
    // Glowing ON AIR sign
    const airPulse = 0.65 + 0.35 * Math.sin(t * 3.5);
    ctx.fillStyle = `rgba(239,68,68,${airPulse})`;
    ctx.beginPath();
    ctx.roundRect(W * 0.44, H * 0.08, W * 0.12, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('● ON AIR', W * 0.5, H * 0.08 + 15);
    return;
  }

  // Far parallax drifting clouds
  if (!p.isNight) {
    drawDriftingClouds(ctx, W, H, t, 0.22, 'rgba(255,250,240,0.34)', 5, 0.015);
    drawBirdFlock(ctx, W, H, t, 'rgba(20,30,40,0.55)');
  }

  // Layered city skyline OR mountains
  if (env === 'golden-city' || env === 'neon-night') {
    const count = 20;
    const step = W / count;
    for (let i = 0; i < count; i++) {
      const bx = i * step - ((t * 8) % step);
      const bh = H * (0.18 + rand() * 0.34);
      const by = H * 0.68 - bh;
      ctx.fillStyle = i % 2 === 0 ? p.farRidge : p.midRidge;
      ctx.fillRect(bx, by, step * 0.92, bh + H * 0.04);
      for (let wy = by + 12; wy < H * 0.65; wy += 16) {
        for (let wx = bx + 6; wx < bx + step * 0.82; wx += 14) {
          if (rand() > 0.48) {
            ctx.fillStyle = rand() > 0.5 ? `${p.accent}aa` : `${p.accent2}99`;
            ctx.fillRect(wx, wy, 6, 8);
          }
        }
      }
    }
    // Wet neon street / river ground with animated reflections
    ctx.fillStyle = p.water;
    ctx.fillRect(0, H * 0.68, W, H * 0.32);
    for (let r = 0; r < 14; r++) {
      const rx = ((r * 97 + t * 22) % W);
      const ry = H * (0.72 + (r % 5) * 0.055);
      ctx.fillStyle = r % 2 === 0 ? `${p.accent}35` : `${p.accent2}35`;
      ctx.fillRect(rx, ry, 54 + (r % 3) * 28, 4);
    }
    // Swaying lanterns for night market
    if (env === 'neon-night') {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.14);
      ctx.quadraticCurveTo(W / 2, H * 0.25, W, H * 0.14);
      ctx.stroke();
      for (let l = 1; l <= 7; l++) {
        const u = l / 8;
        const lx = W * u + Math.sin(t * 2.2 + l) * 5;
        const ly = (1 - u) * (1 - u) * H * 0.14 + 2 * (1 - u) * u * H * 0.25 + u * u * H * 0.14 + 14;
        const col = l % 2 === 0 ? '#f59e0b' : '#f43f5e';
        const hg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 44);
        hg.addColorStop(0, `${col}dd`);
        hg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(lx, ly, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 10, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle glistening rain streaks
      ctx.strokeStyle = 'rgba(186,230,253,0.24)';
      ctx.lineWidth = 1.2;
      for (let r = 0; r < 26; r++) {
        const rx = ((r * 73 + t * 110) % W);
        const ry = ((r * 59 + t * (480 + (r % 4) * 55)) % H);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 5, ry + 18);
        ctx.stroke();
      }
    }
    return;
  }

  // Far & mid mountain ridges with parallax drift
  const drawRidge = (baseY: number, amp: number, freq: number, shift: number, color: string) => {
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 18) {
      const y =
        baseY -
        Math.abs(Math.sin(x * freq + shift)) * amp -
        Math.sin(x * freq * 2.1 + shift * 0.7) * (amp * 0.22);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  drawRidge(H * 0.56, H * 0.19, 0.0042, t * 0.08 + seed * 0.01, p.farRidge);
  drawRidge(H * 0.66, H * 0.14, 0.0056, t * 0.14 + seed * 0.02, p.midRidge);

  // Rolling sea of clouds (Mountain Mist)
  if (env === 'mountain-mist') {
    drawDriftingClouds(ctx, W, H, t, 0.66, 'rgba(248,250,252,0.52)', 8, 0.026);
  }

  // Cascading animated waterfall (Forest Waterfall)
  if (env === 'forest-waterfall') {
    const wx = W * 0.66;
    const ww = W * 0.11;
    const wfG = ctx.createLinearGradient(wx, H * 0.28, wx, H * 0.72);
    wfG.addColorStop(0, 'rgba(224,247,250,0.92)');
    wfG.addColorStop(1, 'rgba(110,231,183,0.72)');
    ctx.fillStyle = wfG;
    ctx.fillRect(wx - ww / 2, H * 0.28, ww, H * 0.46);
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 3;
    for (let st = 0; st < 8; st++) {
      const sx = wx - ww * 0.4 + st * (ww * 0.115);
      const sy = H * 0.28 + ((t * 210 + st * 43) % (H * 0.44));
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, Math.min(H * 0.72, sy + 44));
      ctx.stroke();
    }
    // Spray mist puffs
    for (let m = 0; m < 6; m++) {
      const mx = wx + Math.sin(t * 1.8 + m) * ww * 0.72;
      const my = H * 0.72 - Math.abs(Math.sin(t * 1.5 + m)) * 34;
      const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 52);
      mg.addColorStop(0, 'rgba(240,253,250,0.5)');
      mg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, 52, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Water for Bay/Ocean/Waterfall OR Forest/Mountain ground trail
  if (env === 'sunrise-bay' || env === 'ocean-waves' || env === 'forest-waterfall') {
    const waterY = H * 0.7;
    const wg = ctx.createLinearGradient(0, waterY, 0, H);
    wg.addColorStop(0, p.water);
    wg.addColorStop(1, '#041b22');
    ctx.fillStyle = wg;
    ctx.fillRect(0, waterY, W, H - waterY);
    for (let r = 0; r < 14; r++) {
      const ry = waterY + 12 + r * ((H - waterY - 12) / 14);
      const rw = 40 + r * 18 + Math.sin(t * 2.4 + r) * 18;
      const rx = ((W * (0.28 + (r % 3) * 0.22) + Math.sin(t * 1.6 + r) * 28));
      ctx.strokeStyle = `${p.sun}45`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx - rw / 2, ry);
      ctx.lineTo(rx + rw / 2, ry);
      ctx.stroke();
    }
  } else {
    // Ground hill / highland trail
    ctx.fillStyle = p.nearGround;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H * 0.76);
    ctx.quadraticCurveTo(W * 0.5, H * 0.71, W, H * 0.78);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Swaying pine trees along hillside
    const treeCount = env === 'forest-light' ? 9 : 6;
    for (let tr = 0; tr < treeCount; tr++) {
      const tx = W * (0.06 + (tr / Math.max(1, treeCount - 1)) * 0.88);
      if (tx > W * 0.34 && tx < W * 0.66 && env !== 'forest-light') continue;
      const sway = Math.sin(t * 1.8 + tr * 1.3);
      drawPineTree(ctx, tx, H * 0.78, H * (0.19 + (tr % 3) * 0.05), '#08201e', sway);
    }

    // Animated campfire for starlight-ridge
    if (env === 'starlight-ridge') {
      const fx = W * 0.56;
      const fy = H * 0.82;
      // Ground warm firelight pool
      const fg = ctx.createRadialGradient(fx, fy, 8, fx, fy, W * 0.24);
      fg.addColorStop(0, `rgba(251,146,60,${0.46 + Math.sin(t * 9) * 0.08})`);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(fx, fy + 6, W * 0.24, H * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      // Crossed logs
      ctx.strokeStyle = '#3f2213';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(fx - 26, fy + 8);
      ctx.lineTo(fx + 26, fy - 2);
      ctx.moveTo(fx - 24, fy - 2);
      ctx.lineTo(fx + 24, fy + 8);
      ctx.stroke();
      // Flickering flame tongues
      for (let f = 0; f < 3; f++) {
        const fh = 34 + Math.sin(t * (11 + f * 3) + f) * 10;
        ctx.fillStyle = f === 0 ? '#ea580c' : f === 1 ? '#f59e0b' : '#fef08a';
        ctx.beginPath();
        ctx.moveTo(fx - 14 + f * 5, fy);
        ctx.quadraticCurveTo(fx + Math.sin(t * 9 + f) * 10, fy - fh, fx + 14 - f * 5, fy);
        ctx.closePath();
        ctx.fill();
      }
      // Rising glowing embers
      for (let e = 0; e < 10; e++) {
        const ep = ((t * 0.55 + e * 0.11) % 1);
        const ex = fx + Math.sin(t * 4 + e * 2.1) * 18;
        const ey = fy - 12 - ep * 110;
        ctx.fillStyle = `rgba(253,224,71,${1 - ep})`;
        ctx.beginPath();
        ctx.arc(ex, ey, 2.2 * (1 - ep * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Ambient fireflies / floating sunlit pollen motes
  for (let d = 0; d < 14; d++) {
    const dx = ((d * 91 + Math.sin(t * 0.7 + d) * 38) % W + W) % W;
    const dy = ((d * 53 - t * (12 + (d % 3) * 6)) % H + H) % H;
    ctx.fillStyle = p.isNight ? 'rgba(253,224,71,0.75)' : 'rgba(255,250,220,0.6)';
    ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 2.2 + d));
    ctx.beginPath();
    ctx.arc(dx, dy, 1.8 + (d % 2) * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/**
 * Draws a full-body articulated animated character with walking legs, swinging arms,
 * fluttering scarf/hair, blinking eyes, lip-sync mouth, and scene-matched props!
 */
export function drawFullBodyCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  look: CharacterLook,
  action: CharacterAction,
  t: number,
  isSpeaking: boolean,
  facing: 1 | -1
) {
  const isWalking = action === 'walk' || action === 'stroll-night';
  const isSeated = action === 'sit-coffee' || action === 'podcast-talk' || action === 'campfire' || action === 'row-boat';

  const walkCycle = t * 5.6;
  const bodyBob = isWalking
    ? Math.abs(Math.sin(walkCycle)) * -9
    : Math.sin(t * 2.4) * 2.8;
  const headTilt = isSpeaking ? Math.sin(t * 3.8) * 0.055 : Math.sin(t * 1.3) * 0.025;
  const blink = (t % 3.6) > 3.45;
  const mouthOpen = isSpeaking
    ? Math.max(0.1, Math.abs(Math.sin(t * 14.5) * Math.cos(t * 5.1)))
    : 0.06;

  ctx.save();
  ctx.translate(x, groundY + bodyBob);
  ctx.scale(scale * facing, scale);

  // Ground contact shadow
  if (!isSeated) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 6 - bodyBob, 38, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Backpack behind torso
  if (look.hasBackpack) {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-42, -162, 32, 74, 12);
    ctx.fill();
    ctx.fillStyle = look.accent;
    ctx.fillRect(-38, -142, 24, 6);
  }

  // Back animated leg
  if (!isSeated) {
    const legSwingA = isWalking ? Math.sin(walkCycle) * 24 : 0;
    const legSwingB = isWalking ? Math.sin(walkCycle + Math.PI) * 24 : 0;

    // Far leg
    ctx.save();
    ctx.translate(-6, -86);
    ctx.rotate((legSwingB * Math.PI) / 180);
    ctx.fillStyle = look.pants;
    ctx.beginPath();
    ctx.roundRect(-12, 0, 24, 82, 10);
    ctx.fill();
    ctx.fillStyle = look.shoe;
    ctx.beginPath();
    ctx.roundRect(-12, 74, 34, 16, 7);
    ctx.fill();
    ctx.restore();

    // Near leg
    ctx.save();
    ctx.translate(8, -86);
    ctx.rotate((legSwingA * Math.PI) / 180);
    ctx.fillStyle = look.pants;
    ctx.beginPath();
    ctx.roundRect(-12, 0, 24, 82, 10);
    ctx.fill();
    ctx.fillStyle = look.shoe;
    ctx.beginPath();
    ctx.roundRect(-12, 74, 34, 16, 7);
    ctx.fill();
    ctx.restore();
  }

  // Torso / Jacket / Ao Dai
  const tg = ctx.createLinearGradient(-32, -172, 32, -74);
  tg.addColorStop(0, look.outfit);
  tg.addColorStop(1, look.outfitSecondary);
  ctx.fillStyle = tg;
  ctx.beginPath();
  if (look.isDressOrAoDai) {
    ctx.moveTo(-26, -168);
    ctx.lineTo(26, -168);
    ctx.quadraticCurveTo(46, -80, 48, -12);
    ctx.lineTo(-48, -12);
    ctx.quadraticCurveTo(-46, -80, -26, -168);
  } else {
    ctx.roundRect(-30, -170, 60, 92, 20);
  }
  ctx.closePath();
  ctx.fill();

  // Flowing scarf fluttering in the breeze
  if (look.hasScarf) {
    const flap = Math.sin(t * 4.8) * 10;
    ctx.fillStyle = look.accent;
    ctx.beginPath();
    ctx.roundRect(-22, -172, 44, 14, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -164);
    ctx.quadraticCurveTo(-42, -148 + flap, -52, -118 + flap * 1.4);
    ctx.lineTo(-38, -114 + flap * 1.2);
    ctx.quadraticCurveTo(-26, -142 + flap, -4, -160);
    ctx.closePath();
    ctx.fill();
  }

  // Expressive articulated Front Arm + Action Props
  ctx.save();
  ctx.translate(18, -158);
  let armAngle = 0.2;
  if (action === 'wave') armAngle = -2.2 + Math.sin(t * 8.5) * 0.45;
  else if (action === 'point') armAngle = -1.35 + Math.sin(t * 2.2) * 0.08;
  else if (action === 'row-boat') armAngle = -0.3 + Math.sin(t * 3.1) * 0.42;
  else if (action === 'sit-coffee') armAngle = -0.8 + Math.sin(t * 1.9) * 0.14;
  else if (action === 'walk' || action === 'stroll-night') armAngle = -Math.sin(walkCycle) * 0.55;
  else if (isSpeaking) armAngle = -0.6 + Math.sin(t * 4.6) * 0.28;

  ctx.rotate(armAngle);
  ctx.fillStyle = look.outfit;
  ctx.beginPath();
  ctx.roundRect(-10, 0, 20, 62, 10);
  ctx.fill();
  // Hand
  ctx.fillStyle = look.skin;
  ctx.beginPath();
  ctx.arc(0, 64, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Neck
  ctx.fillStyle = look.skinShadow;
  ctx.beginPath();
  ctx.roundRect(-10, -186, 20, 22, 8);
  ctx.fill();

  // Head group
  ctx.save();
  ctx.translate(0, -214);
  ctx.rotate(headTilt);

  // Back hair for long/ponytail
  if (look.hairStyle === 'long' || look.hairStyle === 'ponytail') {
    const hairWave = Math.sin(t * 4.2) * 5;
    ctx.fillStyle = look.hair;
    if (look.hairStyle === 'long') {
      ctx.beginPath();
      ctx.roundRect(-34, -22, 68, 72, 22);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(-34 + hairWave * 0.5, 6, 16, 30, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Face oval
  ctx.fillStyle = look.skin;
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(244,114,182,0.22)';
  ctx.beginPath();
  ctx.ellipse(14, 8, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair cap
  ctx.fillStyle = look.hair;
  ctx.beginPath();
  ctx.arc(0, -8, 31, Math.PI * 0.96, Math.PI * 2.08);
  ctx.quadraticCurveTo(18, -22, -8, -14);
  ctx.closePath();
  ctx.fill();

  // Conical hat (Nón lá) if mentioned in script
  if (look.hasNonLa) {
    ctx.fillStyle = '#e7d5a8';
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(-56, -16);
    ctx.lineTo(56, -16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c4a971';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Cap for youth
  if (look.hairStyle === 'cap') {
    ctx.fillStyle = look.accent;
    ctx.beginPath();
    ctx.arc(0, -14, 30, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(0, -18, 38, 8);
  }

  // Eyes (blinking)
  ctx.fillStyle = '#18181b';
  if (blink) {
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(6, -2);
    ctx.lineTo(16, -2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(12, -2, 4.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(13.5, -4, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glasses
  if (look.hasGlasses) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(2, -10, 20, 14, 4);
    ctx.stroke();
  }

  // Animated lip-sync mouth
  ctx.fillStyle = '#9f1239';
  ctx.beginPath();
  ctx.ellipse(12, 14, 6 + mouthOpen * 3, 2.5 + mouthOpen * 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (mouthOpen > 0.35) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(8, 10.5, 8, 2.8);
  }

  ctx.restore(); // end head
  ctx.restore(); // end character
}

/**
 * Renders a complete living animated cinema frame (scenery + props + articulated characters).
 */
export function renderLivingSceneFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  scene: AiSceneData,
  localTime: number,
  progress: number,
  hasVideoBackdrop: boolean
): void {
  const t = localTime + scene.sceneIndex * 2.1;
  const p = getEnvPalette(scene.environment, scene.style);
  const hint = `${scene.characterLock || ''} ${scene.visualBrief || ''} ${scene.actionDesc || ''} ${scene.dialogueText || ''}`;
  const action = scene.characterAction || inferCharacterAction(hint, scene.environment);
  const mainLook = resolveCharacterLook(scene.speakerVoiceId, scene.speakerGender, hint);
  const partnerLook = resolveCharacterLook(
    scene.speakerGender === 'male' ? 'mc-nu-nam' : 'mc-nam-nam',
    scene.speakerGender === 'male' ? 'female' : 'male',
    ''
  );

  // 1) Draw animated living landscape only if no real video backdrop was drawn behind
  if (!hasVideoBackdrop) {
    drawLivingLandscape(ctx, W, H, scene.environment, p, t, progress, scene.seed);
  }

  const charScale = (Math.min(W, H) / 720) * (hasVideoBackdrop ? 0.96 : 1.04);
  const isSpeaking = progress > 0.03 && progress < 0.95;

  // Walk character dynamically along the trail when walking!
  const walkX =
    action === 'walk' || action === 'stroll-night'
      ? W * (0.22 + progress * 0.28)
      : scene.characterPose === 'host-right'
      ? W * 0.72
      : W * 0.3;

  // Ground / Boat placement matching the scene
  if (!hasVideoBackdrop && (scene.environment === 'sunrise-bay' || scene.environment === 'ocean-waves')) {
    const boatX = W * (0.22 + progress * 0.42);
    const boatY = H * 0.78 + Math.sin(t * 2.8) * 5;
    // Water wake ripple trailing behind the boat
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(boatX - 150, boatY + 18);
    ctx.quadraticCurveTo(boatX - 95, boatY + 24 + Math.sin(t * 5) * 3, boatX - 58, boatY + 14);
    ctx.stroke();

    // Draw character seated CLEANLY inside the boat (clipped above waterline hull bottom)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, boatY + 10);
    ctx.clip();
    drawFullBodyCharacter(
      ctx,
      boatX - 10,
      boatY + 86 * charScale,
      charScale * 0.92,
      mainLook,
      'row-boat',
      t,
      isSpeaking,
      1
    );
    ctx.restore();

    // Rich curved wooden sampan boat hull drawn cleanly over seated waist
    ctx.save();
    ctx.translate(boatX, boatY);
    ctx.rotate(Math.sin(t * 2.4) * 0.022);
    const hullGrad = ctx.createLinearGradient(0, -14, 0, 26);
    hullGrad.addColorStop(0, '#854d0e');
    hullGrad.addColorStop(0.5, '#5c2d0c');
    hullGrad.addColorStop(1, '#3b1c07');
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(-98, -12);
    ctx.quadraticCurveTo(-50, 4, 0, 2);
    ctx.quadraticCurveTo(56, 2, 104, -18);
    ctx.quadraticCurveTo(78, 22, 46, 24);
    ctx.lineTo(-56, 24);
    ctx.quadraticCurveTo(-84, 18, -98, -12);
    ctx.closePath();
    ctx.fill();
    // Wooden plank trim stripe
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-78, 4);
    ctx.quadraticCurveTo(0, 12, 82, 0);
    ctx.stroke();
    // Warm glowing bow lantern
    const lx = 92;
    const ly = -24;
    const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 28);
    lg.addColorStop(0, 'rgba(254,240,138,0.95)');
    lg.addColorStop(1, 'rgba(245,158,11,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(lx, ly, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Animated paddle dipping INTO water in front of hull
    ctx.save();
    ctx.translate(boatX + 18, boatY - 8);
    ctx.rotate(-0.18 + Math.sin(t * 3.1) * 0.28);
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(28, 52);
    ctx.stroke();
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(31, 56, 9, 17, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const groundY =
    action === 'sit-coffee' || action === 'podcast-talk'
      ? H * 0.9
      : action === 'campfire'
      ? H * 0.92
      : H * 0.88;

  if (scene.characterPose === 'duo-dialogue' && !hasVideoBackdrop) {
    drawFullBodyCharacter(ctx, W * 0.72, groundY, charScale * 0.92, partnerLook, 'present', t + 1.4, false, -1);
    drawFullBodyCharacter(ctx, W * 0.3, groundY, charScale, mainLook, action, t, isSpeaking, 1);
  } else if (scene.characterPose === 'host-right') {
    drawFullBodyCharacter(ctx, walkX, groundY, charScale, mainLook, action, t, isSpeaking, -1);
  } else {
    drawFullBodyCharacter(ctx, walkX, groundY, charScale, mainLook, action, t, isSpeaking, 1);
  }

  // Re-draw foreground desk edge if podcast/cafe so character looks naturally seated behind table
  if (!hasVideoBackdrop && (scene.environment === 'cafe-food' || scene.environment === 'studio-podcast')) {
    ctx.fillStyle = scene.environment === 'cafe-food' ? '#4a2e1a' : '#141e30';
    ctx.fillRect(0, H * 0.72, W, H * 0.28);
    if (scene.environment === 'studio-podcast') {
      // Condenser microphone right in front of speaking host
      const mx = scene.characterPose === 'host-right' ? W * 0.62 : W * 0.4;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(mx + 42, H * 0.86);
      ctx.lineTo(mx, H * 0.63);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(mx - 10, H * 0.59, 20, 32, 9);
      ctx.fill();
      ctx.fillStyle = '#00d4c8';
      ctx.fillRect(mx - 10, H * 0.65, 20, 3);
    }
  }
}
