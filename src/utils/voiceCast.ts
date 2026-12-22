export type VoiceEmotion = 'natural' | 'cinematic' | 'energetic' | 'storytelling' | 'news';

export interface VoiceCharacter {
  id: string;
  name: string;
  role: string;
  gender: 'female' | 'male' | 'child';
  region: string;
  lang: string; // BCP-47
  pitch: number; // 0.65..1.45
  rate: number; // 0.75..1.35
  baseFreqHz: number; // acoustic timbre for offline speech-cadence guide
  openaiVoice: 'nova' | 'alloy' | 'echo' | 'fable' | 'onyx' | 'shimmer';
  elevenLabsVoiceId: string;
  badgeColor: string;
  sampleLine: string;
}

export const VOICE_CAST: VoiceCharacter[] = [
  {
    id: 'mc-nu-bac',
    name: 'Minh Anh',
    role: 'Nữ Dẫn chuyện • Truyền cảm',
    gender: 'female',
    region: 'Miền Bắc',
    lang: 'vi-VN',
    pitch: 1.08,
    rate: 1.0,
    baseFreqHz: 218,
    openaiVoice: 'nova',
    elevenLabsVoiceId: '21m00Tcm4TlvDq8ikWAM',
    badgeColor: '#00D4C8',
    sampleLine: 'Xin chào, mình là Minh Anh — giọng dẫn chuyện truyền cảm cho video của bạn.',
  },
  {
    id: 'mc-nam-bac',
    name: 'Quốc Bảo',
    role: 'Nam Điện ảnh • Trầm ấm',
    gender: 'male',
    region: 'Miền Bắc',
    lang: 'vi-VN',
    pitch: 0.78,
    rate: 0.94,
    baseFreqHz: 112,
    openaiVoice: 'onyx',
    elevenLabsVoiceId: 'TxGEqnHWrfWFTfGW9XjX',
    badgeColor: '#F59E0B',
    sampleLine: 'Chào bạn, tôi là Quốc Bảo — giọng nam trầm ấm chuyên lồng tiếng phim điện ảnh.',
  },
  {
    id: 'mc-nu-nam',
    name: 'Thảo Vy',
    role: 'Nữ Review Du lịch • Năng động',
    gender: 'female',
    region: 'Miền Nam',
    lang: 'vi-VN',
    pitch: 1.16,
    rate: 1.08,
    baseFreqHz: 240,
    openaiVoice: 'shimmer',
    elevenLabsVoiceId: 'EXAVITQu4vr4xnSDxMaL',
    badgeColor: '#FB7185',
    sampleLine: 'Hello mọi người! Mình là Thảo Vy, cùng khám phá Du Lịch Dakken ngay thôi nào!',
  },
  {
    id: 'mc-nam-nam',
    name: 'Hoàng Nam',
    role: 'Nam Vlog • Gần gũi, tự nhiên',
    gender: 'male',
    region: 'Miền Nam',
    lang: 'vi-VN',
    pitch: 0.90,
    rate: 1.04,
    baseFreqHz: 132,
    openaiVoice: 'echo',
    elevenLabsVoiceId: 'VR6AewLTigWG4xSOukaG',
    badgeColor: '#38BDF8',
    sampleLine: 'Chào anh em nhé, mình là Hoàng Nam, hôm nay mình dẫn mọi người đi ăn ngon cực đã.',
  },
  {
    id: 'chuyen-gia',
    name: 'TS. Khang',
    role: 'Chuyên gia • Chậm rãi, uy tín',
    gender: 'male',
    region: 'Chuẩn phát thanh',
    lang: 'vi-VN',
    pitch: 0.74,
    rate: 0.89,
    baseFreqHz: 98,
    openaiVoice: 'fable',
    elevenLabsVoiceId: 'ErXwobaYiN019PkySvjV',
    badgeColor: '#10B981',
    sampleLine: 'Theo phân tích chuyên sâu, mỗi khung cảnh thiên nhiên đều mang giá trị sinh thái đặc biệt.',
  },
  {
    id: 'tiktok-trend',
    name: 'Linh Chi',
    role: 'Nữ GenZ • TikTok Trend nhanh',
    gender: 'female',
    region: 'Trẻ trung',
    lang: 'vi-VN',
    pitch: 1.24,
    rate: 1.18,
    baseFreqHz: 262,
    openaiVoice: 'shimmer',
    elevenLabsVoiceId: 'MF3mGyEYCl7XYWbV9V6O',
    badgeColor: '#F43F5E',
    sampleLine: 'Trời ơi tin được không, góc săn mây ở đây đẹp xỉu luôn mấy bà ơi!',
  },
  {
    id: 'ke-chuyen',
    name: 'Ông Năm',
    role: 'Người kể chuyện • Hoài niệm',
    gender: 'male',
    region: 'Trầm sâu',
    lang: 'vi-VN',
    pitch: 0.68,
    rate: 0.84,
    baseFreqHz: 88,
    openaiVoice: 'onyx',
    elevenLabsVoiceId: 'yoZ06aMxZJJ28mfd3POQ',
    badgeColor: '#D97706',
    sampleLine: 'Ngày xưa, giữa núi rừng đại ngàn, có một vùng đất bình yên đến lạ thường.',
  },
  {
    id: 'thieu-nhi',
    name: 'Bé Bo',
    role: 'Thiếu nhi • Vui tươi, hồn nhiên',
    gender: 'child',
    region: 'Trong trẻo',
    lang: 'vi-VN',
    pitch: 1.38,
    rate: 1.12,
    baseFreqHz: 315,
    openaiVoice: 'alloy',
    elevenLabsVoiceId: 'jBpfuIE2acCO8z3wKNLl',
    badgeColor: '#FDE047',
    sampleLine: 'Oa, nhìn kìa! Đám mây bay ngay trước mặt thích quá đi mất!',
  },
  {
    id: 'en-alex',
    name: 'Alex',
    role: 'English Cinematic Narrator',
    gender: 'male',
    region: 'US English',
    lang: 'en-US',
    pitch: 0.88,
    rate: 0.96,
    baseFreqHz: 118,
    openaiVoice: 'echo',
    elevenLabsVoiceId: 'TxGEqnHWrfWFTfGW9XjX',
    badgeColor: '#60A5FA',
    sampleLine: 'Welcome to Dakken AI Studio, where every story comes alive in cinema quality.',
  },
  {
    id: 'en-emma',
    name: 'Emma',
    role: 'English Warm Travel Host',
    gender: 'female',
    region: 'UK/US English',
    lang: 'en-US',
    pitch: 1.12,
    rate: 1.02,
    baseFreqHz: 226,
    openaiVoice: 'nova',
    elevenLabsVoiceId: '21m00Tcm4TlvDq8ikWAM',
    badgeColor: '#2DD4BF',
    sampleLine: 'Join us on an unforgettable journey across Vietnam with breathtaking views.',
  },
];

export const EMOTION_MODIFIERS: Record<
  VoiceEmotion,
  { label: string; rateMul: number; pitchMul: number }
> = {
  natural: { label: 'Tự nhiên', rateMul: 1.0, pitchMul: 1.0 },
  cinematic: { label: 'Điện ảnh trầm ấm', rateMul: 0.91, pitchMul: 0.92 },
  energetic: { label: 'Hào hứng / Viral', rateMul: 1.12, pitchMul: 1.07 },
  storytelling: { label: 'Kể chuyện sâu lắng', rateMul: 0.88, pitchMul: 0.96 },
  news: { label: 'Bản tin nhanh, rõ', rateMul: 1.08, pitchMul: 1.0 },
};

export function getVoiceById(id?: string): VoiceCharacter {
  return VOICE_CAST.find((v) => v.id === id) || VOICE_CAST[0];
}
