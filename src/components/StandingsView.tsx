import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Newspaper, RefreshCw, Scale, Trophy, X } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import {
  loadLeagueNewsWithFallback,
  loadScorersWithFallback,
  loadStandingsWithFallback,
  translateNewsArticle,
  type LeagueNewsResponse,
} from '../services/sportsClientApi';
import type {
  LeagueId,
  NewsArticle,
  StandingsResponse,
  TopScorersResponse,
} from '../types/sports';
import { ClubBadge } from './ClubBadge';
import { CompareModal } from './CompareModal';
import type { EntityDetailPayload } from './EntityDetailModal';

export type LeagueHubMode = 'standings' | 'scorers' | 'news';

interface StandingsViewProps {
  lang: AppLang;
  initialLeagueId?: Exclude<LeagueId, 'all'>;
  initialViewMode?: LeagueHubMode;
  initialTrigger?: number;
  onSelectEntity?: (entity: EntityDetailPayload) => void;
}

const FALLBACK_NEWS_IMAGE = '/src/assets/images/algeria_stadium_night_1797532198846.jpg';

function safeExternalUrl(raw?: string): string {
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

function safeImageUrl(raw?: string): string {
  if (!raw) return FALLBACK_NEWS_IMAGE;
  if (raw.startsWith('/')) return raw;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.toString() : FALLBACK_NEWS_IMAGE;
  } catch {
    return FALLBACK_NEWS_IMAGE;
  }
}

function formatNewsDate(iso: string, lang: AppLang): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleDateString(
      lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-GB',
      { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }
    );
  } catch {
    return '';
  }
}

const STANDINGS_LEAGUES: Array<{
  id: Exclude<LeagueId, 'all'>;
  ar: string;
  fr: string;
  en: string;
}> = [
  { id: 'uefa.champions', ar: 'أبطال أوروبا', fr: 'Champions League', en: 'Champions League' },
  { id: 'eng.1', ar: 'الدوري الإنجليزي', fr: 'Premier League', en: 'Premier League' },
  { id: 'esp.1', ar: 'الدوري الإسباني', fr: 'La Liga', en: 'La Liga' },
  { id: 'ita.1', ar: 'الدوري الإيطالي', fr: 'Serie A', en: 'Serie A' },
  { id: 'ger.1', ar: 'الدوري الألماني', fr: 'Bundesliga', en: 'Bundesliga' },
  { id: 'fra.1', ar: 'الدوري الفرنسي', fr: 'Ligue 1 France', en: 'Ligue 1 France' },
  { id: 'uefa.europa', ar: 'الدوري الأوروبي', fr: 'Europa League', en: 'Europa League' },
  { id: 'uefa.europa.conf', ar: 'المؤتمر الأوروبي', fr: 'Conference League', en: 'Conference League' },
  { id: 'eng.fa', ar: 'كأس الاتحاد الإنجليزي', fr: 'FA Cup', en: 'FA Cup' },
  { id: 'eng.league_cup', ar: 'كأس الرابطة الإنجليزية', fr: 'EFL Cup', en: 'EFL Cup' },
  { id: 'esp.copa_del_rey', ar: 'كأس ملك إسبانيا', fr: 'Copa del Rey', en: 'Copa del Rey' },
  { id: 'ita.coppa_italia', ar: 'كأس إيطاليا', fr: 'Coppa Italia', en: 'Coppa Italia' },
  { id: 'ger.dfb_pokal', ar: 'كأس ألمانيا', fr: 'DFB-Pokal', en: 'DFB-Pokal' },
  { id: 'por.1', ar: 'الدوري البرتغالي', fr: 'Primeira Liga', en: 'Primeira Liga' },
  { id: 'ned.1', ar: 'الدوري الهولندي', fr: 'Eredivisie', en: 'Eredivisie' },
  { id: 'tur.1', ar: 'الدوري التركي', fr: 'Süper Lig', en: 'Süper Lig' },
  { id: 'bel.1', ar: 'الدوري البلجيكي', fr: 'Pro League', en: 'Pro League' },
  { id: 'dz.1', ar: 'الرابطة 1 الجزائر', fr: 'Ligue 1 Mobilis', en: 'Ligue 1 Mobilis' },
  { id: 'sau.1', ar: 'دوري روشن السعودي', fr: 'Saudi Pro League', en: 'Saudi Pro League' },
  { id: 'bra.1', ar: 'الدوري البرازيلي', fr: 'Brasileirão', en: 'Brasileirão' },
  { id: 'arg.1', ar: 'الدوري الأرجنتيني', fr: 'Liga Argentina', en: 'Argentine Primera' },
  { id: 'usa.1', ar: 'الدوري الأمريكي MLS', fr: 'MLS', en: 'MLS' },
  { id: 'caf.champions', ar: 'أبطال أفريقيا', fr: 'CAF CL', en: 'CAF CL' },
  { id: 'caf.confed', ar: 'كأس الاتحاد الأفريقي', fr: 'Coupe CAF', en: 'CAF Confed Cup' },
  { id: 'caf.nations', ar: 'كأس أمم أفريقيا', fr: 'CAN', en: 'AFCON' },
  { id: 'fifa.world', ar: 'كأس العالم والتصفيات', fr: 'Coupe du Monde', en: 'World Cup' },
  { id: 'algeria.nt', ar: 'المنتخب الوطني', fr: 'Algérie EN', en: 'Algeria NT' },
  { id: 'dz.2', ar: 'الرابطة 2 الجزائر', fr: 'Ligue 2 Algérie', en: 'Ligue 2 Algeria' },
  { id: 'egy.1', ar: 'الدوري المصري', fr: 'Égypte PL', en: 'Egyptian PL' },
  { id: 'tun.1', ar: 'الدوري التونسي', fr: 'Ligue 1 Tunisie', en: 'Tunisian Ligue 1' },
  { id: 'mar.1', ar: 'البطولة المغربية', fr: 'Botola Pro', en: 'Botola Pro' },
  { id: 'qat.1', ar: 'دوري نجوم قطر', fr: 'Qatar Stars League', en: 'Qatar Stars League' },
];

export function StandingsView({
  lang,
  initialLeagueId,
  initialViewMode,
  initialTrigger,
  onSelectEntity,
}: StandingsViewProps) {
  const t = TRANSLATIONS[lang];
  const [leagueId, setLeagueId] = useState<Exclude<LeagueId, 'all'>>(initialLeagueId || 'dz.1');
  const [viewMode, setViewMode] = useState<LeagueHubMode>(initialViewMode || 'standings');
  const [data, setData] = useState<StandingsResponse | null>(null);
  const [scorersData, setScorersData] = useState<TopScorersResponse | null>(null);
  const [newsData, setNewsData] = useState<LeagueNewsResponse | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    if (initialLeagueId) setLeagueId(initialLeagueId);
    if (initialViewMode) setViewMode(initialViewMode);
  }, [initialLeagueId, initialViewMode, initialTrigger]);

  const handleOpenCompare = () => {
    setCompareOpen(true);
    if (!scorersData) {
      loadScorersWithFallback(leagueId)
        .then((json: TopScorersResponse) => setScorersData(json))
        .catch(() => {});
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    if (viewMode === 'standings') {
      loadStandingsWithFallback(leagueId)
        .then((json: StandingsResponse) => {
          if (!cancelled) setData(json);
        })
        .catch(() => {
          if (!cancelled) setData(null);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else if (viewMode === 'scorers') {
      loadScorersWithFallback(leagueId)
        .then((json: TopScorersResponse) => {
          if (!cancelled) setScorersData(json);
        })
        .catch(() => {
          if (!cancelled) setScorersData(null);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      loadLeagueNewsWithFallback(leagueId, lang)
        .then((json: LeagueNewsResponse) => {
          if (!cancelled) setNewsData(json);
        })
        .catch(() => {
          if (!cancelled) setNewsData(null);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [leagueId, viewMode, lang, refreshTick]);

  const translatedLeagueNewsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (viewMode !== 'news' || lang !== 'ar' || !newsData?.articles?.length) return;
    const pending = newsData.articles.filter((a) => {
      const hasAr = Boolean(a.titleAr && /[\u0600-\u06FF]/.test(a.titleAr));
      return !hasAr && !translatedLeagueNewsRef.current.has(a.id) && Boolean(a.title);
    });
    if (pending.length === 0) return;
    pending.forEach((a) => translatedLeagueNewsRef.current.add(a.id));

    let cancelled = false;
    (async () => {
      for (let i = 0; i < pending.length && !cancelled; i += 2) {
        if (i > 0) await new Promise((r) => setTimeout(r, 180));
        if (cancelled) break;
        const slice = pending.slice(i, i + 2);
        const results = await Promise.all(
          slice.map(async (article) => {
            try {
              const tr = await translateNewsArticle({
                title: article.titleFr || article.title,
                summary: article.summaryFr || article.summary || article.title,
                body: article.bodyFr || article.body || article.summary || article.title,
                targetLang: 'ar',
              });
              return { id: article.id, tr };
            } catch {
              return null;
            }
          })
        );
        if (cancelled) break;
        const map = new Map(
          results
            .filter((r): r is NonNullable<typeof r> => r !== null)
            .map((r) => [r.id, r.tr])
        );
        if (map.size > 0) {
          setNewsData((prev) =>
            prev
              ? {
                  ...prev,
                  articles: prev.articles.map((a) => {
                    const tr = map.get(a.id);
                    if (!tr) return a;
                    return {
                      ...a,
                      titleAr: tr.title,
                      summaryAr: tr.summary,
                      bodyAr: tr.body,
                    };
                  }),
                }
              : prev
          );
          setActiveArticle((prev) => {
            if (!prev) return prev;
            const tr = map.get(prev.id);
            if (!tr) return prev;
            return { ...prev, titleAr: tr.title, summaryAr: tr.summary, bodyAr: tr.body };
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [viewMode, lang, newsData?.leagueId, newsData?.fetchedAt]);

  const selectedLeagueObj =
    STANDINGS_LEAGUES.find((l) => l.id === leagueId) || STANDINGS_LEAGUES[0];
  const selectedLeagueLabel =
    lang === 'ar'
      ? selectedLeagueObj.ar
      : lang === 'fr'
      ? selectedLeagueObj.fr
      : selectedLeagueObj.en;

  const activeSeason = viewMode === 'standings' ? data?.season : scorersData?.season;
  const newsTabLabel =
    lang === 'ar' ? 'أخبار البطولة' : lang === 'fr' ? 'Actualités' : 'News';
  const headingTitle =
    viewMode === 'standings'
      ? t.standings.title
      : viewMode === 'scorers'
      ? `${t.standings.scorersTitle} · ${selectedLeagueLabel}`
      : lang === 'ar'
      ? `أخبار ${selectedLeagueLabel}`
      : lang === 'fr'
      ? `Actualités · ${selectedLeagueLabel}`
      : `${selectedLeagueLabel} News`;
  const headingSubtitle =
    viewMode === 'standings'
      ? t.standings.subtitle
      : viewMode === 'scorers'
      ? t.standings.scorersSubtitle
      : lang === 'ar'
      ? 'آخر الأخبار والتقارير الحية الخاصة بهذه البطولة'
      : lang === 'fr'
      ? 'Dernières informations et rapports en direct de cette compétition'
      : 'Latest headlines and live reports for this competition';

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-5">
      <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0A1628] dark:text-white">
              {headingTitle}
            </h2>
            <p className="text-sm text-[#526277] dark:text-[#94A3B8] mt-1">
              {headingSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            {viewMode !== 'news' && activeSeason && (
              <span className="font-mono text-xs font-semibold tabular-nums text-[#526277] dark:text-[#94A3B8] hidden sm:inline">
                {activeSeason}
              </span>
            )}
            {viewMode === 'news' ? (
              <button
                type="button"
                onClick={() => setRefreshTick((n) => n + 1)}
                className="min-h-[40px] px-3 rounded-xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F3F5F9] dark:bg-[#070D19] hover:bg-blue-500/12 text-xs font-bold text-[#1D4ED8] dark:text-sky-400 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                {t.filters.refresh}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenCompare}
                className="min-h-[40px] px-3 rounded-xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F3F5F9] dark:bg-[#070D19] hover:bg-blue-500/12 text-xs font-bold text-[#1D4ED8] dark:text-sky-400 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Scale className="w-3.5 h-3.5" />
                {lang === 'ar' ? 'مقارنة' : lang === 'fr' ? 'Comparer' : 'Compare'}
              </button>
            )}
            <div className="inline-flex rounded-xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F3F5F9] dark:bg-[#070D19] p-1">
              <button
                type="button"
                onClick={() => setViewMode('standings')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === 'standings'
                    ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                    : 'text-[#526277] dark:text-[#CBD5E1] hover:text-[#0A1628] dark:hover:text-white'
                }`}
              >
                {t.standings.standingsTab}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('scorers')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1 cursor-pointer ${
                  viewMode === 'scorers'
                    ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                    : 'text-[#526277] dark:text-[#CBD5E1] hover:text-[#0A1628] dark:hover:text-white'
                }`}
              >
                <Trophy className="w-3.5 h-3.5 hidden sm:inline" />
                {t.standings.scorersTab}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('news')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  viewMode === 'news'
                    ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                    : 'text-[#526277] dark:text-[#CBD5E1] hover:text-[#0A1628] dark:hover:text-white'
                }`}
              >
                <Newspaper className="w-3.5 h-3.5 hidden sm:inline" />
                {newsTabLabel}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 border-t border-black/[0.05] dark:border-white/[0.06]">
          {STANDINGS_LEAGUES.map((l) => {
            const active = leagueId === l.id;
            const label = lang === 'ar' ? l.ar : lang === 'fr' ? l.fr : l.en;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => setLeagueId(l.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                    : 'text-[#526277] dark:text-[#CBD5E1] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table Container */}
      <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3" aria-busy="true">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-10 rounded-lg bg-slate-100 dark:bg-slate-800/50 animate-pulse"
              />
            ))}
          </div>
        ) : viewMode === 'news' ? (
          !newsData || newsData.articles.length === 0 ? (
            <p className="p-10 text-center text-sm text-[#526277] dark:text-[#94A3B8]">
              {lang === 'ar'
                ? 'لا توجد أخبار متاحة حالياً لهذه البطولة.'
                : lang === 'fr'
                ? 'Aucune actualité disponible pour cette compétition.'
                : 'No news available for this competition right now.'}
            </p>
          ) : (
            <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {newsData.articles.map((article) => {
                const title =
                  lang === 'ar'
                    ? article.titleAr || article.title
                    : lang === 'fr'
                    ? article.titleFr || article.title
                    : article.title;
                const summary =
                  lang === 'ar'
                    ? article.summaryAr || article.summary
                    : lang === 'fr'
                    ? article.summaryFr || article.summary
                    : article.summary;
                const imgSrc = brokenImages[article.id]
                  ? FALLBACK_NEWS_IMAGE
                  : safeImageUrl(article.imageUrl);
                return (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => setActiveArticle(article)}
                    className="group text-start rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F1F5FB] dark:bg-[#121D33] hover:border-blue-500/45 overflow-hidden flex flex-col transition-colors cursor-pointer"
                  >
                    <div className="aspect-[16/9] w-full bg-[#070D19] overflow-hidden relative">
                      <img
                        src={imgSrc}
                        alt={title}
                        loading="lazy"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [article.id]: true }))
                        }
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#526277] dark:text-[#94A3B8]">
                          <span className="truncate text-[#1D4ED8] dark:text-sky-400">
                            {article.sourceName}
                          </span>
                          <span className="font-mono tabular-nums shrink-0">
                            {formatNewsDate(article.publishedAt, lang)}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[#0A1628] dark:text-white leading-snug line-clamp-2">
                          {title}
                        </h3>
                        {summary && (
                          <p className="text-xs text-[#526277] dark:text-[#94A3B8] leading-relaxed line-clamp-2">
                            {summary}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )
        ) : viewMode === 'scorers' ? (
          !scorersData || scorersData.rows.length === 0 ? (
            <p className="p-10 text-center text-sm text-[#526277] dark:text-[#94A3B8]">
              {t.standings.emptyScorers}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/75 dark:border-white/[0.07] bg-[#F1F5FB] dark:bg-[#162238] text-xs font-semibold text-[#526277] dark:text-[#94A3B8]">
                    <th className="py-3 px-4 text-start w-12">{t.standings.rank}</th>
                    <th className="py-3 px-3 text-start">{t.standings.player}</th>
                    <th className="py-3 px-3 text-start">{t.standings.club}</th>
                    <th className="py-3 px-3 text-end font-mono tabular-nums">
                      {t.standings.matchesPlayed}
                    </th>
                    <th className="py-3 px-4 text-end font-mono tabular-nums text-[#0A1628] dark:text-white">
                      {t.standings.goals}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {scorersData.rows.map((row) => {
                    const clubName = lang === 'ar' ? row.teamNameAr : row.teamName;
                    return (
                      <tr
                        key={`${row.playerId}-${row.rank}`}
                        className="hover:bg-[#F1F5FB] dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td
                          className={`py-3 px-4 font-mono tabular-nums text-xs ${
                            row.rank <= 3
                              ? 'text-[#1D4ED8] dark:text-sky-400 font-bold'
                              : 'text-[#526277] dark:text-[#94A3B8] font-semibold'
                          }`}
                        >
                          {row.rank}
                        </td>
                        <td className="py-3 px-3 font-bold text-[#0A1628] dark:text-white">
                          <button
                            type="button"
                            onClick={() =>
                              onSelectEntity?.({
                                kind: 'player',
                                name: row.playerName,
                                club: row.teamName,
                                clubAr: row.teamNameAr,
                                goals: row.goals,
                                matches: row.matches,
                              })
                            }
                            className="text-start hover:text-[#1D4ED8] dark:hover:text-sky-400 cursor-pointer"
                          >
                            {row.playerName}
                          </button>
                        </td>
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() =>
                              onSelectEntity?.({
                                kind: 'club',
                                name: row.teamName,
                                nameAr: row.teamNameAr,
                                shortName: row.teamShortName,
                                logo: row.teamLogo,
                                leagueId,
                              })
                            }
                            className="flex items-center gap-2 min-w-[140px] text-start hover:text-[#1D4ED8] dark:hover:text-sky-400 cursor-pointer"
                          >
                            <ClubBadge
                              name={row.teamName}
                              shortName={row.teamShortName}
                              logo={row.teamLogo}
                              size="sm"
                            />
                            <span className="text-xs font-semibold text-[#526277] dark:text-[#CBD5E1] truncate">
                              {clubName}
                            </span>
                          </button>
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums text-[#526277] dark:text-[#CBD5E1]">
                          {row.matches > 0 ? row.matches : '—'}
                        </td>
                        <td className="py-3 px-4 text-end font-mono tabular-nums font-bold text-[#1D4ED8] dark:text-sky-400">
                          {row.goals}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : !data || data.rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#526277] dark:text-[#94A3B8]">
            {t.standings.emptyTable}
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/75 dark:border-white/[0.07] bg-[#F1F5FB] dark:bg-[#162238] text-xs font-semibold text-[#526277] dark:text-[#94A3B8]">
                    <th className="py-3 px-4 text-start w-12">{t.standings.rank}</th>
                    <th className="py-3 px-3 text-start">{t.standings.club}</th>
                    <th className="py-3 px-3 text-end font-mono tabular-nums">{t.standings.played}</th>
                    <th className="py-3 px-3 text-end font-mono tabular-nums">{t.standings.won}</th>
                    <th className="py-3 px-3 text-end font-mono tabular-nums">{t.standings.drawn}</th>
                    <th className="py-3 px-3 text-end font-mono tabular-nums">{t.standings.lost}</th>
                    <th className="py-3 px-3 text-end font-mono tabular-nums">{t.standings.gd}</th>
                    <th className="py-3 px-4 text-end font-mono tabular-nums text-[#0A1628] dark:text-white">
                      {t.standings.points}
                    </th>
                    <th className="py-3 px-4 text-end hidden md:table-cell">{t.standings.form}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {data.rows.map((row) => {
                    const clubName = lang === 'ar' ? row.teamNameAr : row.teamName;
                    const rankColor =
                      row.zone === 'champions'
                        ? 'text-[#1D4ED8] dark:text-sky-400 font-bold'
                        : row.zone === 'relegation'
                        ? 'text-[#BE123C] dark:text-rose-400 font-bold'
                        : 'text-[#526277] dark:text-[#94A3B8] font-semibold';

                    return (
                      <tr
                        key={row.teamId + row.rank}
                        className="hover:bg-[#F1F5FB] dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className={`py-3 px-4 font-mono tabular-nums text-xs ${rankColor}`}>
                          {row.rank}
                        </td>
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() =>
                              onSelectEntity?.({
                                kind: 'club',
                                name: row.teamName,
                                nameAr: row.teamNameAr,
                                shortName: row.shortName,
                                logo: row.logo,
                                leagueId,
                                standing: row,
                              })
                            }
                            className="flex items-center gap-2.5 min-w-[160px] text-start hover:text-[#1D4ED8] dark:hover:text-sky-400 cursor-pointer"
                          >
                            <ClubBadge
                              name={row.teamName}
                              shortName={row.shortName}
                              logo={row.logo}
                              size="sm"
                            />
                            <span className="font-semibold text-[#0A1628] dark:text-white truncate">
                              {clubName}
                            </span>
                          </button>
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums text-[#526277] dark:text-[#CBD5E1]">
                          {row.played}
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums text-[#526277] dark:text-[#CBD5E1]">
                          {row.won}
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums text-[#526277] dark:text-[#CBD5E1]">
                          {row.drawn}
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums text-[#526277] dark:text-[#CBD5E1]">
                          {row.lost}
                        </td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums text-[#526277] dark:text-[#CBD5E1]">
                          {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                        </td>
                        <td className="py-3 px-4 text-end font-mono tabular-nums font-bold text-[#0A1628] dark:text-white">
                          {row.points}
                        </td>
                        <td className="py-3 px-4 text-end hidden md:table-cell">
                          <div className="inline-flex items-center gap-1 font-mono text-[11px] font-bold">
                            {row.form.map((f, idx) => (
                              <span
                                key={idx}
                                className={`w-5 h-5 rounded inline-flex items-center justify-center ${
                                  f === 'W'
                                    ? 'bg-blue-100 text-[#1D4ED8] dark:bg-blue-950/55 dark:text-sky-400'
                                    : f === 'D'
                                    ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                    : 'bg-rose-100 text-[#BE123C] dark:bg-rose-950 dark:text-rose-400'
                                }`}
                              >
                                {f}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Table Legend */}
            <div className="px-4 sm:px-6 py-3 border-t border-black/[0.05] dark:border-white/[0.06] flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#526277] dark:text-[#94A3B8]">
              <span className="font-semibold text-[#1D4ED8] dark:text-sky-400">
                1–2 · {t.standings.championsZone}
              </span>
              <span>3 · {t.standings.continentalZone}</span>
              <span className="font-semibold text-[#BE123C] dark:text-rose-400">
                14–16 · {t.standings.relegationZone}
              </span>
            </div>
          </>
        )}
      </div>

      <CompareModal
        lang={lang}
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        clubs={data?.rows || []}
        scorers={scorersData?.rows || []}
      />

      {activeArticle && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActiveArticle(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200/85 dark:border-white/[0.08] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] w-full bg-[#070D19]">
              <img
                src={
                  brokenImages[activeArticle.id]
                    ? FALLBACK_NEWS_IMAGE
                    : safeImageUrl(activeArticle.imageUrl)
                }
                alt={
                  lang === 'ar'
                    ? activeArticle.titleAr || activeArticle.title
                    : lang === 'fr'
                    ? activeArticle.titleFr || activeArticle.title
                    : activeArticle.title
                }
                onError={() =>
                  setBrokenImages((prev) => ({ ...prev, [activeArticle.id]: true }))
                }
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label={t.match.close}
                className="absolute top-3 end-3 w-9 h-9 rounded-full bg-black/65 hover:bg-black/85 text-white inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#526277] dark:text-[#94A3B8]">
                <span className="text-[#1D4ED8] dark:text-sky-400">
                  {activeArticle.sourceName} · {selectedLeagueLabel}
                </span>
                <span className="font-mono tabular-nums">
                  {formatNewsDate(activeArticle.publishedAt, lang)}
                </span>
              </div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#0A1628] dark:text-white leading-snug">
                {lang === 'ar'
                  ? activeArticle.titleAr || activeArticle.title
                  : lang === 'fr'
                  ? activeArticle.titleFr || activeArticle.title
                  : activeArticle.title}
              </h3>
              <p className="text-sm text-[#526277] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                {lang === 'ar'
                  ? activeArticle.bodyAr || activeArticle.summaryAr || activeArticle.body || activeArticle.summary
                  : lang === 'fr'
                  ? activeArticle.bodyFr || activeArticle.summaryFr || activeArticle.body || activeArticle.summary
                  : activeArticle.body || activeArticle.summary}
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200/75 dark:border-white/[0.07]">
                {safeExternalUrl(activeArticle.externalUrl) && (
                  <a
                    href={safeExternalUrl(activeArticle.externalUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-4 rounded-xl bg-[#1D4ED8] dark:bg-sky-400 text-white dark:text-[#070D19] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {lang === 'ar'
                      ? 'قراءة من المصدر الأصلي'
                      : lang === 'fr'
                      ? 'Lire la source originale'
                      : 'Read Original Source'}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="min-h-[42px] px-4 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] text-[#0A1628] dark:text-white text-xs font-bold cursor-pointer"
                >
                  {t.match.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
