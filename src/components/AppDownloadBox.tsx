import { useState } from 'react';
import { Check, Copy, Download, Smartphone } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface AppDownloadBoxProps {
  lang: AppLang;
}

const COPY: Record<
  AppLang,
  {
    title: string;
    subtitle: string;
    installBtn: string;
    installedLabel: string;
    copyBtn: string;
    copiedBtn: string;
    guideToggle: string;
    androidTitle: string;
    androidDesc: string;
    iosTitle: string;
    iosDesc: string;
  }
> = {
  ar: {
    title: 'تحميل وتثبيت تطبيق ALGERIA SPORTS',
    subtitle: 'ثبّت التطبيق مباشرة على هاتفك (أندرويد أو آيفون) أو على الكمبيوتر لمتابعة النتائج بسرعة.',
    installBtn: 'تحميل / تثبيت التطبيق',
    installedLabel: 'التطبيق مثبت على هذا الجهاز',
    copyBtn: 'نسخ رابط التطبيق',
    copiedBtn: 'تم النسخ',
    guideToggle: 'طريقة التثبيت على الهاتف',
    androidTitle: 'أندرويد (Chrome)',
    androidDesc: 'افتح الرابط في Chrome ← اضغط القائمة (⋮) ← اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».',
    iosTitle: 'آيفون / آيباد (Safari)',
    iosDesc: 'افتح الرابط في Safari ← اضغط زر المشاركة (Share) ← اختر «إضافة إلى الصفحة الرئيسية».',
  },
  fr: {
    title: 'Télécharger et installer ALGERIA SPORTS',
    subtitle: 'Installez l’application directement sur votre téléphone (Android / iPhone) ou ordinateur.',
    installBtn: 'Installer l’application',
    installedLabel: 'Application installée sur cet appareil',
    copyBtn: 'Copier le lien',
    copiedBtn: 'Lien copié',
    guideToggle: 'Guide d’installation mobile',
    androidTitle: 'Android (Chrome)',
    androidDesc: 'Ouvrez le lien dans Chrome → menu (⋮) → « Installer l’application » ou « Ajouter à l’écran d’accueil ».',
    iosTitle: 'iPhone / iPad (Safari)',
    iosDesc: 'Ouvrez dans Safari → bouton Partager → « Sur l’écran d’accueil ».',
  },
  en: {
    title: 'Download & Install ALGERIA SPORTS',
    subtitle: 'Install the app directly on Android, iPhone, or Desktop for instant access to live scores.',
    installBtn: 'Download / Install App',
    installedLabel: 'App installed on this device',
    copyBtn: 'Copy App Link',
    copiedBtn: 'Copied',
    guideToggle: 'Mobile install steps',
    androidTitle: 'Android (Chrome)',
    androidDesc: 'Open the link in Chrome → menu (⋮) → tap "Install App" or "Add to Home Screen".',
    iosTitle: 'iPhone / iPad (Safari)',
    iosDesc: 'Open in Safari → tap Share → tap "Add to Home Screen".',
  },
};

export function AppDownloadBox({ lang }: AppDownloadBoxProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [copied, setCopied] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const copy = COPY[lang];

  const rawOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const appUrl =
    typeof window !== 'undefined' && window.location.hostname.startsWith('ais-dev-')
      ? rawOrigin.replace('://ais-dev-', '://ais-pre-')
      : rawOrigin;

  const handleInstall = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) setShowSteps(true);
    } else {
      setShowSteps((prev) => !prev);
    }
  };

  const handleCopy = async () => {
    if (!appUrl) return;
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setShowSteps(true);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-2">
      <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Title & Description */}
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#006633]/10 dark:bg-emerald-950/70 text-[#006633] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0F1714] dark:text-white">
                {copy.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {copy.subtitle}
              </p>
            </div>
          </div>

          {/* Action Controls: Copy Link + Install Button */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {appUrl && (
              <div className="flex items-center rounded-xl border border-slate-200 dark:border-emerald-950/70 bg-slate-50 dark:bg-[#0B110E] overflow-hidden">
                <span
                  dir="ltr"
                  className="px-3 text-xs font-mono text-slate-600 dark:text-slate-300 truncate max-w-[180px] sm:max-w-[240px]"
                >
                  {appUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="min-h-[44px] px-3 border-s border-slate-200 dark:border-emerald-950/70 text-xs font-bold text-[#0F1714] dark:text-white hover:bg-slate-100 dark:hover:bg-emerald-950/50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-[#006633] dark:text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? copy.copiedBtn : copy.copyBtn}</span>
                </button>
              </div>
            )}

            {isInstalled ? (
              <span className="min-h-[44px] px-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-[#006633] dark:text-emerald-400 text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap">
                <Check className="w-4 h-4" />
                {copy.installedLabel}
              </span>
            ) : (
              <button
                type="button"
                onClick={handleInstall}
                className="min-h-[44px] px-5 rounded-xl bg-[#006633] hover:bg-[#005229] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{copy.installBtn}</span>
              </button>
            )}
          </div>
        </div>

        {/* Expandable Mobile Steps (or when native prompt isn't directly available in iframe) */}
        {showSteps && !isInstalled && (
          <div className="pt-3 border-t border-slate-100 dark:border-emerald-950/60 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 dark:bg-[#0B110E] border border-slate-200/80 dark:border-emerald-950/60 p-3.5 space-y-1">
              <p className="font-bold text-[#006633] dark:text-emerald-400">
                {copy.androidTitle}
              </p>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {copy.androidDesc}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#0B110E] border border-slate-200/80 dark:border-emerald-950/60 p-3.5 space-y-1">
              <p className="font-bold text-[#0F1714] dark:text-white">
                {copy.iosTitle}
              </p>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {copy.iosDesc}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
