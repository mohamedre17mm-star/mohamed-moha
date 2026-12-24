import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import type {
  HeadToHeadMeeting,
  HeadToHeadSummary,
  LeagueId,
  MatchDetailResponse,
  MatchEvent,
  MatchItem,
  MatchStat,
  MatchStatus,
  NewsArticle,
  StandingRow,
  TopScorerRow,
} from './src/types/sports.ts';
import { normalizeSearchText } from './src/utils/searchNormalize.ts';
import { compareMatchesByStrengthAndLive } from './src/utils/matchPriority.ts';
import {
  buildAlgerianNewsFallback,
  buildLigue1ScorersData,
  buildSyntheticH2HData,
  computeH2HSummaryData,
  ESPN_LEAGUE_IDS,
  formatWorldSlugLabel,
  getCuratedH2HArchiveData,
  LEAGUE_META,
  parseEditorialNewsRss,
  parseEspnNews,
  parseEspnScorers,
  parseEspnSummary,
  parseGoogleNewsRss,
  toArabicTeam,
  type EspnNewsResponse,
  type EspnStatisticsResponse,
  type EspnSummaryRaw,
} from './src/data/sportsFallbackData.ts';
import {
  buildArabLeagueScorers,
  buildArabLeagueStandings,
  buildArabMatchDetailFallback,
  buildExtraArabNewsFallback,
} from './src/data/arabLeaguesData.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

const MAX_CACHE_ENTRIES = 500;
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
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = cache.keys().next().value;
    if (firstKey !== undefined) cache.delete(firstKey);
  }
  cache.set(key, { expiresAt: Date.now() + ttlMs, data });
}

function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now();
    const rawIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0]
        : '') ||
      req.ip ||
      'unknown';
    const key = rawIp.trim().slice(0, 64);
    const prev = (hits.get(key) || []).filter((ts) => now - ts < windowMs);
    if (prev.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please slow down.' });
      return;
    }
    prev.push(now);
    hits.set(key, prev);
    if (hits.size > 1000) {
      const oldest = hits.keys().next().value;
      if (oldest !== undefined) hits.delete(oldest);
    }
    next();
  };
}

function hashCacheKey(prefix: string, raw: string): string {
  return `${prefix}:${crypto.createHash('sha256').update(raw).digest('hex').slice(0, 24)}`;
}

function escapeHtmlAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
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

async function fetchTextWithTimeout(url: string, timeoutMs = 5000): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AlgeriaSports/1.0)',
        Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const LANG_LABEL_MAP: Record<'ar' | 'fr' | 'en', string> = {
  ar: 'Arabic',
  fr: 'French',
  en: 'English',
};

async function translateNewsWithGemini(
  ai: GoogleGenAI,
  payload: { title: string; summary: string; body: string },
  targetLang: 'ar' | 'fr' | 'en'
): Promise<{ title: string; summary: string; body: string }> {
  const targetName = LANG_LABEL_MAP[targetLang];
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction: `You are a professional football sports journalist and translator. Translate the provided sports article fields naturally and idiomatically into ${targetName} (${targetLang}). Preserve club names, player names, scores, and competition titles accurately.`,
    input: JSON.stringify(payload),
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Translated headline' },
          summary: { type: 'string', description: 'Translated short summary' },
          body: { type: 'string', description: 'Translated article body' },
        },
        required: ['title', 'summary', 'body'],
      },
    },
  });

  const text = interaction.output_text?.trim() || '{}';
  const parsed = JSON.parse(text) as Partial<{ title: string; summary: string; body: string }>;
  return {
    title: parsed.title?.trim() || payload.title,
    summary: parsed.summary?.trim() || payload.summary,
    body: parsed.body?.trim() || payload.body,
  };
}

async function batchTranslateEspnToArabic(
  ai: GoogleGenAI,
  articles: NewsArticle[]
): Promise<NewsArticle[]> {
  if (articles.length === 0) return articles;
  const subset = articles.slice(0, 6);
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are an Arabic football editor. Translate each English football headline and summary into crisp, natural Arabic sports journalism.',
      input: JSON.stringify(
        subset.map((a) => ({
          id: a.id,
          title: a.title,
          summary: a.summary,
        }))
      ),
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              titleAr: { type: 'string' },
              summaryAr: { type: 'string' },
            },
            required: ['id', 'titleAr', 'summaryAr'],
          },
        },
      },
    });
    const list = JSON.parse(interaction.output_text?.trim() || '[]') as Array<{
      id: string;
      titleAr: string;
      summaryAr: string;
    }>;
    const byId = new Map(list.map((item) => [item.id, item]));
    return articles.map((a) => {
      const tr = byId.get(a.id);
      if (!tr) return a;
      return {
        ...a,
        titleAr: tr.titleAr || a.titleAr,
        summaryAr: tr.summaryAr || a.summaryAr,
        bodyAr: tr.summaryAr || a.bodyAr,
      };
    });
  } catch {
    return articles;
  }
}

async function translateTextViaGoogle(
  text: string,
  targetLang: 'ar' | 'fr' | 'en'
): Promise<string> {
  const clean = text.trim();
  if (!clean) return '';
  if (targetLang === 'ar' && /[\u0600-\u06FF]/.test(clean) && !/[a-zA-Z]{18,}/.test(clean)) {
    return clean;
  }

  const cacheKey = hashCacheKey('gtrans', `${targetLang}:${clean}`);
  const cached = getCached<string>(cacheKey);
  if (cached) return cached;

  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
    targetLang
  )}&dt=t&q=${encodeURIComponent(clean.slice(0, 2000))}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const r = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!r.ok) return '';
    const data = (await r.json()) as unknown;
    if (!Array.isArray(data) || !Array.isArray(data[0])) return '';
    const translated = (data[0] as unknown[])
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('')
      .trim();
    if (translated) {
      setCached(cacheKey, translated, 24 * 60 * 60_000);
    }
    return translated;
  } catch {
    return '';
  } finally {
    clearTimeout(timeout);
  }
}

async function batchTranslateNewsToArabicFallback(
  articles: NewsArticle[]
): Promise<NewsArticle[]> {
  const needsTranslation = articles.filter((a) => !a.titleAr && a.originalLang !== 'ar' && a.title);
  if (needsTranslation.length === 0) return articles;

  const byId = new Map<string, { titleAr: string; summaryAr: string }>();
  const batchSize = 2;
  for (let i = 0; i < needsTranslation.length; i += batchSize) {
    if (i > 0) {
      await new Promise((r) => setTimeout(r, 180));
    }
    const slice = needsTranslation.slice(i, i + batchSize);
    await Promise.all(
      slice.map(async (a) => {
        const cleanTitle = a.title.replace(/\s+/g, ' ').trim();
        const cleanSummary = (a.summary || '').replace(/\s+/g, ' ').trim();
        const [titleAr, summaryAr] = await Promise.all([
          translateTextViaGoogle(cleanTitle, 'ar'),
          cleanSummary && cleanSummary !== cleanTitle
            ? translateTextViaGoogle(cleanSummary, 'ar')
            : Promise.resolve(''),
        ]);
        if (titleAr) {
          byId.set(a.id, {
            titleAr,
            summaryAr: summaryAr || titleAr,
          });
        }
      })
    );
  }

  return articles.map((a) => {
    const tr = byId.get(a.id);
    if (!tr) return a;
    return {
      ...a,
      titleAr: tr.titleAr,
      summaryAr: tr.summaryAr,
      bodyAr: tr.summaryAr,
    };
  });
}

// LEAGUE_META, ESPN_LEAGUE_IDS, and toArabicTeam are imported from ./src/data/sportsFallbackData.ts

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
  season?: { slug?: string; year?: number };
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
    notes?: Array<{ headline?: string }>;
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
    const completed = Boolean(ev.status?.type?.completed);
    const shortDetail = (ev.status?.type?.shortDetail || '').toUpperCase();
    let status: MatchStatus = 'scheduled';
    if (
      state === 'post' ||
      completed ||
      shortDetail === 'FT' ||
      shortDetail === 'AET' ||
      shortDetail === 'PEN' ||
      shortDetail.includes('FULL') ||
      shortDetail.includes('FINAL')
    ) {
      status = 'finished';
    } else if (
      shortDetail.includes('POSTP') ||
      shortDetail.includes('PPD') ||
      shortDetail.includes('CANCEL')
    ) {
      status = 'postponed';
    } else if (state === 'in') {
      status = 'live';
    }

    const homeScore =
      status === 'scheduled' || status === 'postponed'
        ? null
        : Number.parseInt(homeComp?.score ?? '0', 10) || 0;
    const awayScore =
      status === 'scheduled' || status === 'postponed'
        ? null
        : Number.parseInt(awayComp?.score ?? '0', 10) || 0;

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
        : status === 'postponed'
        ? 'PPD'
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
        'https://www.thesportsdb.com/api/v1/json/123/eventsnextleague.php?id=4753',
        4500
      ),
      fetchJsonWithTimeout<{ events?: SportsDbEvent[] }>(
        'https://www.thesportsdb.com/api/v1/json/123/eventspastleague.php?id=4753',
        4500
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
    // LiveScore feed covers Algeria Ligue 1 when TheSportsDB is rate-limited
  }
  return [];
}

interface LiveScoreTeam {
  ID?: string;
  Nm?: string;
  Img?: string;
  Abr?: string;
}

interface LiveScoreEvent {
  Eid?: string;
  T1?: LiveScoreTeam[];
  T2?: LiveScoreTeam[];
  Tr1?: string;
  Tr2?: string;
  Eps?: string;
  Esid?: number;
  Esd?: number;
  ErnInf?: string;
}

interface LiveScoreStage {
  Sid?: string;
  Snm?: string;
  Cnm?: string;
  Events?: LiveScoreEvent[];
}

const COUNTRY_AR_MAP: Record<string, string> = {
  algeria: 'الجزائر',
  morocco: 'المغرب',
  tunisia: 'تونس',
  egypt: 'مصر',
  libya: 'ليبيا',
  iraq: 'العراق',
  jordan: 'الأردن',
  bahrain: 'البحرين',
  qatar: 'قطر',
  'saudi arabia': 'السعودية',
  'united arab emirates': 'الإمارات',
  iran: 'إيران',
  england: 'إنجلترا',
  spain: 'إسبانيا',
  italy: 'إيطاليا',
  germany: 'ألمانيا',
  france: 'فرنسا',
  scotland: 'اسكتلندا',
  wales: 'ويلز',
  'northern ireland': 'أيرلندا الشمالية',
  belgium: 'بلجيكا',
  netherlands: 'هولندا',
  portugal: 'البرتغال',
  turkiye: 'تركيا',
  turkey: 'تركيا',
  ghana: 'غانا',
  tanzania: 'تنزانيا',
  cameroon: 'الكاميرون',
  'burkina faso': 'بوركينا فاسو',
  benin: 'بنين',
  gabon: 'الغابون',
  australia: 'أستراليا',
  indonesia: 'إندونيسيا',
  thailand: 'تايلاند',
  vietnam: 'فيتنام',
  albania: 'ألبانيا',
  'costa rica': 'كوستاريكا',
  jamaica: 'جامايكا',
};

function mapLiveScoreStageToLeague(
  countryRaw: string,
  stageRaw: string
): {
  leagueId: Exclude<LeagueId, 'all'>;
  name: string;
  nameAr: string;
  nameFr: string;
  country: string;
  isAlgerian?: boolean;
} {
  const c = countryRaw.trim().toLowerCase();
  const s = stageRaw.trim().toLowerCase();

  if (c === 'algeria') {
    if (s.includes('2')) {
      return {
        leagueId: 'dz.2',
        name: LEAGUE_META['dz.2'].name,
        nameAr: LEAGUE_META['dz.2'].nameAr,
        nameFr: LEAGUE_META['dz.2'].nameFr,
        country: 'Algeria',
        isAlgerian: true,
      };
    }
    return {
      leagueId: 'dz.1',
      name: LEAGUE_META['dz.1'].name,
      nameAr: LEAGUE_META['dz.1'].nameAr,
      nameFr: LEAGUE_META['dz.1'].nameFr,
      country: 'Algeria',
      isAlgerian: true,
    };
  }
  if (c === 'tunisia' && (s.includes('ligue i') || s.includes('ligue 1'))) {
    return { leagueId: 'tun.1', ...LEAGUE_META['tun.1'] };
  }
  if (c === 'morocco' && s.includes('botola')) {
    return { leagueId: 'mar.1', ...LEAGUE_META['mar.1'] };
  }
  if (c === 'egypt' && s.includes('premier league')) {
    return { leagueId: 'egy.1', ...LEAGUE_META['egy.1'] };
  }
  if (c === 'qatar' && s.includes('stars league')) {
    return { leagueId: 'qat.1', ...LEAGUE_META['qat.1'] };
  }
  if (c === 'saudi arabia' && s.includes('pro league')) {
    return { leagueId: 'sau.1', ...LEAGUE_META['sau.1'] };
  }
  if (c === 'england' && s === 'premier league') {
    return { leagueId: 'eng.1', ...LEAGUE_META['eng.1'] };
  }
  if (c === 'spain' && (s === 'laliga' || s === 'la liga')) {
    return { leagueId: 'esp.1', ...LEAGUE_META['esp.1'] };
  }
  if (c === 'italy' && s === 'serie a') {
    return { leagueId: 'ita.1', ...LEAGUE_META['ita.1'] };
  }
  if (c === 'germany' && s === 'bundesliga') {
    return { leagueId: 'ger.1', ...LEAGUE_META['ger.1'] };
  }
  if (c === 'france' && s === 'ligue 1') {
    return { leagueId: 'fra.1', ...LEAGUE_META['fra.1'] };
  }
  if (c === 'belgium' && s.includes('pro league')) {
    return { leagueId: 'bel.1', ...LEAGUE_META['bel.1'] };
  }
  if (c === 'portugal' && s.includes('primeira')) {
    return { leagueId: 'por.1', ...LEAGUE_META['por.1'] };
  }
  if (c === 'netherlands' && s.includes('eredivisie')) {
    return { leagueId: 'ned.1', ...LEAGUE_META['ned.1'] };
  }
  if ((c === 'turkiye' || c === 'turkey') && s.includes('super lig')) {
    return { leagueId: 'tur.1', ...LEAGUE_META['tur.1'] };
  }

  const countryAr = COUNTRY_AR_MAP[c] || countryRaw;
  const fullEn = countryRaw ? `${countryRaw} - ${stageRaw}` : stageRaw;
  const fullAr = countryAr ? `${stageRaw} (${countryAr})` : stageRaw;
  return {
    leagueId: 'world.other',
    name: fullEn,
    nameAr: fullAr,
    nameFr: fullEn,
    country: countryRaw || 'World',
  };
}

function normalizeTeamMatchKey(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(fc|sc|ac|cf|cd|as|us|js|cr|mc|es|cs|afc|bfc|club|sporting|olympique|de|al|el)\b/g, ' ')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

function resolveLiveScoreBadge(img?: string): string | undefined {
  if (!img || !img.startsWith('enet/')) return undefined;
  return `https://lsm-static-prod.livescore.com/medium/${img}`;
}

async function fetchLiveScoreDayMatches(dateStr: string): Promise<MatchItem[]> {
  try {
    const compactDate = dateStr.replace(/-/g, '');
    // Timezone offset 1 = Algeria local time (UTC+1)
    const data = await fetchJsonWithTimeout<{ Stages?: LiveScoreStage[] }>(
      `https://prod-public-api.livescore.com/v1/api/app/date/soccer/${compactDate}/1?MD=1`,
      6000
    );
    const items: MatchItem[] = [];
    for (const stage of data.Stages || []) {
      const countryRaw = stage.Cnm || '';
      const stageRaw = stage.Snm || 'Football';
      // Skip non-requested noisy lower regional English amateur tiers (> tier 5) only if huge? Keep all top & Arab leagues!
      const mapped = mapLiveScoreStageToLeague(countryRaw, stageRaw);
      const isMinorNonArab =
        mapped.leagueId === 'world.other' &&
        /northern premier|southern league|isthmian/i.test(stageRaw);
      if (isMinorNonArab) continue;

      for (const ev of stage.Events || []) {
        const eid = ev.Eid;
        const home = ev.T1?.[0];
        const away = ev.T2?.[0];
        if (!eid || !home?.Nm || !away?.Nm) continue;

        const esdStr = ev.Esd ? String(ev.Esd) : '';
        const hh = esdStr.length >= 12 ? esdStr.slice(8, 10) : '18';
        const mm = esdStr.length >= 12 ? esdStr.slice(10, 12) : '00';
        const yy = esdStr.length >= 8 ? esdStr.slice(0, 4) : dateStr.slice(0, 4);
        const mo = esdStr.length >= 8 ? esdStr.slice(4, 6) : dateStr.slice(5, 7);
        const dd = esdStr.length >= 8 ? esdStr.slice(6, 8) : dateStr.slice(8, 10);
        const kickoffTime = `${hh}:${mm}`;
        const kickoffIso = `${yy}-${mo}-${dd}T${hh}:${mm}:00+01:00`;

        const eps = (ev.Eps || 'NS').trim();
        const epsUpper = eps.toUpperCase();
        let status: MatchStatus = 'scheduled';
        if (
          epsUpper === 'FT' ||
          epsUpper === 'AET' ||
          epsUpper === 'AP' ||
          epsUpper === 'PEN' ||
          epsUpper === 'AWARD' ||
          epsUpper === 'WO'
        ) {
          status = 'finished';
        } else if (
          epsUpper.includes('POST') ||
          epsUpper.includes('CANC') ||
          epsUpper.includes('ABAND') ||
          epsUpper.includes('SUSP') ||
          epsUpper === 'PPD'
        ) {
          status = 'postponed';
        } else if (
          epsUpper === 'HT' ||
          epsUpper === 'LIVE' ||
          epsUpper.includes("'") ||
          ev.Esid === 2 ||
          ev.Esid === 3 ||
          ev.Esid === 4
        ) {
          status = 'live';
        }

        const parsedH = ev.Tr1 !== undefined && ev.Tr1 !== '' ? Number.parseInt(ev.Tr1, 10) : null;
        const parsedA = ev.Tr2 !== undefined && ev.Tr2 !== '' ? Number.parseInt(ev.Tr2, 10) : null;
        const homeScore =
          status === 'scheduled' || status === 'postponed' || parsedH === null || Number.isNaN(parsedH)
            ? null
            : parsedH;
        const awayScore =
          status === 'scheduled' || status === 'postponed' || parsedA === null || Number.isNaN(parsedA)
            ? null
            : parsedA;

        const isAlgeriaNT =
          home.Nm.toLowerCase() === 'algeria' || away.Nm.toLowerCase() === 'algeria';
        const effectiveLeagueId = isAlgeriaNT ? 'algeria.nt' : mapped.leagueId;

        items.push({
          id: `${effectiveLeagueId}:ls-${eid}`,
          leagueId: effectiveLeagueId,
          leagueName: isAlgeriaNT ? LEAGUE_META['algeria.nt'].name : mapped.name,
          leagueNameAr: isAlgeriaNT ? LEAGUE_META['algeria.nt'].nameAr : mapped.nameAr,
          leagueNameFr: isAlgeriaNT ? LEAGUE_META['algeria.nt'].nameFr : mapped.nameFr,
          country: mapped.country,
          status,
          minuteDisplay:
            status === 'live'
              ? eps
              : status === 'finished'
              ? 'FT'
              : status === 'postponed'
              ? 'PPD'
              : kickoffTime,
          kickoffIso,
          kickoffTime,
          venue: mapped.country === 'Algeria' ? 'الجزائر · Ligue 1 Mobilis' : stageRaw,
          round: ev.ErnInf ? `J${ev.ErnInf}` : stageRaw,
          home: {
            id: home.ID || `ls-${eid}-h`,
            name: home.Nm,
            nameAr: toArabicTeam(home.Nm),
            shortName: home.Abr || home.Nm.slice(0, 3).toUpperCase(),
            logo: resolveLiveScoreBadge(home.Img),
            score: homeScore,
            winner:
              homeScore !== null && awayScore !== null ? homeScore > awayScore : undefined,
          },
          away: {
            id: away.ID || `ls-${eid}-a`,
            name: away.Nm,
            nameAr: toArabicTeam(away.Nm),
            shortName: away.Abr || away.Nm.slice(0, 3).toUpperCase(),
            logo: resolveLiveScoreBadge(away.Img),
            score: awayScore,
            winner:
              homeScore !== null && awayScore !== null ? awayScore > homeScore : undefined,
          },
          events: [],
          stats: [],
          ...(isAlgeriaNT
            ? { algerianSpotlight: 'محاربو الصحراء · Les Fennecs' }
            : mapped.isAlgerian
            ? { algerianSpotlight: 'البطولة الجزائرية · Ligue 1 Mobilis' }
            : {}),
          source: 'live',
        });
      }
    }
    return items;
  } catch {
    return [];
  }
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

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use('/api', createRateLimiter(120, 60_000));
  const aiRateLimiter = createRateLimiter(15, 60_000);
  const photoRateLimiter = createRateLimiter(40, 60_000);

  const computeBuildId = () => {
    try {
      const indexHtml = fs.readFileSync(path.resolve(__dirname, 'dist', 'index.html'));
      return crypto.createHash('sha256').update(indexHtml).digest('hex').slice(0, 12);
    } catch {
      return `dev-${serverBootId}`;
    }
  };
  const serverBootId = Date.now().toString(36);
  const appBuildId =
    process.env.NODE_ENV === 'production' ? computeBuildId() : `dev-${serverBootId}`;

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'algeria-sports' });
  });

  app.get('/api/app-version', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.json({ buildId: appBuildId });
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

    const compactDate = dateParam.replace(/-/g, '');
    const [espnResults, allWorldRaw, liveScoreMatches, dzTsdbMatches] = await Promise.all([
      Promise.all(
        ESPN_LEAGUE_IDS.map((l) => fetchEspnLeagueMatches(l, dateParam).catch(() => []))
      ),
      fetchJsonWithTimeout<{ events?: EspnEvent[] }>(
        `https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${compactDate}&limit=400`,
        5500
      ).catch(() => ({ events: [] as EspnEvent[] })),
      fetchLiveScoreDayMatches(dateParam).catch(() => [] as MatchItem[]),
      fetchAlgerianLigue1Matches(dateParam).catch(() => [] as MatchItem[]),
    ]);

    const seenEventIds = new Set<string>();
    const espnFlat = espnResults.flat().map((m) => {
      const rawId = m.id.includes(':') ? m.id.split(':')[1] : m.id;
      seenEventIds.add(rawId);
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

    const extraWorldMatches: MatchItem[] = [];
    for (const ev of allWorldRaw.events || []) {
      if (!ev?.id || seenEventIds.has(ev.id)) continue;
      seenEventIds.add(ev.id);
      const comp = ev.competitions?.[0];
      const competitors = comp?.competitors || [];
      const homeComp = competitors.find((c) => c.homeAway === 'home') || competitors[0];
      const awayComp = competitors.find((c) => c.homeAway === 'away') || competitors[1];
      if (!homeComp || !awayComp) continue;

      const state = ev.status?.type?.state;
      const completed = Boolean(ev.status?.type?.completed);
      const shortDetail = (ev.status?.type?.shortDetail || '').toUpperCase();
      let status: MatchStatus = 'scheduled';
      if (
        state === 'post' ||
        completed ||
        shortDetail === 'FT' ||
        shortDetail === 'AET' ||
        shortDetail === 'PEN' ||
        shortDetail.includes('FULL') ||
        shortDetail.includes('FINAL')
      ) {
        status = 'finished';
      } else if (
        shortDetail.includes('POSTP') ||
        shortDetail.includes('PPD') ||
        shortDetail.includes('CANCEL')
      ) {
        status = 'postponed';
      } else if (state === 'in') {
        status = 'live';
      }

      const homeScore =
        status === 'scheduled' || status === 'postponed'
          ? null
          : Number.parseInt(homeComp?.score ?? '0', 10) || 0;
      const awayScore =
        status === 'scheduled' || status === 'postponed'
          ? null
          : Number.parseInt(awayComp?.score ?? '0', 10) || 0;
      const homeName = homeComp.team?.displayName || 'Home';
      const awayName = awayComp.team?.displayName || 'Away';
      const isAlgeria =
        homeName.toLowerCase() === 'algeria' || awayName.toLowerCase() === 'algeria';
      const label = formatWorldSlugLabel(ev.season?.slug);
      const noteHeadline = comp?.notes?.[0]?.headline;
      const minuteDisplay =
        status === 'live'
          ? ev.status?.displayClock || ev.status?.type?.shortDetail || 'LIVE'
          : status === 'finished'
          ? 'FT'
          : status === 'postponed'
          ? 'PPD'
          : formatTimeHHMM(ev.date);

      extraWorldMatches.push({
        id: `${isAlgeria ? 'algeria.nt' : 'world.other'}:${ev.id}`,
        leagueId: isAlgeria ? 'algeria.nt' : 'world.other',
        leagueName: label.en,
        leagueNameAr: isAlgeria ? 'المنتخب الوطني الجزائري' : label.ar,
        leagueNameFr: label.en,
        country: 'World',
        status,
        minuteDisplay,
        kickoffIso: ev.date,
        kickoffTime: formatTimeHHMM(ev.date),
        venue: comp?.venue?.fullName || label.en,
        round: noteHeadline || label.en,
        home: {
          id: homeComp.team?.id || `${ev.id}-h`,
          name: homeName,
          nameAr: toArabicTeam(homeName),
          shortName: homeComp.team?.abbreviation || homeName.slice(0, 3).toUpperCase(),
          logo:
            homeComp.team?.logo ||
            (homeComp.team?.id
              ? `https://a.espncdn.com/i/teamlogos/soccer/500/${homeComp.team.id}.png`
              : undefined),
          score: homeScore,
          winner: homeComp.winner,
        },
        away: {
          id: awayComp.team?.id || `${ev.id}-a`,
          name: awayName,
          nameAr: toArabicTeam(awayName),
          shortName: awayComp.team?.abbreviation || awayName.slice(0, 3).toUpperCase(),
          logo:
            awayComp.team?.logo ||
            (awayComp.team?.id
              ? `https://a.espncdn.com/i/teamlogos/soccer/500/${awayComp.team.id}.png`
              : undefined),
          score: awayScore,
          winner: awayComp.winner,
        },
        events: [],
        stats: [],
        ...(isAlgeria ? { algerianSpotlight: 'محاربو الصحراء · Les Fennecs' } : {}),
        source: 'live',
      });
    }

    const allMatches = [...espnFlat, ...extraWorldMatches];
    const seenPairs = new Set<string>(
      allMatches.map(
        (m) => `${normalizeTeamMatchKey(m.home.name)}|${normalizeTeamMatchKey(m.away.name)}`
      )
    );

    // Append LiveScore daily fixtures (Algerian Ligue 1, Maghreb, Arab & extra world leagues) without duplicating ESPN matches
    for (const m of [...liveScoreMatches, ...dzTsdbMatches]) {
      const pairKey = `${normalizeTeamMatchKey(m.home.name)}|${normalizeTeamMatchKey(m.away.name)}`;
      const reverseKey = `${normalizeTeamMatchKey(m.away.name)}|${normalizeTeamMatchKey(m.home.name)}`;
      if (seenPairs.has(pairKey) || seenPairs.has(reverseKey)) continue;
      seenPairs.add(pairKey);
      allMatches.push(m);
    }

    allMatches.sort(compareMatchesByStrengthAndLive);

    const payload = {
      date: dateParam,
      fetchedAt: new Date().toISOString(),
      liveCount: allMatches.filter((m) => m.status === 'live').length,
      matches: allMatches,
    };

    setCached(cacheKey, payload, 15_000);
    res.json(payload);
  });

  app.get('/api/league-schedule/:leagueId', async (req, res) => {
    const leagueId = req.params.leagueId as Exclude<LeagueId, 'all'>;
    const meta = LEAGUE_META[leagueId];
    if (!meta) {
      res.status(404).json({ error: 'League not found' });
      return;
    }

    const todayStr = getTodayIso();
    const cacheKey = `league-schedule-v2:${leagueId}:${todayStr}`;
    const cached = getCached<{
      leagueId: Exclude<LeagueId, 'all'>;
      leagueName: string;
      leagueNameAr: string;
      leagueNameFr: string;
      fetchedAt: string;
      matches: MatchItem[];
    }>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const parseEspnYearEvents = async (year: number): Promise<MatchItem[]> => {
      if (!meta.espnSlug) return [];
      const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${meta.espnSlug}/scoreboard?dates=${year}&limit=500`;
      const data = await fetchJsonWithTimeout<{ events?: EspnEvent[] }>(url, 12000);
      const events = data.events || [];
      return events.map((ev): MatchItem => {
        const comp = ev.competitions?.[0];
        const competitors = comp?.competitors || [];
        const homeComp = competitors.find((c) => c.homeAway === 'home') || competitors[0];
        const awayComp = competitors.find((c) => c.homeAway === 'away') || competitors[1];

        const state = ev.status?.type?.state;
        const completed = Boolean(ev.status?.type?.completed);
        const shortDetail = (ev.status?.type?.shortDetail || '').toUpperCase();
        let status: MatchStatus = 'scheduled';
        if (
          state === 'post' ||
          completed ||
          shortDetail === 'FT' ||
          shortDetail === 'AET' ||
          shortDetail === 'PEN' ||
          shortDetail.includes('FULL') ||
          shortDetail.includes('FINAL')
        ) {
          status = 'finished';
        } else if (
          shortDetail.includes('POSTP') ||
          shortDetail.includes('PPD') ||
          shortDetail.includes('CANCEL')
        ) {
          status = 'postponed';
        } else if (state === 'in') {
          status = 'live';
        }

        const homeScore =
          status === 'scheduled' || status === 'postponed'
            ? null
            : Number.parseInt(homeComp?.score ?? '0', 10) || 0;
        const awayScore =
          status === 'scheduled' || status === 'postponed'
            ? null
            : Number.parseInt(awayComp?.score ?? '0', 10) || 0;

        const homeName = homeComp?.team?.displayName || 'Home';
        const awayName = awayComp?.team?.displayName || 'Away';

        const minuteDisplay =
          status === 'live'
            ? ev.status?.displayClock || ev.status?.type?.shortDetail || 'LIVE'
            : status === 'finished'
            ? 'FT'
            : status === 'postponed'
            ? 'PPD'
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
          events: [],
          stats: [],
          source: 'live',
        };
      });
    };

    let items: MatchItem[] = [];
    if (meta.espnSlug) {
      const [y26, y27] = await Promise.all([
        parseEspnYearEvents(2026).catch(() => [] as MatchItem[]),
        parseEspnYearEvents(2027).catch(() => [] as MatchItem[]),
      ]);
      const seen = new Set<string>();
      const combined = [...y26, ...y27].filter((m) => {
        if (seen.has(m.id)) return false;
        seen.add(m.id);
        return true;
      });
      // Focus on the active 2026-27 season (starting July 2026) when available
      const currentSeasonOnly = combined.filter((m) => m.kickoffIso >= '2026-07-01');
      items = currentSeasonOnly.length >= 10 ? currentSeasonOnly : combined;
    }

    // Fetch full season via TheSportsDB (free key 123) for North African leagues when ESPN has no data
    const tsdbLeagueIds: Partial<Record<Exclude<LeagueId, 'all'>, string>> = {
      'dz.1': '4753',
      'dz.2': '5987',
      'tun.1': '4828',
      'mar.1': '4815',
      'egy.1': '4619',
    };
    const tsdbId = tsdbLeagueIds[leagueId];
    if (tsdbId && items.length < 4) {
      try {
        const tsdbData = await fetchJsonWithTimeout<{ events?: SportsDbEvent[] }>(
          `https://www.thesportsdb.com/api/v1/json/123/eventsseason.php?id=${tsdbId}&s=2026-2027`,
          6000
        );
        const evs = tsdbData.events || [];
        const existingIds = new Set(items.map((x) => x.id));
        for (const e of evs) {
          if (!e.dateEvent) continue;
          const id = `${leagueId}:${e.idEvent}`;
          if (existingIds.has(id)) continue;
          const hasScore = e.intHomeScore !== null && e.intAwayScore !== null;
          const status: MatchStatus = hasScore ? 'finished' : 'scheduled';
          const homeScore = hasScore ? Number.parseInt(e.intHomeScore!, 10) : null;
          const awayScore = hasScore ? Number.parseInt(e.intAwayScore!, 10) : null;
          const kickoffTime = (e.strTime || '16:00:00').slice(0, 5);
          items.push({
            id,
            leagueId,
            leagueName: meta.name,
            leagueNameAr: meta.nameAr,
            leagueNameFr: meta.nameFr,
            country: meta.country,
            status,
            minuteDisplay: status === 'finished' ? 'FT' : kickoffTime,
            kickoffIso: `${e.dateEvent}T${kickoffTime}:00Z`,
            kickoffTime,
            venue: e.strVenue || meta.country,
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
          });
        }
      } catch {
        // ignore fallback error
      }
    }

    items.sort((a, b) => new Date(a.kickoffIso).getTime() - new Date(b.kickoffIso).getTime());

    // Group chronologically into clean matchweek rounds when API doesn't provide round numbers
    const hasRounds = items.some((m) => Boolean(m.round));
    if (!hasRounds && items.length > 0) {
      let roundNum = 1;
      let prevDateMs = new Date(items[0].kickoffIso).getTime();
      let countInRound = 0;
      for (const m of items) {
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

    const payload = {
      leagueId,
      leagueName: meta.name,
      leagueNameAr: meta.nameAr,
      leagueNameFr: meta.nameFr,
      fetchedAt: new Date().toISOString(),
      matches: items,
    };

    if (items.length > 0) {
      setCached(cacheKey, payload, 600_000);
    }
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

    if (leagueId === 'dz.2' || leagueId === 'tun.1' || leagueId === 'mar.1' || leagueId === 'qat.1') {
      const payload = {
        leagueId,
        leagueName: meta.name,
        leagueNameAr: meta.nameAr,
        season: '2026 / 2027',
        rows: buildArabLeagueStandings(leagueId),
        source: 'schedule',
      };
      setCached(cacheKey, payload, 300_000);
      res.json(payload);
      return;
    }

    try {
      const rows = await fetchEspnStandings(leagueId);
      const finalRows =
        rows.length > 0
          ? rows
          : leagueId === 'sau.1'
          ? buildArabLeagueStandings('sau.1')
          : [];
      const payload = {
        leagueId,
        leagueName: meta.name,
        leagueNameAr: meta.nameAr,
        season: '2026 / 2027',
        rows: finalRows,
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
        rows: leagueId === 'sau.1' ? buildArabLeagueStandings('sau.1') : [],
        source: 'schedule',
      });
    }
  });

  app.get('/api/match/:leagueId/:eventId', async (req, res) => {
    const { leagueId, eventId } = req.params;
    if (!/^[a-zA-Z0-9_-]{1,32}$/.test(eventId)) {
      res.status(400).json({ error: 'Invalid event identifier' });
      return;
    }
    const homeParam =
      typeof req.query.home === 'string' ? req.query.home.trim().slice(0, 80) : '';
    const awayParam =
      typeof req.query.away === 'string' ? req.query.away.trim().slice(0, 80) : '';
    const meta = LEAGUE_META[leagueId as Exclude<LeagueId, 'all'>];
    if (!meta?.espnSlug) {
      if (leagueId === 'dz.2' || leagueId === 'tun.1' || leagueId === 'mar.1' || leagueId === 'qat.1' || homeParam.toLowerCase().includes('hussein dey') || awayParam.toLowerCase().includes('hussein dey')) {
        const arabDetail = buildArabMatchDetailFallback(homeParam, awayParam);
        const coachNames = [arabDetail.homeCoach?.name, arabDetail.awayCoach?.name].filter(
          (n): n is string => Boolean(n && !n.includes('Coach'))
        );
        if (coachNames.length > 0) {
          const photoMap = await fetchPlayerPhotosBatch(coachNames).catch(() => ({} as Record<string, string>));
          if (arabDetail.homeCoach && !arabDetail.homeCoach.photoUrl && photoMap[arabDetail.homeCoach.name]) {
            arabDetail.homeCoach.photoUrl = photoMap[arabDetail.homeCoach.name];
          }
          if (arabDetail.awayCoach && !arabDetail.awayCoach.photoUrl && photoMap[arabDetail.awayCoach.name]) {
            arabDetail.awayCoach.photoUrl = photoMap[arabDetail.awayCoach.name];
          }
        }
        res.json(arabDetail);
        return;
      }
      res.status(404).json({ error: 'No external summary for this fixture' });
      return;
    }

    const cacheKey = hashCacheKey('summary', `${leagueId}:${eventId}:${homeParam}:${awayParam}`);
    const cached = getCached<Partial<MatchDetailResponse>>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${encodeURIComponent(
        meta.espnSlug
      )}/summary?event=${encodeURIComponent(eventId)}`;
      const summary = await fetchJsonWithTimeout<EspnSummaryRaw>(url, 4000);
      const result = parseEspnSummary(
        leagueId as Exclude<LeagueId, 'all'>,
        summary,
        homeParam,
        awayParam
      );

      // Enrich starting lineup players AND coaches with real Wikipedia portraits in parallel batch
      const namesToFetch: string[] = [
        ...(result.homeLineupPlayers || [])
          .filter((p) => p.isStarter && !p.photoUrl)
          .map((p) => p.name),
        ...(result.awayLineupPlayers || [])
          .filter((p) => p.isStarter && !p.photoUrl)
          .map((p) => p.name),
      ];
      if (result.homeCoach && !result.homeCoach.photoUrl) namesToFetch.push(result.homeCoach.name);
      if (result.awayCoach && !result.awayCoach.photoUrl) namesToFetch.push(result.awayCoach.name);

      if (namesToFetch.length > 0) {
        const photoMap = await fetchPlayerPhotosBatch(namesToFetch);
        for (const p of result.homeLineupPlayers || []) {
          if (!p.photoUrl && photoMap[p.name]) p.photoUrl = photoMap[p.name];
        }
        for (const p of result.awayLineupPlayers || []) {
          if (!p.photoUrl && photoMap[p.name]) p.photoUrl = photoMap[p.name];
        }
        if (result.homeCoach && !result.homeCoach.photoUrl && photoMap[result.homeCoach.name]) {
          result.homeCoach.photoUrl = photoMap[result.homeCoach.name];
        }
        if (result.awayCoach && !result.awayCoach.photoUrl && photoMap[result.awayCoach.name]) {
          result.awayCoach.photoUrl = photoMap[result.awayCoach.name];
        }
      }

      setCached(cacheKey, result, 45_000);
      res.json(result);
    } catch {
      res.json({ stats: [], commentary: [], homeLineup: [], awayLineup: [] });
    }
  });

  const playerPhotoCache = new Map<string, { url: string | null; expiresAt: number }>();

  async function fetchPlayerPhotosBatch(names: string[]): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    const unique = Array.from(
      new Set(names.map((n) => n.trim()).filter((n) => n.length >= 2 && n.length <= 80))
    ).slice(0, 30);

    const now = Date.now();
    const missing: string[] = [];
    for (const name of unique) {
      const hit = playerPhotoCache.get(name.toLowerCase());
      if (hit && hit.expiresAt > now) {
        if (hit.url) out[name] = hit.url;
      } else {
        missing.push(name);
      }
    }

    if (missing.length === 0) return out;

    const batchSize = 15;
    for (let i = 0; i < missing.length; i += batchSize) {
      const chunk = missing.slice(i, i + batchSize);
      try {
        const apiUrl = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
          chunk.join('|')
        )}&prop=pageimages&pithumbsize=220&redirects=1&format=json`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const resp = await fetch(apiUrl, {
          signal: controller.signal,
          headers: { 'User-Agent': 'AlgeriaSportsApp/1.0' },
        });
        clearTimeout(timer);
        if (!resp.ok) continue;
        const json = (await resp.json()) as {
          query?: {
            normalized?: Array<{ from: string; to: string }>;
            redirects?: Array<{ from: string; to: string }>;
            pages?: Record<string, { title?: string; thumbnail?: { source?: string } }>;
          };
        };

        const normMap = new Map<string, string>();
        for (const n of json.query?.normalized || []) normMap.set(n.from, n.to);
        const redirMap = new Map<string, string>();
        for (const r of json.query?.redirects || []) redirMap.set(r.from, r.to);
        const titleToThumb = new Map<string, string>();
        for (const page of Object.values(json.query?.pages || {})) {
          if (page.title && page.thumbnail?.source) {
            titleToThumb.set(page.title, page.thumbnail.source);
          }
        }

        for (const name of chunk) {
          let resolved = normMap.get(name) || name;
          resolved = redirMap.get(resolved) || resolved;
          const thumb = titleToThumb.get(resolved) || null;
          if (playerPhotoCache.size >= 1000) {
            const firstPhotoKey = playerPhotoCache.keys().next().value;
            if (firstPhotoKey !== undefined) playerPhotoCache.delete(firstPhotoKey);
          }
          playerPhotoCache.set(name.toLowerCase(), {
            url: thumb,
            expiresAt: now + (thumb ? 24 * 60 * 60_000 : 30 * 60_000),
          });
          if (thumb) out[name] = thumb;
        }
      } catch {
        // leave uncached so next request can retry
      }
    }

    return out;
  }

  app.post('/api/player-photos', photoRateLimiter, async (req, res) => {
    const rawNames = Array.isArray((req.body as { names?: unknown })?.names)
      ? ((req.body as { names: unknown[] }).names.filter(
          (n): n is string => typeof n === 'string'
        ))
      : [];
    const photos = await fetchPlayerPhotosBatch(rawNames.slice(0, 30));
    res.json({ photos });
  });

  app.get('/api/scorers/:leagueId', async (req, res) => {
    const leagueId = req.params.leagueId as Exclude<LeagueId, 'all'>;
    const meta = LEAGUE_META[leagueId];
    if (!meta) {
      res.status(404).json({ error: 'League not found' });
      return;
    }

    const cacheKey = `scorers:${leagueId}`;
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
        rows: buildLigue1ScorersData(),
        source: 'schedule',
      };
      setCached(cacheKey, payload, 300_000);
      res.json(payload);
      return;
    }

    if (leagueId === 'dz.2' || leagueId === 'tun.1' || leagueId === 'mar.1' || leagueId === 'qat.1') {
      const payload = {
        leagueId,
        leagueName: meta.name,
        leagueNameAr: meta.nameAr,
        season: '2026 / 2027',
        rows: buildArabLeagueScorers(leagueId),
        source: 'schedule',
      };
      setCached(cacheKey, payload, 300_000);
      res.json(payload);
      return;
    }

    if (!meta.espnSlug) {
      res.json({
        leagueId,
        leagueName: meta.name,
        leagueNameAr: meta.nameAr,
        season: '2026 / 2027',
        rows: [],
        source: 'schedule',
      });
      return;
    }

    try {
      const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${encodeURIComponent(meta.espnSlug)}/statistics`;
      const json = await fetchJsonWithTimeout<EspnStatisticsResponse>(url, 4500);
      const rows = parseEspnScorers(json);
      const finalRows =
        rows.length > 0
          ? rows
          : leagueId === 'sau.1'
          ? buildArabLeagueScorers('sau.1')
          : [];
      const payload = {
        leagueId,
        leagueName: meta.name,
        leagueNameAr: meta.nameAr,
        season: '2026 / 2027',
        rows: finalRows,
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
        rows: leagueId === 'sau.1' ? buildArabLeagueScorers('sau.1') : [],
        source: 'schedule',
      });
    }
  });

  app.get('/api/h2h', async (req, res) => {
    const home = typeof req.query.home === 'string' ? req.query.home.trim().slice(0, 80) : '';
    const away = typeof req.query.away === 'string' ? req.query.away.trim().slice(0, 80) : '';
    const leagueId =
      typeof req.query.leagueId === 'string' ? req.query.leagueId.trim().slice(0, 32) : 'dz.1';

    if (!home || !away) {
      res.status(400).json({ error: 'Missing home or away team' });
      return;
    }

    const cacheKey = hashCacheKey('h2h', `${home.toLowerCase()}:${away.toLowerCase()}`);
    const cached = getCached<HeadToHeadSummary>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const archive = getCuratedH2HArchiveData(home, away);
    if (archive.length > 0) {
      const summary = computeH2HSummaryData(home, away, archive, 'archive');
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
      }>(`https://www.thesportsdb.com/api/v1/json/123/searchevents.php?e=${encodeURIComponent(query)}`, 3500);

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
        const summary = computeH2HSummaryData(home, away, finished, 'live');
        setCached(cacheKey, summary, 300_000);
        res.json(summary);
        return;
      }
    } catch {
      // Fall back to deterministic league history below
    }

    const meta = LEAGUE_META[leagueId as Exclude<LeagueId, 'all'>] || LEAGUE_META['dz.1'];
    const fallbackMeetings = buildSyntheticH2HData(home, away, meta.name, meta.nameAr);
    const summary = computeH2HSummaryData(home, away, fallbackMeetings, 'archive');
    setCached(cacheKey, summary, 300_000);
    res.json(summary);
  });

  app.get('/api/news', async (req, res) => {
    const reqLang =
      req.query.lang === 'fr' || req.query.lang === 'en' || req.query.lang === 'ar'
        ? req.query.lang
        : 'ar';

    const cacheKey = `news:fresh-v2:${reqLang}`;
    const cached = getCached<unknown>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const editorialFeeds: Array<{
      url: string;
      sourceName: string;
      category: Exclude<NewsArticle['category'], 'all'>;
      lang: 'ar' | 'fr' | 'en';
      limit: number;
    }> = [
      {
        url: 'https://www.echoroukonline.com/sport/feed',
        sourceName: 'الشروق الرياضي',
        category: 'algeria',
        lang: 'ar',
        limit: 8,
      },
      {
        url: 'https://www.ennaharonline.com/sport/feed',
        sourceName: 'النهار الرياضي',
        category: 'algeria',
        lang: 'ar',
        limit: 8,
      },
      {
        url: 'https://www.france24.com/ar/sports/rss',
        sourceName: 'فرانس 24',
        category: 'world',
        lang: 'ar',
        limit: 8,
      },
      {
        url: 'https://feeds.bbci.co.uk/arabic/sport/rss.xml',
        sourceName: 'BBC Sport عربي',
        category: 'breaking',
        lang: 'ar',
        limit: 8,
      },
      {
        url: 'https://www.hespress.com/sport/feed',
        sourceName: 'هسبريس سبورت',
        category: 'world',
        lang: 'ar',
        limit: 8,
      },
      {
        url: 'https://arabic.rt.com/rss/sport/',
        sourceName: 'RT عربي',
        category: 'breaking',
        lang: 'ar',
        limit: 8,
      },
      {
        url: 'https://dwh.lequipe.fr/api/edito/rss?path=/Football/',
        sourceName: "L'Équipe",
        category: 'europe',
        lang: 'fr',
        limit: 8,
      },
    ];

    const espnFeeds: Array<{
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

    const [editorialLists, espnLists] = await Promise.all([
      Promise.all(
        editorialFeeds.map(async (feed) => {
          try {
            const xml = await fetchTextWithTimeout(feed.url, 5000);
            return parseEditorialNewsRss(
              xml,
              feed.sourceName,
              feed.category,
              feed.lang,
              feed.limit,
              7,
              true
            );
          } catch {
            return [];
          }
        })
      ),
      Promise.all(
        espnFeeds.map(async (f) => {
          try {
            const data = await fetchJsonWithTimeout<EspnNewsResponse>(
              `https://site.api.espn.com/apis/site/v2/sports/soccer/${f.slug}/news?limit=6`,
              4500
            );
            return parseEspnNews(f.category, f.label, f.labelAr, f.labelFr, data, '', 7);
          } catch {
            return [];
          }
        })
      ),
    ]);

    const editorialFlat = editorialLists.flat();
    let espnArticles = espnLists.flat();

    const ai = getGeminiClient();
    if (ai && reqLang === 'ar' && espnArticles.length > 0) {
      espnArticles = await batchTranslateEspnToArabic(ai, espnArticles.slice(0, 12));
    }

    const cutoffMs = Date.now() - 7 * 86_400_000;
    const seenKeys = new Set<string>();
    const combinedRaw =
      reqLang === 'ar'
        ? [...editorialFlat, ...espnArticles]
        : [...espnArticles, ...editorialFlat];

    const combined = combinedRaw.filter((item) => {
      if (!item.imageUrl || !item.imageUrl.startsWith('https://')) return false;
      const pubMs = new Date(item.publishedAt).getTime();
      if (!Number.isFinite(pubMs) || pubMs < cutoffMs) return false;
      const dedupeKey = (item.titleAr || item.title).trim().toLowerCase().slice(0, 50);
      if (seenKeys.has(item.id) || (dedupeKey && seenKeys.has(dedupeKey))) return false;
      seenKeys.add(item.id);
      if (dedupeKey) seenKeys.add(dedupeKey);
      return true;
    });

    const arItemsRaw = combined
      .filter((a) => a.originalLang === 'ar' || Boolean(a.titleAr))
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    let intlItems = combined
      .filter((a) => a.originalLang !== 'ar' && !a.titleAr)
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
      .slice(0, reqLang === 'ar' ? 14 : 28);

    if (reqLang === 'ar' && intlItems.length > 0) {
      intlItems = await batchTranslateNewsToArabicFallback(intlItems);
    }

    const merged =
      reqLang === 'ar'
        ? [...arItemsRaw.slice(0, 26), ...intlItems]
        : [...intlItems, ...arItemsRaw.slice(0, 12)];

    merged.sort((a, b) => {
      if (reqLang === 'ar') {
        const aHasAr = a.titleAr ? 1 : 0;
        const bHasAr = b.titleAr ? 1 : 0;
        if (aHasAr !== bHasAr) return bHasAr - aHasAr;
      }
      if (reqLang === 'fr') {
        const aHasFr = a.titleFr || a.originalLang === 'fr' ? 1 : 0;
        const bHasFr = b.titleFr || b.originalLang === 'fr' ? 1 : 0;
        if (aHasFr !== bHasFr) return bHasFr - aHasFr;
      }
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });

    const payload = {
      fetchedAt: new Date().toISOString(),
      articles: merged.slice(0, 40),
    };

    setCached(cacheKey, payload, 60_000);
    res.setHeader('Cache-Control', 'no-cache');
    res.json(payload);
  });

  app.get('/api/league-news/:leagueId', async (req, res) => {
    const leagueId = req.params.leagueId as Exclude<LeagueId, 'all'>;
    const meta = LEAGUE_META[leagueId];
    if (!meta) {
      res.status(404).json({ error: 'League not found' });
      return;
    }

    const reqLang =
      req.query.lang === 'fr' || req.query.lang === 'en' || req.query.lang === 'ar'
        ? req.query.lang
        : 'ar';

    const cacheKey = `league-news:${leagueId}:${reqLang}`;
    const cached = getCached<unknown>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const localImages = [
      '/src/assets/images/algeria_stadium_night_1797532198846.jpg',
      '/src/assets/images/algeria_zellige_football_hero_1797532198771.jpg',
      '/src/assets/images/algeria_fennec_emblem_1797533476374.jpg',
      '/src/assets/images/algeria_zellige_emblem_1797532199663.jpg',
    ];
    const fallbackImg = localImages[0];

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
    const category: Exclude<NewsArticle['category'], 'all'> = isAlgeriaLeague
      ? 'algeria'
      : isWorldLeague
      ? 'world'
      : 'europe';
    const espnCategory: 'europe' | 'world' = isWorldLeague ? 'world' : 'europe';

    const rssQuery =
      reqLang === 'fr'
        ? `${meta.nameFr} football`
        : reqLang === 'en'
        ? `${meta.name} football`
        : `${meta.nameAr} كرة القدم`;
    const rssLocale =
      reqLang === 'fr'
        ? 'hl=fr&gl=FR&ceid=FR:fr'
        : reqLang === 'en'
        ? 'hl=en&gl=GB&ceid=GB:en'
        : 'hl=ar&gl=DZ&ceid=DZ:ar';

    const [espnRaw, rssRaw] = await Promise.all([
      meta.espnSlug
        ? fetchJsonWithTimeout<EspnNewsResponse>(
            `https://site.api.espn.com/apis/site/v2/sports/soccer/${encodeURIComponent(meta.espnSlug)}/news?limit=10`,
            4500
          )
            .then((json) =>
              parseEspnNews(
                espnCategory,
                meta.name,
                meta.nameAr,
                meta.nameFr,
                json,
                fallbackImg
              )
            )
            .catch(() => [] as NewsArticle[])
        : Promise.resolve([] as NewsArticle[]),
      fetchTextWithTimeout(
        `https://news.google.com/rss/search?q=${encodeURIComponent(rssQuery)}&${rssLocale}`,
        4500
      )
        .then((xml) =>
          parseGoogleNewsRss(
            xml,
            category,
            meta.name,
            meta.nameAr,
            meta.nameFr,
            localImages,
            10
          ).map((item) =>
            reqLang === 'ar'
              ? item
              : {
                  ...item,
                  titleAr: undefined,
                  summaryAr: undefined,
                  bodyAr: undefined,
                  titleFr: reqLang === 'fr' ? item.title : undefined,
                  summaryFr: reqLang === 'fr' ? item.summary : undefined,
                  bodyFr: reqLang === 'fr' ? item.body : undefined,
                  originalLang: reqLang,
                }
          )
        )
        .catch(() => [] as NewsArticle[]),
    ]);

    let espnArticles = espnRaw;
    const ai = getGeminiClient();
    if (ai && reqLang === 'ar' && espnArticles.length > 0 && rssRaw.length < 4) {
      espnArticles = await batchTranslateEspnToArabic(ai, espnArticles.slice(0, 6));
    }
    if (reqLang === 'ar' && espnArticles.length > 0) {
      espnArticles = await batchTranslateNewsToArabicFallback(espnArticles);
    }

    const seenKeys = new Set<string>();
    const combinedRaw =
      reqLang === 'ar' ? [...rssRaw, ...espnArticles] : [...espnArticles, ...rssRaw];
    const combined = combinedRaw.filter((item) => {
      const key = (item.titleAr || item.title).trim().toLowerCase().slice(0, 48);
      if (seenKeys.has(item.id) || (key && seenKeys.has(key))) return false;
      seenKeys.add(item.id);
      if (key) seenKeys.add(key);
      return true;
    });

    const finalArticles = combined;

    finalArticles.sort((a, b) => {
      if (reqLang === 'ar') {
        const aHasAr = a.titleAr ? 1 : 0;
        const bHasAr = b.titleAr ? 1 : 0;
        if (aHasAr !== bHasAr) return bHasAr - aHasAr;
      }
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });

    const payload = {
      leagueId,
      leagueName: meta.name,
      leagueNameAr: meta.nameAr,
      fetchedAt: new Date().toISOString(),
      articles: finalArticles.slice(0, 16),
    };

    setCached(cacheKey, payload, 180_000);
    res.setHeader('Cache-Control', 'no-cache');
    res.json(payload);
  });

  app.get('/api/highlights', async (req, res) => {
    const channelFilter =
      typeof req.query.channel === 'string' ? req.query.channel.trim().toLowerCase().slice(0, 24) : 'all';
    const rawQuery =
      typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase().slice(0, 80) : '';

    const CHANNELS: Array<{
      key: string;
      channelId: string;
      channelName: string;
      leagueLabelAr: string;
      leagueLabelEn: string;
      leagueId: string;
    }> = [
      {
        key: 'bein',
        channelId: 'UCJUCcJUeh0Cz2xyKwkw5Q1w',
        channelName: 'beIN SPORTS',
        leagueLabelAr: 'ملخصات عربية · beIN SPORTS',
        leagueLabelEn: 'beIN SPORTS Highlights',
        leagueId: 'all',
      },
      {
        key: 'uefa',
        channelId: 'UCyGa1YEx9ST66rYrJTGIKOw',
        channelName: 'UEFA',
        leagueLabelAr: 'أبطال أوروبا · UEFA',
        leagueLabelEn: 'UEFA Competitions',
        leagueId: 'uefa.champions',
      },
      {
        key: 'eng.1',
        channelId: 'UCG5qGWdu8nIRZqJ_GgDwQ-w',
        channelName: 'Premier League',
        leagueLabelAr: 'الدوري الإنجليزي الممتاز',
        leagueLabelEn: 'Premier League',
        leagueId: 'eng.1',
      },
      {
        key: 'esp.1',
        channelId: 'UCTv-XvfzLX3i4IGWAm4sbmA',
        channelName: 'LALIGA',
        leagueLabelAr: 'الدوري الإسباني',
        leagueLabelEn: 'La Liga',
        leagueId: 'esp.1',
      },
      {
        key: 'ita.1',
        channelId: 'UCBJeMCIeLQos7wacox4hmLQ',
        channelName: 'Serie A',
        leagueLabelAr: 'الدوري الإيطالي',
        leagueLabelEn: 'Serie A',
        leagueId: 'ita.1',
      },
      {
        key: 'ger.1',
        channelId: 'UC6UL29enLNe4mqwTfAyeNuw',
        channelName: 'Bundesliga',
        leagueLabelAr: 'الدوري الألماني',
        leagueLabelEn: 'Bundesliga',
        leagueId: 'ger.1',
      },
      {
        key: 'fra.1',
        channelId: 'UCQsH5XtIc9hONE1BQjucM0g',
        channelName: 'Ligue 1',
        leagueLabelAr: 'الدوري الفرنسي',
        leagueLabelEn: 'Ligue 1',
        leagueId: 'fra.1',
      },
      {
        key: 'caf',
        channelId: 'UCxHhmPOEt4Gv5yRnCJCv2IQ',
        channelName: 'CAF TV',
        leagueLabelAr: 'الكرة الأفريقية · CAF',
        leagueLabelEn: 'CAF Competitions',
        leagueId: 'caf.champions',
      },
    ];

    interface HighlightVideo {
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

    const decodeXml = (str: string) =>
      str
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&#(\d+);/g, (_m, dec) => {
          const n = Number.parseInt(dec, 10);
          return Number.isFinite(n) ? String.fromCodePoint(n) : '';
        })
        .trim();

    const GOAL_RE = /(ملخص|أهداف|هدف|اهداف|highlights?|goals?|résumé|buts|every goal|full match)/i;

    let allVideos = getCached<HighlightVideo[]>('highlights:all');
    if (!allVideos) {
      const lists = await Promise.all(
        CHANNELS.map(async (ch) => {
          try {
            const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(ch.channelId)}`;
            const xml = await fetchTextWithTimeout(url, 5000);
            const entries = xml.match(/<entry>[\s\S]*?<\/entry>/gi) || [];
            const out: HighlightVideo[] = [];
            for (const entry of entries.slice(0, 12)) {
              const idMatch = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/i);
              const titleMatch = entry.match(/<title>([^<]+)<\/title>/i);
              const pubMatch = entry.match(/<published>([^<]+)<\/published>/i);
              const ytId = idMatch?.[1]?.trim() || '';
              if (!/^[a-zA-Z0-9_-]{11}$/.test(ytId)) continue;
              const title = decodeXml(titleMatch?.[1] || '');
              if (!title || title.length < 4) continue;
              // Skip obvious emoji-only / shorts noise unless it's clearly a goal/highlight
              const isGoalOrHighlight = GOAL_RE.test(title);
              const publishedAt = pubMatch?.[1]?.trim() || new Date().toISOString();
              out.push({
                id: `yt-${ytId}`,
                channelKey: ch.key,
                channelName: ch.channelName,
                leagueId: ch.leagueId,
                competitionAr: ch.leagueLabelAr,
                competitionEn: ch.leagueLabelEn,
                title,
                youtubeId: ytId,
                publishedAt,
                thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
                isGoalOrHighlight,
              });
            }
            return out;
          } catch {
            return [] as HighlightVideo[];
          }
        })
      );

      const seen = new Set<string>();
      allVideos = lists
        .flat()
        .filter((v) => {
          if (seen.has(v.youtubeId)) return false;
          seen.add(v.youtubeId);
          return true;
        })
        .sort((a, b) => {
          if (a.isGoalOrHighlight !== b.isGoalOrHighlight) {
            return a.isGoalOrHighlight ? -1 : 1;
          }
          return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
        });

      setCached('highlights:all', allVideos, 300_000);
    }

    let filtered = allVideos;
    if (channelFilter && channelFilter !== 'all') {
      filtered = filtered.filter((v) => v.channelKey === channelFilter || v.leagueId === channelFilter);
    }
    if (rawQuery) {
      const tokens = rawQuery
        .split(/[|,،\s]+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 3)
        .slice(0, 6);
      if (tokens.length > 0) {
        filtered = filtered.filter((v) => {
          const hay = v.title.toLowerCase();
          return tokens.some((tok) => hay.includes(tok));
        });
      }
    }

    res.setHeader('Cache-Control', 'no-cache');
    res.json({
      fetchedAt: new Date().toISOString(),
      videos: filtered.slice(0, 42),
    });
  });

  app.get('/api/match-goals', async (req, res) => {
    const home = typeof req.query.home === 'string' ? req.query.home.trim().slice(0, 60) : '';
    const away = typeof req.query.away === 'string' ? req.query.away.trim().slice(0, 60) : '';
    const homeAr = typeof req.query.homeAr === 'string' ? req.query.homeAr.trim().slice(0, 60) : home;
    const awayAr = typeof req.query.awayAr === 'string' ? req.query.awayAr.trim().slice(0, 60) : away;
    const rawDate = typeof req.query.date === 'string' ? req.query.date.trim() : '';
    const yearMatch = rawDate.match(/^(\d{4})-\d{2}-\d{2}$/);
    const year = yearMatch ? yearMatch[1] : String(new Date().getFullYear());
    const reqLang =
      req.query.lang === 'fr' || req.query.lang === 'en' || req.query.lang === 'ar'
        ? req.query.lang
        : 'ar';

    if (!home || !away) {
      res.status(400).json({ error: 'Missing home or away team' });
      return;
    }

    const cacheKey = hashCacheKey(
      'match-goals',
      `${home.toLowerCase()}|${away.toLowerCase()}|${year}|${reqLang}`
    );
    interface MatchGoalVideo {
      id: string;
      youtubeId: string;
      dailymotionId?: string;
      videoKind: 'youtube' | 'dailymotion';
      title: string;
      channelName: string;
      duration: string;
      publishedLabel: string;
      thumbnailUrl: string;
      isOfficial: boolean;
      embedVerified?: boolean;
      score: number;
    }

    const cached = getCached<{ fetchedAt: string; videos: MatchGoalVideo[] }>(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'no-cache');
      res.json(cached);
      return;
    }

    const NOISE_RE =
      /(efootball|epes|pes\s*2\d|fifa\s*2\d|fc\s*2[3-9]|محاكاة|simulation|gameplay|career\s*mode|ps5|ps4|xbox|android|iphone|توقعات|تحليل ما قبل|قبل المباراة|live\s*stream)/i;
    const OFFICIAL_RE =
      /(bein\s*sports|laliga|premier\s*league|serie\s*a|bundesliga|ligue\s*1|uefa|caf\s*tv|ssc|alkass|dazn|espn|sky\s*sports|cbs\s*sports|tnt\s*sports|nbc\s*sports|sport\s*klub|premier\s*sports|entv|shahid|mbc|canal\+|rmc|saudi\s*pro|l'équipe|lequipe)/i;
    const HIGHLIGHT_RE =
      /(ملخص|أهداف|هدف|اهداف|highlights?|goals?|resumen|résumé|buts|extended|pregled)/i;
    const RECENT_RE = /(ثان|دقيق|ساع|اليوم|أمس|يوم|أيام|min|hour|day|today|yesterday)/i;

    const parseDurationSecs = (dur: string): number => {
      const parts = dur.split(':').map((p) => Number.parseInt(p, 10));
      if (parts.some((n) => !Number.isFinite(n))) return 0;
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      return 0;
    };

    const formatSecs = (s: number): string => {
      if (!Number.isFinite(s) || s <= 0) return '';
      const m = Math.floor(s / 60);
      const sec = s % 60;
      return `${m}:${String(sec).padStart(2, '0')}`;
    };

    const GENERIC_TOKENS = new Set([
      'the', 'club', 'fc', 'cf', 'sc', 'ac', 'as', 'us', 'js', 'cr', 'mc', 'rc', 'es', 'cs', 'ud', 'cd', 'de', 'el', 'al',
      'real', 'city', 'united', 'sporting', 'athletic', 'olympic', 'olympique', 'racing', 'dynamo', 'inter', 'saint', 'san', 'alger', 'الجزائر', 'ريال',
      'نادي', 'فريق', 'شباب', 'وفاق', 'مولودية', 'اتحاد', 'شبيبة',
    ]);
    const normalizeWordList = (text: string) => {
      const all = text
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3);
      const specific = all.filter((w) => !GENERIC_TOKENS.has(w));
      return specific.length > 0 ? specific : all.filter((w) => !['the', 'club', 'fc', 'cf', 'sc', 'ac', 'as', 'us', 'نادي', 'فريق'].includes(w));
    };

    const homeTokens = Array.from(new Set([...normalizeWordList(home), ...normalizeWordList(homeAr)]));
    const awayTokens = Array.from(new Set([...normalizeWordList(away), ...normalizeWordList(awayAr)]));
    const titleMatchesTokens = (rawTitle: string, tokens: string[]): boolean => {
      if (tokens.length === 0) return true;
      const words = rawTitle
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .split(/\s+/)
        .filter(Boolean);
      return tokens.some((tok) =>
        words.some(
          (w) =>
            w === tok ||
            (w.length === tok.length + 1 && /^[وبلفك]/.test(w) && w.slice(1) === tok)
        )
      );
    };

    const searchYouTube = async (query: string, acceptLang: string): Promise<MatchGoalVideo[]> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5500);
      try {
        const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
        const r = await fetch(url, {
          signal: controller.signal,
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            'Accept-Language': acceptLang,
          },
        });
        if (!r.ok) return [];
        const html = await r.text();
        const match = html.match(/var ytInitialData = (\{.+?\});<\/script>/);
        if (!match) return [];
        const data = JSON.parse(match[1]) as {
          contents?: {
            twoColumnSearchResultsRenderer?: {
              primaryContents?: {
                sectionListRenderer?: {
                  contents?: Array<{
                    itemSectionRenderer?: {
                      contents?: Array<{
                        videoRenderer?: {
                          videoId?: string;
                          title?: { runs?: Array<{ text?: string }> };
                          ownerText?: { runs?: Array<{ text?: string }> };
                          lengthText?: { simpleText?: string };
                          publishedTimeText?: { simpleText?: string };
                        };
                      }>;
                    };
                  }>;
                };
              };
            };
          };
        };

        const sections =
          data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer
            ?.contents || [];
        const out: MatchGoalVideo[] = [];

        for (const sec of sections) {
          for (const item of sec?.itemSectionRenderer?.contents || []) {
            const v = item?.videoRenderer;
            const ytId = v?.videoId?.trim() || '';
            if (!/^[a-zA-Z0-9_-]{11}$/.test(ytId)) continue;
            const title = (v?.title?.runs || []).map((t) => t.text || '').join('').trim();
            if (!title) continue;
            if (NOISE_RE.test(title)) continue;
            const channelName = (v?.ownerText?.runs?.[0]?.text || 'YouTube').trim();
            const duration = (v?.lengthText?.simpleText || '').trim();
            if (!duration) continue;
            const secs = parseDurationSecs(duration);
            if (secs > 25 * 60 || (secs > 0 && secs < 12)) continue;
            const publishedLabel = (v?.publishedTimeText?.simpleText || '').trim();
            const hasHome = titleMatchesTokens(title, homeTokens);
            const hasAway = titleMatchesTokens(title, awayTokens);
            if (!hasHome && !hasAway) continue;

            const isOfficial = OFFICIAL_RE.test(channelName);
            const isHighlight = HIGHLIGHT_RE.test(title);
            const isRecent = RECENT_RE.test(publishedLabel);
            let score = 0;
            if (hasHome && hasAway) score += 70;
            else score -= 35;
            if (isHighlight) score += 25;
            if (isOfficial) score += 20;
            if (isRecent) score += 18;
            if (secs >= 45 && secs <= 15 * 60) score += 10;
            if (title.includes(year)) score += 8;

            out.push({
              id: `yt-${ytId}`,
              youtubeId: ytId,
              videoKind: 'youtube',
              title,
              channelName,
              duration,
              publishedLabel,
              thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
              isOfficial,
              score,
            });
          }
        }
        return out;
      } catch {
        return [];
      } finally {
        clearTimeout(timer);
      }
    };

    const verifyDailymotionEmbed = async (dmId: string): Promise<boolean> => {
      try {
        const meta = await fetchJsonWithTimeout<{ error?: { code?: string }; qualities?: Record<string, unknown> }>(
          `https://www.dailymotion.com/player/metadata/video/${dmId}`,
          2600
        );
        if (!meta || meta.error) return false;
        return Boolean(meta.qualities && Object.keys(meta.qualities).length > 0);
      } catch {
        return false;
      }
    };

    const searchDailymotion = async (): Promise<MatchGoalVideo[]> => {
      try {
        const dmQueries = [`${home} ${away}`, `${home} ${away} goals`];
        const lists = await Promise.all(
          dmQueries.map((q) =>
            fetchJsonWithTimeout<{
              list?: Array<{
                id?: string;
                title?: string;
                duration?: number;
                allow_embed?: boolean;
                thumbnail_360_url?: string;
                'owner.screenname'?: string;
                created_time?: number;
              }>;
            }>(
              `https://api.dailymotion.com/videos?search=${encodeURIComponent(q)}&channel=sport&fields=id,title,duration,allow_embed,thumbnail_360_url,owner.screenname,created_time&limit=10&sort=recent`,
              4500
            ).catch(() => ({ list: [] }))
          )
        );
        const candidates: Array<{
          dmId: string;
          title: string;
          chName: string;
          durSecs: number;
          thumb: string;
          isOfficial: boolean;
        }> = [];
        const seenDm = new Set<string>();
        for (const data of lists) {
          for (const item of data?.list || []) {
            if (item.allow_embed === false) continue;
            const dmId = item.id?.trim() || '';
            if (!/^[a-zA-Z0-9]{5,12}$/.test(dmId) || seenDm.has(dmId)) continue;
            seenDm.add(dmId);
            const title = (item.title || '').trim();
            if (!title || NOISE_RE.test(title)) continue;
            if (!titleMatchesTokens(title, homeTokens) || !titleMatchesTokens(title, awayTokens)) continue;
            const durSecs = Number(item.duration || 0);
            if (durSecs > 20 * 60 || (durSecs > 0 && durSecs < 10)) continue;
            const chName = (item['owner.screenname'] || 'Dailymotion Sport').trim();
            candidates.push({
              dmId,
              title,
              chName,
              durSecs,
              thumb:
                item.thumbnail_360_url && item.thumbnail_360_url.startsWith('https://')
                  ? item.thumbnail_360_url
                  : `https://www.dailymotion.com/thumbnail/video/${dmId}`,
              isOfficial: OFFICIAL_RE.test(chName),
            });
          }
        }
        const checked = await Promise.all(
          candidates.slice(0, 8).map(async (c) => ({ c, ok: await verifyDailymotionEmbed(c.dmId) }))
        );
        return checked
          .filter((x) => x.ok)
          .map(({ c }) => ({
            id: `dm-${c.dmId}`,
            youtubeId: '',
            dailymotionId: c.dmId,
            videoKind: 'dailymotion' as const,
            title: c.title,
            channelName: c.chName,
            duration: formatSecs(c.durSecs),
            publishedLabel: '',
            thumbnailUrl: c.thumb,
            isOfficial: c.isOfficial,
            embedVerified: true,
            score: 125 + (HIGHLIGHT_RE.test(c.title) ? 25 : 0) + (c.isOfficial ? 10 : 0),
          }));
      } catch {
        return [];
      }
    };

    const queries: Array<{ q: string; langHeader: string }> = [
      {
        q: `${home} vs ${away} highlights goals ${year}`,
        langHeader: reqLang === 'ar' ? 'ar,en;q=0.8' : 'en,fr;q=0.8',
      },
      {
        q: `${home} ${away} goals`,
        langHeader: 'en,fr;q=0.8',
      },
    ];
    if (homeAr !== home || awayAr !== away || reqLang === 'ar') {
      queries.unshift({
        q: `ملخص وأهداف مباراة ${homeAr} و ${awayAr} ${year}`,
        langHeader: 'ar,en;q=0.8',
      });
    }

    const [searchLists, dmList] = await Promise.all([
      Promise.all(queries.map((q) => searchYouTube(q.q, q.langHeader))),
      searchDailymotion(),
    ]);

    const cachedRss =
      getCached<
        Array<{
          youtubeId: string;
          title: string;
          channelName: string;
          publishedAt: string;
          thumbnailUrl: string;
        }>
      >('highlights:all') || [];
    const rssMatches: MatchGoalVideo[] = cachedRss
      .filter((v) => titleMatchesTokens(v.title, homeTokens) && titleMatchesTokens(v.title, awayTokens))
      .map((v) => ({
        id: `yt-${v.youtubeId}`,
        youtubeId: v.youtubeId,
        videoKind: 'youtube',
        title: v.title,
        channelName: v.channelName,
        duration: '',
        publishedLabel: '',
        thumbnailUrl: v.thumbnailUrl,
        isOfficial: true,
        embedVerified: false,
        score: 100,
      }));

    const seen = new Set<string>();
    const deduped = [...dmList, ...rssMatches, ...searchLists.flat()].filter((v) => {
      const key = v.videoKind === 'dailymotion' ? `dm:${v.dailymotionId}` : `yt:${v.youtubeId}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const bothTeamMatches = deduped.filter((v) => v.score >= 50);
    const combined = (bothTeamMatches.length > 0 ? bothTeamMatches : deduped).sort(
      (a, b) => b.score - a.score
    );

    const payload = {
      fetchedAt: new Date().toISOString(),
      videos: combined.slice(0, 10).map(({ score: _s, ...rest }) => rest),
    };

    setCached(cacheKey, payload, 600_000);
    res.setHeader('Cache-Control', 'no-cache');
    res.json(payload);
  });

  app.get('/api/live-streams', async (req, res) => {
    const home = typeof req.query.home === 'string' ? req.query.home.trim().slice(0, 60) : '';
    const away = typeof req.query.away === 'string' ? req.query.away.trim().slice(0, 60) : '';
    const cacheKey = hashCacheKey('live-streams', `${home.toLowerCase()}|${away.toLowerCase()}`);

    interface LiveStreamItem {
      id: string;
      youtubeId: string;
      videoKind: 'youtube';
      title: string;
      channelName: string;
      thumbnailUrl: string;
      isOfficial: boolean;
    }

    const cached = getCached<{ fetchedAt: string; streams: LiveStreamItem[] }>(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'no-cache');
      res.json(cached);
      return;
    }

    const OFFICIAL_LIVE_RE =
      /(bein\s*sports|laliga|premier\s*league|serie\s*a|bundesliga|ligue\s*1|uefa|caf\s*tv|caf|fifa|ssc|alkass|dazn|espn|sky\s*sports|cbs\s*sports|tnt\s*sports|entv|eptv|shahid|mbc|canal\+|rmc|arryadia|on\s*time|dubai\s*sports|ad\s*sports|sharjah|al\s*kass)/i;

    const queryText =
      home && away
        ? `${home} ${away} live`
        : 'beIN SPORTS CAF TV Alkass FIFA football live';

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const streams: LiveStreamItem[] = [];
    try {
      const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(queryText)}&sp=EgJAAQ%3D%3D`;
      const r = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'ar,en;q=0.8',
        },
      });
      if (r.ok) {
        const html = await r.text();
        const m = html.match(/var ytInitialData = (\{.+?\});<\/script>/);
        if (m) {
          const data = JSON.parse(m[1]) as {
            contents?: {
              twoColumnSearchResultsRenderer?: {
                primaryContents?: {
                  sectionListRenderer?: {
                    contents?: Array<{
                      itemSectionRenderer?: {
                        contents?: Array<{
                          videoRenderer?: {
                            videoId?: string;
                            title?: { runs?: Array<{ text?: string }> };
                            ownerText?: { runs?: Array<{ text?: string }> };
                            badges?: Array<unknown>;
                          };
                        }>;
                      };
                    }>;
                  };
                };
              };
            };
          };
          const sections =
            data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer
              ?.contents || [];
          const seen = new Set<string>();
          for (const sec of sections) {
            for (const item of sec?.itemSectionRenderer?.contents || []) {
              const v = item?.videoRenderer;
              const ytId = v?.videoId?.trim() || '';
              if (!/^[a-zA-Z0-9_-]{11}$/.test(ytId) || seen.has(ytId)) continue;
              const isLive = (v?.badges || []).some((b) => /LIVE|مباشر/i.test(JSON.stringify(b)));
              if (!isLive) continue;
              const channelName = (v?.ownerText?.runs?.[0]?.text || '').trim();
              const title = (v?.title?.runs || []).map((t) => t.text || '').join('').trim();
              if (!title || !channelName) continue;
              if (!OFFICIAL_LIVE_RE.test(channelName)) continue;
              seen.add(ytId);
              streams.push({
                id: `live-yt-${ytId}`,
                youtubeId: ytId,
                videoKind: 'youtube',
                title,
                channelName,
                thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
                isOfficial: true,
              });
              if (streams.length >= 8) break;
            }
            if (streams.length >= 8) break;
          }
        }
      }
    } catch {
      // return empty safely
    } finally {
      clearTimeout(timer);
    }

    const payload = {
      fetchedAt: new Date().toISOString(),
      streams,
    };
    setCached(cacheKey, payload, 90_000);
    res.setHeader('Cache-Control', 'no-cache');
    res.json(payload);
  });

  app.post('/api/news/translate', aiRateLimiter, async (req, res) => {
    const body = (req.body || {}) as {
      title?: unknown;
      summary?: unknown;
      body?: unknown;
      targetLang?: unknown;
    };

    const targetLang =
      body.targetLang === 'ar' || body.targetLang === 'fr' || body.targetLang === 'en'
        ? body.targetLang
        : null;
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 240) : '';
    const summary = typeof body.summary === 'string' ? body.summary.trim().slice(0, 1200) : '';
    const articleBody = typeof body.body === 'string' ? body.body.trim().slice(0, 4000) : '';

    if (!targetLang || !title) {
      res.status(400).json({ error: 'Missing required title or targetLang (ar, fr, en)' });
      return;
    }

    const cacheKey = hashCacheKey('translate', `${targetLang}:${title}:${summary}`);
    const cached = getCached<{ title: string; summary: string; body: string }>(cacheKey);
    if (cached) {
      res.json({ ...cached, targetLang, cached: true });
      return;
    }

    const translateViaFallback = async () => {
      const [trTitle, trSummary, trBody] = await Promise.all([
        translateTextViaGoogle(title, targetLang),
        summary && summary !== title
          ? translateTextViaGoogle(summary, targetLang)
          : Promise.resolve(''),
        articleBody && articleBody !== summary && articleBody !== title
          ? translateTextViaGoogle(articleBody, targetLang)
          : Promise.resolve(''),
      ]);
      if (!trTitle) return null;
      return {
        title: trTitle,
        summary: trSummary || trTitle,
        body: trBody || trSummary || trTitle,
      };
    };

    const ai = getGeminiClient();
    if (ai) {
      try {
        const translated = await translateNewsWithGemini(
          ai,
          {
            title,
            summary: summary || title,
            body: articleBody || summary || title,
          },
          targetLang
        );
        setCached(cacheKey, translated, 1_800_000);
        res.json({ ...translated, targetLang });
        return;
      } catch {
        // Fall through to free translation fallback below
      }
    }

    const fallbackTranslated = await translateViaFallback();
    if (fallbackTranslated) {
      setCached(cacheKey, fallbackTranslated, 1_800_000);
      res.json({ ...fallbackTranslated, targetLang });
      return;
    }

    res.status(502).json({ error: 'Unable to translate article right now' });
  });

  app.post('/api/predictions', aiRateLimiter, async (req, res) => {
    const body = (req.body || {}) as {
      matchId?: unknown;
      homeTeam?: unknown;
      awayTeam?: unknown;
      leagueName?: unknown;
      venue?: unknown;
      status?: unknown;
      scoreLine?: unknown;
      lang?: unknown;
    };

    const matchId = typeof body.matchId === 'string' ? body.matchId.trim().slice(0, 128) : '';
    const homeTeam = typeof body.homeTeam === 'string' ? body.homeTeam.trim().slice(0, 80) : '';
    const awayTeam = typeof body.awayTeam === 'string' ? body.awayTeam.trim().slice(0, 80) : '';
    const leagueName =
      typeof body.leagueName === 'string' ? body.leagueName.trim().slice(0, 100) : '';
    const venue = typeof body.venue === 'string' ? body.venue.trim().slice(0, 100) : '';
    const status =
      body.status === 'live' || body.status === 'finished' || body.status === 'postponed'
        ? body.status
        : 'scheduled';
    const scoreLine =
      typeof body.scoreLine === 'string' ? body.scoreLine.trim().slice(0, 20) : '';
    const lang: 'ar' | 'fr' | 'en' =
      body.lang === 'fr' || body.lang === 'en' ? body.lang : 'ar';

    if (!homeTeam || !awayTeam) {
      res.status(400).json({ error: 'Missing homeTeam or awayTeam' });
      return;
    }

    const cacheKey = hashCacheKey(
      'prediction',
      `${lang}:${matchId || `${homeTeam}-vs-${awayTeam}`}:${scoreLine}`
    );
    const cached = getCached<unknown>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI predictions require GEMINI_API_KEY configured in Settings > Secrets.',
        code: 'GEMINI_KEY_MISSING',
      });
      return;
    }

    const targetLangName = LANG_LABEL_MAP[lang];
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `You are an expert football tactical analyst specializing in Algerian Ligue 1, Arab leagues (Tunisia, Morocco, Qatar, Saudi Arabia), African football, and European competitions. Produce a realistic, balanced pre-match or live match prediction in ${targetLangName}. Ensure homeWinPct + drawPct + awayWinPct equals 100.`,
        input: JSON.stringify({
          homeTeam,
          awayTeam,
          leagueName,
          venue,
          status,
          currentScore: scoreLine || null,
          responseLanguage: targetLangName,
        }),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              homeWinPct: { type: 'integer' },
              drawPct: { type: 'integer' },
              awayWinPct: { type: 'integer' },
              predictedScore: { type: 'string' },
              confidencePct: { type: 'integer' },
              recommendedPick: { type: 'string' },
              bothTeamsToScore: { type: 'boolean' },
              over25Goals: { type: 'boolean' },
              reasoning: { type: 'string' },
              keyPlayers: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: [
              'homeWinPct',
              'drawPct',
              'awayWinPct',
              'predictedScore',
              'confidencePct',
              'recommendedPick',
              'bothTeamsToScore',
              'over25Goals',
              'reasoning',
              'keyPlayers',
            ],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
        homeWinPct?: number;
        drawPct?: number;
        awayWinPct?: number;
        predictedScore?: string;
        confidencePct?: number;
        recommendedPick?: string;
        bothTeamsToScore?: boolean;
        over25Goals?: boolean;
        reasoning?: string;
        keyPlayers?: string[];
      };

      const h = Math.max(0, Math.min(100, Number(parsed.homeWinPct ?? 40)));
      const d = Math.max(0, Math.min(100, Number(parsed.drawPct ?? 30)));
      const a = Math.max(0, Math.min(100, Number(parsed.awayWinPct ?? 30)));
      const total = h + d + a || 100;
      const homeWinPct = Math.round((h / total) * 100);
      const drawPct = Math.round((d / total) * 100);
      const awayWinPct = Math.max(0, 100 - homeWinPct - drawPct);

      const payload = {
        matchId: matchId || `${homeTeam}-vs-${awayTeam}`,
        homeWinPct,
        drawPct,
        awayWinPct,
        predictedScore: parsed.predictedScore || '2 - 1',
        confidencePct: Math.max(30, Math.min(95, Number(parsed.confidencePct ?? 68))),
        recommendedPick: parsed.recommendedPick || homeTeam,
        bothTeamsToScore: Boolean(parsed.bothTeamsToScore),
        over25Goals: Boolean(parsed.over25Goals),
        reasoning: parsed.reasoning || '',
        keyPlayers: Array.isArray(parsed.keyPlayers) ? parsed.keyPlayers.slice(0, 4) : [],
        lang,
        generatedAt: new Date().toISOString(),
      };

      setCached(cacheKey, payload, 600_000);
      res.json(payload);
    } catch (err) {
      const rawStatus = (err as { status?: unknown })?.status;
      const statusCode =
        typeof rawStatus === 'number' && rawStatus >= 400 && rawStatus < 600 ? rawStatus : 502;
      res.status(statusCode).json({ error: 'Unable to generate prediction right now' });
    }
  });

  app.get('/api/entity-info', async (req, res) => {
    const rawName = typeof req.query.name === 'string' ? req.query.name.trim().slice(0, 80) : '';
    const rawNameAr = typeof req.query.nameAr === 'string' ? req.query.nameAr.trim().slice(0, 80) : '';
    const rawKind = typeof req.query.kind === 'string' ? req.query.kind.trim().toLowerCase() : 'player';
    const kind = rawKind === 'club' || rawKind === 'coach' ? rawKind : 'player';
    const prefLang = req.query.lang === 'en' ? 'en' : req.query.lang === 'fr' ? 'fr' : 'ar';

    if (!rawName && !rawNameAr) {
      res.status(400).json({ error: 'Missing entity name' });
      return;
    }

    const cacheKey = `entity_info_v1:${kind}:${prefLang}:${rawName.toLowerCase()}:${rawNameAr}`;
    const cached = getCached<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const fetchWikiSummary = async (langCode: 'ar' | 'fr' | 'en', queryText: string) => {
      if (!queryText) return null;
      const suffix = kind === 'club' ? (langCode === 'ar' ? ' نادي' : ' football club') : '';
      const searchUrl = `https://${langCode}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        queryText + suffix
      )}&srlimit=1&format=json&origin=*`;
      const sCtrl = new AbortController();
      const sTimer = setTimeout(() => sCtrl.abort(), 5000);
      try {
        const sRes = await fetch(searchUrl, {
          headers: { 'User-Agent': 'AlgeriaSportsApp/2.0 (sports scoreboard)' },
          signal: sCtrl.signal,
        });
        clearTimeout(sTimer);
        if (!sRes.ok) return null;
        const sData = (await sRes.json()) as {
          query?: { search?: Array<{ title?: string }> };
        };
        const title = sData.query?.search?.[0]?.title;
        if (!title) return null;

        const sumUrl = `https://${langCode}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
          title.replace(/ /g, '_')
        )}`;
        const pCtrl = new AbortController();
        const pTimer = setTimeout(() => pCtrl.abort(), 5000);
        const pRes = await fetch(sumUrl, {
          headers: { 'User-Agent': 'AlgeriaSportsApp/2.0 (sports scoreboard)' },
          signal: pCtrl.signal,
        });
        clearTimeout(pTimer);
        if (!pRes.ok) return null;
        const summary = (await pRes.json()) as {
          title?: string;
          description?: string;
          extract?: string;
          type?: string;
          thumbnail?: { source?: string };
          originalimage?: { source?: string };
          content_urls?: { desktop?: { page?: string } };
        };
        if (summary.type === 'disambiguation' || !summary.extract) return null;
        const thumb = summary.thumbnail?.source || summary.originalimage?.source || '';
        const safeThumb = /^https:\/\//.test(thumb) ? thumb : '';
        const pageUrl = summary.content_urls?.desktop?.page || '';
        const safePageUrl = /^https:\/\//.test(pageUrl) ? pageUrl : '';

        let enTitle = langCode === 'en' ? (summary.title || title) : '';
        if (!enTitle && (langCode === 'ar' || langCode === 'fr')) {
          try {
            const llCtrl = new AbortController();
            const llTimer = setTimeout(() => llCtrl.abort(), 2500);
            const llUrl = `https://${langCode}.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
              summary.title || title
            )}&prop=langlinks&lllang=en&format=json&origin=*`;
            const llRes = await fetch(llUrl, {
              headers: { 'User-Agent': 'AlgeriaSportsApp/2.0 (sports scoreboard)' },
              signal: llCtrl.signal,
            });
            clearTimeout(llTimer);
            if (llRes.ok) {
              const llJson = (await llRes.json()) as {
                query?: { pages?: Record<string, { langlinks?: Array<{ '*': string }> }> };
              };
              const pages = Object.values(llJson.query?.pages || {});
              const foundEn = pages[0]?.langlinks?.[0]?.['*'];
              if (foundEn) enTitle = foundEn.replace(/\s*\([^)]*\)\s*$/, '').trim();
            }
          } catch {
            // ignore langlink lookup failure
          }
        }

        return {
          title: summary.title || title,
          enTitle: enTitle || '',
          description: (summary.description || '').slice(0, 140),
          extract: (summary.extract || '').slice(0, 620),
          imageUrl: safeThumb,
          sourceUrl: safePageUrl,
          lang: langCode,
        };
      } catch {
        clearTimeout(sTimer);
        return null;
      }
    };

    try {
      let info = null as Awaited<ReturnType<typeof fetchWikiSummary>>;
      if (prefLang === 'ar') {
        info =
          (rawNameAr ? await fetchWikiSummary('ar', rawNameAr) : null) ||
          (rawName ? await fetchWikiSummary('ar', rawName) : null) ||
          (rawName ? await fetchWikiSummary('en', rawName) : null);
      } else if (prefLang === 'fr') {
        info =
          (rawName ? await fetchWikiSummary('fr', rawName) : null) ||
          (rawName ? await fetchWikiSummary('en', rawName) : null);
      } else {
        info =
          (rawName ? await fetchWikiSummary('en', rawName) : null) ||
          (rawNameAr ? await fetchWikiSummary('ar', rawNameAr) : null);
      }

      const payload = {
        found: Boolean(info),
        info: info || null,
      };
      setCached(cacheKey, payload, 12 * 3600_000);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.json(payload);
    } catch {
      res.json({ found: false, info: null });
    }
  });

  app.get('/api/entity-stats', async (req, res) => {
    const rawKind = typeof req.query.kind === 'string' ? req.query.kind.trim().toLowerCase() : 'club';
    const kind: 'club' | 'player' | 'coach' =
      rawKind === 'player' ? 'player' : rawKind === 'coach' ? 'coach' : 'club';
    const rawName = typeof req.query.name === 'string' ? req.query.name.trim().slice(0, 80) : '';
    const rawNameAr = typeof req.query.nameAr === 'string' ? req.query.nameAr.trim().slice(0, 80) : '';
    const rawAlt = typeof req.query.altName === 'string' ? req.query.altName.trim().slice(0, 80) : '';
    const rawClub = typeof req.query.club === 'string' ? req.query.club.trim().slice(0, 80) : '';
    const reqLeagueId = typeof req.query.leagueId === 'string' ? req.query.leagueId.trim() : '';

    const candidatesRaw = [rawName, rawNameAr, rawAlt]
      .map((s) => s.replace(/\s*\([^)]*\)\s*$/, '').trim())
      .filter((s) => s.length >= 2);
    const candidates = Array.from(new Set(candidatesRaw.map((s) => normalizeSearchText(s)).filter(Boolean)));

    if (candidates.length === 0 && !rawClub) {
      res.status(400).json({ error: 'Missing entity name' });
      return;
    }

    const cacheKey = hashCacheKey(
      'entity-stats',
      `${kind}:${reqLeagueId}:${candidates.join('|')}:${normalizeSearchText(rawClub)}`
    );
    const cached = getCached<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=180');
      res.json(cached);
      return;
    }

    const baseLeagues: Array<Exclude<LeagueId, 'all'>> = [
      'dz.1',
      'uefa.champions',
      'eng.1',
      'esp.1',
      'ita.1',
      'ger.1',
      'fra.1',
      'sau.1',
      'egy.1',
      'tun.1',
      'mar.1',
      'qat.1',
    ];
    const leagueOrder: Array<Exclude<LeagueId, 'all'>> = [];
    if (reqLeagueId && reqLeagueId !== 'all' && LEAGUE_META[reqLeagueId as Exclude<LeagueId, 'all'>]) {
      leagueOrder.push(reqLeagueId as Exclude<LeagueId, 'all'>);
    }
    for (const id of baseLeagues) {
      if (!leagueOrder.includes(id)) leagueOrder.push(id);
    }

    const loadStandingsRows = async (lid: Exclude<LeagueId, 'all'>): Promise<StandingRow[]> => {
      const ck = `standings:${lid}`;
      const hit = getCached<{ rows?: StandingRow[] }>(ck);
      if (hit?.rows && hit.rows.length > 0) return hit.rows;
      if (lid === 'dz.1' || lid === 'algeria.nt') {
        const rows = buildLigue1StandingsFallback();
        setCached(ck, { leagueId: lid, leagueName: LEAGUE_META[lid].name, leagueNameAr: LEAGUE_META[lid].nameAr, season: '2026 / 2027', rows, source: 'schedule' }, 300_000);
        return rows;
      }
      if (lid === 'dz.2' || lid === 'tun.1' || lid === 'mar.1' || lid === 'qat.1') {
        const rows = buildArabLeagueStandings(lid);
        setCached(ck, { leagueId: lid, leagueName: LEAGUE_META[lid].name, leagueNameAr: LEAGUE_META[lid].nameAr, season: '2026 / 2027', rows, source: 'schedule' }, 300_000);
        return rows;
      }
      try {
        const rows = await fetchEspnStandings(lid);
        const finalRows = rows.length > 0 ? rows : lid === 'sau.1' ? buildArabLeagueStandings('sau.1') : [];
        setCached(ck, { leagueId: lid, leagueName: LEAGUE_META[lid].name, leagueNameAr: LEAGUE_META[lid].nameAr, season: '2026 / 2027', rows: finalRows, source: rows.length > 0 ? 'live' : 'schedule' }, 300_000);
        return finalRows;
      } catch {
        return lid === 'sau.1' ? buildArabLeagueStandings('sau.1') : [];
      }
    };

    const loadScorersRows = async (lid: Exclude<LeagueId, 'all'>): Promise<TopScorerRow[]> => {
      const ck = `scorers:${lid}`;
      const hit = getCached<{ rows?: TopScorerRow[] }>(ck);
      if (hit?.rows && hit.rows.length > 0) return hit.rows;
      if (lid === 'dz.1' || lid === 'algeria.nt') {
        const rows = buildLigue1ScorersData();
        setCached(ck, { leagueId: lid, leagueName: LEAGUE_META[lid].name, leagueNameAr: LEAGUE_META[lid].nameAr, season: '2026 / 2027', rows, source: 'schedule' }, 300_000);
        return rows;
      }
      if (lid === 'dz.2' || lid === 'tun.1' || lid === 'mar.1' || lid === 'qat.1') {
        const rows = buildArabLeagueScorers(lid);
        setCached(ck, { leagueId: lid, leagueName: LEAGUE_META[lid].name, leagueNameAr: LEAGUE_META[lid].nameAr, season: '2026 / 2027', rows, source: 'schedule' }, 300_000);
        return rows;
      }
      const meta = LEAGUE_META[lid];
      if (!meta?.espnSlug) return [];
      try {
        const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${encodeURIComponent(meta.espnSlug)}/statistics`;
        const json = await fetchJsonWithTimeout<EspnStatisticsResponse>(url, 4000);
        const rows = parseEspnScorers(json);
        const finalRows = rows.length > 0 ? rows : lid === 'sau.1' ? buildArabLeagueScorers('sau.1') : [];
        setCached(ck, { leagueId: lid, leagueName: meta.name, leagueNameAr: meta.nameAr, season: '2026 / 2027', rows: finalRows, source: rows.length > 0 ? 'live' : 'schedule' }, 300_000);
        return finalRows;
      } catch {
        return lid === 'sau.1' ? buildArabLeagueScorers('sau.1') : [];
      }
    };

    const matchesCandidate = (hayRaw: string, qList: string[]): boolean => {
      const hay = normalizeSearchText(hayRaw);
      if (!hay) return false;
      return qList.some((q) => {
        if (!q || q.length < 2) return false;
        if (hay === q) return true;
        if (hay.includes(q)) return true;
        const toks = q.split(' ').filter((t) => t.length >= 3);
        if (toks.length >= 2 && toks.every((t) => hay.includes(t))) return true;
        // Handle single-word surname lookup like "mbappe", "haaland", "mahrez", "salah"
        if (toks.length === 1 && toks[0].length >= 4 && hay.split(' ').some((w) => w === toks[0])) return true;
        return false;
      });
    };

    try {
      const clubTargetNorm = normalizeSearchText(rawClub);
      const clubQueries = clubTargetNorm ? [clubTargetNorm] : candidates;

      if (kind === 'club' || kind === 'coach') {
        let matchedLeagueId: Exclude<LeagueId, 'all'> | null = null;
        let matchedStanding: StandingRow | null = null;
        let totalTeams = 0;

        // Parallel scan in compact batches so first request stays fast
        const standingsResults = await Promise.all(
          leagueOrder.map(async (lid) => ({ lid, rows: await loadStandingsRows(lid) }))
        );

        for (const { lid, rows } of standingsResults) {
          const hit = rows.find((r) => {
            const nameHay = `${r.teamName} ${r.teamNameAr}`;
            return matchesCandidate(nameHay, clubQueries) ||
              clubQueries.some((q) => q.length >= 2 && q.length <= 5 && normalizeSearchText(r.shortName) === q);
          });
          if (hit) {
            matchedLeagueId = lid;
            matchedStanding = hit;
            totalTeams = rows.length;
            break;
          }
        }

        let clubScorers: TopScorerRow[] = [];
        let topLeagueScorers: TopScorerRow[] = [];
        if (matchedLeagueId && matchedStanding) {
          const scorers = await loadScorersRows(matchedLeagueId);
          topLeagueScorers = scorers.slice(0, 5);
          const teamQ = [
            normalizeSearchText(matchedStanding.teamName),
            normalizeSearchText(matchedStanding.teamNameAr),
          ].filter(Boolean);
          clubScorers = scorers
            .filter((s) => matchesCandidate(`${s.teamName} ${s.teamNameAr}`, teamQ))
            .slice(0, 6);
        }

        const meta = matchedLeagueId ? LEAGUE_META[matchedLeagueId] : null;
        const payload = {
          found: Boolean(matchedStanding),
          leagueId: matchedLeagueId,
          leagueName: meta?.name || null,
          leagueNameAr: meta?.nameAr || null,
          totalTeams,
          standing: matchedStanding,
          clubScorers,
          topLeagueScorers,
        };
        setCached(cacheKey, payload, 180_000);
        res.setHeader('Cache-Control', 'public, max-age=180');
        res.json(payload);
        return;
      }

      // kind === 'player'
      const scorerResults = await Promise.all(
        leagueOrder.map(async (lid) => ({ lid, rows: await loadScorersRows(lid) }))
      );

      const playerEntries: Array<{
        leagueId: Exclude<LeagueId, 'all'>;
        leagueName: string;
        leagueNameAr: string;
        scorer: TopScorerRow;
      }> = [];

      for (const { lid, rows } of scorerResults) {
        const hit = rows.find((s) => matchesCandidate(s.playerName, candidates));
        if (hit) {
          playerEntries.push({
            leagueId: lid,
            leagueName: LEAGUE_META[lid].name,
            leagueNameAr: LEAGUE_META[lid].nameAr,
            scorer: hit,
          });
        }
      }

      const primary = playerEntries[0] || null;
      let clubStanding: StandingRow | null = null;
      let clubLeagueId: Exclude<LeagueId, 'all'> | null = null;
      let clubTotalTeams = 0;

      if (primary || clubTargetNorm) {
        const searchLeagueId = primary?.leagueId || (leagueOrder[0] as Exclude<LeagueId, 'all'>);
        const searchTeamQueries = [
          primary ? normalizeSearchText(primary.scorer.teamName) : '',
          primary ? normalizeSearchText(primary.scorer.teamNameAr) : '',
          clubTargetNorm,
        ].filter(Boolean);

        const standRows = await loadStandingsRows(searchLeagueId);
        const hitSt = standRows.find((r) => matchesCandidate(`${r.teamName} ${r.teamNameAr}`, searchTeamQueries));
        if (hitSt) {
          clubStanding = hitSt;
          clubLeagueId = searchLeagueId;
          clubTotalTeams = standRows.length;
        }
      }

      const payload = {
        found: Boolean(primary || clubStanding),
        playerScorers: playerEntries,
        leagueId: clubLeagueId || primary?.leagueId || null,
        leagueName: (clubLeagueId && LEAGUE_META[clubLeagueId]?.name) || primary?.leagueName || null,
        leagueNameAr: (clubLeagueId && LEAGUE_META[clubLeagueId]?.nameAr) || primary?.leagueNameAr || null,
        totalTeams: clubTotalTeams,
        standing: clubStanding,
      };
      setCached(cacheKey, payload, 180_000);
      res.setHeader('Cache-Control', 'public, max-age=180');
      res.json(payload);
    } catch {
      res.json({ found: false });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
    const distPath = path.resolve(__dirname, 'dist');
    const indexPath = path.join(distPath, 'index.html');
    const indexHtmlTemplate = fs.readFileSync(indexPath, 'utf-8');
    const setNoCacheHeaders = (res: express.Response) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    };
    app.use(
      express.static(distPath, {
        index: false,
        setHeaders(res, filePath) {
          const base = path.basename(filePath);
          if (base === 'manifest.webmanifest') {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            setNoCacheHeaders(res);
          } else if (
            base === 'index.html' ||
            base === 'sw.js' ||
            base === 'registerSW.js'
          ) {
            setNoCacheHeaders(res);
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      setNoCacheHeaders(res);
      const configuredUrl = process.env.APP_URL?.trim().replace(/\/+$/, '');
      const rawHost = req.get('host') || '';
      const safeHost = /^[a-zA-Z0-9.:-]+$/.test(rawHost) ? rawHost : '';
      const isLocalHost = /^localhost(?::\d+)?$|^127\.0\.0\.1(?::\d+)?$/.test(safeHost);
      const origin =
        safeHost && !isLocalHost
          ? `${req.protocol === 'https' ? 'https' : 'http'}://${safeHost}`
          : configuredUrl && /^https?:\/\/[a-zA-Z0-9.:-]+$/.test(configuredUrl)
            ? configuredUrl
            : safeHost
              ? `${req.protocol === 'https' ? 'https' : 'http'}://${safeHost}`
              : '';

      if (!origin) {
        res.type('html').send(indexHtmlTemplate);
        return;
      }

      const safeOrigin = escapeHtmlAttr(origin);
      const imageUrl = `${safeOrigin}/og-cover.jpg`;
      const canonicalTag = `<link rel="canonical" href="${safeOrigin}/" />\n    <meta property="og:url" content="${safeOrigin}/" />`;
      const rendered = indexHtmlTemplate
        .replace(/content="\/og-cover\.jpg"/g, `content="${imageUrl}"`)
        .replace('</head>', `    ${canonicalTag}\n  </head>`);
      res.type('html').send(rendered);
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Vite 8 still injects /@vite/client and attempts a WebSocket connection even
    // when hmr/ws are false. Replace the WebSocket transport with a connected
    // no-op so no WebSocket is opened and plugins like vite-plugin-pwa calling
    // import.meta.hot.send() do not throw SendBeforeConnectError.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code.replace(
          /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
          'const transport = normalizeModuleRunnerTransport({ async connect() {}, async disconnect() {}, send() {} });'
        );
        res.type('application/javascript').send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ALGERIA SPORTS server listening on http://localhost:${PORT}`);
  });
}

createApp();
