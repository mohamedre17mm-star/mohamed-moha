import { getLeaguePriority } from '../data/sportsFallbackData.ts';
import type { LeagueId, MatchItem, MatchStatus } from '../types/sports';

const STATUS_RANK: Record<MatchStatus, number> = {
  live: 0,
  scheduled: 1,
  finished: 2,
  postponed: 3,
};

/**
 * Base prestige score for each competition (higher = stronger / higher profile).
 */
const LEAGUE_STRENGTH_SCORE: Record<Exclude<LeagueId, 'all'>, number> = {
  'fifa.world': 100,
  'uefa.champions': 99,
  'eng.1': 95,
  'esp.1': 93,
  'ita.1': 90,
  'ger.1': 88,
  'fra.1': 85,
  'uefa.europa': 82,
  'caf.nations': 80,
  'algeria.nt': 79,
  'uefa.europa.conf': 75,
  'caf.champions': 74,
  'eng.fa': 72,
  'esp.copa_del_rey': 71,
  'ita.coppa_italia': 69,
  'ger.dfb_pokal': 68,
  'eng.league_cup': 66,
  'sau.1': 64,
  'por.1': 63,
  'ned.1': 61,
  'tur.1': 58,
  'bel.1': 56,
  'caf.confed': 55,
  'dz.1': 65,
  'bra.1': 52,
  'arg.1': 50,
  'usa.1': 48,
  'egy.1': 46,
  'mar.1': 45,
  'tun.1': 44,
  'qat.1': 42,
  'fifa.cwc': 96,
  'uefa.super_cup': 87,
  'uefa.nations': 83,
  'esp.super_cup': 81,
  'ita.super_cup': 78,
  'conmebol.libertadores': 76,
  'afc.champions': 73,
  'fra.coupe_de_france': 67,
  'concacaf.champions': 57,
  'fifa.friendly': 43,
  'world.other': 30,
  'dz.2': 8,
};

const TIER_1_CLUBS: string[] = [
  'real madrid',
  'barcelona',
  'manchester city',
  'man city',
  'liverpool',
  'arsenal',
  'chelsea',
  'manchester united',
  'man utd',
  'bayern munich',
  'bayern',
  'paris saint-germain',
  'paris saint germain',
  'psg',
  'inter milan',
  'internazionale',
  'inter',
  'ac milan',
  'milan',
  'juventus',
  'atletico madrid',
  'atlético madrid',
  'borussia dortmund',
  'dortmund',
  'tottenham',
  'napoli',
  'bayer leverkusen',
  'leverkusen',
  // Top national teams
  'algeria',
  'france',
  'argentina',
  'brazil',
  'spain',
  'england',
  'germany',
  'portugal',
  'italy',
  'netherlands',
  'belgium',
  'morocco',
  'croatia',
  'uruguay',
  'colombia',
];

const TIER_2_CLUBS: string[] = [
  'newcastle',
  'aston villa',
  'roma',
  'as roma',
  'lazio',
  'atalanta',
  'fiorentina',
  'sevilla',
  'athletic club',
  'athletic bilbao',
  'real sociedad',
  'villarreal',
  'real betis',
  'rb leipzig',
  'leipzig',
  'benfica',
  'porto',
  'sporting cp',
  'sporting',
  'ajax',
  'psv',
  'feyenoord',
  'monaco',
  'marseille',
  'olympique marseille',
  'lyon',
  'lille',
  'galatasaray',
  'fenerbahce',
  'fenerbahçe',
  'besiktas',
  'al hilal',
  'al-hilal',
  'al nassr',
  'al-nassr',
  'al ahli',
  'al-ahli',
  'al ittihad',
  'al-ittihad',
  'al ahly',
  'zamalek',
  'esperance',
  'espérance',
  'wydad',
  'raja',
  'mamelodi sundowns',
  'sundowns',
  'mc alger',
  'usm alger',
  'cr belouizdad',
  'js kabylie',
  'es setif',
  'es sétif',
  'cs constantine',
  'mc oran',
  'egypt',
  'tunisia',
  'senegal',
  'ivory coast',
  'nigeria',
  'cameroon',
  'ghana',
];

const TIER_1_AR: string[] = [
  'ريال مدريد',
  'برشلونة',
  'مانشستر سيتي',
  'ليفربول',
  'أرسنال',
  'ارسنال',
  'تشيلسي',
  'مانشستر يونايتد',
  'بايرن ميونخ',
  'بايرن ميونيخ',
  'باريس سان جيرمان',
  'إنتر ميلان',
  'انتر ميلان',
  'ميلان',
  'يوفنتوس',
  'أتلتيكو مدريد',
  'اتلتيكو مدريد',
  'بوروسيا دورتموند',
  'دورتموند',
  'توتنهام',
  'نابولي',
  'باير ليفركوزن',
  'الجزائر',
  'فرنسا',
  'الأرجنتين',
  'البرازيل',
  'إسبانيا',
  'إنجلترا',
  'ألمانيا',
  'البرتغال',
  'إيطاليا',
  'هولندا',
  'المغرب',
];

const TIER_2_AR: string[] = [
  'نيوكاسل',
  'أستون فيلا',
  'روما',
  'لاتسيو',
  'أتالانتا',
  'إشبيلية',
  'أتلتيك بيلباو',
  'ريال سوسيداد',
  'فياريال',
  'بنفيكا',
  'بورتو',
  'سبورتينغ',
  'أياكس',
  'مارسيليا',
  'موناكو',
  'ليون',
  'ليل',
  'غلطة سراي',
  'فنربخشة',
  'الهلال',
  'النصر',
  'الأهلي',
  'الاتحاد',
  'الزمالك',
  'الترجي',
  'الوداد',
  'الرجاء',
  'صن داونز',
  'مولودية الجزائر',
  'اتحاد العاصمة',
  'شباب بلوزداد',
  'شبيبة القبائل',
  'وفاق سطيف',
  'شباب قسنطينة',
  'مولودية وهران',
  'مصر',
  'تونس',
  'السنغال',
  'نيجيريا',
];

function includesExactToken(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false;
  if (haystack === needle) return true;
  if (needle.length <= 5) {
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|[^a-z])${escaped}(?:$|[^a-z])`).test(haystack);
  }
  return haystack.includes(needle);
}

export function getClubTierScore(name: string, nameAr = ''): number {
  const n = (name || '').toLowerCase().trim();
  const ar = (nameAr || '').trim();

  if (TIER_1_CLUBS.some((c) => includesExactToken(n, c)) || TIER_1_AR.some((c) => ar.includes(c))) {
    return 30;
  }
  if (TIER_2_CLUBS.some((c) => includesExactToken(n, c)) || TIER_2_AR.some((c) => ar.includes(c))) {
    return 18;
  }
  return 0;
}

export function getLeagueStrengthScore(leagueId: Exclude<LeagueId, 'all'>): number {
  return LEAGUE_STRENGTH_SCORE[leagueId] ?? Math.max(0, 60 - getLeaguePriority(leagueId));
}

export function getMatchStrengthScore(match: MatchItem): number {
  const leagueScore = getLeagueStrengthScore(match.leagueId);
  const homeTier = getClubTierScore(match.home.name, match.home.nameAr);
  const awayTier = getClubTierScore(match.away.name, match.away.nameAr);

  // Big-clash / derby bonus when both sides are marquee clubs
  let clashBonus = 0;
  if (homeTier >= 30 && awayTier >= 30) {
    clashBonus = 24;
  } else if (homeTier >= 18 && awayTier >= 18) {
    clashBonus = 14;
  } else if ((homeTier >= 30 && awayTier >= 18) || (awayTier >= 30 && homeTier >= 18)) {
    clashBonus = 10;
  }

  // Slight excitement bump for live/finished matches with goals
  const goals = (match.home.score ?? 0) + (match.away.score ?? 0);
  const goalBonus = match.status === 'live' ? Math.min(goals * 2, 8) : 0;

  return leagueScore + homeTier + awayTier + clashBonus + goalBonus;
}

/**
 * Comparator used inside a single league group:
 * Live matches first -> Strongest marquee match first -> Earliest kickoff time.
 */
export function compareMatchesInLeague(a: MatchItem, b: MatchItem): number {
  const sDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
  if (sDiff !== 0) return sDiff;
  const strengthDiff = getMatchStrengthScore(b) - getMatchStrengthScore(a);
  if (strengthDiff !== 0) return strengthDiff;
  return a.kickoffTime.localeCompare(b.kickoffTime);
}

const NON_DZ_ARAB_OR_WORLD = new Set<Exclude<LeagueId, 'all'>>([
  'sau.1',
  'egy.1',
  'mar.1',
  'tun.1',
  'qat.1',
  'dz.2',
  'world.other',
]);

/**
 * Strictly transitive priority bucket:
 *  0 = Algeria NT / Ligue 1 (always #1 ahead of other Arab & world.other leagues)
 *  0 = Other non-Arab top leagues when LIVE (e.g. Premier League / Champions League)
 *  1 = Non-DZ Arab & world.other leagues when LIVE (always BELOW Algerian Ligue 1!)
 *  2 = Non-Arab leagues scheduled
 *  3 = Non-DZ Arab & world.other leagues scheduled
 *  4 = Non-Arab leagues finished/postponed
 *  5 = Non-DZ Arab & world.other leagues finished/postponed
 */
function getMatchBucket(leagueId: Exclude<LeagueId, 'all'>, status: MatchStatus): number {
  const isDzTop = leagueId === 'algeria.nt' || leagueId === 'dz.1';
  const isArabOther = NON_DZ_ARAB_OR_WORLD.has(leagueId);
  if (isDzTop) {
    return status === 'live' ? 0 : status === 'scheduled' ? 1 : 4;
  }
  if (isArabOther) {
    return status === 'live' ? 2 : status === 'scheduled' ? 3 : 5;
  }
  return status === 'live' ? 0 : status === 'scheduled' ? 1 : 4;
}

/**
 * Comparator for flat global match lists (API & client fallback):
 * Algeria NT / Ligue 1 always beat other Arab/world leagues (even if those are live).
 */
export function compareMatchesByStrengthAndLive(a: MatchItem, b: MatchItem): number {
  const bDiff = getMatchBucket(a.leagueId, a.status) - getMatchBucket(b.leagueId, b.status);
  if (bDiff !== 0) return bDiff;
  const leagueDiff = getLeagueStrengthScore(b.leagueId) - getLeagueStrengthScore(a.leagueId);
  if (leagueDiff !== 0) return leagueDiff;
  const sDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
  if (sDiff !== 0) return sDiff;
  const strengthDiff = getMatchStrengthScore(b) - getMatchStrengthScore(a);
  if (strengthDiff !== 0) return strengthDiff;
  return a.kickoffTime.localeCompare(b.kickoffTime);
}

/**
 * Comparator for collapsible league groups in the MatchList UI:
 * Strictly transitive: Algerian NT / Ligue 1 always appear ahead of Moroccan, Tunisian,
 * Egyptian, Saudi, Qatari, and world.other leagues — even when those matches are live.
 */
export function compareLeagueGroups(
  a: { leagueId: Exclude<LeagueId, 'all'>; liveInGroup: number; items: MatchItem[] },
  b: { leagueId: Exclude<LeagueId, 'all'>; liveInGroup: number; items: MatchItem[] }
): number {
  const groupStatus = (g: { liveInGroup: number; items: MatchItem[] }): MatchStatus => {
    if (g.liveInGroup > 0) return 'live';
    if (g.items.some((m) => m.status === 'scheduled')) return 'scheduled';
    if (g.items.some((m) => m.status === 'finished')) return 'finished';
    return 'postponed';
  };

  const bDiff =
    getMatchBucket(a.leagueId, groupStatus(a)) - getMatchBucket(b.leagueId, groupStatus(b));
  if (bDiff !== 0) return bDiff;

  const leagueDiff = getLeagueStrengthScore(b.leagueId) - getLeagueStrengthScore(a.leagueId);
  if (leagueDiff !== 0) return leagueDiff;

  const maxStrengthA = a.items.reduce((max, m) => Math.max(max, getMatchStrengthScore(m)), 0);
  const maxStrengthB = b.items.reduce((max, m) => Math.max(max, getMatchStrengthScore(m)), 0);
  if (maxStrengthB !== maxStrengthA) return maxStrengthB - maxStrengthA;

  return b.liveInGroup - a.liveInGroup;
}
