import { useState } from 'react';
import { Download, X } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: AppLang;
}

const COPY: Record<
  AppLang,
  {
    btn: string;
    title: string;
    androidStep1: string;
    androidStep2: string;
    iosStep1: string;
    iosStep2: string;
    desktopNote: string;
    close: string;
  }
> = {
  ar: {
    btn: 'تثبيت التطبيق',
    title: 'تثبيت تطبيق ALGERIA SPORTS على جهازك',
    androidStep1: 'على أندرويد (Chrome): افتح قائمة المتصفح (⋮) في الأعلى.',
    androidStep2: 'اضغط على «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».',
    iosStep1: 'على آيفون وآيباد (Safari): اضغط على زر المشاركة في شريط Safari.',
    iosStep2: 'مرّر للأسفل واضغط على «إضافة إلى الصفحة الرئيسية» (Add to Home Screen).',
    desktopNote: 'على الكمبيوتر: افتح الرابط في نافذة مستقلة ثم اضغط على أيقونة التثبيت في شريط العنوان.',
    close: 'إغلاق',
  },
  fr: {
    btn: 'Installer l’app',
    title: 'Installer ALGERIA SPORTS sur votre appareil',
    androidStep1: 'Sur Android (Chrome) : ouvrez le menu (⋮) en haut à droite.',
    androidStep2: 'Appuyez sur « Ajouter à l’écran d’accueil » ou « Installer l’application ».',
    iosStep1: 'Sur iPhone / iPad (Safari) : touchez le bouton Partager dans Safari.',
    iosStep2: 'Faites défiler et touchez « Sur l’écran d’accueil ».',
    desktopNote: 'Sur ordinateur : ouvrez dans un onglet dédié puis cliquez sur l’icône d’installation dans la barre d’adresse.',
    close: 'Fermer',
  },
  en: {
    btn: 'Install App',
    title: 'Install ALGERIA SPORTS on your device',
    androidStep1: 'On Android (Chrome): open the browser menu (⋮) at the top.',
    androidStep2: 'Tap "Add to Home Screen" or "Install App".',
    iosStep1: 'On iPhone / iPad (Safari): tap the Share button in Safari.',
    iosStep2: 'Scroll down and tap "Add to Home Screen".',
    desktopNote: 'On Desktop: open the app in its own browser tab and click the install icon in the address bar.',
    close: 'Close',
  },
};

export function PWAInstallButton({ lang }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const copy = COPY[lang];

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) setShowGuide(true);
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="min-h-[44px] px-3.5 rounded-xl border border-[#006633]/30 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/50 text-[#006633] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors inline-flex items-center justify-center gap-2 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4" />
        <span>{copy.btn}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#121B16] border border-slate-200 dark:border-emerald-950/70 p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-lg font-bold text-[#0F1714] dark:text-white">
                {copy.title}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={copy.close}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-[#0B110E] text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
              {!isIOS && (
                <div className="rounded-xl bg-slate-50 dark:bg-[#0B110E] border border-slate-200/80 dark:border-emerald-950/60 p-3.5 space-y-1">
                  <p className="font-semibold">{copy.androidStep1}</p>
                  <p className="text-slate-600 dark:text-slate-400">{copy.androidStep2}</p>
                </div>
              )}

              <div className="rounded-xl bg-slate-50 dark:bg-[#0B110E] border border-slate-200/80 dark:border-emerald-950/60 p-3.5 space-y-1">
                <p className="font-semibold">{copy.iosStep1}</p>
                <p className="text-slate-600 dark:text-slate-400">{copy.iosStep2}</p>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                {copy.desktopNote}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#006633] text-white text-xs font-bold hover:bg-[#005229] transition-colors cursor-pointer"
            >
              {copy.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
