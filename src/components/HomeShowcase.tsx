import {
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Newspaper,
  Play,
  Shield,
  Star,
  Trophy,
} from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import type { LeagueId, MatchItem } from '../types/sports';
import { compareMatchesByStrengthAndLive } from '../utils/matchPriority';
import { ClubBadge } from './ClubBadge';
import type { EntityDetailPayload } from './EntityDetailModal';
import { LeagueLogo } from './LeagueLogo';

interface MatchOfTheDayData {
  active: boolean;
  matchId: string;
  title: string;
  note: string;
}

interface HomeShowcaseProps {
  lang: AppLang;
  matches: MatchItem[];
  favoriteTeamIds: string[];
  motd: MatchOfTheDayData | null;
  selectedLeague: LeagueId;
  onSelectLeague: (league: LeagueId) => void;
  onOpenMatch: (match: MatchItem) => void;
  onSelectEntity: (entity: EntityDetailPayload) => void;
  onToggleFavorite: (teamKey: string) => void;
  onOpenLeagueSchedule: (leagueId: Exclude<LeagueId, 'all'>) => void;
  onOpenLeagues: () => void;
  onOpenStandings: (mode: 'standings' | 'scorers') => void;
  onOpenNews: () => void;
  onOpenFavorites: () => void;
  onScrollToMatches: () => void;
}

const FEATURED_LEAGUES: Array<{
  id: Exclude<LeagueId, 'all'>;
  ar: string;
  fr: string;
  en: string;
  short: string;
  bg: string;
  ring: string;
  accent: string;
}> = [
  {
    id: 'eng.1',
    ar: 'الإنجليزي',
    fr: 'Premier League',
    en: 'Premier',
    short: 'PL',
    bg: 'from-[#3B0764] via-[#4C1D95] to-[#1E1B4B]',
    ring: 'border-purple-400/35',
    accent: 'text-purple-100',
  },
  {
    id: 'esp.1',
    ar: 'الإسباني',
    fr: 'La Liga',
    en: 'La Liga',
    short: 'LL',
    bg: 'from-[#7F1D1D] via-[#B91C1C] to-[#1E1B4B]',
    ring: 'border-rose-400/35',
    accent: 'text-rose-100',
  },
  {
    id: 'ita.1',
    ar: 'الإيطالي',
    fr: 'Serie A',
    en: 'Serie A',
    short: 'SA',
    bg: 'from-[#0C4A6E] via-[#0284C7] to-[#172554]',
    ring: 'border-sky-400/35',
    accent: 'text-sky-100',
  },
  {
    id: 'ger.1',
    ar: 'الألماني',
    fr: 'Bundesliga',
    en: 'Bundesliga',
    short: 'BL',
    bg: 'from-[#991B1B] via-[#DC2626] to-[#27102E]',
    ring: 'border-red-400/35',
    accent: 'text-red-50',
  },
  {
    id: 'fra.1',
    ar: 'الفرنسي',
    fr: 'Ligue 1',
    en: 'Ligue 1',
    short: 'L1',
    bg: 'from-[#422006] via-[#CA8A04] to-[#1E1B4B]',
    ring: 'border-amber-300/40',
    accent: 'text-amber-50',
  },
  {
    id: 'uefa.champions',
    ar: 'أبطال أوروبا',
    fr: 'UCL',
    en: 'UCL',
    short: '★',
    bg: 'from-[#172554] via-[#1D4ED8] to-[#312E81]',
    ring: 'border-blue-400/40',
    accent: 'text-blue-100',
  },
  {
    id: 'dz.1',
    ar: 'الجزائر 1',
    fr: 'Ligue 1 DZ',
    en: 'Ligue 1 DZ',
    short: 'DZ',
    bg: 'from-[#064E3B] via-[#059669] to-[#0F172A]',
    ring: 'border-emerald-400/35',
    accent: 'text-emerald-100',
  },
];

const CLUB_COUNTRY_MAP: Record<string, { ar: string; fr: string; en: string }> = {
  'Real Madrid': { ar: 'إسبانيا', fr: 'Espagne', en: 'Spain' },
  'FC Barcelona': { ar: 'إسبانيا', fr: 'Espagne', en: 'Spain' },
  'Barcelona': { ar: 'إسبانيا', fr: 'Espagne', en: 'Spain' },
  'Arsenal': { ar: 'إنجلترا', fr: 'Angleterre', en: 'England' },
  'Liverpool': { ar: 'إنجلترا', fr: 'Angleterre', en: 'England' },
  'Manchester City': { ar: 'إنجلترا', fr: 'Angleterre', en: 'England' },
  'Manchester United': { ar: 'إنجلترا', fr: 'Angleterre', en: 'England' },
  'Chelsea': { ar: 'إنجلترا', fr: 'Angleterre', en: 'England' },
  'Paris Saint-Germain': { ar: 'فرنسا', fr: 'France', en: 'France' },
  'Bayern Munich': { ar: 'ألمانيا', fr: 'Allemagne', en: 'Germany' },
  'Inter Milan': { ar: 'إيطاليا', fr: 'Italie', en: 'Italy' },
  'AC Milan': { ar: 'إيطاليا', fr: 'Italie', en: 'Italy' },
  'Juventus': { ar: 'إيطاليا', fr: 'Italie', en: 'Italy' },
  'Al Hilal': { ar: 'السعودية', fr: 'Arabie saoudite', en: 'Saudi Arabia' },
  'Al Nassr': { ar: 'السعودية', fr: 'Arabie saoudite', en: 'Saudi Arabia' },
  'Al Ahli': { ar: 'السعودية', fr: 'Arabie saoudite', en: 'Saudi Arabia' },
  'MC Alger': { ar: 'الجزائر', fr: 'Algérie', en: 'Algeria' },
  'CR Belouizdad': { ar: 'الجزائر', fr: 'Algérie', en: 'Algeria' },
  'JS Kabylie': { ar: 'الجزائر', fr: 'Algérie', en: 'Algeria' },
  'USM Alger': { ar: 'الجزائر', fr: 'Algérie', en: 'Algeria' },
  'Algeria': { ar: 'المنتخب الوطني', fr: 'Sélection nationale', en: 'National Team' },
};

const CLUB_AR_MAP: Record<string, string> = {
  'Real Madrid': 'ريال مدريد',
  'FC Barcelona': 'برشلونة',
  Barcelona: 'برشلونة',
  Arsenal: 'أرسنال',
  Liverpool: 'ليفربول',
  'Manchester City': 'مانشستر سيتي',
  'Manchester United': 'مانشستر يونايتد',
  Chelsea: 'تشيلسي',
  'Paris Saint-Germain': 'باريس سان جيرمان',
  'Bayern Munich': 'بايرن ميونخ',
  'Inter Milan': 'إنتر ميلان',
  'AC Milan': 'ميلان',
  Juventus: 'يوفنتوس',
  'Al Hilal': 'الهلال',
  'Al Nassr': 'النصر',
  'Al Ahli': 'الأهلي',
  'MC Alger': 'مولودية الجزائر',
  'CR Belouizdad': 'شباب بلوزداد',
  'JS Kabylie': 'شبيبة القبائل',
  'USM Alger': 'اتحاد العاصمة',
  'ES Sétif': 'وفاق سطيف',
  'CS Constantine': 'شباب قسنطينة',
  'MC Oran': 'مولودية وهران',
  Algeria: 'المنتخب الجزائري',
};

export function HomeShowcase({
  lang,
  matches,
  favoriteTeamIds,
  motd,
  selectedLeague,
  onSelectLeague,
  onOpenMatch,
  onSelectEntity,
  onToggleFavorite,
  onOpenLeagueSchedule,
  onOpenLeagues,
  onOpenStandings,
  onOpenNews,
  onOpenFavorites,
  onScrollToMatches,
}: HomeShowcaseProps) {
  const isAr = lang === 'ar';
  const MoreChevron = isAr ? ChevronLeft : ChevronRight;

  // Pick the strongest featured match (admin MOTD → live clash → big scheduled → best finished)
  const featuredMatch: MatchItem | null = (() => {
    if (motd?.active && motd.matchId) {
      const hit = matches.find((m) => m.id === motd.matchId);
      if (hit) return hit;
    }
    if (matches.length === 0) return null;
    const sorted = [...matches].sort(compareMatchesByStrengthAndLive);
    return sorted[0] || null;
  })();

  const displayedTeams = favoriteTeamIds;

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-1 pb-2 space-y-4">
      {/* 1. Featured Glowing Live Match Card */}
      {featuredMatch && (
        <div className="featured-match-rim">
          <div
            role="button"
            tabIndex={0}
            onClick={() => onOpenMatch(featuredMatch)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenMatch(featuredMatch);
              }
            }}
            className="relative rounded-[1.25rem] overflow-hidden bg-gradient-to-r from-[#071A17] via-[#090D22] to-[#0C1232] px-3.5 sm:px-5 py-3.5 text-white cursor-pointer hover:brightness-110 transition-[filter]"
          >
            {/* Subtle side glows inside the card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 start-0 w-24 bg-gradient-to-r from-emerald-500/20 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 end-0 w-24 bg-gradient-to-l from-blue-500/25 to-transparent"
            />

            {/* Top Label Row */}
            <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black tracking-wide shrink-0 ${
                  featuredMatch.status === 'live'
                    ? 'bg-[#E11D48] text-white shadow-[0_0_12px_rgba(225,29,72,0.55)]'
                    : featuredMatch.status === 'finished'
                    ? 'bg-slate-600/70 text-white'
                    : 'bg-indigo-500/30 text-indigo-100 border border-indigo-300/25'
                }`}
              >
                <Play className="w-2.5 h-2.5 fill-current" />
                <span>
                  {featuredMatch.status === 'live'
                    ? 'LIVE'
                    : featuredMatch.status === 'finished'
                    ? 'FT'
                    : isAr
                    ? 'قمة اليوم'
                    : 'TOP'}
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-slate-200/95 truncate">
                <LeagueLogo
                  leagueId={featuredMatch.leagueId}
                  alt={isAr ? featuredMatch.leagueNameAr : featuredMatch.leagueName}
                  size="xs"
                  bare
                />
                <span className="truncate">
                  {isAr
                    ? featuredMatch.leagueNameAr
                    : lang === 'fr'
                    ? featuredMatch.leagueNameFr
                    : featuredMatch.leagueName}
                </span>
              </span>

              <MoreChevron className="w-4 h-4 text-indigo-200/70 shrink-0" />
            </div>

            {/* Teams + Center Time/Score */}
            <div className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 sm:gap-4">
              <div className="flex items-center justify-end gap-2 min-w-0">
                <span className="text-xs sm:text-sm font-extrabold text-white truncate text-end">
                  {isAr ? featuredMatch.home.nameAr : featuredMatch.home.name}
                </span>
                <ClubBadge
                  name={featuredMatch.home.name}
                  shortName={featuredMatch.home.shortName}
                  logo={featuredMatch.home.logo}
                  size="md"
                />
              </div>

              <div className="flex flex-col items-center justify-center shrink-0 min-w-[74px]">
                <div className="px-3 py-1 rounded-xl bg-[#050817]/90 border border-white/15 font-mono text-sm sm:text-base font-black tabular-nums tracking-wide text-white shadow-inner">
                  {featuredMatch.status === 'scheduled'
                    ? featuredMatch.kickoffTime
                    : `${featuredMatch.home.score ?? 0} - ${featuredMatch.away.score ?? 0}`}
                </div>
                {featuredMatch.status === 'live' && (
                  <span className="mt-1 font-mono text-[10px] font-bold text-[#FF3B5C] tabular-nums">
                    {featuredMatch.minuteDisplay || 'LIVE'}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-start gap-2 min-w-0">
                <ClubBadge
                  name={featuredMatch.away.name}
                  shortName={featuredMatch.away.shortName}
                  logo={featuredMatch.away.logo}
                  size="md"
                />
                <span className="text-xs sm:text-sm font-extrabold text-white truncate text-start">
                  {isAr ? featuredMatch.away.nameAr : featuredMatch.away.name}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Competitions Square Icon Strip */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="font-display text-sm sm:text-base font-extrabold text-[#0A1026] dark:text-white inline-flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#6366F1] dark:text-[#818CF8]" />
            <span>{isAr ? 'البطولات' : lang === 'fr' ? 'Compétitions' : 'Competitions'}</span>
          </h2>
          <button
            type="button"
            onClick={onOpenLeagues}
            className="text-xs font-bold text-[#4F46E5] dark:text-[#93A4FF] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
          >
            <span>{isAr ? 'عرض الكل' : lang === 'fr' ? 'Voir tout' : 'See all'}</span>
            <MoreChevron className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {FEATURED_LEAGUES.map((league) => {
            const active = selectedLeague === league.id;
            const label = isAr ? league.ar : lang === 'fr' ? league.fr : league.en;
            return (
              <button
                key={league.id}
                type="button"
                onClick={() => {
                  onSelectLeague(league.id);
                  onOpenLeagueSchedule(league.id);
                }}
                className={`w-[74px] sm:w-[92px] shrink-0 rounded-2xl p-2 flex flex-col items-center justify-center gap-1.5 bg-white dark:bg-[#0B1024]/92 border transition-all cursor-pointer ${
                  active
                    ? 'border-[#6366F1] dark:border-[#818CF8] ring-2 ring-[#6366F1]/35 -translate-y-0.5'
                    : 'border-slate-200/80 dark:border-indigo-300/15 hover:border-indigo-400/45'
                }`}
              >
                <LeagueLogo
                  leagueId={league.id}
                  alt={label}
                  size="lg"
                  fallbackLabel={league.short}
                />
                <span className="text-[10.5px] font-bold text-[#1E293B] dark:text-[#DCE2FF] leading-tight text-center truncate w-full">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. My Teams Card Strip (only shown when user has selected favorites) */}
      {displayedTeams.length > 0 && (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="font-display text-sm sm:text-base font-extrabold text-[#0A1026] dark:text-white inline-flex items-center gap-2">
            <Star className="w-4 h-4 text-[#6366F1] dark:text-[#A5B4FC]" fill="currentColor" />
            <span>{isAr ? 'أنديتي' : lang === 'fr' ? 'Mes Équipes' : 'My Teams'}</span>
          </h2>
          <button
            type="button"
            onClick={onOpenFavorites}
            className="text-xs font-bold text-[#4F46E5] dark:text-[#93A4FF] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
          >
            <span>{isAr ? 'عرض الكل' : lang === 'fr' ? 'Voir tout' : 'See all'}</span>
            <MoreChevron className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
          {displayedTeams.slice(0, 6).map((teamName) => {
            const lower = teamName.toLowerCase();
            let matchedLogo: string | undefined;
            let matchedAr: string | undefined;
            let matchedShort: string | undefined;
            for (const m of matches) {
              if (m.home.name.toLowerCase() === lower || m.home.name.toLowerCase().includes(lower)) {
                matchedLogo = m.home.logo;
                matchedAr = m.home.nameAr;
                matchedShort = m.home.shortName;
                break;
              }
              if (m.away.name.toLowerCase() === lower || m.away.name.toLowerCase().includes(lower)) {
                matchedLogo = m.away.logo;
                matchedAr = m.away.nameAr;
                matchedShort = m.away.shortName;
                break;
              }
            }
            const nameAr = matchedAr || CLUB_AR_MAP[teamName] || teamName;
            const shortName = matchedShort || teamName.slice(0, 3).toUpperCase();
            const countryObj = CLUB_COUNTRY_MAP[teamName];
            const country = countryObj
              ? isAr
                ? countryObj.ar
                : lang === 'fr'
                ? countryObj.fr
                : countryObj.en
              : isAr
              ? 'نادي مفضل'
              : 'Followed club';
            const isFav = favoriteTeamIds.includes(teamName);
            return (
              <div
                key={teamName}
                role="button"
                tabIndex={0}
                onClick={() =>
                  onSelectEntity({
                    kind: 'club',
                    name: teamName,
                    nameAr,
                    shortName,
                    logo: matchedLogo,
                    allowKindSwitch: true,
                  })
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectEntity({
                      kind: 'club',
                      name: teamName,
                      nameAr,
                      shortName,
                      logo: matchedLogo,
                      allowKindSwitch: true,
                    });
                  }
                }}
                className="relative min-w-[270px] sm:min-w-[300px] flex-1 rounded-2xl overflow-hidden bg-white dark:bg-gradient-to-r dark:from-[#0C1229] dark:via-[#121B3D] dark:to-[#0E1632] border border-slate-200/85 dark:border-indigo-300/20 px-4 py-3 flex items-center justify-between gap-3 cursor-pointer hover:border-indigo-400/50 transition-colors"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-6 end-10 w-24 h-24 rounded-full bg-indigo-500/15 blur-2xl"
                />
                <div className="relative z-10 flex items-center gap-3 min-w-0">
                  <ClubBadge
                    name={teamName}
                    shortName={shortName}
                    logo={matchedLogo}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="font-display text-sm font-extrabold text-[#0A1026] dark:text-white truncate">
                      {isAr ? nameAr : teamName}
                    </p>
                    <p className="text-[11px] font-semibold text-[#4F5D80] dark:text-[#98A2CC] truncate">
                      {country}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(teamName);
                  }}
                  className={`relative z-10 min-h-[34px] px-3 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                    isFav
                      ? 'bg-[#4F46E5]/15 dark:bg-[#6366F1]/25 text-[#4F46E5] dark:text-[#C7D2FE] border border-indigo-400/35'
                      : 'bg-[#F2F4FB] dark:bg-white/10 text-[#0A1026] dark:text-white border border-slate-200/80 dark:border-white/15'
                  }`}
                >
                  <Star className="w-3 h-3" fill={isFav ? 'currentColor' : 'none'} />
                  <span>
                    {isFav
                      ? isAr
                        ? 'متابع'
                        : lang === 'fr'
                        ? 'Suivi'
                        : 'Saved'
                      : isAr
                      ? 'متابعة'
                      : lang === 'fr'
                      ? 'Suivre'
                      : 'Follow'}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {/* 4. Quick 4-Tile Action Strip (Standings · News · Stats · Matches) */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {(
          [
            {
              key: 'standings',
              label: isAr ? 'الترتيب' : lang === 'fr' ? 'Classement' : 'Table',
              icon: Trophy,
              iconColor: 'text-[#FBBF24]',
              onClick: () => onOpenStandings('standings'),
            },
            {
              key: 'news',
              label: isAr ? 'الأخبار' : lang === 'fr' ? 'Actualités' : 'News',
              icon: Newspaper,
              iconColor: 'text-[#C7D2FE]',
              onClick: onOpenNews,
            },
            {
              key: 'stats',
              label: isAr ? 'الإحصائيات' : lang === 'fr' ? 'Statistiques' : 'Stats',
              icon: BarChart3,
              iconColor: 'text-[#60A5FA]',
              onClick: () => onOpenStandings('scorers'),
            },
            {
              key: 'matches',
              label: isAr ? 'المباريات' : lang === 'fr' ? 'Matchs' : 'Matches',
              icon: Calendar,
              iconColor: 'text-[#E0E7FF]',
              onClick: onScrollToMatches,
            },
          ] as const
        ).map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.key}
              type="button"
              onClick={tile.onClick}
              className="rounded-2xl bg-white dark:bg-[#0B1024]/92 border border-slate-200/85 dark:border-indigo-300/15 hover:border-indigo-400/50 py-3 px-2 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Icon className={`w-5 h-5 ${tile.iconColor}`} strokeWidth={2.1} />
              <span className="text-[11px] font-bold text-[#1E293B] dark:text-[#DCE2FF] truncate max-w-full">
                {tile.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
