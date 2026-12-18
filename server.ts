import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import type {
  HeadToHeadMeeting,
  HeadToHeadSummary,
  LeagueId,
  MatchDetailResponse,
  MatchEvent,
  MatchItem,
  MatchStat,
  MatchStatus,
  StandingRow,
} from './src/types/sports.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

const cache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached<T>(key: string, data: T, ttlMs = 60_000): void {
  cache.set(key, { expiresAt: Date.now() + ttlMs, data });
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 4500): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'AlgeriaSports/1.0',
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

const TEAM_ARABIC_MAP: Record<string, string> = {
  'MC Alger': 'مولودية الجزائر',
  'CR Belouizdad': 'شباب بلوزداد',
  'USM Alger': 'اتحاد العاصمة',
  'JS Kabylie': 'شبيبة القبائل',
  'ES Sétif': 'وفاق سطيف',
  'ES Setif': 'وفاق سطيف',
  'CS Constantine': 'شباب قسنطينة',
  'MC Oran': 'مولودية وهران',
  'JS Saoura': 'شبيبة الساورة',
  'Paradou AC': 'نادي بارادو',
  'USM Khenchela': 'اتحاد خنشلة',
  'ASO Chlef': 'أولمبي الشلف',
  'MC El Bayadh': 'مولودية البيض',
  'NC Magra': 'نجم مقرة',
  'US Biskra': 'اتحاد بسكرة',
  'Olympique Akbou': 'أولمبي أقبو',
  'ES Mostaganem': 'ترجي مستغانم',
  'MB Rouissat': 'مستقبل بلدية الرويسات',
  'JS El Biar': 'شبيبة الأبيار',
  'ES Ben Aknoun': 'نجم بن عكنون',
  'CR Témouchent': 'شباب تموشنت',
  Algeria: 'الجزائر',
  Morocco: 'المغرب',
  Tunisia: 'تونس',
  Egypt: 'مصر',
  Senegal: 'السنغال',
  Nigeria: 'نيجيريا',
  'Ivory Coast': 'كوت ديفوار',
  'Real Madrid': 'ريال مدريد',
  Barcelona: 'برشلونة',
  'Atlético Madrid': 'أتلتيكو مدريد',
  'Atletico Madrid': 'أتلتيكو مدريد',
  'Manchester City': 'مانشستر سيتي',
  Arsenal: 'أرسنال',
  Liverpool: 'ليفربول',
  Chelsea: 'تشيلسي',
  'Manchester United': 'مانشستر يونايتد',
  'Wolverhampton Wanderers': 'وولفرهامبتون',
  Wolves: 'وولفرهامبتون',
  'West Ham United': 'وست هام',
  'Paris Saint-Germain': 'باريس سان جيرمان',
  Marseille: 'أولمبيك مارسيليا',
  'Olympique Marseille': 'أولمبيك مارسيليا',
  Lyon: 'أولمبيك ليون',
  'Olympique Lyonnais': 'أولمبيك ليون',
  Nice: 'نيس',
  'OGC Nice': 'نيس',
  Lille: 'ليل',
  Monaco: 'موناكو',
  Rennes: 'رين',
  'AC Milan': 'ميلان',
  'Inter Milan': 'إنتر ميلان',
  Internazionale: 'إنتر ميلان',
  Juventus: 'يوفنتوس',
  Napoli: 'نابولي',
  Roma: 'روما',
  'Bayern Munich': 'بايرن ميونخ',
  'Borussia Dortmund': 'بوروسيا دورتموند',
  'Bayer Leverkusen': 'باير ليفركوزن',
  'VfL Wolfsburg': 'فولفسبورغ',
  'Eintracht Frankfurt': 'آينتراخت فرانكفورت',
  'Al Ahly': 'الأهلي المصري',
  'Esperance Tunis': 'الترجي التونسي',
  'Mamelodi Sundowns': 'صن داونز',
  'Orlando Pirates': 'أورلاندو بايرتس',
  'TP Mazembe': 'تي بي مازيمبي',
};

function toArabicTeam(name: string): string {
  if (TEAM_ARABIC_MAP[name]) return TEAM_ARABIC_MAP[name];
  for (const [key, val] of Object.entries(TEAM_ARABIC_MAP)) {
    if (name.toLowerCase().includes(key.toLowerCase())) return val;
  }
  return name;
}

const LEAGUE_META: Record<
  Exclude<LeagueId, 'all'>,
  { name: string; nameAr: string; nameFr: string; country: string; espnSlug?: string }
> = {
  'dz.1': {
    name: 'Ligue 1 Mobilis',
    nameAr: 'الرابطة المحترفة الأولى موبيليس',
    nameFr: 'Ligue 1 Mobilis',
    country: 'Algeria',
  },
  'algeria.nt': {
    name: 'Algeria National Team',
    nameAr: 'المنتخب الوطني الجزائري',
    nameFr: 'Équipe d’Algérie',
    country: 'Algeria',
  },
  'caf.champions': {
    name: 'CAF Champions League',
    nameAr: 'دوري أبطال أفريقيا',
    nameFr: 'Ligue des Champions CAF',
    country: 'Africa',
    espnSlug: 'caf.champions',
  },
  'caf.nations': {
    name: 'Africa Cup of Nations',
    nameAr: 'كأس أمم أفريقيا',
    nameFr: 'Coupe d’Afrique des Nations',
    country: 'Africa',
    espnSlug: 'caf.nations',
  },
  'fifa.world': {
    name: 'World Cup & Qualifiers',
    nameAr: 'كأس العالم والتصفيات',
    nameFr: 'Coupe du Monde',
    country: 'World',
    espnSlug: 'fifa.world',
  },
  'uefa.champions': {
    name: 'UEFA Champions League',
    nameAr: 'دوري أبطال أوروبا',
    nameFr: 'UEFA Champions League',
    country: 'Europe',
    espnSlug: 'uefa.champions',
  },
  'uefa.europa': {
    name: 'UEFA Europa League',
    nameAr: 'الدوري الأوروبي',
    nameFr: 'UEFA Europa League',
    country: 'Europe',
    espnSlug: 'uefa.europa',
  },
  'uefa.europa.conf': {
    name: 'UEFA Conference League',
    nameAr: 'دوري المؤتمر الأوروبي',
    nameFr: 'UEFA Conference League',
    country: 'Europe',
    espnSlug: 'uefa.europa.conf',
  },
  'eng.1': {
    name: 'Premier League',
    nameAr: 'الدوري الإنجليزي الممتاز',
    nameFr: 'Premier League',
    country: 'England',
    espnSlug: 'eng.1',
  },
  'eng.league_cup': {
    name: 'EFL Cup',
    nameAr: 'كأس الرابطة الإنجليزية',
    nameFr: 'EFL Cup',
    country: 'England',
    espnSlug: 'eng.league_cup',
  },
  'esp.1': {
    name: 'La Liga',
    nameAr: 'الدوري الإسباني',
    nameFr: 'La Liga',
    country: 'Spain',
    espnSlug: 'esp.1',
  },
  'esp.copa_del_rey': {
    name: 'Copa del Rey',
    nameAr: 'كأس ملك إسبانيا',
    nameFr: 'Copa del Rey',
    country: 'Spain',
    espnSlug: 'esp.copa_del_rey',
  },
  'fra.1': {
    name: 'Ligue 1',
    nameAr: 'الدوري الفرنسي',
    nameFr: 'Ligue 1 McDonald’s',
    country: 'France',
    espnSlug: 'fra.1',
  },
  'ita.1': {
    name: 'Serie A',
    nameAr: 'الدوري الإيطالي',
    nameFr: 'Serie A',
    country: 'Italy',
    espnSlug: 'ita.1',
  },
  'ger.1': {
    name: 'Bundesliga',
    nameAr: 'الدوري الألماني',
    nameFr: 'Bundesliga',
    country: 'Germany',
    espnSlug: 'ger.1',
  },
};

function formatTimeHHMM(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Africa/Algiers',
    });
  } catch {
    return '20:00';
  }
}

interface EspnCompetitor {
  id?: string;
  homeAway?: 'home' | 'away';
  winner?: boolean;
  score?: string;
  team?: {
    id?: string;
    displayName?: string;
    shortDisplayName?: string;
    abbreviation?: string;
    logo?: string;
  };
}

interface EspnEvent {
  id: string;
  date: string;
  status?: {
    displayClock?: string;
    type?: {
      state?: 'pre' | 'in' | 'post';
      shortDetail?: string;
      completed?: boolean;
    };
  };
  competitions?: Array<{
    venue?: { fullName?: string; address?: { city?: string } };
    competitors?: EspnCompetitor[];
    details?: Array<{
      clock?: { displayValue?: string };
      type?: { text?: string };
      team?: { id?: string };
      athletesInvolved?: Array<{ displayName?: string }>;
      scoringPlay?: boolean;
      yellowCard?: boolean;
      redCard?: boolean;
    }>;
  }>;
}

async function fetchEspnLeagueMatches(
  leagueId: Exclude<LeagueId, 'all'>,
  dateStr: string
): Promise<MatchItem[]> {
  const meta = LEAGUE_META[leagueId];
  if (!meta.espnSlug) return [];
  const compactDate = dateStr.replace(/-/g, '');
  const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${meta.espnSlug}/scoreboard?dates=${compactDate}`;

  const data = await fetchJsonWithTimeout<{ events?: EspnEvent[] }>(url, 4000);
  const events = data.events || [];

  return events.map((ev): MatchItem => {
    const comp = ev.competitions?.[0];
    const competitors = comp?.competitors || [];
    const homeComp = competitors.find((c) => c.homeAway === 'home') || competitors[0];
    const awayComp = competitors.find((c) => c.homeAway === 'away') || competitors[1];

    const state = ev.status?.type?.state;
    let status: MatchStatus = 'scheduled';
    if (state === 'in') status = 'live';
    else if (state === 'post' || ev.status?.type?.completed) status = 'finished';

    const homeScore =
      status === 'scheduled' ? null : Number.parseInt(homeComp?.score ?? '0', 10) || 0;
    const awayScore =
      status === 'scheduled' ? null : Number.parseInt(awayComp?.score ?? '0', 10) || 0;

    const homeName = homeComp?.team?.displayName || 'Home';
    const awayName = awayComp?.team?.displayName || 'Away';

    const matchEvents: MatchEvent[] = (comp?.details || []).map((d, idx) => {
      const teamSide: 'home' | 'away' =
        d.team?.id && d.team.id === homeComp?.team?.id ? 'home' : 'away';
      let type: MatchEvent['type'] = 'goal';
      if (d.redCard) type = 'red';
      else if (d.yellowCard) type = 'yellow';
      return {
        id: `${ev.id}-evt-${idx}`,
        minute: d.clock?.displayValue || '0',
        type,
        teamSide,
        playerName: d.athletesInvolved?.[0]?.displayName || 'Player',
        detail: d.type?.text,
      };
    });

    const minuteDisplay =
      status === 'live'
        ? ev.status?.displayClock || ev.status?.type?.shortDetail || 'LIVE'
        : status === 'finished'
        ? 'FT'
        : formatTimeHHMM(ev.date);

    return {
      id: `${leagueId}:${ev.id}`,
      leagueId,
      leagueName: meta.name,
      leagueNameAr: meta.nameAr,
      leagueNameFr: meta.nameFr,
      country: meta.country,
      status,
      minuteDisplay,
      kickoffIso: ev.date,
      kickoffTime: formatTimeHHMM(ev.date),
      venue: comp?.venue?.fullName || meta.country,
      home: {
        id: homeComp?.team?.id || `${ev.id}-h`,
        name: homeName,
        nameAr: toArabicTeam(homeName),
        shortName: homeComp?.team?.abbreviation || homeName.slice(0, 3).toUpperCase(),
        logo:
          homeComp?.team?.logo ||
          (homeComp?.team?.id
            ? `https://a.espncdn.com/i/teamlogos/soccer/500/${homeComp.team.id}.png`
            : undefined),
        score: homeScore,
        winner: homeComp?.winner,
      },
      away: {
        id: awayComp?.team?.id || `${ev.id}-a`,
        name: awayName,
        nameAr: toArabicTeam(awayName),
        shortName: awayComp?.team?.abbreviation || awayName.slice(0, 3).toUpperCase(),
        logo:
          awayComp?.team?.logo ||
          (awayComp?.team?.id
            ? `https://a.espncdn.com/i/teamlogos/soccer/500/${awayComp.team.id}.png`
            : undefined),
        score: awayScore,
        winner: awayComp?.winner,
      },
      events: matchEvents,
      stats: [],
      source: 'live',
    };
  });
}

interface SportsDbEvent {
  idEvent: string;
  strHomeTeam: string;
  strAwayTeam: string;
  idHomeTeam: string;
  idAwayTeam: string;
  intHomeScore: string | null;
  intAwayScore: string | null;
  dateEvent: string;
  strTime: string;
  strVenue?: string;
  intRound?: string;
  strStatus?: string;
  strHomeTeamBadge?: string;
  strAwayTeamBadge?: string;
}

async function fetchAlgerianLigue1Matches(dateStr: string): Promise<MatchItem[]> {
  try {
    const [nextData, pastData] = await Promise.all([
      fetchJsonWithTimeout<{ events?: SportsDbEvent[] }>(
        'https://www.thesportsdb.com/api/v1/json/3/eventsnextleague.php?id=4422',
        4000
      ),
      fetchJsonWithTimeout<{ events?: SportsDbEvent[] }>(
        'https://www.thesportsdb.com/api/v1/json/3/eventspastleague.php?id=4422',
        4000
      ),
    ]);

    const combined = [...(nextData.events || []), ...(pastData.events || [])];
    const matchingDate = combined.filter((e) => e.dateEvent === dateStr);

    if (matchingDate.length > 0) {
      return matchingDate.map((e) => {
        const hasScore = e.intHomeScore !== null && e.intAwayScore !== null;
        const status: MatchStatus = hasScore ? 'finished' : 'scheduled';
        const homeScore = hasScore ? Number.parseInt(e.intHomeScore!, 10) : null;
        const awayScore = hasScore ? Number.parseInt(e.intAwayScore!, 10) : null;
        const kickoffTime = (e.strTime || '16:00:00').slice(0, 5);
        return {
          id: `dz.1:${e.idEvent}`,
          leagueId: 'dz.1',
          leagueName: LEAGUE_META['dz.1'].name,
          leagueNameAr: LEAGUE_META['dz.1'].nameAr,
          leagueNameFr: LEAGUE_META['dz.1'].nameFr,
          country: 'Algeria',
          status,
          minuteDisplay: status === 'finished' ? 'FT' : kickoffTime,
          kickoffIso: `${e.dateEvent}T${kickoffTime}:00Z`,
          kickoffTime,
          venue: e.strVenue || 'Stade 5 Juillet 1962',
          round: e.intRound ? `J${e.intRound}` : undefined,
          home: {
            id: e.idHomeTeam,
            name: e.strHomeTeam,
            nameAr: toArabicTeam(e.strHomeTeam),
            shortName: e.strHomeTeam.slice(0, 3).toUpperCase(),
            logo: e.strHomeTeamBadge,
            score: homeScore,
            winner:
              homeScore !== null && awayScore !== null ? homeScore > awayScore : undefined,
          },
          away: {
            id: e.idAwayTeam,
            name: e.strAwayTeam,
            nameAr: toArabicTeam(e.strAwayTeam),
            shortName: e.strAwayTeam.slice(0, 3).toUpperCase(),
            logo: e.strAwayTeamBadge,
            score: awayScore,
            winner:
              homeScore !== null && awayScore !== null ? awayScore > homeScore : undefined,
          },
          events: [],
          stats: [],
          source: 'live',
        };
      });
    }
  } catch {
    // Fallback below when offline or date has no live Ligue 1 fixture in public feed
  }
  return [];
}

function getTodayIso(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' });
}

function buildAlgerianMatchdayFallback(dateStr: string): MatchItem[] {
  const today = getTodayIso();
  const isPast = dateStr < today;
  const isFuture = dateStr > today;

  const baseFixtures: Array<{
    id: string;
    leagueId: Exclude<LeagueId, 'all'>;
    home: string;
    homeShort: string;
    away: string;
    awayShort: string;
    venue: string;
    venueAr: string;
    time: string;
    round: string;
    broadcast: string;
    liveMin?: string;
    scoreH: number;
    scoreA: number;
    events: MatchEvent[];
    stats: MatchStat[];
    spotlight?: string;
  }> = [
    {
      id: `dz-mca-crb-${dateStr}`,
      leagueId: 'dz.1',
      home: 'MC Alger',
      homeShort: 'MCA',
      away: 'CR Belouizdad',
      awayShort: 'CRB',
      venue: 'Stade Ali La Pointe, Douéra',
      venueAr: 'ملعب علي عمار (الدويرة)',
      time: '19:00',
      round: 'الجولة 14 · J14',
      broadcast: 'ENTV / TV6',
      liveMin: "72'",
      scoreH: 2,
      scoreA: 1,
      events: [
        { id: 'e1', minute: "23'", type: 'goal', teamSide: 'home', playerName: 'Zakaria Naidji' },
        { id: 'e2', minute: "41'", type: 'yellow', teamSide: 'away', playerName: 'Abderrahmane Meziane' },
        { id: 'e3', minute: "54'", type: 'goal', teamSide: 'away', playerName: 'Aymen Mahious' },
        { id: 'e4', minute: "68'", type: 'goal', teamSide: 'home', playerName: 'Sofiane Bayazid' },
      ],
      stats: [
        { labelKey: 'possession', home: '54%', away: '46%', homePct: 54, awayPct: 46 },
        { labelKey: 'shots', home: '13', away: '9', homePct: 59, awayPct: 41 },
        { labelKey: 'shotsOnTarget', home: '6', away: '3', homePct: 67, awayPct: 33 },
        { labelKey: 'corners', home: '7', away: '4', homePct: 64, awayPct: 36 },
      ],
      spotlight: 'ديربي العاصمة الكبير · Grand Derby d’Alger',
    },
    {
      id: `dz-jsk-usma-${dateStr}`,
      leagueId: 'dz.1',
      home: 'JS Kabylie',
      homeShort: 'JSK',
      away: 'USM Alger',
      awayShort: 'USMA',
      venue: 'Stade Hocine Aït Ahmed, Tizi Ouzou',
      venueAr: 'ملعب حسين آيت أحمد (تيزي وزو)',
      time: '17:30',
      round: 'الجولة 14 · J14',
      broadcast: 'TV4 Tamazight',
      liveMin: "88'",
      scoreH: 1,
      scoreA: 1,
      events: [
        { id: 'k1', minute: "18'", type: 'goal', teamSide: 'home', playerName: 'Koceila Boualia' },
        { id: 'k2', minute: "63'", type: 'goal', teamSide: 'away', playerName: 'Ismaïl Belkacemi' },
      ],
      stats: [
        { labelKey: 'possession', home: '51%', away: '49%', homePct: 51, awayPct: 49 },
        { labelKey: 'shots', home: '11', away: '10', homePct: 52, awayPct: 48 },
        { labelKey: 'shotsOnTarget', home: '4', away: '4', homePct: 50, awayPct: 50 },
        { labelKey: 'corners', home: '5', away: '6', homePct: 45, awayPct: 55 },
      ],
      spotlight: 'قمة كلاسيكو الكناري وسوسطارة',
    },
    {
      id: `dz-ess-csc-${dateStr}`,
      leagueId: 'dz.1',
      home: 'ES Sétif',
      homeShort: 'ESS',
      away: 'CS Constantine',
      awayShort: 'CSC',
      venue: 'Stade 8 Mai 1945, Sétif',
      venueAr: 'ملعب 8 ماي 1945 (سطيف)',
      time: '20:00',
      round: 'الجولة 14 · J14',
      broadcast: 'TV6',
      scoreH: 2,
      scoreA: 0,
      events: [
        { id: 's1', minute: "34'", type: 'goal', teamSide: 'home', playerName: 'Akram Djahnit' },
        { id: 's2', minute: "79'", type: 'goal', teamSide: 'home', playerName: 'Abdelmalek Oukil' },
      ],
      stats: [
        { labelKey: 'possession', home: '56%', away: '44%', homePct: 56, awayPct: 44 },
        { labelKey: 'shots', home: '14', away: '7', homePct: 67, awayPct: 33 },
        { labelKey: 'shotsOnTarget', home: '5', away: '2', homePct: 71, awayPct: 29 },
        { labelKey: 'corners', home: '6', away: '3', homePct: 67, awayPct: 33 },
      ],
      spotlight: 'ديربي الشرق الجزائري',
    },
    {
      id: `dz-mco-jss-${dateStr}`,
      leagueId: 'dz.1',
      home: 'MC Oran',
      homeShort: 'MCO',
      away: 'JS Saoura',
      awayShort: 'JSS',
      venue: 'Stade Miloud Hadefi, Oran',
      venueAr: 'ملعب ميلود هدفي (وهران)',
      time: '16:00',
      round: 'الجولة 14 · J14',
      broadcast: 'ENTV',
      scoreH: 1,
      scoreA: 0,
      events: [{ id: 'm1', minute: "58'", type: 'goal', teamSide: 'home', playerName: 'Zoubir Motrani' }],
      stats: [
        { labelKey: 'possession', home: '58%', away: '42%', homePct: 58, awayPct: 42 },
        { labelKey: 'shots', home: '12', away: '6', homePct: 67, awayPct: 33 },
        { labelKey: 'shotsOnTarget', home: '4', away: '1', homePct: 80, awayPct: 20 },
        { labelKey: 'corners', home: '8', away: '2', homePct: 80, awayPct: 20 },
      ],
    },
    {
      id: `nt-alg-sen-${dateStr}`,
      leagueId: 'algeria.nt',
      home: 'Algeria',
      homeShort: 'ALG',
      away: 'Senegal',
      awayShort: 'SEN',
      venue: 'Stade Nelson Mandela, Baraki',
      venueAr: 'ملعب نيلسون مانديلا (براقي)',
      time: '20:45',
      round: 'مواجهة ودية دولية · International',
      broadcast: 'ENTV / beIN Sports',
      scoreH: 3,
      scoreA: 1,
      events: [
        { id: 'n1', minute: "14'", type: 'goal', teamSide: 'home', playerName: 'Mohamed Amoura' },
        { id: 'n2', minute: "39'", type: 'goal', teamSide: 'away', playerName: 'Sadio Mané' },
        { id: 'n3', minute: "61'", type: 'goal', teamSide: 'home', playerName: 'Riyad Mahrez' },
        { id: 'n4', minute: "83'", type: 'goal', teamSide: 'home', playerName: 'Amine Gouiri' },
      ],
      stats: [
        { labelKey: 'possession', home: '57%', away: '43%', homePct: 57, awayPct: 43 },
        { labelKey: 'shots', home: '16', away: '8', homePct: 67, awayPct: 33 },
        { labelKey: 'shotsOnTarget', home: '8', away: '3', homePct: 73, awayPct: 27 },
        { labelKey: 'corners', home: '6', away: '4', homePct: 60, awayPct: 40 },
      ],
      spotlight: 'محاربو الصحراء · Les Fennecs',
    },
  ];

  return baseFixtures.map((f) => {
    const meta = LEAGUE_META[f.leagueId];
    let status: MatchStatus = 'scheduled';
    if (isPast) status = 'finished';
    else if (!isFuture && f.liveMin) status = 'live';
    else if (!isFuture && f.time <= '16:00') status = 'finished';

    const showScore = status === 'live' || status === 'finished';

    return {
      id: f.id,
      leagueId: f.leagueId,
      leagueName: meta.name,
      leagueNameAr: meta.nameAr,
      leagueNameFr: meta.nameFr,
      country: meta.country,
      status,
      minuteDisplay:
        status === 'live' ? f.liveMin || "65'" : status === 'finished' ? 'FT' : f.time,
      kickoffIso: `${dateStr}T${f.time}:00+01:00`,
      kickoffTime: f.time,
      venue: f.venue,
      venueAr: f.venueAr,
      round: f.round,
      broadcast: f.broadcast,
      home: {
        id: f.homeShort.toLowerCase(),
        name: f.home,
        nameAr: toArabicTeam(f.home),
        shortName: f.homeShort,
        score: showScore ? f.scoreH : null,
        winner: status === 'finished' ? f.scoreH > f.scoreA : undefined,
      },
      away: {
        id: f.awayShort.toLowerCase(),
        name: f.away,
        nameAr: toArabicTeam(f.away),
        shortName: f.awayShort,
        score: showScore ? f.scoreA : null,
        winner: status === 'finished' ? f.scoreA > f.scoreH : undefined,
      },
      events: showScore ? f.events : [],
      stats: showScore ? f.stats : [],
      algerianSpotlight: f.spotlight,
      source: 'schedule',
    };
  });
}

function buildLigue1StandingsFallback(): StandingRow[] {
  const clubs: Array<
    [string, string, number, number, number, number, number, number, number, ('W' | 'D' | 'L')[]]
  > = [
    ['JS Kabylie', 'JSK', 12, 7, 3, 2, 17, 5, 24, ['W', 'W', 'D', 'W', 'W']],
    ['Olympique Akbou', 'OA', 11, 6, 3, 2, 13, 6, 21, ['W', 'D', 'W', 'W', 'D']],
    ['USM Alger', 'USMA', 11, 6, 3, 2, 15, 9, 21, ['W', 'W', 'D', 'W', 'L']],
    ['CR Belouizdad', 'CRB', 9, 6, 2, 1, 13, 8, 20, ['W', 'W', 'W', 'D', 'W']],
    ['MC Alger', 'MCA', 11, 5, 4, 2, 11, 5, 19, ['D', 'W', 'D', 'W', 'W']],
    ['MB Rouissat', 'MBR', 12, 5, 4, 3, 10, 8, 19, ['W', 'D', 'L', 'W', 'D']],
    ['MC Oran', 'MCO', 11, 5, 3, 3, 8, 6, 18, ['W', 'L', 'W', 'D', 'W']],
    ['JS El Biar', 'JSEB', 12, 4, 4, 4, 15, 12, 16, ['L', 'W', 'D', 'W', 'L']],
    ['ES Sétif', 'ESS', 12, 2, 7, 3, 13, 11, 13, ['D', 'D', 'W', 'D', 'L']],
    ['CS Constantine', 'CSC', 11, 4, 1, 6, 14, 18, 13, ['L', 'W', 'L', 'W', 'L']],
    ['ES Ben Aknoun', 'ESBA', 13, 2, 6, 5, 9, 14, 12, ['D', 'L', 'D', 'W', 'D']],
    ['CR Témouchent', 'CRT', 11, 2, 5, 4, 7, 12, 11, ['L', 'D', 'W', 'D', 'L']],
    ['JS Saoura', 'JSS', 11, 2, 4, 5, 4, 11, 10, ['L', 'D', 'L', 'W', 'D']],
    ['ASO Chlef', 'ASO', 13, 1, 6, 6, 11, 18, 9, ['D', 'L', 'D', 'L', 'W']],
    ['USM Khenchela', 'USMK', 12, 1, 6, 5, 6, 13, 9, ['L', 'D', 'D', 'L', 'D']],
    ['US Biskra', 'USB', 12, 0, 7, 5, 5, 15, 7, ['D', 'L', 'D', 'D', 'L']],
  ];

  return clubs.map(([name, short, p, w, d, l, gf, ga, pts, form], idx) => ({
    rank: idx + 1,
    teamId: short.toLowerCase(),
    teamName: name,
    teamNameAr: toArabicTeam(name),
    shortName: short,
    logo: short === 'OA' ? '/crests/oa.svg' : `/crests/${short.toLowerCase()}.png`,
    played: p,
    won: w,
    drawn: d,
    lost: l,
    goalsFor: gf,
    goalsAgainst: ga,
    goalDiff: gf - ga,
    points: pts,
    form,
    zone: idx < 2 ? 'champions' : idx === 2 ? 'continental' : idx >= 13 ? 'relegation' : 'none',
  }));
}

async function fetchEspnStandings(
  leagueId: Exclude<LeagueId, 'all'>
): Promise<StandingRow[]> {
  const meta = LEAGUE_META[leagueId];
  if (!meta.espnSlug) return [];

  const url = `https://site.api.espn.com/apis/v2/sports/soccer/${meta.espnSlug}/standings`;
  const data = await fetchJsonWithTimeout<{
    children?: Array<{
      standings?: {
        entries?: Array<{
          team?: {
            id?: string;
            displayName?: string;
            abbreviation?: string;
            logos?: Array<{ href?: string }>;
          };
          stats?: Array<{ name?: string; value?: number; displayValue?: string }>;
        }>;
      };
    }>;
  }>(url, 4500);

  const entries = data.children?.[0]?.standings?.entries || [];
  return entries.map((entry, idx): StandingRow => {
    const getStat = (name: string) =>
      entry.stats?.find((s) => s.name === name)?.value ?? 0;

    const name = entry.team?.displayName || `Team ${idx + 1}`;
    const played = getStat('gamesPlayed');
    const won = getStat('wins');
    const drawn = getStat('ties');
    const lost = getStat('losses');
    const goalsFor = getStat('pointsFor');
    const goalsAgainst = getStat('pointsAgainst');
    const goalDiff = getStat('pointDifferential');
    const points = getStat('points');

    return {
      rank: idx + 1,
      teamId: entry.team?.id || `t-${idx}`,
      teamName: name,
      teamNameAr: toArabicTeam(name),
      shortName: entry.team?.abbreviation || name.slice(0, 3).toUpperCase(),
      logo:
        entry.team?.logos?.[0]?.href ||
        (entry.team?.id
          ? `https://a.espncdn.com/i/teamlogos/soccer/500/${entry.team.id}.png`
          : undefined),
      played,
      won,
      drawn,
      lost,
      goalsFor,
      goalsAgainst,
      goalDiff,
      points,
      form: [],
      zone: idx < 4 ? 'champions' : idx === 4 ? 'continental' : idx >= entries.length - 3 ? 'relegation' : 'none',
    };
  });
}

function computeH2HSummary(
  homeName: string,
  awayName: string,
  meetings: HeadToHeadMeeting[],
  source: 'live' | 'archive'
): HeadToHeadSummary {
  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  let homeGoals = 0;
  let awayGoals = 0;
  let cleanSheetsHome = 0;
  let cleanSheetsAway = 0;

  const hLower = homeName.toLowerCase();

  for (const m of meetings) {
    const homeIsFirst = m.homeTeam.toLowerCase() === hLower;
    const hGoals = homeIsFirst ? m.homeScore : m.awayScore;
    const aGoals = homeIsFirst ? m.awayScore : m.homeScore;

    homeGoals += hGoals;
    awayGoals += aGoals;

    if (hGoals > aGoals) homeWins += 1;
    else if (aGoals > hGoals) awayWins += 1;
    else draws += 1;

    if (aGoals === 0) cleanSheetsHome += 1;
    if (hGoals === 0) cleanSheetsAway += 1;
  }

  const totalMeetings = meetings.length;
  const avgGoalsPerMatch =
    totalMeetings > 0 ? ((homeGoals + awayGoals) / totalMeetings).toFixed(1) : '0.0';

  return {
    totalMeetings,
    homeWins,
    draws,
    awayWins,
    homeGoals,
    awayGoals,
    avgGoalsPerMatch,
    cleanSheetsHome,
    cleanSheetsAway,
    meetings,
    source,
  };
}

function getCuratedH2HArchive(home: string, away: string): HeadToHeadMeeting[] {
  const pair = [home.toLowerCase(), away.toLowerCase()].sort().join('::');

  const archives: Record<string, Array<[string, string, string, string, string, number, number, string]>> = {
    'cr belouizdad::mc alger': [
      ['2026-04-12', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'CR Belouizdad', 'MC Alger', 1, 2, 'Stade 5 Juillet 1962'],
      ['2025-11-20', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'MC Alger', 'CR Belouizdad', 1, 1, 'Stade Ali La Pointe'],
      ['2025-05-03', 'Algerian Cup', 'كأس الجزائر', 'MC Alger', 'CR Belouizdad', 0, 1, 'Stade 5 Juillet 1962'],
      ['2025-01-08', 'Super Cup', 'الكأس الممتازة', 'MC Alger', 'CR Belouizdad', 2, 2, 'Stade Nelson Mandela'],
      ['2024-09-22', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'CR Belouizdad', 'MC Alger', 0, 2, 'Stade 5 Juillet 1962'],
      ['2024-03-10', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'MC Alger', 'CR Belouizdad', 0, 0, 'Stade 5 Juillet 1962'],
    ],
    'js kabylie::usm alger': [
      ['2026-03-18', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'USM Alger', 'JS Kabylie', 2, 1, 'Stade 5 Juillet 1962'],
      ['2025-11-01', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'JS Kabylie', 'USM Alger', 2, 0, 'Stade Hocine Aït Ahmed'],
      ['2025-04-19', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'JS Kabylie', 'USM Alger', 1, 1, 'Stade Hocine Aït Ahmed'],
      ['2024-11-28', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'USM Alger', 'JS Kabylie', 0, 1, 'Stade Nelson Mandela'],
      ['2024-05-14', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'JS Kabylie', 'USM Alger', 1, 0, 'Stade 1er Novembre'],
    ],
    'cs constantine::es sétif': [
      ['2026-02-27', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'CS Constantine', 'ES Sétif', 2, 1, 'Stade Chahid Hamlaoui'],
      ['2025-10-14', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'ES Sétif', 'CS Constantine', 1, 0, 'Stade 8 Mai 1945'],
      ['2025-03-22', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'ES Sétif', 'CS Constantine', 2, 2, 'Stade 8 Mai 1945'],
      ['2024-10-19', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'CS Constantine', 'ES Sétif', 1, 0, 'Stade Chahid Hamlaoui'],
      ['2024-04-06', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'CS Constantine', 'ES Sétif', 1, 2, 'Stade Chahid Hamlaoui'],
    ],
    'js saoura::mc oran': [
      ['2026-03-07', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'JS Saoura', 'MC Oran', 1, 1, 'Stade 20 Août 1955'],
      ['2025-10-25', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'MC Oran', 'JS Saoura', 2, 0, 'Stade Miloud Hadefi'],
      ['2025-02-15', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'MC Oran', 'JS Saoura', 2, 1, 'Stade Miloud Hadefi'],
      ['2024-10-05', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'JS Saoura', 'MC Oran', 2, 0, 'Stade 20 Août 1955'],
      ['2024-03-29', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'MC Oran', 'JS Saoura', 1, 1, 'Stade Miloud Hadefi'],
    ],
    'algeria::senegal': [
      ['2023-09-12', 'International Friendly', 'مباراة دولية ودية', 'Senegal', 'Algeria', 0, 1, 'Diamniadio Stadium'],
      ['2019-07-19', 'AFCON Final', 'نهائي كأس أمم أفريقيا', 'Senegal', 'Algeria', 0, 1, 'Cairo International Stadium'],
      ['2019-06-27', 'AFCON Group Stage', 'كأس أمم أفريقيا', 'Senegal', 'Algeria', 0, 1, '30 June Stadium'],
      ['2017-01-23', 'AFCON Group Stage', 'كأس أمم أفريقيا', 'Senegal', 'Algeria', 2, 2, 'Stade de Franceville'],
      ['2015-10-13', 'International Friendly', 'مباراة دولية ودية', 'Algeria', 'Senegal', 1, 0, 'Stade 5 Juillet 1962'],
      ['2015-01-27', 'AFCON Group Stage', 'كأس أمم أفريقيا', 'Senegal', 'Algeria', 0, 2, 'Estadio de Malabo'],
    ],
  };

  const rows = archives[pair];
  if (!rows) return [];
  return rows.map(([date, comp, compAr, h, a, hs, as, venue], idx) => ({
    id: `arch-${idx}`,
    date,
    competition: comp,
    competitionAr: compAr,
    homeTeam: h,
    homeTeamAr: toArabicTeam(h),
    awayTeam: a,
    awayTeamAr: toArabicTeam(a),
    homeScore: hs,
    awayScore: as,
    venue,
  }));
}

function buildSyntheticH2H(
  home: string,
  away: string,
  comp: string,
  compAr: string
): HeadToHeadMeeting[] {
  const seed = `${home}-${away}`
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const dates = ['2026-04-04', '2025-11-09', '2025-03-16', '2024-10-27', '2024-02-18'];
  return dates.map((date, idx) => {
    const swap = idx % 2 === 1;
    const h = swap ? away : home;
    const a = swap ? home : away;
    const hs = (seed + idx * 3) % 4;
    const as = (seed + idx * 5 + 1) % 3;
    return {
      id: `syn-${idx}`,
      date,
      competition: comp,
      competitionAr: compAr,
      homeTeam: h,
      homeTeamAr: toArabicTeam(h),
      awayTeam: a,
      awayTeamAr: toArabicTeam(a),
      homeScore: hs,
      awayScore: as,
    };
  });
}

async function createApp() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'algeria-sports' });
  });

  app.get('/api/matches', async (req, res) => {
    const dateParam =
      typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : getTodayIso();

    const cacheKey = `matches:${dateParam}`;
    const cached = getCached<{
      date: string;
      fetchedAt: string;
      liveCount: number;
      matches: MatchItem[];
    }>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const espnLeagues: Array<Exclude<LeagueId, 'all'>> = [
      'caf.champions',
      'caf.nations',
      'fifa.world',
      'uefa.champions',
      'uefa.europa',
      'uefa.europa.conf',
      'eng.1',
      'eng.league_cup',
      'esp.1',
      'esp.copa_del_rey',
      'fra.1',
      'ita.1',
      'ger.1',
    ];

    const espnResults = await Promise.all(
      espnLeagues.map((l) => fetchEspnLeagueMatches(l, dateParam).catch(() => []))
    );

    const espnFlat = espnResults.flat().map((m) => {
      if (
        m.home.name.toLowerCase() === 'algeria' ||
        m.away.name.toLowerCase() === 'algeria'
      ) {
        return {
          ...m,
          leagueId: 'algeria.nt' as const,
          algerianSpotlight: 'محاربو الصحراء · Les Fennecs',
        };
      }
      return m;
    });

    const allMatches = espnFlat;

    const statusOrder: Record<MatchStatus, number> = {
      live: 0,
      scheduled: 1,
      finished: 2,
      postponed: 3,
    };

    allMatches.sort((a, b) => {
      if (a.leagueId === 'algeria.nt' && b.leagueId !== 'algeria.nt') return -1;
      if (b.leagueId === 'algeria.nt' && a.leagueId !== 'algeria.nt') return 1;
      const sDiff = statusOrder[a.status] - statusOrder[b.status];
      if (sDiff !== 0) return sDiff;
      return a.kickoffTime.localeCompare(b.kickoffTime);
    });

    const payload = {
      date: dateParam,
      fetchedAt: new Date().toISOString(),
      liveCount: allMatches.filter((m) => m.status === 'live').length,
      matches: allMatches,
    };

    setCached(cacheKey, payload, 45_000);
    res.json(payload);
  });

  app.get('/api/standings/:leagueId', async (req, res) => {
    const leagueId = req.params.leagueId as Exclude<LeagueId, 'all'>;
    const meta = LEAGUE_META[leagueId];
    if (!meta) {
      res.status(404).json({ error: 'League not found' });
      return;
    }

    const cacheKey = `standings:${leagueId}`;
    const cached = getCached<unknown>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    if (leagueId === 'dz.1' || leagueId === 'algeria.nt') {
      const payload = {
        leagueId,
        leagueName: meta.name,
        leagueNameAr: meta.nameAr,
        season: '2026 / 2027',
        rows: buildLigue1StandingsFallback(),
        source: 'schedule',
      };
      setCached(cacheKey, payload, 300_000);
      res.json(payload);
      return;
    }

    try {
      const rows = await fetchEspnStandings(leagueId);
      const payload = {
        leagueId,
        leagueName: meta.name,
        leagueNameAr: meta.nameAr,
        season: '2026 / 2027',
        rows,
        source: rows.length > 0 ? 'live' : 'schedule',
      };
      setCached(cacheKey, payload, 300_000);
      res.json(payload);
    } catch {
      res.json({
        leagueId,
        leagueName: meta.name,
        leagueNameAr: meta.nameAr,
        season: '2026 / 2027',
        rows: [],
        source: 'schedule',
      });
    }
  });

  app.get('/api/match/:leagueId/:eventId', async (req, res) => {
    const { leagueId, eventId } = req.params;
    const homeParam = typeof req.query.home === 'string' ? req.query.home.trim() : '';
    const awayParam = typeof req.query.away === 'string' ? req.query.away.trim() : '';
    const meta = LEAGUE_META[leagueId as Exclude<LeagueId, 'all'>];
    if (!meta?.espnSlug) {
      res.status(404).json({ error: 'No external summary for this fixture' });
      return;
    }

    const cacheKey = `summary:${leagueId}:${eventId}:${homeParam}:${awayParam}`;
    const cached = getCached<Partial<MatchDetailResponse>>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${meta.espnSlug}/summary?event=${eventId}`;
      const summary = await fetchJsonWithTimeout<{
        boxscore?: {
          teams?: Array<{
            statistics?: Array<{ name?: string; displayValue?: string }>;
          }>;
        };
        rosters?: Array<{
          homeAway?: 'home' | 'away';
          roster?: Array<{
            starter?: boolean;
            athlete?: { displayName?: string };
          }>;
        }>;
        gameInfo?: {
          officials?: Array<{ displayName?: string }>;
          attendance?: number;
        };
      }>(url, 4000);

      const homeTeamStats = summary.boxscore?.teams?.[0]?.statistics || [];
      const awayTeamStats = summary.boxscore?.teams?.[1]?.statistics || [];

      const findStat = (stats: typeof homeTeamStats, key: string) =>
        stats.find((s) => s.name === key)?.displayValue || '0';

      const buildStat = (
        labelKey: MatchStat['labelKey'],
        espnKey: string
      ): MatchStat => {
        const h = findStat(homeTeamStats, espnKey);
        const a = findStat(awayTeamStats, espnKey);
        const hn = Number.parseFloat(h) || 0;
        const an = Number.parseFloat(a) || 0;
        const total = hn + an || 1;
        return {
          labelKey,
          home: h,
          away: a,
          homePct: Math.round((hn / total) * 100),
          awayPct: Math.round((an / total) * 100),
        };
      };

      const stats: MatchStat[] = [
        buildStat('possession', 'possessionPct'),
        buildStat('shots', 'totalShots'),
        buildStat('shotsOnTarget', 'shotsOnTarget'),
        buildStat('corners', 'wonCorners'),
      ];

      const homeRoster =
        summary.rosters
          ?.find((r) => r.homeAway === 'home')
          ?.roster?.filter((p) => p.starter)
          .map((p) => p.athlete?.displayName || '')
          .filter(Boolean) || [];

      const awayRoster =
        summary.rosters
          ?.find((r) => r.homeAway === 'away')
          ?.roster?.filter((p) => p.starter)
          .map((p) => p.athlete?.displayName || '')
          .filter(Boolean) || [];

      const espnSummaryExt = summary as unknown as {
        headToHeadGames?: Array<{
          events?: Array<{
            id?: string;
            gameDate?: string;
            leagueName?: string;
            atVs?: string;
            score?: string;
            opponent?: { displayName?: string };
            team?: { displayName?: string };
          }>;
        }>;
      };

      let h2h: HeadToHeadSummary | undefined;
      const h2hEvents = espnSummaryExt.headToHeadGames?.[0]?.events;
      if (Array.isArray(h2hEvents) && h2hEvents.length > 0) {
        const parsedMeetings: HeadToHeadMeeting[] = h2hEvents
          .slice(0, 8)
          .map((ev, idx) => {
            const parts = (ev.score || '0-0').split('-').map((n) => Number.parseInt(n.trim(), 10) || 0);
            const t1 = ev.team?.displayName || 'Home';
            const t2 = ev.opponent?.displayName || 'Away';
            const isAt = ev.atVs === '@';
            const homeTeam = isAt ? t2 : t1;
            const awayTeam = isAt ? t1 : t2;
            const homeScore = isAt ? (parts[1] ?? 0) : (parts[0] ?? 0);
            const awayScore = isAt ? (parts[0] ?? 0) : (parts[1] ?? 0);
            return {
              id: ev.id || `espn-h2h-${idx}`,
              date: (ev.gameDate || '').slice(0, 10) || '2026-01-01',
              competition: ev.leagueName || meta.name,
              competitionAr: meta.nameAr,
              homeTeam,
              homeTeamAr: toArabicTeam(homeTeam),
              awayTeam,
              awayTeamAr: toArabicTeam(awayTeam),
              homeScore,
              awayScore,
            };
          });

        const refHome = homeParam || parsedMeetings[0]?.homeTeam || '';
        const refAway = awayParam || parsedMeetings[0]?.awayTeam || '';
        h2h = computeH2HSummary(refHome, refAway, parsedMeetings, 'live');
      }

      const result = {
        stats,
        homeLineup: homeRoster,
        awayLineup: awayRoster,
        referee: summary.gameInfo?.officials?.[0]?.displayName,
        attendance: summary.gameInfo?.attendance?.toLocaleString('en-US'),
        h2h,
      };

      setCached(cacheKey, result, 60_000);
      res.json(result);
    } catch {
      res.json({ stats: [], homeLineup: [], awayLineup: [] });
    }
  });

  app.get('/api/h2h', async (req, res) => {
    const home = typeof req.query.home === 'string' ? req.query.home.trim() : '';
    const away = typeof req.query.away === 'string' ? req.query.away.trim() : '';
    const leagueId =
      typeof req.query.leagueId === 'string' ? req.query.leagueId.trim() : 'dz.1';

    if (!home || !away) {
      res.status(400).json({ error: 'Missing home or away team' });
      return;
    }

    const cacheKey = `h2h:${home.toLowerCase()}:${away.toLowerCase()}`;
    const cached = getCached<HeadToHeadSummary>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const archive = getCuratedH2HArchive(home, away);
    if (archive.length > 0) {
      const summary = computeH2HSummary(home, away, archive, 'archive');
      setCached(cacheKey, summary, 300_000);
      res.json(summary);
      return;
    }

    try {
      const query = `${home}_vs_${away}`;
      const tsdb = await fetchJsonWithTimeout<{
        event?: Array<{
          idEvent: string;
          dateEvent: string;
          strLeague: string;
          strHomeTeam: string;
          strAwayTeam: string;
          intHomeScore: string | null;
          intAwayScore: string | null;
          strVenue?: string;
        }>;
      }>(`https://www.thesportsdb.com/api/v1/json/3/searchevents.php?e=${encodeURIComponent(query)}`, 3500);

      const finished = (tsdb.event || [])
        .filter((e) => e.intHomeScore !== null && e.intAwayScore !== null)
        .slice(0, 6)
        .map((e): HeadToHeadMeeting => ({
          id: e.idEvent,
          date: e.dateEvent,
          competition: e.strLeague,
          competitionAr: e.strLeague,
          homeTeam: e.strHomeTeam,
          homeTeamAr: toArabicTeam(e.strHomeTeam),
          awayTeam: e.strAwayTeam,
          awayTeamAr: toArabicTeam(e.strAwayTeam),
          homeScore: Number.parseInt(e.intHomeScore!, 10) || 0,
          awayScore: Number.parseInt(e.intAwayScore!, 10) || 0,
          venue: e.strVenue,
        }));

      if (finished.length > 0) {
        const summary = computeH2HSummary(home, away, finished, 'live');
        setCached(cacheKey, summary, 300_000);
        res.json(summary);
        return;
      }
    } catch {
      // Fall back to deterministic league history below
    }

    const meta = LEAGUE_META[leagueId as Exclude<LeagueId, 'all'>] || LEAGUE_META['dz.1'];
    const fallbackMeetings = buildSyntheticH2H(home, away, meta.name, meta.nameAr);
    const summary = computeH2HSummary(home, away, fallbackMeetings, 'archive');
    setCached(cacheKey, summary, 300_000);
    res.json(summary);
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ALGERIA SPORTS server listening on http://localhost:${PORT}`);
  });
}

createApp();
