import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Share2,
  Smartphone,
} from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useAppConfig } from '../hooks/useAppConfig';

interface AppDownloadBoxProps {
  lang: AppLang;
}

const COPY: Record<
  AppLang,
  {
    title: string;
    subtitle: string;
    installBtn: string;
    openLinkBtn: string;
    installedLabel: string;
    copyBtn: string;
    copiedBtn: string;
    shareBtn: string;
    inAppWarnTitle: string;
    inAppWarnBody: string;
    inAppCopyCta: string;
    androidTitle: string;
    androidDesc: string;
    xiaomiDesc: string;
    iosTitle: string;
    iosDesc: string;
    desktopDesc: string;
    domainHint: string;
  }
> = {
  ar: {
    title: 'تطبيق ALGERIA SPORTS على هاتفك',
    subtitle:
      'ثبّت التطبيق باسم ALGERIA SPORTS على أندرويد وسامسونج وشاومي وهواوي وآيفون بإشعارات فورية وسرعة عالية.',
    installBtn: 'تثبيت التطبيق الآن',
    openLinkBtn: 'فتح ALGERIA SPORTS',
    installedLabel: 'التطبيق مثبت وجاهز',
    copyBtn: 'نسخ رابط التطبيق',
    copiedBtn: 'تم النسخ',
    shareBtn: 'مشاركة التطبيق',
    inAppWarnTitle: 'أنت تتصفح داخل تطبيق آخر',
    inAppWarnBody:
      'المتصفحات الداخلية لا تسمح بتثبيت التطبيقات. انسخ الرابط وافتحه في Chrome (أندرويد) أو Safari (آيفون).',
    inAppCopyCta: 'نسخ لفتحه في المتصفح',
    androidTitle: 'أندرويد (Chrome / Edge / Samsung)',
    androidDesc:
      'افتح في Chrome ← القائمة (⋮) ← «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».',
    xiaomiDesc:
      'شاومي / أوبو / هواوي: فعّل «إضافة اختصار للشاشة الرئيسية» من إعدادات المتصفح إذا ظهر تنبيه.',
    iosTitle: 'آيفون / آيباد (Safari)',
    iosDesc:
      'افتح في Safari ← زر المشاركة (↑) ← «إضافة إلى الصفحة الرئيسية».',
    desktopDesc:
      'الكمبيوتر: اضغط أيقونة التثبيت (+) في شريط العنوان أعلى المتصفح.',
    domainHint:
      'لتغيير الرابط الفعلي في المتصفح إلى اسم التطبيق (مثل algeriasports.com)، انشر التطبيق واربط نطاقاً مخصصاً من إعدادات النشر.',
  },
  fr: {
    title: 'Application ALGERIA SPORTS',
    subtitle:
      'Installez ALGERIA SPORTS sur Android, Samsung, Xiaomi, Huawei et iPhone avec alertes en direct.',
    installBtn: 'Installer maintenant',
    openLinkBtn: 'Ouvrir ALGERIA SPORTS',
    installedLabel: 'Application installée',
    copyBtn: 'Copier le lien',
    copiedBtn: 'Copié',
    shareBtn: 'Partager',
    inAppWarnTitle: 'Navigateur intégré détecté',
    inAppWarnBody:
      'Copiez le lien et ouvrez-le dans Chrome (Android) ou Safari (iPhone) pour installer.',
    inAppCopyCta: 'Copier pour le navigateur',
    androidTitle: 'Android (Chrome / Edge / Samsung)',
    androidDesc:
      'Ouvrez dans Chrome → menu (⋮) → « Installer l’application » ou « Ajouter à l’écran d’accueil ».',
    xiaomiDesc:
      'Xiaomi / Oppo / Huawei : autorisez « Raccourcis écran d’accueil ».',
    iosTitle: 'iPhone / iPad (Safari)',
    iosDesc:
      'Ouvrez dans Safari → Partager → « Sur l’écran d’accueil ».',
    desktopDesc:
      'Ordinateur : cliquez sur l’icône d’installation dans la barre d’adresse.',
    domainHint:
      'Pour afficher un domaine au nom de l’app (ex. algeriasports.com), publiez l’app avec un domaine personnalisé.',
  },
  en: {
    title: 'ALGERIA SPORTS Mobile App',
    subtitle:
      'Install ALGERIA SPORTS on Android, Samsung, Xiaomi, Huawei and iPhone for instant live alerts.',
    installBtn: 'Install App Now',
    openLinkBtn: 'Open ALGERIA SPORTS',
    installedLabel: 'App Installed',
    copyBtn: 'Copy Link',
    copiedBtn: 'Copied',
    shareBtn: 'Share',
    inAppWarnTitle: 'In-app browser detected',
    inAppWarnBody:
      'Copy the link and open it in Chrome (Android) or Safari (iPhone) to install.',
    inAppCopyCta: 'Copy for browser',
    androidTitle: 'Android (Chrome / Edge / Samsung)',
    androidDesc:
      'Open in Chrome → menu (⋮) → "Install App" or "Add to Home Screen".',
    xiaomiDesc:
      'Xiaomi / Oppo / Huawei: allow "Home screen shortcuts" in browser settings.',
    iosTitle: 'iPhone / iPad (Safari)',
    iosDesc:
      'Open in Safari → Share → "Add to Home Screen".',
    desktopDesc:
      'Desktop: click the install icon in the address bar.',
    domainHint:
      'To change the actual browser URL to match the app name (e.g. algeriasports.com), publish with a custom domain.',
  },
};

export function AppDownloadBox({ lang }: AppDownloadBoxProps) {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isInAppBrowser,
    inAppName,
    browserKind,
    isPreviewHost,
    install,
  } = usePWAInstall();
  const appConfig = useAppConfig();
  const [copied, setCopied] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const copy = COPY[lang];

  const fallbackOrigin =
    typeof window !== 'undefined' && !isPreviewHost ? window.location.origin : '';
  const targetUrl = appConfig.appUrl || fallbackOrigin;

  // Show clean app name instead of ugly preview hostnames
  const displayLabel = appConfig.appUrl
    ? appConfig.appUrl.replace(/^https:\/\//, '').replace(/\/$/, '')
    : 'ALGERIA SPORTS';

  const handleInstall = async () => {
    if (isInAppBrowser) {
      setShowSteps(true);
      return;
    }
    if (isInstallable) {
      const ok = await install();
      if (!ok) setShowSteps(true);
    } else {
      setShowSteps((prev) => !prev);
    }
  };

  const handleCopy = async () => {
    const link = targetUrl || (typeof window !== 'undefined' ? window.location.href : '');
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const input = document.createElement('textarea');
      input.value = link;
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      } catch {
        setShowSteps(true);
      }
      document.body.removeChild(input);
    }
  };

  const handleShare = async () => {
    const link = targetUrl || (typeof window !== 'undefined' ? window.location.href : '');
    if (!link) return;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'ALGERIA SPORTS',
          text: copy.title,
          url: link,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    await handleCopy();
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 pb-2">
      <div className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/85 dark:border-white/[0.08] p-5 space-y-4">
        {isPreviewHost && !isInstalled && (
          <div className="rounded-xl bg-[#38BDF8]/10 border border-[#38BDF8]/30 p-3.5 text-xs text-[#1E40AF] dark:text-[#7DD3FC] leading-relaxed">
            {lang === 'ar'
              ? 'مهم: إذا ثبّت التطبيق من رابط المعاينة سيفتح جوجل قبل الدخول. لتثبيت يفتح التطبيق مباشرة بدون جوجل، انشر التطبيق (Publish) ثم ثبّته من الرابط العام الجديد.'
              : lang === 'fr'
              ? 'Important : installer depuis le lien d’aperçu ouvre Google en premier. Publiez l’app puis installez depuis le lien public pour un lancement direct.'
              : 'Important: installing from the preview URL opens Google first. Publish the app and install from the public link to open directly without Google.'}
          </div>
        )}

        {isInAppBrowser && !isInstalled && (
          <div className="rounded-xl bg-[#38BDF8]/12 border border-[#38BDF8]/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#1D4ED8] dark:text-[#38BDF8] shrink-0 mt-0.5" />
              <div className="text-xs space-y-0.5">
                <p className="font-bold text-[#1D4ED8] dark:text-[#7DD3FC]">
                  {copy.inAppWarnTitle} {inAppName ? `(${inAppName})` : ''}
                </p>
                <p className="text-[#526277] dark:text-[#CBD5E1] leading-relaxed">
                  {copy.inAppWarnBody}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="min-h-[44px] px-4 rounded-xl bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#070D19] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? copy.copiedBtn : copy.inAppCopyCta}</span>
            </button>
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="ALGERIA SPORTS"
              width={48}
              height={48}
              className="w-12 h-12 rounded-2xl object-cover ring-1 ring-black/10 dark:ring-white/15 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-black text-[#0A1628] dark:text-white truncate">
                {copy.title}
              </h2>
              <p className="text-xs text-[#526277] dark:text-[#94A3B8] mt-0.5 leading-relaxed">
                {appConfig.appNote || copy.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center rounded-xl border border-slate-200/85 dark:border-white/[0.1] bg-[#F3F5F9] dark:bg-[#070D19] overflow-hidden max-w-full">
              <span
                dir="ltr"
                className="px-3 text-xs font-display font-extrabold tracking-tight text-[#0A1628] dark:text-[#38BDF8] truncate max-w-[180px] sm:max-w-[220px]"
              >
                {displayLabel}
              </span>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="min-h-[44px] px-3 border-s border-slate-200/85 dark:border-white/[0.1] text-xs font-bold text-[#0A1628] dark:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                aria-label={copy.copyBtn}
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#38BDF8]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">
                  {copied ? copy.copiedBtn : copy.copyBtn}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleShare()}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#E9EEF6] dark:bg-[#162238] hover:bg-black/[0.07] dark:hover:bg-[#1E2F4D] text-[#0A1628] dark:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{copy.shareBtn}</span>
            </button>

            {appConfig.appUrl && (
              <a
                href={appConfig.appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3.5 rounded-xl border border-[#1D4ED8]/35 dark:border-[#38BDF8]/40 text-[#1D4ED8] dark:text-[#38BDF8] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#38BDF8]/10 transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{copy.openLinkBtn}</span>
              </a>
            )}

            {isInstalled ? (
              <span className="min-h-[44px] px-4 rounded-xl bg-[#38BDF8]/15 text-[#1D4ED8] dark:text-[#38BDF8] text-xs font-extrabold inline-flex items-center gap-2 whitespace-nowrap">
                <Check className="w-4 h-4" />
                {copy.installedLabel}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void handleInstall()}
                className="min-h-[44px] px-5 rounded-xl bg-[#0A1628] hover:bg-[#1E293B] dark:bg-[#38BDF8] dark:hover:bg-[#7DD3FC] text-white dark:text-[#070D19] text-xs font-extrabold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{copy.installBtn}</span>
              </button>
            )}
          </div>
        </div>

        {(showSteps || isIOS || (browserKind === 'firefox' && !isInstalled)) &&
          !isInstalled && (
            <div className="pt-3 border-t border-slate-200/75 dark:border-white/[0.08] space-y-3 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.07] p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-extrabold text-[#1D4ED8] dark:text-[#38BDF8]">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>{copy.androidTitle}</span>
                  </div>
                  <p className="text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                    {copy.androidDesc}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    {copy.xiaomiDesc}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.07] p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-extrabold text-[#0A1628] dark:text-white">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>{copy.iosTitle}</span>
                  </div>
                  <p className="text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                    {copy.iosDesc}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    {copy.desktopDesc}
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                {copy.domainHint}
              </p>
            </div>
          )}
      </div>
    </section>
  );
}
