import { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Award,
  CheckCircle2,
  LogIn,
  LogOut,
  Medal,
  Minus,
  Plus,
  Send,
  Trophy,
} from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  sanitizeFirestoreId,
} from '../lib/firebase';
import { loadMatchesWithFallback } from '../services/sportsClientApi';
import type { MatchItem } from '../types/sports';
import { computeUserBadges, getBadgeLabel, type FanProfileDoc } from '../utils/fanBadges';
import { ClubBadge } from './ClubBadge';

interface ContestPickDoc {
  id: string;
  userId: string;
  displayName: string;
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  matchDate: string;
  predHome: number;
  predAway: number;
}

interface LeaderboardViewProps {
  lang: AppLang;
  matches: MatchItem[];
  onOpenMatch?: (match: MatchItem) => void;
}

function getIsoOffset(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function scorePick(
  predHome: number,
  predAway: number,
  actualHome: number,
  actualAway: number
): { pts: number; kind: 'exact' | 'outcome' | 'miss' } {
  if (predHome === actualHome && predAway === actualAway) {
    return { pts: 5, kind: 'exact' };
  }
  const predDiff = Math.sign(predHome - predAway);
  const actualDiff = Math.sign(actualHome - actualAway);
  if (predDiff === actualDiff) {
    return { pts: 2, kind: 'outcome' };
  }
  return { pts: 0, kind: 'miss' };
}

export function LeaderboardView({ lang, matches, onOpenMatch }: LeaderboardViewProps) {
  const isAr = lang === 'ar';
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [picks, setPicks] = useState<ContestPickDoc[]>([]);
  const [extraMatches, setExtraMatches] = useState<MatchItem[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { home: number; away: number }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scope, setScope] = useState<'all' | 'week'>('all');
  const [subTab, setSubTab] = useState<'pick' | 'board'>('pick');
  const [profiles, setProfiles] = useState<Map<string, FanProfileDoc>>(() => new Map());

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (next) => setUser(next));
    return () => unsub();
  }, []);

  useEffect(() => {
    let active = true;
    getDocs(query(collection(db, 'userProfiles'), limit(200)))
      .then((snap) => {
        if (!active) return;
        const map = new Map<string, FanProfileDoc>();
        snap.forEach((d) => {
          const data = d.data();
          if (typeof data.uid === 'string' && typeof data.favoriteClub === 'string') {
            map.set(data.uid, {
              uid: data.uid,
              displayName: String(data.displayName || 'Fan'),
              favoriteClub: data.favoriteClub,
              favoriteClubAr: String(data.favoriteClubAr || data.favoriteClub),
            });
          }
        });
        setProfiles(map);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Load yesterday's finished matches so picks from recent days score transparently
  useEffect(() => {
    let active = true;
    const yesterday = getIsoOffset(-1);
    const tomorrow = getIsoOffset(1);
    Promise.all([
      loadMatchesWithFallback(yesterday).catch(() => ({ matches: [] as MatchItem[] })),
      loadMatchesWithFallback(tomorrow).catch(() => ({ matches: [] as MatchItem[] })),
    ]).then(([yRes, tRes]) => {
      if (!active) return;
      setExtraMatches([...yRes.matches, ...tRes.matches]);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'contestPicks'), limit(250));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const next: ContestPickDoc[] = [];
        snap.forEach((d) => {
          const data = d.data();
          if (
            typeof data.userId === 'string' &&
            typeof data.matchId === 'string' &&
            typeof data.predHome === 'number' &&
            typeof data.predAway === 'number'
          ) {
            next.push({
              id: d.id,
              userId: data.userId,
              displayName: String(data.displayName || 'Fan'),
              matchId: data.matchId,
              homeTeam: String(data.homeTeam || ''),
              awayTeam: String(data.awayTeam || ''),
              matchDate: String(data.matchDate || ''),
              predHome: data.predHome,
              predAway: data.predAway,
            });
          }
        });
        setPicks(next);
      },
      (err) => {
        console.warn('Contest picks snapshot failed', err);
      }
    );
    return () => unsub();
  }, []);

  const allMatchesMap = useMemo(() => {
    const map = new Map<string, MatchItem>();
    for (const m of extraMatches) {
      map.set(sanitizeFirestoreId(m.id), m);
    }
    for (const m of matches) {
      map.set(sanitizeFirestoreId(m.id), m);
    }
    return map;
  }, [extraMatches, matches]);

  // Open matches for prediction (scheduled matches first)
  const pickableMatches = useMemo(() => {
    const seen = new Set<string>();
    const combined = [...matches, ...extraMatches.filter((m) => m.status === 'scheduled')];
    const unique: MatchItem[] = [];
    for (const m of combined) {
      if (m.status !== 'scheduled') continue;
      const key = sanitizeFirestoreId(m.id);
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(m);
    }
    return unique.slice(0, 12);
  }, [extraMatches, matches]);

  const myPicksByMatch = useMemo(() => {
    const map = new Map<string, ContestPickDoc>();
    if (!user) return map;
    for (const p of picks) {
      if (p.userId === user.uid) {
        map.set(p.matchId, p);
      }
    }
    return map;
  }, [picks, user]);

  const weekCutoff = useMemo(() => getIsoOffset(-7), []);

  const leaderboard = useMemo(() => {
    const table = new Map<
      string,
      {
        userId: string;
        displayName: string;
        points: number;
        exact: number;
        outcome: number;
        scored: number;
        totalPicks: number;
      }
    >();

    for (const p of picks) {
      if (scope === 'week' && p.matchDate < weekCutoff) continue;
      let entry = table.get(p.userId);
      if (!entry) {
        entry = {
          userId: p.userId,
          displayName: p.displayName,
          points: 0,
          exact: 0,
          outcome: 0,
          scored: 0,
          totalPicks: 0,
        };
        table.set(p.userId, entry);
      }
      entry.totalPicks += 1;
      const m = allMatchesMap.get(p.matchId);
      if (
        m &&
        m.status === 'finished' &&
        typeof m.home.score === 'number' &&
        typeof m.away.score === 'number'
      ) {
        const res = scorePick(p.predHome, p.predAway, m.home.score, m.away.score);
        entry.points += res.pts;
        entry.scored += 1;
        if (res.kind === 'exact') entry.exact += 1;
        if (res.kind === 'outcome') entry.outcome += 1;
      }
    }

    return Array.from(table.values()).sort(
      (a, b) =>
        b.points - a.points ||
        b.exact - a.exact ||
        b.outcome - a.outcome ||
        b.totalPicks - a.totalPicks
    );
  }, [allMatchesMap, picks, scope, weekCutoff]);

  const handleSignIn = async () => {
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setErrorMsg(
        isAr
          ? 'تعذّر تسجيل الدخول. تأكد من السماح بالنوافذ المنبثقة.'
          : 'Sign-in failed. Please allow popups and retry.'
      );
    }
  };

  const adjustDraft = (matchId: string, side: 'home' | 'away', delta: number) => {
    const safeId = sanitizeFirestoreId(matchId);
    const existing = myPicksByMatch.get(safeId);
    const curr = drafts[safeId] || {
      home: existing?.predHome ?? 1,
      away: existing?.predAway ?? 0,
    };
    const nextVal = Math.max(0, Math.min(20, curr[side] + delta));
    setDrafts((prev) => ({
      ...prev,
      [safeId]: { ...curr, [side]: nextVal },
    }));
  };

  const handleSavePick = async (match: MatchItem) => {
    setErrorMsg(null);
    if (!user || !user.emailVerified) {
      setErrorMsg(
        isAr
          ? 'يرجى تسجيل الدخول بحساب Google مُوثّق للمشاركة في المسابقة.'
          : 'Please sign in with a verified Google account to submit picks.'
      );
      return;
    }

    const safeMatchId = sanitizeFirestoreId(match.id);
    const pickId = `${user.uid}_${safeMatchId}`;
    const existing = myPicksByMatch.get(safeMatchId);
    const chosen = drafts[safeMatchId] || {
      home: existing?.predHome ?? 1,
      away: existing?.predAway ?? 0,
    };
    const displayName = (user.displayName || user.email?.split('@')[0] || 'Fan')
      .trim()
      .slice(0, 40);
    const rawDate = (match.kickoffIso || '').slice(0, 10);
    const matchDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? rawDate
      : getIsoOffset(0);

    setSavingId(safeMatchId);
    try {
      const ref = doc(db, 'contestPicks', pickId);
      if (existing) {
        await updateDoc(ref, {
          displayName,
          predHome: Math.trunc(chosen.home),
          predAway: Math.trunc(chosen.away),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          userId: user.uid,
          displayName,
          matchId: safeMatchId,
          homeTeam: match.home.name.slice(0, 60) || 'Home',
          awayTeam: match.away.name.slice(0, 60) || 'Away',
          matchDate,
          predHome: Math.trunc(chosen.home),
          predAway: Math.trunc(chosen.away),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setSavedNotice(
        isAr ? 'تم حفظ توقعك بنجاح' : lang === 'fr' ? 'Pronostic enregistré' : 'Pick saved!'
      );
      setTimeout(() => setSavedNotice(null), 2400);
    } catch (err) {
      setErrorMsg(
        isAr ? 'تعذر حفظ التوقع حالياً.' : 'Could not save pick right now.'
      );
      handleFirestoreError(err, existing ? OperationType.UPDATE : OperationType.CREATE, `contestPicks/${pickId}`);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Scoring Rules Summary Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#062114] via-[#0E1612] to-[#070D19] border border-white/[0.08] p-5 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="font-display text-lg font-extrabold flex items-center gap-2">
              <Trophy className="w-5 h-5 text-sky-400" />
              {isAr
                ? 'مسابقة توقع النتائج ولوحة المتصدرين'
                : lang === 'fr'
                ? 'Concours de pronostics & classement'
                : 'Score Prediction Contest & Leaderboard'}
            </h3>
            <p className="text-xs text-white/75">
              {isAr
                ? 'توقّع النتيجة الصحيحة قبل انطلاق المباراة واجمع النقاط تلقائياً بعد الصافرة النهائية.'
                : lang === 'fr'
                ? 'Prédisez le score exact avant le coup d’envoi et cumulez des points.'
                : 'Predict exact scores before kickoff and earn verified points after full time.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-bold">
              <span className="text-sky-300">
                {isAr ? 'نتيجة مطابقة: +5 نقاط' : 'Exact score: +5 pts'}
              </span>
              <span className="text-white/40">·</span>
              <span className="text-sky-300">
                {isAr ? 'توقع الفائز أو التعادل: +2 نقاط' : 'Correct outcome: +2 pts'}
              </span>
            </div>
          </div>

          <div className="shrink-0">
            {user ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-sky-300 truncate max-w-[140px]">
                  {user.displayName || user.email?.split('@')[0]}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut(auth)}
                  className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {isAr ? 'خروج' : 'Sign out'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="min-h-[42px] px-4 rounded-xl bg-sky-400 text-[#070D19] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                {isAr ? 'دخول بحساب Google للمشاركة' : 'Sign in with Google'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Sub-navigation: Submit Picks vs Leaderboard */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-black/[0.04] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.07]">
          <button
            type="button"
            onClick={() => setSubTab('pick')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              subTab === 'pick'
                ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                : 'text-[#526277] dark:text-[#94A3B8]'
            }`}
          >
            {isAr ? 'أدخل توقعاتك' : lang === 'fr' ? 'Mes pronostics' : 'Make Picks'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('board')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              subTab === 'board'
                ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                : 'text-[#526277] dark:text-[#94A3B8]'
            }`}
          >
            {isAr ? `لوحة المتصدرين (${leaderboard.length})` : `Leaderboard (${leaderboard.length})`}
          </button>
        </div>

        {subTab === 'board' && (
          <div className="inline-flex p-1 rounded-xl bg-black/[0.04] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.07] text-xs font-bold">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`min-h-[34px] px-3 rounded-lg cursor-pointer ${
                scope === 'all'
                  ? 'bg-white dark:bg-[#171D26] text-[#1D4ED8] dark:text-sky-400 shadow-xs'
                  : 'text-[#526277] dark:text-[#94A3B8]'
              }`}
            >
              {isAr ? 'الترتيب العام' : 'All-Time'}
            </button>
            <button
              type="button"
              onClick={() => setScope('week')}
              className={`min-h-[34px] px-3 rounded-lg cursor-pointer ${
                scope === 'week'
                  ? 'bg-white dark:bg-[#171D26] text-[#1D4ED8] dark:text-sky-400 shadow-xs'
                  : 'text-[#526277] dark:text-[#94A3B8]'
              }`}
            >
              {isAr ? 'هذا الأسبوع' : 'This Week'}
            </button>
          </div>
        )}
      </div>

      {savedNotice && (
        <div className="rounded-xl bg-blue-500/15 border border-blue-500/35 px-4 py-2.5 text-xs font-bold text-[#1D4ED8] dark:text-sky-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-4 py-2.5 text-xs font-bold text-rose-600 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {subTab === 'pick' ? (
        pickableMatches.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/75 dark:border-white/[0.07] p-8 text-center text-sm text-[#526277] dark:text-[#94A3B8]">
            {isAr
              ? 'لا توجد مباريات قادمة مفتوحة للتوقع حالياً. تحقق من تبويب لوحة المتصدرين.'
              : 'No upcoming matches open for picks right now.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {pickableMatches.map((m) => {
              const safeId = sanitizeFirestoreId(m.id);
              const existing = myPicksByMatch.get(safeId);
              const val = drafts[safeId] || {
                home: existing?.predHome ?? 1,
                away: existing?.predAway ?? 0,
              };
              const isSaving = savingId === safeId;

              return (
                <div
                  key={m.id}
                  className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/75 dark:border-white/[0.07] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#526277] dark:text-[#94A3B8]">
                    <span className="truncate">
                      {lang === 'ar'
                        ? m.leagueNameAr
                        : lang === 'fr'
                        ? m.leagueNameFr
                        : m.leagueName}
                    </span>
                    <span className="font-mono tabular-nums shrink-0 text-[#1D4ED8] dark:text-sky-400">
                      {m.kickoffTime}
                    </span>
                  </div>

                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenMatch?.(m)}
                      className="flex flex-col items-center gap-1.5 text-center cursor-pointer"
                    >
                      <ClubBadge
                        name={m.home.name}
                        shortName={m.home.shortName}
                        logo={m.home.logo}
                        size="sm"
                      />
                      <span className="text-xs font-bold text-[#0A1628] dark:text-white leading-tight line-clamp-2">
                        {isAr ? m.home.nameAr : m.home.name}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <div className="flex flex-col items-center gap-1">
                        <button
                          type="button"
                          onClick={() => adjustDraft(m.id, 'home', 1)}
                          aria-label="Increase home score"
                          className="w-7 h-7 rounded-lg bg-[#F3F5F9] dark:bg-[#171D26] text-[#0A1628] dark:text-white flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <span className="font-mono text-xl font-extrabold tabular-nums text-[#0A1628] dark:text-white w-8 text-center">
                          {val.home}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustDraft(m.id, 'home', -1)}
                          aria-label="Decrease home score"
                          className="w-7 h-7 rounded-lg bg-[#F3F5F9] dark:bg-[#171D26] text-[#0A1628] dark:text-white flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-mono text-lg font-bold text-[#526277] dark:text-[#94A3B8]">
                        :
                      </span>

                      <div className="flex flex-col items-center gap-1">
                        <button
                          type="button"
                          onClick={() => adjustDraft(m.id, 'away', 1)}
                          aria-label="Increase away score"
                          className="w-7 h-7 rounded-lg bg-[#F3F5F9] dark:bg-[#171D26] text-[#0A1628] dark:text-white flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <span className="font-mono text-xl font-extrabold tabular-nums text-[#0A1628] dark:text-white w-8 text-center">
                          {val.away}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustDraft(m.id, 'away', -1)}
                          aria-label="Decrease away score"
                          className="w-7 h-7 rounded-lg bg-[#F3F5F9] dark:bg-[#171D26] text-[#0A1628] dark:text-white flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenMatch?.(m)}
                      className="flex flex-col items-center gap-1.5 text-center cursor-pointer"
                    >
                      <ClubBadge
                        name={m.away.name}
                        shortName={m.away.shortName}
                        logo={m.away.logo}
                        size="sm"
                      />
                      <span className="text-xs font-bold text-[#0A1628] dark:text-white leading-tight line-clamp-2">
                        {isAr ? m.away.nameAr : m.away.name}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => void handleSavePick(m)}
                    className={`w-full min-h-[40px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 ${
                      existing
                        ? 'bg-blue-500/15 text-[#1D4ED8] dark:text-sky-300 border border-blue-500/35'
                        : 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isSaving
                      ? isAr
                        ? 'جارٍ الحفظ...'
                        : 'Saving...'
                      : existing
                      ? isAr
                        ? `تحديث توقعك (${existing.predHome}-${existing.predAway})`
                        : `Update Pick (${existing.predHome}-${existing.predAway})`
                      : isAr
                      ? 'تثبيت التوقع'
                      : 'Submit Pick'}
                  </button>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-4">
          {leaderboard.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/75 dark:border-white/[0.07] p-8 text-center text-sm text-[#526277] dark:text-[#94A3B8]">
              {isAr
                ? 'كن أول من يشارك في المسابقة ويتصدر القائمة!'
                : 'Be the first to join the leaderboard!'}
            </div>
          ) : (
            <>
              {/* Top 3 Podium */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {leaderboard.slice(0, 3).map((row, idx) => {
                  const prof = profiles.get(row.userId);
                  const clubName = prof ? (isAr ? prof.favoriteClubAr : prof.favoriteClub) : '';
                  const badges = computeUserBadges({
                    rank: idx + 1,
                    exact: row.exact,
                    totalPicks: row.totalPicks,
                  });
                  return (
                    <div
                      key={row.userId}
                      className={`rounded-2xl p-4 border flex items-center gap-3 ${
                        idx === 0
                          ? 'bg-gradient-to-br from-sky-500/15 to-sky-500/10 border-blue-500/35'
                          : 'bg-white dark:bg-[#0F172A] border-slate-200/75 dark:border-white/[0.07]'
                      }`}
                    >
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-mono font-extrabold text-sm ${
                          idx === 0
                            ? 'bg-sky-400 text-[#0A1628]'
                            : idx === 1
                            ? 'bg-slate-300 text-[#0A1628]'
                            : 'bg-blue-700/80 text-white'
                        }`}
                      >
                        {idx === 0 ? <Trophy className="w-5 h-5" /> : <Medal className="w-5 h-5" />}
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-sm font-extrabold text-[#0A1628] dark:text-white truncate">
                          {row.displayName}
                        </p>
                        <p className="text-[11px] text-[#526277] dark:text-[#94A3B8]">
                          <span className="font-mono font-bold text-[#1D4ED8] dark:text-sky-400">
                            {row.points}
                          </span>{' '}
                          {isAr ? 'نقطة' : 'pts'} · {row.exact}{' '}
                          {isAr ? 'مطابقة' : 'exact'}
                        </p>
                        {(clubName || badges.length > 0) && (
                          <div className="flex flex-wrap items-center gap-1 pt-0.5">
                            {clubName && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/12 text-[#1D4ED8] dark:text-sky-300 truncate max-w-[110px]">
                                {clubName}
                              </span>
                            )}
                            {badges.slice(0, 1).map((b) => (
                              <span
                                key={b.id}
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                  b.tone === 'amber'
                                    ? 'bg-blue-500/15 text-sky-600 dark:text-sky-300'
                                    : b.tone === 'emerald'
                                    ? 'bg-blue-500/15 text-[#1D4ED8] dark:text-sky-300'
                                    : 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                                }`}
                              >
                                {getBadgeLabel(b, lang)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Ranked Table */}
              <div className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/75 dark:border-white/[0.07] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200/75 dark:border-white/[0.07] text-[#526277] dark:text-[#94A3B8]">
                        <th className="py-3 px-3 text-start">#</th>
                        <th className="py-3 px-3 text-start">
                          {isAr ? 'المشارك' : 'Participant'}
                        </th>
                        <th className="py-3 px-3 text-center">
                          {isAr ? 'النقاط' : 'Pts'}
                        </th>
                        <th className="py-3 px-3 text-center">
                          {isAr ? 'مطابقة' : 'Exact'}
                        </th>
                        <th className="py-3 px-3 text-center">
                          {isAr ? 'صحيحة' : 'W/D/L'}
                        </th>
                        <th className="py-3 px-3 text-center">
                          {isAr ? 'التوقعات' : 'Picks'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.05]">
                      {leaderboard.map((row, idx) => {
                        const isMe = user?.uid === row.userId;
                        const prof = profiles.get(row.userId);
                        const clubName = prof ? (isAr ? prof.favoriteClubAr : prof.favoriteClub) : '';
                        const badges = computeUserBadges({
                          rank: idx + 1,
                          exact: row.exact,
                          totalPicks: row.totalPicks,
                        });
                        return (
                          <tr
                            key={row.userId}
                            className={
                              isMe
                                ? 'bg-blue-500/12'
                                : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                            }
                          >
                            <td className="py-3 px-3 font-mono font-bold tabular-nums text-[#526277] dark:text-[#94A3B8]">
                              {idx + 1}
                            </td>
                            <td className="py-3 px-3 font-bold text-[#0A1628] dark:text-white">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {idx === 0 && <Award className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                                <span className="truncate max-w-[150px]">{row.displayName}</span>
                                {isMe && (
                                  <span className="text-[10px] font-bold text-[#1D4ED8] dark:text-sky-400">
                                    ({isAr ? 'أنت' : 'You'})
                                  </span>
                                )}
                                {clubName && (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-500/12 text-[#1D4ED8] dark:text-sky-300 truncate max-w-[100px]">
                                    {clubName}
                                  </span>
                                )}
                                {badges.slice(0, 1).map((b) => (
                                  <span
                                    key={b.id}
                                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                      b.tone === 'amber'
                                        ? 'bg-blue-500/15 text-sky-600 dark:text-sky-300'
                                        : b.tone === 'emerald'
                                        ? 'bg-blue-500/15 text-[#1D4ED8] dark:text-sky-300'
                                        : 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                                    }`}
                                  >
                                    {getBadgeLabel(b, lang)}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-center font-mono font-extrabold tabular-nums text-[#1D4ED8] dark:text-sky-400">
                              {row.points}
                            </td>
                            <td className="py-3 px-3 text-center font-mono tabular-nums text-[#0A1628] dark:text-white">
                              {row.exact}
                            </td>
                            <td className="py-3 px-3 text-center font-mono tabular-nums text-[#526277] dark:text-[#94A3B8]">
                              {row.outcome}
                            </td>
                            <td className="py-3 px-3 text-center font-mono tabular-nums text-[#526277] dark:text-[#94A3B8]">
                              {row.totalPicks}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
