import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  type Timestamp,
} from 'firebase/firestore';
import { ExternalLink, Languages, Loader2, Newspaper, RefreshCw, Tv, X } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import { db } from '../lib/firebase';
import { loadNewsWithFallback, translateNewsArticle } from '../services/sportsClientApi';
import type { NewsArticle, NewsCategory } from '../types/sports';
import { HighlightsSection } from './HighlightsSection';

interface NewsViewProps {
  lang: AppLang;
}

interface TranslatedFields {
  title: string;
  summary: string;
  body: string;
}

const FALLBACK_IMAGE = '/src/assets/images/algeria_stadium_night_1797532198846.jpg';
const TRANSLATION_CACHE_KEY = 'algeria_sports_news_translations_v1';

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
  if (!raw) return FALLBACK_IMAGE;
  if (raw.startsWith('/')) return raw;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.toString() : FALLBACK_IMAGE;
  } catch {
    return FALLBACK_IMAGE;
  }
}

const LANG_OPTIONS: Array<{ id: AppLang; label: string }> = [
  { id: 'ar', label: 'العربية' },
  { id: 'fr', label: 'Français' },
  { id: 'en', label: 'English' },
];

function readTranslationCache(): Record<string, TranslatedFields> {
  try {
    const raw = localStorage.getItem(TRANSLATION_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, TranslatedFields>) : {};
  } catch {
    return {};
  }
}

function writeTranslationCache(cache: Record<string, TranslatedFields>): void {
  try {
    const keys = Object.keys(cache);
    const trimmed =
      keys.length > 120
        ? Object.fromEntries(keys.slice(-120).map((k) => [k, cache[k]]))
        : cache;
    localStorage.setItem(TRANSLATION_CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
}

function hasArabicScript(text?: string): boolean {
  return Boolean(text && /[\u0600-\u06FF]/.test(text));
}

function hasNativeLang(article: NewsArticle, target: AppLang): boolean {
  if (target === 'ar') return hasArabicScript(article.titleAr);
  if (target === 'fr') return Boolean(article.titleFr);
  return article.originalLang !== 'ar' && Boolean(article.title);
}

function resolveArticleFields(
  article: NewsArticle,
  target: AppLang,
  translations: Record<string, TranslatedFields>
): TranslatedFields {
  const cached = translations[`${article.id}:${target}`];
  if (cached && (target !== 'ar' || hasArabicScript(cached.title))) return cached;

  if (target === 'ar' && hasArabicScript(article.titleAr)) {
    return {
      title: article.titleAr!,
      summary: article.summaryAr || article.titleAr!,
      body: article.bodyAr || article.summaryAr || article.titleAr!,
    };
  }
  if (target === 'fr' && article.titleFr) {
    return {
      title: article.titleFr,
      summary: article.summaryFr || article.titleFr,
      body: article.bodyFr || article.summaryFr || article.titleFr,
    };
  }
  if (target === 'en' && article.originalLang !== 'ar' && article.title) {
    return {
      title: article.title,
      summary: article.summary || article.title,
      body: article.body || article.summary || article.title,
    };
  }

  // Fallback to best available source fields
  if (article.titleAr && !article.title) {
    return {
      title: article.titleAr,
      summary: article.summaryAr || article.titleAr,
      body: article.bodyAr || article.summaryAr || article.titleAr,
    };
  }

  return {
    title: article.titleAr && article.originalLang === 'ar' ? article.titleAr : article.title,
    summary:
      article.summaryAr && article.originalLang === 'ar' ? article.summaryAr : article.summary,
    body:
      article.bodyAr && article.originalLang === 'ar'
        ? article.bodyAr
        : article.body || article.summary,
  };
}

function getCategoryLabel(a: NewsArticle, lang: AppLang): string {
  if (lang === 'ar') return a.categoryLabelAr;
  if (lang === 'fr') return a.categoryLabelFr;
  return a.categoryLabel;
}

function formatNewsDate(iso: string, lang: AppLang): string {
  try {
    const dt = new Date(iso);
    const diffMs = Date.now() - dt.getTime();
    const diffMin = Math.floor(diffMs / 60_000);
    const t = TRANSLATIONS[lang].news;
    if (diffMin >= 0 && diffMin < 1) return t.justNow;
    if (diffMin >= 1 && diffMin < 60) return t.minsAgo.replace('{n}', String(diffMin));
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr >= 1 && diffHr < 24) return t.hoursAgo.replace('{n}', String(diffHr));
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay >= 1 && diffDay < 7) return t.daysAgo.replace('{n}', String(diffDay));

    const locale = lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-GB';
    return dt.toLocaleString(locale, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Africa/Algiers',
    });
  } catch {
    return '';
  }
}

function formatClockTime(iso: string | null, lang: AppLang): string {
  if (!iso) return '';
  try {
    const locale = lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-GB';
    return new Date(iso).toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'Africa/Algiers',
    });
  } catch {
    return '';
  }
}

const EXCLUSIVE_CAT_LABELS: Record<
  Exclude<NewsCategory, 'all'>,
  { ar: string; fr: string; en: string }
> = {
  breaking: { ar: 'حصري · عاجل', fr: 'Exclusif · Urgent', en: 'Exclusive · Breaking' },
  transfers: { ar: 'حصري · الانتقالات', fr: 'Exclusif · Mercato', en: 'Exclusive · Transfers' },
  algeria: { ar: 'حصري · الجزائر', fr: 'Exclusif · Algérie', en: 'Exclusive · Algeria' },
  europe: { ar: 'حصري · أوروبا', fr: 'Exclusif · Europe', en: 'Exclusive · Europe' },
  world: { ar: 'حصري · العالم', fr: 'Exclusif · Monde', en: 'Exclusive · World' },
};

export function NewsView({ lang }: NewsViewProps) {
  const t = TRANSLATIONS[lang];
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [exclusivePosts, setExclusivePosts] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [category, setCategory] = useState<NewsCategory>('all');
  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null);
  const [modalLang, setModalLang] = useState<AppLang>(lang);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [translations, setTranslations] = useState<Record<string, TranslatedFields>>(() =>
    readTranslationCache()
  );
  const [translatingKey, setTranslatingKey] = useState<string | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [viewTab, setViewTab] = useState<'news' | 'highlights'>('news');
  const autoTranslatedRef = useRef<Set<string>>(new Set());
  const translationsRef = useRef<Record<string, TranslatedFields>>(translations);
  useEffect(() => {
    translationsRef.current = translations;
  }, [translations]);

  // Real-time subscription to admin exclusive posts
  useEffect(() => {
    const q = query(
      collection(db, 'exclusivePosts'),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Array<NewsArticle & { _pinned: boolean }> = [];
        snap.forEach((d) => {
          const data = d.data();
          const catRaw = String(data.category || 'breaking');
          const cat: Exclude<NewsCategory, 'all'> =
            catRaw === 'transfers' ||
            catRaw === 'algeria' ||
            catRaw === 'europe' ||
            catRaw === 'world'
              ? catRaw
              : 'breaking';
          const labels = EXCLUSIVE_CAT_LABELS[cat];
          const ts = data.createdAt as Timestamp | undefined;
          const iso =
            ts && typeof ts.toDate === 'function'
              ? ts.toDate().toISOString()
              : new Date().toISOString();
          const title = String(data.title || '');
          const summary = String(data.summary || '');
          const imageUrl = safeImageUrl(String(data.imageUrl || ''));
          list.push({
            id: `excl_${d.id}`,
            title,
            titleAr: title,
            titleFr: title,
            summary,
            summaryAr: summary,
            summaryFr: summary,
            body: summary,
            bodyAr: summary,
            bodyFr: summary,
            imageUrl,
            sourceName: data.isPinned ? `📌 ALGERIA SPORTS` : `ALGERIA SPORTS`,
            publishedAt: iso,
            category: cat,
            categoryLabel: labels.en,
            categoryLabelAr: labels.ar,
            categoryLabelFr: labels.fr,
            externalUrl: '',
            originalLang: 'ar',
            _pinned: Boolean(data.isPinned),
          });
        });
        const cutoffMs = Date.now() - 7 * 86_400_000;
        const freshList = list.filter((p) => {
          if (p._pinned) return true;
          const ms = new Date(p.publishedAt).getTime();
          return Number.isFinite(ms) && ms >= cutoffMs;
        });
        freshList.sort((a, b) => Number(b._pinned) - Number(a._pinned));
        setExclusivePosts(freshList);
      },
      (err) => {
        console.warn('exclusivePosts listener error', err);
      }
    );
    return () => unsub();
  }, []);

  const fetchNews = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await loadNewsWithFallback(lang);
        if (Array.isArray(res.articles) && res.articles.length > 0) {
          setArticles(res.articles);
          setLastUpdatedAt(res.fetchedAt || new Date().toISOString());
        } else if (!silent) {
          setArticles([]);
        }
      } catch {
        if (!silent) setArticles([]);
      } finally {
        if (silent) setRefreshing(false);
        else setLoading(false);
      }
    },
    [lang]
  );

  useEffect(() => {
    void fetchNews(false);
    // Live moment-by-moment polling every 60 seconds
    const timer = setInterval(() => {
      void fetchNews(true);
    }, 60_000);
    return () => clearInterval(timer);
  }, [fetchNews]);

  useEffect(() => {
    setModalLang(lang);
    setTranslateError(null);
  }, [lang, activeArticle?.id]);

  useEffect(() => {
    if (!activeArticle) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveArticle(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeArticle]);

  const handleTranslate = useCallback(
    async (article: NewsArticle, targetLang: AppLang, updateModalLang = false) => {
      const cacheKey = `${article.id}:${targetLang}`;
      setTranslateError(null);

      if (hasNativeLang(article, targetLang) || translations[cacheKey]) {
        if (updateModalLang) setModalLang(targetLang);
        return;
      }

      const sourceTitle = article.titleAr || article.titleFr || article.title;
      const sourceSummary = article.summaryAr || article.summaryFr || article.summary;
      const sourceBody = article.bodyAr || article.bodyFr || article.body || sourceSummary;

      setTranslatingKey(cacheKey);
      try {
        const result = await translateNewsArticle({
          title: sourceTitle,
          summary: sourceSummary,
          body: sourceBody,
          targetLang,
        });
        setTranslations((prev) => {
          const next = {
            ...prev,
            [cacheKey]: {
              title: result.title,
              summary: result.summary,
              body: result.body,
            },
          };
          writeTranslationCache(next);
          return next;
        });
        if (updateModalLang) setModalLang(targetLang);
      } catch (err) {
        const code = (err as Error & { code?: string }).code;
        setTranslateError(
          code === 'GEMINI_KEY_MISSING' ? t.news.translateNeedsKey : t.news.translateError
        );
      } finally {
        setTranslatingKey(null);
      }
    },
    [t.news.translateError, t.news.translateNeedsKey, translations]
  );

  const openArticle = useCallback(
    (article: NewsArticle) => {
      setTranslateError(null);
      setActiveArticle(article);
      setModalLang(lang);
    },
    [lang]
  );

  const combinedArticles = useMemo(() => {
    const cutoffMs = Date.now() - 7 * 86_400_000;
    const isGenericAsset = (url?: string) =>
      !url ||
      /algeria_fennec_emblem|algeria_zellige_|algeria_stadium_night_/i.test(url);
    return [...exclusivePosts, ...articles].filter((a) => {
      if (a.id.startsWith('excl_')) return true;
      const ms = new Date(a.publishedAt).getTime();
      if (!Number.isFinite(ms) || ms < cutoffMs) return false;
      if (isGenericAsset(a.imageUrl)) return false;
      return true;
    });
  }, [exclusivePosts, articles]);

  const filtered = useMemo(() => {
    if (category === 'all') return combinedArticles;
    return combinedArticles.filter((a) => a.category === category);
  }, [combinedArticles, category]);

  // Automatically translate remaining foreign news articles to Arabic when in Arabic mode
  useEffect(() => {
    if (lang !== 'ar' || viewTab !== 'news' || combinedArticles.length === 0) return;

    const pending = combinedArticles
      .filter((a) => {
        if (a.id.startsWith('excl_')) return false;
        const key = `${a.id}:ar`;
        if (
          hasNativeLang(a, 'ar') ||
          hasArabicScript(translationsRef.current[key]?.title) ||
          autoTranslatedRef.current.has(key)
        ) {
          return false;
        }
        return Boolean(a.titleFr || a.title);
      })
      .slice(0, 40);

    if (pending.length === 0) return;

    pending.forEach((a) => autoTranslatedRef.current.add(`${a.id}:ar`));

    let cancelled = false;
    (async () => {
      const batchSize = 2;
      for (let i = 0; i < pending.length && !cancelled; i += batchSize) {
        if (i > 0) {
          await new Promise((r) => setTimeout(r, 180));
        }
        if (cancelled) break;
        const chunk = pending.slice(i, i + batchSize);
        const results = await Promise.all(
          chunk.map(async (article) => {
            const sourceTitle = article.titleFr || article.title;
            const sourceSummary = article.summaryFr || article.summary || sourceTitle;
            const sourceBody = article.bodyFr || article.body || sourceSummary;
            try {
              const tr = await translateNewsArticle({
                title: sourceTitle,
                summary: sourceSummary,
                body: sourceBody,
                targetLang: 'ar',
              });
              return {
                key: `${article.id}:ar`,
                fields: { title: tr.title, summary: tr.summary, body: tr.body },
              };
            } catch {
              return null;
            }
          })
        );
        if (cancelled) break;
        const valid = results.filter((r): r is { key: string; fields: TranslatedFields } => r !== null);
        if (valid.length > 0) {
          setTranslations((prev) => {
            const next = { ...prev };
            for (const item of valid) {
              next[item.key] = item.fields;
            }
            writeTranslationCache(next);
            return next;
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [lang, viewTab, combinedArticles]);

  const leadArticle = filtered[0] || null;
  const secondaryArticles = filtered.slice(1);

  const activeFields = useMemo(() => {
    if (!activeArticle) return null;
    return resolveArticleFields(activeArticle, modalLang, translations);
  }, [activeArticle, modalLang, translations]);

  const activeTextLang: AppLang = useMemo(() => {
    if (!activeArticle) return lang;
    if (hasNativeLang(activeArticle, modalLang) || translations[`${activeArticle.id}:${modalLang}`]) {
      return modalLang;
    }
    return activeArticle.originalLang || 'en';
  }, [activeArticle, lang, modalLang, translations]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-5">
      {/* Header & Category Tabs */}
      <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0A1628] dark:text-white inline-flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-[#1D4ED8] dark:text-sky-400" />
              {t.news.title}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#526277] dark:text-[#94A3B8] mt-1">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#BE123C] dark:text-rose-400">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[#BE123C] dark:bg-rose-400 animate-pulse"
                  aria-hidden="true"
                />
                {t.news.liveUpdates}
              </span>
              {lastUpdatedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {t.news.lastUpdated}: {formatClockTime(lastUpdatedAt, lang)}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
            <div className="inline-flex p-1 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.07]">
              <button
                type="button"
                onClick={() => setViewTab('news')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  viewTab === 'news'
                    ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                    : 'text-[#526277] dark:text-[#94A3B8]'
                }`}
              >
                <Newspaper className="w-3.5 h-3.5" />
                {lang === 'ar' ? 'الأخبار المباشرة' : lang === 'fr' ? 'Actualités' : 'Live News'}
              </button>
              <button
                type="button"
                onClick={() => setViewTab('highlights')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  viewTab === 'highlights'
                    ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                    : 'text-[#526277] dark:text-[#94A3B8]'
                }`}
              >
                <Tv className="w-3.5 h-3.5" />
                {lang === 'ar' ? 'ملخصات الفيديو' : lang === 'fr' ? 'Vidéos' : 'Highlights'}
              </button>
            </div>

            {viewTab === 'news' && (
              <button
                type="button"
                onClick={() => void fetchNews(articles.length > 0)}
                disabled={loading || refreshing}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F3F5F9] dark:bg-[#070D19] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-xs font-bold text-[#0A1628] dark:text-white inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading || refreshing ? 'animate-spin' : ''}`} />
                {t.news.refresh}
              </button>
            )}
          </div>
        </div>

        {/* Live Breaking Headlines Strip */}
        {viewTab === 'news' && articles.length > 0 && (
          <div className="rounded-xl bg-[#070D19] dark:bg-[#070D19] text-white px-3.5 py-2.5 flex items-center gap-3 overflow-x-auto border border-blue-950/50">
            <span className="text-[11px] font-bold text-rose-400 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5">
              <span
                className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse"
                aria-hidden="true"
              />
              {t.news.breakingTicker}
            </span>
            <div className="flex items-center gap-4 min-w-0">
              {articles.slice(0, 3).map((item) => {
                const f = resolveArticleFields(item, lang, translations);
                return (
                  <button
                    key={`ticker-${item.id}`}
                    type="button"
                    onClick={() => openArticle(item)}
                    className="text-xs text-white/90 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {f.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {viewTab === 'news' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-black/[0.05] dark:border-white/[0.06]">
            {(
              [
                { id: 'all', label: t.news.allCategories },
                { id: 'breaking', label: t.news.breakingCat },
                { id: 'transfers', label: t.news.transfersCat },
                { id: 'algeria', label: t.news.algeriaCat },
                { id: 'europe', label: t.news.europeCat },
                { id: 'world', label: t.news.worldCat },
              ] as const
            ).map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                      : 'text-[#526277] dark:text-[#CBD5E1] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Highlights Video Hub OR News Content */}
      {viewTab === 'highlights' ? (
        <HighlightsSection lang={lang} />
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-64 rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] p-12 text-center">
          <p className="text-sm text-[#526277] dark:text-[#94A3B8]">{t.news.empty}</p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Featured Lead Story */}
          {leadArticle &&
            (() => {
              const fields = resolveArticleFields(leadArticle, lang, translations);
              const needsTranslation =
                !hasNativeLang(leadArticle, lang) && !translations[`${leadArticle.id}:${lang}`];
              const isCardTranslating = translatingKey === `${leadArticle.id}:${lang}`;

              return (
                <article
                  onClick={() => openArticle(leadArticle)}
                  className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] overflow-hidden grid grid-cols-1 md:grid-cols-[1.15fr_1fr] cursor-pointer hover:border-[#1D4ED8]/50 dark:hover:border-blue-600/60 transition-colors"
                >
                  <div className="relative h-56 md:h-full min-h-[240px] bg-slate-900 overflow-hidden">
                    <img
                      src={brokenImages[leadArticle.id] ? FALLBACK_IMAGE : safeImageUrl(leadArticle.imageUrl)}
                      alt={fields.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [leadArticle.id]: true }))
                      }
                      className="w-full h-full object-cover object-top"
                    />
                  </div>

                  <div className="p-5 sm:p-6 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#1D4ED8] dark:text-sky-400">
                          {getCategoryLabel(leadArticle, lang)}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-[#526277] dark:text-[#94A3B8]">
                          {formatNewsDate(leadArticle.publishedAt, lang)}
                        </span>
                      </div>

                      <h3 className="font-display text-lg sm:text-xl font-bold text-[#0A1628] dark:text-white leading-snug">
                        {fields.title}
                      </h3>

                      <p className="text-sm text-[#526277] dark:text-[#CBD5E1] leading-relaxed line-clamp-3">
                        {fields.summary}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-black/[0.05] dark:border-white/[0.06] text-xs">
                      <span className="font-semibold text-[#526277] dark:text-[#94A3B8]">
                        {leadArticle.sourceName}
                      </span>

                      <div className="flex items-center gap-3">
                        {needsTranslation && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTranslate(leadArticle, lang);
                            }}
                            disabled={isCardTranslating}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#070D19] hover:bg-blue-50 dark:hover:bg-blue-950/50 text-[#1D4ED8] dark:text-sky-400 font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            {isCardTranslating ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Languages className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {isCardTranslating
                                ? t.news.translating
                                : lang === 'ar'
                                ? t.news.translateToAr
                                : t.news.translateLabel}
                            </span>
                          </button>
                        )}
                        <span className="font-bold text-[#1D4ED8] dark:text-sky-400">
                          {t.news.readMore}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })()}

          {/* Secondary News Grid */}
          {secondaryArticles.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {secondaryArticles.map((article) => {
                const fields = resolveArticleFields(article, lang, translations);
                const needsTranslation =
                  !hasNativeLang(article, lang) && !translations[`${article.id}:${lang}`];
                const isCardTranslating = translatingKey === `${article.id}:${lang}`;

                return (
                  <article
                    key={article.id}
                    onClick={() => openArticle(article)}
                    className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] overflow-hidden flex flex-col cursor-pointer hover:border-[#1D4ED8]/50 dark:hover:border-blue-600/60 transition-colors"
                  >
                    <div className="h-44 bg-slate-900 overflow-hidden shrink-0">
                      <img
                        src={brokenImages[article.id] ? FALLBACK_IMAGE : safeImageUrl(article.imageUrl)}
                        alt={fields.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [article.id]: true }))
                        }
                        className="w-full h-full object-cover object-top"
                      />
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-[#1D4ED8] dark:text-sky-400 truncate">
                            {getCategoryLabel(article, lang)}
                          </span>
                          <span className="font-mono tabular-nums text-[#526277] dark:text-[#94A3B8] shrink-0">
                            {formatNewsDate(article.publishedAt, lang)}
                          </span>
                        </div>

                        <h3 className="text-sm sm:text-base font-bold text-[#0A1628] dark:text-white leading-snug line-clamp-2">
                          {fields.title}
                        </h3>

                        <p className="text-xs text-[#526277] dark:text-[#CBD5E1] leading-relaxed line-clamp-2">
                          {fields.summary}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-black/[0.05] dark:border-white/[0.06] text-[11px]">
                        <span className="font-semibold text-[#526277] dark:text-[#94A3B8] truncate">
                          {article.sourceName}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          {needsTranslation && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTranslate(article, lang);
                              }}
                              disabled={isCardTranslating}
                              className="min-h-[32px] px-2 py-1 rounded-md bg-slate-100 dark:bg-[#070D19] hover:bg-blue-50 dark:hover:bg-blue-950/50 text-[#1D4ED8] dark:text-sky-400 font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              {isCardTranslating ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Languages className="w-3 h-3" />
                              )}
                              <span>{lang === 'ar' ? 'ترجمة' : t.news.translateLabel.replace(':', '')}</span>
                            </button>
                          )}
                          <span className="font-bold text-[#1D4ED8] dark:text-sky-400">
                            {t.news.readMore}
                          </span>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Article Reader Modal */}
      {activeArticle && activeFields && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveArticle(null)}
        >
          <div
            className="w-full sm:max-w-2xl max-h-[88vh] overflow-hidden rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/75 dark:border-white/[0.07] flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-52 sm:h-60 bg-slate-900 shrink-0 overflow-hidden">
              <img
                src={brokenImages[activeArticle.id] ? FALLBACK_IMAGE : safeImageUrl(activeArticle.imageUrl)}
                alt={activeFields.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/30" />
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label={t.match.close}
                className="absolute top-4 end-4 min-h-[40px] min-w-[40px] rounded-xl bg-black/55 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 start-5 end-5 text-white space-y-1">
                <div className="flex items-center gap-2 text-xs text-sky-300 font-semibold">
                  <span>{getCategoryLabel(activeArticle, lang)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-white/85">
                    {formatNewsDate(activeArticle.publishedAt, lang)}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
              {/* Built-in Article Translation Selector */}
              <div className="rounded-xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F3F5F9] dark:bg-[#070D19] p-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#526277] dark:text-[#CBD5E1]">
                  <Languages className="w-4 h-4 text-[#1D4ED8] dark:text-sky-400" />
                  <span>{t.news.translateLabel}</span>
                </div>

                <div className="flex items-center gap-1">
                  {LANG_OPTIONS.map((opt) => {
                    const isActive = activeTextLang === opt.id;
                    const isBusy = translatingKey === `${activeArticle.id}:${opt.id}`;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={Boolean(translatingKey)}
                        onClick={() => handleTranslate(activeArticle, opt.id, true)}
                        className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                            : 'bg-white dark:bg-[#0F172A] text-slate-700 dark:text-slate-200 border border-slate-200/75 dark:border-white/[0.07] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {translateError && (
                <div className="rounded-xl border border-sky-300/70 dark:border-blue-700/50 bg-blue-50 dark:bg-blue-950/30 px-3.5 py-2.5 text-xs text-sky-800 dark:text-sky-200">
                  {translateError}
                </div>
              )}

              <div dir={activeTextLang === 'ar' ? 'rtl' : 'ltr'} className="space-y-3">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-[#526277] dark:text-[#94A3B8]">
                  <span>
                    {translations[`${activeArticle.id}:${activeTextLang}`] ||
                    (activeTextLang === 'ar' &&
                      activeArticle.originalLang !== 'ar' &&
                      Boolean(activeArticle.titleAr))
                      ? t.news.translatedBadge
                      : t.news.originalText}
                  </span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#0A1628] dark:text-white leading-snug">
                  {activeFields.title}
                </h3>
                <p className="text-sm text-[#526277] dark:text-[#CBD5E1] leading-relaxed">
                  {activeFields.body}
                </p>
              </div>

              <div className="pt-4 border-t border-black/[0.05] dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#526277] dark:text-[#94A3B8]">
                  {activeArticle.sourceName}
                </span>
                {safeExternalUrl(activeArticle.externalUrl) && (
                  <a
                    href={safeExternalUrl(activeArticle.externalUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-[#070D19] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {t.news.openSource}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
