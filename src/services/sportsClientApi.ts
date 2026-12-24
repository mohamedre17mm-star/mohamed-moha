import {
  buildAlgerianNewsFallback,
  buildLigue1ScorersData,
  buildLigue1StandingsData,
  buildSyntheticH2HData,
  computeH2HSummaryData,
  ESPN_LEAGUE_IDS,
  formatWorldSlugLabel,
  getCuratedH2HArchiveData,
  LEAGUE_META,
  parseEspnEvents,
  parseEspnNews,
  parseEspnScorers,
  parseEspnStandings,
  parseEspnSummary,
  toArabicTeam,
  type EspnNewsResponse,
  type EspnScoreboardEvent,
  type EspnStandingEntry,
  type EspnStatisticsResponse,
  type EspnSummaryRaw,
} from '../data/sportsFallbackData';
import {
  buildArabLeagueScorers,
  buildArabLeagueStandings,
  buildArabMatchDetailFallback,
  buildExtraArabNewsFallback,
} from '../data/arabLeaguesData';
import type {
  HeadToHeadSummary,
  LeagueId,
  MatchDetailResponse,
  MatchesResponse,
  MatchItem,
  MatchPredictionResult,
  NewsResponse,
  StandingsResponse,
  TopScorersResponse,
} from '../types/sports';
import { compareMatchesByStrengthAndLive } from '../utils/matchPriority';

async function fetchJsonSafe<T>(url: string, timeoutMs = 4500): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) {
      throw new Error(`Invalid response ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function readCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota errors
  }
}

export async function loadMatchesWithFallback(dateIso: string): Promise<MatchesResponse> {
  const cacheKey = `algeria_sports_matches_v5_${dateIso}`;
  try {
    localStorage.removeItem(`algeria_sports_matches_v4_${dateIso}`);
  } catch {
    // ignore storage errors
  }

  try {
    const data = await fetchJsonSafe<MatchesResponse>(
      `/api/matches?date=${encodeURIComponent(dateIso)}`,
      8500
    );
    if (data && Array.isArray(data.matches) && data.matches.length > 0) {
      const sorted = {
        ...data,
        matches: [...data.matches].sort(compareMatchesByStrengthAndLive),
      };
      writeCache(cacheKey, sorted);
      return sorted;
    }
  } catch {
    // Backend unavailable (static hosting / offline PWA) -> direct ESPN fetch below
  }

  try {
    const compactDate = dateIso.replace(/-/g, '');
    const [results, allWorldJson] = await Promise.all([
      Promise.all(
        ESPN_LEAGUE_IDS.map(async (leagueId) => {
          const slug = LEAGUE_META[leagueId].espnSlug;
          if (!slug) return [] as MatchItem[];
          try {
            const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/scoreboard?dates=${compactDate}`;
            const json = await fetchJsonSafe<{ events?: EspnScoreboardEvent[] }>(url, 4500);
            return parseEspnEvents(leagueId, json.events || []);
          } catch {
            return [] as MatchItem[];
          }
        })
      ),
      fetchJsonSafe<{ events?: EspnScoreboardEvent[] }>(
        `https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${compactDate}&limit=200`,
        5500
      ).catch(() => ({ events: [] as EspnScoreboardEvent[] })),
    ]);

    const seenIds = new Set<string>();
    const knownMatches = results.flat().map((m) => {
      const rawId = m.id.includes(':') ? m.id.split(':')[1] : m.id;
      seenIds.add(rawId);
      return m.home.name.toLowerCase() === 'algeria' || m.away.name.toLowerCase() === 'algeria'
        ? {
            ...m,
            leagueId: 'algeria.nt' as const,
            algerianSpotlight: 'محاربو الصحراء · Les Fennecs',
          }
        : m;
    });

    const extraEvents = (allWorldJson.events || []).filter((ev) => {
      if (!ev?.id || seenIds.has(ev.id)) return false;
      seenIds.add(ev.id);
      return true;
    });

    const extraMatches = parseEspnEvents('world.other', extraEvents).map((m, idx) => {
      const rawEv = extraEvents[idx];
      const label = formatWorldSlugLabel(rawEv?.season?.slug);
      const isAlgeria =
        m.home.name.toLowerCase() === 'algeria' || m.away.name.toLowerCase() === 'algeria';
      return {
        ...m,
        id: isAlgeria ? `algeria.nt:${rawEv.id}` : m.id,
        leagueId: isAlgeria ? ('algeria.nt' as const) : ('world.other' as const),
        leagueName: label.en,
        leagueNameAr: isAlgeria ? 'المنتخب الوطني الجزائري' : label.ar,
        leagueNameFr: label.en,
        round: rawEv?.competitions?.[0]?.notes?.[0]?.headline || label.en,
        ...(isAlgeria ? { algerianSpotlight: 'محاربو الصحراء · Les Fennecs' } : {}),
      };
    });

    // Static-hosting fallback: also check Algerian Ligue 1 directly via CORS-enabled TheSportsDB (key 123, id 4753)
    const dzMatches: MatchItem[] = [];
    try {
      const [dzNext, dzPast] = await Promise.all([
        fetchJsonSafe<{
          events?: Array<{
            idEvent: string;
            dateEvent?: string;
            strTime?: string;
            strHomeTeam: string;
            strAwayTeam: string;
            idHomeTeam?: string;
            idAwayTeam?: string;
            intHomeScore?: string | null;
            intAwayScore?: string | null;
            intRound?: string;
            strVenue?: string;
            strHomeTeamBadge?: string;
            strAwayTeamBadge?: string;
          }>;
        }>('https://www.thesportsdb.com/api/v1/json/123/eventsnextleague.php?id=4753', 4500).catch(
          () => ({ events: [] })
        ),
        fetchJsonSafe<{
          events?: Array<{
            idEvent: string;
            dateEvent?: string;
            strTime?: string;
            strHomeTeam: string;
            strAwayTeam: string;
            idHomeTeam?: string;
            idAwayTeam?: string;
            intHomeScore?: string | null;
            intAwayScore?: string | null;
            intRound?: string;
            strVenue?: string;
            strHomeTeamBadge?: string;
            strAwayTeamBadge?: string;
          }>;
        }>('https://www.thesportsdb.com/api/v1/json/123/eventspastleague.php?id=4753', 4500).catch(
          () => ({ events: [] })
        ),
      ]);
      const combinedDz = [...(dzNext.events || []), ...(dzPast.events || [])];
      const seenDz = new Set<string>();
      for (const e of combinedDz) {
        if (!e?.idEvent || e.dateEvent !== dateIso || seenDz.has(e.idEvent)) continue;
        seenDz.add(e.idEvent);
        const hasScore = e.intHomeScore !== null && e.intAwayScore !== null && e.intHomeScore !== undefined && e.intAwayScore !== undefined;
        const status = hasScore ? ('finished' as const) : ('scheduled' as const);
        const homeScore = hasScore ? Number.parseInt(String(e.intHomeScore), 10) : null;
        const awayScore = hasScore ? Number.parseInt(String(e.intAwayScore), 10) : null;
        const rawTime = (e.strTime || '17:00:00').slice(0, 5);
        // Convert UTC feed time to Algeria UTC+1 display
        const [hhNum, mmNum] = rawTime.split(':').map((n) => Number.parseInt(n, 10) || 0);
        const dzHour = String((hhNum + 1) % 24).padStart(2, '0');
        const kickoffTime = `${dzHour}:${String(mmNum).padStart(2, '0')}`;
        dzMatches.push({
          id: `dz.1:${e.idEvent}`,
          leagueId: 'dz.1',
          leagueName: LEAGUE_META['dz.1'].name,
          leagueNameAr: LEAGUE_META['dz.1'].nameAr,
          leagueNameFr: LEAGUE_META['dz.1'].nameFr,
          country: 'Algeria',
          status,
          minuteDisplay: status === 'finished' ? 'FT' : kickoffTime,
          kickoffIso: `${e.dateEvent}T${rawTime}:00Z`,
          kickoffTime,
          venue: e.strVenue || 'الجزائر · Ligue 1 Mobilis',
          round: e.intRound ? `J${e.intRound}` : undefined,
          home: {
            id: e.idHomeTeam || `${e.idEvent}-h`,
            name: e.strHomeTeam,
            nameAr: toArabicTeam(e.strHomeTeam),
            shortName: e.strHomeTeam.slice(0, 3).toUpperCase(),
            logo: e.strHomeTeamBadge,
            score: homeScore,
            winner:
              homeScore !== null && awayScore !== null ? homeScore > awayScore : undefined,
          },
          away: {
            id: e.idAwayTeam || `${e.idEvent}-a`,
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
          algerianSpotlight: 'البطولة الجزائرية · Ligue 1 Mobilis',
          source: 'live',
        });
      }
    } catch {
      // ignore fallback errors
    }

    const allMatches = [...dzMatches, ...knownMatches, ...extraMatches].sort(
      compareMatchesByStrengthAndLive
    );

    const payload: MatchesResponse = {
      date: dateIso,
      fetchedAt: new Date().toISOString(),
      liveCount: allMatches.filter((m) => m.status === 'live').length,
      matches: allMatches,
    };

    if (allMatches.length > 0) {
      writeCache(cacheKey, payload);
    }
    return payload;
  } catch {
    const cached = readCache<MatchesResponse>(cacheKey);
    if (cached) return cached;
    throw new Error('Network error');
  }
}

export interface LeagueScheduleResponse {
  leagueId: Exclude<LeagueId, 'all'>;
  leagueName: string;
  leagueNameAr: string;
  leagueNameFr: string;
  fetchedAt: string;
  matches: MatchItem[];
}

export async function loadLeagueScheduleWithFallback(
  leagueId: Exclude<LeagueId, 'all'>
): Promise<LeagueScheduleResponse> {
  const meta = LEAGUE_META[leagueId];
  const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' });
  const cacheKey = `algeria_sports_schedule_v2_${leagueId}_${todayIso}`;

  try {
    const data = await fetchJsonSafe<LeagueScheduleResponse>(
      `/api/league-schedule/${encodeURIComponent(leagueId)}`,
      14000
    );
    if (data && Array.isArray(data.matches) && data.matches.length > 0) {
      return data;
    }
  } catch {
    // Fall back to direct ESPN full-season fetch below
  }

  if (meta.espnSlug) {
    try {
      const fetchYear = async (year: number): Promise<MatchItem[]> => {
        const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${meta.espnSlug}/scoreboard?dates=${year}&limit=500`;
        const json = await fetchJsonSafe<{ events?: EspnScoreboardEvent[] }>(url, 12000);
        return parseEspnEvents(leagueId, json.events || []);
      };
      const [y26, y27] = await Promise.all([
        fetchYear(2026).catch(() => [] as MatchItem[]),
        fetchYear(2027).catch(() => [] as MatchItem[]),
      ]);
      const seen = new Set<string>();
      const combined = [...y26, ...y27].filter((m) => {
        if (seen.has(m.id)) return false;
        seen.add(m.id);
        return true;
      });
      const currentSeasonOnly = combined.filter((m) => m.kickoffIso >= '2026-07-01');
      const parsed = (currentSeasonOnly.length >= 10 ? currentSeasonOnly : combined).sort(
        (a, b) => new Date(a.kickoffIso).getTime() - new Date(b.kickoffIso).getTime()
      );
      if (parsed.length > 0) {
        let roundNum = 1;
        let prevDateMs = new Date(parsed[0].kickoffIso).getTime();
        let countInRound = 0;
        for (const m of parsed) {
          const curMs = new Date(m.kickoffIso).getTime();
          const gapDays = (curMs - prevDateMs) / (1000 * 60 * 60 * 24);
          if (countInRound > 0 && (gapDays >= 3.2 || countInRound >= 12)) {
            roundNum += 1;
            countInRound = 0;
          }
          m.round = `J${roundNum}`;
          prevDateMs = curMs;
          countInRound += 1;
        }
      }
      return {
        leagueId,
        leagueName: meta.name,
        leagueNameAr: meta.nameAr,
        leagueNameFr: meta.nameFr,
        fetchedAt: new Date().toISOString(),
        matches: parsed,
      };
    } catch {
      // Fall back to cache
    }
  }

  const cached = readCache<LeagueScheduleResponse>(cacheKey);
  if (cached) return cached;

  return {
    leagueId,
    leagueName: meta.name,
    leagueNameAr: meta.nameAr,
    leagueNameFr: meta.nameFr,
    fetchedAt: new Date().toISOString(),
    matches: [],
  };
}

export async function loadStandingsWithFallback(
  leagueId: Exclude<LeagueId, 'all'>
): Promise<StandingsResponse> {
  const cacheKey = `algeria_sports_standings_${leagueId}`;
  const meta = LEAGUE_META[leagueId];

  try {
    const data = await fetchJsonSafe<StandingsResponse>(
      `/api/standings/${encodeURIComponent(leagueId)}`,
      5000
    );
    if (data && Array.isArray(data.rows) && data.rows.length > 0) {
      writeCache(cacheKey, data);
      return data;
    }
  } catch {
    // Fall back to direct/local standings below
  }

  if (leagueId === 'dz.1' || leagueId === 'algeria.nt') {
    const payload: StandingsResponse = {
      leagueId,
      leagueName: meta.name,
      leagueNameAr: meta.nameAr,
      season: '2026 / 2027',
      rows: buildLigue1StandingsData(),
      source: 'schedule',
    };
    writeCache(cacheKey, payload);
    return payload;
  }

  if (
    leagueId === 'dz.2' ||
    leagueId === 'tun.1' ||
    leagueId === 'mar.1' ||
    leagueId === 'qat.1' ||
    leagueId === 'sau.1'
  ) {
    const payload: StandingsResponse = {
      leagueId,
      leagueName: meta.name,
      leagueNameAr: meta.nameAr,
      season: '2026 / 2027',
      rows: buildArabLeagueStandings(leagueId),
      source: 'schedule',
    };
    writeCache(cacheKey, payload);
    return payload;
  }

  if (meta.espnSlug) {
    try {
      const url = `https://site.api.espn.com/apis/v2/sports/soccer/${meta.espnSlug}/standings`;
      const json = await fetchJsonSafe<{
        children?: Array<{ standings?: { entries?: EspnStandingEntry[] } }>;
        standings?: { entries?: EspnStandingEntry[] };
      }>(url, 4500);
      const entries = json.children?.[0]?.standings?.entries || json.standings?.entries || [];
      const rows = parseEspnStandings(entries);
      const payload: StandingsResponse = {
        leagueId,
        leagueName: meta.name,
        leagueNameAr: meta.nameAr,
        season: '2026 / 2027',
        rows,
        source: rows.length > 0 ? 'live' : 'schedule',
      };
      if (rows.length > 0) writeCache(cacheKey, payload);
      return payload;
    } catch {
      // ignore and fall back to cache
    }
  }

  const cached = readCache<StandingsResponse>(cacheKey);
  if (cached) return cached;

  return {
    leagueId,
    leagueName: meta.name,
    leagueNameAr: meta.nameAr,
    season: '2026 / 2027',
    rows: [],
    source: 'schedule',
  };
}

export async function loadMatchDetailWithFallback(
  leagueId: Exclude<LeagueId, 'all'>,
  eventId: string,
  homeName: string,
  awayName: string
): Promise<Partial<MatchDetailResponse>> {
  try {
    return await fetchJsonSafe<Partial<MatchDetailResponse>>(
      `/api/match/${encodeURIComponent(leagueId)}/${encodeURIComponent(
        eventId
      )}?home=${encodeURIComponent(homeName)}&away=${encodeURIComponent(awayName)}`,
      4500
    );
  } catch {
    const slug = LEAGUE_META[leagueId]?.espnSlug;
    if (!slug) {
      if (
        leagueId === 'dz.2' ||
        leagueId === 'tun.1' ||
        leagueId === 'mar.1' ||
        leagueId === 'qat.1' ||
        homeName.toLowerCase().includes('hussein dey') ||
        awayName.toLowerCase().includes('hussein dey')
      ) {
        return buildArabMatchDetailFallback(homeName, awayName);
      }
      return { stats: [], homeLineup: [], awayLineup: [] };
    }
    try {
      const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/summary?event=${encodeURIComponent(
        eventId
      )}`;
      const summary = await fetchJsonSafe<EspnSummaryRaw>(url, 4500);
      return parseEspnSummary(leagueId, summary, homeName, awayName);
    } catch {
      return { stats: [], homeLineup: [], awayLineup: [] };
    }
  }
}

export async function loadH2HWithFallback(
  homeName: string,
  awayName: string,
  leagueId: Exclude<LeagueId, 'all'>
): Promise<HeadToHeadSummary> {
  try {
    const data = await fetchJsonSafe<HeadToHeadSummary>(
      `/api/h2h?home=${encodeURIComponent(homeName)}&away=${encodeURIComponent(
        awayName
      )}&leagueId=${encodeURIComponent(leagueId)}`,
      4500
    );
    if (data && Array.isArray(data.meetings)) return data;
  } catch {
    // Fall back to curated/synthetic archive
  }

  const archive = getCuratedH2HArchiveData(homeName, awayName);
  if (archive.length > 0) {
    return computeH2HSummaryData(homeName, awayName, archive, 'archive');
  }
  const meta = LEAGUE_META[leagueId] || LEAGUE_META['dz.1'];
  const meetings = buildSyntheticH2HData(homeName, awayName, meta.name, meta.nameAr);
  return computeH2HSummaryData(homeName, awayName, meetings, 'archive');
}

export async function loadScorersWithFallback(
  leagueId: Exclude<LeagueId, 'all'>
): Promise<TopScorersResponse> {
  const cacheKey = `algeria_sports_scorers_${leagueId}`;
  const meta = LEAGUE_META[leagueId];

  try {
    const data = await fetchJsonSafe<TopScorersResponse>(
      `/api/scorers/${encodeURIComponent(leagueId)}`,
      5000
    );
    if (data && Array.isArray(data.rows) && data.rows.length > 0) {
      writeCache(cacheKey, data);
      return data;
    }
  } catch {
    // Fall back to direct ESPN statistics or built-in Ligue 1 scorers
  }

  if (leagueId === 'dz.1' || leagueId === 'algeria.nt') {
    const payload: TopScorersResponse = {
      leagueId,
      leagueName: meta.name,
      leagueNameAr: meta.nameAr,
      season: '2026 / 2027',
      rows: buildLigue1ScorersData(),
      source: 'schedule',
    };
    writeCache(cacheKey, payload);
    return payload;
  }

  if (
    leagueId === 'dz.2' ||
    leagueId === 'tun.1' ||
    leagueId === 'mar.1' ||
    leagueId === 'qat.1' ||
    leagueId === 'sau.1'
  ) {
    const payload: TopScorersResponse = {
      leagueId,
      leagueName: meta.name,
      leagueNameAr: meta.nameAr,
      season: '2026 / 2027',
      rows: buildArabLeagueScorers(leagueId),
      source: 'schedule',
    };
    writeCache(cacheKey, payload);
    return payload;
  }

  if (meta.espnSlug) {
    try {
      const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${meta.espnSlug}/statistics`;
      const json = await fetchJsonSafe<EspnStatisticsResponse>(url, 4500);
      const rows = parseEspnScorers(json);
      const payload: TopScorersResponse = {
        leagueId,
        leagueName: meta.name,
        leagueNameAr: meta.nameAr,
        season: '2026 / 2027',
        rows,
        source: rows.length > 0 ? 'live' : 'schedule',
      };
      if (rows.length > 0) writeCache(cacheKey, payload);
      return payload;
    } catch {
      // Fall back to cache
    }
  }

  const cached = readCache<TopScorersResponse>(cacheKey);
  if (cached) return cached;

  return {
    leagueId,
    leagueName: meta.name,
    leagueNameAr: meta.nameAr,
    season: '2026 / 2027',
    rows: [],
    source: 'schedule',
  };
}

export async function loadNewsWithFallback(
  lang: 'ar' | 'fr' | 'en' = 'ar'
): Promise<NewsResponse> {
  const cacheKey = `algeria_sports_news_v4_${lang}`;
  try {
    localStorage.removeItem(`algeria_sports_news_${lang}`);
    localStorage.removeItem(`algeria_sports_news_v3_${lang}`);
  } catch {
    // ignore storage errors
  }

  try {
    const data = await fetchJsonSafe<NewsResponse>(
      `/api/news?lang=${encodeURIComponent(lang)}`,
      12000
    );
    if (data && Array.isArray(data.articles) && data.articles.length > 0) {
      writeCache(cacheKey, data);
      return data;
    }
  } catch {
    // Fall back to direct CORS ESPN news + local trilingual stories
  }

  const feeds: Array<{
    slug: string;
    category: 'europe' | 'world';
    label: string;
    labelAr: string;
    labelFr: string;
  }> = [
    {
      slug: 'uefa.champions',
      category: 'europe',
      label: 'UEFA Champions League',
      labelAr: 'دوري أبطال أوروبا',
      labelFr: 'Ligue des Champions',
    },
    {
      slug: 'eng.1',
      category: 'europe',
      label: 'Premier League',
      labelAr: 'الدوري الإنجليزي',
      labelFr: 'Premier League',
    },
    {
      slug: 'esp.1',
      category: 'europe',
      label: 'La Liga',
      labelAr: 'الدوري الإسباني',
      labelFr: 'La Liga',
    },
    {
      slug: 'ita.1',
      category: 'europe',
      label: 'Serie A',
      labelAr: 'الدوري الإيطالي',
      labelFr: 'Serie A',
    },
    {
      slug: 'fra.1',
      category: 'europe',
      label: 'Ligue 1',
      labelAr: 'الدوري الفرنسي',
      labelFr: 'Ligue 1',
    },
    {
      slug: 'ksa.1',
      category: 'world',
      label: 'Saudi Pro League',
      labelAr: 'دوري روشن السعودي',
      labelFr: 'Saudi Pro League',
    },
    {
      slug: 'caf.nations',
      category: 'world',
      label: 'African Football',
      labelAr: 'الكرة الأفريقية',
      labelFr: 'Football Africain',
    },
  ];

  try {
    const espnLists = await Promise.all(
      feeds.map(async (f) => {
        try {
          const json = await fetchJsonSafe<EspnNewsResponse>(
            `https://site.api.espn.com/apis/site/v2/sports/soccer/${f.slug}/news?limit=6`,
            4500
          );
          return parseEspnNews(f.category, f.label, f.labelAr, f.labelFr, json, '', 7);
        } catch {
          return [];
        }
      })
    );

    const seen = new Set<string>();
    const cutoffMs = Date.now() - 7 * 86_400_000;
    const articles = espnLists.flat().filter((a) => {
      if (!a.imageUrl || !a.imageUrl.startsWith('https://')) return false;
      const ms = new Date(a.publishedAt).getTime();
      if (!Number.isFinite(ms) || ms < cutoffMs) return false;
      if (seen.has(a.id)) return false;
      seen.add(a.id);
      return true;
    });

    articles.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

    const payload: NewsResponse = {
      fetchedAt: new Date().toISOString(),
      articles: articles.slice(0, 24),
    };
    writeCache(cacheKey, payload);
    return payload;
  } catch {
    const cached = readCache<NewsResponse>(cacheKey);
    if (cached) return cached;
    return {
      fetchedAt: new Date().toISOString(),
      articles: buildAlgerianNewsFallback(),
    };
  }
}

export interface LeagueNewsResponse extends NewsResponse {
  leagueId: Exclude<LeagueId, 'all'>;
  leagueName: string;
  leagueNameAr: string;
}

export async function loadLeagueNewsWithFallback(
  leagueId: Exclude<LeagueId, 'all'>,
  lang: 'ar' | 'fr' | 'en' = 'ar'
): Promise<LeagueNewsResponse> {
  const cacheKey = `algeria_sports_league_news_v2_${leagueId}_${lang}`;
  try {
    localStorage.removeItem(`algeria_sports_league_news_${leagueId}_${lang}`);
  } catch {
    // ignore storage errors
  }
  const meta = LEAGUE_META[leagueId];

  try {
    const data = await fetchJsonSafe<LeagueNewsResponse>(
      `/api/league-news/${encodeURIComponent(leagueId)}?lang=${encodeURIComponent(lang)}`,
      12000
    );
    if (data && Array.isArray(data.articles) && data.articles.length > 0) {
      writeCache(cacheKey, data);
      return data;
    }
  } catch {
    // Fall back to direct ESPN league news or cached/local stories
  }

  const fallbackImg = '/src/assets/images/algeria_stadium_night_1797532198846.jpg';
  const isAlgeriaLeague =
    leagueId === 'dz.1' || leagueId === 'dz.2' || leagueId === 'algeria.nt';
  const isWorldLeague =
    leagueId.startsWith('caf.') ||
    leagueId === 'fifa.world' ||
    leagueId === 'sau.1' ||
    leagueId === 'egy.1' ||
    leagueId === 'tun.1' ||
    leagueId === 'mar.1' ||
    leagueId === 'qat.1' ||
    leagueId === 'bra.1' ||
    leagueId === 'arg.1' ||
    leagueId === 'usa.1';

  if (meta.espnSlug) {
    try {
      const json = await fetchJsonSafe<EspnNewsResponse>(
        `https://site.api.espn.com/apis/site/v2/sports/soccer/${encodeURIComponent(meta.espnSlug)}/news?limit=10`,
        4500
      );
      const articles = parseEspnNews(
        isWorldLeague ? 'world' : 'europe',
        meta.name,
        meta.nameAr,
        meta.nameFr,
        json,
        fallbackImg
      );
      if (articles.length > 0) {
        const payload: LeagueNewsResponse = {
          leagueId,
          leagueName: meta.name,
          leagueNameAr: meta.nameAr,
          fetchedAt: new Date().toISOString(),
          articles,
        };
        writeCache(cacheKey, payload);
        return payload;
      }
    } catch {
      // Fall back to cache/local fallback
    }
  }

  const cached = readCache<LeagueNewsResponse>(cacheKey);
  if (cached) return cached;

  const fallbackArticles = [...buildExtraArabNewsFallback(), ...buildAlgerianNewsFallback()].filter(
    (a) => {
      if (isAlgeriaLeague) return a.category === 'algeria' || a.category === 'breaking';
      if (isWorldLeague) return a.category === 'world' || a.category === 'breaking';
      return a.category === 'europe' || a.category === 'transfers';
    }
  );

  return {
    leagueId,
    leagueName: meta.name,
    leagueNameAr: meta.nameAr,
    fetchedAt: new Date().toISOString(),
    articles: fallbackArticles,
  };
}

export interface HighlightVideo {
  id: string;
  channelKey: string;
  channelName: string;
  leagueId: string;
  competitionAr: string;
  competitionEn: string;
  title: string;
  youtubeId: string;
  publishedAt: string;
  thumbnailUrl: string;
  isGoalOrHighlight: boolean;
}

export interface HighlightsResponse {
  fetchedAt: string;
  videos: HighlightVideo[];
}

export async function loadHighlightsWithFallback(
  channel = 'all',
  query = ''
): Promise<HighlightsResponse> {
  const params = new URLSearchParams();
  if (channel && channel !== 'all') params.set('channel', channel);
  if (query.trim()) params.set('q', query.trim().slice(0, 80));
  const cacheKey = `algeria_sports_highlights_${channel}_${query.trim().toLowerCase().slice(0, 24)}`;

  try {
    const data = await fetchJsonSafe<HighlightsResponse>(
      `/api/highlights?${params.toString()}`,
      6500
    );
    if (data && Array.isArray(data.videos)) {
      if (data.videos.length > 0 && !query.trim()) {
        writeCache(cacheKey, data);
      }
      return data;
    }
  } catch {
    // Fall back to cache
  }

  const cached = readCache<HighlightsResponse>(cacheKey);
  if (cached) return cached;
  return { fetchedAt: new Date().toISOString(), videos: [] };
}

export interface MatchGoalVideo {
  id: string;
  youtubeId: string;
  dailymotionId?: string;
  videoKind?: 'youtube' | 'dailymotion' | 'mp4';
  videoUrl?: string;
  title: string;
  channelName: string;
  duration: string;
  publishedLabel: string;
  thumbnailUrl: string;
  isOfficial: boolean;
  embedVerified?: boolean;
}

export interface LiveStreamItem {
  id: string;
  youtubeId: string;
  videoKind: 'youtube' | 'dailymotion' | 'mp4';
  videoUrl?: string;
  title: string;
  channelName: string;
  thumbnailUrl: string;
  isOfficial: boolean;
}

export async function loadMatchGoalVideos(
  match: MatchItem,
  lang: 'ar' | 'fr' | 'en' = 'ar'
): Promise<MatchGoalVideo[]> {
  const dateIso = match.kickoffIso ? match.kickoffIso.slice(0, 10) : '';
  const cacheKey = `algeria_sports_match_goals_${match.id}_${lang}`;
  const params = new URLSearchParams({
    home: match.home.name,
    away: match.away.name,
    homeAr: match.home.nameAr,
    awayAr: match.away.nameAr,
    lang,
  });
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
    params.set('date', dateIso);
  }

  try {
    const data = await fetchJsonSafe<{ videos?: MatchGoalVideo[] }>(
      `/api/match-goals?${params.toString()}`,
      8500
    );
    if (data && Array.isArray(data.videos)) {
      if (data.videos.length > 0) writeCache(cacheKey, data.videos);
      return data.videos;
    }
  } catch {
    // Fall back to cache
  }

  return readCache<MatchGoalVideo[]>(cacheKey) || [];
}

export async function loadLiveStreamsWithFallback(opts?: {
  home?: string;
  away?: string;
}): Promise<LiveStreamItem[]> {
  const params = new URLSearchParams();
  if (opts?.home) params.set('home', opts.home);
  if (opts?.away) params.set('away', opts.away);
  const qs = params.toString();
  try {
    const data = await fetchJsonSafe<{ streams?: LiveStreamItem[] }>(
      `/api/live-streams${qs ? `?${qs}` : ''}`,
      7000
    );
    if (data && Array.isArray(data.streams)) {
      return data.streams;
    }
  } catch {
    // ignore network failure
  }
  return [];
}

async function translateTextDirect(
  text: string,
  targetLang: 'ar' | 'fr' | 'en'
): Promise<string> {
  const clean = text.trim();
  if (!clean) return '';
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
      targetLang
    )}&dt=t&q=${encodeURIComponent(clean.slice(0, 2000))}`;
    const res = await fetch(url);
    if (!res.ok) return '';
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data) || !Array.isArray(data[0])) return '';
    return (data[0] as unknown[])
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('')
      .trim();
  } catch {
    return '';
  }
}

export async function translateNewsArticle(payload: {
  title: string;
  summary: string;
  body: string;
  targetLang: 'ar' | 'fr' | 'en';
}): Promise<{ title: string; summary: string; body: string; targetLang: 'ar' | 'fr' | 'en' }> {
  try {
    const res = await fetch('/api/news/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      title?: string;
      summary?: string;
      body?: string;
      targetLang?: 'ar' | 'fr' | 'en';
      error?: string;
      code?: string;
    };

    if (res.ok && data.title) {
      return {
        title: data.title,
        summary: data.summary || data.title,
        body: data.body || data.summary || data.title,
        targetLang: payload.targetLang,
      };
    }
  } catch {
    // Fall back to direct translation below (e.g. static hosting / offline API)
  }

  const [trTitle, trSummary, trBody] = await Promise.all([
    translateTextDirect(payload.title, payload.targetLang),
    payload.summary && payload.summary !== payload.title
      ? translateTextDirect(payload.summary, payload.targetLang)
      : Promise.resolve(''),
    payload.body && payload.body !== payload.summary && payload.body !== payload.title
      ? translateTextDirect(payload.body, payload.targetLang)
      : Promise.resolve(''),
  ]);

  if (!trTitle) {
    throw new Error('Unable to translate article right now');
  }

  return {
    title: trTitle,
    summary: trSummary || trTitle,
    body: trBody || trSummary || trTitle,
    targetLang: payload.targetLang,
  };
}

export async function predictMatchWithAI(payload: {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  leagueName: string;
  venue: string;
  status: string;
  scoreLine?: string;
  lang: 'ar' | 'fr' | 'en';
}): Promise<MatchPredictionResult> {
  const res = await fetch('/api/predictions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<MatchPredictionResult> & {
    error?: string;
    code?: string;
  };
  if (!res.ok || typeof data.homeWinPct !== 'number') {
    const err = new Error(data.error || `HTTP ${res.status}`);
    (err as Error & { code?: string }).code = data.code;
    throw err;
  }
  return data as MatchPredictionResult;
}
