import {
  buildLigue1StandingsData,
  buildSyntheticH2HData,
  computeH2HSummaryData,
  ESPN_LEAGUE_IDS,
  getCuratedH2HArchiveData,
  LEAGUE_META,
  parseEspnEvents,
  parseEspnStandings,
  parseEspnSummary,
  type EspnScoreboardEvent,
  type EspnStandingEntry,
  type EspnSummaryRaw,
} from '../data/sportsFallbackData';
import type {
  HeadToHeadSummary,
  LeagueId,
  MatchDetailResponse,
  MatchesResponse,
  MatchItem,
  MatchStatus,
  StandingsResponse,
} from '../types/sports';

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
  const cacheKey = `algeria_sports_matches_${dateIso}`;

  try {
    const data = await fetchJsonSafe<MatchesResponse>(
      `/api/matches?date=${encodeURIComponent(dateIso)}`,
      5000
    );
    if (data && Array.isArray(data.matches)) {
      writeCache(cacheKey, data);
      return data;
    }
  } catch {
    // Backend unavailable (static hosting / offline PWA) -> direct ESPN fetch below
  }

  try {
    const compactDate = dateIso.replace(/-/g, '');
    const results = await Promise.all(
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
    );

    const statusOrder: Record<MatchStatus, number> = {
      live: 0,
      scheduled: 1,
      finished: 2,
      postponed: 3,
    };

    const allMatches = results
      .flat()
      .map((m) =>
        m.home.name.toLowerCase() === 'algeria' || m.away.name.toLowerCase() === 'algeria'
          ? {
              ...m,
              leagueId: 'algeria.nt' as const,
              algerianSpotlight: 'محاربو الصحراء · Les Fennecs',
            }
          : m
      )
      .sort((a, b) => {
        if (a.leagueId === 'algeria.nt' && b.leagueId !== 'algeria.nt') return -1;
        if (b.leagueId === 'algeria.nt' && a.leagueId !== 'algeria.nt') return 1;
        const sDiff = statusOrder[a.status] - statusOrder[b.status];
        if (sDiff !== 0) return sDiff;
        return a.kickoffTime.localeCompare(b.kickoffTime);
      });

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
    if (!slug) return { stats: [], homeLineup: [], awayLineup: [] };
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
