import type {
  AspectRatio,
  FilterPreset,
  MotionPreset,
  TextAnimation,
  TransitionType,
} from '../types/editor';
import type { SynthPresetId } from './audioSynth';

export type TemplateCategory =
  | 'all'
  | 'travel'
  | 'beat-sync'
  | 'food'
  | 'vlog'
  | 'cinematic'
  | 'promo'
  | 'quote'
  | 'romance';

export interface CapCutTemplate {
  id: string;
  code: string; // #01..#50
  name: string;
  category: Exclude<TemplateCategory, 'all'>;
  tag: 'HOT' | 'MỚI' | 'TREND 2026' | 'TOP 1';
  uses: string;
  aspectRatio: AspectRatio;
  duration: number; // seconds
  filter: FilterPreset;
  transition: TransitionType;
  motion: MotionPreset;
  textAnimation: TextAnimation;
  textColor: string;
  highlightColor: string;
  badgeText: string;
  badgeBg: string;
  bgm: SynthPresetId;
  captionLines: string[];
  previewGradient: string;
  updatedAt: string;
}

export const TEMPLATE_CATEGORIES: { id: TemplateCategory; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'travel', label: 'Du lịch' },
  { id: 'beat-sync', label: 'Giật nhạc' },
  { id: 'food', label: 'Ẩm thực' },
  { id: 'vlog', label: 'Vlog' },
  { id: 'cinematic', label: 'Điện ảnh' },
  { id: 'promo', label: 'Bán hàng' },
  { id: 'quote', label: 'Quote' },
  { id: 'romance', label: 'Kỷ niệm' },
];

type RawTemplateSeed = [
  string, // name
  Exclude<TemplateCategory, 'all'>, // category
  CapCutTemplate['tag'],
  string, // uses
  AspectRatio,
  number, // duration
  FilterPreset,
  TransitionType,
  MotionPreset,
  TextAnimation,
  string, // textColor
  string, // highlightColor
  string, // badgeText
  string, // badgeBg
  SynthPresetId,
  string[], // captionLines
  string, // previewGradient
];

const SEEDS: RawTemplateSeed[] = [
  // 1. Du lịch & Flycam (8 mẫu: #01 - #08)
  ['Dakken Săn Mây Đại Ngàn 4K', 'travel', 'TOP 1', '342.8K', '9:16', 18, 'warm-gold', 'zoom-in', 'ken-burns', 'karaoke', '#FFFFFF', '#00D4C8', 'DU LỊCH DAKKEN', '#00D4C8', 'cinematic-pad', ['Săn mây bình minh giữa đại ngàn Dakken', 'Cảnh sắc triệu view không thể bỏ lỡ', 'Lưu lại lịch trình cho chuyến đi sắp tới!'], 'linear-gradient(135deg,#0f3a44,#d97706)'],
  ['Hoàng Hôn Giật Nhịp Flycam', 'travel', 'HOT', '219.4K', '9:16', 15, 'teal-orange', 'slide-left', 'zoom-in', 'pop', '#FDE047', '#F59E0B', 'FLYCAM 4K', '#F59E0B', 'upbeat-vlog', ['Hoàng hôn nhuộm vàng chân trời', 'Mỗi khung hình là một thước phim'], 'linear-gradient(135deg,#134e4a,#ea580c)'],
  ['Hành Trình Thanh Xuân Xuyên Việt', 'travel', 'TREND 2026', '185.1K', '16:9', 24, 'cinematic', 'fade', 'pan-right', 'karaoke', '#FFFFFF', '#F59E0B', 'XUYÊN VIỆT', '#0ea5e9', 'lofi-chill', ['Tuổi trẻ là những chuyến đi không hẹn trước', 'Đi để thấy Việt Nam đẹp đến nhường nào', 'Hành trình đáng nhớ nhất năm 2026'], 'linear-gradient(135deg,#0c2d48,#00b4d8)'],
  ['Check-in Triệu View 15 Giây', 'travel', 'HOT', '164.0K', '9:16', 15, 'vivid', 'wipe', 'zoom-out', 'pop', '#FFFFFF', '#10B981', 'CHECK-IN HOT', '#10B981', 'upbeat-vlog', ['Tọa độ sống ảo cực hot năm nay', 'Đứng góc nào cũng có ảnh đẹp!'], 'linear-gradient(135deg,#065f46,#06b6d4)'],
  ['Sương Sớm Cao Nguyên Mơ Màng', 'travel', 'MỚI', '98.5K', '9:16', 20, 'pastel', 'fade', 'ken-burns', 'slide-up', '#FFFFFF', '#38BDF8', 'CAO NGUYÊN', '#38BDF8', 'lofi-chill', ['Thức dậy giữa biển sương mù dịu nhẹ', 'Bình yên chỉ cần thế thôi...'], 'linear-gradient(135deg,#1e3a5f,#64748b)'],
  ['Biển Xanh Nắng Vàng Summer', 'travel', 'HOT', '142.3K', '9:16', 16, 'vivid', 'zoom-in', 'pan-left', 'karaoke', '#FFFFFF', '#00D4C8', 'SUMMER VIBE', '#00D4C8', 'upbeat-vlog', ['Biển xanh cát trắng nắng vàng rực rỡ', 'Xách ba lô lên và đi ngay thôi!'], 'linear-gradient(135deg,#0369a1,#14b8a6)'],
  ['Roadtrip Cung Đường Đèo Đẹp Nhất', 'travel', 'TREND 2026', '112.9K', '16:9', 22, 'teal-orange', 'slide-left', 'pan-right', 'typewriter', '#FDE047', '#F59E0B', 'ROADTRIP', '#f59e0b', 'cinematic-pad', ['Chinh phục cung đường đèo hùng vĩ', 'Gió đại ngàn thổi bay mọi âu lo'], 'linear-gradient(135deg,#1e293b,#b45309)'],
  ['Hồ Nước Trong Xanh Chill', 'travel', 'MỚI', '87.4K', '4:5', 18, 'cinematic', 'fade', 'zoom-in', 'fade', '#FFFFFF', '#00D4C8', 'NATURE CHILL', '#0d9488', 'lofi-chill', ['Mặt hồ phẳng lặng soi bóng mây trời', 'Trốn phố về với thiên nhiên'], 'linear-gradient(135deg,#064e3b,#0284c7)'],

  // 2. TikTok Giật Nhạc / Beat Sync (8 mẫu: #09 - #16)
  ['Velocity Slow-Mo Giật Nhạc 2026', 'beat-sync', 'TOP 1', '512.0K', '9:16', 14, 'cyber-teal', 'zoom-in', 'zoom-in', 'pop', '#FFFFFF', '#00D4C8', 'VELOCITY', '#00D4C8', 'upbeat-vlog', ['ĐỢI NHỊP BASS RƠI...', 'BÙNG NỔ BIẾN HÌNH!'], 'linear-gradient(135deg,#0f172a,#00d4c8)'],
  ['Zoom Beat Drop Cực Cuốn', 'beat-sync', 'HOT', '294.6K', '9:16', 12, 'vivid', 'zoom-in', 'zoom-out', 'pop', '#FDE047', '#F43F5E', 'BEAT DROP', '#f43f5e', 'upbeat-vlog', ['3... 2... 1...', 'CHÁY HẾT MÌNH!'], 'linear-gradient(135deg,#3f0d1c,#f43f5e)'],
  ['Flash White Chớp Nhịp TikTok', 'beat-sync', 'HOT', '238.1K', '9:16', 15, 'cinematic', 'wipe', 'zoom-in', 'pop', '#FFFFFF', '#F59E0B', 'FLASH BEAT', '#f59e0b', 'upbeat-vlog', ['Chuyển cảnh chớp trắng cực mượt', 'Bắt trọn từng nhịp trống'], 'linear-gradient(135deg,#1f2937,#f59e0b)'],
  ['Shake Bass Cực Mạnh Remix', 'beat-sync', 'TREND 2026', '198.7K', '9:16', 14, 'cyber-teal', 'slide-left', 'pan-right', 'karaoke', '#FFFFFF', '#38BDF8', 'REMIX HOT', '#0284c7', 'upbeat-vlog', ['Lên nhạc cực căng!', 'Càng xem càng cuốn!'], 'linear-gradient(135deg,#082f49,#00d4c8)'],
  ['3D Photo Swing Đảo Ảnh', 'beat-sync', 'HOT', '276.4K', '9:16', 16, 'vivid', 'zoom-in', 'ken-burns', 'pop', '#FFFFFF', '#00D4C8', '3D SWING', '#00D4C8', 'upbeat-vlog', ['Hiệu ứng ảnh 3D nổi khối cực chất', 'Biến ảnh thường thành video triệu view'], 'linear-gradient(135deg,#0f2942,#10b981)'],
  ['Speed Ramp Biến Hình Outfit', 'beat-sync', 'MỚI', '154.2K', '9:16', 12, 'teal-orange', 'wipe', 'zoom-in', 'pop', '#FFFFFF', '#F59E0B', 'TRANSITION', '#f59e0b', 'upbeat-vlog', ['Trước khi lên đồ...', 'Và đây là kết quả!'], 'linear-gradient(135deg,#1c1917,#ea580c)'],
  ['Countdown 3-2-1 Bùng Nổ', 'beat-sync', 'TREND 2026', '131.5K', '9:16', 13, 'vivid', 'zoom-in', 'zoom-out', 'pop', '#FDE047', '#00D4C8', 'COUNTDOWN', '#00D4C8', 'upbeat-vlog', ['Sẵn sàng chưa? 3 - 2 - 1!', 'Khoảnh khắc đỉnh cao!'], 'linear-gradient(135deg,#0b132b,#38bdf8)'],
  ['Chuyển Cảnh Lướt Ngang Pro', 'beat-sync', 'MỚI', '109.8K', '9:16', 15, 'cinematic', 'slide-left', 'pan-left', 'karaoke', '#FFFFFF', '#10B981', 'SMOOTH CUT', '#10b981', 'upbeat-vlog', ['Lướt mượt từng khung hình', 'Phong cách dựng CapCut Pro'], 'linear-gradient(135deg,#064e3b,#0f172a)'],

  // 3. Review Ẩm Thực & Quán Xá (6 mẫu: #17 - #22)
  ['Food Tour 60 Giây Ăn Sập Phố', 'food', 'TOP 1', '268.3K', '9:16', 18, 'warm-gold', 'slide-left', 'zoom-in', 'karaoke', '#FFFFFF', '#F59E0B', 'FOOD TOUR', '#f59e0b', 'upbeat-vlog', ['Hôm nay ăn gì ngon nhất khu này?', 'Món này thực sự đỉnh của chóp!', 'Lưu ngay địa chỉ cuối tuần đi ăn!'], 'linear-gradient(135deg,#78350f,#f59e0b)'],
  ['Cận Cảnh Đặc Sản Tây Nguyên', 'food', 'HOT', '172.9K', '9:16', 16, 'vivid', 'zoom-in', 'ken-burns', 'karaoke', '#FDE047', '#F43F5E', 'ĐẶC SẢN', '#f43f5e', 'lofi-chill', ['Hương vị đậm đà khó cưỡng', 'Đặc sản bản địa chuẩn vị 10/10'], 'linear-gradient(135deg,#7c2d12,#fb923c)'],
  ['Top 5 Món Phải Thử Khi Đi Du Lịch', 'food', 'TREND 2026', '149.1K', '9:16', 20, 'warm-gold', 'wipe', 'pan-right', 'pop', '#FFFFFF', '#F59E0B', 'TOP 5 NGON', '#f59e0b', 'upbeat-vlog', ['Top món ngon nhất định phải thử!', 'Món số 1 khiến ai cũng mê mẩn'], 'linear-gradient(135deg,#451a03,#d97706)'],
  ['Quán Cà Phê View Săn Mây Chill', 'food', 'MỚI', '118.4K', '4:5', 18, 'vintage', 'fade', 'ken-burns', 'slide-up', '#FFFFFF', '#FDE047', 'COFFEE CHILL', '#b45309', 'lofi-chill', ['Một ly cà phê nóng giữa sáng sớm', 'Góc quán chill hết nước chấm'], 'linear-gradient(135deg,#292524,#92400e)'],
  ['Review Quán Ngon Chân Thực', 'food', 'HOT', '134.0K', '9:16', 16, 'vivid', 'slide-left', 'zoom-in', 'karaoke', '#FFFFFF', '#00D4C8', 'REVIEW THẬT', '#00D4C8', 'upbeat-vlog', ['Đánh giá công tâm không quảng cáo', 'Giá hợp lý, chất lượng tuyệt vời!'], 'linear-gradient(135deg,#0f3d3e,#f59e0b)'],
  ['Ẩm Thực Chợ Đêm Lung Linh', 'food', 'MỚI', '96.2K', '9:16', 15, 'teal-orange', 'zoom-in', 'pan-left', 'karaoke', '#FDE047', '#00D4C8', 'CHỢ ĐÊM', '#0ea5e9', 'upbeat-vlog', ['Lạc vào thiên đường ăn vặt chợ đêm', 'Cầm 100K ăn no căng bụng!'], 'linear-gradient(135deg,#1e1b4b,#ea580c)'],

  // 4. Vlog & Đời Sống (6 mẫu: #23 - #28)
  ['Một Ngày Của Mình (Daily Vlog)', 'vlog', 'HOT', '224.5K', '9:16', 20, 'pastel', 'fade', 'ken-burns', 'karaoke', '#FFFFFF', '#00D4C8', 'DAILY VLOG', '#00D4C8', 'lofi-chill', ['Chào buổi sáng năng lượng tích cực!', 'Cùng xem hôm nay mình làm những gì nhé', 'Kết thúc một ngày thật trọn vẹn'], 'linear-gradient(135deg,#1e3a5f,#38bdf8)'],
  ['Aesthetic Pastel Phong Cách Hàn', 'vlog', 'TREND 2026', '193.2K', '9:16', 18, 'pastel', 'fade', 'zoom-out', 'slide-up', '#FFFFFF', '#FDE047', 'AESTHETIC', '#38bdf8', 'lofi-chill', ['Nhẹ nhàng và tinh tế từng khoảnh khắc', 'Lưu giữ ngày bình yên'], 'linear-gradient(135deg,#334155,#94a3b8)'],
  ['Nhật Ký Cuối Tuần Nạp Năng Lượng', 'vlog', 'MỚI', '104.8K', '16:9', 22, 'warm-gold', 'fade', 'pan-right', 'karaoke', '#FFFFFF', '#F59E0B', 'WEEKEND', '#f59e0b', 'lofi-chill', ['Cuối tuần gác lại deadline', 'Tận hưởng những điều giản dị quanh ta'], 'linear-gradient(135deg,#1e293b,#d97706)'],
  ['Morning Routine Tích Cực', 'vlog', 'HOT', '129.6K', '9:16', 15, 'vivid', 'slide-left', 'zoom-in', 'typewriter', '#FFFFFF', '#10B981', 'MORNING', '#10b981', 'upbeat-vlog', ['6:00 AM — Bắt đầu ngày mới tràn đầy năng lượng', 'Tập thể dục, cà phê và lên kế hoạch'], 'linear-gradient(135deg,#065f46,#34d399)'],
  ['Góc Làm Việc & Học Tập Chill', 'vlog', 'MỚI', '88.1K', '16:9', 18, 'cinematic', 'fade', 'ken-burns', 'fade', '#FFFFFF', '#00D4C8', 'STUDY WITH ME', '#0284c7', 'lofi-chill', ['Tập trung tối đa cùng nhạc Lo-Fi dịu nhẹ', 'Từng bước hoàn thành mục tiêu mỗi ngày'], 'linear-gradient(135deg,#0f172a,#0284c7)'],
  ['Kể Chuyện Cuộc Sống Tự Nhiên', 'vlog', 'TREND 2026', '141.7K', '9:16', 20, 'warm-gold', 'fade', 'zoom-in', 'karaoke', '#FFFFFF', '#00D4C8', 'STORYTIME', '#00D4C8', 'lofi-chill', ['Hôm nay mình có một câu chuyện thú vị kể bạn nghe...', 'Và bài học rút ra thật bất ngờ!'], 'linear-gradient(135deg,#1f2937,#0d9488)'],

  // 5. Cinematic Điện Ảnh (6 mẫu: #29 - #34)
  ['Khung Phim 2.39:1 Hollywood', 'cinematic', 'TOP 1', '310.4K', '16:9', 22, 'cinematic', 'fade', 'ken-burns', 'fade', '#FDE047', '#F59E0B', 'CINEMA 4K', '#f59e0b', 'cinematic-pad', ['MỘT THƯỚC PHIM ĐIỆN ẢNH ĐÍCH THỰC', 'Ánh sáng, cảm xúc và câu chuyện hòa quyện'], 'linear-gradient(135deg,#090d16,#b45309)'],
  ['Teal & Orange Blockbuster', 'cinematic', 'HOT', '245.9K', '16:9', 20, 'teal-orange', 'zoom-in', 'pan-right', 'slide-up', '#FFFFFF', '#00D4C8', 'BLOCKBUSTER', '#00D4C8', 'cinematic-pad', ['Tông màu điện ảnh Hollywood kinh điển', 'Nổi bật mọi khung cảnh hùng vĩ'], 'linear-gradient(135deg,#0f766e,#c2410c)'],
  ['Noir Đen Trắng Nghệ Thuật', 'cinematic', 'MỚI', '92.7K', '16:9', 18, 'noir', 'fade', 'zoom-out', 'typewriter', '#FFFFFF', '#E2E8F0', 'NOIR FILM', '#475569', 'cinematic-pad', ['Vẻ đẹp vượt thời gian trong từng khung hình đen trắng', 'Tối giản nhưng đầy chiều sâu'], 'linear-gradient(135deg,#09090b,#52525b)'],
  ['Hoài Cổ Phim Nhựa Kodak 1998', 'cinematic', 'TREND 2026', '178.3K', '4:5', 18, 'vintage', 'fade', 'ken-burns', 'fade', '#FDE047', '#F59E0B', 'KODAK 1998', '#b45309', 'lofi-chill', ['Màu phim cổ điển đầy hoài niệm', 'Lưu giữ ký ức theo năm tháng'], 'linear-gradient(135deg,#451a03,#78716c)'],
  ['Ánh Nắng Xuyên Rừng Tài Liệu 4K', 'cinematic', 'MỚI', '115.6K', '16:9', 24, 'cinematic', 'fade', 'pan-left', 'karaoke', '#FFFFFF', '#10B981', 'DOCUMENTARY', '#10b981', 'cinematic-pad', ['Khám phá vẻ đẹp hoang sơ của thiên nhiên', 'Từng tia nắng chiếu rọi qua tán rừng'], 'linear-gradient(135deg,#052e16,#0d9488)'],
  ['Trailer Phim Hành Động Kịch Tính', 'cinematic', 'HOT', '203.8K', '16:9', 16, 'cyber-teal', 'wipe', 'zoom-in', 'pop', '#FFFFFF', '#F43F5E', 'OFFICIAL TRAILER', '#f43f5e', 'cinematic-pad', ['SẮP RA MẮT...', 'HÀNH TRÌNH KHÔNG THỂ BỎ LỠ!'], 'linear-gradient(135deg,#090d16,#be123c)'],

  // 6. Bán Hàng / Quảng Cáo Viral (6 mẫu: #35 - #40)
  ['Chốt Đơn Thần Tốc 15 Giây', 'promo', 'TOP 1', '289.0K', '9:16', 15, 'vivid', 'zoom-in', 'zoom-in', 'pop', '#FDE047', '#F43F5E', 'GIẢM SỐC 50%', '#f43f5e', 'upbeat-vlog', ['DEAL HỜI HÔM NAY KHÔNG THỂ BỎ QUA!', 'Nhấn giỏ hàng ngay kẻo hết ưu đãi!'], 'linear-gradient(135deg,#881337,#f59e0b)'],
  ['Giới Thiệu Tour Du Lịch Trọn Gói', 'promo', 'HOT', '196.4K', '9:16', 20, 'warm-gold', 'slide-left', 'ken-burns', 'karaoke', '#FFFFFF', '#00D4C8', 'TOUR DAKKEN', '#00D4C8', 'upbeat-vlog', ['Tour nghỉ dưỡng trọn gói giá siêu hời', 'Xe đưa đón, khách sạn 4 sao & ăn uống A–Z', 'Inbox ngay để giữ suất đẹp!'], 'linear-gradient(135deg,#0f4c5c,#00d4c8)'],
  ['Flash Sale Bùng Nổ Doanh Số', 'promo', 'TREND 2026', '167.2K', '9:16', 14, 'vivid', 'wipe', 'zoom-out', 'pop', '#FFFFFF', '#F59E0B', 'FLASH SALE', '#f59e0b', 'upbeat-vlog', ['CHỈ DUY NHẤT HÔM NAY!', 'Ưu đãi cực khủng số lượng có hạn'], 'linear-gradient(135deg,#7c2d12,#ef4444)'],
  ['Before / After Lột Xác Ấn Tượng', 'promo', 'HOT', '211.5K', '9:16', 15, 'teal-orange', 'wipe', 'zoom-in', 'pop', '#FFFFFF', '#10B981', 'BEFORE / AFTER', '#10b981', 'upbeat-vlog', ['Trước khi sử dụng...', 'Và sự thay đổi ngoạn mục sau đó!'], 'linear-gradient(135deg,#064e3b,#0ea5e9)'],
  ['Unbox Sản Phẩm Cao Cấp Studio', 'promo', 'MỚI', '124.8K', '4:5', 16, 'cinematic', 'fade', 'ken-burns', 'slide-up', '#FFFFFF', '#00D4C8', 'PREMIUM UNBOX', '#0f172a', 'lofi-chill', ['Đập hộp siêu phẩm hot nhất tháng', 'Thiết kế tinh xảo đến từng chi tiết'], 'linear-gradient(135deg,#111827,#0891b2)'],
  ['Review KOC Chuyên Nghiệp Bán Hàng', 'promo', 'HOT', '182.9K', '9:16', 18, 'vivid', 'slide-left', 'zoom-in', 'karaoke', '#FFFFFF', '#F59E0B', 'KOC PICK', '#f59e0b', 'upbeat-vlog', ['3 lý do bạn nên sở hữu ngay hôm nay', 'Trải nghiệm thực tế cực kỳ đáng tiền!'], 'linear-gradient(135deg,#1e3a8a,#f59e0b)'],

  // 7. Kể Chuyện / Podcast / Quote (5 mẫu: #41 - #45)
  ['Quote Sâu Lắng Đêm Khuya', 'quote', 'HOT', '231.0K', '9:16', 18, 'noir', 'fade', 'ken-burns', 'typewriter', '#FFFFFF', '#00D4C8', 'DEEP QUOTE', '#1e293b', 'lofi-chill', ['Đôi khi bình yên là biết dừng lại đúng lúc...', 'Để lắng nghe chính trái tim mình.'], 'linear-gradient(135deg,#090d11,#334155)'],
  ['Podcast Đối Thoại 2 Nhân Vật', 'quote', 'TREND 2026', '159.4K', '16:9', 22, 'cinematic', 'fade', 'zoom-in', 'karaoke', '#FFFFFF', '#F59E0B', 'PODCAST AI', '#f59e0b', 'lofi-chill', ['Góc nhìn đa chiều từ hai nhân vật', 'Câu chuyện truyền cảm hứng mỗi ngày'], 'linear-gradient(135deg,#1e293b,#b45309)'],
  ['Phụ Đề Karaoke Viral TikTok', 'quote', 'TOP 1', '328.6K', '9:16', 16, 'teal-orange', 'zoom-in', 'zoom-in', 'karaoke', '#FFFFFF', '#00D4C8', 'KARAOKE SUB', '#00D4C8', 'upbeat-vlog', ['Chữ nổi bật theo từng nhịp nói', 'Giữ chân người xem đến giây cuối cùng!'], 'linear-gradient(135deg,#0f3d3e,#00d4c8)'],
  ['Tâm Sự Chiều Mưa Hoài Niệm', 'quote', 'MỚI', '114.2K', '9:16', 20, 'vintage', 'fade', 'pan-left', 'fade', '#FDE047', '#F59E0B', 'RADIO ĐÊM', '#78350f', 'lofi-chill', ['Ngoài trời đang mưa nhẹ...', 'Gửi bạn vài dòng ấm áp cho buổi tối an yên'], 'linear-gradient(135deg,#1c1917,#57534e)'],
  ['Bài Học Thành Công 30 Giây', 'quote', 'HOT', '175.8K', '9:16', 18, 'cinematic', 'slide-left', 'zoom-in', 'karaoke', '#FFFFFF', '#10B981', 'MINDSET', '#10b981', 'cinematic-pad', ['Kỷ luật mỗi ngày tạo nên sự khác biệt lớn', 'Bắt đầu từ những việc nhỏ nhất hôm nay'], 'linear-gradient(135deg,#064e3b,#1e293b)'],

  // 8. Kỷ Niệm & Lãng Mạn (5 mẫu: #46 - #50)
  ['Cặp Đôi Du Lịch Lãng Mạn', 'romance', 'HOT', '254.1K', '9:16', 20, 'warm-gold', 'fade', 'ken-burns', 'karaoke', '#FFFFFF', '#FB7185', 'LOVE TRIP', '#f43f5e', 'lofi-chill', ['Đi đâu không quan trọng, quan trọng là đi cùng nhau', 'Mãi lưu giữ thanh xuân ngọt ngào này'], 'linear-gradient(135deg,#881337,#f59e0b)'],
  ['Album Ảnh Kỷ Niệm Gia Đình', 'romance', 'MỚI', '138.7K', '16:9', 22, 'pastel', 'fade', 'pan-right', 'slide-up', '#FFFFFF', '#FDE047', 'FAMILY MEMORY', '#0ea5e9', 'lofi-chill', ['Những khoảnh khắc yêu thương bên gia đình', 'Hạnh phúc đong đầy theo năm tháng'], 'linear-gradient(135deg,#1e3a5f,#d97706)'],
  ['Sinh Nhật Rực Rỡ Bùng Nổ', 'romance', 'TREND 2026', '162.3K', '9:16', 15, 'vivid', 'zoom-in', 'zoom-out', 'pop', '#FDE047', '#F43F5E', 'HAPPY BIRTHDAY', '#f43f5e', 'upbeat-vlog', ['CHÚC MỪNG SINH NHẬT RỰC RỠ!', 'Tuổi mới thật nhiều niềm vui và thành công!'], 'linear-gradient(135deg,#be123c,#fbbf24)'],
  ['Wedding Highlight Điện Ảnh', 'romance', 'HOT', '207.9K', '16:9', 24, 'warm-gold', 'fade', 'ken-burns', 'fade', '#FFFFFF', '#FDE047', 'WEDDING FILM', '#d97706', 'cinematic-pad', ['Ngày chung đôi đẹp như cổ tích', 'Mãi bên nhau trọn đời'], 'linear-gradient(135deg,#451a03,#fbbf24)'],
  ['Recap Năm Cũ Nhìn Lại Hành Trình', 'romance', 'TOP 1', '389.5K', '9:16', 20, 'cinematic', 'zoom-in', 'ken-burns', 'karaoke', '#FFFFFF', '#00D4C8', 'YEAR RECAP', '#00D4C8', 'cinematic-pad', ['Cảm ơn một năm đầy trải nghiệm đáng nhớ', 'Chào đón hành trình mới rực rỡ hơn nữa!'], 'linear-gradient(135deg,#0c2d48,#f59e0b)'],
];

export const BUILTIN_50_TEMPLATES: CapCutTemplate[] = SEEDS.map((s, idx) => ({
  id: `tpl_${String(idx + 1).padStart(2, '0')}`,
  code: `#${String(idx + 1).padStart(2, '0')}`,
  name: s[0],
  category: s[1],
  tag: s[2],
  uses: s[3],
  aspectRatio: s[4],
  duration: s[5],
  filter: s[6],
  transition: s[7],
  motion: s[8],
  textAnimation: s[9],
  textColor: s[10],
  highlightColor: s[11],
  badgeText: s[12],
  badgeBg: s[13],
  bgm: s[14],
  captionLines: s[15],
  previewGradient: s[16],
  updatedAt: '2026-12-22',
}));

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
