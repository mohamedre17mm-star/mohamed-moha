import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BellOff,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flame,
  Newspaper,
  Play,
  Radio,
  RefreshCw,
  Search,
  Star,
  Trophy,
  Tv,
  X,
} from 'lucide-react';
import liveStudioImg from '../assets/images/sapphire_live_studio_1797896962825.jpg';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { LeagueId, MatchItem } from '../types/sports';
import { getBroadcastChannel } from '../utils/broadcastGuide';
import { compareLeagueGroups, compareMatchesInLeague } from '../utils/matchPriority';
import { matchesSearchQuery } from '../utils/searchNormalize';
import { ClubBadge } from './ClubBadge';
import type { EntityDetailPayload } from './EntityDetailModal';
import { LeagueLogo } from './LeagueLogo';
import type { LeagueGroupKey } from './LeaguesHubView';

interface MatchOfTheDayData {
  active: boolean;
  matchId: string;
  title: string;
  note: string;
}

interface MatchListProps {
  lang: AppLang;
  selectedDate: string;
  dateOptions: Array<{
    iso: string;
    dayShort: string;
    dayNum: string;
    specialLabel?: string;
  }>;
  selectedLeague: LeagueId;
  searchQuery: string;
  onlyLive: boolean;
  loading: boolean;
  error: string | null;
  matches: MatchItem[];
  favoriteTeamIds: string[];
  reminderMatchIds?: string[];
  motd?: MatchOfTheDayData | null;
  onSelectDate: (iso: string) => void;
  onSelectLeague: (league: LeagueId) => void;
  onChangeSearch: (q: string) => void;
  onToggleOnlyLive: () => void;
  onRefresh: () => void;
  onToggleFavorite: (teamKey: string) => void;
  onToggleReminder?: (match: MatchItem) => void;
  onOpenMatch: (match: MatchItem) => void;
  onResetFilters: () => void;
  onOpenLeagueHub?: (
    leagueId: Exclude<LeagueId, 'all'>,
    mode: 'standings' | 'scorers' | 'news'
  ) => void;
  onOpenLeaguesGroup?: (group: LeagueGroupKey) => void;
  onOpenLiveTv?: () => void;
  onOpenFavorites?: () => void;
  onSelectEntity?: (entity: EntityDetailPayload) => void;
}

type StatusScope = 'all' | 'live' | 'dz' | 'scheduled' | 'finished';

const LEAGUE_TABS: Array<{ id: LeagueId; ar: string; fr: string; en: string }> = [
  { id: 'all', ar: 'الكل', fr: 'Toutes', en: 'All' },
  { id: 'uefa.champions', ar: 'أبطال أوروبا', fr: 'UCL', en: 'UCL' },
  { id: 'fifa.world', ar: 'كأس العالم', fr: 'Mondial', en: 'World Cup' },
  { id: 'eng.1', ar: 'الإنجليزي', fr: 'Premier League', en: 'Premier League' },
  { id: 'esp.1', ar: 'الإسباني', fr: 'La Liga', en: 'La Liga' },
  { id: 'ita.1', ar: 'الإيطالي', fr: 'Serie A', en: 'Serie A' },
  { id: 'ger.1', ar: 'الألماني', fr: 'Bundesliga', en: 'Bundesliga' },
  { id: 'fra.1', ar: 'الفرنسي', fr: 'Ligue 1 FR', en: 'Ligue 1 FR' },
  { id: 'uefa.europa', ar: 'الدوري الأوروبي', fr: 'Europa League', en: 'Europa League' },
  { id: 'caf.nations', ar: 'أمم أفريقيا', fr: 'CAN', en: 'AFCON' },
  { id: 'algeria.nt', ar: 'المنتخب الوطني', fr: 'Algérie EN', en: 'Algeria NT' },
  { id: 'uefa.europa.conf', ar: 'المؤتمر', fr: 'Conference', en: 'Conference' },
  { id: 'caf.champions', ar: 'أبطال أفريقيا', fr: 'CAF CL', en: 'CAF CL' },
  { id: 'eng.fa', ar: 'كأس الاتحاد', fr: 'FA Cup', en: 'FA Cup' },
  { id: 'esp.copa_del_rey', ar: 'كأس الملك', fr: 'Copa del Rey', en: 'Copa del Rey' },
  { id: 'ita.coppa_italia', ar: 'كأس إيطاليا', fr: 'Coppa Italia', en: 'Coppa Italia' },
  { id: 'ger.dfb_pokal', ar: 'كأس ألمانيا', fr: 'DFB-Pokal', en: 'DFB-Pokal' },
  { id: 'eng.league_cup', ar: 'كأس الرابطة', fr: 'EFL Cup', en: 'EFL Cup' },
  { id: 'dz.1', ar: 'الرابطة 1', fr: 'Ligue 1 DZ', en: 'Ligue 1 DZ' },
  { id: 'sau.1', ar: 'روشن السعودي', fr: 'Saudi Pro', en: 'Saudi Pro' },
  { id: 'por.1', ar: 'البرتغالي', fr: 'Portugal', en: 'Portugal' },
  { id: 'ned.1', ar: 'الهولندي', fr: 'Eredivisie', en: 'Eredivisie' },
  { id: 'tur.1', ar: 'التركي', fr: 'Süper Lig', en: 'Süper Lig' },
  { id: 'bel.1', ar: 'البلجيكي', fr: 'Pro League', en: 'Pro League' },
  { id: 'caf.confed', ar: 'الكونفدرالية', fr: 'CAF Confed', en: 'CAF Confed' },
  { id: 'bra.1', ar: 'البرازيلي', fr: 'Brasileirão', en: 'Brasileirão' },
  { id: 'arg.1', ar: 'الأرجنتيني', fr: 'Argentine', en: 'Argentina' },
  { id: 'usa.1', ar: 'MLS', fr: 'MLS', en: 'MLS' },
  { id: 'egy.1', ar: 'المصري', fr: 'Égypte', en: 'Egypt' },
  { id: 'mar.1', ar: 'المغربي', fr: 'Botola', en: 'Morocco' },
  { id: 'tun.1', ar: 'التونسي', fr: 'Tunisie', en: 'Tunisia' },
  { id: 'qat.1', ar: 'قطر', fr: 'Qatar', en: 'Qatar' },
  { id: 'fifa.cwc', ar: 'مونديال الأندية', fr: 'Mondial Clubs', en: 'Club WC' },
  { id: 'uefa.super_cup', ar: 'السوبر الأوروبي', fr: 'Supercoupe UEFA', en: 'UEFA Super Cup' },
  { id: 'uefa.nations', ar: 'دوري الأمم', fr: 'Nations League', en: 'Nations League' },
  { id: 'esp.super_cup', ar: 'السوبر الإسباني', fr: 'Supercoupe ESP', en: 'Spanish Super' },
  { id: 'ita.super_cup', ar: 'السوبر الإيطالي', fr: 'Supercoupe ITA', en: 'Italian Super' },
  { id: 'fra.coupe_de_france', ar: 'كأس فرنسا', fr: 'Coupe de France', en: 'Coupe de France' },
  { id: 'afc.champions', ar: 'أبطال آسيا', fr: 'AFC CL', en: 'AFC CL' },
  { id: 'conmebol.libertadores', ar: 'ليبرتادوريس', fr: 'Libertadores', en: 'Libertadores' },
  { id: 'concacaf.champions', ar: 'الكونكاكاف', fr: 'CONCACAF', en: 'CONCACAF' },
  { id: 'fifa.friendly', ar: 'وديات دولية', fr: 'Amicaux', en: 'Friendlies' },
  { id: 'world.other', ar: 'مباريات العالم', fr: 'Monde', en: 'World' },
  { id: 'dz.2', ar: 'الرابطة 2', fr: 'Ligue 2 DZ', en: 'Ligue 2 DZ' },
];

function LiveMinuteRing({ minuteDisplay }: { minuteDisplay: string }) {
  const numMatch = (minuteDisplay || '').match(/\d+/);
  const rawMin = numMatch ? Number.parseInt(numMatch[0], 10) : 45;
  const pct = (minuteDisplay || '').toUpperCase() === 'HT'
    ? 0.5
    : Math.max(0.06, Math.min(rawMin / 90, 1));
  const r = 17;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - pct);
  const label = (minuteDisplay || 'LIVE').replace(/\s+/g, '').slice(0, 4);

  return (
    <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
      <svg
        viewBox="0 0 40 40"
        className="w-10 h-10 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          className="text-indigo-500/20 dark:text-white/12"
        />
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={dashOffset}
          className="text-[#4F46E5] dark:text-[#34D399]"
        />
      </svg>
      <span className="absolute font-mono text-[10px] font-bold tabular-nums text-[#0A1026] dark:text-[#F5F7FF] leading-none">
        {label}
      </span>
    </div>
  );
}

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
  reminderMatchIds = [],
  motd = null,
  onSelectDate,
  onSelectLeague,
  onChangeSearch,
  onToggleOnlyLive,
  onRefresh,
  onToggleFavorite,
  onToggleReminder,
  onOpenMatch,
  onResetFilters,
  onOpenLeagueHub,
  onOpenLeaguesGroup,
  onOpenLiveTv,
  onOpenFavorites,
  onSelectEntity,
}: MatchListProps) {
  const t = TRANSLATIONS[lang];
  const isAr = lang === 'ar';
  const DirArrow = isAr ? ArrowLeft : ArrowRight;

  const [statusScope, setStatusScope] = useState<StatusScope>('all');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [dragOffset, setDragOffset] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number; ignored: boolean } | null>(null);

  const currentDateIndex = Math.max(
    0,
    dateOptions.findIndex((d) => d.iso === selectedDate)
  );
  const activeDateOpt = dateOptions[currentDateIndex] || dateOptions[0];
  const todayOpt = dateOptions[1] || dateOptions[0];
  const isTodaySelected = todayOpt && selectedDate === todayOpt.iso;
  const canGoPrev = currentDateIndex > 0;
  const canGoNext = currentDateIndex < dateOptions.length - 1;

  const goPrevDay = () => {
    if (canGoPrev) onSelectDate(dateOptions[currentDateIndex - 1].iso);
  };
  const goNextDay = () => {
    if (canGoNext) onSelectDate(dateOptions[currentDateIndex + 1].iso);
  };

  // Compute preview day when user swipes horizontally
  const swipePreviewDir: 'next' | 'prev' | null =
    Math.abs(dragOffset) > 14
      ? isAr
        ? dragOffset > 0
          ? 'next'
          : 'prev'
        : dragOffset < 0
        ? 'next'
        : 'prev'
      : null;
  const swipePreviewOpt =
    swipePreviewDir === 'next' && canGoNext
      ? dateOptions[currentDateIndex + 1]
      : swipePreviewDir === 'prev' && canGoPrev
      ? dateOptions[currentDateIndex - 1]
      : null;

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const target = e.target as HTMLElement | null;
    const ignored = Boolean(
      target?.closest('input, textarea, select, .no-scrollbar')
    );
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      ignored,
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    if (!start || start.ignored || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - start.x;
    const dy = e.touches[0].clientY - start.y;
    if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      setDragOffset(Math.max(-64, Math.min(64, dx * 0.48)));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    setDragOffset(0);
    if (!start || start.ignored || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < 46 || Math.abs(dx) <= Math.abs(dy) * 1.25) return;

    if (isAr) {
      // RTL: swipe right -> next day (غداً / بعد غد), swipe left -> previous day
      if (dx > 0) goNextDay();
      else goPrevDay();
    } else {
      // LTR: swipe left -> next day, swipe right -> previous day
      if (dx < 0) goNextDay();
      else goPrevDay();
    }
  };

  const toggleGroup = (leagueId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [leagueId]: !prev[leagueId] }));
  };

  const motdMatch =
    motd && motd.active && motd.matchId
      ? matches.find((m) => m.id === motd.matchId) || null
      : null;

  const visibleLeagueTabs = LEAGUE_TABS.filter(
    (tab) =>
      tab.id === 'all' ||
      tab.id === selectedLeague ||
      matches.some((m) => m.leagueId === tab.id)
  ).sort((a, b) => {
    if (a.id === 'all') return -1;
    if (b.id === 'all') return 1;
    const isDz = (id: LeagueId) => id === 'algeria.nt' || id === 'dz.1';
    const isOtherArabOrWorld = (id: LeagueId) =>
      id === 'sau.1' ||
      id === 'egy.1' ||
      id === 'mar.1' ||
      id === 'tun.1' ||
      id === 'qat.1' ||
      id === 'dz.2' ||
      id === 'world.other';
    if (isDz(a.id) && isOtherArabOrWorld(b.id)) return -1;
    if (isDz(b.id) && isOtherArabOrWorld(a.id)) return 1;
    const aLive = matches.some((m) => m.leagueId === a.id && m.status === 'live') ? 0 : 1;
    const bLive = matches.some((m) => m.leagueId === b.id && m.status === 'live') ? 0 : 1;
    if (aLive !== bLive) return aLive - bLive;
    return LEAGUE_TABS.indexOf(a) - LEAGUE_TABS.indexOf(b);
  });

  const countForLeague = (id: LeagueId) =>
    id === 'all'
      ? matches.length
      : matches.filter((m) => m.leagueId === id).length;

  const effectiveLive = onlyLive || statusScope === 'live';

  const trimmedSearch = searchQuery.trim();
  const isSearching = trimmedSearch.length > 0;

  const filteredMatches = matches.filter((m) => {
    if (isSearching) {
      // When actively searching, search across ALL leagues and statuses for the selected day
      const hay = [
        m.home.name,
        m.home.nameAr,
        m.home.shortName,
        m.away.name,
        m.away.nameAr,
        m.away.shortName,
        m.leagueName,
        m.leagueNameAr,
        m.leagueNameFr,
        m.country,
        m.venue,
        m.venueAr || '',
        m.broadcast || '',
      ].join(' ');
      return matchesSearchQuery(hay, trimmedSearch);
    }
    if (selectedLeague !== 'all' && m.leagueId !== selectedLeague) return false;
    if (effectiveLive && m.status !== 'live') return false;
    if (statusScope === 'dz' && !['dz.1', 'dz.2', 'algeria.nt'].includes(m.leagueId)) return false;
    if (statusScope === 'scheduled' && m.status !== 'scheduled') return false;
    if (statusScope === 'finished' && m.status !== 'finished') return false;
    return true;
  });

  const groups: Array<{
    leagueId: Exclude<LeagueId, 'all'>;
    title: string;
    country: string;
    liveInGroup: number;
    items: MatchItem[];
  }> = [];

  for (const match of filteredMatches) {
    let grp = groups.find((g) => g.leagueId === match.leagueId);
    if (!grp) {
      const title = isAr
        ? match.leagueNameAr
        : lang === 'fr'
        ? match.leagueNameFr
        : match.leagueName;
      grp = {
        leagueId: match.leagueId,
        title,
        country: match.country,
        liveInGroup: 0,
        items: [],
      };
      groups.push(grp);
    }
    if (match.status === 'live') grp.liveInGroup += 1;
    grp.items.push(match);
  }

  for (const grp of groups) {
    grp.items.sort(compareMatchesInLeague);
  }
  groups.sort(compareLeagueGroups);

  const openClub = (
    e: React.MouseEvent,
    team: MatchItem['home'],
    leagueId: LeagueId
  ) => {
    if (!onSelectEntity) return;
    e.stopPropagation();
    onSelectEntity({
      kind: 'club',
      name: team.name,
      nameAr: team.nameAr,
      shortName: team.shortName,
      logo: team.logo,
      leagueId,
    });
  };

  const scopeButtons: Array<{ key: StatusScope; ar: string; fr: string; en: string }> = [
    { key: 'all', ar: 'الكل', fr: 'Tout', en: 'All' },
    { key: 'live', ar: 'مباشر', fr: 'Direct', en: 'Live' },
    { key: 'dz', ar: 'الجزائر', fr: 'Algérie', en: 'DZ' },
    { key: 'scheduled', ar: 'قادمة', fr: 'À venir', en: 'Next' },
    { key: 'finished', ar: 'منتهية', fr: 'Terminés', en: 'FT' },
  ];

  return (
    <section id="matches-feed" className="max-w-7xl mx-auto px-3 sm:px-6 py-3 scroll-mt-16">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start">
        {/* MAIN COLUMN: Clean Organized Fixtures Feed (Swipe left/right on phone to change day) */}
        <div
          className="space-y-3 min-w-0 touch-pan-y"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={() => {
            touchStartRef.current = null;
            setDragOffset(0);
          }}
        >
          {/* Minimal Compact Day Bar + Scope + Search */}
          <div className="rounded-2xl bg-white dark:bg-[#0B1024]/92 dark:backdrop-blur-md border border-slate-200/85 dark:border-indigo-300/15 p-3 sm:p-3.5 space-y-2.5 shadow-xs">
            {/* Active Day Header (Swipe left/right anywhere on screen to switch days) */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={goPrevDay}
                disabled={!canGoPrev}
                aria-label={isAr ? 'اليوم السابق' : 'Previous day'}
                className="hidden sm:inline-flex min-h-[38px] min-w-[38px] rounded-xl bg-[#F2F4FB] dark:bg-[#070A1A] border border-transparent dark:border-indigo-300/12 text-[#0A1026] dark:text-white disabled:opacity-30 items-center justify-center cursor-pointer shrink-0 transition-opacity"
              >
                {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>

              <div className="flex-1 min-w-0 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => todayOpt && onSelectDate(todayOpt.iso)}
                  className="min-w-0 min-h-[38px] px-3 rounded-xl hover:bg-[#F2F4FB] dark:hover:bg-[#141B3B] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#93A4FF] shrink-0" />
                  <span className="font-display text-sm font-extrabold text-[#0A1026] dark:text-white truncate">
                    {activeDateOpt?.specialLabel || activeDateOpt?.dayShort}
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#4F46E5] dark:text-[#93A4FF]">
                    {activeDateOpt?.dayNum}
                  </span>
                </button>

                {!isTodaySelected && todayOpt && (
                  <button
                    type="button"
                    onClick={() => onSelectDate(todayOpt.iso)}
                    className="min-h-[28px] px-2.5 rounded-lg bg-[#EEF2FF] dark:bg-indigo-500/20 text-[#4F46E5] dark:text-[#A5B4FC] text-[10.5px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer hover:bg-indigo-100 dark:hover:bg-indigo-500/30 transition-colors"
                  >
                    {t.filters.today}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={goNextDay}
                disabled={!canGoNext}
                aria-label={isAr ? 'اليوم التالي' : 'Next day'}
                className="hidden sm:inline-flex min-h-[38px] min-w-[38px] rounded-xl bg-[#F2F4FB] dark:bg-[#070A1A] border border-transparent dark:border-indigo-300/12 text-[#0A1026] dark:text-white disabled:opacity-30 items-center justify-center cursor-pointer shrink-0 transition-opacity"
              >
                {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            </div>

            {/* Scope Filters + Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-200/70 dark:border-indigo-300/12">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {scopeButtons.map((s) => {
                  const active =
                    s.key === 'live' ? effectiveLive : !onlyLive && statusScope === s.key;
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => {
                        if (s.key === 'live') {
                          setStatusScope('live');
                          if (!onlyLive) onToggleOnlyLive();
                        } else {
                          if (onlyLive) onToggleOnlyLive();
                          setStatusScope(s.key);
                        }
                      }}
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? s.key === 'live'
                            ? 'bg-[#E11D48] text-white'
                            : 'bg-gradient-to-r from-[#4F46E5] to-[#3B82F6] text-white shadow-sm shadow-indigo-500/25'
                          : 'text-[#4F5D80] dark:text-[#98A2CC] hover:bg-[#F2F4FB] dark:hover:bg-[#141B3B]'
                      }`}
                    >
                      {isAr ? s.ar : lang === 'fr' ? s.fr : s.en}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 sm:w-[250px] shrink-0">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-3.5 h-3.5 text-[#7B86B2] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                  <input
                    id="match-search-input"
                    type="text"
                    inputMode="search"
                    value={searchQuery}
                    onChange={(e) => onChangeSearch(e.target.value)}
                    placeholder={t.filters.searchPlaceholder}
                    aria-label={t.filters.searchPlaceholder}
                    className={`w-full min-h-[38px] ps-8 ${
                      isSearching ? 'pe-8' : 'pe-3'
                    } rounded-xl bg-[#F2F4FB] dark:bg-[#070A1A] border border-slate-200/80 dark:border-indigo-300/18 text-xs text-[#0A1026] dark:text-white placeholder:text-[#7B86B2] focus:outline-none focus:ring-2 focus:ring-[#6366F1]`}
                  />
                  {isSearching && (
                    <button
                      type="button"
                      onClick={() => onChangeSearch('')}
                      aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                      className="w-6 h-6 rounded-full hover:bg-slate-200/80 dark:hover:bg-white/10 text-[#7B86B2] flex items-center justify-center absolute top-1/2 -translate-y-1/2 end-1.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onRefresh}
                  aria-label={t.filters.refresh}
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-[#F2F4FB] dark:bg-[#070A1A] border border-slate-200/80 dark:border-indigo-300/18 text-[#0A1026] dark:text-white inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Active League Underline Strip */}
            <div className="flex items-center gap-4 overflow-x-auto no-scrollbar pt-1 border-t border-slate-200/70 dark:border-indigo-300/12 px-0.5">
              {visibleLeagueTabs.map((tab) => {
                const active = selectedLeague === tab.id;
                const label = isAr ? tab.ar : lang === 'fr' ? tab.fr : tab.en;
                const count = countForLeague(tab.id);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectLeague(tab.id)}
                    className={`relative min-h-[36px] pb-2 pt-1 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'text-[#4F46E5] dark:text-[#A5B4FC] font-extrabold'
                        : 'text-[#4F5D80] dark:text-[#98A2CC] hover:text-[#0A1026] dark:hover:text-white'
                    }`}
                  >
                    <span>{label}</span>
                    <span className="font-mono text-[10.5px] opacity-65 tabular-nums">
                      {count}
                    </span>
                    {active && (
                      <span
                        className="absolute bottom-0 inset-x-0 h-[2.5px] rounded-t-full bg-gradient-to-r from-[#6366F1] to-[#3B82F6]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Compact Instant Lookup Bar for searched club or player */}
            {trimmedSearch.length >= 2 && onSelectEntity && (
              <div className="pt-2 border-t border-slate-200/70 dark:border-indigo-300/12 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onSelectEntity({
                      kind: 'club',
                      name: trimmedSearch,
                      nameAr: trimmedSearch,
                      shortName: trimmedSearch.slice(0, 4).toUpperCase(),
                      allowKindSwitch: true,
                    })
                  }
                  className="min-h-[34px] px-3 rounded-lg bg-gradient-to-r from-[#4F46E5] to-[#3B82F6] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trophy className="w-3 h-3" />
                  <span>{isAr ? `ترتيب ${trimmedSearch}` : `${trimmedSearch} · Table`}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSelectEntity({
                      kind: 'player',
                      name: trimmedSearch,
                      nameAr: trimmedSearch,
                      allowKindSwitch: true,
                    })
                  }
                  className="min-h-[34px] px-3 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Flame className="w-3 h-3" />
                  <span>{isAr ? `إحصائيات ${trimmedSearch}` : `${trimmedSearch} · Stats`}</span>
                </button>
              </div>
            )}
          </div>

          {/* Match of the Day Card */}
          {motd?.active && (motdMatch || motd.title) && (
            <div
              role={motdMatch ? 'button' : undefined}
              tabIndex={motdMatch ? 0 : undefined}
              onClick={() => motdMatch && onOpenMatch(motdMatch)}
              onKeyDown={(e) => {
                if (motdMatch && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onOpenMatch(motdMatch);
                }
              }}
              className={`rounded-2xl bg-gradient-to-br from-[#0F295C] via-[#0B1B3B] to-[#231024] border border-blue-400/30 p-5 text-white shadow-sm ${
                motdMatch ? 'cursor-pointer hover:border-blue-300/60 transition-colors' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#7DD3FC]">
                  <Flame className="w-4 h-4 text-[#FB7185]" />
                  {motd.title || (isAr ? 'قمة اليوم' : 'Match of the Day')}
                </span>
                {motdMatch && (
                  <span className="font-mono text-xs font-bold text-[#FB7185] tabular-nums">
                    {motdMatch.status === 'live'
                      ? `${t.status.live} ${motdMatch.minuteDisplay}`
                      : motdMatch.status === 'finished'
                      ? t.status.finished
                      : motdMatch.kickoffTime}
                  </span>
                )}
              </div>

              {motdMatch && (
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => openClub(e, motdMatch.home, motdMatch.leagueId)}
                    className="flex items-center justify-end gap-2.5 min-w-0 cursor-pointer group"
                  >
                    <span className="text-sm sm:text-base font-extrabold truncate group-hover:text-[#7DD3FC]">
                      {isAr ? motdMatch.home.nameAr : motdMatch.home.name}
                    </span>
                    <ClubBadge
                      name={motdMatch.home.name}
                      shortName={motdMatch.home.shortName}
                      logo={motdMatch.home.logo}
                      size="md"
                    />
                  </button>
                  <div className="px-4 py-2 rounded-xl bg-black/35 border border-white/15 font-mono text-lg sm:text-xl font-bold tabular-nums">
                    {motdMatch.status === 'scheduled'
                      ? 'VS'
                      : `${motdMatch.home.score ?? 0} - ${motdMatch.away.score ?? 0}`}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => openClub(e, motdMatch.away, motdMatch.leagueId)}
                    className="flex items-center justify-start gap-2.5 min-w-0 cursor-pointer group"
                  >
                    <ClubBadge
                      name={motdMatch.away.name}
                      shortName={motdMatch.away.shortName}
                      logo={motdMatch.away.logo}
                      size="md"
                    />
                    <span className="text-sm sm:text-base font-extrabold truncate group-hover:text-[#7DD3FC]">
                      {isAr ? motdMatch.away.nameAr : motdMatch.away.name}
                    </span>
                  </button>
                </div>
              )}

              {motd.note && (
                <p className="mt-3 text-xs text-white/80 text-center">{motd.note}</p>
              )}
            </div>
          )}

          {/* Swipe Target Day Indicator */}
          {swipePreviewOpt && (
            <div className="sticky top-20 z-30 flex justify-center pointer-events-none">
              <div className="px-4 py-1.5 rounded-full bg-[#4F46E5] text-white text-xs font-extrabold shadow-lg shadow-indigo-600/35 inline-flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5" />
                <span>{swipePreviewOpt.specialLabel || swipePreviewOpt.dayShort}</span>
                <span className="font-mono tabular-nums opacity-90">{swipePreviewOpt.dayNum}</span>
              </div>
            </div>
          )}

          {/* Fixtures Groups (Collapsible & Super Organized!) */}
          {loading && matches.length === 0 ? (
            <div
              className="space-y-3 transition-transform duration-150 ease-out"
              aria-busy="true"
              style={
                dragOffset !== 0
                  ? { transform: `translateX(${dragOffset}px)`, opacity: 0.9 }
                  : undefined
              }
            >
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-24 rounded-2xl bg-white dark:bg-[#0B1024]/92 border border-slate-200/80 dark:border-indigo-300/15 animate-pulse"
                />
              ))}
            </div>
          ) : error && matches.length === 0 ? (
            <div
              className="rounded-2xl bg-white dark:bg-[#0B1024]/92 border border-slate-200/80 dark:border-indigo-300/15 p-10 text-center space-y-3 transition-transform duration-150 ease-out"
              style={
                dragOffset !== 0
                  ? { transform: `translateX(${dragOffset}px)`, opacity: 0.9 }
                  : undefined
              }
            >
              <p className="text-base font-bold text-[#0A1026] dark:text-white">
                {t.states.errorLoad}
              </p>
              <p className="text-sm text-[#4F5D80] dark:text-[#98A2CC]">{error}</p>
              <button
                type="button"
                onClick={onRefresh}
                className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#3B82F6] text-white text-xs font-extrabold cursor-pointer"
              >
                {t.states.retry}
              </button>
            </div>
          ) : groups.length === 0 ? (
            <div
              className="rounded-2xl bg-white dark:bg-[#0B1024]/92 border border-slate-200/80 dark:border-indigo-300/15 p-10 text-center space-y-3 transition-transform duration-150 ease-out"
              style={
                dragOffset !== 0
                  ? { transform: `translateX(${dragOffset}px)`, opacity: 0.9 }
                  : undefined
              }
            >
              <p className="text-base font-bold text-[#0A1628] dark:text-white">
                {t.states.noMatchesTitle}
              </p>
              <p className="text-sm text-[#526277] dark:text-[#94A3B8]">
                {t.states.noMatchesDesc}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {isSearching && onSelectEntity && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectEntity({
                        kind: 'club',
                        name: trimmedSearch,
                        nameAr: trimmedSearch,
                        shortName: trimmedSearch.slice(0, 4).toUpperCase(),
                        allowKindSwitch: true,
                      })
                    }
                    className="min-h-[44px] px-5 rounded-xl bg-[#1D4ED8] dark:bg-[#38BDF8] text-white dark:text-[#070D19] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>
                      {isAr
                        ? `معلومات عن «${trimmedSearch}»`
                        : `Lookup "${trimmedSearch}"`}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setStatusScope('all');
                    onResetFilters();
                  }}
                  className={`min-h-[44px] px-5 rounded-xl text-xs font-extrabold cursor-pointer ${
                    isSearching && onSelectEntity
                      ? 'bg-[#F3F5F9] dark:bg-[#162238] text-[#0A1628] dark:text-white border border-slate-200/80 dark:border-white/[0.08]'
                      : 'bg-[#1D4ED8] dark:bg-[#38BDF8] text-white dark:text-[#070D19]'
                  }`}
                >
                  {t.states.resetFilters}
                </button>
              </div>
            </div>
          ) : (
            <div
              className="space-y-3.5 transition-transform duration-150 ease-out"
              style={
                dragOffset !== 0
                  ? { transform: `translateX(${dragOffset}px)`, opacity: 0.92 }
                  : undefined
              }
            >
              {groups.map((group) => {
                const isCollapsed = !isSearching && Boolean(collapsedGroups[group.leagueId]);
                return (
                  <div
                    key={group.leagueId}
                    className="rounded-2xl bg-white dark:bg-[#0B1024]/92 dark:backdrop-blur-md border border-slate-200/85 dark:border-indigo-300/15 overflow-hidden shadow-xs"
                  >
                    {/* Collapsible Header */}
                    <div className="px-4 py-3 bg-[#F5F7FF] dark:bg-[#111733] border-b border-slate-200/80 dark:border-indigo-300/12 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.leagueId)}
                        className="flex items-center gap-2.5 min-w-0 cursor-pointer text-start group"
                      >
                        <LeagueLogo
                          leagueId={group.leagueId}
                          alt={group.title}
                          size="sm"
                        />
                        <span className="font-display text-sm font-extrabold text-[#0A1026] dark:text-white truncate group-hover:text-[#4F46E5] dark:group-hover:text-[#A5B4FC]">
                          {group.title}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-[#4F46E5] dark:text-[#93A4FF] tabular-nums">
                          {group.items.length}
                        </span>
                        {group.liveInGroup > 0 && (
                          <span className="font-mono text-[10.5px] font-bold text-[#E11D48] dark:text-[#FF3B5C] tabular-nums">
                            · {group.liveInGroup} {isAr ? 'مباشر' : 'LIVE'}
                          </span>
                        )}
                        {isCollapsed ? (
                          <ChevronDown className="w-4 h-4 text-[#64748B] shrink-0" />
                        ) : (
                          <ChevronUp className="w-4 h-4 text-[#64748B] shrink-0" />
                        )}
                      </button>

                      {onOpenLeagueHub && (
                        <div className="flex items-center gap-3 text-[11px] font-bold shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenLeagueHub(group.leagueId, 'standings')}
                            className="text-[#1D4ED8] dark:text-[#38BDF8] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trophy className="w-3 h-3" />
                            <span>{isAr ? 'الترتيب' : 'Table'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenLeagueHub(group.leagueId, 'scorers')}
                            className="text-[#526277] dark:text-[#94A3B8] hover:text-[#0A1628] dark:hover:text-white cursor-pointer"
                          >
                            {isAr ? 'الهدافون' : 'Scorers'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenLeagueHub(group.leagueId, 'news')}
                            className="text-[#526277] dark:text-[#94A3B8] hover:text-[#0A1628] dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Newspaper className="w-3 h-3" />
                            <span>{isAr ? 'أخبار' : 'News'}</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Fixture Rows */}
                    {!isCollapsed && (
                      <div className="divide-y divide-slate-100 dark:divide-indigo-300/10">
                        {group.items.map((match) => {
                          const homeName = isAr ? match.home.nameAr : match.home.name;
                          const awayName = isAr ? match.away.nameAr : match.away.name;
                          const hasFav =
                            favoriteTeamIds.includes(match.home.name) ||
                            favoriteTeamIds.includes(match.away.name);
                          const isLive = match.status === 'live';
                          const isFinished = match.status === 'finished';
                          const isScheduled = match.status === 'scheduled';
                          const hasReminder = reminderMatchIds.includes(match.id);
                          const channelLabel = getBroadcastChannel(match, lang);

                          return (
                            <article
                              key={match.id}
                              onClick={() => onOpenMatch(match)}
                              className={`px-4 py-3.5 transition-colors cursor-pointer ${
                                isLive
                                  ? 'bg-[#4F46E5]/[0.06] dark:bg-[#6366F1]/[0.1] hover:bg-[#6366F1]/[0.14]'
                                  : 'hover:bg-[#F2F4FB]/80 dark:hover:bg-[#141B3B]/70'
                              }`}
                            >
                              <div className="flex flex-col sm:grid sm:grid-cols-[84px_1fr_auto] sm:items-center gap-2 sm:gap-3">
                                {/* Status / Time */}
                                <div className="flex items-center justify-between sm:justify-start gap-2 text-xs">
                                  {isLive ? (
                                    <span className="font-mono font-bold text-[#E11D48] dark:text-[#FB7185] inline-flex items-center gap-1.5 tabular-nums">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#E11D48] animate-pulse" />
                                      {match.minuteDisplay || t.status.live}
                                    </span>
                                  ) : isFinished ? (
                                    <span className="font-mono font-semibold text-[#64748B] dark:text-[#94A3B8]">
                                      {t.status.finished}
                                    </span>
                                  ) : (
                                    <span className="font-mono font-bold text-[#1D4ED8] dark:text-[#38BDF8] tabular-nums">
                                      {match.kickoffTime}
                                    </span>
                                  )}

                                  <div className="flex sm:hidden items-center gap-1.5">
                                    {channelLabel && (
                                      <span className="text-[11px] font-medium text-[#526277] dark:text-[#94A3B8] truncate max-w-[130px]">
                                        {channelLabel}
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      aria-label="Favorite"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onToggleFavorite(match.home.name);
                                      }}
                                      className={`min-h-[34px] min-w-[34px] flex items-center justify-center cursor-pointer ${
                                        hasFav ? 'text-[#2563EB] dark:text-[#38BDF8]' : 'text-slate-400'
                                      }`}
                                    >
                                      <Star className="w-4 h-4" fill={hasFav ? 'currentColor' : 'none'} />
                                    </button>
                                  </div>
                                </div>

                                {/* Matchup */}
                                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 sm:gap-3 min-w-0">
                                  <button
                                    type="button"
                                    onClick={(e) => openClub(e, match.home, match.leagueId)}
                                    className="flex items-center justify-end gap-2 min-w-0 cursor-pointer group text-end"
                                  >
                                    <span
                                      className={`text-xs sm:text-[13.5px] truncate group-hover:text-[#1D4ED8] dark:group-hover:text-[#38BDF8] transition-colors ${
                                        match.home.winner
                                          ? 'font-extrabold text-[#0A1628] dark:text-white'
                                          : 'font-semibold text-[#1E293B] dark:text-[#E2E8F0]'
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
                                  </button>

                                  {isLive ? (
                                    <div className="flex flex-col items-center gap-0.5 px-1">
                                      <span className="text-[9.5px] font-extrabold tracking-wider text-[#E11D48] dark:text-[#FB7185] uppercase leading-none">
                                        {t.status.live}
                                      </span>
                                      <div className="flex items-center gap-2">
                                        <span className="font-mono text-base sm:text-lg font-extrabold tabular-nums text-[#0A1628] dark:text-white min-w-[14px] text-center">
                                          {match.home.score ?? 0}
                                        </span>
                                        <LiveMinuteRing minuteDisplay={match.minuteDisplay} />
                                        <span className="font-mono text-base sm:text-lg font-extrabold tabular-nums text-[#0A1628] dark:text-white min-w-[14px] text-center">
                                          {match.away.score ?? 0}
                                        </span>
                                      </div>
                                    </div>
                                  ) : (
                                    <div
                                      className={`min-w-[64px] px-2.5 py-1.5 rounded-xl text-center ${
                                        isFinished
                                          ? 'bg-[#E6EBFA] dark:bg-[#151D3D] text-[#0A1026] dark:text-white'
                                          : 'bg-[#EEF2FF] dark:bg-[#171F45] text-[#4F46E5] dark:text-[#A5B4FC] border border-transparent dark:border-indigo-300/20'
                                      }`}
                                    >
                                      {isScheduled ? (
                                        <span className="font-mono text-xs font-bold tabular-nums">
                                          {match.kickoffTime}
                                        </span>
                                      ) : (
                                        <span className="font-mono text-sm font-bold tabular-nums">
                                          {match.home.score ?? 0} - {match.away.score ?? 0}
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  <button
                                    type="button"
                                    onClick={(e) => openClub(e, match.away, match.leagueId)}
                                    className="flex items-center justify-start gap-2 min-w-0 cursor-pointer group text-start"
                                  >
                                    <ClubBadge
                                      name={match.away.name}
                                      shortName={match.away.shortName}
                                      logo={match.away.logo}
                                      size="sm"
                                    />
                                    <span
                                      className={`text-xs sm:text-[13.5px] truncate group-hover:text-[#1D4ED8] dark:group-hover:text-[#38BDF8] transition-colors ${
                                        match.away.winner
                                          ? 'font-extrabold text-[#0A1628] dark:text-white'
                                          : 'font-semibold text-[#1E293B] dark:text-[#E2E8F0]'
                                      }`}
                                    >
                                      {awayName}
                                    </span>
                                  </button>
                                </div>

                                {/* Actions */}
                                <div className="hidden sm:flex items-center justify-end gap-2 shrink-0">
                                  {channelLabel && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#526277] dark:text-[#94A3B8] max-w-[120px] truncate">
                                      <Tv className="w-3 h-3 shrink-0 text-[#1D4ED8] dark:text-[#38BDF8]" />
                                      <span className="truncate">{channelLabel}</span>
                                    </span>
                                  )}
                                  {!isScheduled &&
                                    (match.home.score ?? 0) + (match.away.score ?? 0) > 0 && (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#E11D48] dark:text-[#FB7185] whitespace-nowrap">
                                        <Play className="w-3 h-3 fill-current" />
                                        <span>{isAr ? 'الأهداف' : 'Goals'}</span>
                                      </span>
                                    )}
                                  {isScheduled && onToggleReminder && (
                                    <button
                                      type="button"
                                      aria-label="Remind"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onToggleReminder(match);
                                      }}
                                      className={`min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center cursor-pointer ${
                                        hasReminder
                                          ? 'text-[#1D4ED8] dark:text-[#38BDF8] bg-[#1D4ED8]/10'
                                          : 'text-slate-400 hover:text-[#1D4ED8]'
                                      }`}
                                    >
                                      {hasReminder ? (
                                        <Bell className="w-3.5 h-3.5 fill-current" />
                                      ) : (
                                        <BellOff className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    aria-label="Favorite"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onToggleFavorite(match.home.name);
                                    }}
                                    className={`min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center cursor-pointer ${
                                      hasFav
                                        ? 'text-[#2563EB] dark:text-[#38BDF8]'
                                        : 'text-slate-400 hover:text-[#2563EB]'
                                    }`}
                                  >
                                    <Star className="w-3.5 h-3.5" fill={hasFav ? 'currentColor' : 'none'} />
                                  </button>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ORGANIZED RIGHT/START SIDEBAR */}
        <aside className="space-y-4 lg:sticky lg:top-20">
          {/* Card 1: Live TV Studio Shortcut */}
          {onOpenLiveTv && (
            <button
              type="button"
              onClick={onOpenLiveTv}
              className="w-full text-start rounded-2xl overflow-hidden bg-[#07152E] border border-slate-200/80 dark:border-white/[0.1] shadow-sm cursor-pointer group"
            >
              <div className="relative h-32 w-full overflow-hidden">
                <img
                  src={liveStudioImg}
                  alt={isAr ? 'استوديو البث المباشر' : 'Live TV studio'}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#07152E] via-[#07152E]/45 to-transparent"
                />
                <span className="absolute bottom-3 start-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-white">
                  <Radio className="w-4 h-4 text-[#FB7185]" />
                  <span>{isAr ? 'القنوات المباشرة' : 'Live TV Hub'}</span>
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-2 text-xs text-white/85">
                <span className="truncate font-semibold">
                  {isAr ? '20+ قناة جزائرية، beIN والعالم' : '20+ Algerian, beIN & world channels'}
                </span>
                <DirArrow className="w-4 h-4 text-[#7DD3FC] shrink-0" />
              </div>
            </button>
          )}

          {/* Card 3: Favorites & Goal Alerts Summary */}
          {onOpenFavorites && (
            <button
              type="button"
              onClick={onOpenFavorites}
              className="w-full text-start rounded-2xl bg-white dark:bg-[#0B1024]/92 border border-slate-200/85 dark:border-indigo-300/15 p-4 flex items-center justify-between gap-3 hover:border-[#6366F1]/50 transition-colors cursor-pointer shadow-xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] dark:bg-[#18204B] text-[#4F46E5] dark:text-[#A5B4FC] flex items-center justify-center shrink-0">
                  <Star className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xs font-extrabold text-[#0A1026] dark:text-white truncate">
                    {isAr ? 'أنديتي وتنبيهات الأهداف' : 'Followed Clubs & Alerts'}
                  </p>
                  <p className="text-[11px] text-[#526277] dark:text-[#94A3B8] mt-0.5 truncate">
                    {isAr
                      ? `${favoriteTeamIds.length} فرق متابعة · التنبيهات مفعّلة`
                      : `${favoriteTeamIds.length} clubs · Alerts active`}
                  </p>
                </div>
              </div>
              <DirArrow className="w-4 h-4 text-[#64748B] shrink-0" />
            </button>
          )}
        </aside>
      </div>
    </section>
  );
}
