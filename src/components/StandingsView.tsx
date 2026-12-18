import { useEffect, useState } from 'react';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import { loadStandingsWithFallback } from '../services/sportsClientApi';
import type { LeagueId, StandingsResponse } from '../types/sports';
import { ClubBadge } from './ClubBadge';

interface StandingsViewProps {
  lang: AppLang;
}

const STANDINGS_LEAGUES: Array<{
  id: Exclude<LeagueId, 'all'>;
  ar: string;
  fr: string;
  en: string;
}> = [
  { id: 'dz.1', ar: 'الرابطة المحترفة 1', fr: 'Ligue 1 Mobilis', en: 'Ligue 1 Mobilis' },
  { id: 'eng.1', ar: 'الدوري الإنجليزي', fr: 'Premier League', en: 'Premier League' },
  { id: 'esp.1', ar: 'الدوري الإسباني', fr: 'La Liga', en: 'La Liga' },
  { id: 'fra.1', ar: 'الدوري الفرنسي', fr: 'Ligue 1 France', en: 'Ligue 1 France' },
  { id: 'ita.1', ar: 'الدوري الإيطالي', fr: 'Serie A', en: 'Serie A' },
  { id: 'uefa.champions', ar: 'أبطال أوروبا', fr: 'Champions League', en: 'Champions League' },
];

export function StandingsView({ lang }: StandingsViewProps) {
  const t = TRANSLATIONS[lang];
  const [leagueId, setLeagueId] = useState<Exclude<LeagueId, 'all'>>('dz.1');
  const [data, setData] = useState<StandingsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadStandingsWithFallback(leagueId)
      .then((json: StandingsResponse) => {
        if (!cancelled) setData(json);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [leagueId]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F1714] dark:text-white">
              {t.standings.title}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {t.standings.subtitle}
            </p>
          </div>
          {data?.season && (
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
              {data.season}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-100 dark:border-emerald-950/60">
          {STANDINGS_LEAGUES.map((l) => {
            const active = leagueId === l.id;
            const label = lang === 'ar' ? l.ar : lang === 'fr' ? l.fr : l.en;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => setLeagueId(l.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#006633] text-white dark:bg-emerald-600'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-emerald-950/50'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table Container */}
      <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3" aria-busy="true">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-10 rounded-lg bg-slate-100 dark:bg-emerald-950/30 animate-pulse"
              />
            ))}
          </div>
        ) : !data || data.rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {t.standings.emptyTable}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-emerald-950/70 bg-slate-50/80 dark:bg-[#0F1713] text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 text-start w-12">{t.standings.rank}</th>
                  <th className="py-3 px-3 text-start">{t.standings.club}</th>
                  <th className="py-3 px-3 text-end font-mono tabular-nums">{t.standings.played}</th>
                  <th className="py-3 px-3 text-end font-mono tabular-nums">{t.standings.won}</th>
                  <th className="py-3 px-3 text-end font-mono tabular-nums">{t.standings.drawn}</th>
                  <th className="py-3 px-3 text-end font-mono tabular-nums">{t.standings.lost}</th>
                  <th className="py-3 px-3 text-end font-mono tabular-nums">{t.standings.gd}</th>
                  <th className="py-3 px-4 text-end font-mono tabular-nums text-[#0F1714] dark:text-white">
                    {t.standings.points}
                  </th>
                  <th className="py-3 px-4 text-end hidden md:table-cell">{t.standings.form}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-emerald-950/50">
                {data.rows.map((row) => {
                  const clubName = lang === 'ar' ? row.teamNameAr : row.teamName;
                  const rankColor =
                    row.zone === 'champions'
                      ? 'text-[#006633] dark:text-emerald-400 font-bold'
                      : row.zone === 'relegation'
                      ? 'text-[#D21034] dark:text-rose-400 font-bold'
                      : 'text-slate-500 dark:text-slate-400 font-semibold';

                  return (
                    <tr
                      key={row.teamId + row.rank}
                      className="hover:bg-slate-50/80 dark:hover:bg-emerald-950/30 transition-colors"
                    >
                      <td className={`py-3 px-4 font-mono tabular-nums text-xs ${rankColor}`}>
                        {row.rank}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5 min-w-[160px]">
                          <ClubBadge
                            name={row.teamName}
                            shortName={row.shortName}
                            logo={row.logo}
                            size="sm"
                          />
                          <span className="font-semibold text-[#0F1714] dark:text-white truncate">
                            {clubName}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {row.played}
                      </td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {row.won}
                      </td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {row.drawn}
                      </td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {row.lost}
                      </td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                      </td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums font-bold text-[#0F1714] dark:text-white">
                        {row.points}
                      </td>
                      <td className="py-3 px-4 text-end hidden md:table-cell">
                        <div className="inline-flex items-center gap-1 font-mono text-[11px] font-bold">
                          {row.form.map((f, idx) => (
                            <span
                              key={idx}
                              className={`w-5 h-5 rounded inline-flex items-center justify-center ${
                                f === 'W'
                                  ? 'bg-emerald-100 text-[#006633] dark:bg-emerald-950 dark:text-emerald-400'
                                  : f === 'D'
                                  ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                  : 'bg-rose-100 text-[#D21034] dark:bg-rose-950 dark:text-rose-400'
                              }`}
                            >
                              {f}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Legend */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-100 dark:border-emerald-950/60 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-[#006633] dark:text-emerald-400">
            1–2 · {t.standings.championsZone}
          </span>
          <span>3 · {t.standings.continentalZone}</span>
          <span className="font-semibold text-[#D21034] dark:text-rose-400">
            14–16 · {t.standings.relegationZone}
          </span>
        </div>
      </div>
    </section>
  );
}
