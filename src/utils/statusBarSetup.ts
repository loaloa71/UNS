import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

/**
 * Configures native Android/iOS StatusBar via Capacitor so app chrome
 * never overlaps the clock, battery icons, or notch area.
 */
export async function configureNativeStatusBar(darkMode: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({
      color: darkMode ? '#0b141a' : '#0D4F3C',
    });
  } catch {
    // Gracefully ignore on unsupported platforms or webviews
  }
}
