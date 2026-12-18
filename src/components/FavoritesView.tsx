import { Star } from 'lucide-react';
import { QUICK_PICK_CLUBS } from '../data/algeriaClubs';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { MatchItem } from '../types/sports';
import { ClubBadge } from './ClubBadge';

interface FavoritesViewProps {
  lang: AppLang;
  favoriteTeamIds: string[];
  matches: MatchItem[];
  onToggleFavorite: (teamName: string) => void;
  onOpenMatch: (match: MatchItem) => void;
  onBrowseMatches: () => void;
}

export function FavoritesView({
  lang,
  favoriteTeamIds,
  matches,
  onToggleFavorite,
  onOpenMatch,
  onBrowseMatches,
}: FavoritesViewProps) {
  const t = TRANSLATIONS[lang];

  const favMatches = matches.filter(
    (m) =>
      favoriteTeamIds.includes(m.home.name) || favoriteTeamIds.includes(m.away.name)
  );

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-5">
      {/* Header + Quick Pick Clubs */}
      <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F1714] dark:text-white">
            {t.favorites.title}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.favorites.subtitle}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-emerald-950/60 space-y-3">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {t.favorites.quickPick}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {QUICK_PICK_CLUBS.map((club) => {
              const followed = favoriteTeamIds.includes(club.name);
              return (
                <button
                  key={club.id}
                  type="button"
                  onClick={() => onToggleFavorite(club.name)}
                  className={`min-h-[48px] px-3 py-2 rounded-xl border text-start flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    followed
                      ? 'border-[#006633] bg-emerald-50/70 dark:bg-emerald-950/40 dark:border-emerald-500'
                      : 'border-slate-200 dark:border-emerald-950/60 bg-slate-50/60 dark:bg-[#0B110E] hover:bg-slate-100 dark:hover:bg-emerald-950/30'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ClubBadge name={club.name} shortName={club.shortName} logo={club.logo} size="sm" />
                    <span className="text-xs font-bold text-[#0F1714] dark:text-white truncate">
                      {lang === 'ar' ? club.nameAr : club.name}
                    </span>
                  </div>
                  <Star
                    className={`w-4 h-4 shrink-0 ${
                      followed ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600'
                    }`}
                    fill={followed ? 'currentColor' : 'none'}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Matches for Favorite Clubs */}
      {favoriteTeamIds.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] p-10 text-center space-y-3">
          <p className="text-base font-bold text-[#0F1714] dark:text-white">
            {t.favorites.emptyTitle}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {t.favorites.emptyDesc}
          </p>
          <button
            type="button"
            onClick={onBrowseMatches}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#006633] text-white text-xs font-bold cursor-pointer"
          >
            {t.favorites.browseMatches}
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-emerald-950/60 bg-slate-50/70 dark:bg-[#0F1713] flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0F1714] dark:text-white">
              {t.favorites.matchesTitle}
            </h3>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {favMatches.length}
            </span>
          </div>

          {favMatches.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.states.noMatchesTitle}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-emerald-950/50">
              {favMatches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onOpenMatch(m)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
                >
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate max-w-[140px]">
                    {lang === 'ar' ? m.leagueNameAr : m.leagueName}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-[#0F1714] dark:text-white">
                      {lang === 'ar' ? m.home.nameAr : m.home.name}
                    </span>
                    <span className="font-mono text-sm font-bold tabular-nums px-2.5 py-0.5 rounded bg-slate-100 dark:bg-[#0B110E] text-[#0F1714] dark:text-white">
                      {m.status === 'scheduled'
                        ? m.kickoffTime
                        : `${m.home.score ?? 0} - ${m.away.score ?? 0}`}
                    </span>
                    <span className="text-sm font-bold text-[#0F1714] dark:text-white">
                      {lang === 'ar' ? m.away.nameAr : m.away.name}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-[#006633] dark:text-emerald-400 shrink-0">
                    {m.minuteDisplay}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
