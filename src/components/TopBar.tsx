import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';

export type ActiveTab =
  | 'matches'
  | 'leagues'
  | 'channels'
  | 'standings'
  | 'predictions'
  | 'news'
  | 'fennecs'
  | 'favorites';

interface TopBarProps {
  lang: AppLang;
  activeTab: ActiveTab;
  onlyLive: boolean;
  onSelectTab: (tab: ActiveTab) => void;
  onToggleLiveCta: () => void;
}

export function TopBar({
  lang,
  activeTab,
  onlyLive,
  onSelectTab,
  onToggleLiveCta,
}: TopBarProps) {
  const t = TRANSLATIONS[lang];
  const isAr = lang === 'ar';

  const navItems: Array<{ id: ActiveTab; label: string; isLive?: boolean }> = [
    { id: 'matches', label: isAr ? 'الرئيسية' : lang === 'fr' ? 'Accueil' : 'Home' },
    {
      id: 'leagues',
      label: isAr ? 'البطولات' : lang === 'fr' ? 'Compétitions' : 'Leagues',
    },
    {
      id: 'channels',
      label: isAr ? 'مباشر' : 'Live TV',
      isLive: true,
    },
    { id: 'news', label: t.nav.news },
    { id: 'fennecs', label: t.nav.fennecs },
  ];

  const isLeaguesGroupActive = activeTab === 'leagues' || activeTab === 'standings';

  return (
    <header className="hidden md:block sticky top-0 z-30 bg-white/90 dark:bg-[#05060F]/88 backdrop-blur-xl border-b border-slate-200/80 dark:border-indigo-300/12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Crisp Geometric Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('matches');
          }}
          className="inline-flex items-center gap-2.5 font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#0A1026] dark:text-white whitespace-nowrap shrink-0"
        >
          <span
            className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#6366F1] to-[#3B82F6] text-white flex items-center justify-center text-xs font-black shadow-sm shadow-indigo-500/40 shrink-0"
            aria-hidden="true"
          >
            DZ
          </span>
          <span>
            ALGERIA{' '}
            <span className="bg-gradient-to-r from-[#6366F1] to-[#38BDF8] dark:from-[#A5B4FC] dark:to-[#60A5FA] bg-clip-text text-transparent">
              SPORTS
            </span>
          </span>
        </a>

        {/* Zone 2: Clean Single-Line Navigation */}
        <nav
          aria-label="Primary"
          className="flex items-center gap-6 lg:gap-8 text-[13.5px] font-bold h-full"
        >
          {navItems.map((item) => {
            const isActive =
              item.id === 'leagues' ? isLeaguesGroupActive : activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative h-full inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? item.isLive
                      ? 'text-[#E11D48] dark:text-[#FF3B5C]'
                      : 'text-[#4F46E5] dark:text-[#A5B4FC]'
                    : 'text-[#4F5D80] dark:text-[#98A2CC] hover:text-[#0A1026] dark:hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    className={`absolute bottom-0 inset-x-0 h-[3px] rounded-t-full ${
                      item.isLive
                        ? 'bg-[#E11D48] dark:bg-[#FF3B5C]'
                        : 'bg-gradient-to-r from-[#6366F1] to-[#3B82F6]'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Live CTA */}
        <button
          type="button"
          onClick={onToggleLiveCta}
          className={`px-4 min-h-[40px] text-xs font-extrabold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] inline-flex items-center gap-2 ${
            onlyLive && activeTab === 'matches'
              ? 'bg-[#E11D48] hover:bg-[#BE123C] text-white'
              : 'bg-gradient-to-r from-[#4F46E5] to-[#3B82F6] hover:from-[#4338CA] hover:to-[#2563EB] text-white shadow-sm shadow-indigo-500/30'
          }`}
        >
          {onlyLive && activeTab === 'matches' && (
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" aria-hidden="true" />
          )}
          <span>{t.nav.liveCta}</span>
        </button>
      </div>
    </header>
  );
}
