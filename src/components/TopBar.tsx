import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';

export type ActiveTab = 'matches' | 'standings' | 'fennecs' | 'favorites';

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

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'matches', label: t.nav.matches },
    { id: 'standings', label: t.nav.standings },
    { id: 'fennecs', label: t.nav.fennecs },
    { id: 'favorites', label: t.nav.favorites },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-emerald-950/70 bg-[#F8FAF9]/90 dark:bg-[#0B110E]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('matches');
          }}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#006633] dark:text-emerald-400 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006633] rounded-sm"
        >
          ALGERIA SPORTS
        </a>

        {/* Zone 2: 4 clean single-line text navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-semibold"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006633] ${
                  isActive
                    ? 'border-[#006633] dark:border-emerald-400 text-[#0F1714] dark:text-white'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-[#0F1714] dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleLiveCta}
            className={`px-4 py-2 min-h-[40px] text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#D21034] ${
              onlyLive && activeTab === 'matches'
                ? 'bg-[#D21034] text-white hover:bg-[#b30d2c]'
                : 'bg-[#006633] text-white hover:bg-[#005229] dark:bg-emerald-600 dark:hover:bg-emerald-500'
            }`}
          >
            {t.nav.liveCta}
          </button>
        </div>
      </div>
    </header>
  );
}
