import { useMemo, useState } from 'react';
import { UserCheck } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { CoachInfo, LineupPlayer } from '../types/sports';
import { ClubBadge } from './ClubBadge';

interface LineupPitchViewProps {
  lang: AppLang;
  homeName: string;
  awayName: string;
  homeShort: string;
  awayShort: string;
  homeLogo?: string;
  awayLogo?: string;
  homeFormation?: string;
  awayFormation?: string;
  homeCoach?: CoachInfo;
  awayCoach?: CoachInfo;
  homePlayers: LineupPlayer[];
  awayPlayers: LineupPlayer[];
  onSelectPlayer?: (player: LineupPlayer, clubName: string) => void;
  onSelectCoach?: (coach: CoachInfo, clubName: string) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getShortDisplayName(player: LineupPlayer): string {
  const parts = player.name.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return player.name;
  return parts[parts.length - 1];
}

function buildFormationRows(
  starters: LineupPlayer[],
  formation?: string
): LineupPlayer[][] {
  if (starters.length === 0) return [];
  const sorted = [...starters].sort(
    (a, b) => (a.formationPlace ?? 99) - (b.formationPlace ?? 99)
  );

  // Separate GK first
  const gkIdx = sorted.findIndex(
    (p) => p.formationPlace === 1 || p.position === 'G' || p.position === 'GK'
  );
  const gk = gkIdx >= 0 ? sorted.splice(gkIdx, 1) : [sorted.shift()!];

  const formNums = (formation || '')
    .split('-')
    .map((n) => Number.parseInt(n.trim(), 10))
    .filter((n) => Number.isFinite(n) && n > 0);

  const totalOutfield = sorted.length;
  const formSum = formNums.reduce((s, n) => s + n, 0);

  if (formNums.length >= 2 && formSum === totalOutfield) {
    const rows: LineupPlayer[][] = [gk];
    let offset = 0;
    for (const count of formNums) {
      rows.push(sorted.slice(offset, offset + count));
      offset += count;
    }
    return rows;
  }

  // Fallback balanced 4-3-3 / positional grouping
  const rows: LineupPlayer[][] = [gk];
  if (totalOutfield >= 10) {
    rows.push(sorted.slice(0, 4));
    rows.push(sorted.slice(4, 7));
    rows.push(sorted.slice(7, 10));
  } else {
    rows.push(sorted.slice(0, Math.ceil(totalOutfield / 2)));
    if (sorted.length > Math.ceil(totalOutfield / 2)) {
      rows.push(sorted.slice(Math.ceil(totalOutfield / 2)));
    }
  }
  return rows.filter((r) => r.length > 0);
}

interface PlayerAvatarProps {
  player: LineupPlayer;
  accent: 'home' | 'away';
  size?: 'pitch' | 'list';
}

function PlayerAvatar({ player, accent, size = 'pitch' }: PlayerAvatarProps) {
  const [photoErr, setPhotoErr] = useState(false);
  const [jerseyErr, setJerseyErr] = useState(false);

  const sizeCls = size === 'pitch' ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-10 h-10';
  const ringCls =
    accent === 'home'
      ? 'ring-2 ring-white dark:ring-emerald-200 bg-emerald-900'
      : 'ring-2 ring-white dark:ring-slate-200 bg-slate-800';

  if (player.photoUrl && !photoErr) {
    return (
      <img
        src={player.photoUrl}
        alt={player.name}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setPhotoErr(true)}
        className={`${sizeCls} rounded-full object-cover object-top ${ringCls} shadow-md`}
      />
    );
  }

  if (player.jerseyImgUrl && !jerseyErr) {
    return (
      <div
        className={`${sizeCls} rounded-full ${ringCls} shadow-md overflow-hidden flex items-center justify-center bg-white/95`}
      >
        <img
          src={player.jerseyImgUrl}
          alt={player.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setJerseyErr(true)}
          className="w-9 h-9 object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeCls} rounded-full ${ringCls} shadow-md flex items-center justify-center text-white font-mono text-xs font-bold`}
    >
      {player.jersey || getInitials(player.name)}
    </div>
  );
}

export function LineupPitchView({
  lang,
  homeName,
  awayName,
  homeShort,
  awayShort,
  homeLogo,
  awayLogo,
  homeFormation,
  awayFormation,
  homeCoach,
  awayCoach,
  homePlayers,
  awayPlayers,
  onSelectPlayer,
  onSelectCoach,
}: LineupPitchViewProps) {
  const t = TRANSLATIONS[lang];
  const [side, setSide] = useState<'home' | 'away'>('home');
  const activeClubName = side === 'home' ? homeName : awayName;

  const activePlayers = side === 'home' ? homePlayers : awayPlayers;
  const activeFormation = side === 'home' ? homeFormation : awayFormation;
  const activeCoach = side === 'home' ? homeCoach : awayCoach;

  const starters = useMemo(
    () => activePlayers.filter((p) => p.isStarter !== false).slice(0, 11),
    [activePlayers]
  );
  const bench = useMemo(
    () => activePlayers.filter((p) => p.isStarter === false),
    [activePlayers]
  );

  const formationRows = useMemo(
    () => buildFormationRows(starters, activeFormation),
    [starters, activeFormation]
  );

  return (
    <div className="space-y-4">
      {/* Team Switcher Tabs */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#0B110E] border border-slate-200/80 dark:border-emerald-950/70">
        <button
          type="button"
          onClick={() => setSide('home')}
          className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
            side === 'home'
              ? 'bg-[#047857] text-white dark:bg-emerald-600 shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-emerald-950/40'
          }`}
        >
          <ClubBadge name={homeName} shortName={homeShort} logo={homeLogo} size="sm" />
          <span className="truncate">{homeName}</span>
          {homeFormation && (
            <span className="font-mono text-[10px] opacity-85 shrink-0">{homeFormation}</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setSide('away')}
          className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
            side === 'away'
              ? 'bg-[#0F1714] text-white dark:bg-slate-700 shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-emerald-950/40'
          }`}
        >
          <ClubBadge name={awayName} shortName={awayShort} logo={awayLogo} size="sm" />
          <span className="truncate">{awayName}</span>
          {awayFormation && (
            <span className="font-mono text-[10px] opacity-85 shrink-0">{awayFormation}</span>
          )}
        </button>
      </div>

      {/* Clickable Head Coach (المدرب) Card */}
      {activeCoach && (
        <button
          type="button"
          onClick={() => onSelectCoach?.(activeCoach, activeClubName)}
          className="w-full text-start flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-500/10 to-transparent dark:from-emerald-500/15 dark:to-[#0B110E] border border-emerald-500/25 hover:border-emerald-400/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            {activeCoach.photoUrl ? (
              <img
                src={activeCoach.photoUrl}
                alt={activeCoach.name}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover object-top ring-2 ring-emerald-400/60 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-emerald-700/80 text-white flex items-center justify-center ring-2 ring-emerald-400/50 shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold text-[#059669] dark:text-emerald-400">
                {lang === 'ar' ? 'المدرب' : lang === 'fr' ? 'Entraîneur' : 'Head Coach'}
              </p>
              <p className="text-sm font-extrabold text-[#0B1220] dark:text-white truncate">
                {lang === 'ar' && activeCoach.nameAr ? activeCoach.nameAr : activeCoach.name}
              </p>
              {activeCoach.nationality && (
                <p className="text-[11px] text-[#5A6577] dark:text-[#8B96A8] truncate">
                  {activeCoach.nationality}
                </p>
              )}
            </div>
          </div>
          {activeFormation && (
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#0B1220]/5 dark:bg-white/10 text-[#0B1220] dark:text-emerald-300 shrink-0">
              {activeFormation}
            </span>
          )}
        </button>
      )}

      {starters.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
          {t.match.noLineupsYet}
        </p>
      ) : (
        <>
          {/* Vertical Tactical Pitch with Real Player Photos */}
          <div className="relative rounded-2xl overflow-hidden border border-emerald-900/40 bg-gradient-to-b from-[#0b5e34] via-[#0e703f] to-[#0a4f2c] px-3 py-5 sm:px-5 sm:py-6 shadow-inner">
            {/* Pitch Markings */}
            <div className="pointer-events-none absolute inset-3 rounded-lg border border-white/25" />
            <div className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 h-px bg-white/25" />
            <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-white/25" />
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 w-40 h-14 border border-t-0 border-white/25 rounded-b-md" />
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-40 h-14 border border-b-0 border-white/25 rounded-t-md" />

            {/* Formation Header Strip */}
            <div className="relative z-10 flex items-center justify-between text-[11px] font-semibold text-white/90 mb-4 px-2">
              <span>{t.match.startersLabel}</span>
              {activeFormation && (
                <span className="font-mono font-bold">
                  {t.match.formationLabel}: {activeFormation}
                </span>
              )}
            </div>

            {/* Pitch Rows (GK at bottom -> Forwards at top) */}
            <div className="relative z-10 flex flex-col-reverse gap-5 sm:gap-6 min-h-[340px] justify-between">
              {formationRows.map((row, rIdx) => (
                <div
                  key={rIdx}
                  className="flex items-start justify-around gap-1.5 sm:gap-3"
                >
                  {row.map((player, pIdx) => (
                    <button
                      type="button"
                      key={`${player.id || player.name}-${pIdx}`}
                      onClick={() => onSelectPlayer?.(player, activeClubName)}
                      className={`flex flex-col items-center text-center max-w-[78px] sm:max-w-[92px] min-w-0 transition-transform ${
                        onSelectPlayer ? 'cursor-pointer hover:scale-105' : 'cursor-default'
                      }`}
                    >
                      <div className="relative">
                        <PlayerAvatar player={player} accent={side} size="pitch" />
                        {player.jersey && (
                          <span className="absolute -bottom-1 -start-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0B110E] text-white font-mono text-[10px] font-bold flex items-center justify-center ring-1 ring-white">
                            {player.jersey}
                          </span>
                        )}
                        {player.scored && (
                          <span
                            title={t.match.goal}
                            className="absolute -top-1 -end-1 w-4 h-4 rounded-full bg-emerald-400 text-[#0B110E] text-[9px] font-bold flex items-center justify-center ring-1 ring-white"
                          >
                            ⚽
                          </span>
                        )}
                        {!player.scored && player.redCard && (
                          <span
                            title={t.match.redCard}
                            className="absolute -top-0.5 -end-0.5 w-2.5 h-3.5 rounded-[2px] bg-[#D21034] ring-1 ring-white"
                          />
                        )}
                        {!player.scored && !player.redCard && player.yellowCard && (
                          <span
                            title={t.match.yellowCard}
                            className="absolute -top-0.5 -end-0.5 w-2.5 h-3.5 rounded-[2px] bg-amber-400 ring-1 ring-white"
                          />
                        )}
                        {player.stats?.rating && (
                          <span className="absolute -top-1 -start-1 min-w-[24px] h-[16px] px-1 rounded-full bg-amber-400 text-[#0B1220] font-mono text-[9px] font-extrabold flex items-center justify-center ring-1 ring-white">
                            {player.stats.rating}
                          </span>
                        )}
                      </div>
                      <span className="mt-2 px-1.5 py-0.5 rounded bg-black/55 text-white text-[10px] sm:text-[11px] font-semibold leading-tight max-w-full truncate">
                        {getShortDisplayName(player)}
                      </span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Starting XI Full-Name Photo List */}
          <div className="rounded-xl bg-slate-50 dark:bg-[#0B110E] border border-slate-200/80 dark:border-emerald-950/60 p-4 space-y-3">
            <h4 className="text-xs font-bold text-[#047857] dark:text-emerald-400">
              {t.match.startersLabel} · {side === 'home' ? homeName : awayName}
            </h4>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {starters.map((player, idx) => (
                <li key={`list-${player.id || player.name}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => onSelectPlayer?.(player, activeClubName)}
                    className={`w-full text-start flex items-center gap-2.5 p-2 rounded-xl bg-white dark:bg-[#0E1217] border border-black/[0.06] dark:border-white/[0.07] transition-colors ${
                      onSelectPlayer ? 'cursor-pointer hover:border-[#059669]/50 dark:hover:border-emerald-500/40' : 'cursor-default'
                    }`}
                  >
                    <PlayerAvatar player={player} accent={side} size="list" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-bold text-[#0B1220] dark:text-white leading-snug break-words">
                        {player.name}
                      </p>
                      <p className="text-[11px] font-mono text-[#5A6577] dark:text-[#8B96A8] flex items-center gap-1.5">
                        {player.jersey && <span>#{player.jersey}</span>}
                        {player.position && <span>· {player.position}</span>}
                        {player.stats?.goals ? <span>· ⚽ {player.stats.goals}</span> : null}
                      </p>
                    </div>
                    {player.stats?.rating && (
                      <span className="font-mono text-[11px] font-extrabold px-2 py-0.5 rounded-lg bg-emerald-500/15 text-[#059669] dark:text-emerald-300 shrink-0">
                        {player.stats.rating}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Substitutes / Bench */}
          {bench.length > 0 && (
            <div className="rounded-xl bg-[#F4F6F9] dark:bg-[#0A0D12] border border-black/[0.06] dark:border-white/[0.07] p-4 space-y-2.5">
              <h4 className="text-xs font-bold text-[#5A6577] dark:text-[#8B96A8]">
                {t.match.benchLabel} ({bench.length})
              </h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {bench.map((player, idx) => (
                  <li key={`bench-${player.id || player.name}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => onSelectPlayer?.(player, activeClubName)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-[#0E1217] border border-black/[0.06] dark:border-white/[0.06] transition-colors ${
                        onSelectPlayer ? 'cursor-pointer hover:border-[#059669]/50 dark:hover:border-emerald-500/40' : 'cursor-default'
                      }`}
                    >
                      <span className="font-semibold text-[#0B1220] dark:text-slate-200 break-words">
                        {player.jersey ? (
                          <span className="font-mono text-slate-400 me-1.5">#{player.jersey}</span>
                        ) : null}
                        {player.name}
                      </span>
                      {player.position && (
                        <span className="font-mono text-[10px] text-slate-400 shrink-0">
                          {player.position}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
