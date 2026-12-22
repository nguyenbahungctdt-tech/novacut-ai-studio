# Dakken AI Studio — Web, Android & iOS (`dulichdakken.vercel.app`)

**Dakken AI Studio** là ứng dụng chỉnh sửa & tạo video AI chuyên nghiệp theo phong cách **CapCut** với **một mã nguồn duy nhất đồng nhất 100%** về giao diện, bố cục, màu sắc và toàn bộ công cụ trên cả **Web (`dulichdakken.vercel.app`)**, **Android (`.apk`)** và **iOS (`.ipa`)** thông qua **Capacitor + GitHub Actions**.

## 1. Triển khai Web lên `dulichdakken.vercel.app` (1 cú nhấp)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fnguyenbahungctdt-tech%2Fnovacut-ai-studio&project-name=dulichdakken&repository-name=dulichdakken)

## 2. Tải & Cài đặt App Android (`.apk`) và iOS (`.ipa`) tự động build trên GitHub

Mỗi khi có commit mới hoặc khi bạn bấm **Run workflow** trong tab **Actions → Build Android APK & iOS IPA (Dakken AI Studio)** trên GitHub:

1. **Android (`DakkenAI-Android.apk`)**:
   - Build tự động bằng Gradle trên `ubuntu-latest` (Java 21 + Android SDK).
   - Tải từ mục **Actions → Artifacts (`DakkenAI-Android-APK`)** hoặc trang **Releases (`latest-mobile`)**.
   - Mở file `.apk` trên điện thoại Android → cho phép cài đặt ứng dụng ngoài CH Play → cài đặt và dùng ngay.
2. **iOS (`DakkenAI-iOS-unsigned.ipa`)**:
   - Build tự động bằng Xcode + Swift Package Manager trên `macos-latest`.
   - Tải từ mục **Actions → Artifacts (`DakkenAI-iOS-IPA`)** hoặc trang **Releases (`latest-mobile`)**.
   - Cài vào iPhone/iPad bằng **Sideloadly**, **AltStore**, **SideStore**, hoặc **TrollStore** (hoặc ký trực tiếp bằng Apple Developer Certificate để đưa lên TestFlight/App Store).
3. **Cài nhanh dạng PWA (không cần cáp/máy tính)**:
   - Mở `https://dulichdakken.vercel.app` trên Safari (iOS) hoặc Chrome (Android) → chọn **Chia sẻ → Thêm vào Màn hình chính (Add to Home Screen)**.

## 3. Tính năng đồng nhất trên Web, Android & iOS

- **Tạo Video AI dài 2–5 phút (120–300 giây)**: Chọn nhanh 1–5 phút, tự động phân 6–15 phân cảnh điện ảnh, góc máy đa dạng, phụ đề Karaoke, giọng đọc thuyết minh AI (TTS) và nhạc nền lặp xuyên suốt.
- **Timeline đa lớp chuẩn CapCut (5 track)**: Phụ đề (`T`), Ảnh & PiP (`PiP`), Video chính (`V1`), Lồng tiếng (`MIC`), Nhạc nền (`BGM`), hỗ trợ chạm/kéo mượt trên điện thoại.
- **Đọc văn bản AI (TTS) & Thu âm Lồng tiếng trực tiếp**: 8 ngôn ngữ + thu âm Micro đồng bộ phát video.
- **Chữ, Phụ đề tự động (Auto-Sub) & Nhập/Xuất `.SRT`**.
- **Dịch Video & Lồng tiếng tự động (AI Translate + Auto-Dub)**.
- **Ảnh phủ (PiP), Nhãn dán, 9 Bộ lọc màu điện ảnh & Xuất Video `.webm`** (tự động mở bảng Chia sẻ/Lưu tệp gốc trên Android & iOS thông qua `@capacitor/filesystem` + `@capacitor/share`).

## 4. Lệnh phát triển & đồng bộ Mobile cục bộ

```bash
npm install
npm run dev          # Chạy bản Web
npm run cap:sync     # Build & đồng bộ cả Android và iOS
```
