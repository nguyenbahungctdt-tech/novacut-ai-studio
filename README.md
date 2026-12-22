# Dakken AI Studio — Du Lịch Dakken (`dulichdakken.vercel.app`)

**Dakken AI Studio** là ứng dụng chỉnh sửa & tạo video AI trực tuyến chuyên nghiệp theo phong cách **CapCut Desktop**, hỗ trợ tạo **Video AI dài từ 2–5 phút (120–300 giây)** với hệ thống tự động phân cảnh điện ảnh, phụ đề Karaoke, đọc văn bản AI (TTS), thu âm lồng tiếng, dịch video đa ngôn ngữ và xuất video trực tiếp trên trình duyệt.

## Triển khai lên `dulichdakken.vercel.app` (1 cú nhấp)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fnguyenbahungctdt-tech%2Fnovacut-ai-studio&project-name=dulichdakken&repository-name=dulichdakken)

Hoặc triển khai bằng Vercel CLI:

```bash
npm install
npx vercel --prod --name dulichdakken
```

## Tính năng nổi bật

- **Tạo Video AI dài 2–5 phút (120–300 giây)**:
  - Hỗ trợ tùy chọn nhanh **1 phút, 2 phút, 3 phút, 4 phút, 5 phút** hoặc thanh trượt tùy chỉnh từ `15s` đến `300s`.
  - Tự động chia kịch bản thành **6–15 phân cảnh điện ảnh** với góc máy đa dạng (Zoom In/Out, Pan, Orbit, Handheld), hiệu ứng chuyển cảnh mượt, tùy chọn xen kẽ ảnh từ Thư viện, tự động gắn phụ đề Karaoke, giọng đọc lồng tiếng AI (TTS) và nhạc nền lặp liền mạch xuyên suốt 2–5 phút.
- **Timeline đa lớp chuẩn CapCut**:
  - 5 track độc lập: Phụ đề (`T`), Ảnh & PiP (`PiP`), Video chính (`V1`), Lồng tiếng (`MIC`), Nhạc nền (`BGM`).
  - Hút khớp từ tính (Snap), nút **Vừa khung** cho video dài tới 5 phút, cắt tỉa 2 đầu, tách clip (`S`), nhân bản (`Ctrl+D`), hoàn tác/làm lại (`Ctrl+Z`/`Ctrl+Y`).
- **Đọc văn bản AI (TTS) & Thu âm Lồng tiếng trực tiếp**:
  - Hỗ trợ 8 ngôn ngữ (Tiếng Việt, Anh, Nhật, Hàn, Trung, Pháp, Tây Ban Nha, Thái), chỉnh tốc độ/cao độ giọng và thu âm Micro đồng bộ theo video.
- **Chữ, Phụ đề tự động (Auto-Sub) & Nhập/Xuất `.SRT`**:
  - Phụ đề Karaoke nổi bật từng từ, tự động chia kịch bản, nói qua Micro tạo phụ đề, nhập/xuất tệp `.SRT`/`.VTT`.
- **Dịch Video & Lồng tiếng tự động (AI Translate + Auto-Dub)**:
  - Dịch toàn bộ phụ đề sang 8 ngôn ngữ trong 1 cú nhấp, tùy chọn phụ đề song ngữ và tự động tạo giọng đọc bản dịch.
- **Ảnh phủ (PiP), Nhãn dán, Bộ lọc màu & Xuất Video `.webm`**:
  - 9 bộ lọc màu điện ảnh, chỉnh sáng/tương phản/bão hòa/mờ/tối góc, hiệu ứng Ken Burns, xuất video WebM (720p/1080p, 24/30/60fps) kèm trộn toàn bộ âm thanh đa track.

## Chạy cục bộ

```bash
npm install
npm run dev
```

Build production:

```bash
npm run build
```
