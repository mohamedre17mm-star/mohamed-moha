import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from 'firebase/firestore';
import { Check, Flag, LogIn, LogOut, MessageSquare, Send, ShieldCheck, Trash2 } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import { checkIsAdminUser, isOwnerAdminUser } from '../lib/admin';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  sanitizeFirestoreId,
} from '../lib/firebase';
import type { MatchItem } from '../types/sports';
import type { FanProfileDoc } from '../utils/fanBadges';

type VoteChoice = 'home' | 'draw' | 'away';
type TeamTag = 'home' | 'away' | 'neutral';

interface VoteRecord {
  userId: string;
  choice: VoteChoice;
}

interface CommentRecord {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  teamTag: TeamTag;
  createdAt?: Timestamp | null;
}

interface MatchFanZoneProps {
  lang: AppLang;
  match: MatchItem;
}

export function MatchFanZone({ lang, match }: MatchFanZoneProps) {
  const t = TRANSLATIONS[lang];
  const safeMatchId = useMemo(() => sanitizeFirestoreId(match.id), [match.id]);
  const homeName = lang === 'ar' ? match.home.nameAr : match.home.name;
  const awayName = lang === 'ar' ? match.away.nameAr : match.away.name;

  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [isAdmin, setIsAdmin] = useState<boolean>(() => isOwnerAdminUser(auth.currentUser));
  const [authReady, setAuthReady] = useState(Boolean(auth.currentUser));
  const [votes, setVotes] = useState<VoteRecord[]>([]);
  const [comments, setComments] = useState<CommentRecord[]>([]);
  const [commentText, setCommentText] = useState('');
  const [teamTag, setTeamTag] = useState<TeamTag>('neutral');
  const [submittingVote, setSubmittingVote] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<Map<string, FanProfileDoc>>(() => new Map());
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportedIds, setReportedIds] = useState<Set<string>>(() => new Set());
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      void checkIsAdminUser(nextUser).then((r) => setIsAdmin(r.isAdmin));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    let active = true;
    getDocs(query(collection(db, 'userProfiles'), limit(150)))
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
  }, [safeMatchId]);

  useEffect(() => {
    setSyncError(null);
    const votesRef = query(collection(db, 'matches', safeMatchId, 'votes'), limit(200));
    const commentsRef = query(
      collection(db, 'matches', safeMatchId, 'comments'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubVotes = onSnapshot(
      votesRef,
      (snap) => {
        const list: VoteRecord[] = snap.docs
          .map((d) => d.data() as Partial<VoteRecord>)
          .filter(
            (v): v is VoteRecord =>
              typeof v.userId === 'string' &&
              (v.choice === 'home' || v.choice === 'draw' || v.choice === 'away')
          );
        setVotes(list);
      },
      (err) => {
        console.error('Votes snapshot error:', err);
      }
    );

    const unsubComments = onSnapshot(
      commentsRef,
      (snap) => {
        const list: CommentRecord[] = snap.docs.map((d) => {
          const data = d.data() as Partial<CommentRecord>;
          return {
            id: d.id,
            authorId: data.authorId || '',
            authorName: data.authorName || 'Fan',
            text: data.text || '',
            teamTag:
              data.teamTag === 'home' || data.teamTag === 'away' ? data.teamTag : 'neutral',
            createdAt: data.createdAt ?? null,
          };
        });
        setComments(list);
      },
      (err) => {
        console.error('Comments snapshot error:', err);
      }
    );

    return () => {
      unsubVotes();
      unsubComments();
    };
  }, [safeMatchId]);

  const counts = useMemo(() => {
    let home = 0;
    let draw = 0;
    let away = 0;
    for (const v of votes) {
      if (v.choice === 'home') home += 1;
      else if (v.choice === 'draw') draw += 1;
      else if (v.choice === 'away') away += 1;
    }
    const total = home + draw + away;
    return {
      home,
      draw,
      away,
      total,
      homePct: total > 0 ? Math.round((home / total) * 100) : 0,
      drawPct: total > 0 ? Math.round((draw / total) * 100) : 0,
      awayPct: total > 0 ? Math.round((away / total) * 100) : 0,
    };
  }, [votes]);

  const myVote = useMemo(
    () => (user ? votes.find((v) => v.userId === user.uid)?.choice ?? null : null),
    [votes, user]
  );

  const handleSignIn = async () => {
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setSyncError(t.match.syncError);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
  };

  const handleVote = async (choice: VoteChoice) => {
    if (!user || !user.emailVerified) {
      await handleSignIn();
      return;
    }
    setSubmittingVote(true);
    setSyncError(null);
    const votePath = `matches/${safeMatchId}/votes/${user.uid}`;
    try {
      await setDoc(doc(db, 'matches', safeMatchId, 'votes', user.uid), {
        matchId: safeMatchId,
        userId: user.uid,
        choice,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, votePath);
      } catch {
        setSyncError(t.match.syncError);
      }
    } finally {
      setSubmittingVote(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = commentText.trim().slice(0, 280);
    if (!cleanText) return;
    if (!user || !user.emailVerified) {
      await handleSignIn();
      return;
    }

    const cleanAuthor =
      (user.displayName || user.email?.split('@')[0] || 'Fan').trim().slice(0, 40) || 'Fan';

    setSubmittingComment(true);
    setSyncError(null);
    const colPath = `matches/${safeMatchId}/comments`;
    try {
      await addDoc(collection(db, 'matches', safeMatchId, 'comments'), {
        matchId: safeMatchId,
        authorId: user.uid,
        authorName: cleanAuthor,
        text: cleanText,
        teamTag,
        createdAt: serverTimestamp(),
      });
      setCommentText('');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, colPath);
      } catch {
        setSyncError(t.match.syncError);
      }
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!user) return;
    setSyncError(null);
    const docPath = `matches/${safeMatchId}/comments/${commentId}`;
    try {
      await deleteDoc(doc(db, 'matches', safeMatchId, 'comments', commentId));
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      } catch {
        setSyncError(t.match.syncError);
      }
    }
  };

  const handleReportComment = async (
    comment: CommentRecord,
    reason: 'abuse' | 'spam' | 'offtopic' | 'other'
  ) => {
    if (!user || !user.emailVerified) {
      await handleSignIn();
      return;
    }
    setSubmittingReport(true);
    setSyncError(null);
    try {
      await addDoc(collection(db, 'commentReports'), {
        matchId: safeMatchId,
        commentId: comment.id,
        commentAuthorId: comment.authorId || 'unknown',
        commentAuthorName: (comment.authorName || 'Fan').slice(0, 40),
        commentText: (comment.text || '').slice(0, 280),
        reason,
        reporterId: user.uid,
        createdAt: serverTimestamp(),
      });
      setReportedIds((prev) => new Set(prev).add(comment.id));
      setReportingId(null);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'commentReports');
      } catch {
        setSyncError(t.match.syncError);
      }
    } finally {
      setSubmittingReport(false);
    }
  };

  const formatTimestamp = (ts?: Timestamp | null): string => {
    if (!ts || typeof ts.toDate !== 'function') return '';
    try {
      return ts.toDate().toLocaleTimeString(lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-GB', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="space-y-5">
      {/* Google Account Status Bar */}
      <div className="rounded-xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F1F5FB] dark:bg-[#070D19] p-3.5 flex flex-wrap items-center justify-between gap-3">
        {!authReady ? (
          <span className="text-xs text-[#526277] dark:text-[#94A3B8]">...</span>
        ) : user ? (
          <>
            <div className="min-w-0 flex items-center gap-2">
              <p className="text-xs font-bold text-[#0A1628] dark:text-white truncate">
                {user.displayName || user.email}
              </p>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-[#1D4ED8]/10 dark:bg-blue-500/20 text-[#1D4ED8] dark:text-sky-300 shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  {t.match.adminBadge}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[36px] px-3 rounded-lg border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] text-xs font-semibold text-[#526277] dark:text-[#CBD5E1] hover:text-[#BE123C] dark:hover:text-rose-400 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t.match.signOut}
            </button>
          </>
        ) : (
          <>
            <p className="text-xs text-[#526277] dark:text-[#CBD5E1] flex-1 min-w-[200px]">
              {t.match.signInPrompt}
            </p>
            <button
              type="button"
              onClick={handleSignIn}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-[#070D19] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              {t.match.signInGoogle}
            </button>
          </>
        )}
      </div>

      {syncError && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2.5 text-xs font-semibold text-[#BE123C] dark:text-rose-300">
          {syncError}
        </div>
      )}

      {/* Match Prediction Poll */}
      <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F1F5FB] dark:bg-[#070D19] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#0A1628] dark:text-white">
              {t.match.pollTitle}
            </h4>
            <p className="text-xs text-[#526277] dark:text-[#94A3B8] mt-0.5">
              {t.match.pollVoteHint}
            </p>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#526277] dark:text-[#94A3B8] shrink-0">
            {counts.total} {t.match.totalVotes}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {(
            [
              { id: 'home', label: homeName, pct: counts.homePct, count: counts.home },
              { id: 'draw', label: t.match.drawOption, pct: counts.drawPct, count: counts.draw },
              { id: 'away', label: awayName, pct: counts.awayPct, count: counts.away },
            ] as const
          ).map((opt) => {
            const selected = myVote === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={submittingVote}
                onClick={() => handleVote(opt.id)}
                className={`relative overflow-hidden min-h-[54px] px-3.5 py-2.5 rounded-xl border text-start transition-colors cursor-pointer ${
                  selected
                    ? 'border-[#1D4ED8] dark:border-sky-500 bg-blue-50/70 dark:bg-blue-950/45'
                    : 'border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] hover:bg-[#F3F5F9] dark:hover:bg-blue-950/20'
                }`}
              >
                <div
                  className={`absolute inset-y-0 start-0 transition-all pointer-events-none ${
                    selected
                      ? 'bg-[#1D4ED8]/15 dark:bg-blue-500/20'
                      : 'bg-slate-100/70 dark:bg-blue-950/45'
                  }`}
                  style={{ width: `${opt.pct}%` }}
                />
                <div className="relative flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0A1628] dark:text-white truncate">
                    {opt.label}
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#1D4ED8] dark:text-sky-400 shrink-0">
                    {opt.pct}%
                  </span>
                </div>
                <p className="relative font-mono text-[11px] tabular-nums text-[#526277] dark:text-[#94A3B8] mt-0.5">
                  {opt.count}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fan Comments Thread */}
      <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#070D19] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-[#0A1628] dark:text-white inline-flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#1D4ED8] dark:text-sky-400" />
            {t.match.commentsTitle}
          </h4>
          <span className="font-mono text-xs tabular-nums text-[#526277] dark:text-[#94A3B8]">
            {comments.length}
          </span>
        </div>

        {/* Compose Form */}
        <form onSubmit={handlePostComment} className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#526277] dark:text-[#94A3B8] me-1">
              {t.match.supporting}:
            </span>
            {(
              [
                { id: 'home', label: homeName },
                { id: 'neutral', label: t.match.neutralFan },
                { id: 'away', label: awayName },
              ] as const
            ).map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => setTeamTag(tag.id)}
                className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  teamTag === tag.id
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8] dark:bg-sky-400 dark:border-sky-500 dark:text-[#070D19]'
                    : 'bg-[#F3F5F9] dark:bg-[#0F172A] text-[#526277] dark:text-[#CBD5E1] border-slate-200/75 dark:border-white/[0.07]'
                }`}
              >
                {tag.label}
              </button>
            ))}
          </div>

          <div className="flex items-stretch gap-2">
            <input
              type="text"
              value={commentText}
              maxLength={280}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={t.match.commentPlaceholder}
              className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F3F5F9] dark:bg-[#0F172A] text-sm text-[#0A1628] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/40"
            />
            <button
              type="submit"
              disabled={submittingComment || !commentText.trim()}
              className="min-h-[44px] px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-[#070D19] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              {t.match.postComment}
            </button>
          </div>
        </form>

        {/* Comments Feed */}
        {comments.length === 0 ? (
          <p className="text-xs text-[#526277] dark:text-[#94A3B8] text-center py-6">
            {t.match.noComments}
          </p>
        ) : (
          <ul className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
            {comments.map((c) => {
              const badgeLabel =
                c.teamTag === 'home'
                  ? homeName
                  : c.teamTag === 'away'
                  ? awayName
                  : t.match.neutralFan;
              const isMine = Boolean(user && c.authorId === user.uid);
              const prof = profiles.get(c.authorId);
              const clubBadge = prof ? (lang === 'ar' ? prof.favoriteClubAr : prof.favoriteClub) : '';
              const isReported = reportedIds.has(c.id);
              const isPickingReason = reportingId === c.id;
              return (
                <li key={c.id} className="py-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                      <span className="text-xs font-bold text-[#0A1628] dark:text-white truncate">
                        {c.authorName}
                      </span>
                      {clubBadge && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/12 text-[#1D4ED8] dark:text-sky-300 truncate max-w-[120px]">
                          {clubBadge}
                        </span>
                      )}
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-[#0F172A] text-[#526277] dark:text-[#CBD5E1] truncate max-w-[140px]">
                        {badgeLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-[11px] tabular-nums text-slate-400">
                        {formatTimestamp(c.createdAt)}
                      </span>
                      {!isMine && (
                        isReported ? (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-blue-600 px-1">
                            <Check className="w-3 h-3" />
                            {lang === 'ar' ? 'تم البلاغ' : 'Reported'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setReportingId(isPickingReason ? null : c.id)}
                            aria-label={lang === 'ar' ? 'إبلاغ عن التعليق' : 'Report comment'}
                            className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
                          >
                            <Flag className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                      {(isMine || isAdmin) && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(c.id)}
                          aria-label={t.match.deleteComment}
                          className="p-1 text-slate-400 hover:text-[#BE123C] dark:hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed break-words">
                    {c.text}
                  </p>
                  {isPickingReason && (
                    <div className="pt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-[#526277] dark:text-[#94A3B8]">
                        {lang === 'ar' ? 'سبب البلاغ:' : 'Reason:'}
                      </span>
                      {(
                        [
                          { id: 'abuse', ar: 'إساءة', en: 'Abuse' },
                          { id: 'spam', ar: 'إزعاج / سبام', en: 'Spam' },
                          { id: 'offtopic', ar: 'خارج الموضوع', en: 'Off-topic' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={submittingReport}
                          onClick={() => void handleReportComment(c, opt.id)}
                          className="min-h-[28px] px-2.5 rounded-lg bg-blue-500/15 hover:bg-sky-400/25 text-blue-700 dark:text-sky-300 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          {lang === 'ar' ? opt.ar : opt.en}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setReportingId(null)}
                        className="min-h-[28px] px-2 text-[11px] font-semibold text-[#526277] dark:text-[#94A3B8] cursor-pointer"
                      >
                        {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
