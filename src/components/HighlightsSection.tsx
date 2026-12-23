import { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { ExternalLink, Play, Radio, RefreshCw, Tv, X } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { db } from '../lib/firebase';
import {
  loadHighlightsWithFallback,
  loadLiveStreamsWithFallback,
  type HighlightVideo,
  type LiveStreamItem,
} from '../services/sportsClientApi';
import { OFFICIAL_BROADCASTERS } from '../utils/broadcastGuide';
import { getVideoPlayerProps } from '../utils/videoSource';
import { SmartVideoPlayer } from './SmartVideoPlayer';

export { extractYouTubeId } from '../utils/videoSource';

export interface HighlightDoc {
  id: string;
  title: string;
  teams: string;
  competition: string;
  youtubeId: string;
  videoKind?: string;
  videoUrl?: string;
  matchId?: string;
  duration: string;
  channelKey?: string;
  source?: 'admin' | 'live';
}

interface HighlightsSectionProps {
  lang: AppLang;
}

const CHANNEL_FILTERS: Array<{ key: string; ar: string; fr: string; en: string }> = [
  { key: 'all', ar: 'الكل', fr: 'Tout', en: 'All' },
  { key: 'live_tv', ar: 'البث المباشر', fr: 'Direct Live', en: 'Live TV' },
  { key: 'bein', ar: 'ملخصات عربية · beIN', fr: 'beIN SPORTS', en: 'beIN Arabic' },
  { key: 'uefa', ar: 'أبطال أوروبا', fr: 'UEFA', en: 'UEFA' },
  { key: 'eng.1', ar: 'الإنجليزي', fr: 'Premier League', en: 'Premier League' },
  { key: 'esp.1', ar: 'الإسباني', fr: 'La Liga', en: 'La Liga' },
  { key: 'ita.1', ar: 'الإيطالي', fr: 'Serie A', en: 'Serie A' },
  { key: 'ger.1', ar: 'الألماني', fr: 'Bundesliga', en: 'Bundesliga' },
  { key: 'fra.1', ar: 'الفرنسي', fr: 'Ligue 1', en: 'Ligue 1' },
  { key: 'caf', ar: 'أفريقيا · CAF', fr: 'CAF', en: 'CAF Africa' },
];

export function HighlightsSection({ lang }: HighlightsSectionProps) {
  const isAr = lang === 'ar';
  const [adminItems, setAdminItems] = useState<HighlightDoc[]>([]);
  const [liveItems, setLiveItems] = useState<HighlightVideo[]>([]);
  const [officialLiveStreams, setOfficialLiveStreams] = useState<LiveStreamItem[]>([]);
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [loadingAdmin, setLoadingAdmin] = useState(true);
  const [loadingLive, setLoadingLive] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [active, setActive] = useState<HighlightDoc | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'highlights'), orderBy('createdAt', 'desc'), limit(24));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const next: HighlightDoc[] = [];
        snap.forEach((d) => {
          const data = d.data();
          const candidate: HighlightDoc = {
            id: d.id,
            title: String(data.title || ''),
            teams: String(data.teams || ''),
            competition: String(data.competition || ''),
            youtubeId: String(data.youtubeId || ''),
            videoKind: data.videoKind ? String(data.videoKind) : undefined,
            videoUrl: data.videoUrl ? String(data.videoUrl) : undefined,
            matchId: data.matchId ? String(data.matchId) : undefined,
            duration: String(data.duration || ''),
            channelKey: 'admin',
            source: 'admin',
          };
          if (getVideoPlayerProps(candidate)) {
            next.push(candidate);
          }
        });
        setAdminItems(next);
        setLoadingAdmin(false);
      },
      () => {
        setLoadingAdmin(false);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadingLive(true);
    if (channelFilter === 'live_tv') {
      loadLiveStreamsWithFallback()
        .then((list) => {
          if (!cancelled) setOfficialLiveStreams(list);
        })
        .catch(() => {
          if (!cancelled) setOfficialLiveStreams([]);
        })
        .finally(() => {
          if (!cancelled) setLoadingLive(false);
        });
    } else {
      loadHighlightsWithFallback(channelFilter)
        .then((res) => {
          if (!cancelled) setLiveItems(res.videos || []);
        })
        .catch(() => {
          if (!cancelled) setLiveItems([]);
        })
        .finally(() => {
          if (!cancelled) setLoadingLive(false);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [channelFilter, refreshTick]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  const combined = useMemo<HighlightDoc[]>(() => {
    const seen = new Set<string>();
    if (channelFilter === 'live_tv') {
      const liveMapped: HighlightDoc[] = officialLiveStreams.map((v) => ({
        id: v.id,
        title: v.title,
        teams: v.channelName,
        competition: isAr ? 'بث مباشر رسمي' : 'Official Live',
        youtubeId: v.youtubeId,
        videoKind: v.videoKind,
        videoUrl: v.videoUrl,
        duration: isAr ? 'مباشر' : 'LIVE',
        channelKey: 'live_tv',
        source: 'live',
      }));
      const adminStreams = adminItems.filter(
        (item) =>
          item.videoKind === 'mp4' ||
          /مباشر|live|direct/i.test(`${item.title} ${item.competition}`)
      );
      return [...adminStreams, ...liveMapped].filter((item) => {
        const player = getVideoPlayerProps(item);
        if (!player) return false;
        const key = `${player.kind}:${player.src}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    const liveMapped: HighlightDoc[] = liveItems.map((v) => ({
      id: v.id,
      title: v.title,
      teams: v.channelName,
      competition: isAr ? v.competitionAr : v.competitionEn,
      youtubeId: v.youtubeId,
      videoKind: 'youtube',
      duration: '',
      channelKey: v.channelKey,
      source: 'live',
    }));

    const list = channelFilter === 'all' ? [...adminItems, ...liveMapped] : liveMapped;
    return list.filter((item) => {
      const player = getVideoPlayerProps(item);
      if (!player) return false;
      const key = `${player.kind}:${player.src}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [adminItems, liveItems, officialLiveStreams, channelFilter, isAr]);

  const activePlayer = active ? getVideoPlayerProps(active) : null;
  const loading = loadingAdmin && loadingLive;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/75 dark:border-white/[0.07] p-3.5 sm:p-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          {CHANNEL_FILTERS.map((f) => {
            const activeTab = channelFilter === f.key;
            const label = isAr ? f.ar : lang === 'fr' ? f.fr : f.en;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setChannelFilter(f.key)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab
                    ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                    : 'bg-[#F3F5F9] dark:bg-[#070D19] text-[#526277] dark:text-[#CBD5E1] hover:text-[#0A1628] dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setRefreshTick((n) => n + 1)}
          aria-label={isAr ? 'تحديث الأهداف' : 'Refresh goals'}
          className="min-h-[36px] min-w-[36px] rounded-lg bg-[#F3F5F9] dark:bg-[#070D19] text-[#1D4ED8] dark:text-sky-400 inline-flex items-center justify-center shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingLive ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {channelFilter === 'live_tv' && (
        <div className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/75 dark:border-white/[0.07] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-rose-500 animate-pulse" />
            <h3 className="text-sm font-extrabold text-[#0A1628] dark:text-white">
              {isAr ? 'منصات وقنوات البث المباشر الرسمية' : 'Official Live Broadcast Channels'}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {OFFICIAL_BROADCASTERS.map((b) => (
              <a
                key={b.id}
                href={b.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F3F5F9] dark:bg-[#070D19] hover:border-[#1D4ED8]/60 p-3 flex flex-col gap-1 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#0A1628] dark:text-white truncate">
                    {isAr ? b.nameAr : b.nameEn}
                  </span>
                  <ExternalLink className="w-3 h-3 text-[#1D4ED8] dark:text-sky-400 shrink-0" />
                </div>
                <p className="text-[10.5px] text-[#526277] dark:text-[#94A3B8] line-clamp-1">
                  {isAr ? b.descAr : b.descEn}
                </p>
                {b.free && (
                  <span className="text-[10px] font-bold text-[#1D4ED8] dark:text-sky-400">
                    {isAr ? '• متاح مجاناً رسمياً' : '• Free Official'}
                  </span>
                )}
              </a>
            ))}
          </div>
        </div>
      )}

      {loading && combined.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-56 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/75 dark:border-white/[0.07] animate-pulse"
            />
          ))}
        </div>
      ) : combined.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/75 dark:border-white/[0.07] p-10 text-center space-y-2">
          <Tv className="w-10 h-10 text-[#1D4ED8] dark:text-sky-400 mx-auto" />
          <p className="text-sm font-bold text-[#0A1628] dark:text-white">
            {isAr
              ? 'لا توجد ملخصات فيديو حالياً لهذا القسم'
              : lang === 'fr'
              ? 'Aucun résumé vidéo disponible pour le moment'
              : 'No video highlights available right now'}
          </p>
          <p className="text-xs text-[#526277] dark:text-[#94A3B8]">
            {isAr
              ? 'يمكنك إضافة فيديوهات جاهزة (MP4 مباشر، Dailymotion، أو YouTube) من لوحة التحكم ← ملخصات.'
              : 'Admins can publish direct MP4, Dailymotion, or YouTube videos from the Admin Dashboard.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {combined.map((item) => {
            const player = getVideoPlayerProps(item);
            const thumb =
              player?.thumbnailUrl || '/src/assets/images/algeria_stadium_night_1797532198846.jpg';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActive(item)}
                className="group rounded-2xl overflow-hidden bg-white dark:bg-[#0F172A] border border-slate-200/75 dark:border-white/[0.07] hover:border-[#1D4ED8]/60 dark:hover:border-blue-500/50 text-start transition-colors cursor-pointer flex flex-col"
              >
                <div className="relative aspect-video bg-[#070D19] overflow-hidden w-full">
                  <img
                    src={thumb}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/30 group-hover:bg-black/45 transition-colors flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg">
                      <Play className="w-5 h-5 fill-current ms-0.5" />
                    </div>
                  </div>
                  {item.source === 'admin' && (
                    <span className="absolute top-2 start-2 px-2 py-0.5 rounded bg-[#1D4ED8] text-white text-[10px] font-bold">
                      {player?.kind === 'mp4'
                        ? isAr
                          ? 'فيديو مباشر'
                          : 'Direct Video'
                        : isAr
                        ? 'مميز'
                        : 'Featured'}
                    </span>
                  )}
                  {item.duration && (
                    <span className="absolute bottom-2 end-2 px-2 py-0.5 rounded bg-black/80 text-white font-mono text-[11px] font-bold tabular-nums">
                      {item.duration}
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-1.5 flex-1">
                  <p className="text-[11px] font-bold text-[#1D4ED8] dark:text-sky-400 truncate">
                    {item.competition}
                  </p>
                  <h3 className="text-sm font-extrabold text-[#0A1628] dark:text-white leading-snug line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#526277] dark:text-[#94A3B8] truncate">
                    {item.teams}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {active && activePlayer && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 backdrop-blur-xs p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          onClick={() => setActive(null)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl overflow-hidden bg-[#0A1628] border border-white/10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 flex items-center justify-between gap-3 border-b border-white/10 text-white">
              <div className="min-w-0">
                <p className="text-xs text-sky-400 font-bold truncate">
                  {active.competition} · {active.teams}
                </p>
                <h3 className="text-sm font-extrabold truncate">{active.title}</h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {activePlayer.externalUrl && (
                  <a
                    href={activePlayer.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[36px] px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">
                      {activePlayer.kind === 'dailymotion'
                        ? 'Dailymotion'
                        : activePlayer.kind === 'mp4'
                        ? isAr
                          ? 'فتح الفيديو'
                          : 'Open'
                        : 'YouTube'}
                    </span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  aria-label="Close video"
                  className="min-h-[36px] min-w-[36px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="relative aspect-video w-full bg-black">
              <SmartVideoPlayer
                kind={activePlayer.kind}
                src={activePlayer.src}
                isHls={activePlayer.isHls}
                title={active.title}
                autoplay={true}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
