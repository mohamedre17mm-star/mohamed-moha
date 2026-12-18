import { RefreshCw, Search, Star } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { LeagueId, MatchItem } from '../types/sports';
import { ClubBadge } from './ClubBadge';

interface MatchListProps {
  lang: AppLang;
  selectedDate: string;
  dateOptions: Array<{ iso: string; dayShort: string; dayNum: string; specialLabel?: string }>;
  selectedLeague: LeagueId;
  searchQuery: string;
  onlyLive: boolean;
  loading: boolean;
  error: string | null;
  matches: MatchItem[];
  favoriteTeamIds: string[];
  onSelectDate: (iso: string) => void;
  onSelectLeague: (league: LeagueId) => void;
  onChangeSearch: (q: string) => void;
  onToggleOnlyLive: () => void;
  onRefresh: () => void;
  onToggleFavorite: (teamKey: string) => void;
  onOpenMatch: (match: MatchItem) => void;
  onResetFilters: () => void;
}

const LEAGUE_TABS: Array<{ id: LeagueId; ar: string; fr: string; en: string }> = [
  { id: 'all', ar: 'كل البطولات', fr: 'Toutes', en: 'All' },
  { id: 'algeria.nt', ar: 'المنتخب الوطني', fr: 'Algérie EN', en: 'Algeria NT' },
  { id: 'uefa.champions', ar: 'أبطال أوروبا', fr: 'UCL', en: 'UCL' },
  { id: 'uefa.europa', ar: 'الدوري الأوروبي', fr: 'Europa League', en: 'Europa League' },
  { id: 'uefa.europa.conf', ar: 'المؤتمر الأوروبي', fr: 'Conference', en: 'Conference' },
  { id: 'eng.1', ar: 'الإنجليزي', fr: 'Premier League', en: 'Premier League' },
  { id: 'eng.league_cup', ar: 'كأس الرابطة', fr: 'EFL Cup', en: 'EFL Cup' },
  { id: 'esp.1', ar: 'الإسباني', fr: 'La Liga', en: 'La Liga' },
  { id: 'esp.copa_del_rey', ar: 'كأس ملك إسبانيا', fr: 'Copa del Rey', en: 'Copa del Rey' },
  { id: 'fra.1', ar: 'الفرنسي', fr: 'Ligue 1 FR', en: 'Ligue 1 FR' },
  { id: 'ita.1', ar: 'الإيطالي', fr: 'Serie A', en: 'Serie A' },
  { id: 'ger.1', ar: 'الألماني', fr: 'Bundesliga', en: 'Bundesliga' },
  { id: 'caf.champions', ar: 'أبطال أفريقيا', fr: 'CAF CL', en: 'CAF CL' },
];

export function MatchList({
  lang,
  selectedDate,
  dateOptions,
  selectedLeague,
  searchQuery,
  onlyLive,
  loading,
  error,
  matches,
  favoriteTeamIds,
  onSelectDate,
  onSelectLeague,
  onChangeSearch,
  onToggleOnlyLive,
  onRefresh,
  onToggleFavorite,
  onOpenMatch,
  onResetFilters,
}: MatchListProps) {
  const t = TRANSLATIONS[lang];

  const filteredMatches = matches.filter((m) => {
    if (selectedLeague !== 'all' && m.leagueId !== selectedLeague) return false;
    if (onlyLive && m.status !== 'live') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const hay = `${m.home.name} ${m.home.nameAr} ${m.away.name} ${m.away.nameAr} ${m.leagueName} ${m.leagueNameAr}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // Group matches by leagueId preserving display order
  const groups: Array<{
    leagueId: string;
    title: string;
    country: string;
    items: MatchItem[];
  }> = [];

  for (const match of filteredMatches) {
    let grp = groups.find((g) => g.leagueId === match.leagueId);
    if (!grp) {
      const title =
        lang === 'ar'
          ? match.leagueNameAr
          : lang === 'fr'
          ? match.leagueNameFr
          : match.leagueName;
      grp = {
        leagueId: match.leagueId,
        title,
        country: match.country,
        items: [],
      };
      groups.push(grp);
    }
    grp.items.push(match);
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-5">
      {/* Controls Bar: Date Scroller + Search + Live Filter + Refresh */}
      <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Horizontal Date Scroller */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {dateOptions.map((d) => {
              const active = d.iso === selectedDate;
              return (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => onSelectDate(d.iso)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex flex-col items-center justify-center cursor-pointer ${
                    active
                      ? 'bg-[#006633] text-white dark:bg-emerald-600'
                      : 'bg-slate-100 dark:bg-[#0B110E] text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-emerald-950/50'
                  }`}
                >
                  <span>{d.specialLabel || d.dayShort}</span>
                  <span className="font-mono tabular-nums text-[11px] opacity-85">
                    {d.dayNum}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Live Toggle & Refresh */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onChangeSearch(e.target.value)}
                placeholder={t.filters.searchPlaceholder}
                className="w-full min-h-[44px] ps-9 pe-3 rounded-xl border border-slate-200 dark:border-emerald-950/70 bg-slate-50 dark:bg-[#0B110E] text-sm text-[#0F1714] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#006633]"
              />
            </div>

            <button
              type="button"
              onClick={onToggleOnlyLive}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                onlyLive
                  ? 'bg-[#D21034] border-[#D21034] text-white'
                  : 'bg-slate-50 dark:bg-[#0B110E] border-slate-200 dark:border-emerald-950/70 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-emerald-950/50'
              }`}
            >
              {t.filters.onlyLive}
            </button>

            <button
              type="button"
              onClick={onRefresh}
              aria-label={t.filters.refresh}
              className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-slate-200 dark:border-emerald-950/70 bg-slate-50 dark:bg-[#0B110E] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-emerald-950/50 transition-colors inline-flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{t.filters.refresh}</span>
            </button>
          </div>
        </div>

        {/* Competition Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-100 dark:border-emerald-950/50">
          {LEAGUE_TABS.filter(
            (tab) =>
              tab.id === 'all' ||
              tab.id === selectedLeague ||
              matches.some((m) => m.leagueId === tab.id)
          ).map((tab) => {
            const active = selectedLeague === tab.id;
            const label = lang === 'ar' ? tab.ar : lang === 'fr' ? tab.fr : tab.en;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectLeague(tab.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0F1714] text-white dark:bg-emerald-500 dark:text-[#0B110E]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-emerald-950/50'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading / Error / Empty / Match Groups */}
      {loading && matches.length === 0 ? (
        <div className="space-y-3" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-20 rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] animate-pulse"
            />
          ))}
        </div>
      ) : error && matches.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] p-10 text-center space-y-3">
          <p className="text-base font-bold text-[#0F1714] dark:text-white">{t.states.errorLoad}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{error}</p>
          <button
            type="button"
            onClick={onRefresh}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#006633] text-white text-xs font-bold cursor-pointer"
          >
            {t.states.retry}
          </button>
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] p-10 text-center space-y-3">
          <p className="text-base font-bold text-[#0F1714] dark:text-white">
            {t.states.noMatchesTitle}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t.states.noMatchesDesc}
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#006633] text-white text-xs font-bold cursor-pointer"
          >
            {t.states.resetFilters}
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <div
              key={group.leagueId}
              className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] overflow-hidden"
            >
              {/* Competition Header — unboxed clean typography */}
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-emerald-950/60 bg-slate-50/70 dark:bg-[#0F1713] flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0F1714] dark:text-white truncate">
                  <span>{group.title}</span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {group.country}
                  </span>
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                  {group.items.length}
                </span>
              </div>

              {/* Match Rows */}
              <div className="divide-y divide-slate-100 dark:divide-emerald-950/50">
                {group.items.map((match) => {
                  const homeName = lang === 'ar' ? match.home.nameAr : match.home.name;
                  const awayName = lang === 'ar' ? match.away.nameAr : match.away.name;
                  const isHomeFav = favoriteTeamIds.includes(match.home.name);
                  const isAwayFav = favoriteTeamIds.includes(match.away.name);
                  const hasFav = isHomeFav || isAwayFav;

                  return (
                    <div
                      key={match.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => onOpenMatch(match)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onOpenMatch(match);
                        }
                      }}
                      className="w-full px-4 sm:px-5 py-3.5 hover:bg-slate-50/90 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#006633]"
                    >
                      <div className="flex items-center justify-between gap-3 sm:gap-5">
                        {/* Time / Status Column */}
                        <div className="w-16 sm:w-20 shrink-0 flex flex-col items-start">
                          {match.status === 'live' ? (
                            <span className="font-mono text-xs font-bold tabular-nums text-[#D21034] dark:text-rose-400">
                              {t.status.live} {match.minuteDisplay}
                            </span>
                          ) : match.status === 'finished' ? (
                            <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                              {t.status.finished}
                            </span>
                          ) : (
                            <span className="font-mono text-xs font-semibold tabular-nums text-[#006633] dark:text-emerald-400">
                              {match.kickoffTime}
                            </span>
                          )}
                          {match.round && (
                            <span className="text-[11px] text-slate-400 dark:text-slate-500 truncate max-w-full">
                              {match.round}
                            </span>
                          )}
                        </div>

                        {/* Teams & Scoreboard Core */}
                        <div className="flex-1 min-w-0 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
                          {/* Home Team */}
                          <div className="flex items-center justify-end gap-2.5 min-w-0">
                            <span
                              className={`text-sm sm:text-base truncate text-end ${
                                match.home.winner
                                  ? 'font-bold text-[#0F1714] dark:text-white'
                                  : 'font-semibold text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              {homeName}
                            </span>
                            <ClubBadge
                              name={match.home.name}
                              shortName={match.home.shortName}
                              logo={match.home.logo}
                              size="sm"
                            />
                          </div>

                          {/* Center Score Box */}
                          <div className="px-2.5 sm:px-3.5 py-1 rounded-lg bg-slate-100 dark:bg-[#0B110E] border border-slate-200/70 dark:border-emerald-950/60 min-w-[68px] text-center">
                            {match.status === 'scheduled' ? (
                              <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                                vs
                              </span>
                            ) : (
                              <span
                                className={`font-mono text-base sm:text-lg font-bold tabular-nums tracking-tight ${
                                  match.status === 'live'
                                    ? 'text-[#D21034] dark:text-rose-400'
                                    : 'text-[#0F1714] dark:text-white'
                                }`}
                              >
                                {match.home.score ?? 0} - {match.away.score ?? 0}
                              </span>
                            )}
                          </div>

                          {/* Away Team */}
                          <div className="flex items-center justify-start gap-2.5 min-w-0">
                            <ClubBadge
                              name={match.away.name}
                              shortName={match.away.shortName}
                              logo={match.away.logo}
                              size="sm"
                            />
                            <span
                              className={`text-sm sm:text-base truncate text-start ${
                                match.away.winner
                                  ? 'font-bold text-[#0F1714] dark:text-white'
                                  : 'font-semibold text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              {awayName}
                            </span>
                          </div>
                        </div>

                        {/* Favorite Toggle */}
                        <button
                          type="button"
                          aria-label={`Favorite ${match.home.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(match.home.name);
                          }}
                          className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                            hasFav
                              ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                              : 'text-slate-300 dark:text-slate-600 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-emerald-950/40'
                          }`}
                        >
                          <Star className="w-4 h-4" fill={hasFav ? 'currentColor' : 'none'} />
                        </button>
                      </div>

                      {/* Quiet unboxed metadata line */}
                      {(match.venue || match.broadcast || match.algerianSpotlight) && (
                        <div className="mt-1.5 ps-0 sm:ps-24 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {match.algerianSpotlight && (
                            <>
                              <span className="font-semibold text-[#006633] dark:text-emerald-400">
                                {match.algerianSpotlight}
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span>
                            {lang === 'ar' && match.venueAr ? match.venueAr : match.venue}
                          </span>
                          {match.broadcast && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{match.broadcast}</span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
