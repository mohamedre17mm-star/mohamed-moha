import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Smartphone,
  X,
} from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useAppConfig } from '../hooks/useAppConfig';

interface PWAInstallButtonProps {
  lang: AppLang;
  compact?: boolean;
}

const COPY: Record<
  AppLang,
  {
    btn: string;
    title: string;
    inAppWarn: string;
    copyLink: string;
    copied: string;
    openLink: string;
    androidStep1: string;
    androidStep2: string;
    xiaomiNote: string;
    iosStep1: string;
    iosStep2: string;
    desktopNote: string;
    close: string;
  }
> = {
  ar: {
    btn: 'تثبيت التطبيق',
    title: 'تثبيت تطبيق ALGERIA SPORTS على هاتفك',
    inAppWarn:
      'أنت تفتح الرابط داخل متصفح تطبيق آخر (مثل فيسبوك أو واتساب). انسخ الرابط وافتحه في Chrome أو Safari للتثبيت.',
    copyLink: 'نسخ الرابط',
    copied: 'تم النسخ',
    openLink: 'فتح رابط التطبيق',
    androidStep1: 'أندرويد (Chrome / Samsung / Edge): افتح قائمة المتصفح (⋮).',
    androidStep2: 'اضغط «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».',
    xiaomiNote:
      'ملاحظة لهواتف شاومي وهواوي: اسمح بخيار «إضافة اختصار للشاشة الرئيسية» من إعدادات المتصفح إذا ظهر تنبيه.',
    iosStep1: 'آيفون / آيباد (Safari): اضغط زر المشاركة في شريط Safari.',
    iosStep2: 'مرّر للأسفل واختر «إضافة إلى الصفحة الرئيسية».',
    desktopNote:
      'على الكمبيوتر: اضغط أيقونة التثبيت (+) في شريط العنوان أعلى المتصفح.',
    close: 'إغلاق',
  },
  fr: {
    btn: 'Installer',
    title: 'Installer ALGERIA SPORTS sur votre téléphone',
    inAppWarn:
      'Vous utilisez un navigateur intégré (Facebook/WhatsApp…). Copiez le lien et ouvrez-le dans Chrome ou Safari.',
    copyLink: 'Copier le lien',
    copied: 'Copié',
    openLink: 'Ouvrir le lien',
    androidStep1: 'Android (Chrome / Samsung / Edge) : ouvrez le menu (⋮).',
    androidStep2: 'Touchez « Installer l’application » ou « Ajouter à l’écran d’accueil ».',
    xiaomiNote:
      'Xiaomi / Huawei : autorisez les raccourcis d’écran d’accueil dans les réglages du navigateur.',
    iosStep1: 'iPhone / iPad (Safari) : touchez le bouton Partager.',
    iosStep2: 'Choisissez « Sur l’écran d’accueil ».',
    desktopNote:
      'Ordinateur : cliquez sur l’icône d’installation dans la barre d’adresse.',
    close: 'Fermer',
  },
  en: {
    btn: 'Install App',
    title: 'Install ALGERIA SPORTS on your phone',
    inAppWarn:
      'You are inside an in-app browser (Facebook/WhatsApp/etc.). Copy the link and open it in Chrome or Safari.',
    copyLink: 'Copy link',
    copied: 'Copied',
    openLink: 'Open app link',
    androidStep1: 'Android (Chrome / Samsung / Edge): open menu (⋮).',
    androidStep2: 'Tap "Install App" or "Add to Home Screen".',
    xiaomiNote:
      'Xiaomi / Huawei: enable "Home screen shortcuts" in browser permissions if prompted.',
    iosStep1: 'iPhone / iPad (Safari): tap the Share button.',
    iosStep2: 'Scroll down and tap "Add to Home Screen".',
    desktopNote:
      'Desktop: click the install icon in the browser address bar.',
    close: 'Close',
  },
};

export function PWAInstallButton({ lang, compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isInAppBrowser, isPreviewHost, install } =
    usePWAInstall();
  const appConfig = useAppConfig();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);
  const copy = COPY[lang];

  if (isInstalled) return null;

  const targetUrl =
    appConfig.appUrl ||
    (typeof window !== 'undefined' && !isPreviewHost ? window.location.origin : '');

  const handleClick = async () => {
    if (isInAppBrowser) {
      setShowGuide(true);
      return;
    }
    if (isInstallable) {
      const ok = await install();
      if (!ok) setShowGuide(true);
    } else {
      setShowGuide(true);
    }
  };

  const handleCopy = async () => {
    const link = targetUrl || (typeof window !== 'undefined' ? window.location.href : '');
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={
          compact
            ? 'min-h-[40px] px-3 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#3B82F6] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0'
            : 'min-h-[36px] px-3.5 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#3B82F6] hover:from-[#4338CA] hover:to-[#2563EB] border border-indigo-300/30 text-white transition-colors inline-flex items-center justify-center gap-1.5 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 shadow-sm'
        }
      >
        <Download className="w-3.5 h-3.5" />
        <span>{copy.btn}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0C1024] border border-slate-200/85 dark:border-indigo-300/20 p-5 sm:p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-[#4F46E5] dark:text-[#818CF8] shrink-0" />
                <h3 className="font-display text-base sm:text-lg font-extrabold text-[#0A1026] dark:text-white">
                  {copy.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={copy.close}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F2F4FB] dark:bg-[#151C3A] text-[#334155] dark:text-[#CBD5E1] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInAppBrowser && (
              <div className="rounded-xl bg-[#4F46E5]/12 border border-[#6366F1]/35 p-3 text-xs text-[#3730A3] dark:text-[#C7D2FE] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="leading-relaxed font-semibold">{copy.inAppWarn}</p>
              </div>
            )}

            <div className="space-y-2.5 text-xs text-[#1E293B] dark:text-[#E2E8FF]">
              {!isIOS && (
                <div className="rounded-xl bg-[#F2F4FB] dark:bg-[#070A1A] border border-slate-200/75 dark:border-indigo-300/15 p-3.5 space-y-1">
                  <p className="font-bold text-[#4F46E5] dark:text-[#A5B4FC]">
                    {copy.androidStep1}
                  </p>
                  <p className="text-[#4F5D80] dark:text-[#98A2CC]">
                    {copy.androidStep2}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#8E99C7] pt-1">
                    {copy.xiaomiNote}
                  </p>
                </div>
              )}

              <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.08] p-3.5 space-y-1">
                <p className="font-bold text-[#0A1628] dark:text-white">
                  {copy.iosStep1}
                </p>
                <p className="text-[#526277] dark:text-[#94A3B8]">
                  {copy.iosStep2}
                </p>
              </div>

              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                {copy.desktopNote}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {appConfig.appUrl && (
                <a
                  href={appConfig.appUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#0A1628] dark:bg-[#38BDF8] text-white dark:text-[#070D19] text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>{copy.openLink}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#E9EEF6] dark:bg-[#162238] text-[#0A1628] dark:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-[#1D4ED8] dark:text-[#38BDF8]" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? copy.copied : copy.copyLink}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200/85 dark:border-white/[0.1] text-[#526277] dark:text-[#94A3B8] text-xs font-bold cursor-pointer"
              >
                {copy.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
