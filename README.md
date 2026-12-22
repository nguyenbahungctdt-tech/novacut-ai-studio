# NovaCut AI Studio — Trình chỉnh sửa Video & AI Studio trên Web

**NovaCut AI Studio** là ứng dụng chỉnh sửa video trực tuyến chuyên nghiệp theo phong cách **CapCut Desktop**, chạy mượt mà trực tiếp trên trình duyệt với đầy đủ tính năng dựng phim đa lớp, tạo video AI, đọc văn bản (TTS), thu âm lồng tiếng, tạo phụ đề tự động và dịch video đa ngôn ngữ.

## Tính năng nổi bật

- **Dựng phim Timeline đa lớp chuẩn CapCut**:
  - 5 track độc lập: Phụ đề/Chữ (`T`), Ảnh phủ & Nhãn (`PiP`), Video chính (`V1`), Lồng tiếng/TTS (`MIC`), Nhạc nền (`BGM`).
  - Kéo thả di chuyển clip có hút khớp từ tính (Magnetic Snap), cắt tỉa đầu/cuối (Trim), tách clip tại con trỏ (`S`), nhân bản (`Ctrl+D`), hoàn tác/làm lại (`Ctrl+Z` / `Ctrl+Y`).
  - Hỗ trợ đầy đủ tỷ lệ khung hình: `16:9` (YouTube), `9:16` (TikTok/Reels), `1:1` (Vuông), `4:5` (Feed) kèm khung an toàn (Safe Zone).
- **Tạo Video AI (Text-to-Video & Image-to-Video)**:
  - Nhập mô tả hoặc chọn ảnh gốc, tùy chỉnh phong cách (Điện ảnh, Cyber Neon, Hoàng hôn Anime, Thiên nhiên 4K, Quảng cáo SP, Mơ màng AI) và chuyển động camera (Zoom In/Out, Pan, Orbit, Handheld).
  - Xuất trực tiếp tệp video `.webm` và tự động chèn vào Timeline ngay lập tức mà không cần cấu hình phức tạp.
- **Đọc văn bản AI (Text-to-Speech) & Thu âm Lồng tiếng trực tiếp**:
  - Hỗ trợ đa ngôn ngữ (Tiếng Việt, Anh, Nhật, Hàn, Trung, Pháp, Tây Ban Nha, Thái), chỉnh tốc độ và cao độ giọng.
  - Thu âm lồng tiếng qua Micro đồng bộ thời gian thực với video đang phát, hiển thị sóng âm (Waveform) trực quan.
- **Chữ, Phụ đề tự động (Auto-Sub) & Nhập/Xuất `.SRT`**:
  - Phụ đề Karaoke tô sáng từng từ kiểu CapCut, Tiêu đề Pop, Typewriter, phụ đề phim vàng điện ảnh.
  - Tự động chia kịch bản thành các dòng phụ đề đúng nhịp, nhận diện giọng nói trực tiếp qua Micro, hỗ trợ nhập/xuất tệp `.SRT`/`.VTT`.
- **Dịch Video & Lồng tiếng tự động (AI Video Translate + Auto-Dub)**:
  - Dịch toàn bộ phụ đề trên Timeline sang 8 ngôn ngữ chỉ với 1 cú nhấp.
  - Tùy chọn hiển thị phụ đề song ngữ (Gốc + Dịch) và tự động tạo giọng đọc lồng tiếng cho bản dịch.
- **Thêm Ảnh phủ (PiP), Nhãn kêu gọi, Bộ lọc màu & Kho Nhạc nền**:
  - Chèn ảnh PNG/JPG, logo, nhãn dán, kéo di chuyển trực tiếp trên màn hình xem trước.
  - 9 bộ lọc màu điện ảnh (Cinematic, Teal & Orange, Vintage, Noir, Vivid...) + thanh trượt chỉnh sáng/tương phản/bão hòa/mờ/tối góc + hiệu ứng chuyển cảnh (Crossfade, Slide, Zoom, Wipe) & Ken Burns.
  - Kho nhạc nền & hiệu ứng âm thanh (SFX) tổng hợp sẵn không bản quyền.
- **Xuất Video thực tế (WebM HD/Full HD) & Lưu dự án JSON**:
  - Render khung hình Canvas kết hợp trộn âm thanh đa track bằng Web Audio API + MediaRecorder, tải xuống trực tiếp tệp `.webm` và `.srt`.
- **Tùy chọn nâng cấp AI Cloud**:
  - Hoạt động ngay không cần API key, đồng thời cho phép nhập khóa **Google Gemini**, **OpenAI**, **ElevenLabs**, **Runway** trong mục **Cài đặt AI** (lưu cục bộ trên trình duyệt).

## Chạy dự án cục bộ

```bash
npm install
npm run dev
```

Build bản production:

```bash
npm run build
```
