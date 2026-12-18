import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import { PWAInstallButton } from './PWAInstallButton';

interface HeroSectionProps {
  lang: AppLang;
  isDark: boolean;
  totalMatches: number;
  liveCount: number;
  dzCount: number;
  favoritesCount: number;
  onChangeLang: (lang: AppLang) => void;
  onToggleTheme: () => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/algeria_zellige_football_hero_1797532198771.jpg';

export function HeroSection({
  lang,
  isDark,
  totalMatches,
  liveCount,
  dzCount,
  favoritesCount,
  onChangeLang,
  onToggleTheme,
}: HeroSectionProps) {
  const t = TRANSLATIONS[lang];
  const [heroError, setHeroError] = useState(false);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-4">
      {/* 2-Column Editorial Hero Split */}
      <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] overflow-hidden zellige-lattice">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Text & Workspace Controls Column */}
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#006633] dark:text-emerald-400">
                {t.hero.kicker}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0F1714] dark:text-white leading-[1.18] [text-wrap:balance]">
                {t.hero.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                {t.hero.subtitle}
              </p>
            </div>

            {/* Workspace Toolbar: Language & Theme */}
            <div className="pt-4 border-t border-slate-200/80 dark:border-emerald-950/60 flex flex-wrap items-center justify-between gap-3">
              <div
                className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#0B110E] border border-slate-200/80 dark:border-emerald-950/60"
                role="group"
                aria-label="Language"
              >
                {(
                  [
                    { id: 'ar', label: 'العربية' },
                    { id: 'fr', label: 'FR' },
                    { id: 'en', label: 'EN' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeLang(item.id)}
                    className={`px-3 min-h-[36px] text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      lang === item.id
                        ? 'bg-[#006633] text-white dark:bg-emerald-600'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <PWAInstallButton lang={lang} />
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label="Toggle color theme"
                  className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-emerald-950/60 bg-slate-50 dark:bg-[#0B110E] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-emerald-950/50 transition-colors inline-flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
                  <span>{isDark ? 'Light' : 'Dark'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Centerpiece Image Column: Algerian Flag + Zellige + Football */}
          <div className="lg:col-span-7 relative min-h-[240px] sm:min-h-[300px] lg:min-h-[340px] bg-slate-900 overflow-hidden">
            {!heroError ? (
              <img
                src={HERO_IMAGE_PATH}
                alt={t.hero.imgAlt}
                referrerPolicy="no-referrer"
                onError={() => setHeroError(true)}
                className="w-full h-full lg:h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#006633] via-[#0B110E] to-[#D21034] text-white text-center">
                <span className="font-display text-3xl font-bold tracking-tight">ALGERIA SPORTS</span>
                <span className="text-sm text-white/80 mt-2">{t.hero.imgAlt}</span>
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
            <div className="absolute bottom-4 inset-x-4 sm:inset-x-6 flex items-end justify-between gap-4 text-white">
              <p className="font-display text-base sm:text-lg font-bold tracking-tight">
                ALGERIA SPORTS
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width 4-Column KPI Strip */}
      <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.kpi.totalMatches}
          </p>
          <p className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#0F1714] dark:text-white">
            {totalMatches}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.kpi.liveNow}
          </p>
          <p
            className={`mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums ${
              liveCount > 0
                ? 'text-[#D21034] dark:text-rose-400'
                : 'text-[#0F1714] dark:text-white'
            }`}
          >
            {liveCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.kpi.dzFixtures}
          </p>
          <p className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#006633] dark:text-emerald-400">
            {dzCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.kpi.followedClubs}
          </p>
          <p className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#0F1714] dark:text-white">
            {favoritesCount}
          </p>
        </div>
      </div>
    </section>
  );
}
