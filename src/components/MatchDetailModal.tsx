import { useEffect, useState } from 'react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { Bell, BellOff, ExternalLink, MapPin, Play, Radio, Share2, SkipForward, Star, Tv, X } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import { db } from '../lib/firebase';
import { getBroadcastChannel, getOfficialWatchLink } from '../utils/broadcastGuide';
import { getVideoPlayerProps } from '../utils/videoSource';
import {
  loadH2HWithFallback,
  loadLiveStreamsWithFallback,
  loadMatchDetailWithFallback,
  loadMatchGoalVideos,
  loadStandingsWithFallback,
  type LiveStreamItem,
  type MatchGoalVideo,
} from '../services/sportsClientApi';
import type {
  CoachInfo,
  CommentaryItem,
  HeadToHeadSummary,
  LeagueId,
  LineupPlayer,
  MatchItem,
  MatchStat,
  StandingRow,
} from '../types/sports';
import { ClubBadge } from './ClubBadge';
import type { EntityDetailPayload } from './EntityDetailModal';
import { LineupPitchView } from './LineupPitchView';
import { MatchChannelsPanel } from './MatchChannelsPanel';
import { MatchFanZone } from './MatchFanZone';
import { ShareMatchModal } from './ShareMatchModal';
import { SmartVideoPlayer } from './SmartVideoPlayer';

interface MatchDetailModalProps {
  lang: AppLang;
  match: MatchItem | null;
  favoriteTeamIds: string[];
  isReminderSet?: boolean;
  onClose: () => void;
  onToggleFavorite: (teamName: string) => void;
  onToggleReminder?: (match: MatchItem) => void;
  onSelectEntity?: (entity: EntityDetailPayload) => void;
}

const STADIUM_IMAGE = '/src/assets/images/algeria_stadium_night_1797532198846.jpg';

export function MatchDetailModal({
  lang,
  match,
  favoriteTeamIds,
  isReminderSet = false,
  onClose,
  onToggleFavorite,
  onToggleReminder,
  onSelectEntity,
}: MatchDetailModalProps) {
  const t = TRANSLATIONS[lang];
  const [innerTab, setInnerTab] = useState<
    'timeline' | 'live' | 'channels' | 'goals' | 'standings' | 'fanZone' | 'stats' | 'h2h' | 'lineups'
  >('timeline');
  const [loadingExtra, setLoadingExtra] = useState(false);
  const [extraStats, setExtraStats] = useState<MatchStat[]>([]);
  const [commentary, setCommentary] = useState<CommentaryItem[]>([]);
  const [homeLineup, setHomeLineup] = useState<string[]>([]);
  const [awayLineup, setAwayLineup] = useState<string[]>([]);
  const [homeLineupPlayers, setHomeLineupPlayers] = useState<LineupPlayer[]>([]);
  const [awayLineupPlayers, setAwayLineupPlayers] = useState<LineupPlayer[]>([]);
  const [homeFormation, setHomeFormation] = useState<string | undefined>();
  const [awayFormation, setAwayFormation] = useState<string | undefined>();
  const [homeCoach, setHomeCoach] = useState<CoachInfo | undefined>();
  const [awayCoach, setAwayCoach] = useState<CoachInfo | undefined>();
  const [standingsRows, setStandingsRows] = useState<StandingRow[]>([]);
  const [loadingStandings, setLoadingStandings] = useState(false);
  const [referee, setReferee] = useState<string | undefined>();
  const [h2h, setH2h] = useState<HeadToHeadSummary | null>(null);
  const [loadingH2h, setLoadingH2h] = useState(false);
  const [h2hCompFilter, setH2hCompFilter] = useState<string>('all');
  const [stadiumImgErr, setStadiumImgErr] = useState(false);
  const [showShareCard, setShowShareCard] = useState(false);
  const [goalVideos, setGoalVideos] = useState<MatchGoalVideo[]>([]);
  const [loadingGoalVideos, setLoadingGoalVideos] = useState(false);
  const [activeGoalVideo, setActiveGoalVideo] = useState<MatchGoalVideo | null>(null);
  const [playerAutoplay, setPlayerAutoplay] = useState(false);
  const [liveStreams, setLiveStreams] = useState<LiveStreamItem[]>([]);
  const [loadingLiveStreams, setLoadingLiveStreams] = useState(false);

  useEffect(() => {
    if (!match) return;
    setInnerTab('timeline');
    setExtraStats(match.stats || []);
    setCommentary([]);
    setHomeLineup([]);
    setAwayLineup([]);
    setHomeLineupPlayers([]);
    setAwayLineupPlayers([]);
    setHomeFormation(undefined);
    setAwayFormation(undefined);
    setHomeCoach(undefined);
    setAwayCoach(undefined);
    setStandingsRows([]);
    setReferee(undefined);
    setH2h(null);
    setH2hCompFilter('all');
    setGoalVideos([]);
    setActiveGoalVideo(null);
    setPlayerAutoplay(false);
    setLoadingGoalVideos(false);
    setLiveStreams([]);
    setLoadingLiveStreams(false);

    let cancelled = false;

    if (match.status === 'live') {
      setLoadingLiveStreams(true);
      loadLiveStreamsWithFallback({ home: match.home.name, away: match.away.name })
        .then((list) => {
          if (!cancelled) setLiveStreams(list);
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setLoadingLiveStreams(false);
        });
    }

    if (match.status !== 'scheduled') {
      setLoadingGoalVideos(true);
      const adminVideosPromise: Promise<MatchGoalVideo[]> = getDocs(
        query(collection(db, 'highlights'), orderBy('createdAt', 'desc'), limit(24))
      )
        .then((snap) => {
          const homeLow = match.home.name.toLowerCase();
          const awayLow = match.away.name.toLowerCase();
          const homeArLow = match.home.nameAr.toLowerCase();
          const awayArLow = match.away.nameAr.toLowerCase();
          const matched: MatchGoalVideo[] = [];
          snap.forEach((d) => {
            const data = d.data();
            const docMatchId = String(data.matchId || '');
            const teamsText = `${String(data.teams || '')} ${String(data.title || '')}`.toLowerCase();
            const exactMatch = docMatchId && docMatchId === match.id;
            const homeHit =
              (homeLow.length >= 3 && teamsText.includes(homeLow)) ||
              (homeArLow.length >= 3 && teamsText.includes(homeArLow));
            const awayHit =
              (awayLow.length >= 3 && teamsText.includes(awayLow)) ||
              (awayArLow.length >= 3 && teamsText.includes(awayArLow));
            if (!exactMatch && !(homeHit && awayHit)) return;
            const ytId = String(data.youtubeId || '');
            const videoKindRaw = String(data.videoKind || 'youtube');
            const videoKind: 'youtube' | 'dailymotion' | 'mp4' =
              videoKindRaw === 'mp4'
                ? 'mp4'
                : videoKindRaw === 'dailymotion'
                ? 'dailymotion'
                : 'youtube';
            const videoUrl = String(data.videoUrl || '');
            const player = getVideoPlayerProps({ videoKind, youtubeId: ytId, videoUrl });
            if (!player) return;
            matched.push({
              id: `adm-${d.id}`,
              youtubeId: ytId,
              videoKind: player.kind,
              videoUrl: player.kind === 'mp4' ? player.src : videoUrl,
              title: String(data.title || ''),
              channelName: String(data.competition || 'ALGERIA SPORTS'),
              duration: String(data.duration || ''),
              publishedLabel: '',
              thumbnailUrl: player.thumbnailUrl || STADIUM_IMAGE,
              isOfficial: true,
              embedVerified: player.kind === 'mp4' || player.kind === 'dailymotion',
            });
          });
          return matched;
        })
        .catch(() => [] as MatchGoalVideo[]);

      Promise.all([adminVideosPromise, loadMatchGoalVideos(match, lang).catch(() => [])])
        .then(([adminVids, autoVids]) => {
          if (cancelled) return;
          const seen = new Set<string>();
          const merged = [...adminVids, ...autoVids].filter((v) => {
            const p = getVideoPlayerProps(v);
            if (!p) return false;
            const key = `${p.kind}:${p.src}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          setGoalVideos(merged);
          setActiveGoalVideo((prev) => {
            if (prev && merged.some((v) => v.id === prev.id)) return prev;
            return merged[0] || null;
          });
          setPlayerAutoplay(false);
        })
        .finally(() => {
          if (!cancelled) setLoadingGoalVideos(false);
        });
    }

    // Always load league standings for the match so tapping any live match shows the table
    setLoadingStandings(true);
    loadStandingsWithFallback(match.leagueId)
      .then((res) => {
        if (!cancelled && Array.isArray(res.rows)) {
          setStandingsRows(res.rows);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingStandings(false);
      });
    const [leaguePart, eventPart] = match.id.split(':');

    const loadFallbackH2h = () => {
      setLoadingH2h(true);
      loadH2HWithFallback(match.home.name, match.away.name, match.leagueId)
        .then((data: HeadToHeadSummary) => {
          if (!cancelled && data && Array.isArray(data.meetings)) {
            setH2h(data);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setLoadingH2h(false);
        });
    };

    const shouldFetchDetail =
      Boolean(eventPart) &&
      (match.source === 'live' ||
        leaguePart === 'dz.2' ||
        leaguePart === 'tun.1' ||
        leaguePart === 'mar.1' ||
        leaguePart === 'qat.1');

    if (shouldFetchDetail && eventPart && leaguePart !== 'dz.1') {
      setLoadingExtra(true);
      loadMatchDetailWithFallback(
        leaguePart as Exclude<LeagueId, 'all'>,
        eventPart,
        match.home.name,
        match.away.name
      )
        .then((data) => {
          if (cancelled) return;
          if (Array.isArray(data.stats) && data.stats.length > 0) {
            setExtraStats(data.stats);
          }
          if (Array.isArray(data.commentary) && data.commentary.length > 0) {
            setCommentary(data.commentary);
          }
          if (Array.isArray(data.homeLineup)) setHomeLineup(data.homeLineup);
          if (Array.isArray(data.awayLineup)) setAwayLineup(data.awayLineup);
          if (Array.isArray(data.homeLineupPlayers)) setHomeLineupPlayers(data.homeLineupPlayers);
          if (Array.isArray(data.awayLineupPlayers)) setAwayLineupPlayers(data.awayLineupPlayers);
          if (data.homeFormation) setHomeFormation(data.homeFormation);
          if (data.awayFormation) setAwayFormation(data.awayFormation);
          if (data.homeCoach) setHomeCoach(data.homeCoach);
          if (data.awayCoach) setAwayCoach(data.awayCoach);
          if (data.referee) setReferee(data.referee);
          if (data.h2h && Array.isArray(data.h2h.meetings) && data.h2h.meetings.length > 0) {
            setH2h(data.h2h);
          } else {
            loadFallbackH2h();
          }
        })
        .catch(() => {
          if (!cancelled) loadFallbackH2h();
        })
        .finally(() => {
          if (!cancelled) setLoadingExtra(false);
        });
    } else {
      loadFallbackH2h();
    }

    return () => {
      cancelled = true;
    };
  }, [match]);

  useEffect(() => {
    if (!match) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [match, onClose]);

  if (!match) return null;

  const homeName = lang === 'ar' ? match.home.nameAr : match.home.name;
  const awayName = lang === 'ar' ? match.away.nameAr : match.away.name;
  const leagueName =
    lang === 'ar'
      ? match.leagueNameAr
      : lang === 'fr'
      ? match.leagueNameFr
      : match.leagueName;

  const statLabels: Record<MatchStat['labelKey'], string> = {
    possession: t.match.possession,
    shots: t.match.shots,
    shotsOnTarget: t.match.shotsOnTarget,
    corners: t.match.corners,
    fouls: t.match.fouls,
    passes: t.match.passes,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] overflow-hidden rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/75 dark:border-white/[0.07] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto my-2.5 shrink-0" />

        {/* Stadium Scoreboard Banner */}
        <div className="relative h-52 sm:h-56 bg-[#0B110E] text-white shrink-0 overflow-hidden">
          {!stadiumImgErr && (
            <img
              src={STADIUM_IMAGE}
              alt={match.venue}
              referrerPolicy="no-referrer"
              onError={() => setStadiumImgErr(true)}
              className="w-full h-full object-cover opacity-60"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/35" />

          <div className="absolute inset-0 p-4 sm:p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-semibold text-sky-300 truncate">
                {leagueName}
                {match.round ? ` · ${match.round}` : ''}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {match.status === 'scheduled' && onToggleReminder && (
                  <button
                    type="button"
                    onClick={() => onToggleReminder(match)}
                    aria-label={
                      lang === 'ar'
                        ? 'تذكير قبل 15 دقيقة من الانطلاق'
                        : 'Remind 15m before kickoff'
                    }
                    className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                      isReminderSet
                        ? 'bg-sky-400 text-[#070D19]'
                        : 'bg-black/45 hover:bg-blue-600/80 text-white'
                    }`}
                  >
                    {isReminderSet ? (
                      <Bell className="w-4 h-4 fill-current" />
                    ) : (
                      <BellOff className="w-4 h-4" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowShareCard(true)}
                  aria-label={lang === 'ar' ? 'مشاركة بطاقة المباراة' : 'Share match card'}
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-black/45 hover:bg-blue-600/80 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.match.close}
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              {/* Home */}
              <div className="flex flex-col items-center text-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onSelectEntity?.({
                      kind: 'club',
                      name: match.home.name,
                      nameAr: match.home.nameAr,
                      shortName: match.home.shortName,
                      logo: match.home.logo,
                      leagueId: match.leagueId,
                    })
                  }
                  className="flex flex-col items-center gap-2 group cursor-pointer"
                >
                  <ClubBadge
                    name={match.home.name}
                    shortName={match.home.shortName}
                    logo={match.home.logo}
                    size="lg"
                  />
                  <span className="text-sm sm:text-base font-bold leading-tight group-hover:text-[#38BDF8] transition-colors underline-offset-4 group-hover:underline">
                    {homeName}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(match.home.name)}
                  aria-label={`Follow ${match.home.name}`}
                  className="p-1 text-sky-400 cursor-pointer"
                >
                  <Star
                    className="w-3.5 h-3.5"
                    fill={favoriteTeamIds.includes(match.home.name) ? 'currentColor' : 'none'}
                  />
                </button>
              </div>

              {/* Score */}
              <div className="text-center px-3">
                {match.status === 'scheduled' ? (
                  <div className="font-mono text-xl sm:text-2xl font-bold tabular-nums">
                    {match.kickoffTime}
                  </div>
                ) : (
                  <div className="font-mono text-3xl sm:text-4xl font-bold tabular-nums tracking-tight">
                    {match.home.score ?? 0} - {match.away.score ?? 0}
                  </div>
                )}
                <div
                  className={`mt-1 text-xs font-mono font-bold ${
                    match.status === 'live' ? 'text-[#E11D48]' : 'text-[#38BDF8]'
                  }`}
                >
                  {match.status === 'live'
                    ? `${t.status.live} ${match.minuteDisplay}`
                    : match.status === 'finished'
                    ? t.status.finished
                    : t.status.scheduled}
                </div>
              </div>

              {/* Away */}
              <div className="flex flex-col items-center text-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onSelectEntity?.({
                      kind: 'club',
                      name: match.away.name,
                      nameAr: match.away.nameAr,
                      shortName: match.away.shortName,
                      logo: match.away.logo,
                      leagueId: match.leagueId,
                    })
                  }
                  className="flex flex-col items-center gap-2 group cursor-pointer"
                >
                  <ClubBadge
                    name={match.away.name}
                    shortName={match.away.shortName}
                    logo={match.away.logo}
                    size="lg"
                  />
                  <span className="text-sm sm:text-base font-bold leading-tight group-hover:text-[#38BDF8] transition-colors underline-offset-4 group-hover:underline">
                    {awayName}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(match.away.name)}
                  aria-label={`Follow ${match.away.name}`}
                  className="p-1 text-sky-400 cursor-pointer"
                >
                  <Star
                    className="w-3.5 h-3.5"
                    fill={favoriteTeamIds.includes(match.away.name) ? 'currentColor' : 'none'}
                  />
                </button>
              </div>
            </div>

            {/* Venue & Broadcast line */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-white/80">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {lang === 'ar' && match.venueAr ? match.venueAr : match.venue}
              </span>
              {(() => {
                const channelLabel = getBroadcastChannel(match, lang);
                return (
                  <button
                    type="button"
                    onClick={() => setInnerTab('channels')}
                    className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 font-semibold cursor-pointer underline-offset-2 hover:underline"
                  >
                    <Tv className="w-3.5 h-3.5" />
                    <span>
                      {channelLabel
                        ? channelLabel
                        : lang === 'ar'
                        ? 'القنوات والترددات'
                        : lang === 'fr'
                        ? 'Chaînes & Fréq.'
                        : 'Channels & Freq.'}
                    </span>
                  </button>
                );
              })()}
              {referee && <span>{referee}</span>}
            </div>

            {match.status !== 'scheduled' && (
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {match.status === 'live' && (
                  <button
                    type="button"
                    onClick={() => setInnerTab('live')}
                    className="min-h-[34px] px-4 rounded-full bg-blue-600 hover:bg-sky-400 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-lg shadow-blue-600/25 cursor-pointer transition-colors"
                  >
                    <Radio className="w-3.5 h-3.5 animate-pulse" />
                    <span>
                      {lang === 'ar'
                        ? 'البث المباشر'
                        : lang === 'fr'
                        ? 'En direct'
                        : 'Live Broadcast'}
                    </span>
                  </button>
                )}
                {((match.home.score ?? 0) + (match.away.score ?? 0) > 0 || goalVideos.length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setInnerTab('goals');
                      if (!activeGoalVideo && goalVideos.length > 0) {
                        setActiveGoalVideo(goalVideos[0]);
                      }
                      if (goalVideos.length > 0) setPlayerAutoplay(true);
                    }}
                    className="min-h-[34px] px-4 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-lg shadow-rose-600/30 cursor-pointer transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>
                      {lang === 'ar'
                        ? `مشاهدة الأهداف${goalVideos.length > 0 ? ` (${goalVideos.length})` : ''}`
                        : lang === 'fr'
                        ? `Voir les buts${goalVideos.length > 0 ? ` (${goalVideos.length})` : ''}`
                        : `Watch Goals${goalVideos.length > 0 ? ` (${goalVideos.length})` : ''}`}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="px-4 sm:px-6 pt-3 border-b border-slate-200/75 dark:border-white/[0.06] flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {(
            [
              { id: 'timeline', label: t.match.timeline },
              ...(match.status === 'live'
                ? [
                    {
                      id: 'live' as const,
                      label:
                        lang === 'ar'
                          ? 'البث المباشر'
                          : lang === 'fr'
                          ? 'Direct'
                          : 'Live',
                    },
                  ]
                : []),
              {
                id: 'channels' as const,
                label:
                  lang === 'ar'
                    ? 'القنوات والترددات'
                    : lang === 'fr'
                    ? 'Chaînes & Fréq.'
                    : 'Channels',
              },
              ...(match.status !== 'scheduled'
                ? [
                    {
                      id: 'goals' as const,
                      label:
                        lang === 'ar'
                          ? `الأهداف${goalVideos.length > 0 ? ` (${goalVideos.length})` : ''}`
                          : lang === 'fr'
                          ? `Buts${goalVideos.length > 0 ? ` (${goalVideos.length})` : ''}`
                          : `Goals${goalVideos.length > 0 ? ` (${goalVideos.length})` : ''}`,
                    },
                  ]
                : []),
              { id: 'standings', label: t.match.standingsTab },
              { id: 'lineups', label: t.match.lineups },
              { id: 'h2h', label: t.match.h2hTab },
              { id: 'stats', label: t.match.stats },
              { id: 'fanZone', label: t.match.fanZoneTab },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setInnerTab(tab.id)}
              className={`min-h-[42px] px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                innerTab === tab.id
                  ? 'border-[#1D4ED8] dark:border-sky-400 text-[#0A1628] dark:text-white'
                  : 'border-transparent text-[#526277] dark:text-[#94A3B8] hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              {tab.id === 'goals' && (
                <Play className="w-3 h-3 text-rose-500 fill-current shrink-0" />
              )}
              {tab.id === 'live' && (
                <Radio className="w-3 h-3 text-blue-600 animate-pulse shrink-0" />
              )}
              {tab.id === 'channels' && (
                <Tv className="w-3 h-3 text-sky-500 dark:text-sky-400 shrink-0" />
              )}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          {loadingExtra && (
            <p className="text-xs text-[#526277] dark:text-[#94A3B8] mb-3">
              {t.match.loadingDetails}
            </p>
          )}

          {(() => {
            const currentVid = activeGoalVideo || goalVideos[0] || null;
            const currentIdx = currentVid ? goalVideos.findIndex((v) => v.id === currentVid.id) : -1;
            const nextVideo = () => {
              if (goalVideos.length < 2) return;
              const nextIdx = (currentIdx + 1) % goalVideos.length;
              setActiveGoalVideo(goalVideos[nextIdx]);
              setPlayerAutoplay(true);
            };
            const playClipForScorer = (playerName?: string) => {
              if (goalVideos.length > 0) {
                const nameLow = (playerName || '').toLowerCase().trim();
                const hit =
                  nameLow.length >= 3
                    ? goalVideos.find((v) => v.title.toLowerCase().includes(nameLow))
                    : undefined;
                setActiveGoalVideo(hit || goalVideos[0]);
                setPlayerAutoplay(true);
              }
              setInnerTab('goals');
            };
            const renderInlineGoalPlayer = (compact = false) => {
              if (!currentVid) return null;
              const player = getVideoPlayerProps(currentVid, { autoplay: playerAutoplay });
              if (!player) return null;
              return (
                <div className="rounded-2xl overflow-hidden bg-black border border-slate-200/85 dark:border-white/[0.1] shadow-lg">
                  <div className="relative aspect-video w-full bg-black">
                    <SmartVideoPlayer
                      key={`${currentVid.id}-${playerAutoplay ? '1' : '0'}`}
                      kind={player.kind}
                      src={player.src}
                      isHls={player.isHls}
                      title={currentVid.title}
                      autoplay={playerAutoplay}
                      poster={currentVid.thumbnailUrl}
                    />
                  </div>
                  <div
                    className={`px-3.5 py-2.5 bg-[#0A1628] text-white flex flex-wrap items-center justify-between gap-2 ${
                      compact ? 'text-[11px]' : 'text-xs'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {currentVid.embedVerified ? (
                          <span className="px-1.5 py-0.5 rounded bg-[#1D4ED8] text-white text-[9.5px] font-bold shrink-0">
                            {lang === 'ar' ? 'يعمل داخل التطبيق' : 'In-App Ready'}
                          </span>
                        ) : currentVid.isOfficial ? (
                          <span className="px-1.5 py-0.5 rounded bg-blue-700 text-white text-[9.5px] font-bold shrink-0">
                            {lang === 'ar' ? 'رسمي' : 'Official'}
                          </span>
                        ) : null}
                        <span className="text-sky-400 font-bold truncate">
                          {currentVid.channelName}
                        </span>
                        {currentVid.duration && (
                          <span className="text-white/60 font-mono text-[10px] shrink-0">
                            {currentVid.duration}
                          </span>
                        )}
                      </div>
                      <p className="font-bold text-white/95 truncate mt-0.5">{currentVid.title}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {goalVideos.length > 1 && (
                        <button
                          type="button"
                          onClick={nextVideo}
                          className="min-h-[32px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <SkipForward className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'ar'
                              ? `مصدر آخر (${(currentIdx >= 0 ? currentIdx : 0) + 1}/${goalVideos.length})`
                              : `Next (${(currentIdx >= 0 ? currentIdx : 0) + 1}/${goalVideos.length})`}
                          </span>
                        </button>
                      )}
                      {player.externalUrl && (
                        <a
                          href={player.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[32px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold inline-flex items-center gap-1 transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>
                            {player.kind === 'dailymotion'
                              ? 'Dailymotion'
                              : player.kind === 'mp4'
                              ? lang === 'ar'
                                ? 'فتح'
                                : 'Open'
                              : lang === 'ar'
                              ? 'فتح على YouTube'
                              : 'YouTube'}
                          </span>
                        </a>
                      )}
                    </div>
                  </div>
                  {!currentVid.embedVerified && player.kind === 'youtube' && (
                    <div className="px-3.5 py-2 bg-[#162238] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-sky-200/90">
                      <span>
                        {lang === 'ar'
                          ? 'بعض قنوات يوتيوب تمنع التشغيل داخل التطبيق — إذا لم يشتغل، اضغط «مصدر آخر» أو «فتح على YouTube».'
                          : 'Some YouTube owners block in-app embeds — tap Next or open directly on YouTube.'}
                      </span>
                      <a
                        href={`https://www.dailymotion.com/search/${encodeURIComponent(
                          `${match.home.name} ${match.away.name} goals`
                        )}/videos`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-300 hover:text-sky-200 font-bold underline shrink-0"
                      >
                        {lang === 'ar' ? 'بحث Dailymotion' : 'Search Dailymotion'}
                      </a>
                    </div>
                  )}
                </div>
              );
            };

            return (
              <>
                {innerTab === 'live' && match.status === 'live' && (() => {
                  const officialWatch = getOfficialWatchLink(match, lang);
                  const adminLiveStream = goalVideos.find(
                    (v) => v.id.startsWith('adm-') && (v.videoKind === 'mp4' || /مباشر|live/i.test(v.title))
                  );
                  const activeLiveSource = adminLiveStream || liveStreams[0] || null;
                  const livePlayer = activeLiveSource ? getVideoPlayerProps(activeLiveSource, { autoplay: false }) : null;
                  return (
                    <div className="space-y-4">
                      <div className="rounded-2xl border border-blue-500/35 bg-blue-50/70 dark:bg-blue-950/45 p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 text-blue-700 dark:text-sky-400 text-xs font-extrabold">
                            <Radio className="w-4 h-4 animate-pulse" />
                            <span>
                              {lang === 'ar'
                                ? `القناة الناقلة الرسمية: ${getBroadcastChannel(match, lang) || officialWatch.label}`
                                : `Official Broadcast: ${getBroadcastChannel(match, lang) || officialWatch.label}`}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#526277] dark:text-[#94A3B8]">
                            {lang === 'ar'
                              ? 'تُبث القنوات الرسمية المجانية أو روابط البث المصرّح بها المضافة من لوحة التحكم مباشرة هنا.'
                              : 'Free official broadcasts and admin-authorized streams play directly here.'}
                          </p>
                        </div>
                        <a
                          href={officialWatch.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] px-4 rounded-xl bg-[#1D4ED8] hover:bg-blue-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'ar'
                              ? `مشاهدة عبر ${officialWatch.label}`
                              : `Watch on ${officialWatch.label}`}
                          </span>
                        </a>
                      </div>

                      {loadingLiveStreams ? (
                        <div className="aspect-video w-full rounded-2xl bg-[#F3F5F9] dark:bg-[#070D19] animate-pulse" />
                      ) : livePlayer && activeLiveSource ? (
                        <div className="rounded-2xl overflow-hidden bg-black border border-slate-200/85 dark:border-white/[0.1] shadow-lg">
                          <div className="relative aspect-video w-full bg-black">
                            <SmartVideoPlayer
                              kind={livePlayer.kind}
                              src={livePlayer.src}
                              isHls={livePlayer.isHls}
                              title={activeLiveSource.title}
                              autoplay={false}
                            />
                          </div>
                          <div className="px-3.5 py-2.5 bg-[#0A1628] text-white flex items-center justify-between gap-2 text-xs">
                            <div className="min-w-0">
                              <span className="inline-flex items-center gap-1 text-rose-400 font-bold text-[10.5px]">
                                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                                {activeLiveSource.channelName}
                              </span>
                              <p className="font-bold truncate">{activeLiveSource.title}</p>
                            </div>
                            {livePlayer.externalUrl && (
                              <a
                                href={livePlayer.externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[30px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>{lang === 'ar' ? 'فتح' : 'Open'}</span>
                              </a>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F1F5FB] dark:bg-[#070D19] p-6 text-center space-y-2.5">
                          <Tv className="w-9 h-9 text-[#1D4ED8] dark:text-sky-400 mx-auto" />
                          <p className="text-sm font-extrabold text-[#0A1628] dark:text-white">
                            {lang === 'ar'
                              ? 'لا يتوفر بث مباشر مجاني مفتوح لهذه المباراة حالياً'
                              : 'No free open live stream is currently available for this match'}
                          </p>
                          <p className="text-xs text-[#526277] dark:text-[#94A3B8] max-w-md mx-auto">
                            {lang === 'ar'
                              ? 'يمكنك متابعة النتيجة والأحداث دقيقة بدقيقة داخل التطبيق، أو المشاهدة عبر القناة الناقلة الرسمية أعلاه. وبمجرد انتهاء المباراة ستظهر أهدافها تلقائياً في تبويب «الأهداف».'
                              : 'Follow live minute-by-minute updates here, or tune in via the official broadcaster above.'}
                          </p>
                          <div className="flex flex-wrap justify-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setInnerTab('timeline')}
                              className="min-h-[36px] px-4 rounded-xl bg-[#1D4ED8] hover:bg-blue-600 text-white text-xs font-bold cursor-pointer"
                            >
                              {lang === 'ar' ? 'متابعة الأحداث مباشرة' : 'Live Commentary'}
                            </button>
                            <a
                              href={officialWatch.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[36px] px-4 rounded-xl bg-[#171D26] hover:bg-[#1E2633] text-white text-xs font-bold inline-flex items-center gap-1.5"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>{officialWatch.label}</span>
                            </a>
                          </div>
                        </div>
                      )}
                      <div className="pt-2">
                        <MatchChannelsPanel lang={lang} match={match} />
                      </div>
                    </div>
                  );
                })()}
                {innerTab === 'channels' && (
                  <MatchChannelsPanel lang={lang} match={match} />
                )}
                {innerTab === 'goals' && match.status !== 'scheduled' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-extrabold text-[#0A1628] dark:text-white">
                          {lang === 'ar'
                            ? `مشاهدة أهداف ${homeName} × ${awayName}`
                            : lang === 'fr'
                            ? `Buts & Résumé : ${homeName} vs ${awayName}`
                            : `Watch Goals: ${homeName} vs ${awayName}`}
                        </h4>
                        <p className="text-xs text-[#526277] dark:text-[#94A3B8] mt-0.5">
                          {lang === 'ar'
                            ? 'شاهد الأهداف مباشرة داخل المباراة — وإذا لم يعمل فيديو اضغط «مصدر آخر»'
                            : 'Watch goals right inside the match — tap Next if a clip is restricted'}
                        </p>
                      </div>
                      <a
                        href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                          lang === 'ar'
                            ? `أهداف مباراة ${homeName} و ${awayName} ملخص`
                            : `${match.home.name} vs ${match.away.name} highlights goals`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[34px] px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'المزيد على YouTube' : 'More on YouTube'}</span>
                      </a>
                    </div>

                    {loadingGoalVideos ? (
                      <div className="space-y-3" aria-busy="true">
                        <div className="aspect-video w-full rounded-2xl bg-[#F3F5F9] dark:bg-[#070D19] animate-pulse" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="h-20 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] animate-pulse" />
                          <div className="h-20 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] animate-pulse" />
                        </div>
                      </div>
                    ) : goalVideos.length === 0 ? (
                      <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F1F5FB] dark:bg-[#070D19] p-8 text-center space-y-3">
                        <Play className="w-9 h-9 text-rose-500 mx-auto" />
                        <p className="text-sm font-bold text-[#0A1628] dark:text-white">
                          {lang === 'ar'
                            ? 'لم تُنشر فيديوهات الأهداف بعد لهذا اللقاء'
                            : 'No goal videos published yet for this match'}
                        </p>
                        <a
                          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                            lang === 'ar'
                              ? `أهداف مباراة ${homeName} و ${awayName} ملخص`
                              : `${match.home.name} vs ${match.away.name} highlights goals`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          {lang === 'ar' ? 'ابحث عن الأهداف في YouTube' : 'Search Goals on YouTube'}
                        </a>
                      </div>
                    ) : (
                      <>
                        {renderInlineGoalPlayer(false)}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {goalVideos.map((vid) => {
                            const selected = currentVid?.id === vid.id;
                            return (
                              <button
                                key={vid.id}
                                type="button"
                                onClick={() => {
                                  setActiveGoalVideo(vid);
                                  setPlayerAutoplay(true);
                                }}
                                className={`group rounded-xl overflow-hidden text-start flex items-center gap-2.5 p-2 border cursor-pointer transition-colors ${
                                  selected
                                    ? 'bg-blue-50/70 dark:bg-blue-950/45 border-[#1D4ED8] dark:border-sky-500'
                                    : 'bg-[#F1F5FB] dark:bg-[#070D19] border-slate-200/75 dark:border-white/[0.07] hover:border-rose-500/50'
                                }`}
                              >
                                <div className="relative w-28 aspect-video rounded-lg overflow-hidden bg-black shrink-0">
                                  <img
                                    src={vid.thumbnailUrl || STADIUM_IMAGE}
                                    alt={vid.title}
                                    loading="lazy"
                                    className="w-full h-full object-cover"
                                  />
                                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                                    <div
                                      className={`w-7 h-7 rounded-full flex items-center justify-center ${
                                        selected ? 'bg-[#1D4ED8]' : 'bg-rose-600'
                                      } text-white`}
                                    >
                                      <Play className="w-3.5 h-3.5 fill-current ms-0.5" />
                                    </div>
                                  </div>
                                  {vid.duration && (
                                    <span className="absolute bottom-1 end-1 px-1 rounded bg-black/80 text-white font-mono text-[9px] font-bold tabular-nums">
                                      {vid.duration}
                                    </span>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <p className="text-[11.5px] font-extrabold text-[#0A1628] dark:text-white line-clamp-2 leading-snug">
                                    {vid.title}
                                  </p>
                                  <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#526277] dark:text-[#94A3B8]">
                                    <span className="text-[#1D4ED8] dark:text-sky-400 truncate">
                                      {vid.isOfficial ? '✓ ' : ''}
                                      {vid.channelName}
                                    </span>
                                    {vid.publishedLabel && (
                                      <span className="shrink-0">{vid.publishedLabel}</span>
                                    )}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {innerTab === 'timeline' && (
                  <>
                    {match.status !== 'scheduled' && (
                      <div className="mb-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#0A1628] dark:text-white inline-flex items-center gap-1.5">
                            <Play className="w-3.5 h-3.5 text-rose-500 fill-current" />
                            {lang === 'ar'
                              ? 'شاهد الأهداف مباشرة داخل المباراة'
                              : lang === 'fr'
                              ? 'Regarder les buts dans le match'
                              : 'Watch Goals Inside the Match'}
                          </span>
                          {goalVideos.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setInnerTab('goals')}
                              className="min-h-[28px] px-2.5 rounded-lg bg-[#F3F5F9] dark:bg-[#171D26] border border-slate-200/75 dark:border-white/[0.08] text-[11px] font-bold text-[#1D4ED8] dark:text-sky-400 cursor-pointer"
                            >
                              {lang === 'ar'
                                ? `كل الفيديوهات (${goalVideos.length})`
                                : `All videos (${goalVideos.length})`}
                            </button>
                          )}
                        </div>

                        {loadingGoalVideos ? (
                          <div className="aspect-video w-full rounded-2xl bg-[#F3F5F9] dark:bg-[#070D19] animate-pulse" />
                        ) : goalVideos.length > 0 ? (
                          <>
                            {renderInlineGoalPlayer(true)}
                            {goalVideos.length > 1 && (
                              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                                {goalVideos.slice(0, 6).map((vid, idx) => {
                                  const selected = currentVid?.id === vid.id;
                                  return (
                                    <button
                                      key={vid.id}
                                      type="button"
                                      onClick={() => {
                                        setActiveGoalVideo(vid);
                                        setPlayerAutoplay(true);
                                      }}
                                      className={`min-h-[32px] px-2.5 rounded-lg text-[10.5px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 border cursor-pointer transition-colors ${
                                        selected
                                          ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                                          : 'bg-[#F3F5F9] dark:bg-[#171D26] border-slate-200/75 dark:border-white/[0.07] text-[#0A1628] dark:text-white'
                                      }`}
                                    >
                                      <Play className="w-2.5 h-2.5 fill-current" />
                                      <span>
                                        {vid.videoKind === 'dailymotion'
                                          ? `Dailymotion ${idx + 1}`
                                          : `${vid.channelName.slice(0, 18)}${
                                              vid.duration ? ` · ${vid.duration}` : ''
                                            }`}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="rounded-xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F1F5FB] dark:bg-[#070D19] px-3.5 py-2.5 flex items-center justify-between gap-2">
                            <span className="text-[11px] text-[#526277] dark:text-[#94A3B8]">
                              {lang === 'ar'
                                ? 'لم تتوفر لقطات تلقائية بعد لهذه المباراة.'
                                : 'No automatic goal clips yet for this match.'}
                            </span>
                            <a
                              href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                                lang === 'ar'
                                  ? `أهداف مباراة ${homeName} و ${awayName} ملخص`
                                  : `${match.home.name} vs ${match.away.name} highlights goals`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[28px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>YouTube</span>
                            </a>
                          </div>
                        )}
                      </div>
                    )}

                    {match.events.length === 0 ? (
                      <p className="text-sm text-[#526277] dark:text-[#94A3B8] text-center py-6">
                        {t.match.noEvents}
                      </p>
                    ) : (
                      <ul className="space-y-2.5">
                        {match.events.map((ev) => {
                          const typeLabel =
                            ev.type === 'goal'
                              ? t.match.goal
                              : ev.type === 'yellow'
                              ? t.match.yellowCard
                              : ev.type === 'red'
                              ? t.match.redCard
                              : t.match.substitution;
                          const sideLabel = ev.teamSide === 'home' ? homeName : awayName;
                          return (
                            <li
                              key={ev.id}
                              className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/75/70 dark:border-white/[0.06] text-sm"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="font-mono text-xs font-bold tabular-nums text-[#1D4ED8] dark:text-sky-400 w-10 shrink-0">
                                  {ev.minute}
                                </span>
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onSelectEntity?.({
                                        kind: 'player',
                                        name: ev.playerName,
                                        club: ev.teamSide === 'home' ? match.home.name : match.away.name,
                                        clubAr: ev.teamSide === 'home' ? match.home.nameAr : match.away.nameAr,
                                        scored: ev.type === 'goal',
                                        yellowCard: ev.type === 'yellow',
                                        redCard: ev.type === 'red',
                                      })
                                    }
                                    className="font-bold text-[#0A1628] dark:text-white hover:text-[#1D4ED8] dark:hover:text-[#38BDF8] truncate block text-start cursor-pointer transition-colors"
                                  >
                                    {ev.playerName}
                                  </button>
                                  <p className="text-xs text-[#526277] dark:text-[#94A3B8] truncate">
                                    {typeLabel} · {sideLabel}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {ev.type === 'goal' && goalVideos.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => playClipForScorer(ev.playerName)}
                                    className="min-h-[28px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                  >
                                    <Play className="w-3 h-3 fill-current" />
                                    <span>{lang === 'ar' ? 'شاهد' : 'Watch'}</span>
                                  </button>
                                )}
                                <span
                                  className={`text-xs font-bold shrink-0 ${
                                    ev.type === 'goal'
                                      ? 'text-[#1D4ED8] dark:text-sky-400'
                                      : ev.type === 'red'
                                      ? 'text-[#BE123C] dark:text-rose-400'
                                      : 'text-sky-600 dark:text-sky-400'
                                  }`}
                                >
                                  {typeLabel}
                                </span>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}

              {/* Live Minute-by-Minute Commentary */}
              {commentary.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-200/75 dark:border-white/[0.06] space-y-2.5">
                  <h4 className="text-xs font-bold text-[#526277] dark:text-[#94A3B8]">
                    {t.match.minuteByMinute}
                  </h4>
                  <ul className="space-y-2">
                    {commentary.map((item) => (
                      <li
                        key={item.id}
                        className={`px-3.5 py-2.5 rounded-xl border text-xs leading-relaxed flex items-start gap-3 ${
                          item.isGoal
                            ? 'bg-blue-50/70 dark:bg-blue-950/45 border-[#1D4ED8]/35 dark:border-blue-700/50 text-[#0A1628] dark:text-white font-semibold'
                            : 'bg-[#F1F5FB] dark:bg-[#070D19] border-slate-200/75/70 dark:border-white/[0.06] text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="font-mono font-bold tabular-nums text-[#1D4ED8] dark:text-sky-400 shrink-0 w-9">
                          {item.minute}
                        </span>
                        <span className="flex-1">{item.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {/* Compact H2H Quick-Glance Card */}
              {h2h && h2h.totalMeetings > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-200/75 dark:border-white/[0.06]">
                  <div className="rounded-xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F1F5FB] dark:bg-[#070D19] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0A1628] dark:text-white">
                        {t.match.h2hTitle}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-[#526277] dark:text-[#CBD5E1] mt-0.5">
                        <span className="text-[#1D4ED8] dark:text-sky-400 font-bold">
                          {h2h.homeWins}
                        </span>{' '}
                        · {h2h.draws} ·{' '}
                        <span className="text-[#BE123C] dark:text-rose-400 font-bold">
                          {h2h.awayWins}
                        </span>{' '}
                        <span className="text-slate-400 font-sans">
                          ({h2h.totalMeetings} {t.match.h2hMeetings})
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInnerTab('h2h')}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200/75 dark:border-blue-900/70 text-xs font-bold text-[#1D4ED8] dark:text-sky-400 hover:bg-blue-50 dark:hover:bg-blue-950/45 transition-colors cursor-pointer shrink-0"
                    >
                      {t.match.h2hViewFull}
                    </button>
                  </div>
                </div>
              )}
              {/* Instant League Standings Quick-Glance Card */}
              {standingsRows.length > 0 && (() => {
                const matchTeam = (row: StandingRow, teamName: string, shortName: string) => {
                  const rn = row.teamName.toLowerCase();
                  const tn = teamName.toLowerCase();
                  return (
                    rn === tn ||
                    rn.includes(tn) ||
                    tn.includes(rn) ||
                    (row.shortName && row.shortName.toLowerCase() === shortName.toLowerCase())
                  );
                };
                const hRow = standingsRows.find((r) =>
                  matchTeam(r, match.home.name, match.home.shortName)
                );
                const aRow = standingsRows.find((r) =>
                  matchTeam(r, match.away.name, match.away.shortName)
                );
                if (!hRow && !aRow) return null;
                return (
                  <div className="mt-5 pt-4 border-t border-slate-200/75 dark:border-white/[0.06]">
                    <div className="rounded-xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F1F5FB] dark:bg-[#070D19] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#0A1628] dark:text-white">
                          {t.match.standingsQuickTitle}
                        </p>
                        <button
                          type="button"
                          onClick={() => setInnerTab('standings')}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19] text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          {t.match.standingsQuickBtn}
                        </button>
                      </div>
                      <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06] text-xs">
                        {[hRow, aRow].filter(Boolean).map((row) => (
                          <div
                            key={row!.teamId}
                            className="py-2 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono font-bold tabular-nums text-[#1D4ED8] dark:text-sky-400 w-5 shrink-0">
                                {row!.rank}
                              </span>
                              <span className="font-bold text-[#0A1628] dark:text-white break-words">
                                {lang === 'ar' ? row!.teamNameAr : row!.teamName}
                              </span>
                            </div>
                            <span className="font-mono font-bold tabular-nums text-[#0A1628] dark:text-white shrink-0">
                              {row!.points} {t.standings.points}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}
                  </>
                )}
              </>
            );
          })()}

          {innerTab === 'standings' && (
            <div className="space-y-3">
              {loadingStandings ? (
                <div className="space-y-2" aria-busy="true">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div
                      key={n}
                      className="h-10 rounded-xl bg-slate-100 dark:bg-[#070D19] animate-pulse"
                    />
                  ))}
                </div>
              ) : standingsRows.length === 0 ? (
                <p className="text-sm text-[#526277] dark:text-[#94A3B8] text-center py-8">
                  {t.standings.emptyTable}
                </p>
              ) : (
                <div className="rounded-xl border border-slate-200/75 dark:border-white/[0.07] overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F3F5F9] dark:bg-[#162238] border-b border-slate-200/75 dark:border-white/[0.06] flex items-center justify-between text-xs font-bold text-[#0A1628] dark:text-white">
                    <span>{leagueName}</span>
                    <span className="font-mono text-[11px] text-[#526277] dark:text-[#94A3B8]">
                      {standingsRows.length}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200/75/70 dark:border-white/[0.06] text-[#526277] dark:text-[#94A3B8] font-semibold">
                          <th className="py-2.5 px-2.5 text-center w-9">{t.standings.rank}</th>
                          <th className="py-2.5 px-2.5 text-start">{t.standings.club}</th>
                          <th className="py-2.5 px-2 text-center font-mono">{t.standings.played}</th>
                          <th className="py-2.5 px-2 text-center font-mono hidden sm:table-cell">
                            {t.standings.won}
                          </th>
                          <th className="py-2.5 px-2 text-center font-mono hidden sm:table-cell">
                            {t.standings.drawn}
                          </th>
                          <th className="py-2.5 px-2 text-center font-mono hidden sm:table-cell">
                            {t.standings.lost}
                          </th>
                          <th className="py-2.5 px-2 text-center font-mono">{t.standings.gd}</th>
                          <th className="py-2.5 px-3 text-center font-mono font-bold text-[#0A1628] dark:text-white">
                            {t.standings.points}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                        {standingsRows.map((row) => {
                          const rn = row.teamName.toLowerCase();
                          const hn = match.home.name.toLowerCase();
                          const an = match.away.name.toLowerCase();
                          const isHome =
                            rn === hn ||
                            rn.includes(hn) ||
                            hn.includes(rn) ||
                            (row.shortName &&
                              row.shortName.toLowerCase() === match.home.shortName.toLowerCase());
                          const isAway =
                            rn === an ||
                            rn.includes(an) ||
                            an.includes(rn) ||
                            (row.shortName &&
                              row.shortName.toLowerCase() === match.away.shortName.toLowerCase());
                          const rowBg = isHome
                            ? 'bg-blue-50/90 dark:bg-blue-950/45 font-bold'
                            : isAway
                            ? 'bg-rose-50/75 dark:bg-rose-950/35 font-bold'
                            : '';

                          return (
                            <tr key={row.teamId} className={rowBg}>
                              <td className="py-2.5 px-2.5 text-center font-mono tabular-nums font-bold text-[#526277] dark:text-[#CBD5E1]">
                                {row.rank}
                              </td>
                              <td className="py-2.5 px-2.5 text-start">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSelectEntity?.({
                                      kind: 'club',
                                      name: row.teamName,
                                      nameAr: row.teamNameAr,
                                      shortName: row.shortName,
                                      logo: row.logo,
                                      leagueId: match.leagueId,
                                      standing: row,
                                    })
                                  }
                                  className="flex items-center gap-2 min-w-0 text-start cursor-pointer hover:text-[#1D4ED8] dark:hover:text-sky-400"
                                >
                                  <ClubBadge
                                    name={row.teamName}
                                    shortName={row.shortName}
                                    logo={row.logo}
                                    size="sm"
                                  />
                                  <span className="text-[#0A1628] dark:text-white leading-snug break-words">
                                    {lang === 'ar' ? row.teamNameAr : row.teamName}
                                  </span>
                                </button>
                              </td>
                              <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#526277] dark:text-[#CBD5E1]">
                                {row.played}
                              </td>
                              <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#526277] dark:text-[#CBD5E1] hidden sm:table-cell">
                                {row.won}
                              </td>
                              <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#526277] dark:text-[#CBD5E1] hidden sm:table-cell">
                                {row.drawn}
                              </td>
                              <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#526277] dark:text-[#CBD5E1] hidden sm:table-cell">
                                {row.lost}
                              </td>
                              <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#526277] dark:text-[#CBD5E1]">
                                {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-[#1D4ED8] dark:text-sky-400">
                                {row.points}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {innerTab === 'fanZone' && <MatchFanZone lang={lang} match={match} />}

          {innerTab === 'stats' && (
            <>
              {extraStats.length === 0 ? (
                <p className="text-sm text-[#526277] dark:text-[#94A3B8] text-center py-8">
                  {t.match.noStats}
                </p>
              ) : (
                <div className="space-y-4">
                  {extraStats.map((stat) => (
                    <div key={stat.labelKey} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="font-mono tabular-nums text-[#0A1628] dark:text-white">
                          {stat.home}
                        </span>
                        <span className="text-[#526277] dark:text-[#94A3B8]">
                          {statLabels[stat.labelKey]}
                        </span>
                        <span className="font-mono tabular-nums text-[#0A1628] dark:text-white">
                          {stat.away}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-[#070D19] overflow-hidden flex">
                        <div
                          className="h-full bg-[#1D4ED8] dark:bg-sky-400 transition-all"
                          style={{ width: `${stat.homePct}%` }}
                        />
                        <div
                          className="h-full bg-slate-400 dark:bg-slate-600 transition-all"
                          style={{ width: `${stat.awayPct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {innerTab === 'h2h' && (
            <div className="space-y-5">
              {loadingH2h ? (
                <div className="space-y-3" aria-busy="true">
                  <div className="h-24 rounded-xl bg-slate-100 dark:bg-[#070D19] animate-pulse" />
                  <div className="h-40 rounded-xl bg-slate-100 dark:bg-[#070D19] animate-pulse" />
                </div>
              ) : !h2h || h2h.meetings.length === 0 ? (
                <p className="text-sm text-[#526277] dark:text-[#94A3B8] text-center py-8">
                  {t.match.h2hNoHistory}
                </p>
              ) : (
                <>
                  {/* Modern H2H Win/Draw/Win Balance Card */}
                  <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F1F5FB] dark:bg-[#070D19] p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between text-xs font-bold text-[#526277] dark:text-[#94A3B8]">
                      <span>{t.match.h2hTitle}</span>
                      <span className="font-mono tabular-nums">
                        {h2h.totalMeetings} {t.match.h2hMeetings}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 items-center gap-2 text-center">
                      <div className="flex flex-col items-center">
                        <ClubBadge
                          name={match.home.name}
                          shortName={match.home.shortName}
                          logo={match.home.logo}
                          size="sm"
                        />
                        <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#1D4ED8] dark:text-sky-400 mt-1.5">
                          {h2h.homeWins}
                        </p>
                        <p className="text-xs font-semibold text-[#0A1628] dark:text-white truncate max-w-full mt-0.5">
                          {homeName}
                        </p>
                        <p className="text-[11px] text-[#526277] dark:text-[#94A3B8]">
                          {t.match.h2hWins}
                        </p>
                      </div>

                      <div>
                        <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#526277] dark:text-[#CBD5E1]">
                          {h2h.draws}
                        </p>
                        <p className="text-xs font-semibold text-[#526277] dark:text-[#94A3B8] mt-1">
                          {t.match.h2hDraws}
                        </p>
                      </div>

                      <div className="flex flex-col items-center">
                        <ClubBadge
                          name={match.away.name}
                          shortName={match.away.shortName}
                          logo={match.away.logo}
                          size="sm"
                        />
                        <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#BE123C] dark:text-rose-400 mt-1.5">
                          {h2h.awayWins}
                        </p>
                        <p className="text-xs font-semibold text-[#0A1628] dark:text-white truncate max-w-full mt-0.5">
                          {awayName}
                        </p>
                        <p className="text-[11px] text-[#526277] dark:text-[#94A3B8]">
                          {t.match.h2hWins}
                        </p>
                      </div>
                    </div>

                    {/* 3-Segment Distribution Bar */}
                    {(() => {
                      const total = h2h.totalMeetings || 1;
                      const homePct = (h2h.homeWins / total) * 100;
                      const drawPct = (h2h.draws / total) * 100;
                      const awayPct = (h2h.awayWins / total) * 100;
                      return (
                        <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex gap-0.5">
                          {homePct > 0 && (
                            <div
                              className="h-full bg-[#1D4ED8] dark:bg-sky-400 transition-all"
                              style={{ width: `${homePct}%` }}
                            />
                          )}
                          {drawPct > 0 && (
                            <div
                              className="h-full bg-slate-400 dark:bg-[#F3F5F9]0 transition-all"
                              style={{ width: `${drawPct}%` }}
                            />
                          )}
                          {awayPct > 0 && (
                            <div
                              className="h-full bg-[#BE123C] dark:bg-rose-500 transition-all"
                              style={{ width: `${awayPct}%` }}
                            />
                          )}
                        </div>
                      );
                    })()}

                    {/* Recent H2H Streak Strip */}
                    {h2h.recentTrend && h2h.recentTrend.length > 0 && (
                      <div className="pt-2 border-t border-slate-200/75/70 dark:border-white/[0.06] flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#526277] dark:text-[#94A3B8]">
                          {t.match.h2hRecentStreak}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {h2h.recentTrend.map((outcome, idx) => (
                            <span
                              key={idx}
                              className={`px-2 h-6 rounded-md font-mono text-[11px] font-bold inline-flex items-center justify-center ${
                                outcome === 'home'
                                  ? 'bg-blue-100 text-[#1D4ED8] dark:bg-blue-950/55 dark:text-sky-400'
                                  : outcome === 'away'
                                  ? 'bg-rose-100 text-[#BE123C] dark:bg-rose-950 dark:text-rose-400'
                                  : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {outcome === 'home'
                                ? match.home.shortName
                                : outcome === 'away'
                                ? match.away.shortName
                                : '='}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Detailed 6-Metric H2H Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-slate-200/75 dark:border-white/[0.06] bg-[#F1F5FB] dark:bg-[#070D19] p-3.5">
                      <p className="text-[11px] font-medium text-[#526277] dark:text-[#94A3B8]">
                        {t.match.h2hTotalGoals}
                      </p>
                      <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1628] dark:text-white">
                        {h2h.homeGoals} : {h2h.awayGoals}
                      </p>
                      {h2h.avgHomeGoals && h2h.avgAwayGoals && (
                        <p className="font-mono text-[11px] tabular-nums text-[#526277] dark:text-[#94A3B8] mt-0.5">
                          {h2h.avgHomeGoals} / {h2h.avgAwayGoals} {t.match.h2hPerMatch}
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200/75 dark:border-white/[0.06] bg-[#F1F5FB] dark:bg-[#070D19] p-3.5">
                      <p className="text-[11px] font-medium text-[#526277] dark:text-[#94A3B8]">
                        {t.match.h2hAvgGoals}
                      </p>
                      <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#1D4ED8] dark:text-sky-400">
                        {h2h.avgGoalsPerMatch}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200/75 dark:border-white/[0.06] bg-[#F1F5FB] dark:bg-[#070D19] p-3.5">
                      <p className="text-[11px] font-medium text-[#526277] dark:text-[#94A3B8]">
                        {t.match.h2hCleanSheets}
                      </p>
                      <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1628] dark:text-white">
                        {h2h.cleanSheetsHome} / {h2h.cleanSheetsAway}
                      </p>
                    </div>

                    {typeof h2h.bothScoredPct === 'number' && (
                      <div className="rounded-xl border border-slate-200/75 dark:border-white/[0.06] bg-[#F1F5FB] dark:bg-[#070D19] p-3.5">
                        <p className="text-[11px] font-medium text-[#526277] dark:text-[#94A3B8]">
                          {t.match.h2hBtts}
                        </p>
                        <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1628] dark:text-white">
                          {h2h.bothScoredPct}%
                        </p>
                      </div>
                    )}

                    {typeof h2h.over25Pct === 'number' && (
                      <div className="rounded-xl border border-slate-200/75 dark:border-white/[0.06] bg-[#F1F5FB] dark:bg-[#070D19] p-3.5">
                        <p className="text-[11px] font-medium text-[#526277] dark:text-[#94A3B8]">
                          {t.match.h2hOver25}
                        </p>
                        <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#1D4ED8] dark:text-sky-400">
                          {h2h.over25Pct}%
                        </p>
                      </div>
                    )}

                    {h2h.biggestWin && (
                      <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200/75 dark:border-white/[0.06] bg-[#F1F5FB] dark:bg-[#070D19] p-3.5">
                        <p className="text-[11px] font-medium text-[#526277] dark:text-[#94A3B8]">
                          {t.match.h2hBiggestWin}
                        </p>
                        <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1628] dark:text-white">
                          {h2h.biggestWin.score}
                        </p>
                        <p className="text-[11px] font-semibold text-[#526277] dark:text-[#94A3B8] truncate">
                          {lang === 'ar'
                            ? h2h.biggestWin.winnerTeamAr
                            : h2h.biggestWin.winnerTeam}{' '}
                          · {h2h.biggestWin.date}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Historical Meetings List with Competition Filter */}
                  {(() => {
                    const competitions = Array.from(
                      new Set(h2h.meetings.map((m) => m.competition))
                    );
                    const filteredMeetings =
                      h2hCompFilter === 'all'
                        ? h2h.meetings
                        : h2h.meetings.filter((m) => m.competition === h2hCompFilter);

                    return (
                      <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] overflow-hidden">
                        <div className="px-4 py-3 bg-[#F1F5FB] dark:bg-[#162238] border-b border-slate-200/75 dark:border-white/[0.06] space-y-2.5">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-[#0A1628] dark:text-white">
                              {t.match.h2hHistoryTitle}
                            </h4>
                            <span className="font-mono text-xs tabular-nums text-[#526277] dark:text-[#94A3B8]">
                              {filteredMeetings.length}
                            </span>
                          </div>

                          {competitions.length > 1 && (
                            <div className="flex items-center gap-1.5 overflow-x-auto">
                              <button
                                type="button"
                                onClick={() => setH2hCompFilter('all')}
                                className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                  h2hCompFilter === 'all'
                                    ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                                    : 'bg-white dark:bg-[#0F172A] text-[#526277] dark:text-[#CBD5E1] border border-slate-200/75 dark:border-white/[0.07]'
                                }`}
                              >
                                {t.match.h2hAllCompetitions}
                              </button>
                              {competitions.map((comp) => {
                                const sample = h2h.meetings.find(
                                  (m) => m.competition === comp
                                );
                                const compLabel =
                                  lang === 'ar' && sample?.competitionAr
                                    ? sample.competitionAr
                                    : comp;
                                return (
                                  <button
                                    key={comp}
                                    type="button"
                                    onClick={() => setH2hCompFilter(comp)}
                                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                      h2hCompFilter === comp
                                        ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                                        : 'bg-white dark:bg-[#0F172A] text-[#526277] dark:text-[#CBD5E1] border border-slate-200/75 dark:border-white/[0.07]'
                                    }`}
                                  >
                                    {compLabel}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <ul className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                          {filteredMeetings.map((m) => {
                            const mHome = lang === 'ar' ? m.homeTeamAr : m.homeTeam;
                            const mAway = lang === 'ar' ? m.awayTeamAr : m.awayTeam;
                            const mComp = lang === 'ar' ? m.competitionAr : m.competition;
                            const homeWon = m.homeScore > m.awayScore;
                            const awayWon = m.awayScore > m.homeScore;
                            const isDraw = m.homeScore === m.awayScore;

                            const isCurrentHome =
                              m.homeTeam.toLowerCase() === match.home.name.toLowerCase();
                            const currentHomeWon = isCurrentHome ? homeWon : awayWon;
                            const outcomeTag = isDraw
                              ? t.match.h2hDrawLabel
                              : currentHomeWon
                              ? homeName
                              : awayName;

                            return (
                              <li key={m.id} className="px-4 py-3 space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#526277] dark:text-[#94A3B8]">
                                  <div className="flex items-center gap-1.5 truncate">
                                    <span className="font-mono tabular-nums">{m.date}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="truncate">{mComp}</span>
                                    {m.venue && (
                                      <>
                                        <span aria-hidden="true" className="hidden sm:inline">
                                          ·
                                        </span>
                                        <span className="hidden sm:inline truncate">
                                          {m.venue}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                  <span
                                    className={`font-semibold shrink-0 ${
                                      isDraw
                                        ? 'text-[#526277] dark:text-[#94A3B8]'
                                        : currentHomeWon
                                        ? 'text-[#1D4ED8] dark:text-sky-400'
                                        : 'text-[#BE123C] dark:text-rose-400'
                                    }`}
                                  >
                                    {outcomeTag}
                                  </span>
                                </div>

                                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm">
                                  <span
                                    className={`truncate text-end ${
                                      homeWon
                                        ? 'font-bold text-[#0A1628] dark:text-white'
                                        : 'font-medium text-[#526277] dark:text-[#CBD5E1]'
                                    }`}
                                  >
                                    {mHome}
                                  </span>
                                  <span className="font-mono text-sm font-bold tabular-nums px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-[#070D19] border border-slate-200/75/70 dark:border-white/[0.06] text-[#0A1628] dark:text-white">
                                    {m.homeScore} - {m.awayScore}
                                  </span>
                                  <span
                                    className={`truncate text-start ${
                                      awayWon
                                        ? 'font-bold text-[#0A1628] dark:text-white'
                                        : 'font-medium text-[#526277] dark:text-[#CBD5E1]'
                                    }`}
                                  >
                                    {mAway}
                                  </span>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          )}

          {innerTab === 'lineups' && (
            <LineupPitchView
              lang={lang}
              homeName={homeName}
              awayName={awayName}
              homeShort={match.home.shortName}
              awayShort={match.away.shortName}
              homeLogo={match.home.logo}
              awayLogo={match.away.logo}
              homeFormation={homeFormation}
              awayFormation={awayFormation}
              homeCoach={homeCoach}
              awayCoach={awayCoach}
              homePlayers={
                homeLineupPlayers.length > 0
                  ? homeLineupPlayers
                  : homeLineup.map((name, i) => ({
                      name,
                      formationPlace: i + 1,
                      isStarter: true,
                    }))
              }
              awayPlayers={
                awayLineupPlayers.length > 0
                  ? awayLineupPlayers
                  : awayLineup.map((name, i) => ({
                      name,
                      formationPlace: i + 1,
                      isStarter: true,
                    }))
              }
              onSelectPlayer={(player, clubName) =>
                onSelectEntity?.({
                  kind: 'player',
                  name: player.name,
                  club: clubName,
                  position: player.position,
                  jersey: player.jersey,
                  photoUrl: player.photoUrl,
                  jerseyImgUrl: player.jerseyImgUrl,
                  scored: player.scored,
                  yellowCard: player.yellowCard,
                  redCard: player.redCard,
                  isStarter: player.isStarter,
                  subbedOut: player.subbedOut,
                  stats: player.stats,
                })
              }
              onSelectCoach={(coach, clubName) =>
                onSelectEntity?.({
                  kind: 'coach',
                  name: coach.name,
                  nameAr: coach.nameAr,
                  club: clubName,
                  nationality: coach.nationality,
                  formation: coach.formation,
                  photoUrl: coach.photoUrl,
                })
              }
            />
          )}
        </div>
      </div>

      {showShareCard && (
        <ShareMatchModal
          lang={lang}
          match={match}
          homeFormation={homeFormation}
          awayFormation={awayFormation}
          homePlayers={
            homeLineupPlayers.length > 0
              ? homeLineupPlayers
              : homeLineup.map((name, i) => ({ name, formationPlace: i + 1, isStarter: true }))
          }
          awayPlayers={
            awayLineupPlayers.length > 0
              ? awayLineupPlayers
              : awayLineup.map((name, i) => ({ name, formationPlace: i + 1, isStarter: true }))
          }
          onClose={() => setShowShareCard(false)}
        />
      )}
    </div>
  );
}
