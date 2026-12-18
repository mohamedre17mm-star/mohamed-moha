import { Calendar, Shield, Star, Trophy } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { ActiveTab } from './TopBar';

interface MobileTabBarProps {
  lang: AppLang;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export function MobileTabBar({ lang, activeTab, onSelectTab }: MobileTabBarProps) {
  const t = TRANSLATIONS[lang];

  const items: Array<{ id: ActiveTab; label: string; icon: typeof Calendar }> = [
    { id: 'matches', label: t.nav.matches, icon: Calendar },
    { id: 'standings', label: t.nav.standings, icon: Trophy },
    { id: 'fennecs', label: t.nav.fennecs, icon: Shield },
    { id: 'favorites', label: t.nav.favorites, icon: Star },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#0B110E]/95 backdrop-blur-md border-t border-slate-200 dark:border-emerald-950/70 grid grid-cols-4 items-center"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              isActive
                ? 'text-[#006633] dark:text-emerald-400 font-bold'
                : 'text-slate-500 dark:text-slate-400 font-medium'
            }`}
          >
            <Icon className="w-5 h-5" strokeWidth={isActive ? 2.25 : 1.75} />
            <span className="text-[11px] leading-none whitespace-nowrap">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
