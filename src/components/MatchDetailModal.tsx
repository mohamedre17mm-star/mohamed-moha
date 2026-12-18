import { useEffect, useState } from 'react';
import { MapPin, Star, Tv, X } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { HeadToHeadSummary, MatchItem, MatchStat } from '../types/sports';
import { ClubBadge } from './ClubBadge';

interface MatchDetailModalProps {
  lang: AppLang;
  match: MatchItem | null;
  favoriteTeamIds: string[];
  onClose: () => void;
  onToggleFavorite: (teamName: string) => void;
}

const STADIUM_IMAGE = '/src/assets/images/algeria_stadium_night_1797532198846.jpg';

export function MatchDetailModal({
  lang,
  match,
  favoriteTeamIds,
  onClose,
  onToggleFavorite,
}: MatchDetailModalProps) {
  const t = TRANSLATIONS[lang];
  const [innerTab, setInnerTab] = useState<'timeline' | 'stats' | 'h2h' | 'lineups'>('timeline');
  const [loadingExtra, setLoadingExtra] = useState(false);
  const [extraStats, setExtraStats] = useState<MatchStat[]>([]);
  const [homeLineup, setHomeLineup] = useState<string[]>([]);
  const [awayLineup, setAwayLineup] = useState<string[]>([]);
  const [referee, setReferee] = useState<string | undefined>();
  const [h2h, setH2h] = useState<HeadToHeadSummary | null>(null);
  const [loadingH2h, setLoadingH2h] = useState(false);
  const [stadiumImgErr, setStadiumImgErr] = useState(false);

  useEffect(() => {
    if (!match) return;
    setInnerTab('timeline');
    setExtraStats(match.stats || []);
    setHomeLineup([]);
    setAwayLineup([]);
    setReferee(undefined);
    setH2h(null);

    let cancelled = false;
    const [leaguePart, eventPart] = match.id.split(':');

    const loadFallbackH2h = () => {
      setLoadingH2h(true);
      fetch(
        `/api/h2h?home=${encodeURIComponent(match.home.name)}&away=${encodeURIComponent(
          match.away.name
        )}&leagueId=${encodeURIComponent(match.leagueId)}`
      )
        .then((r) => r.json())
        .then((data: HeadToHeadSummary) => {
          if (!cancelled && data && Array.isArray(data.meetings)) {
            setH2h(data);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setLoadingH2h(false);
        });
    };

    if (match.source === 'live' && eventPart && leaguePart !== 'dz.1') {
      setLoadingExtra(true);
      fetch(
        `/api/match/${encodeURIComponent(leaguePart)}/${encodeURIComponent(
          eventPart
        )}?home=${encodeURIComponent(match.home.name)}&away=${encodeURIComponent(
          match.away.name
        )}`
      )
        .then((r) => r.json())
        .then((data) => {
          if (cancelled) return;
          if (Array.isArray(data.stats) && data.stats.length > 0) {
            setExtraStats(data.stats);
          }
          if (Array.isArray(data.homeLineup)) setHomeLineup(data.homeLineup);
          if (Array.isArray(data.awayLineup)) setAwayLineup(data.awayLineup);
          if (data.referee) setReferee(data.referee);
          if (data.h2h && Array.isArray(data.h2h.meetings) && data.h2h.meetings.length > 0) {
            setH2h(data.h2h);
          } else {
            loadFallbackH2h();
          }
        })
        .catch(() => {
          if (!cancelled) loadFallbackH2h();
        })
        .finally(() => {
          if (!cancelled) setLoadingExtra(false);
        });
    } else {
      loadFallbackH2h();
    }

    return () => {
      cancelled = true;
    };
  }, [match]);

  useEffect(() => {
    if (!match) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [match, onClose]);

  if (!match) return null;

  const homeName = lang === 'ar' ? match.home.nameAr : match.home.name;
  const awayName = lang === 'ar' ? match.away.nameAr : match.away.name;
  const leagueName =
    lang === 'ar'
      ? match.leagueNameAr
      : lang === 'fr'
      ? match.leagueNameFr
      : match.leagueName;

  const statLabels: Record<MatchStat['labelKey'], string> = {
    possession: t.match.possession,
    shots: t.match.shots,
    shotsOnTarget: t.match.shotsOnTarget,
    corners: t.match.corners,
    fouls: t.match.fouls,
    passes: t.match.passes,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] overflow-hidden rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#121B16] border border-slate-200 dark:border-emerald-950/70 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto my-2.5 shrink-0" />

        {/* Stadium Scoreboard Banner */}
        <div className="relative h-52 sm:h-56 bg-[#0B110E] text-white shrink-0 overflow-hidden">
          {!stadiumImgErr && (
            <img
              src={STADIUM_IMAGE}
              alt={match.venue}
              referrerPolicy="no-referrer"
              onError={() => setStadiumImgErr(true)}
              className="w-full h-full object-cover opacity-60"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/35" />

          <div className="absolute inset-0 p-4 sm:p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-semibold text-emerald-300 truncate">
                {leagueName}
                {match.round ? ` · ${match.round}` : ''}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.match.close}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              {/* Home */}
              <div className="flex flex-col items-center text-center gap-2">
                <ClubBadge
                  name={match.home.name}
                  shortName={match.home.shortName}
                  logo={match.home.logo}
                  size="lg"
                />
                <div className="flex items-center gap-1">
                  <span className="text-sm sm:text-base font-bold leading-tight">
                    {homeName}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(match.home.name)}
                    aria-label={`Follow ${match.home.name}`}
                    className="p-1 text-amber-400 cursor-pointer"
                  >
                    <Star
                      className="w-3.5 h-3.5"
                      fill={favoriteTeamIds.includes(match.home.name) ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>
              </div>

              {/* Score */}
              <div className="text-center px-3">
                {match.status === 'scheduled' ? (
                  <div className="font-mono text-xl sm:text-2xl font-bold tabular-nums">
                    {match.kickoffTime}
                  </div>
                ) : (
                  <div className="font-mono text-3xl sm:text-4xl font-bold tabular-nums tracking-tight">
                    {match.home.score ?? 0} - {match.away.score ?? 0}
                  </div>
                )}
                <div
                  className={`mt-1 text-xs font-mono font-bold ${
                    match.status === 'live' ? 'text-rose-400' : 'text-emerald-300'
                  }`}
                >
                  {match.status === 'live'
                    ? `${t.status.live} ${match.minuteDisplay}`
                    : match.status === 'finished'
                    ? t.status.finished
                    : t.status.scheduled}
                </div>
              </div>

              {/* Away */}
              <div className="flex flex-col items-center text-center gap-2">
                <ClubBadge
                  name={match.away.name}
                  shortName={match.away.shortName}
                  logo={match.away.logo}
                  size="lg"
                />
                <div className="flex items-center gap-1">
                  <span className="text-sm sm:text-base font-bold leading-tight">
                    {awayName}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(match.away.name)}
                    aria-label={`Follow ${match.away.name}`}
                    className="p-1 text-amber-400 cursor-pointer"
                  >
                    <Star
                      className="w-3.5 h-3.5"
                      fill={favoriteTeamIds.includes(match.away.name) ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Venue & Broadcast line */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-white/80">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {lang === 'ar' && match.venueAr ? match.venueAr : match.venue}
              </span>
              {match.broadcast && (
                <span className="inline-flex items-center gap-1">
                  <Tv className="w-3.5 h-3.5" />
                  {match.broadcast}
                </span>
              )}
              {referee && <span>{referee}</span>}
            </div>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="px-4 sm:px-6 pt-3 border-b border-slate-200 dark:border-emerald-950/60 flex items-center gap-2 overflow-x-auto shrink-0">
          {(
            [
              { id: 'timeline', label: t.match.timeline },
              { id: 'stats', label: t.match.stats },
              { id: 'h2h', label: t.match.h2hTab },
              ...(homeLineup.length > 0 ? [{ id: 'lineups', label: t.match.lineups }] : []),
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setInnerTab(tab.id as 'timeline' | 'stats' | 'h2h' | 'lineups')}
              className={`min-h-[42px] px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                innerTab === tab.id
                  ? 'border-[#006633] dark:border-emerald-400 text-[#0F1714] dark:text-white'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          {loadingExtra && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              {t.match.loadingDetails}
            </p>
          )}

          {innerTab === 'timeline' && (
            <>
              {match.events.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
                  {t.match.noEvents}
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {match.events.map((ev) => {
                    const typeLabel =
                      ev.type === 'goal'
                        ? t.match.goal
                        : ev.type === 'yellow'
                        ? t.match.yellowCard
                        : ev.type === 'red'
                        ? t.match.redCard
                        : t.match.substitution;
                    const sideLabel = ev.teamSide === 'home' ? homeName : awayName;
                    return (
                      <li
                        key={ev.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B110E] border border-slate-200/70 dark:border-emerald-950/60 text-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-xs font-bold tabular-nums text-[#006633] dark:text-emerald-400 w-10 shrink-0">
                            {ev.minute}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-[#0F1714] dark:text-white truncate">
                              {ev.playerName}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {typeLabel} · {sideLabel}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-bold shrink-0 ${
                            ev.type === 'goal'
                              ? 'text-[#006633] dark:text-emerald-400'
                              : ev.type === 'red'
                              ? 'text-[#D21034] dark:text-rose-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {typeLabel}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}

          {innerTab === 'stats' && (
            <>
              {extraStats.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
                  {t.match.noStats}
                </p>
              ) : (
                <div className="space-y-4">
                  {extraStats.map((stat) => (
                    <div key={stat.labelKey} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="font-mono tabular-nums text-[#0F1714] dark:text-white">
                          {stat.home}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {statLabels[stat.labelKey]}
                        </span>
                        <span className="font-mono tabular-nums text-[#0F1714] dark:text-white">
                          {stat.away}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-[#0B110E] overflow-hidden flex">
                        <div
                          className="h-full bg-[#006633] dark:bg-emerald-500 transition-all"
                          style={{ width: `${stat.homePct}%` }}
                        />
                        <div
                          className="h-full bg-slate-400 dark:bg-slate-600 transition-all"
                          style={{ width: `${stat.awayPct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {innerTab === 'h2h' && (
            <div className="space-y-5">
              {loadingH2h ? (
                <div className="space-y-3" aria-busy="true">
                  <div className="h-24 rounded-xl bg-slate-100 dark:bg-[#0B110E] animate-pulse" />
                  <div className="h-40 rounded-xl bg-slate-100 dark:bg-[#0B110E] animate-pulse" />
                </div>
              ) : !h2h || h2h.meetings.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
                  {t.match.h2hNoHistory}
                </p>
              ) : (
                <>
                  {/* Modern H2H Win/Draw/Win Balance Card */}
                  <div className="rounded-2xl border border-slate-200/80 dark:border-emerald-950/70 bg-slate-50/70 dark:bg-[#0B110E] p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                      <span>{t.match.h2hTitle}</span>
                      <span className="font-mono tabular-nums">
                        {h2h.totalMeetings} {t.match.h2hMeetings}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 items-center gap-2 text-center">
                      <div>
                        <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#006633] dark:text-emerald-400">
                          {h2h.homeWins}
                        </p>
                        <p className="text-xs font-semibold text-[#0F1714] dark:text-white truncate mt-1">
                          {homeName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t.match.h2hWins}
                        </p>
                      </div>

                      <div>
                        <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-slate-600 dark:text-slate-300">
                          {h2h.draws}
                        </p>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">
                          {t.match.h2hDraws}
                        </p>
                      </div>

                      <div>
                        <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#D21034] dark:text-rose-400">
                          {h2h.awayWins}
                        </p>
                        <p className="text-xs font-semibold text-[#0F1714] dark:text-white truncate mt-1">
                          {awayName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t.match.h2hWins}
                        </p>
                      </div>
                    </div>

                    {/* 3-Segment Distribution Bar */}
                    {(() => {
                      const total = h2h.totalMeetings || 1;
                      const homePct = (h2h.homeWins / total) * 100;
                      const drawPct = (h2h.draws / total) * 100;
                      const awayPct = (h2h.awayWins / total) * 100;
                      return (
                        <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex gap-0.5">
                          {homePct > 0 && (
                            <div
                              className="h-full bg-[#006633] dark:bg-emerald-500 transition-all"
                              style={{ width: `${homePct}%` }}
                            />
                          )}
                          {drawPct > 0 && (
                            <div
                              className="h-full bg-slate-400 dark:bg-slate-500 transition-all"
                              style={{ width: `${drawPct}%` }}
                            />
                          )}
                          {awayPct > 0 && (
                            <div
                              className="h-full bg-[#D21034] dark:bg-rose-500 transition-all"
                              style={{ width: `${awayPct}%` }}
                            />
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* 4-Column H2H Metrics Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-slate-200/80 dark:border-emerald-950/60 bg-slate-50/60 dark:bg-[#0B110E] p-3.5">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {t.match.h2hTotalGoals}
                      </p>
                      <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0F1714] dark:text-white">
                        {h2h.homeGoals} : {h2h.awayGoals}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200/80 dark:border-emerald-950/60 bg-slate-50/60 dark:bg-[#0B110E] p-3.5">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {t.match.h2hAvgGoals}
                      </p>
                      <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#006633] dark:text-emerald-400">
                        {h2h.avgGoalsPerMatch}
                      </p>
                    </div>

                    <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200/80 dark:border-emerald-950/60 bg-slate-50/60 dark:bg-[#0B110E] p-3.5">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {t.match.h2hCleanSheets}
                      </p>
                      <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0F1714] dark:text-white">
                        {h2h.cleanSheetsHome} / {h2h.cleanSheetsAway}
                      </p>
                    </div>
                  </div>

                  {/* Historical Meetings List */}
                  <div className="rounded-2xl border border-slate-200/80 dark:border-emerald-950/70 overflow-hidden">
                    <div className="px-4 py-3 bg-slate-50/80 dark:bg-[#0F1713] border-b border-slate-200/80 dark:border-emerald-950/60 flex items-center justify-between">
                      <h4 className="text-xs font-bold text-[#0F1714] dark:text-white">
                        {t.match.h2hHistoryTitle}
                      </h4>
                      <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {h2h.meetings.length}
                      </span>
                    </div>

                    <ul className="divide-y divide-slate-100 dark:divide-emerald-950/50">
                      {h2h.meetings.map((m) => {
                        const mHome = lang === 'ar' ? m.homeTeamAr : m.homeTeam;
                        const mAway = lang === 'ar' ? m.awayTeamAr : m.awayTeam;
                        const mComp = lang === 'ar' ? m.competitionAr : m.competition;
                        const homeWon = m.homeScore > m.awayScore;
                        const awayWon = m.awayScore > m.homeScore;
                        const isDraw = m.homeScore === m.awayScore;

                        // Determine winner label relative to the current fixture's home team
                        const isCurrentHome =
                          m.homeTeam.toLowerCase() === match.home.name.toLowerCase();
                        const currentHomeWon = isCurrentHome ? homeWon : awayWon;
                        const outcomeTag = isDraw
                          ? t.match.h2hDrawLabel
                          : currentHomeWon
                          ? homeName
                          : awayName;

                        return (
                          <li key={m.id} className="px-4 py-3 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                              <div className="flex items-center gap-1.5 truncate">
                                <span className="font-mono tabular-nums">{m.date}</span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{mComp}</span>
                                {m.venue && (
                                  <>
                                    <span aria-hidden="true" className="hidden sm:inline">·</span>
                                    <span className="hidden sm:inline truncate">{m.venue}</span>
                                  </>
                                )}
                              </div>
                              <span
                                className={`font-semibold shrink-0 ${
                                  isDraw
                                    ? 'text-slate-500 dark:text-slate-400'
                                    : currentHomeWon
                                    ? 'text-[#006633] dark:text-emerald-400'
                                    : 'text-[#D21034] dark:text-rose-400'
                                }`}
                              >
                                {outcomeTag}
                              </span>
                            </div>

                            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm">
                              <span
                                className={`truncate text-end ${
                                  homeWon
                                    ? 'font-bold text-[#0F1714] dark:text-white'
                                    : 'font-medium text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {mHome}
                              </span>
                              <span className="font-mono text-sm font-bold tabular-nums px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-[#0B110E] border border-slate-200/70 dark:border-emerald-950/60 text-[#0F1714] dark:text-white">
                                {m.homeScore} - {m.awayScore}
                              </span>
                              <span
                                className={`truncate text-start ${
                                  awayWon
                                    ? 'font-bold text-[#0F1714] dark:text-white'
                                    : 'font-medium text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {mAway}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </>
              )}
            </div>
          )}

          {innerTab === 'lineups' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-slate-50 dark:bg-[#0B110E] border border-slate-200/70 dark:border-emerald-950/60 p-4">
                <h4 className="text-xs font-bold text-[#006633] dark:text-emerald-400 mb-3">
                  {t.match.homeLineup} · {homeName}
                </h4>
                <ul className="space-y-1.5 text-sm">
                  {homeLineup.map((p, idx) => (
                    <li key={`${p}-${idx}`} className="text-[#0F1714] dark:text-slate-200">
                      <span className="font-mono text-xs text-slate-400 me-2">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-[#0B110E] border border-slate-200/70 dark:border-emerald-950/60 p-4">
                <h4 className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-3">
                  {t.match.awayLineup} · {awayName}
                </h4>
                <ul className="space-y-1.5 text-sm">
                  {awayLineup.map((p, idx) => (
                    <li key={`${p}-${idx}`} className="text-[#0F1714] dark:text-slate-200">
                      <span className="font-mono text-xs text-slate-400 me-2">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
