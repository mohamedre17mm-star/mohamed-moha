import { useEffect, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  Award,
  BarChart3,
  Bell,
  CheckCircle2,
  Download,
  Eye,
  LogIn,
  LogOut,
  Play,
  RefreshCw,
  Shield,
  Smartphone,
  UserCircle,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { fetchOwnerAppStats, type AppAnalyticsSummary } from '../utils/appAnalytics';
import { POPULAR_FAN_CLUBS } from '../utils/fanBadges';
import {
  isVibrationSupported,
  playAlertChime,
  previewGoalSound,
  SOUND_PRESET_OPTIONS,
  triggerAlertVibration,
  VIBRATION_PATTERN_OPTIONS,
  type GoalAlertPrefs,
  type GoalSoundPreset,
  type VibrationPatternId,
} from '../utils/goalAlerts';

interface FanProfileModalProps {
  lang: AppLang;
  open: boolean;
  alertPrefs: GoalAlertPrefs;
  onUpdateAlertPrefs: (next: GoalAlertPrefs) => void;
  onTestAlert?: () => void;
  onClose: () => void;
}

export function FanProfileModal({
  lang,
  open,
  alertPrefs,
  onUpdateAlertPrefs,
  onTestAlert,
  onClose,
}: FanProfileModalProps) {
  const isAr = lang === 'ar';
  const isFr = lang === 'fr';
  const [section, setSection] = useState<'profile' | 'alerts'>('profile');
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [displayName, setDisplayName] = useState('');
  const [selectedClub, setSelectedClub] = useState('Algeria');
  const [hasExistingDoc, setHasExistingDoc] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [alertsSavedToast, setAlertsSavedToast] = useState(false);
  const [ownerStats, setOwnerStats] = useState<AppAnalyticsSummary | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const vibrationAvailable = isVibrationSupported();

  const loadOwnerStats = async () => {
    setLoadingStats(true);
    const data = await fetchOwnerAppStats();
    setOwnerStats(data);
    setLoadingStats(false);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (next) => setUser(next));
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!open || !user) return;
    let cancelled = false;
    setLoading(true);
    setNotice(null);
    setErrMsg(null);
    getDoc(doc(db, 'userProfiles', user.uid))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          const data = snap.data();
          setHasExistingDoc(true);
          setDisplayName(String(data.displayName || user.displayName || 'Fan'));
          setSelectedClub(String(data.favoriteClub || 'Algeria'));
        } else {
          setHasExistingDoc(false);
          setDisplayName((user.displayName || user.email?.split('@')[0] || 'Fan').slice(0, 40));
          setSelectedClub('Algeria');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHasExistingDoc(false);
          setDisplayName((user.displayName || user.email?.split('@')[0] || 'Fan').slice(0, 40));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    if (user.emailVerified) {
      fetchOwnerAppStats().then((data) => {
        if (!cancelled) setOwnerStats(data);
      });
    } else {
      setOwnerStats(null);
    }
    return () => {
      cancelled = true;
    };
  }, [open, user]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const flashSaved = () => {
    setAlertsSavedToast(true);
    window.setTimeout(() => setAlertsSavedToast(false), 1600);
  };

  const handleSelectSound = (preset: GoalSoundPreset) => {
    const next: GoalAlertPrefs = {
      ...alertPrefs,
      sound: preset !== 'none',
      soundPreset: preset,
    };
    onUpdateAlertPrefs(next);
    if (preset !== 'none') {
      previewGoalSound(preset, alertPrefs.soundVolume);
    }
    flashSaved();
  };

  const handleVolumeChange = (nextVol: number) => {
    const clamped = Math.max(0.2, Math.min(1, nextVol));
    onUpdateAlertPrefs({ ...alertPrefs, soundVolume: clamped });
  };

  const handleSelectVibration = (patternId: VibrationPatternId) => {
    onUpdateAlertPrefs({ ...alertPrefs, vibrationPattern: patternId });
    if (patternId !== 'off') {
      triggerAlertVibration(patternId, 'goal');
    }
    flashSaved();
  };

  const handleTestFullAlert = () => {
    if (onTestAlert) {
      onTestAlert();
    } else {
      playAlertChime('goal', {
        soundPreset: alertPrefs.soundPreset,
        soundVolume: alertPrefs.soundVolume,
        vibrationPattern: alertPrefs.vibrationPattern,
      });
    }
    flashSaved();
  };

  const handleSignIn = async () => {
    setErrMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setErrMsg(isAr ? 'تعذّر تسجيل الدخول بحساب Google.' : 'Google sign-in failed.');
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) {
      setErrMsg(isAr ? 'يرجى تسجيل الدخول بحساب موثق.' : 'Please sign in with a verified account.');
      return;
    }
    const cleanName = displayName.trim().slice(0, 40) || 'Fan';
    const clubMeta =
      POPULAR_FAN_CLUBS.find((c) => c.name === selectedClub) || POPULAR_FAN_CLUBS[0];

    setSaving(true);
    setErrMsg(null);
    const ref = doc(db, 'userProfiles', user.uid);
    try {
      if (hasExistingDoc) {
        await updateDoc(ref, {
          displayName: cleanName,
          favoriteClub: clubMeta.name.slice(0, 60),
          favoriteClubAr: clubMeta.nameAr.slice(0, 60),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          uid: user.uid,
          displayName: cleanName,
          favoriteClub: clubMeta.name.slice(0, 60),
          favoriteClubAr: clubMeta.nameAr.slice(0, 60),
          updatedAt: serverTimestamp(),
        });
        setHasExistingDoc(true);
      }
      setNotice(isAr ? 'تم حفظ ملف المشجع الخاص بك!' : 'Fan profile saved!');
      setTimeout(() => setNotice(null), 2400);
    } catch (err) {
      setErrMsg(isAr ? 'تعذر حفظ الملف الشخصي.' : 'Failed to save profile.');
      handleFirestoreError(
        err,
        hasExistingDoc ? OperationType.UPDATE : OperationType.CREATE,
        `userProfiles/${user.uid}`
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/85 dark:border-white/[0.08] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#0F295C] via-[#0A1628] to-[#070D19] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <UserCircle className="w-5 h-5 text-sky-400 shrink-0" />
            <h2 className="font-display text-base font-extrabold truncate">
              {isAr
                ? 'ملف المشجع والإعدادات'
                : isFr
                ? 'Profil & Paramètres'
                : 'Fan Profile & Settings'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[36px] min-w-[36px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Switcher */}
        <div className="px-5 pt-3 pb-2 bg-[#F8FAFC] dark:bg-[#0B1222] border-b border-slate-200/80 dark:border-white/[0.07] flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSection('profile')}
            className={`flex-1 min-h-[38px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              section === 'profile'
                ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                : 'text-[#526277] dark:text-[#94A3B8] hover:bg-slate-200/60 dark:hover:bg-white/[0.06]'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>{isAr ? 'ملف المشجع' : isFr ? 'Profil Fan' : 'Fan Profile'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('alerts')}
            className={`flex-1 min-h-[38px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              section === 'alerts'
                ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                : 'text-[#526277] dark:text-[#94A3B8] hover:bg-slate-200/60 dark:hover:bg-white/[0.06]'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>
              {isAr
                ? 'الصوت والاهتزاز'
                : isFr
                ? 'Sons & Vibrations'
                : 'Sound & Vibration'}
            </span>
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {section === 'alerts' ? (
            <div className="space-y-5">
              {/* Quick sound status + saved indicator */}
              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#F1F5FB] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.07] px-3.5 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {alertPrefs.sound && alertPrefs.soundPreset !== 'none' ? (
                    <Volume2 className="w-4 h-4 text-[#1D4ED8] dark:text-sky-400 shrink-0" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#0A1628] dark:text-white truncate">
                      {isAr
                        ? 'تخصيص تنبيه الأهداف'
                        : isFr
                        ? 'Personnaliser l’alerte but'
                        : 'Customize Goal Alert'}
                    </p>
                    <p className="text-[11px] text-[#526277] dark:text-[#94A3B8] truncate">
                      {alertsSavedToast
                        ? isAr
                          ? '✓ تم حفظ اختيارك تلقائياً'
                          : isFr
                          ? '✓ Enregistré automatiquement'
                          : '✓ Saved automatically'
                        : isAr
                        ? 'اضغط على أي نغمة أو نمط لتجربته فوراً'
                        : isFr
                        ? 'Touchez une option pour l’essayer'
                        : 'Tap any option to preview instantly'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextSound = !alertPrefs.sound;
                    onUpdateAlertPrefs({
                      ...alertPrefs,
                      sound: nextSound,
                      soundPreset: nextSound && alertPrefs.soundPreset === 'none' ? 'classic' : alertPrefs.soundPreset,
                    });
                    flashSaved();
                  }}
                  aria-pressed={alertPrefs.sound}
                  className={`min-h-[34px] px-3 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer shrink-0 ${
                    alertPrefs.sound && alertPrefs.soundPreset !== 'none'
                      ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                      : 'bg-slate-200 dark:bg-slate-800 text-[#526277] dark:text-slate-300'
                  }`}
                >
                  {alertPrefs.sound && alertPrefs.soundPreset !== 'none'
                    ? isAr
                      ? 'مفعّل'
                      : isFr
                      ? 'Actif'
                      : 'ON'
                    : isAr
                    ? 'صامت'
                    : isFr
                    ? 'Muet'
                    : 'OFF'}
                </button>
              </div>

              {/* Sound Effect Presets */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-[#0A1628] dark:text-white inline-flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-sky-400" />
                    <span>
                      {isAr
                        ? 'نغمة الهدف'
                        : isFr
                        ? 'Sonnerie de but'
                        : 'Goal Chime Sound'}
                    </span>
                  </label>
                  <span className="font-mono text-[11px] font-bold text-[#1D4ED8] dark:text-sky-400 tabular-nums">
                    {Math.round(alertPrefs.soundVolume * 100)}%
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {SOUND_PRESET_OPTIONS.map((opt) => {
                    const active = alertPrefs.soundPreset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectSound(opt.id)}
                        className={`min-h-[58px] px-3 py-2.5 rounded-xl border text-start transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          active
                            ? 'border-[#1D4ED8] dark:border-sky-400 bg-blue-50/80 dark:bg-sky-400/12'
                            : 'border-slate-200/80 dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#070D19] hover:border-[#1D4ED8]/40 dark:hover:border-sky-400/40'
                        }`}
                      >
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-extrabold truncate ${
                              active
                                ? 'text-[#1D4ED8] dark:text-sky-300'
                                : 'text-[#0A1628] dark:text-white'
                            }`}
                          >
                            {isAr ? opt.ar : isFr ? opt.fr : opt.en}
                          </p>
                          <p className="text-[10.5px] text-[#526277] dark:text-[#94A3B8] truncate mt-0.5">
                            {isAr ? opt.descAr : isFr ? opt.descFr : opt.descEn}
                          </p>
                        </div>
                        {opt.id !== 'none' && (
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                                : 'bg-slate-200/80 dark:bg-white/[0.08] text-[#526277] dark:text-slate-300'
                            }`}
                            aria-hidden="true"
                          >
                            <Play className="w-3 h-3 fill-current" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Volume Slider */}
                <div className="pt-1 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#526277] dark:text-[#94A3B8]">
                    <span>
                      {isAr ? 'مستوى الصوت' : isFr ? 'Volume' : 'Chime Volume'}
                    </span>
                    <button
                      type="button"
                      disabled={!alertPrefs.sound || alertPrefs.soundPreset === 'none'}
                      onClick={() => previewGoalSound(alertPrefs.soundPreset, alertPrefs.soundVolume)}
                      className="text-[#1D4ED8] dark:text-sky-400 font-bold hover:underline disabled:opacity-40 cursor-pointer"
                    >
                      {isAr ? 'تجربة الصوت' : isFr ? 'Tester le son' : 'Play preview'}
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={alertPrefs.soundVolume}
                    disabled={alertPrefs.soundPreset === 'none'}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    onPointerUp={() => {
                      if (alertPrefs.sound && alertPrefs.soundPreset !== 'none') {
                        previewGoalSound(alertPrefs.soundPreset, alertPrefs.soundVolume);
                      }
                      flashSaved();
                    }}
                    aria-label={isAr ? 'مستوى صوت تنبيه الهدف' : 'Goal chime volume'}
                    className="w-full accent-[#1D4ED8] dark:accent-sky-400 cursor-pointer disabled:opacity-40"
                  />
                </div>
              </div>

              {/* Vibration Patterns */}
              <div className="space-y-2.5 pt-2 border-t border-slate-200/75 dark:border-white/[0.07]">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-extrabold text-[#0A1628] dark:text-white inline-flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-sky-400" />
                    <span>
                      {isAr
                        ? 'نمط الاهتزاز'
                        : isFr
                        ? 'Motif de vibration'
                        : 'Vibration Pattern'}
                    </span>
                  </label>
                  {!vibrationAvailable && (
                    <span className="text-[10.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                      {isAr
                        ? 'متاح على هواتف أندرويد'
                        : isFr
                        ? 'Mobile Android pris en charge'
                        : 'Supported on Android phones'}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {VIBRATION_PATTERN_OPTIONS.map((opt) => {
                    const active = alertPrefs.vibrationPattern === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectVibration(opt.id)}
                        className={`min-h-[48px] px-3 py-2 rounded-xl border text-start transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          active
                            ? 'border-[#1D4ED8] dark:border-sky-400 bg-blue-50/80 dark:bg-sky-400/12'
                            : 'border-slate-200/80 dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#070D19] hover:border-[#1D4ED8]/40 dark:hover:border-sky-400/40'
                        }`}
                      >
                        <span
                          className={`text-xs font-extrabold truncate ${
                            active
                              ? 'text-[#1D4ED8] dark:text-sky-300'
                              : 'text-[#0A1628] dark:text-white'
                          }`}
                        >
                          {isAr ? opt.ar : isFr ? opt.fr : opt.en}
                        </span>
                        {/* Tactile rhythm bars preview */}
                        <span className="flex items-center gap-0.5 shrink-0" aria-hidden="true">
                          {opt.bars.length === 0 ? (
                            <span className="text-[10px] font-mono text-slate-400">—</span>
                          ) : (
                            opt.bars.map((weight, idx) => (
                              <span
                                key={idx}
                                className={`h-2.5 rounded-full transition-colors ${
                                  active
                                    ? 'bg-[#1D4ED8] dark:bg-sky-400'
                                    : 'bg-slate-300 dark:bg-slate-600'
                                } ${weight === 3 ? 'w-3.5' : weight === 2 ? 'w-2.5' : 'w-1.5'}`}
                              />
                            ))
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Full Preview CTA */}
              <button
                type="button"
                onClick={handleTestFullAlert}
                className="w-full min-h-[44px] rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-[#070D19] text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                <span>
                  {isAr
                    ? 'تجربة تنبيه الهدف (صوت + اهتزاز)'
                    : isFr
                    ? 'Tester l’alerte (son + vibration)'
                    : 'Test Goal Alert (Sound + Vibration)'}
                </span>
              </button>
            </div>
          ) : !user ? (
            <div className="py-6 text-center space-y-4">
              <Award className="w-12 h-12 text-sky-400 mx-auto" />
              <p className="text-sm font-bold text-[#0A1628] dark:text-white">
                {isAr
                  ? 'اختر ناديك المفضل واحصل على شارات التميز في التعليقات والمتصدرين'
                  : 'Pick your favorite club and earn badges in comments & leaderboard'}
              </p>
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="min-h-[44px] px-5 rounded-xl bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                {isAr ? 'تسجيل الدخول عبر Google' : 'Sign in with Google'}
              </button>
              <div className="pt-3 border-t border-slate-200/75 dark:border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => setSection('alerts')}
                  className="text-xs font-bold text-[#1D4ED8] dark:text-sky-400 hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>
                    {isAr
                      ? 'تخصيص نغمات الأهداف والاهتزاز بدون تسجيل'
                      : isFr
                      ? 'Configurer sons et vibrations sans connexion'
                      : 'Customize goal chimes & vibration without signing in'}
                  </span>
                </button>
              </div>
            </div>
          ) : loading ? (
            <p className="text-xs text-[#526277] dark:text-[#94A3B8] py-6 text-center">...</p>
          ) : (
            <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/75 dark:border-white/[0.06]">
                <span className="text-xs font-semibold text-[#526277] dark:text-[#94A3B8] truncate">
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut(auth)}
                  className="text-xs font-bold text-rose-500 inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {isAr ? 'خروج' : 'Sign out'}
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#0A1628] dark:text-white block">
                  {isAr ? 'الاسم الظاهر في التعليقات والمسابقة' : 'Display Name'}
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={40}
                  required
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/85 dark:border-white/[0.08] text-sm font-bold text-[#0A1628] dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#0A1628] dark:text-white inline-flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-sky-400" />
                  {isAr ? 'ناديك المفضل (يظهر بجانب اسمك)' : 'Favorite Club Badge'}
                </label>
                <select
                  value={selectedClub}
                  onChange={(e) => setSelectedClub(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/85 dark:border-white/[0.08] text-sm font-bold text-[#0A1628] dark:text-white"
                >
                  {POPULAR_FAN_CLUBS.map((c) => (
                    <option key={c.name} value={c.name}>
                      {isAr ? c.nameAr : c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl bg-[#F1F5FB] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.06] p-3.5 space-y-1.5 text-xs">
                <p className="font-bold text-[#0A1628] dark:text-white flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-sky-400" />
                  {isAr ? 'كيف تحصل على الشارات؟' : 'How to earn badges'}
                </p>
                <p className="text-[#526277] dark:text-[#94A3B8] leading-relaxed whitespace-pre-line">
                  {isAr
                    ? '• متصدر الترتيب: المركز الأول في مسابقة التوقعات.\n• توقع ذهبي: إصابة نتيجة دقيقة واحدة على الأقل.\n• مشارك نشط: تقديم 3 توقعات أو أكثر.'
                    : '• #1 Leader: Top the contest leaderboard.\n• Exact Hit: Predict at least 1 exact score.\n• Active Fan: Submit 3+ contest picks.'}
                </p>
              </div>

              {notice && (
                <p className="text-xs font-bold text-[#1D4ED8] dark:text-sky-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {notice}
                </p>
              )}
              {errMsg && <p className="text-xs font-bold text-rose-500">{errMsg}</p>}

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[44px] rounded-xl bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19] text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                {saving
                  ? isAr
                    ? 'جارٍ الحفظ...'
                    : 'Saving...'
                  : isAr
                  ? 'حفظ الملف الشخصي'
                  : 'Save Profile'}
              </button>

              {ownerStats && (
                <div className="pt-3 border-t border-slate-200/75 dark:border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0A1628] dark:text-white">
                      <BarChart3 className="w-4 h-4 text-sky-400" />
                      <span>
                        {isAr ? 'إحصائيات التطبيق (خاصة بك)' : 'App Statistics (Private)'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void loadOwnerStats()}
                      disabled={loadingStats}
                      className="min-h-[30px] px-2.5 rounded-lg bg-[#F1F5FB] dark:bg-white/[0.07] text-[#1D4ED8] dark:text-sky-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3 h-3 ${loadingStats ? 'animate-spin' : ''}`} />
                      <span>{isAr ? 'تحديث' : 'Refresh'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-[#F1F5FB] dark:bg-[#070D19] border border-slate-200/70 dark:border-white/[0.07] p-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#526277] dark:text-[#94A3B8]">
                        <Eye className="w-3.5 h-3.5 text-sky-400" />
                        <span>{isAr ? 'إجمالي الزيارات' : 'Total Visits'}</span>
                      </div>
                      <p className="mt-1 font-mono text-xl font-black tabular-nums text-[#0A1628] dark:text-white">
                        {ownerStats.totalVisits}
                      </p>
                      <p className="text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {isAr ? `اليوم: ${ownerStats.todayVisits}` : `Today: ${ownerStats.todayVisits}`}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#F1F5FB] dark:bg-[#070D19] border border-slate-200/70 dark:border-white/[0.07] p-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#526277] dark:text-[#94A3B8]">
                        <Download className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{isAr ? 'تثبيتات التطبيق' : 'App Installs'}</span>
                      </div>
                      <p className="mt-1 font-mono text-xl font-black tabular-nums text-[#0A1628] dark:text-white">
                        {ownerStats.totalInstalls}
                      </p>
                      <p className="text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {isAr ? `اليوم: ${ownerStats.todayInstalls}` : `Today: ${ownerStats.todayInstalls}`}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#F1F5FB] dark:bg-[#070D19] border border-slate-200/70 dark:border-white/[0.07] px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-bold text-[#526277] dark:text-[#CBD5E1]">
                    <span>Android: {ownerStats.androidInstalls}</span>
                    <span>iPhone: {ownerStats.iosInstalls}</span>
                    <span>PC: {ownerStats.desktopInstalls}</span>
                  </div>

                  {ownerStats.recentDays.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold text-[#526277] dark:text-[#94A3B8]">
                        {isAr ? 'آخر الأيام' : 'Recent Days'}
                      </p>
                      <div className="rounded-xl bg-[#F1F5FB] dark:bg-[#070D19] border border-slate-200/70 dark:border-white/[0.07] divide-y divide-slate-200/60 dark:divide-white/[0.05]">
                        {ownerStats.recentDays.map((day) => (
                          <div
                            key={day.date}
                            className="px-3 py-1.5 flex items-center justify-between text-[11px]"
                          >
                            <span className="font-mono text-[#526277] dark:text-[#94A3B8]" dir="ltr">
                              {day.date}
                            </span>
                            <span className="font-bold text-[#0A1628] dark:text-white tabular-nums">
                              {isAr
                                ? `دخول: ${day.visits} · تثبيت: ${day.installs}`
                                : `V: ${day.visits} · I: ${day.installs}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
