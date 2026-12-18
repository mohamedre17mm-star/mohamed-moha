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
} from '../types/sports';

export const TEAM_ARABIC_MAP: Record<string, string> = {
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

export function toArabicTeam(name: string): string {
  if (TEAM_ARABIC_MAP[name]) return TEAM_ARABIC_MAP[name];
  for (const [key, val] of Object.entries(TEAM_ARABIC_MAP)) {
    if (name.toLowerCase().includes(key.toLowerCase())) return val;
  }
  return name;
}

export const LEAGUE_META: Record<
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

export const ESPN_LEAGUE_IDS: Array<Exclude<LeagueId, 'all'>> = [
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

export function formatTimeHHMM(iso: string): string {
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

export interface EspnScoreboardEvent {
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
    competitors?: Array<{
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
    }>;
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

export function parseEspnEvents(
  leagueId: Exclude<LeagueId, 'all'>,
  events: EspnScoreboardEvent[]
): MatchItem[] {
  const meta = LEAGUE_META[leagueId];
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

export function buildLigue1StandingsData(): StandingRow[] {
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

export interface EspnStandingEntry {
  team?: {
    id?: string;
    displayName?: string;
    abbreviation?: string;
    logos?: Array<{ href?: string }>;
  };
  stats?: Array<{ name?: string; value?: number }>;
}

export function parseEspnStandings(entries: EspnStandingEntry[]): StandingRow[] {
  return entries.map((entry, idx): StandingRow => {
    const getStat = (name: string) =>
      entry.stats?.find((s) => s.name === name)?.value ?? 0;
    const name = entry.team?.displayName || `Team ${idx + 1}`;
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
      played: getStat('gamesPlayed'),
      won: getStat('wins'),
      drawn: getStat('ties'),
      lost: getStat('losses'),
      goalsFor: getStat('pointsFor'),
      goalsAgainst: getStat('pointsAgainst'),
      goalDiff: getStat('pointDifferential'),
      points: getStat('points'),
      form: [],
      zone:
        idx < 4
          ? 'champions'
          : idx === 4
          ? 'continental'
          : idx >= entries.length - 3
          ? 'relegation'
          : 'none',
    };
  });
}

export function computeH2HSummaryData(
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

export function getCuratedH2HArchiveData(home: string, away: string): HeadToHeadMeeting[] {
  const pair = [home.toLowerCase(), away.toLowerCase()].sort().join('::');
  const archives: Record<
    string,
    Array<[string, string, string, string, string, number, number, string]>
  > = {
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

export function buildSyntheticH2HData(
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

export interface EspnSummaryRaw {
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
}

export function parseEspnSummary(
  leagueId: Exclude<LeagueId, 'all'>,
  summary: EspnSummaryRaw,
  homeParam: string,
  awayParam: string
): Partial<MatchDetailResponse> {
  const meta = LEAGUE_META[leagueId];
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

  let h2h: HeadToHeadSummary | undefined;
  const h2hEvents = summary.headToHeadGames?.[0]?.events;
  if (Array.isArray(h2hEvents) && h2hEvents.length > 0) {
    const parsedMeetings: HeadToHeadMeeting[] = h2hEvents
      .slice(0, 8)
      .map((ev, idx) => {
        const parts = (ev.score || '0-0')
          .split('-')
          .map((n) => Number.parseInt(n.trim(), 10) || 0);
        const t1 = ev.team?.displayName || 'Home';
        const t2 = ev.opponent?.displayName || 'Away';
        const isAt = ev.atVs === '@';
        const homeTeam = isAt ? t2 : t1;
        const awayTeam = isAt ? t1 : t2;
        const homeScore = isAt ? parts[1] ?? 0 : parts[0] ?? 0;
        const awayScore = isAt ? parts[0] ?? 0 : parts[1] ?? 0;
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
    h2h = computeH2HSummaryData(refHome, refAway, parsedMeetings, 'live');
  }

  return {
    stats,
    homeLineup: homeRoster,
    awayLineup: awayRoster,
    referee: summary.gameInfo?.officials?.[0]?.displayName,
    attendance: summary.gameInfo?.attendance?.toLocaleString('en-US'),
    h2h,
  };
}
