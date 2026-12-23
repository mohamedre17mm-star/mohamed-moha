import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, BellOff, Flame, Trophy, X } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { loadLeagueScheduleWithFallback } from '../services/sportsClientApi';
import type { LeagueId, MatchItem } from '../types/sports';
import { ClubBadge } from './ClubBadge';
import { LeagueLogo } from './LeagueLogo';

interface LeagueScheduleModalProps {
  lang: AppLang;
  leagueId: Exclude<LeagueId, 'all'> | null;
  reminderMatchIds: string[];
  onClose: () => void;
  onOpenMatch: (match: MatchItem) => void;
  onToggleReminder: (match: MatchItem) => void;
  onOpenLeagueHub: (leagueId: Exclude<LeagueId, 'all'>, mode: 'standings' | 'scorers') => void;
}

type ScheduleFilter = 'all' | 'upcoming' | 'results';

function getAlgiersDateKey(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' });
  } catch {
    return iso.slice(0, 10);
  }
}

function formatDateHeading(dateKey: string, todayKey: string, lang: AppLang): string {
  const [ty, tm, td] = todayKey.split('-').map(Number);
  const tomorrowKey = new Date(Date.UTC(ty, tm - 1, td + 1)).toISOString().slice(0, 10);
  const yesterdayKey = new Date(Date.UTC(ty, tm - 1, td - 1)).toISOString().slice(0, 10);
  const afterTomorrowKey = new Date(Date.UTC(ty, tm - 1, td + 2)).toISOString().slice(0, 10);

  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const locale = lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-GB';
  const shortDate = dt.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

  if (dateKey === todayKey) {
    return `${lang === 'ar' ? 'اليوم' : lang === 'fr' ? 'Aujourd’hui' : 'Today'} · ${shortDate}`;
  }
  if (dateKey === tomorrowKey) {
    return `${lang === 'ar' ? 'غداً' : lang === 'fr' ? 'Demain' : 'Tomorrow'} · ${shortDate}`;
  }
  if (dateKey === afterTomorrowKey) {
    return `${lang === 'ar' ? 'بعد غد' : lang === 'fr' ? 'Après-demain' : 'In 2 days'} · ${shortDate}`;
  }
  if (dateKey === yesterdayKey) {
    return `${lang === 'ar' ? 'أمس' : lang === 'fr' ? 'Hier' : 'Yesterday'} · ${shortDate}`;
  }
  return shortDate;
}

function formatRoundLabel(roundKey: string, lang: AppLang): string {
  const num = roundKey.replace(/\D+/g, '');
  if (!num) return roundKey;
  if (lang === 'ar') return `الجولة ${num}`;
  if (lang === 'fr') return `Journée ${num}`;
  return `Round ${num}`;
}

export function LeagueScheduleModal({
  lang,
  leagueId,
  reminderMatchIds,
  onClose,
  onOpenMatch,
  onToggleReminder,
  onOpenLeagueHub,
}: LeagueScheduleModalProps) {
  const isAr = lang === 'ar';
  const [loading, setLoading] = useState(false);
  const [leagueTitle, setLeagueTitle] = useState('');
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [filter, setFilter] = useState<ScheduleFilter>('all');
  const [selectedRound, setSelectedRound] = useState<string>('all');
  const roundStripRef = useRef<HTMLDivElement>(null);

  const todayKey = useMemo(
    () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' }),
    []
  );

  useEffect(() => {
    if (!leagueId) return;
    let active = true;
    setLoading(true);
    setSelectedRound('all');
    setFilter('upcoming');
    void loadLeagueScheduleWithFallback(leagueId)
      .then((res) => {
        if (!active) return;
        const list = res.matches || [];
        setLeagueTitle(
          isAr ? res.leagueNameAr : lang === 'fr' ? res.leagueNameFr : res.leagueName
        );
        setMatches(list);

        // Automatically focus the first upcoming/live round so user sees what's next immediately
        const nextMatch = list.find((m) => m.status === 'live' || m.status === 'scheduled');
        if (nextMatch) {
          setFilter('all');
          if (nextMatch.round) {
            setSelectedRound(nextMatch.round);
          }
        } else {
          setFilter('all');
          setSelectedRound('all');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [leagueId, isAr, lang]);

  // Available rounds sorted numerically (J1, J2, ... J38)
  const rounds = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const m of matches) {
      if (m.round && !seen.has(m.round)) {
        seen.add(m.round);
        list.push(m.round);
      }
    }
    return list.sort((a, b) => {
      const na = Number.parseInt(a.replace(/\D+/g, ''), 10) || 0;
      const nb = Number.parseInt(b.replace(/\D+/g, ''), 10) || 0;
      return na - nb;
    });
  }, [matches]);

  // Scroll active round pill into center view automatically
  useEffect(() => {
    if (!selectedRound || selectedRound === 'all' || !roundStripRef.current) return;
    const btn = roundStripRef.current.querySelector<HTMLButtonElement>(
      `[data-round="${selectedRound}"]`
    );
    if (btn) {
      btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedRound, rounds.length]);

  const groupedByDate = useMemo(() => {
    const filtered = matches.filter((m) => {
      if (selectedRound !== 'all' && m.round !== selectedRound) return false;
      if (filter === 'upcoming') return m.status === 'live' || m.status === 'scheduled';
      if (filter === 'results') return m.status === 'finished';
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      const ta = new Date(a.kickoffIso).getTime();
      const tb = new Date(b.kickoffIso).getTime();
      return filter === 'results' ? tb - ta : ta - tb;
    });

    const map = new Map<string, MatchItem[]>();
    for (const m of sorted) {
      const key = getAlgiersDateKey(m.kickoffIso);
      const list = map.get(key) || [];
      list.push(m);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [matches, filter, selectedRound]);

  const currentRoundLiveOrNext = useMemo(() => {
    const nextMatch = matches.find((m) => m.status === 'live' || m.status === 'scheduled');
    return nextMatch?.round || null;
  }, [matches]);

  if (!leagueId) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/78 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#090D1F] border border-slate-200 dark:border-indigo-300/25 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 pt-4 pb-3 bg-[#F5F7FF] dark:bg-[#0F1533] border-b border-slate-200 dark:border-indigo-300/15 space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <LeagueLogo
                leagueId={leagueId}
                alt={leagueTitle}
                size="md"
              />
              <div className="min-w-0">
                <h3 className="font-display text-base font-extrabold text-[#0A1026] dark:text-white truncate">
                  {leagueTitle || (isAr ? 'رزنامة البطولة' : 'League Schedule')}
                </h3>
                <p className="text-[11px] font-semibold text-[#4F5D80] dark:text-[#98A2CC] flex items-center gap-1.5">
                  <span>
                    {isAr
                      ? 'الرزنامة الكاملة للموسم'
                      : lang === 'fr'
                      ? 'Calendrier complet de la saison'
                      : 'Full season calendar'}
                  </span>
                  {matches.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-[#4F46E5] dark:text-[#A5B4FC]">
                        {matches.length} {isAr ? 'مباراة' : 'matches'}
                      </span>
                    </>
                  )}
                  {rounds.length > 1 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-[#4F46E5] dark:text-[#A5B4FC]">
                        {rounds.length} {isAr ? 'جولة' : 'rounds'}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="w-9 h-9 rounded-xl bg-white dark:bg-[#161E42] text-[#4F5D80] dark:text-[#C7D2FE] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scope Tabs + Table/Scorers shortcuts */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#070A1A] border border-slate-200/80 dark:border-indigo-300/15">
              {(
                [
                  { id: 'all', ar: 'كل الموسم', fr: 'Saison', en: 'All' },
                  { id: 'upcoming', ar: 'القادمة', fr: 'À venir', en: 'Upcoming' },
                  { id: 'results', ar: 'النتائج', fr: 'Résultats', en: 'Results' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFilter(tab.id);
                    if (tab.id !== 'all') setSelectedRound('all');
                  }}
                  className={`px-3 min-h-[32px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    filter === tab.id
                      ? 'bg-gradient-to-r from-[#4F46E5] to-[#3B82F6] text-white'
                      : 'text-[#4F5D80] dark:text-[#98A2CC] hover:text-[#0A1026] dark:hover:text-white'
                  }`}
                >
                  {isAr ? tab.ar : lang === 'fr' ? tab.fr : tab.en}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLeagueHub(leagueId, 'standings');
                }}
                className="min-h-[34px] px-3 rounded-xl bg-white dark:bg-[#151D3D] border border-slate-200/80 dark:border-indigo-300/18 text-[11px] font-bold text-[#4F46E5] dark:text-[#A5B4FC] inline-flex items-center gap-1 cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>{isAr ? 'الترتيب' : 'Table'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLeagueHub(leagueId, 'scorers');
                }}
                className="min-h-[34px] px-3 rounded-xl bg-white dark:bg-[#151D3D] border border-slate-200/80 dark:border-indigo-300/18 text-[11px] font-bold text-[#E11D48] dark:text-[#FF7A94] inline-flex items-center gap-1 cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>{isAr ? 'الهدافون' : 'Scorers'}</span>
              </button>
            </div>
          </div>

          {/* Horizontal Rounds Selector Strip (الجولة 1 ... الجولة 38) */}
          {rounds.length > 1 && (
            <div
              ref={roundStripRef}
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 pb-0.5"
            >
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSelectedRound('all');
                }}
                className={`min-h-[32px] px-3 rounded-xl text-[11px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                  selectedRound === 'all'
                    ? 'bg-gradient-to-r from-[#4F46E5] to-[#3B82F6] text-white border-transparent'
                    : 'bg-white dark:bg-[#070A1A] text-[#4F5D80] dark:text-[#98A2CC] border-slate-200/80 dark:border-indigo-300/15'
                }`}
              >
                {isAr ? 'كل الجولات' : lang === 'fr' ? 'Toutes' : 'All Rounds'}
              </button>
              {rounds.map((r) => {
                const active = selectedRound === r;
                const isCurrent = currentRoundLiveOrNext === r;
                return (
                  <button
                    key={r}
                    type="button"
                    data-round={r}
                    onClick={() => {
                      setFilter('all');
                      setSelectedRound(r);
                    }}
                    className={`min-h-[32px] px-3 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors border inline-flex items-center gap-1 ${
                      active
                        ? 'bg-gradient-to-r from-[#4F46E5] to-[#3B82F6] text-white border-transparent shadow-sm'
                        : isCurrent
                        ? 'bg-[#EEF2FF] dark:bg-[#192350] text-[#4F46E5] dark:text-[#C7D2FE] border-indigo-400/50'
                        : 'bg-white dark:bg-[#070A1A] text-[#4F5D80] dark:text-[#98A2CC] border-slate-200/80 dark:border-indigo-300/15 hover:text-[#0A1026] dark:hover:text-white'
                    }`}
                  >
                    <span>{formatRoundLabel(r, lang)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4">
          {loading ? (
            <div className="space-y-2.5" aria-busy="true">
              <p className="text-center text-xs font-semibold text-[#4F5D80] dark:text-[#98A2CC] py-1">
                {isAr
                  ? 'جاري تحميل كل الجولات والمباريات...'
                  : 'Loading full season rounds...'}
              </p>
              {[1, 2, 3, 4, 5].map((n) => (
                <div
                  key={n}
                  className="h-16 rounded-2xl bg-[#F2F4FB] dark:bg-[#111733] animate-pulse"
                />
              ))}
            </div>
          ) : groupedByDate.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="font-display text-sm font-bold text-[#0A1026] dark:text-white">
                {isAr
                  ? 'لا توجد مباريات متوفرة لهذه البطولة حالياً'
                  : lang === 'fr'
                  ? 'Aucun match disponible pour cette compétition'
                  : 'No matches available for this competition right now'}
              </p>
              <p className="text-xs text-[#4F5D80] dark:text-[#98A2CC]">
                {isAr
                  ? 'يمكنك مشاهدة جدول الترتيب والهدافين من الأزرار بالأعلى'
                  : 'Check standings or top scorers using the buttons above'}
              </p>
            </div>
          ) : (
            groupedByDate.map(([dateKey, dayMatches]) => (
              <div key={dateKey} className="space-y-2">
                <div className="px-2 flex items-center justify-between gap-2 text-xs font-extrabold text-[#4F46E5] dark:text-[#A5B4FC]">
                  <span>{formatDateHeading(dateKey, todayKey, lang)}</span>
                  {dayMatches[0]?.round && (
                    <span className="text-[10.5px] font-bold text-[#64748B] dark:text-[#98A2CC]">
                      {formatRoundLabel(dayMatches[0].round, lang)}
                    </span>
                  )}
                </div>
                <div className="rounded-2xl bg-[#F8FAFF] dark:bg-[#0D132B] border border-slate-200/80 dark:border-indigo-300/15 divide-y divide-slate-200/60 dark:divide-indigo-300/10 overflow-hidden">
                  {dayMatches.map((match) => {
                    const isLive = match.status === 'live';
                    const isScheduled = match.status === 'scheduled';
                    const hasReminder = reminderMatchIds.includes(match.id);
                    const homeName = isAr ? match.home.nameAr : match.home.name;
                    const awayName = isAr ? match.away.nameAr : match.away.name;
                    return (
                      <div
                        key={match.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          onClose();
                          onOpenMatch(match);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onClose();
                            onOpenMatch(match);
                          }
                        }}
                        className="px-3.5 py-3 flex items-center gap-2 hover:bg-[#EEF2FF] dark:hover:bg-[#151D3D] transition-colors cursor-pointer"
                      >
                        <div className="flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2 min-w-0">
                          <div className="flex items-center justify-end gap-2 min-w-0">
                            <span className="text-xs font-bold text-[#0A1026] dark:text-white truncate text-end">
                              {homeName}
                            </span>
                            <ClubBadge
                              name={match.home.name}
                              shortName={match.home.shortName}
                              logo={match.home.logo}
                              size="sm"
                            />
                          </div>

                          <div
                            className={`min-w-[62px] px-2.5 py-1 rounded-xl text-center font-mono text-xs font-bold tabular-nums ${
                              isLive
                                ? 'bg-[#E11D48] text-white'
                                : isScheduled
                                ? 'bg-[#EEF2FF] dark:bg-[#172047] text-[#4F46E5] dark:text-[#A5B4FC]'
                                : 'bg-slate-200/80 dark:bg-[#141A36] text-[#0A1026] dark:text-white'
                            }`}
                          >
                            {isLive
                              ? `${match.home.score ?? 0}-${match.away.score ?? 0}`
                              : isScheduled
                              ? match.kickoffTime
                              : `${match.home.score ?? 0}-${match.away.score ?? 0}`}
                          </div>

                          <div className="flex items-center justify-start gap-2 min-w-0">
                            <ClubBadge
                              name={match.away.name}
                              shortName={match.away.shortName}
                              logo={match.away.logo}
                              size="sm"
                            />
                            <span className="text-xs font-bold text-[#0A1026] dark:text-white truncate text-start">
                              {awayName}
                            </span>
                          </div>
                        </div>

                        {isScheduled && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleReminder(match);
                            }}
                            aria-label="Remind"
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 cursor-pointer ${
                              hasReminder
                                ? 'bg-[#4F46E5]/20 text-[#4F46E5] dark:text-[#A5B4FC]'
                                : 'text-[#7B86B2] hover:text-[#4F46E5] dark:hover:text-[#A5B4FC]'
                            }`}
                          >
                            {hasReminder ? (
                              <Bell className="w-3.5 h-3.5 fill-current" />
                            ) : (
                              <BellOff className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
