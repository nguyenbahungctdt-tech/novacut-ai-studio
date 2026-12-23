import type {
  AspectRatio,
  EffectPreset,
  FilterPreset,
  MotionPreset,
  SpeedCurvePreset,
  TextAnimation,
  TransitionType,
} from '../types/editor';
import type { SynthPresetId } from './audioSynth';

export type TemplateCategory =
  | 'all'
  | 'beat-sync'
  | 'travel'
  | 'food'
  | 'vlog'
  | 'cinematic'
  | 'promo'
  | 'quote'
  | 'romance'
  | 'china-trend';

export interface CapCutTemplate {
  id: string;
  code: string; // #01..#56
  name: string;
  category: Exclude<TemplateCategory, 'all'>;
  tag: 'HOT' | 'MỚI' | 'TREND 2026' | 'TOP 1';
  uses: string;
  aspectRatio: AspectRatio;
  duration: number;
  slotCount: number;
  filter: FilterPreset;
  transition: TransitionType;
  motion: MotionPreset;
  speedCurve: SpeedCurvePreset;
  effect: EffectPreset;
  effectLabel: string;
  bpm: number;
  musicLabel: string;
  cutPattern: number[]; // real CapCut clip rhythm durations in seconds!
  textAnimation: TextAnimation;
  textColor: string;
  highlightColor: string;
  badgeText: string;
  badgeBg: string;
  bgm: SynthPresetId;
  captionLines: string[];
  previewImage: string;
  previewGradient: string;
  updatedAt: string;
}

export const TEMPLATE_CATEGORIES: { id: TemplateCategory; label: string }[] = [
  { id: 'all', label: 'Tất cả (56)' },
  { id: 'beat-sync', label: 'Giật nhạc / Velocity' },
  { id: 'travel', label: 'Du lịch 4K' },
  { id: 'china-trend', label: 'Trend Trung / Cổ trang' },
  { id: 'quote', label: '1 Ảnh + Lyrics' },
  { id: 'romance', label: 'Tình yêu / Kỷ niệm' },
  { id: 'cinematic', label: 'Điện ảnh' },
  { id: 'food', label: 'Ẩm thực' },
  { id: 'vlog', label: 'Vlog' },
  { id: 'promo', label: 'Biến hình / Bán hàng' },
];

const EFFECT_LABELS: Record<EffectPreset, string> = {
  none: 'Sắc nét gốc',
  'beat-shake': 'Giật Bass Shake',
  'flash-white': 'Chớp Trắng Flash',
  'rgb-glitch': 'Tách Màu RGB Glitch',
  'film-frame': 'Khung Phim Kodak 98',
  'cinema-bars': 'Khung Điện Ảnh 2.39:1',
  'light-leaks': 'Tia Nắng Light Leak',
  'countdown-321': 'Đếm Ngược 3-2-1',
  'split-before-after': 'Chia Đôi Before/After',
  'snow-petals': 'Cánh Hoa / Bụi Sáng',
  'glow-bloom': 'Phủ Sáng Pastel Bloom',
};

const MUSIC_META: Record<SynthPresetId, { label: string; bpm: number }> = {
  'nature-flute': { label: 'Sáo Trúc Tây Nguyên', bpm: 88 },
  'travel-acoustic': { label: 'Acoustic Du Lịch', bpm: 110 },
  'vinahouse-drop': { label: 'Vinahouse Giật Nhạc', bpm: 132 },
  'velocity-phonk': { label: 'Velocity Phonk 808', bpm: 128 },
  'cinematic-pad': { label: 'Epic Cinema Boom', bpm: 90 },
  'lofi-chill': { label: 'Lo-Fi Café Chill', bpm: 82 },
  'upbeat-vlog': { label: 'Pop Vlog Sôi Động', bpm: 122 },
  'romantic-piano': { label: 'Piano Lãng Mạn', bpm: 76 },
  'deep-quote': { label: 'Piano Mưa Sâu Lắng', bpm: 70 },
  'street-hiphop': { label: 'Hip-Hop Boom Bap', bpm: 98 },
  'pastel-kpop': { label: 'Pastel Bell Hàn Quốc', bpm: 116 },
  'promo-energy': { label: 'Hype Flash Sale', bpm: 136 },
  'whoosh-sfx': { label: 'Whoosh SFX', bpm: 120 },
  'pop-sfx': { label: 'Pop SFX', bpm: 120 },
  'chime-sfx': { label: 'Chime SFX', bpm: 120 },
};

const SAMPLE_IMGS = [
  '/samples/halong_aerial.jpg',
  '/samples/saigon_sunset.jpg',
  '/samples/neon_street.jpg',
];

type RawTemplateSeed = [
  string, // name
  Exclude<TemplateCategory, 'all'>, // category
  CapCutTemplate['tag'],
  string, // uses
  AspectRatio,
  FilterPreset,
  TransitionType,
  MotionPreset,
  EffectPreset,
  TextAnimation,
  string, // textColor
  string, // highlightColor
  string, // badgeText
  string, // badgeBg
  SynthPresetId,
  number[], // real beat-cut rhythm pattern!
  string[], // captionLines
  string, // previewGradient
  number, // sampleImgIdx
];

const SEEDS: RawTemplateSeed[] = [
  // 1. Du lịch & Flycam (#01 - #08)
  ['Dakken Săn Mây Đại Ngàn 4K', 'travel', 'TOP 1', '342.8K', '9:16', 'warm-gold', 'zoom-in', 'ken-burns', 'light-leaks', 'karaoke', '#FFFFFF', '#00D4C8', 'DU LỊCH DAKKEN', '#00D4C8', 'nature-flute', [4.0, 3.5, 4.0, 4.5], ['Săn mây bình minh giữa đại ngàn Dakken', 'Cảnh sắc triệu view không thể bỏ lỡ', 'Lưu lại lịch trình cho chuyến đi sắp tới!'], 'linear-gradient(135deg,#0f3a44,#d97706)', 0],
  ['Hoàng Hôn Giật Nhịp Flycam', 'travel', 'HOT', '219.4K', '9:16', 'teal-orange', 'slide-left', 'zoom-in', 'beat-shake', 'pop', '#FDE047', '#F59E0B', 'FLYCAM 4K', '#F59E0B', 'vinahouse-drop', [2.2, 1.4, 1.4, 2.4, 3.0], ['Hoàng hôn nhuộm vàng chân trời', 'Giật nhịp theo từng cú bay Flycam!'], 'linear-gradient(135deg,#134e4a,#ea580c)', 1],
  ['Hành Trình Thanh Xuân Xuyên Việt', 'travel', 'TREND 2026', '185.1K', '16:9', 'cinematic', 'fade', 'pan-right', 'cinema-bars', 'karaoke', '#FFFFFF', '#F59E0B', 'XUYÊN VIỆT', '#0ea5e9', 'travel-acoustic', [4.5, 4.0, 4.5, 5.0], ['Tuổi trẻ là những chuyến đi không hẹn trước', 'Đi để thấy Việt Nam đẹp đến nhường nào', 'Hành trình đáng nhớ nhất năm 2026'], 'linear-gradient(135deg,#0c2d48,#00b4d8)', 0],
  ['Check-in Triệu View 15 Giây', 'travel', 'HOT', '164.0K', '9:16', 'vivid', 'wipe', 'zoom-out', 'flash-white', 'pop', '#FFFFFF', '#10B981', 'CHECK-IN HOT', '#10B981', 'upbeat-vlog', [2.4, 1.8, 1.8, 2.8, 3.2], ['Tọa độ sống ảo cực hot năm nay', 'Đứng góc nào cũng có ảnh đẹp!'], 'linear-gradient(135deg,#065f46,#06b6d4)', 1],
  ['Sương Sớm Cao Nguyên Mơ Màng', 'travel', 'MỚI', '98.5K', '9:16', 'pastel', 'fade', 'ken-burns', 'snow-petals', 'slide-up', '#FFFFFF', '#38BDF8', 'CAO NGUYÊN', '#38BDF8', 'nature-flute', [4.5, 4.5, 5.0], ['Thức dậy giữa biển sương mù dịu nhẹ', 'Bình yên chỉ cần thế thôi...'], 'linear-gradient(135deg,#1e3a5f,#64748b)', 0],
  ['Biển Xanh Nắng Vàng Summer', 'travel', 'HOT', '142.3K', '9:16', 'vivid', 'zoom-in', 'pan-left', 'light-leaks', 'karaoke', '#FFFFFF', '#00D4C8', 'SUMMER VIBE', '#00D4C8', 'travel-acoustic', [3.2, 2.8, 3.2, 3.8], ['Biển xanh cát trắng nắng vàng rực rỡ', 'Xách ba lô lên và đi ngay thôi!'], 'linear-gradient(135deg,#0369a1,#14b8a6)', 0],
  ['Roadtrip Cung Đường Đèo Đẹp Nhất', 'travel', 'TREND 2026', '112.9K', '16:9', 'teal-orange', 'slide-left', 'pan-right', 'film-frame', 'typewriter', '#FDE047', '#F59E0B', 'ROADTRIP', '#f59e0b', 'street-hiphop', [3.5, 3.5, 4.0, 4.5], ['Chinh phục cung đường đèo hùng vĩ', 'Gió đại ngàn thổi bay mọi âu lo'], 'linear-gradient(135deg,#1e293b,#b45309)', 1],
  ['Hồ Nước Trong Xanh Chill', 'travel', 'MỚI', '87.4K', '4:5', 'cinematic', 'fade', 'zoom-in', 'glow-bloom', 'fade', '#FFFFFF', '#00D4C8', 'NATURE CHILL', '#0d9488', 'lofi-chill', [4.5, 4.5, 5.0], ['Mặt hồ phẳng lặng soi bóng mây trời', 'Trốn phố về với thiên nhiên'], 'linear-gradient(135deg,#064e3b,#0284c7)', 0],

  // 2. TikTok Giật Nhạc / Beat Sync (#09 - #16) — Real Fast Beat-Cut Patterns!
  ['Velocity Slow-Mo Giật Nhạc 2026', 'beat-sync', 'TOP 1', '512.0K', '9:16', 'cyber-teal', 'zoom-in', 'zoom-in', 'beat-shake', 'pop', '#FFFFFF', '#00D4C8', 'VELOCITY', '#00D4C8', 'velocity-phonk', [2.2, 1.0, 1.0, 1.0, 1.8, 2.6], ['ĐỢI NHỊP BASS RƠI...', 'BÙNG NỔ BIẾN HÌNH!'], 'linear-gradient(135deg,#0f172a,#00d4c8)', 2],
  ['Zoom Beat Drop Cực Cuốn', 'beat-sync', 'HOT', '294.6K', '9:16', 'vivid', 'zoom-in', 'zoom-out', 'flash-white', 'pop', '#FDE047', '#F43F5E', 'BEAT DROP', '#f43f5e', 'vinahouse-drop', [1.8, 0.9, 0.9, 0.9, 1.8, 2.4], ['3... 2... 1...', 'CHÁY HẾT MÌNH!'], 'linear-gradient(135deg,#3f0d1c,#f43f5e)', 2],
  ['Flash White Chớp Nhịp TikTok', 'beat-sync', 'HOT', '238.1K', '9:16', 'cinematic', 'wipe', 'zoom-in', 'flash-white', 'pop', '#FFFFFF', '#F59E0B', 'FLASH BEAT', '#f59e0b', 'vinahouse-drop', [1.8, 1.1, 1.1, 1.1, 2.2, 2.5], ['Chuyển cảnh chớp trắng cực mượt', 'Bắt trọn từng nhịp trống'], 'linear-gradient(135deg,#1f2937,#f59e0b)', 1],
  ['Shake Bass Cực Mạnh Remix', 'beat-sync', 'TREND 2026', '198.7K', '9:16', 'cyber-teal', 'slide-left', 'pan-right', 'rgb-glitch', 'karaoke', '#FFFFFF', '#38BDF8', 'REMIX HOT', '#0284c7', 'vinahouse-drop', [2.0, 1.0, 1.0, 1.2, 2.0, 2.4], ['Lên nhạc cực căng!', 'Càng xem càng cuốn!'], 'linear-gradient(135deg,#082f49,#00d4c8)', 2],
  ['3D Photo Swing Đảo Ảnh', 'beat-sync', 'HOT', '276.4K', '9:16', 'vivid', 'zoom-in', 'ken-burns', 'beat-shake', 'pop', '#FFFFFF', '#00D4C8', '3D SWING', '#00D4C8', 'velocity-phonk', [2.2, 1.4, 1.4, 1.4, 2.6], ['Hiệu ứng ảnh 3D nổi khối cực chất', 'Biến ảnh thường thành video triệu view'], 'linear-gradient(135deg,#0f2942,#10b981)', 1],
  ['Speed Ramp Biến Hình Outfit', 'beat-sync', 'MỚI', '154.2K', '9:16', 'teal-orange', 'wipe', 'zoom-in', 'split-before-after', 'pop', '#FFFFFF', '#F59E0B', 'TRANSITION', '#f59e0b', 'velocity-phonk', [2.6, 1.2, 1.2, 2.8], ['Trước khi lên đồ...', 'Và đây là kết quả!'], 'linear-gradient(135deg,#1c1917,#ea580c)', 2],
  ['Countdown 3-2-1 Bùng Nổ', 'beat-sync', 'TREND 2026', '131.5K', '9:16', 'vivid', 'zoom-in', 'zoom-out', 'countdown-321', 'pop', '#FDE047', '#00D4C8', 'COUNTDOWN', '#00D4C8', 'promo-energy', [3.0, 1.4, 1.4, 2.6], ['Sẵn sàng chưa? 3 - 2 - 1!', 'Khoảnh khắc đỉnh cao!'], 'linear-gradient(135deg,#0b132b,#38bdf8)', 2],
  ['Chuyển Cảnh Glitch Pro', 'beat-sync', 'MỚI', '109.8K', '9:16', 'cinematic', 'slide-left', 'pan-left', 'rgb-glitch', 'karaoke', '#FFFFFF', '#10B981', 'GLITCH CUT', '#10b981', 'velocity-phonk', [2.0, 1.2, 1.2, 1.2, 2.8], ['Lướt mượt từng khung hình', 'Phong cách dựng CapCut Pro'], 'linear-gradient(135deg,#064e3b,#0f172a)', 2],

  // 3. Review Ẩm Thực & Quán Xá (#17 - #22)
  ['Food Tour 60 Giây Ăn Sập Phố', 'food', 'TOP 1', '268.3K', '9:16', 'warm-gold', 'slide-left', 'zoom-in', 'light-leaks', 'karaoke', '#FFFFFF', '#F59E0B', 'FOOD TOUR', '#f59e0b', 'upbeat-vlog', [3.2, 2.8, 3.2, 3.8], ['Hôm nay ăn gì ngon nhất khu này?', 'Món này thực sự đỉnh của chóp!', 'Lưu ngay địa chỉ cuối tuần đi ăn!'], 'linear-gradient(135deg,#78350f,#f59e0b)', 1],
  ['Cận Cảnh Đặc Sản Tây Nguyên', 'food', 'HOT', '172.9K', '9:16', 'vivid', 'zoom-in', 'ken-burns', 'glow-bloom', 'karaoke', '#FDE047', '#F43F5E', 'ĐẶC SẢN', '#f43f5e', 'travel-acoustic', [3.5, 3.5, 4.0], ['Hương vị đậm đà khó cưỡng', 'Đặc sản bản địa chuẩn vị 10/10'], 'linear-gradient(135deg,#7c2d12,#fb923c)', 1],
  ['Top 5 Món Phải Thử Khi Đi Du Lịch', 'food', 'TREND 2026', '149.1K', '9:16', 'warm-gold', 'wipe', 'pan-right', 'flash-white', 'pop', '#FFFFFF', '#F59E0B', 'TOP 5 NGON', '#f59e0b', 'upbeat-vlog', [2.6, 2.4, 2.4, 2.6, 3.2], ['Top món ngon nhất định phải thử!', 'Món số 1 khiến ai cũng mê mẩn'], 'linear-gradient(135deg,#451a03,#d97706)', 1],
  ['Quán Cà Phê View Săn Mây Chill', 'food', 'MỚI', '118.4K', '4:5', 'vintage', 'fade', 'ken-burns', 'film-frame', 'slide-up', '#FFFFFF', '#FDE047', 'COFFEE CHILL', '#b45309', 'lofi-chill', [4.5, 4.5, 5.0], ['Một ly cà phê nóng giữa sáng sớm', 'Góc quán chill hết nước chấm'], 'linear-gradient(135deg,#292524,#92400e)', 0],
  ['Review Quán Ngon Chân Thực', 'food', 'HOT', '134.0K', '9:16', 'vivid', 'slide-left', 'zoom-in', 'beat-shake', 'karaoke', '#FFFFFF', '#00D4C8', 'REVIEW THẬT', '#00D4C8', 'street-hiphop', [3.0, 2.6, 3.0, 3.4], ['Đánh giá công tâm không quảng cáo', 'Giá hợp lý, chất lượng tuyệt vời!'], 'linear-gradient(135deg,#0f3d3e,#f59e0b)', 2],
  ['Ẩm Thực Chợ Đêm Lung Linh', 'food', 'MỚI', '96.2K', '9:16', 'teal-orange', 'zoom-in', 'pan-left', 'light-leaks', 'karaoke', '#FDE047', '#00D4C8', 'CHỢ ĐÊM', '#0ea5e9', 'street-hiphop', [3.0, 2.5, 3.0, 3.5], ['Lạc vào thiên đường ăn vặt chợ đêm', 'Cầm 100K ăn no căng bụng!'], 'linear-gradient(135deg,#1e1b4b,#ea580c)', 2],

  // 4. Vlog & Đời Sống (#23 - #28)
  ['Một Ngày Của Mình (Daily Vlog)', 'vlog', 'HOT', '224.5K', '9:16', 'pastel', 'fade', 'ken-burns', 'glow-bloom', 'karaoke', '#FFFFFF', '#00D4C8', 'DAILY VLOG', '#00D4C8', 'pastel-kpop', [3.8, 3.5, 3.8, 4.2], ['Chào buổi sáng năng lượng tích cực!', 'Cùng xem hôm nay mình làm những gì nhé', 'Kết thúc một ngày thật trọn vẹn'], 'linear-gradient(135deg,#1e3a5f,#38bdf8)', 1],
  ['Aesthetic Pastel Phong Cách Hàn', 'vlog', 'TREND 2026', '193.2K', '9:16', 'pastel', 'fade', 'zoom-out', 'snow-petals', 'slide-up', '#FFFFFF', '#FDE047', 'AESTHETIC', '#38bdf8', 'pastel-kpop', [4.0, 4.0, 4.5], ['Nhẹ nhàng và tinh tế từng khoảnh khắc', 'Lưu giữ ngày bình yên'], 'linear-gradient(135deg,#334155,#94a3b8)', 0],
  ['Nhật Ký Cuối Tuần Nạp Năng Lượng', 'vlog', 'MỚI', '104.8K', '16:9', 'warm-gold', 'fade', 'pan-right', 'light-leaks', 'karaoke', '#FFFFFF', '#F59E0B', 'WEEKEND', '#f59e0b', 'lofi-chill', [4.5, 4.0, 4.5], ['Cuối tuần gác lại deadline', 'Tận hưởng những điều giản dị quanh ta'], 'linear-gradient(135deg,#1e293b,#d97706)', 1],
  ['Morning Routine Tích Cực', 'vlog', 'HOT', '129.6K', '9:16', 'vivid', 'slide-left', 'zoom-in', 'flash-white', 'typewriter', '#FFFFFF', '#10B981', 'MORNING', '#10b981', 'upbeat-vlog', [3.0, 2.8, 3.2, 3.5], ['6:00 AM — Bắt đầu ngày mới tràn đầy năng lượng', 'Tập thể dục, cà phê và lên kế hoạch'], 'linear-gradient(135deg,#065f46,#34d399)', 0],
  ['Góc Làm Việc & Học Tập Chill', 'vlog', 'MỚI', '88.1K', '16:9', 'cinematic', 'fade', 'ken-burns', 'film-frame', 'fade', '#FFFFFF', '#00D4C8', 'STUDY WITH ME', '#0284c7', 'lofi-chill', [4.5, 4.5, 5.0], ['Tập trung tối đa cùng nhạc Lo-Fi dịu nhẹ', 'Từng bước hoàn thành mục tiêu mỗi ngày'], 'linear-gradient(135deg,#0f172a,#0284c7)', 2],
  ['Kể Chuyện Cuộc Sống Tự Nhiên', 'vlog', 'TREND 2026', '141.7K', '9:16', 'warm-gold', 'fade', 'zoom-in', 'glow-bloom', 'karaoke', '#FFFFFF', '#00D4C8', 'STORYTIME', '#00D4C8', 'lofi-chill', [4.0, 4.0, 4.5], ['Hôm nay mình có một câu chuyện thú vị kể bạn nghe...', 'Và bài học rút ra thật bất ngờ!'], 'linear-gradient(135deg,#1f2937,#0d9488)', 1],

  // 5. Cinematic Điện Ảnh (#29 - #34)
  ['Khung Phim 2.39:1 Hollywood', 'cinematic', 'TOP 1', '310.4K', '16:9', 'cinematic', 'fade', 'ken-burns', 'cinema-bars', 'fade', '#FDE047', '#F59E0B', 'CINEMA 4K', '#f59e0b', 'cinematic-pad', [5.0, 5.0, 5.5], ['MỘT THƯỚC PHIM ĐIỆN ẢNH ĐÍCH THỰC', 'Ánh sáng, cảm xúc và câu chuyện hòa quyện'], 'linear-gradient(135deg,#090d16,#b45309)', 1],
  ['Teal & Orange Blockbuster', 'cinematic', 'HOT', '245.9K', '16:9', 'teal-orange', 'zoom-in', 'pan-right', 'cinema-bars', 'slide-up', '#FFFFFF', '#00D4C8', 'BLOCKBUSTER', '#00D4C8', 'cinematic-pad', [4.5, 4.5, 5.0], ['Tông màu điện ảnh Hollywood kinh điển', 'Nổi bật mọi khung cảnh hùng vĩ'], 'linear-gradient(135deg,#0f766e,#c2410c)', 2],
  ['Noir Đen Trắng Nghệ Thuật', 'cinematic', 'MỚI', '92.7K', '16:9', 'noir', 'fade', 'zoom-out', 'film-frame', 'typewriter', '#FFFFFF', '#E2E8F0', 'NOIR FILM', '#475569', 'deep-quote', [4.5, 4.5, 5.0], ['Vẻ đẹp vượt thời gian trong từng khung hình đen trắng', 'Tối giản nhưng đầy chiều sâu'], 'linear-gradient(135deg,#09090b,#52525b)', 2],
  ['Hoài Cổ Phim Nhựa Kodak 1998', 'cinematic', 'TREND 2026', '178.3K', '4:5', 'vintage', 'fade', 'ken-burns', 'film-frame', 'fade', '#FDE047', '#F59E0B', 'KODAK 1998', '#b45309', 'lofi-chill', [4.5, 4.5, 4.5], ['Màu phim cổ điển đầy hoài niệm', 'Lưu giữ ký ức theo năm tháng'], 'linear-gradient(135deg,#451a03,#78716c)', 1],
  ['Ánh Nắng Xuyên Rừng Tài Liệu 4K', 'cinematic', 'MỚI', '115.6K', '16:9', 'cinematic', 'fade', 'pan-left', 'light-leaks', 'karaoke', '#FFFFFF', '#10B981', 'DOCUMENTARY', '#10b981', 'nature-flute', [5.0, 5.0, 5.5], ['Khám phá vẻ đẹp hoang sơ của thiên nhiên', 'Từng tia nắng chiếu rọi qua tán rừng'], 'linear-gradient(135deg,#052e16,#0d9488)', 0],
  ['Trailer Phim Hành Động Kịch Tính', 'cinematic', 'HOT', '203.8K', '16:9', 'cyber-teal', 'wipe', 'zoom-in', 'rgb-glitch', 'pop', '#FFFFFF', '#F43F5E', 'OFFICIAL TRAILER', '#f43f5e', 'cinematic-pad', [2.5, 1.5, 1.5, 2.5, 3.5], ['SẮP RA MẮT...', 'HÀNH TRÌNH KHÔNG THỂ BỎ LỠ!'], 'linear-gradient(135deg,#090d16,#be123c)', 2],

  // 6. Bán Hàng / Quảng Cáo Viral (#35 - #40)
  ['Chốt Đơn Thần Tốc 15 Giây', 'promo', 'TOP 1', '289.0K', '9:16', 'vivid', 'zoom-in', 'zoom-in', 'flash-white', 'pop', '#FDE047', '#F43F5E', 'GIẢM SỐC 50%', '#f43f5e', 'promo-energy', [2.2, 1.8, 2.2, 3.0], ['DEAL HỜI HÔM NAY KHÔNG THỂ BỎ QUA!', 'Nhấn giỏ hàng ngay kẻo hết ưu đãi!'], 'linear-gradient(135deg,#881337,#f59e0b)', 1],
  ['Giới Thiệu Tour Du Lịch Trọn Gói', 'promo', 'HOT', '196.4K', '9:16', 'warm-gold', 'slide-left', 'ken-burns', 'light-leaks', 'karaoke', '#FFFFFF', '#00D4C8', 'TOUR DAKKEN', '#00D4C8', 'travel-acoustic', [3.5, 3.5, 3.8, 4.2], ['Tour nghỉ dưỡng trọn gói giá siêu hời', 'Xe đưa đón, khách sạn 4 sao & ăn uống A–Z', 'Inbox ngay để giữ suất đẹp!'], 'linear-gradient(135deg,#0f4c5c,#00d4c8)', 0],
  ['Flash Sale Bùng Nổ Doanh Số', 'promo', 'TREND 2026', '167.2K', '9:16', 'vivid', 'wipe', 'zoom-out', 'countdown-321', 'pop', '#FFFFFF', '#F59E0B', 'FLASH SALE', '#f59e0b', 'promo-energy', [3.0, 2.0, 2.0, 3.0], ['CHỈ DUY NHẤT HÔM NAY!', 'Ưu đãi cực khủng số lượng có hạn'], 'linear-gradient(135deg,#7c2d12,#ef4444)', 2],
  ['Before / After Lột Xác Ấn Tượng', 'promo', 'HOT', '211.5K', '9:16', 'teal-orange', 'wipe', 'zoom-in', 'split-before-after', 'pop', '#FFFFFF', '#10B981', 'BEFORE / AFTER', '#10b981', 'promo-energy', [3.2, 2.6, 3.6], ['Trước khi sử dụng...', 'Và sự thay đổi ngoạn mục sau đó!'], 'linear-gradient(135deg,#064e3b,#0ea5e9)', 1],
  ['Unbox Sản Phẩm Cao Cấp Studio', 'promo', 'MỚI', '124.8K', '4:5', 'cinematic', 'fade', 'ken-burns', 'glow-bloom', 'slide-up', '#FFFFFF', '#00D4C8', 'PREMIUM UNBOX', '#0f172a', 'pastel-kpop', [3.8, 3.5, 4.0], ['Đập hộp siêu phẩm hot nhất tháng', 'Thiết kế tinh xảo đến từng chi tiết'], 'linear-gradient(135deg,#111827,#0891b2)', 2],
  ['Review KOC Chuyên Nghiệp Bán Hàng', 'promo', 'HOT', '182.9K', '9:16', 'vivid', 'slide-left', 'zoom-in', 'beat-shake', 'karaoke', '#FFFFFF', '#F59E0B', 'KOC PICK', '#f59e0b', 'upbeat-vlog', [3.2, 3.0, 3.2, 3.6], ['3 lý do bạn nên sở hữu ngay hôm nay', 'Trải nghiệm thực tế cực kỳ đáng tiền!'], 'linear-gradient(135deg,#1e3a8a,#f59e0b)', 1],

  // 7. Kể Chuyện / Podcast / Quote (#41 - #45)
  ['Quote Sâu Lắng Đêm Khuya', 'quote', 'HOT', '231.0K', '9:16', 'noir', 'fade', 'ken-burns', 'snow-petals', 'typewriter', '#FFFFFF', '#00D4C8', 'DEEP QUOTE', '#1e293b', 'deep-quote', [5.0, 5.0, 5.5], ['Đôi khi bình yên là biết dừng lại đúng lúc...', 'Để lắng nghe chính trái tim mình.'], 'linear-gradient(135deg,#090d11,#334155)', 2],
  ['Podcast Đối Thoại 2 Nhân Vật', 'quote', 'TREND 2026', '159.4K', '16:9', 'cinematic', 'fade', 'zoom-in', 'cinema-bars', 'karaoke', '#FFFFFF', '#F59E0B', 'PODCAST AI', '#f59e0b', 'lofi-chill', [4.5, 4.5, 5.0], ['Góc nhìn đa chiều từ hai nhân vật', 'Câu chuyện truyền cảm hứng mỗi ngày'], 'linear-gradient(135deg,#1e293b,#b45309)', 2],
  ['Phụ Đề Karaoke Viral TikTok', 'quote', 'TOP 1', '328.6K', '9:16', 'teal-orange', 'zoom-in', 'zoom-in', 'beat-shake', 'karaoke', '#FFFFFF', '#00D4C8', 'KARAOKE SUB', '#00D4C8', 'street-hiphop', [3.2, 3.0, 3.2, 3.6], ['Chữ nổi bật theo từng nhịp nói', 'Giữ chân người xem đến giây cuối cùng!'], 'linear-gradient(135deg,#0f3d3e,#00d4c8)', 1],
  ['Tâm Sự Chiều Mưa Hoài Niệm', 'quote', 'MỚI', '114.2K', '9:16', 'vintage', 'fade', 'pan-left', 'film-frame', 'fade', '#FDE047', '#F59E0B', 'RADIO ĐÊM', '#78350f', 'deep-quote', [5.0, 5.0, 5.0], ['Ngoài trời đang mưa nhẹ...', 'Gửi bạn vài dòng ấm áp cho buổi tối an yên'], 'linear-gradient(135deg,#1c1917,#57534e)', 2],
  ['Bài Học Thành Công 30 Giây', 'quote', 'HOT', '175.8K', '9:16', 'cinematic', 'slide-left', 'zoom-in', 'cinema-bars', 'karaoke', '#FFFFFF', '#10B981', 'MINDSET', '#10b981', 'cinematic-pad', [4.0, 4.0, 4.5], ['Kỷ luật mỗi ngày tạo nên sự khác biệt lớn', 'Bắt đầu từ những việc nhỏ nhất hôm nay'], 'linear-gradient(135deg,#064e3b,#1e293b)', 1],

  // 8. Kỷ Niệm & Lãng Mạn (#46 - #50)
  ['Cặp Đôi Du Lịch Lãng Mạn', 'romance', 'HOT', '254.1K', '9:16', 'warm-gold', 'fade', 'ken-burns', 'snow-petals', 'karaoke', '#FFFFFF', '#FB7185', 'LOVE TRIP', '#f43f5e', 'romantic-piano', [4.5, 4.5, 5.0], ['Đi đâu không quan trọng, quan trọng là đi cùng nhau', 'Mãi lưu giữ thanh xuân ngọt ngào này'], 'linear-gradient(135deg,#881337,#f59e0b)', 1],
  ['Album Ảnh Kỷ Niệm Gia Đình', 'romance', 'MỚI', '138.7K', '16:9', 'pastel', 'fade', 'pan-right', 'glow-bloom', 'slide-up', '#FFFFFF', '#FDE047', 'FAMILY MEMORY', '#0ea5e9', 'romantic-piano', [4.5, 4.5, 5.0], ['Những khoảnh khắc yêu thương bên gia đình', 'Hạnh phúc đong đầy theo năm tháng'], 'linear-gradient(135deg,#1e3a5f,#d97706)', 0],
  ['Sinh Nhật Rực Rỡ Bùng Nổ', 'romance', 'TREND 2026', '162.3K', '9:16', 'vivid', 'zoom-in', 'zoom-out', 'countdown-321', 'pop', '#FDE047', '#F43F5E', 'HAPPY BIRTHDAY', '#f43f5e', 'upbeat-vlog', [3.0, 2.2, 2.6, 3.2], ['CHÚC MỪNG SINH NHẬT RỰC RỠ!', 'Tuổi mới thật nhiều niềm vui và thành công!'], 'linear-gradient(135deg,#be123c,#fbbf24)', 1],
  ['Wedding Highlight Điện Ảnh', 'romance', 'HOT', '207.9K', '16:9', 'warm-gold', 'fade', 'ken-burns', 'light-leaks', 'fade', '#FFFFFF', '#FDE047', 'WEDDING FILM', '#d97706', 'romantic-piano', [5.0, 5.0, 5.5], ['Ngày chung đôi đẹp như cổ tích', 'Mãi bên nhau trọn đời'], 'linear-gradient(135deg,#451a03,#fbbf24)', 0],
  ['Recap Năm Cũ Nhìn Lại Hành Trình', 'romance', 'TOP 1', '389.5K', '9:16', 'cinematic', 'zoom-in', 'ken-burns', 'film-frame', 'karaoke', '#FFFFFF', '#00D4C8', 'YEAR RECAP', '#00D4C8', 'cinematic-pad', [3.2, 2.6, 2.6, 3.6, 4.0], ['Cảm ơn một năm đầy trải nghiệm đáng nhớ', 'Chào đón hành trình mới rực rỡ hơn nữa!'], 'linear-gradient(135deg,#0c2d48,#f59e0b)', 1],
  // 9. Trend Trung / Cổ Trang & Siêu Viral CapCut VN 2026 (#51 - #56)
  ['Bất Nhiễm — Slow Velocity Cổ Trang', 'china-trend', 'TOP 1', '612.4K', '9:16', 'cinematic', 'fade', 'ken-burns', 'snow-petals', 'fade', '#FFFFFF', '#FDA4AF', 'BẤT NHIỄM', '#be123c', 'nature-flute', [3.2, 1.8, 1.4, 2.2, 3.6], ['Gió thổi hoa rơi giữa trời thu...', 'Một ánh nhìn lưu luyến ngàn năm'], 'linear-gradient(135deg,#3b0764,#be123c)', 0],
  ['Hồng Chiêu Nguyện — Đỏ Đen Viral', 'china-trend', 'HOT', '254.0K', '9:16', 'warm-gold', 'zoom-in', 'zoom-in', 'flash-white', 'pop', '#FDE047', '#F43F5E', 'HỒNG CHIÊU', '#dc2626', 'vinahouse-drop', [2.0, 0.9, 0.9, 1.2, 2.0, 2.8], ['ÁO ĐỎ ĐỘC BƯỚC...', 'TRONG GIÓ MÂY NGÀN NĂM!'], 'linear-gradient(135deg,#450a0a,#dc2626)', 1],
  ['PARANO VELOCITY — 4 Clips Smooth SlowMo', 'beat-sync', 'TOP 1', '2.0M', '9:16', 'cyber-teal', 'zoom-in', 'zoom-in', 'beat-shake', 'pop', '#FFFFFF', '#00D4C8', 'PARANO 4K', '#00D4C8', 'velocity-phonk', [1.8, 0.8, 0.8, 1.4, 0.8, 1.8, 2.6], ['4 CLIPS SMOOTH SLOWMO 4K', 'BẮT ĐÚNG NHỊP DROP!'], 'linear-gradient(135deg,#020617,#0ea5e9)', 2],
  ['MẪU BEAT CUỐN 6 ẢNH — Trend VN', 'beat-sync', 'HOT', '209.9K', '9:16', 'teal-orange', 'wipe', 'ken-burns', 'flash-white', 'karaoke', '#FFFFFF', '#F59E0B', 'BEAT 6 ẢNH', '#f59e0b', 'vinahouse-drop', [2.2, 1.1, 1.1, 1.1, 1.1, 2.4], ['Chạm nhẹ vào khoảnh khắc đẹp nhất', '6 ảnh biến hình cực cuốn!'], 'linear-gradient(135deg,#0f172a,#f59e0b)', 1],
  ['Yêu Em Hơn Mỗi Ngày — 1 Ảnh + Lyrics', 'romance', 'TOP 1', '514.2K', '9:16', 'pastel', 'fade', 'ken-burns', 'glow-bloom', 'karaoke', '#FFFFFF', '#FB7185', 'LYRICS TREND', '#f43f5e', 'romantic-piano', [4.5, 4.5, 5.0], ['Chỉ cần bên em mỗi ngày bình yên', 'Mọi giông bão ngoài kia đều hóa dịu dàng...'], 'linear-gradient(135deg,#4c0519,#fb7185)', 1],
  ['[9] Dù Cho Tận Thế — Nhịp Biến Hình', 'quote', 'TREND 2026', '194.6K', '9:16', 'noir', 'zoom-in', 'zoom-out', 'light-leaks', 'karaoke', '#FFFFFF', '#00D4C8', 'DÙ CHO TẬN THẾ', '#0f172a', 'deep-quote', [2.4, 1.2, 1.2, 1.2, 1.2, 1.2, 1.6, 2.2, 3.0], ['Dù cho tận thế vẫn yêu em...', 'Đoạn điệp khúc làm tan chảy triệu tim'], 'linear-gradient(135deg,#090d11,#0e7490)', 2],
];

function inferSpeedCurve(category: Exclude<TemplateCategory, 'all'>, effect: EffectPreset, idx: number): SpeedCurvePreset {
  if (effect === 'beat-shake' || effect === 'rgb-glitch') {
    return idx % 2 === 0 ? 'jump-cut' : 'flash-in';
  }
  if (category === 'beat-sync') return 'hero-time';
  if (category === 'china-trend') return 'bullet';
  if (category === 'cinematic') return idx % 2 === 0 ? 'montage' : 'bullet';
  if (category === 'promo') return 'flash-out';
  if (category === 'travel') return idx % 2 === 0 ? 'montage' : 'hero-time';
  return 'none';
}

export const BUILTIN_50_TEMPLATES: CapCutTemplate[] = SEEDS.map((s, idx) => {
  const cutPattern = s[15];
  const totalDur = Math.round(cutPattern.reduce((a, b) => a + b, 0) * 10) / 10;
  const musicInfo = MUSIC_META[s[14]];
  return {
    id: `tpl_${String(idx + 1).padStart(2, '0')}`,
    code: `#${String(idx + 1).padStart(2, '0')}`,
    name: s[0],
    category: s[1],
    tag: s[2],
    uses: s[3],
    aspectRatio: s[4],
    duration: totalDur,
    slotCount: cutPattern.length,
    filter: s[5],
    transition: s[6],
    motion: s[7],
    speedCurve: inferSpeedCurve(s[1], s[8], idx),
    effect: s[8],
    effectLabel: EFFECT_LABELS[s[8]],
    bpm: musicInfo.bpm,
    musicLabel: musicInfo.label,
    cutPattern,
    textAnimation: s[9],
    textColor: s[10],
    highlightColor: s[11],
    badgeText: s[12],
    badgeBg: s[13],
    bgm: s[14],
    captionLines: s[16],
    previewGradient: s[17],
    previewImage: SAMPLE_IMGS[s[18] % SAMPLE_IMGS.length],
    updatedAt: '2026-12-23',
  };
});

const CUSTOM_TPL_KEY = 'dakken_custom_templates_v1';

export function loadCustomTemplates(): CapCutTemplate[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TPL_KEY);
    if (raw) return JSON.parse(raw) as CapCutTemplate[];
  } catch {
    // ignore
  }
  return [];
}

export function saveCustomTemplate(tpl: CapCutTemplate): CapCutTemplate[] {
  const existing = loadCustomTemplates();
  const next = [tpl, ...existing.filter((t) => t.id !== tpl.id)];
  try {
    localStorage.setItem(CUSTOM_TPL_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export interface TrendingFeedResponse {
  lastUpdated: string;
  extraTemplates: CapCutTemplate[];
}

export async function fetchTrendingTemplateFeed(): Promise<TrendingFeedResponse> {
  try {
    const resp = await fetch(`/trending-templates.json?t=${Date.now()}`);
    if (resp.ok) {
      const data = (await resp.json()) as TrendingFeedResponse;
      return {
        lastUpdated: data.lastUpdated || new Date().toISOString().slice(0, 10),
        extraTemplates: Array.isArray(data.extraTemplates) ? data.extraTemplates : [],
      };
    }
  } catch {
    // offline fallback
  }
  return {
    lastUpdated: new Date().toISOString().slice(0, 10),
    extraTemplates: [],
  };
}
