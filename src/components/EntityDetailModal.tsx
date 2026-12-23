import { useEffect, useState } from 'react';
import {
  Calendar,
  ExternalLink,
  Flame,
  Info,
  Loader2,
  Shield,
  Star,
  Target,
  Trophy,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import type {
  LeagueId,
  MatchItem,
  PlayerMatchStats,
  StandingRow,
  TopScorerRow,
} from '../types/sports';
import { ClubBadge } from './ClubBadge';

export type ClubDetailPayload = {
  kind: 'club';
  name: string;
  nameAr: string;
  shortName: string;
  logo?: string;
  leagueId?: LeagueId;
  standing?: StandingRow;
  allowKindSwitch?: boolean;
};

export type PlayerDetailPayload = {
  kind: 'player';
  name: string;
  nameAr?: string;
  club?: string;
  clubAr?: string;
  position?: string;
  jersey?: string;
  photoUrl?: string;
  jerseyImgUrl?: string;
  goals?: number;
  matches?: number;
  scored?: boolean;
  yellowCard?: boolean;
  redCard?: boolean;
  isStarter?: boolean;
  subbedOut?: boolean;
  stats?: PlayerMatchStats;
  allowKindSwitch?: boolean;
};

export type CoachDetailPayload = {
  kind: 'coach';
  name: string;
  nameAr?: string;
  club?: string;
  clubAr?: string;
  nationality?: string;
  formation?: string;
  photoUrl?: string;
  allowKindSwitch?: boolean;
};

export type EntityDetailPayload =
  | ClubDetailPayload
  | PlayerDetailPayload
  | CoachDetailPayload;

interface EntityWikiInfo {
  title: string;
  enTitle?: string;
  description: string;
  extract: string;
  imageUrl: string;
  sourceUrl: string;
  lang: string;
}

interface PlayerScorerEntry {
  leagueId: Exclude<LeagueId, 'all'>;
  leagueName: string;
  leagueNameAr: string;
  scorer: TopScorerRow;
}

interface EntityStatsResponse {
  found?: boolean;
  leagueId?: Exclude<LeagueId, 'all'> | null;
  leagueName?: string | null;
  leagueNameAr?: string | null;
  totalTeams?: number;
  standing?: StandingRow | null;
  clubScorers?: TopScorerRow[];
  topLeagueScorers?: TopScorerRow[];
  playerScorers?: PlayerScorerEntry[];
}

interface EntityDetailModalProps {
  lang: AppLang;
  entity: EntityDetailPayload | null;
  matches: MatchItem[];
  favoriteTeamIds: string[];
  onClose: () => void;
  onToggleFavorite: (teamName: string) => void;
  onOpenMatch?: (match: MatchItem) => void;
  onSelectEntity?: (entity: EntityDetailPayload) => void;
}

export function EntityDetailModal({
  lang,
  entity,
  matches,
  favoriteTeamIds,
  onClose,
  onToggleFavorite,
  onOpenMatch,
  onSelectEntity,
}: EntityDetailModalProps) {
  const [livePhoto, setLivePhoto] = useState<string | null>(null);
  const [photoErr, setPhotoErr] = useState(false);
  const [wikiInfo, setWikiInfo] = useState<EntityWikiInfo | null>(null);
  const [wikiLoading, setWikiLoading] = useState(false);
  const [statsData, setStatsData] = useState<EntityStatsResponse | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  useEffect(() => {
    if (!entity) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [entity, onClose]);

  useEffect(() => {
    setLivePhoto(null);
    setPhotoErr(false);
    setWikiInfo(null);
    setStatsData(null);
    if (!entity) return;

    let cancelled = false;

    // Fetch live photo for players/coaches when missing
    if (
      (entity.kind === 'player' || entity.kind === 'coach') &&
      !entity.photoUrl &&
      !(entity.kind === 'coach' && entity.name.includes('Coach'))
    ) {
      fetch('/api/player-photos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ names: [entity.name] }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { photos?: Record<string, string> } | null) => {
          if (!cancelled && data?.photos?.[entity.name]) {
            setLivePhoto(data.photos[entity.name]);
          }
        })
        .catch(() => {});
    }

    const fetchEntityStats = (altName?: string) => {
      const sp = new URLSearchParams({
        kind: entity.kind,
        name: entity.name || '',
        nameAr: entity.nameAr || '',
      });
      if (altName) sp.set('altName', altName);
      if (entity.kind === 'club' && entity.leagueId && entity.leagueId !== 'all') {
        sp.set('leagueId', entity.leagueId);
      }
      if ((entity.kind === 'player' || entity.kind === 'coach') && entity.club) {
        sp.set('club', entity.club);
      }
      setStatsLoading(true);
      fetch(`/api/entity-stats?${sp.toString()}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: EntityStatsResponse | null) => {
          if (!cancelled) {
            if (data?.found) {
              setStatsData(data);
            }
            setStatsLoading(false);
          }
        })
        .catch(() => {
          if (!cancelled) setStatsLoading(false);
        });
    };

    // Kick off stats lookup right away for instant response
    fetchEntityStats();

    // Fetch rich bio/summary info + English canonical title for Arabic searches
    const params = new URLSearchParams({
      kind: entity.kind,
      name: entity.name || '',
      nameAr: entity.nameAr || '',
      lang,
    });
    setWikiLoading(true);
    fetch(`/api/entity-info?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { found?: boolean; info?: EntityWikiInfo | null } | null) => {
        if (!cancelled) {
          if (data?.found && data.info) {
            setWikiInfo(data.info);
            if (
              (entity.kind === 'player' || entity.kind === 'coach') &&
              !entity.photoUrl &&
              data.info.imageUrl
            ) {
              setLivePhoto((prev) => prev || data.info!.imageUrl);
            }
            // Retry stats lookup using resolved English canonical name (great for Arabic queries like "محرز" -> "Riyad Mahrez")
            if (data.info.enTitle && data.info.enTitle.toLowerCase() !== (entity.name || '').toLowerCase()) {
              fetchEntityStats(data.info.enTitle);
            }
          }
          setWikiLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setWikiLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [entity, lang]);

  if (!entity) return null;

  const isAr = lang === 'ar';
  const isFr = lang === 'fr';

  const switchKind = (nextKind: 'club' | 'player' | 'coach') => {
    if (!onSelectEntity || nextKind === entity.kind) return;
    const baseName = wikiInfo?.enTitle || entity.name;
    const baseNameAr = entity.nameAr || entity.name;
    if (nextKind === 'club') {
      onSelectEntity({
        kind: 'club',
        name: baseName,
        nameAr: baseNameAr,
        shortName: baseName.slice(0, 4).toUpperCase(),
        allowKindSwitch: true,
      });
    } else if (nextKind === 'player') {
      onSelectEntity({
        kind: 'player',
        name: baseName,
        nameAr: baseNameAr,
        allowKindSwitch: true,
      });
    } else {
      onSelectEntity({
        kind: 'coach',
        name: baseName,
        nameAr: baseNameAr,
        allowKindSwitch: true,
      });
    }
  };

  const renderKindSwitcher = () => {
    if (!entity.allowKindSwitch || !onSelectEntity) return null;
    const tabs: Array<{ id: 'club' | 'player' | 'coach'; label: string }> = [
      { id: 'club', label: isAr ? 'فريق' : isFr ? 'Club' : 'Club' },
      { id: 'player', label: isAr ? 'لاعب' : isFr ? 'Joueur' : 'Player' },
      { id: 'coach', label: isAr ? 'مدرب' : isFr ? 'Coach' : 'Coach' },
    ];
    return (
      <div className="flex items-center justify-center gap-1.5 mt-3">
        {tabs.map((tab) => {
          const active = entity.kind === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchKind(tab.id)}
              className={`min-h-[30px] px-3 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#38BDF8] text-[#070D19]'
                  : 'bg-white/12 hover:bg-white/22 text-white/85'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    );
  };

  const renderWikiCard = () => {
    if (wikiLoading) {
      return (
        <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.08] p-3.5 flex items-center gap-2.5 text-xs text-[#526277] dark:text-[#94A3B8]">
          <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8] dark:text-[#38BDF8] shrink-0" />
          <span>
            {isAr ? 'جاري جلب المعلومات والملف التفصيلي...' : 'Loading detailed profile...'}
          </span>
        </div>
      );
    }
    if (!wikiInfo) return null;

    return (
      <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.08] p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1D4ED8] dark:text-[#38BDF8]">
            <Info className="w-3.5 h-3.5" />
            <span>{isAr ? 'نبذة ومعلومات كاملة' : isFr ? 'Profil & Infos' : 'Profile & Bio'}</span>
          </span>
          {wikiInfo.sourceUrl && (
            <a
              href={wikiInfo.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#526277] dark:text-[#94A3B8] hover:text-[#1D4ED8] dark:hover:text-[#38BDF8]"
            >
              <span>{isAr ? 'المصدر' : 'Source'}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
        {wikiInfo.description && (
          <p className="text-[11px] font-bold text-[#0A1628] dark:text-white/90">
            {wikiInfo.description}
          </p>
        )}
        <p className="text-xs text-[#3D4A5C] dark:text-[#CBD5E1] leading-relaxed">
          {wikiInfo.extract}
        </p>
      </div>
    );
  };

  const renderStandingCard = (
    st: StandingRow,
    leagueLabel: string | null | undefined,
    totalTeams?: number,
    clickableClub?: boolean
  ) => (
    <div className="space-y-2.5 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.08] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-extrabold text-[#1D4ED8] dark:text-[#38BDF8] inline-flex items-center gap-1.5 min-w-0">
          <Trophy className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {leagueLabel
              ? isAr
                ? `الترتيب · ${leagueLabel}`
                : `Standing · ${leagueLabel}`
              : isAr
              ? 'الترتيب والإحصائيات'
              : 'League Standing'}
          </span>
        </h4>
        {clickableClub && onSelectEntity && (
          <button
            type="button"
            onClick={() =>
              onSelectEntity({
                kind: 'club',
                name: st.teamName,
                nameAr: st.teamNameAr,
                shortName: st.shortName,
                logo: st.logo,
                leagueId: statsData?.leagueId || undefined,
                standing: st,
              })
            }
            className="text-[11px] font-extrabold text-[#1D4ED8] dark:text-[#38BDF8] hover:underline shrink-0 cursor-pointer"
          >
            {isAr ? st.teamNameAr : st.teamName}
          </button>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2 text-center">
        {[
          {
            label: isAr ? 'المركز' : 'Rank',
            val: totalTeams ? `#${st.rank}/${totalTeams}` : `#${st.rank}`,
            accent: true,
          },
          { label: isAr ? 'النقاط' : 'Pts', val: st.points, accent: true },
          { label: isAr ? 'لعب' : 'MP', val: st.played },
          {
            label: isAr ? 'فارق' : 'GD',
            val: st.goalDiff > 0 ? `+${st.goalDiff}` : st.goalDiff,
          },
        ].map((k) => (
          <div key={k.label} className="rounded-xl bg-white dark:bg-[#0F172A] p-2">
            <p
              className={`font-mono text-base sm:text-lg font-bold tabular-nums ${
                k.accent
                  ? 'text-[#1D4ED8] dark:text-[#38BDF8]'
                  : 'text-[#0A1628] dark:text-white'
              }`}
            >
              {k.val}
            </p>
            <p className="text-[10.5px] text-[#526277] dark:text-[#94A3B8]">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
        <div className="rounded-lg bg-white dark:bg-[#0F172A] py-1.5">
          <span className="font-mono font-bold text-[#1D4ED8] dark:text-[#38BDF8]">{st.won}</span>{' '}
          <span className="text-[#526277] dark:text-[#94A3B8]">{isAr ? 'فوز' : 'W'}</span>
        </div>
        <div className="rounded-lg bg-white dark:bg-[#0F172A] py-1.5">
          <span className="font-mono font-bold text-[#0A1628] dark:text-white">{st.drawn}</span>{' '}
          <span className="text-[#526277] dark:text-[#94A3B8]">{isAr ? 'تعادل' : 'D'}</span>
        </div>
        <div className="rounded-lg bg-white dark:bg-[#0F172A] py-1.5">
          <span className="font-mono font-bold text-[#E11D48]">{st.lost}</span>{' '}
          <span className="text-[#526277] dark:text-[#94A3B8]">{isAr ? 'خسارة' : 'L'}</span>
        </div>
        <div className="rounded-lg bg-white dark:bg-[#0F172A] py-1.5 font-mono font-bold tabular-nums text-[#0A1628] dark:text-white">
          {st.goalsFor}:{st.goalsAgainst}
        </div>
      </div>

      {st.form.length > 0 && (
        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] font-bold text-[#526277] dark:text-[#94A3B8]">
            {isAr ? 'آخر 5 مباريات' : isFr ? 'Forme récente' : 'Recent Form'}
          </span>
          <div className="flex items-center gap-1">
            {st.form.map((f, i) => (
              <span
                key={i}
                className={`w-6 h-6 rounded-md font-mono text-[11px] font-bold inline-flex items-center justify-center ${
                  f === 'W'
                    ? 'bg-[#1D4ED8]/18 dark:bg-[#38BDF8]/20 text-[#1D4ED8] dark:text-[#38BDF8]'
                    : f === 'D'
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    : 'bg-[#E11D48]/18 text-[#E11D48]'
                }`}
              >
                {f}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderScorersTableCard = (title: string, rows: TopScorerRow[]) => {
    if (!rows || rows.length === 0) return null;
    return (
      <div className="space-y-2 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.08] p-3.5">
        <h4 className="text-xs font-extrabold text-[#E11D48] dark:text-[#FB7185] inline-flex items-center gap-1.5">
          <Target className="w-3.5 h-3.5" />
          <span>{title}</span>
        </h4>
        <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06] rounded-lg overflow-hidden bg-white dark:bg-[#0F172A]">
          {rows.map((s) => (
            <button
              key={`${s.playerId}-${s.rank}`}
              type="button"
              onClick={() =>
                onSelectEntity?.({
                  kind: 'player',
                  name: s.playerName,
                  club: s.teamName,
                  clubAr: s.teamNameAr,
                  goals: s.goals,
                  matches: s.matches,
                })
              }
              className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-xs hover:bg-[#F3F5F9] dark:hover:bg-[#162238] transition-colors cursor-pointer text-start"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-[11px] font-bold text-[#1D4ED8] dark:text-[#38BDF8] w-6 shrink-0 tabular-nums">
                  #{s.rank}
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-[#0A1628] dark:text-white truncate">
                    {s.playerName}
                  </p>
                  <p className="text-[10.5px] text-[#526277] dark:text-[#94A3B8] truncate">
                    {isAr ? s.teamNameAr : s.teamName}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {s.matches} {isAr ? 'م' : 'MP'}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#E11D48]/12 text-[#E11D48] dark:text-[#FB7185] font-extrabold text-xs">
                  {s.goals} ⚽
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  };

  if (entity.kind === 'player') {
    const imgSrc = !photoErr
      ? entity.photoUrl || livePhoto || entity.jerseyImgUrl
      : undefined;
    const displayName =
      isAr && entity.nameAr
        ? entity.nameAr
        : wikiInfo?.title && isAr
        ? wikiInfo.title
        : entity.name;
    const primaryScorer = statsData?.playerScorers?.[0] || null;
    const displayClub =
      (isAr && (entity.clubAr || primaryScorer?.scorer.teamNameAr)) ||
      entity.club ||
      primaryScorer?.scorer.teamName;
    const displayGoals =
      typeof entity.goals === 'number' ? entity.goals : primaryScorer?.scorer.goals;
    const displayMatches =
      typeof entity.matches === 'number' && entity.matches > 0
        ? entity.matches
        : primaryScorer?.scorer.matches;

    return (
      <div
        className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
        onClick={onClose}
      >
        <div
          className="w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/85 dark:border-white/[0.1] shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto my-2.5 shrink-0" />
          <div className="relative p-5 sm:p-6 bg-gradient-to-br from-[#0F295C] via-[#0A1628] to-[#070D19] text-white flex flex-col items-center text-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-4 end-4 min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative">
              {imgSrc ? (
                <img
                  src={imgSrc}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setPhotoErr(true)}
                  className="w-24 h-24 rounded-full object-cover object-top ring-4 ring-[#38BDF8]/45 bg-[#070D19] shadow-xl"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-[#38BDF8]/15 ring-4 ring-[#38BDF8]/35 flex items-center justify-center">
                  <User className="w-10 h-10 text-[#38BDF8]" />
                </div>
              )}
              {entity.jersey && (
                <span className="absolute -bottom-1 -end-1 min-w-[30px] h-[30px] px-1.5 rounded-full bg-[#38BDF8] text-[#070D19] font-mono text-xs font-extrabold flex items-center justify-center ring-2 ring-[#0A1628]">
                  #{entity.jersey}
                </span>
              )}
            </div>

            <div>
              <h3 className="font-display text-xl font-extrabold">{displayName}</h3>
              {wikiInfo?.enTitle && wikiInfo.enTitle !== displayName && (
                <p className="text-xs text-white/60 mt-0.5">{wikiInfo.enTitle}</p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#7DD3FC] font-bold mt-1.5">
                {displayClub && (
                  <button
                    type="button"
                    onClick={() => {
                      const clubEn = entity.club || primaryScorer?.scorer.teamName || displayClub;
                      const clubAr = entity.clubAr || primaryScorer?.scorer.teamNameAr || displayClub;
                      onSelectEntity?.({
                        kind: 'club',
                        name: clubEn,
                        nameAr: clubAr,
                        shortName: clubEn.slice(0, 4).toUpperCase(),
                        leagueId: primaryScorer?.leagueId,
                      });
                    }}
                    className="hover:underline cursor-pointer"
                  >
                    {displayClub}
                  </button>
                )}
                {displayClub && entity.position && <span aria-hidden="true">·</span>}
                {entity.position && <span>{entity.position}</span>}
              </div>
              {renderKindSwitcher()}
            </div>
          </div>

          <div className="p-5 overflow-y-auto space-y-4">
            {/* Key Season / Scorer KPIs */}
            {(typeof displayGoals === 'number' ||
              (typeof displayMatches === 'number' && displayMatches > 0) ||
              primaryScorer ||
              typeof entity.isStarter === 'boolean') && (
              <div className="grid grid-cols-3 gap-2.5 text-center">
                {primaryScorer && (
                  <div className="rounded-xl bg-[#E11D48]/10 border border-[#E11D48]/25 p-3">
                    <p className="font-mono text-2xl font-bold tabular-nums text-[#E11D48] dark:text-[#FB7185]">
                      #{primaryScorer.scorer.rank}
                    </p>
                    <p className="text-[11px] font-bold text-[#526277] dark:text-[#CBD5E1] mt-0.5">
                      {isAr ? 'ترتيب الهدافين' : 'Scorer Rank'}
                    </p>
                  </div>
                )}
                {typeof displayGoals === 'number' && (
                  <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] p-3">
                    <p className="font-mono text-2xl font-bold tabular-nums text-[#1D4ED8] dark:text-[#38BDF8]">
                      {displayGoals}
                    </p>
                    <p className="text-[11px] text-[#526277] dark:text-[#94A3B8] mt-0.5">
                      {isAr ? 'الأهداف' : isFr ? 'Buts' : 'Goals'}
                    </p>
                  </div>
                )}
                {typeof displayMatches === 'number' && displayMatches > 0 && (
                  <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] p-3">
                    <p className="font-mono text-2xl font-bold tabular-nums text-[#0A1628] dark:text-white">
                      {displayMatches}
                    </p>
                    <p className="text-[11px] text-[#526277] dark:text-[#94A3B8] mt-0.5">
                      {isAr ? 'المباريات' : isFr ? 'Matchs' : 'Matches'}
                    </p>
                  </div>
                )}
                {!primaryScorer && typeof entity.isStarter === 'boolean' && (
                  <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] p-3">
                    <p className="text-sm font-extrabold text-[#0A1628] dark:text-white mt-1">
                      {entity.isStarter
                        ? isAr
                          ? 'أساسي'
                          : isFr
                          ? 'Titulaire'
                          : 'Starter'
                        : isAr
                        ? 'بديل'
                        : isFr
                        ? 'Remplaçant'
                        : 'Bench'}
                    </p>
                    <p className="text-[11px] text-[#526277] dark:text-[#94A3B8] mt-1">
                      {isAr ? 'الحالة' : isFr ? 'Statut' : 'Status'}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* All competitions where player is in Top Scorers */}
            {statsLoading && !statsData && (
              <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] p-3 flex items-center gap-2 text-xs text-[#526277] dark:text-[#94A3B8]">
                <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8] dark:text-[#38BDF8]" />
                <span>
                  {isAr
                    ? 'جاري جلب ترتيب الهدافين والبطولات...'
                    : 'Loading top scorer rankings...'}
                </span>
              </div>
            )}

            {statsData?.playerScorers && statsData.playerScorers.length > 0 && (
              <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.08] p-3.5 space-y-2">
                <h4 className="text-xs font-extrabold text-[#E11D48] dark:text-[#FB7185] inline-flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5" />
                  <span>
                    {isAr
                      ? 'سجل التهديف والترتيب في البطولات'
                      : 'Top Scorer Rankings by League'}
                  </span>
                </h4>
                <div className="space-y-1.5">
                  {statsData.playerScorers.map((entry) => {
                    const ratio =
                      entry.scorer.matches > 0
                        ? (entry.scorer.goals / entry.scorer.matches).toFixed(2)
                        : null;
                    return (
                      <div
                        key={entry.leagueId}
                        className="rounded-lg bg-white dark:bg-[#0F172A] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#0A1628] dark:text-white truncate">
                            {isAr ? entry.leagueNameAr : entry.leagueName}
                          </p>
                          <p className="text-[10.5px] text-[#526277] dark:text-[#94A3B8] font-mono tabular-nums">
                            {entry.scorer.matches} {isAr ? 'مباراة' : 'MP'}
                            {ratio ? ` · ${ratio} ${isAr ? 'هدف/م' : 'G/M'}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums">
                          <span className="px-2 py-0.5 rounded bg-[#1D4ED8]/12 dark:bg-[#38BDF8]/15 text-[#1D4ED8] dark:text-[#38BDF8] font-bold">
                            #{entry.scorer.rank}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#E11D48]/12 text-[#E11D48] dark:text-[#FB7185] font-extrabold">
                            {entry.scorer.goals} ⚽
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Player's Club Standing */}
            {statsData?.standing &&
              renderStandingCard(
                statsData.standing,
                isAr ? statsData.leagueNameAr : statsData.leagueName,
                statsData.totalTeams,
                true
              )}

            {renderWikiCard()}

            {entity.stats && (
              <div className="space-y-2.5">
                <h4 className="text-xs font-extrabold text-[#1D4ED8] dark:text-[#38BDF8]">
                  {isAr
                    ? 'إحصائيات اللاعب في المباراة'
                    : isFr
                    ? 'Statistiques du match'
                    : 'Match Statistics'}
                </h4>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {(
                    [
                      entity.stats.rating
                        ? { label: isAr ? 'التقييم' : 'Rating', val: entity.stats.rating, highlight: true }
                        : null,
                      entity.stats.minutes !== undefined
                        ? { label: isAr ? 'الدقائق' : 'Minutes', val: `${entity.stats.minutes}'` }
                        : null,
                      entity.stats.goals !== undefined
                        ? {
                            label: isAr ? 'أهداف' : 'Goals',
                            val: entity.stats.goals,
                            highlight: (entity.stats.goals ?? 0) > 0,
                          }
                        : null,
                      entity.stats.assists !== undefined
                        ? { label: isAr ? 'صناعة' : 'Assists', val: entity.stats.assists }
                        : null,
                      entity.stats.shots !== undefined
                        ? { label: isAr ? 'تسديدات' : 'Shots', val: entity.stats.shots }
                        : null,
                      entity.stats.shotsOnTarget !== undefined
                        ? { label: isAr ? 'على المرمى' : 'On Target', val: entity.stats.shotsOnTarget }
                        : null,
                      entity.stats.passes !== undefined
                        ? {
                            label: isAr ? 'تمريرات' : 'Passes',
                            val: entity.stats.passPct
                              ? `${entity.stats.passes} (${entity.stats.passPct})`
                              : entity.stats.passes,
                          }
                        : null,
                      entity.stats.keyPasses !== undefined
                        ? { label: isAr ? 'مفتاحية' : 'Key Passes', val: entity.stats.keyPasses }
                        : null,
                      entity.stats.tackles !== undefined
                        ? { label: isAr ? 'افتكاك' : 'Tackles', val: entity.stats.tackles }
                        : null,
                      entity.stats.saves !== undefined
                        ? { label: isAr ? 'تصديات' : 'Saves', val: entity.stats.saves }
                        : null,
                      entity.stats.fouls !== undefined
                        ? { label: isAr ? 'أخطاء' : 'Fouls', val: entity.stats.fouls }
                        : null,
                      entity.stats.foulsDrawn !== undefined
                        ? { label: isAr ? 'أخطاء له' : 'Fouled', val: entity.stats.foulsDrawn }
                        : null,
                    ] as Array<{ label: string; val: string | number; highlight?: boolean } | null>
                  )
                    .filter(
                      (
                        item
                      ): item is { label: string; val: string | number; highlight?: boolean } =>
                        item !== null
                    )
                    .map((item) => (
                      <div key={item.label} className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] p-2.5">
                        <p
                          className={`font-mono text-base font-extrabold tabular-nums ${
                            item.highlight
                              ? 'text-[#1D4ED8] dark:text-[#38BDF8]'
                              : 'text-[#0A1628] dark:text-white'
                          }`}
                        >
                          {item.val}
                        </p>
                        <p className="text-[10px] text-[#526277] dark:text-[#94A3B8] mt-0.5 truncate">
                          {item.label}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {(entity.scored || entity.yellowCard || entity.redCard || entity.subbedOut) && (
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
                {entity.scored && (
                  <span className="px-3 py-1 rounded-lg bg-[#1D4ED8]/12 dark:bg-[#38BDF8]/15 text-[#1D4ED8] dark:text-[#38BDF8]">
                    ⚽ {isAr ? 'سجّل في المباراة' : isFr ? 'Buteur' : 'Scored'}
                  </span>
                )}
                {entity.yellowCard && (
                  <span className="px-3 py-1 rounded-lg bg-blue-500/15 text-blue-700 dark:text-sky-300">
                    🟨 {isAr ? 'بطاقة صفراء' : isFr ? 'Carton jaune' : 'Yellow Card'}
                  </span>
                )}
                {entity.redCard && (
                  <span className="px-3 py-1 rounded-lg bg-[#E11D48]/15 text-[#E11D48]">
                    🟥 {isAr ? 'بطاقة حمراء' : isFr ? 'Carton rouge' : 'Red Card'}
                  </span>
                )}
                {entity.subbedOut && (
                  <span className="px-3 py-1 rounded-lg bg-slate-500/15 text-slate-600 dark:text-slate-300">
                    🔄 {isAr ? 'تم استبداله' : isFr ? 'Remplacé' : 'Subbed Out'}
                  </span>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] rounded-xl bg-[#1D4ED8] dark:bg-[#38BDF8] text-white dark:text-[#070D19] text-xs font-extrabold cursor-pointer"
            >
              {isAr ? 'إغلاق' : isFr ? 'Fermer' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (entity.kind === 'coach') {
    const imgSrc = !photoErr ? entity.photoUrl || livePhoto : undefined;
    const displayName =
      isAr && entity.nameAr
        ? entity.nameAr
        : wikiInfo?.title && isAr
        ? wikiInfo.title
        : entity.name;
    const displayClub = isAr && entity.clubAr ? entity.clubAr : entity.club;

    return (
      <div
        className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
        onClick={onClose}
      >
        <div
          className="w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/85 dark:border-white/[0.1] shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto my-2.5 shrink-0" />
          <div className="relative p-6 bg-gradient-to-br from-[#0F295C] via-[#0A1628] to-[#070D19] text-white flex flex-col items-center text-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-4 end-4 min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {imgSrc ? (
              <img
                src={imgSrc}
                alt={displayName}
                referrerPolicy="no-referrer"
                onError={() => setPhotoErr(true)}
                className="w-24 h-24 rounded-full object-cover object-top ring-4 ring-[#FFB300]/55 bg-[#070D19] shadow-xl"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-[#FFB300]/15 ring-4 ring-[#FFB300]/45 flex items-center justify-center">
                <UserCheck className="w-10 h-10 text-[#FFB300]" />
              </div>
            )}

            <div>
              <p className="text-[11px] font-bold text-[#FFB300] tracking-wide mb-1">
                {isAr ? 'المدرب الرئيسي' : isFr ? 'Entraîneur principal' : 'Head Coach'}
              </p>
              <h3 className="font-display text-xl font-extrabold">{displayName}</h3>
              {wikiInfo?.enTitle && wikiInfo.enTitle !== displayName && (
                <p className="text-xs text-white/60 mt-0.5">{wikiInfo.enTitle}</p>
              )}
              {displayClub && (
                <p className="text-xs text-[#7DD3FC] font-bold mt-1.5">{displayClub}</p>
              )}
              {renderKindSwitcher()}
            </div>
          </div>

          <div className="p-5 overflow-y-auto space-y-4">
            {(entity.formation || entity.nationality) && (
              <div className="grid grid-cols-2 gap-2.5 text-center">
                {entity.formation && (
                  <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] p-3">
                    <p className="font-mono text-lg font-extrabold text-[#1D4ED8] dark:text-[#38BDF8]">
                      {entity.formation}
                    </p>
                    <p className="text-[11px] text-[#526277] dark:text-[#94A3B8] mt-0.5">
                      {isAr ? 'الخطة' : isFr ? 'Système' : 'Formation'}
                    </p>
                  </div>
                )}
                {entity.nationality && (
                  <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] p-3">
                    <p className="text-sm font-bold text-[#0A1628] dark:text-white mt-0.5">
                      {entity.nationality}
                    </p>
                    <p className="text-[11px] text-[#526277] dark:text-[#94A3B8] mt-0.5">
                      {isAr ? 'الجنسية' : isFr ? 'Nationalité' : 'Nationality'}
                    </p>
                  </div>
                )}
              </div>
            )}

            {statsData?.standing &&
              renderStandingCard(
                statsData.standing,
                isAr ? statsData.leagueNameAr : statsData.leagueName,
                statsData.totalTeams,
                true
              )}

            {renderWikiCard()}

            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] rounded-xl bg-[#1D4ED8] dark:bg-[#38BDF8] text-white dark:text-[#070D19] text-xs font-extrabold cursor-pointer"
            >
              {isAr ? 'إغلاق' : isFr ? 'Fermer' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Club Profile View
  const st = entity.standing || statsData?.standing || null;
  const displayClub = isAr
    ? st?.teamNameAr || entity.nameAr
    : st?.teamName || entity.name;
  const canonicalName = st?.teamName || wikiInfo?.enTitle || entity.name;
  const isFav = favoriteTeamIds.includes(canonicalName) || favoriteTeamIds.includes(entity.name);
  const clubKey = canonicalName.toLowerCase();
  const clubArKey = (st?.teamNameAr || entity.nameAr || '').toLowerCase();
  const clubMatches = matches
    .filter(
      (m) =>
        m.home.name.toLowerCase().includes(clubKey) ||
        m.away.name.toLowerCase().includes(clubKey) ||
        clubKey.includes(m.home.name.toLowerCase()) ||
        clubKey.includes(m.away.name.toLowerCase()) ||
        (clubArKey.length >= 3 &&
          (m.home.nameAr.toLowerCase().includes(clubArKey) ||
            m.away.nameAr.toLowerCase().includes(clubArKey)))
    )
    .slice(0, 6);

  const leagueLabel = isAr ? statsData?.leagueNameAr : statsData?.leagueName;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88vh] overflow-hidden flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/85 dark:border-white/[0.1] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto my-2.5 shrink-0" />
        <div className="relative p-5 sm:p-6 bg-gradient-to-br from-[#0F295C] via-[#0A1628] to-[#070D19] text-white shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 end-4 min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-4 pe-11">
            <ClubBadge
              name={canonicalName}
              shortName={st?.shortName || entity.shortName}
              logo={st?.logo || entity.logo || wikiInfo?.imageUrl}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-lg sm:text-xl font-extrabold leading-snug break-words">
                {displayClub}
              </h3>
              {displayClub !== canonicalName && (
                <p className="text-xs text-white/60 mt-0.5">{canonicalName}</p>
              )}
              <button
                type="button"
                onClick={() => onToggleFavorite(canonicalName)}
                className={`mt-2.5 min-h-[36px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isFav
                    ? 'bg-[#FFB300] text-[#070D19]'
                    : 'bg-white/12 hover:bg-white/22 text-white'
                }`}
              >
                <Star className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                <span>
                  {isFav
                    ? isAr
                      ? 'متابع في المفضلة'
                      : isFr
                      ? 'Suivi'
                      : 'Following'
                    : isAr
                    ? 'متابعة الفريق'
                    : isFr
                    ? 'Suivre'
                    : 'Follow Club'}
                </span>
              </button>
            </div>
          </div>
          {renderKindSwitcher()}
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {statsLoading && !st && (
            <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] p-3.5 flex items-center gap-2 text-xs text-[#526277] dark:text-[#94A3B8]">
              <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8] dark:text-[#38BDF8]" />
              <span>
                {isAr
                  ? 'جاري جلب ترتيب الفريق والهدافين...'
                  : 'Loading league standing & top scorers...'}
              </span>
            </div>
          )}

          {st && renderStandingCard(st, leagueLabel, statsData?.totalTeams)}

          {statsData?.clubScorers && statsData.clubScorers.length > 0
            ? renderScorersTableCard(
                isAr ? `هدافو ${displayClub}` : `${displayClub} Top Scorers`,
                statsData.clubScorers
              )
            : statsData?.topLeagueScorers && statsData.topLeagueScorers.length > 0
            ? renderScorersTableCard(
                isAr
                  ? `أبرز هدافي ${leagueLabel || 'الدوري'}`
                  : `${leagueLabel || 'League'} Top Scorers`,
                statsData.topLeagueScorers
              )
            : null}

          {renderWikiCard()}

          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-[#526277] dark:text-[#94A3B8] inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              {isAr ? 'مباريات النادي' : isFr ? 'Matchs du club' : 'Club Fixtures'}
            </h4>
            {clubMatches.length === 0 ? (
              <p className="text-xs text-[#526277] dark:text-[#94A3B8] py-1">
                {isAr
                  ? 'لا توجد مباريات محملة لهذا النادي في التاريخ المختار.'
                  : isFr
                  ? 'Aucun match chargé pour ce club.'
                  : 'No loaded fixtures for this club on the selected date.'}
              </p>
            ) : (
              <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07] rounded-xl border border-slate-200/75 dark:border-white/[0.08] overflow-hidden">
                {clubMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      if (onOpenMatch) {
                        onOpenMatch(m);
                        onClose();
                      }
                    }}
                    className="w-full px-3.5 py-3 bg-[#F3F5F9] dark:bg-[#070D19] hover:bg-black/[0.05] dark:hover:bg-[#162238] flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                  >
                    <span className="font-bold text-[#0A1628] dark:text-white truncate flex-1 text-start">
                      {isAr ? m.home.nameAr : m.home.name}
                    </span>
                    <span className="font-mono font-bold tabular-nums px-2 py-0.5 rounded bg-white dark:bg-[#0F172A] text-[#1D4ED8] dark:text-[#38BDF8] shrink-0">
                      {m.status === 'scheduled'
                        ? m.kickoffTime
                        : `${m.home.score ?? 0} - ${m.away.score ?? 0}`}
                    </span>
                    <span className="font-bold text-[#0A1628] dark:text-white truncate flex-1 text-end">
                      {isAr ? m.away.nameAr : m.away.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#5F6C7D] dark:text-[#94A3B8]">
            <Shield className="w-3.5 h-3.5" />
            <span>ALGERIA SPORTS</span>
          </div>
        </div>
      </div>
    </div>
  );
}
