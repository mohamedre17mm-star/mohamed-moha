import { useEffect, useState } from 'react';
import { trackAppInstall } from '../utils/appAnalytics';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type BrowserKind =
  | 'chrome'
  | 'samsung'
  | 'edge'
  | 'firefox'
  | 'safari'
  | 'other';

export interface PWAInstallState {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isInAppBrowser: boolean;
  inAppName: string;
  browserKind: BrowserKind;
  isPreviewHost: boolean;
  install: () => Promise<boolean>;
}

function detectEnvironment() {
  if (typeof window === 'undefined') {
    return {
      isIOS: false,
      isAndroid: false,
      isInAppBrowser: false,
      inAppName: '',
      browserKind: 'other' as BrowserKind,
      isPreviewHost: false,
    };
  }

  const ua = window.navigator.userAgent || '';
  const uaLower = ua.toLowerCase();

  const isIOS =
    /iphone|ipad|ipod/.test(uaLower) ||
    (window.navigator.platform === 'MacIntel' &&
      window.navigator.maxTouchPoints > 1);
  const isAndroid = /android/.test(uaLower);

  let inAppName = '';
  if (/fban|fbav|fb_iab|fb4a/.test(uaLower)) inAppName = 'Facebook';
  else if (/instagram/.test(uaLower)) inAppName = 'Instagram';
  else if (/whatsapp/.test(uaLower)) inAppName = 'WhatsApp';
  else if (/telegram|tgandroid|tgios/.test(uaLower)) inAppName = 'Telegram';
  else if (/tiktok|bytedance|musical_ly/.test(uaLower)) inAppName = 'TikTok';
  else if (/snapchat/.test(uaLower)) inAppName = 'Snapchat';
  else if (/messenger/.test(uaLower)) inAppName = 'Messenger';
  else if (/; wv\)|\bwv\b/.test(uaLower)) inAppName = 'WebView';

  const isInAppBrowser = inAppName.length > 0;

  let browserKind: BrowserKind = 'other';
  if (/samsungbrowser/.test(uaLower)) browserKind = 'samsung';
  else if (/edga|edgios|edg\//.test(uaLower)) browserKind = 'edge';
  else if (/firefox|fxios/.test(uaLower)) browserKind = 'firefox';
  else if (/crios|chrome\//.test(uaLower)) browserKind = 'chrome';
  else if (/safari\//.test(uaLower) && !/chrome|crios|android/.test(uaLower)) {
    browserKind = 'safari';
  }

  const hostname = window.location.hostname || '';
  const isPreviewHost =
    hostname.startsWith('ais-dev-') ||
    hostname.startsWith('ais-pre-') ||
    hostname === 'localhost' ||
    hostname === '127.0.0.1';

  return {
    isIOS,
    isAndroid,
    isInAppBrowser,
    inAppName,
    browserKind,
    isPreviewHost,
  };
}

let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;

export function usePWAInstall(): PWAInstallState {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(() => cachedDeferredPrompt);
  const [isInstalled, setIsInstalled] = useState(false);
  const [env] = useState(() => detectEnvironment());

  useEffect(() => {
    const checkStandalone = () => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone ===
          true;
      setIsInstalled(standalone);
      if (standalone) {
        void trackAppInstall();
      }
    };

    checkStandalone();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const ev = e as BeforeInstallPromptEvent;
      cachedDeferredPrompt = ev;
      setDeferredPrompt(ev);
    };

    const handleAppInstalled = () => {
      cachedDeferredPrompt = null;
      setIsInstalled(true);
      setDeferredPrompt(null);
      void trackAppInstall();
    };

    const media = window.matchMedia('(display-mode: standalone)');
    const handleMediaChange = () => checkStandalone();

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    media.addEventListener?.('change', handleMediaChange);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
      media.removeEventListener?.('change', handleMediaChange);
    };
  }, []);

  const install = async () => {
    const promptEvent = deferredPrompt || cachedDeferredPrompt;
    if (!promptEvent) return false;
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        cachedDeferredPrompt = null;
        setIsInstalled(true);
        setDeferredPrompt(null);
        void trackAppInstall();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  return {
    isInstallable: !!(deferredPrompt || cachedDeferredPrompt),
    isInstalled,
    isIOS: env.isIOS,
    isAndroid: env.isAndroid,
    isInAppBrowser: env.isInAppBrowser,
    inAppName: env.inAppName,
    browserKind: env.browserKind,
    isPreviewHost: env.isPreviewHost,
    install,
  };
}
