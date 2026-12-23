import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Sparkles, RefreshCw, AlertCircle, Trophy } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import { loadStandingsWithFallback, predictMatchWithAI } from '../services/sportsClientApi';
import type { MatchItem, MatchPredictionResult, StandingRow } from '../types/sports';
import { computeStatPrediction } from '../utils/statPredictions';
import { ClubBadge } from './ClubBadge';
import type { EntityDetailPayload } from './EntityDetailModal';
import { LeaderboardView } from './LeaderboardView';

interface PredictionsViewProps {
  lang: AppLang;
  matches: MatchItem[];
  onOpenMatch: (match: MatchItem) => void;
  onSelectEntity?: (entity: EntityDetailPayload) => void;
}

const CACHE_KEY = 'algeria_sports_ai_predictions_v1';

function readPredictionsCache(): Record<string, MatchPredictionResult> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, MatchPredictionResult>) : {};
  } catch {
    return {};
  }
}

function writePredictionsCache(map: Record<string, MatchPredictionResult>): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function PredictionsView({ lang, matches, onOpenMatch, onSelectEntity }: PredictionsViewProps) {
  const t = TRANSLATIONS[lang];
  const isAr = lang === 'ar';
  const [viewMode, setViewMode] = useState<'stats' | 'contest'>('stats');
  const [filter, setFilter] = useState<'all' | 'dz_arab' | 'europe'>('all');
  const [cache, setCache] = useState<Record<string, MatchPredictionResult>>(() =>
    readPredictionsCache()
  );
  const [standingsByLeague, setStandingsByLeague] = useState<Record<string, StandingRow[]>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setErrors({});
  }, [lang]);

  const filteredMatches = useMemo(() => {
    const arabIds = new Set(['dz.1', 'dz.2', 'algeria.nt', 'tun.1', 'mar.1', 'qat.1', 'sau.1']);
    return matches
      .filter((m) => {
        if (filter === 'dz_arab') return arabIds.has(m.leagueId);
        if (filter === 'europe') return !arabIds.has(m.leagueId);
        return true;
      })
      .slice(0, 12);
  }, [matches, filter]);

  // Fetch league standings so instant statistical predictions reflect real table form
  useEffect(() => {
    const needed = Array.from(new Set(filteredMatches.map((m) => m.leagueId))).filter(
      (lid) => !standingsByLeague[lid]
    );
    if (needed.length === 0) return;
    let cancelled = false;
    Promise.all(
      needed.map(async (lid) => {
        try {
          const res = await loadStandingsWithFallback(lid);
          return [lid, res.rows || []] as const;
        } catch {
          return [lid, [] as StandingRow[]] as const;
        }
      })
    ).then((entries) => {
      if (cancelled) return;
      setStandingsByLeague((prev) => {
        const next = { ...prev };
        for (const [lid, rows] of entries) {
          next[lid] = rows;
        }
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [filteredMatches, standingsByLeague]);

  const generatePrediction = useCallback(
    async (match: MatchItem) => {
      const cacheKey = `${match.id}:${lang}`;
      setBusyId(match.id);
      setErrors((prev) => {
        const next = { ...prev };
        delete next[match.id];
        return next;
      });

      const homeName = lang === 'ar' ? match.home.nameAr : match.home.name;
      const awayName = lang === 'ar' ? match.away.nameAr : match.away.name;
      const leagueName =
        lang === 'ar'
          ? match.leagueNameAr
          : lang === 'fr'
          ? match.leagueNameFr
          : match.leagueName;

      try {
        const res = await predictMatchWithAI({
          matchId: match.id,
          homeTeam: homeName,
          awayTeam: awayName,
          leagueName,
          venue: lang === 'ar' && match.venueAr ? match.venueAr : match.venue,
          status: match.status,
          scoreLine:
            match.status !== 'scheduled'
              ? `${match.home.score ?? 0} - ${match.away.score ?? 0}`
              : undefined,
          lang,
        });

        setCache((prev) => {
          const next = { ...prev, [cacheKey]: res };
          writePredictionsCache(next);
          return next;
        });
      } catch (err) {
        const code = (err as Error & { code?: string }).code;
        setErrors((prev) => ({
          ...prev,
          [match.id]:
            code === 'GEMINI_KEY_MISSING' ? t.predictions.needsKeyError : t.predictions.genericError,
        }));
      } finally {
        setBusyId(null);
      }
    },
    [lang, t.predictions.genericError, t.predictions.needsKeyError]
  );

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-5">
      <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0A1628] dark:text-white inline-flex items-center gap-2">
              {viewMode === 'contest' ? (
                <Trophy className="w-5 h-5 text-sky-400" />
              ) : (
                <Sparkles className="w-5 h-5 text-[#1D4ED8] dark:text-sky-400" />
              )}
              {viewMode === 'contest'
                ? isAr
                  ? 'مسابقة التوقعات والمتصدرين'
                  : lang === 'fr'
                  ? 'Concours & Classement'
                  : 'Contest & Leaderboard'
                : t.predictions.title}
            </h2>
            <p className="text-sm text-[#526277] dark:text-[#94A3B8] mt-1">
              {viewMode === 'contest'
                ? isAr
                  ? 'توقّع النتائج الدقيقة للمباريات وتصدّر ترتيب الجماهير.'
                  : 'Predict exact scores and climb the fan leaderboard.'
                : t.predictions.subtitle}
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.07] self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('stats')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                viewMode === 'stats'
                  ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                  : 'text-[#526277] dark:text-[#94A3B8]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isAr ? 'التوقعات الذكية' : 'Match Odds'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('contest')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                viewMode === 'contest'
                  ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                  : 'text-[#526277] dark:text-[#94A3B8]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              {isAr ? 'المسابقة والمتصدرين' : 'Leaderboard'}
            </button>
          </div>
        </div>

        {viewMode === 'stats' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-black/[0.05] dark:border-white/[0.06]">
            {(
              [
                {
                  id: 'all',
                  label: lang === 'ar' ? 'كل المواجهات' : lang === 'fr' ? 'Tous' : 'All Fixtures',
                },
                {
                  id: 'dz_arab',
                  label:
                    lang === 'ar'
                      ? 'الجزائر والبطولات العربية'
                      : lang === 'fr'
                      ? 'Algérie & Ligues Arabes'
                      : 'Algeria & Arab Leagues',
                },
                {
                  id: 'europe',
                  label:
                    lang === 'ar'
                      ? 'أوروبا والعالم'
                      : lang === 'fr'
                      ? 'Europe & Monde'
                      : 'Europe & World',
                },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                      : 'text-[#526277] dark:text-[#CBD5E1] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {viewMode === 'contest' ? (
        <LeaderboardView lang={lang} matches={matches} onOpenMatch={onOpenMatch} />
      ) : (
        <>

      {filteredMatches.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] p-12 text-center">
          <p className="text-sm text-[#526277] dark:text-[#94A3B8]">
            {t.predictions.emptyMatches}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMatches.map((match) => {
            const homeName = lang === 'ar' ? match.home.nameAr : match.home.name;
            const awayName = lang === 'ar' ? match.away.nameAr : match.away.name;
            const leagueLabel =
              lang === 'ar'
                ? match.leagueNameAr
                : lang === 'fr'
                ? match.leagueNameFr
                : match.leagueName;
            const cachedPred = cache[`${match.id}:${lang}`];
            const statPred = computeStatPrediction(
              match,
              lang,
              standingsByLeague[match.leagueId] || []
            );
            const pred = cachedPred || statPred;
            const isAiPred = Boolean(cachedPred);
            const isBusy = busyId === match.id;
            const errMsg = errors[match.id];

            return (
              <article
                key={match.id}
                className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] p-5 flex flex-col gap-4"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#1D4ED8] dark:text-sky-400 truncate">
                    {leagueLabel}
                  </span>
                  <span className="font-mono tabular-nums text-[#526277] dark:text-[#94A3B8] shrink-0">
                    {match.status === 'live'
                      ? `${t.status.live} ${match.minuteDisplay}`
                      : match.kickoffTime}
                  </span>
                </div>

                {/* Matchup Header */}
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 w-full">
                  <button
                    type="button"
                    onClick={() =>
                      onSelectEntity?.({
                        kind: 'club',
                        name: match.home.name,
                        nameAr: match.home.nameAr,
                        shortName: match.home.shortName,
                        logo: match.home.logo,
                        leagueId: match.leagueId,
                      })
                    }
                    className="flex flex-col items-center gap-1.5 text-center min-w-0 cursor-pointer group"
                  >
                    <ClubBadge
                      name={match.home.name}
                      shortName={match.home.shortName}
                      logo={match.home.logo}
                      size="md"
                    />
                    <span className="text-xs sm:text-sm font-bold text-[#0A1628] dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-[#38BDF8] leading-tight break-words max-w-full">
                      {homeName}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenMatch(match)}
                    className="px-3.5 py-2 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] hover:bg-[#1D4ED8]/12 dark:hover:bg-[#38BDF8]/12 text-center cursor-pointer transition-colors"
                  >
                    <span className="font-mono text-sm font-bold tabular-nums text-[#0A1628] dark:text-white">
                      {match.status === 'scheduled'
                        ? 'VS'
                        : `${match.home.score ?? 0} - ${match.away.score ?? 0}`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSelectEntity?.({
                        kind: 'club',
                        name: match.away.name,
                        nameAr: match.away.nameAr,
                        shortName: match.away.shortName,
                        logo: match.away.logo,
                        leagueId: match.leagueId,
                      })
                    }
                    className="flex flex-col items-center gap-1.5 text-center min-w-0 cursor-pointer group"
                  >
                    <ClubBadge
                      name={match.away.name}
                      shortName={match.away.shortName}
                      logo={match.away.logo}
                      size="md"
                    />
                    <span className="text-xs sm:text-sm font-bold text-[#0A1628] dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-[#38BDF8] leading-tight break-words max-w-full">
                      {awayName}
                    </span>
                  </button>
                </div>

                {/* Error Feedback */}
                {errMsg && (
                  <div className="rounded-xl border border-sky-300/70 dark:border-blue-700/50 bg-blue-50 dark:bg-blue-950/30 p-3 text-xs text-sky-800 dark:text-sky-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errMsg}</span>
                  </div>
                )}

                {/* Prediction Result (always active via statistical engine, upgradeable with AI) */}
                <div className="space-y-3 pt-3 border-t border-black/[0.05] dark:border-white/[0.06]">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-[#526277] dark:text-[#94A3B8]">
                      {isAiPred
                        ? isAr
                          ? 'تحليل ذكاء اصطناعي'
                          : 'AI Analysis'
                        : isAr
                        ? 'نموذج إحصائي فوري'
                        : 'Statistical Model'}
                    </span>
                    <span className="text-[#1D4ED8] dark:text-sky-400">
                      {t.predictions.confidence}:{' '}
                      <strong className="font-mono tabular-nums">{pred.confidencePct}%</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] p-2.5">
                      <p className="text-[11px] text-[#526277] dark:text-[#94A3B8]">
                        {t.predictions.homeWin}
                      </p>
                      <p className="font-mono text-lg font-bold tabular-nums text-[#1D4ED8] dark:text-sky-400">
                        {pred.homeWinPct}%
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] p-2.5">
                      <p className="text-[11px] text-[#526277] dark:text-[#94A3B8]">
                        {t.predictions.draw}
                      </p>
                      <p className="font-mono text-lg font-bold tabular-nums text-slate-700 dark:text-slate-200">
                        {pred.drawPct}%
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] p-2.5">
                      <p className="text-[11px] text-[#526277] dark:text-[#94A3B8]">
                        {t.predictions.awayWin}
                      </p>
                      <p className="font-mono text-lg font-bold tabular-nums text-[#BE123C] dark:text-rose-400">
                        {pred.awayWinPct}%
                      </p>
                    </div>
                  </div>

                  <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex gap-0.5">
                    <div
                      className="h-full bg-[#1D4ED8] dark:bg-sky-400"
                      style={{ width: `${pred.homeWinPct}%` }}
                    />
                    <div
                      className="h-full bg-slate-400 dark:bg-slate-500"
                      style={{ width: `${pred.drawPct}%` }}
                    />
                    <div
                      className="h-full bg-[#BE123C] dark:bg-rose-500"
                      style={{ width: `${pred.awayWinPct}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#526277] dark:text-[#CBD5E1]">
                      {t.predictions.predictedScore}:{' '}
                      <strong className="font-mono tabular-nums text-[#0A1628] dark:text-white">
                        {pred.predictedScore}
                      </strong>
                    </span>
                    <span className="text-[#1D4ED8] dark:text-sky-400 font-bold">
                      {t.predictions.recommendedPick}: {pred.recommendedPick}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#070D19] text-slate-700 dark:text-slate-300">
                      {pred.bothTeamsToScore ? t.predictions.bttsYes : t.predictions.bttsNo}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#070D19] text-slate-700 dark:text-slate-300">
                      {pred.over25Goals ? t.predictions.over25Yes : t.predictions.under25}
                    </span>
                  </div>

                  {pred.reasoning && (
                    <p className="text-xs text-[#526277] dark:text-[#CBD5E1] leading-relaxed">
                      <strong className="text-[#0A1628] dark:text-white">
                        {t.predictions.reasoningTitle}:{' '}
                      </strong>
                      {pred.reasoning}
                    </p>
                  )}

                  {pred.keyPlayers.length > 0 && (
                    <p className="text-[11px] text-[#526277] dark:text-[#94A3B8]">
                      <strong className="text-[#0A1628] dark:text-white">
                        {t.predictions.keyPlayers}:{' '}
                      </strong>
                      {pred.keyPlayers.join(' · ')}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => generatePrediction(match)}
                      className="min-h-[38px] px-3 rounded-lg border border-slate-200/75 dark:border-white/[0.07] bg-[#F3F5F9] dark:bg-[#070D19] text-xs font-bold text-[#1D4ED8] dark:text-sky-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isAiPred ? (
                        <RefreshCw className="w-3.5 h-3.5" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      {isBusy
                        ? t.predictions.generating
                        : isAiPred
                        ? t.predictions.refreshBtn
                        : isAr
                        ? 'تحديث بالذكاء الاصطناعي'
                        : 'Enhance with AI'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
        </>
      )}
    </section>
  );
}
