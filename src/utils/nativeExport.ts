import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { StatusBar, Style } from '@capacitor/status-bar';

/**
 * Configure native Android/iOS status bar styling on app launch.
 * Safely no-ops on Web browsers.
 */
export async function initNativeMobileShell(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    if (Capacitor.getPlatform() === 'android') {
      await StatusBar.setBackgroundColor({ color: '#0b0d11' });
    }
  } catch {
    // StatusBar plugin unavailable in current environment
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Failed to encode file'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Unified file download/save helper for Web, Android, and iOS.
 * - On Android/iOS native apps: writes to Capacitor Cache & opens native Share/Save sheet.
 * - On Web browsers: triggers standard file download.
 */
export async function saveOrShareBlob(blob: Blob, filename: string, title?: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const base64Data = await blobToBase64(blob);
    const saved = await Filesystem.writeFile({
      path: filename,
      data: base64Data,
      directory: Directory.Cache,
    });
    await Share.share({
      title: title || filename,
      url: saved.uri,
      dialogTitle: `Lưu hoặc chia sẻ ${filename}`,
    });
    return;
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Unified UTF-8 text file saver (.srt, .dakken.json) for Web, Android, and iOS.
 */
export async function saveOrShareTextFile(
  content: string,
  filename: string,
  mimeType = 'text/plain;charset=utf-8'
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const saved = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: filename,
      url: saved.uri,
      dialogTitle: `Lưu hoặc chia sẻ ${filename}`,
    });
    return;
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
