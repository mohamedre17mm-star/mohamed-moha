import { useState } from 'react';
import {
  Calendar,
  Home,
  Menu,
  Moon,
  Newspaper,
  Radio,
  Shield,
  Sparkles,
  Star,
  Sun,
  Trophy,
  UserCircle,
  X,
} from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import { PWAInstallButton } from './PWAInstallButton';
import type { ActiveTab } from './TopBar';

interface MobileTabBarProps {
  lang: AppLang;
  isDark: boolean;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onChangeLang: (lang: AppLang) => void;
  onToggleTheme: () => void;
  onOpenProfile?: () => void;
  onScrollToMatches?: () => void;
}

export function MobileTabBar({
  lang,
  isDark,
  activeTab,
  onSelectTab,
  onChangeLang,
  onToggleTheme,
  onOpenProfile,
  onScrollToMatches,
}: MobileTabBarProps) {
  const t = TRANSLATIONS[lang];
  const isAr = lang === 'ar';
  const [moreOpen, setMoreOpen] = useState(false);

  const isSecondaryActive =
    activeTab === 'news' ||
    activeTab === 'standings' ||
    activeTab === 'predictions' ||
    activeTab === 'fennecs' ||
    activeTab === 'favorites';

  const handleNav = (tab: ActiveTab) => {
    onSelectTab(tab);
    setMoreOpen(false);
  };

  return (
    <>
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-2.5 pb-2 pb-safe pointer-events-none"
      >
        <div className="pointer-events-auto nav-bar-glow rounded-[22px] bg-white/95 dark:bg-[#090D1F]/95 backdrop-blur-2xl border border-slate-200/90 dark:border-indigo-400/25 grid grid-cols-5 items-center h-[62px] px-1">
          <button
            type="button"
            onClick={() => {
              handleNav('matches');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`relative h-[48px] rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
              activeTab === 'matches'
                ? 'text-[#4F46E5] dark:text-[#93A4FF] bg-[#4F46E5]/10 dark:bg-[#6366F1]/18 font-extrabold'
                : 'text-[#4F5D80] dark:text-[#8E99C7] font-semibold'
            }`}
          >
            <Home className="w-[19px] h-[19px]" strokeWidth={activeTab === 'matches' ? 2.4 : 1.9} />
            <span className="text-[10.5px] leading-none truncate max-w-full px-0.5">
              {isAr ? 'الرئيسية' : lang === 'fr' ? 'Accueil' : 'Home'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              handleNav('matches');
              setTimeout(() => onScrollToMatches?.(), 60);
            }}
            className="relative h-[48px] rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer text-[#4F5D80] dark:text-[#8E99C7] hover:text-[#4F46E5] dark:hover:text-[#A5B4FC] font-semibold"
          >
            <Calendar className="w-[19px] h-[19px]" strokeWidth={1.9} />
            <span className="text-[10.5px] leading-none truncate max-w-full px-0.5">
              {isAr ? 'المباريات' : lang === 'fr' ? 'Matchs' : 'Matches'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('leagues')}
            className={`relative h-[48px] rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
              activeTab === 'leagues'
                ? 'text-[#4F46E5] dark:text-[#93A4FF] bg-[#4F46E5]/10 dark:bg-[#6366F1]/18 font-extrabold'
                : 'text-[#4F5D80] dark:text-[#8E99C7] font-semibold'
            }`}
          >
            <Trophy className="w-[19px] h-[19px]" strokeWidth={activeTab === 'leagues' ? 2.4 : 1.9} />
            <span className="text-[10.5px] leading-none truncate max-w-full px-0.5">
              {isAr ? 'البطولات' : lang === 'fr' ? 'Ligues' : 'Leagues'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('channels')}
            className={`relative h-[48px] rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
              activeTab === 'channels'
                ? 'text-[#E11D48] dark:text-[#FF3B5C] bg-[#E11D48]/12 font-extrabold'
                : 'text-[#4F5D80] dark:text-[#8E99C7] font-semibold'
            }`}
          >
            <Radio className="w-[19px] h-[19px]" strokeWidth={activeTab === 'channels' ? 2.4 : 1.9} />
            <span className="text-[10.5px] leading-none truncate max-w-full px-0.5">
              {isAr ? 'مباشر' : 'LIVE'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`relative h-[48px] rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
              isSecondaryActive || moreOpen
                ? 'text-[#4F46E5] dark:text-[#93A4FF] bg-[#4F46E5]/10 dark:bg-[#6366F1]/18 font-extrabold'
                : 'text-[#4F5D80] dark:text-[#8E99C7] font-semibold'
            }`}
          >
            <Menu className="w-[19px] h-[19px]" strokeWidth={isSecondaryActive ? 2.4 : 1.9} />
            <span className="text-[10.5px] leading-none">
              {isAr ? 'المزيد' : lang === 'fr' ? 'Plus' : 'More'}
            </span>
          </button>
        </div>
      </nav>

      {moreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end"
          role="dialog"
          aria-modal="true"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white dark:bg-[#0B1024] border-t border-slate-200 dark:border-indigo-300/20 p-5 pb-8 pb-safe space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-indigo-300/25 rounded-full mx-auto -mt-1" />

            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-[#0A1026] dark:text-white">
                {isAr ? 'الأقسام والإعدادات' : lang === 'fr' ? 'Sections & réglages' : 'Sections & Settings'}
              </h3>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#F2F4FB] dark:bg-[#151C3A] text-[#4F5D80] dark:text-[#C7D2FE] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'news' as ActiveTab, label: t.nav.news, icon: Newspaper },
                  { id: 'standings' as ActiveTab, label: t.nav.standings, icon: Trophy },
                  { id: 'predictions' as ActiveTab, label: t.nav.predictions, icon: Sparkles },
                  { id: 'fennecs' as ActiveTab, label: t.nav.fennecs, icon: Shield },
                  { id: 'favorites' as ActiveTab, label: t.nav.favorites, icon: Star },
                ]
              ).map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`min-h-[54px] px-3 rounded-2xl border flex items-center justify-start gap-2.5 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#4F46E5]/12 dark:bg-[#6366F1]/20 border-[#6366F1] dark:border-[#818CF8] text-[#4F46E5] dark:text-[#C7D2FE]'
                        : 'bg-[#F2F4FB] dark:bg-[#070A1A] border-slate-200/80 dark:border-indigo-300/15 text-[#0A1026] dark:text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="text-xs font-extrabold truncate">{item.label}</span>
                  </button>
                );
              })}
              {onOpenProfile && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onOpenProfile();
                  }}
                  className="min-h-[54px] px-3 rounded-2xl bg-[#F2F4FB] dark:bg-[#070A1A] border border-slate-200/80 dark:border-indigo-300/15 text-xs font-extrabold text-[#0A1026] dark:text-white flex items-center justify-start gap-2.5 cursor-pointer"
                >
                  <UserCircle className="w-5 h-5 text-[#6366F1] dark:text-[#A5B4FC] shrink-0" />
                  <span className="truncate">{isAr ? 'ملفي والأصوات' : 'Profile & Sound'}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-200/80 dark:border-indigo-300/15">
              <div className="inline-flex items-center p-1 rounded-xl bg-[#F2F4FB] dark:bg-[#070A1A] border border-slate-200/80 dark:border-indigo-300/15">
                {(
                  [
                    { id: 'ar', label: 'AR' },
                    { id: 'fr', label: 'FR' },
                    { id: 'en', label: 'EN' },
                  ] as const
                ).map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onChangeLang(l.id)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                      lang === l.id
                        ? 'bg-gradient-to-r from-[#4F46E5] to-[#3B82F6] text-white'
                        : 'text-[#4F5D80] dark:text-[#98A2CC]'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onToggleTheme}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#F2F4FB] dark:bg-[#070A1A] border border-slate-200/80 dark:border-indigo-300/15 text-xs font-bold text-[#0A1026] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-[#FDE047]" />
                ) : (
                  <Moon className="w-4 h-4 text-[#4F46E5]" />
                )}
                <span>{isDark ? (isAr ? 'نهاري' : 'Light') : (isAr ? 'ليلي' : 'Dark')}</span>
              </button>

              <PWAInstallButton lang={lang} compact />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
