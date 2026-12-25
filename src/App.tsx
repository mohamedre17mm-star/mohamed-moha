import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { Bell, Megaphone, RefreshCw, X } from 'lucide-react';
import { AppDownloadBox } from './components/AppDownloadBox';
import { EntityDetailModal, type EntityDetailPayload } from './components/EntityDetailModal';
import { FanProfileModal } from './components/FanProfileModal';
import { FavoritesView } from './components/FavoritesView';
import { FennecsView } from './components/FennecsView';
import { HeroSection } from './components/HeroSection';
import { HomeShowcase } from './components/HomeShowcase';
import { LeaguesHubView, type LeagueGroupKey } from './components/LeaguesHubView';
import { LeagueScheduleModal } from './components/LeagueScheduleModal';
import { LiveChannelsView } from './components/LiveChannelsView';
import { MatchDetailModal } from './components/MatchDetailModal';
import { MatchList } from './components/MatchList';
import { MobileTabBar } from './components/MobileTabBar';
import { NewsView } from './components/NewsView';
import { PredictionsView } from './components/PredictionsView';
import { SplashScreen } from './components/SplashScreen';
import { StandingsView, type LeagueHubMode } from './components/StandingsView';
import type { ActiveTab } from './components/TopBar';
import { TopBar } from './components/TopBar';
import trophyBanner from './assets/images/soccer_trophy_banner_1797893502942.jpg';
import midnightIndigoBackdrop from './assets/images/midnight_indigo_aura_bg_1797985893652.jpg';
import type { AppLang } from './i18n/translations';
import { TRANSLATIONS } from './i18n/translations';
import { db } from './lib/firebase';
import { loadMatchesWithFallback } from './services/sportsClientApi';
import type { LeagueId, MatchItem } from './types/sports';
import { trackDailyVisit } from './utils/appAnalytics';
import {
  readReminderIds,
  requestNotificationPermissionIfNeeded,
  writeReminderIds,
} from './utils/broadcastGuide';
import {
  playAlertChime,
  readGoalAlertPrefs,
  requestBrowserNotificationPermission,
  sendBrowserGoalNotification,
  unlockAlertAudio,
  writeGoalAlertPrefs,
  type GoalAlertPrefs,
} from './utils/goalAlerts';

function getAlgiersTodayIso(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' });
}

function addDaysIso(baseIso: string, delta: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export default function App() {
  const [lang, setLang] = useState<AppLang>(() => {
    try {
      const saved = localStorage.getItem('algeria_sports_lang');
      if (saved === 'ar' || saved === 'fr' || saved === 'en') return saved;
    } catch {
      // ignore
    }
    return 'ar';
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('algeria_sports_theme_v2');
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // ignore
    }
    return true;
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('matches');
  const [leaguesHubGroup, setLeaguesHubGroup] = useState<LeagueGroupKey>('all');
  const todayIso = useMemo(() => getAlgiersTodayIso(), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [selectedLeague, setSelectedLeague] = useState<LeagueId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyLive, setOnlyLive] = useState(false);
  const [leagueHubTarget, setLeagueHubTarget] = useState<{
    leagueId: Exclude<LeagueId, 'all'>;
    mode: LeagueHubMode;
    trigger: number;
  } | null>(null);

  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<MatchItem | null>(null);
  const [selectedEntity, setSelectedEntity] = useState<EntityDetailPayload | null>(null);
  const [scheduleLeagueId, setScheduleLeagueId] = useState<Exclude<LeagueId, 'all'> | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [breakingBanner, setBreakingBanner] = useState<{ active: boolean; text: string }>({
    active: false,
    text: '',
  });

  useEffect(() => {
    void trackDailyVisit();
  }, []);
  const [motd, setMotd] = useState<{
    active: boolean;
    matchId: string;
    title: string;
    note: string;
  } | null>(null);
  const [reminderMatchIds, setReminderMatchIds] = useState<string[]>(() => readReminderIds());

  const [favoriteTeamIds, setFavoriteTeamIds] = useState<string[]>(() => {
    try {
      const cleanupFlag = 'algeria_sports_favs_cleanup_v1';
      const cleaned = localStorage.getItem(cleanupFlag) === '1';
      const raw = localStorage.getItem('algeria_sports_favorites');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          if (!cleaned) {
            const filtered = parsed.filter(
              (id) => typeof id === 'string' && id !== 'MC Alger' && id !== 'Real Madrid'
            );
            localStorage.setItem(cleanupFlag, '1');
            localStorage.setItem('algeria_sports_favorites', JSON.stringify(filtered));
            return filtered;
          }
          return parsed;
        }
      }
      if (!cleaned) {
        localStorage.setItem(cleanupFlag, '1');
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [alertPrefs, setAlertPrefs] = useState<GoalAlertPrefs>(() => readGoalAlertPrefs());
  const [notifPromptDismissed, setNotifPromptDismissed] = useState(false);
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [goalAlertBanner, setGoalAlertBanner] = useState<{
    title: string;
    scoreLine: string;
    minute: string;
    match?: MatchItem;
    kind?: 'goal' | 'kickoff' | 'lineup' | 'fulltime';
  } | null>(null);
  const prevSnapshotRef = useRef<
    Map<string, { home: number; away: number; status: MatchItem['status'] }>
  >(new Map());
  const lineupAlertedRef = useRef<Set<string>>(new Set());
  const reminderAlertedRef = useRef<Set<string>>(new Set());
  const prevBannerRef = useRef<{ initialized: boolean; text: string; active: boolean }>({
    initialized: false,
    text: '',
    active: false,
  });
  const alertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  const t = TRANSLATIONS[lang];

  // Unlock Web Audio on first user interaction so mobile goal chimes actually play
  useEffect(() => {
    const onFirstTap = () => unlockAlertAudio();
    window.addEventListener('pointerdown', onFirstTap, { once: true, passive: true });
    return () => window.removeEventListener('pointerdown', onFirstTap);
  }, []);

  const showGoalBanner = useCallback(
    (payload: {
      title: string;
      scoreLine: string;
      minute: string;
      match?: MatchItem;
      kind?: 'goal' | 'kickoff' | 'lineup' | 'fulltime';
    }) => {
      setGoalAlertBanner(payload);
      if (alertTimerRef.current) clearTimeout(alertTimerRef.current);
      alertTimerRef.current = setTimeout(() => {
        setGoalAlertBanner(null);
      }, 8000);
      if (alertPrefs.sound && alertPrefs.soundPreset !== 'none') {
        playAlertChime(payload.kind || 'goal', {
          soundPreset: alertPrefs.soundPreset,
          soundVolume: alertPrefs.soundVolume,
          vibrationPattern: alertPrefs.vibrationPattern,
        });
      } else {
        playAlertChime(payload.kind || 'goal', {
          soundPreset: 'none',
          soundVolume: alertPrefs.soundVolume,
          vibrationPattern: alertPrefs.vibrationPattern,
        });
      }
      sendBrowserGoalNotification(
        payload.title,
        payload.scoreLine,
        payload.match ? `${payload.kind || 'goal'}-${payload.match.id}-${payload.scoreLine}` : undefined
      );
    },
    [alertPrefs.sound, alertPrefs.soundPreset, alertPrefs.soundVolume, alertPrefs.vibrationPattern]
  );

  const showGoalBannerRef = useRef(showGoalBanner);
  useEffect(() => {
    showGoalBannerRef.current = showGoalBanner;
  }, [showGoalBanner]);

  const langRef = useRef(lang);
  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  const applyAppUpdate = useCallback(async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update();
      }
    } catch {
      // ignore cache cleanup failures
    }
    window.location.reload();
  }, []);

  // Automatic app update check & auto-reload for all users (browser + installed PWA)
  useEffect(() => {
    const RELOAD_KEY = 'algeria_sports_last_auto_reload';
    const triggerSafeReload = async () => {
      try {
        const last = Number(sessionStorage.getItem(RELOAD_KEY) || '0');
        if (Date.now() - last < 15_000) {
          setUpdateAvailable(true);
          return;
        }
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
      } catch {
        // ignore
      }
      window.location.reload();
    };

    let activeBuildId: string | null = null;
    let checkingVersion = false;
    const checkServerVersion = async () => {
      if (checkingVersion) return;
      checkingVersion = true;
      try {
        const res = await fetch('/api/app-version', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { buildId?: string };
        if (!data?.buildId) return;
        if (!activeBuildId) {
          activeBuildId = data.buildId;
          return;
        }
        if (data.buildId !== activeBuildId) {
          await triggerSafeReload();
        }
      } catch {
        // ignore offline errors
      } finally {
        checkingVersion = false;
      }
    };

    const hasSW = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
    const hadController = hasSW ? Boolean(navigator.serviceWorker.controller) : false;
    let reloadingForSW = false;

    const onControllerChange = () => {
      if (!hadController || reloadingForSW) return;
      reloadingForSW = true;
      void triggerSafeReload();
    };

    const checkAllUpdates = () => {
      void checkServerVersion();
      if (hasSW) {
        navigator.serviceWorker
          .getRegistration()
          .then((reg) => reg?.update().catch(() => {}))
          .catch(() => {});
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkAllUpdates();
    };

    void checkServerVersion();

    if (hasSW) {
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

      const attachReg = (reg: ServiceWorkerRegistration | undefined) => {
        if (!reg) return;
        reg.update().catch(() => {});
        if (reg.waiting && hadController) {
          setUpdateAvailable(true);
        }
        reg.addEventListener('updatefound', () => {
          const nextWorker = reg.installing;
          if (!nextWorker) return;
          nextWorker.addEventListener('statechange', () => {
            if (nextWorker.state === 'installed' && navigator.serviceWorker.controller) {
              setUpdateAvailable(true);
            }
          });
        });
      };

      if (import.meta.env.PROD) {
        navigator.serviceWorker
          .register('/sw.js', { scope: '/', updateViaCache: 'none' })
          .then(attachReg)
          .catch(() => {});
      } else {
        navigator.serviceWorker.getRegistration().then(attachReg).catch(() => {});
      }
    }

    const interval = setInterval(checkAllUpdates, 60_000);
    window.addEventListener('focus', checkAllUpdates);
    window.addEventListener('online', checkAllUpdates);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', checkAllUpdates);
      window.removeEventListener('online', checkAllUpdates);
      document.removeEventListener('visibilitychange', onVisibility);
      if (hasSW) {
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      }
    };
  }, []);

  useEffect(() => {
    writeGoalAlertPrefs(alertPrefs);
  }, [alertPrefs]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    try {
      localStorage.setItem('algeria_sports_lang', lang);
    } catch {
      // ignore
    }
  }, [lang, t.dir]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#05060F' : '#F2F4FB');
    }
    try {
      localStorage.setItem('algeria_sports_theme_v2', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem('algeria_sports_favorites', JSON.stringify(favoriteTeamIds));
    } catch {
      // ignore
    }
  }, [favoriteTeamIds]);

  useEffect(() => {
    writeReminderIds(reminderMatchIds);
  }, [reminderMatchIds]);

  // Live subscription to Admin Breaking Banner (with instant push-style alert on new active headlines)
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'breakingBanner'),
      (snap) => {
        const nextActive = snap.exists() ? Boolean(snap.data().active) : false;
        const nextText = snap.exists() ? String(snap.data().text || '').trim() : '';
        setBreakingBanner({ active: nextActive, text: nextText });

        const prev = prevBannerRef.current;
        if (!prev.initialized) {
          prevBannerRef.current = { initialized: true, active: nextActive, text: nextText };
          return;
        }
        if (nextActive && nextText && (!prev.active || prev.text !== nextText)) {
          const isArNow = langRef.current === 'ar';
          showGoalBannerRef.current({
            title: isArNow ? 'خبر عاجل' : langRef.current === 'fr' ? 'Flash Info' : 'Breaking News',
            scoreLine: nextText,
            minute: isArNow ? 'عاجل' : 'NOW',
            kind: 'kickoff',
          });
        }
        prevBannerRef.current = { initialized: true, active: nextActive, text: nextText };
      },
      (err) => {
        console.warn('breakingBanner snapshot failed', err);
      }
    );
    return () => unsub();
  }, []);

  // Live subscription to Match of the Day spotlight
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'matchOfTheDay'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setMotd({
            active: Boolean(d.active),
            matchId: String(d.matchId || ''),
            title: String(d.title || ''),
            note: String(d.note || ''),
          });
        } else {
          setMotd(null);
        }
      },
      (err) => {
        console.warn('matchOfTheDay snapshot failed', err);
      }
    );
    return () => unsub();
  }, []);

  // Check scheduled kickoff reminders every 30s (fires 15m before kickoff)
  useEffect(() => {
    if (reminderMatchIds.length === 0) return;
    const checkReminders = () => {
      const now = Date.now();
      for (const m of matches) {
        if (m.status !== 'scheduled') continue;
        if (!reminderMatchIds.includes(m.id)) continue;
        if (reminderAlertedRef.current.has(m.id)) continue;
        const msToKickoff = new Date(m.kickoffIso).getTime() - now;
        if (msToKickoff > 0 && msToKickoff <= 15 * 60_000) {
          reminderAlertedRef.current.add(m.id);
          const isArNow = langRef.current === 'ar';
          const h = isArNow ? m.home.nameAr : m.home.name;
          const a = isArNow ? m.away.nameAr : m.away.name;
          showGoalBannerRef.current({
            title: isArNow
              ? 'تذكير: تنطلق المباراة قريباً'
              : langRef.current === 'fr'
              ? 'Coup d’envoi imminent'
              : 'Kickoff Reminder',
            scoreLine: `${h} vs ${a}`,
            minute: m.kickoffTime,
            match: m,
            kind: 'kickoff',
          });
        }
      }
    };
    checkReminders();
    const timer = setInterval(checkReminders, 30_000);
    return () => clearInterval(timer);
  }, [matches, reminderMatchIds]);

  const evaluateLiveAlerts = useCallback(
    (nextMatches: MatchItem[]) => {
      const prevMap = prevSnapshotRef.current;
      const matchesFav = (teamName: string) => {
        const lower = teamName.toLowerCase();
        return favoriteTeamIds.some((fav) => {
          const fl = fav.toLowerCase();
          return lower === fl || lower.includes(fl) || fl.includes(lower);
        });
      };

      for (const m of nextMatches) {
        const hScore = m.home.score ?? 0;
        const aScore = m.away.score ?? 0;
        const prev = prevMap.get(m.id);
        const isFavMatch = matchesFav(m.home.name) || matchesFav(m.away.name);
        const isReminded = reminderMatchIds.includes(m.id);
        const shouldTrack = isFavMatch || isReminded || alertPrefs.allGoals;
        const homeLabel = lang === 'ar' ? m.home.nameAr : m.home.name;
        const awayLabel = lang === 'ar' ? m.away.nameAr : m.away.name;

        if (alertPrefs.enabled && shouldTrack && prev) {
          if (hScore > prev.home || aScore > prev.away) {
            showGoalBanner({
              title: isFavMatch || isReminded ? t.favorites.goalAlertLabel : lang === 'ar' ? 'هدف مباشر ⚽' : 'LIVE GOAL ⚽',
              scoreLine: `${homeLabel} ${hScore} - ${aScore} ${awayLabel}`,
              minute: m.minuteDisplay,
              match: m,
              kind: 'goal',
            });
          } else if (
            alertPrefs.kickoff &&
            prev.status === 'scheduled' &&
            m.status === 'live'
          ) {
            showGoalBanner({
              title: t.favorites.kickoffAlertLabel,
              scoreLine: `${homeLabel} vs ${awayLabel}`,
              minute: m.minuteDisplay || "1'",
              match: m,
              kind: 'kickoff',
            });
          } else if (
            alertPrefs.fullTime &&
            prev.status === 'live' &&
            m.status === 'finished'
          ) {
            showGoalBanner({
              title:
                lang === 'ar'
                  ? 'نهاية المباراة · شاهد الأهداف'
                  : lang === 'fr'
                  ? 'Match terminé · Voir les buts'
                  : 'Full Time · Watch Goals',
              scoreLine: `${homeLabel} ${hScore} - ${aScore} ${awayLabel}`,
              minute: 'FT',
              match: m,
              kind: 'fulltime',
            });
          }
        }

        // Notify once when any upcoming match is under 45m from kickoff for lineups
        if (
          alertPrefs.enabled &&
          alertPrefs.lineups &&
          (isFavMatch || isReminded || alertPrefs.allGoals) &&
          m.status === 'scheduled' &&
          !lineupAlertedRef.current.has(m.id)
        ) {
          const msToKickoff = new Date(m.kickoffIso).getTime() - Date.now();
          if (msToKickoff > 0 && msToKickoff <= 45 * 60_000) {
            lineupAlertedRef.current.add(m.id);
            showGoalBanner({
              title: t.favorites.lineupAlertLabel,
              scoreLine: `${homeLabel} vs ${awayLabel}`,
              minute: m.kickoffTime,
              match: m,
              kind: 'lineup',
            });
          }
        }

        prevMap.set(m.id, { home: hScore, away: aScore, status: m.status });
      }
    },
    [
      favoriteTeamIds,
      reminderMatchIds,
      alertPrefs.enabled,
      alertPrefs.allGoals,
      alertPrefs.kickoff,
      alertPrefs.lineups,
      alertPrefs.fullTime,
      lang,
      showGoalBanner,
      t.favorites.goalAlertLabel,
      t.favorites.kickoffAlertLabel,
      t.favorites.lineupAlertLabel,
    ]
  );

  const fetchMatches = useCallback(
    async (dateIso: string, background = false) => {
      if (!background) {
        setLoading(true);
        setError(null);
      }
      try {
        const json = await loadMatchesWithFallback(dateIso);
        const nextMatches = json.matches || [];
        if (dateIso === selectedDate) {
          setMatches(nextMatches);
          setSelectedMatch((prev) =>
            prev ? nextMatches.find((m) => m.id === prev.id) || prev : null
          );
        }
        if (dateIso === todayIso) {
          evaluateLiveAlerts(nextMatches);
        }
      } catch (err) {
        if (!background) {
          setError(err instanceof Error ? err.message : 'Network error');
        }
      } finally {
        if (!background) setLoading(false);
      }
    },
    [selectedDate, todayIso, evaluateLiveAlerts]
  );

  useEffect(() => {
    void fetchMatches(selectedDate);
  }, [selectedDate, fetchMatches]);

  // Poll today's live matches every 25s + immediately on phone unlock/return
  useEffect(() => {
    const interval = setInterval(() => {
      void fetchMatches(todayIso, selectedDate !== todayIso);
    }, 25_000);
    const onResume = () => {
      if (document.visibilityState === 'visible') {
        void fetchMatches(todayIso, selectedDate !== todayIso);
      }
    };
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('focus', onResume);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('focus', onResume);
    };
  }, [selectedDate, todayIso, fetchMatches]);

  // Full 2-week interactive fixtures calendar (-1 to +14 days)
  const dateOptions = useMemo(() => {
    const locale = lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-GB';
    return Array.from({ length: 16 }, (_, i) => i - 1).map((offset) => {
      const iso = addDaysIso(todayIso, offset);
      const [y, m, d] = iso.split('-').map(Number);
      const dateObj = new Date(Date.UTC(y, m - 1, d));
      const dayShort = dateObj.toLocaleDateString(locale, {
        weekday: 'short',
        timeZone: 'UTC',
      });
      const dayNum = dateObj.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        timeZone: 'UTC',
      });
      const specialLabel =
        offset === -1
          ? t.filters.yesterday
          : offset === 0
          ? t.filters.today
          : offset === 1
          ? t.filters.tomorrow
          : offset === 2
          ? lang === 'ar'
            ? 'بعد غد'
            : lang === 'fr'
            ? 'Après-demain'
            : 'In 2 days'
          : undefined;
      return { iso, dayShort, dayNum, specialLabel };
    });
  }, [todayIso, lang, t.filters]);

  const toggleFavorite = useCallback((teamName: string) => {
    setFavoriteTeamIds((prev) =>
      prev.includes(teamName)
        ? prev.filter((item) => item !== teamName)
        : [...prev, teamName]
    );
  }, []);

  const handleToggleReminder = useCallback(
    (match: MatchItem) => {
      unlockAlertAudio();
      const exists = reminderMatchIds.includes(match.id);
      if (exists) {
        setReminderMatchIds((prev) => prev.filter((id) => id !== match.id));
        setGoalAlertBanner({
          title: lang === 'ar' ? 'تم إلغاء التذكير' : 'Reminder Removed',
          scoreLine: `${lang === 'ar' ? match.home.nameAr : match.home.name} vs ${
            lang === 'ar' ? match.away.nameAr : match.away.name
          }`,
          minute: match.kickoffTime,
          kind: 'lineup',
        });
      } else {
        void requestNotificationPermissionIfNeeded();
        if (alertPrefs.sound) {
          playAlertChime('kickoff');
        }
        setReminderMatchIds((prev) => [...prev, match.id]);
        setGoalAlertBanner({
          title:
            lang === 'ar'
              ? 'تم تفعيل التنبيه (قبل 15 دقيقة + الأهداف)'
              : lang === 'fr'
              ? 'Alerte activée (15 min avant + buts)'
              : 'Alert set (15m before + goals)',
          scoreLine: `${lang === 'ar' ? match.home.nameAr : match.home.name} vs ${
            lang === 'ar' ? match.away.nameAr : match.away.name
          }`,
          minute: match.kickoffTime,
          match,
          kind: 'kickoff',
        });
      }
      if (alertTimerRef.current) clearTimeout(alertTimerRef.current);
      alertTimerRef.current = setTimeout(() => setGoalAlertBanner(null), 4500);
    },
    [lang, reminderMatchIds, alertPrefs.sound]
  );

  const handleLiveCta = useCallback(() => {
    setActiveTab('matches');
    setOnlyLive((prev) => (activeTab === 'matches' ? !prev : true));
  }, [activeTab]);

  const liveCount = useMemo(
    () => matches.filter((m) => m.status === 'live').length,
    [matches]
  );

  const scrollToMatches = useCallback(() => {
    const el = document.getElementById('matches-feed');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const focusSearch = useCallback(() => {
    setActiveTab('matches');
    setTimeout(() => {
      const el = document.getElementById('matches-feed');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const input = document.getElementById('match-search-input') as HTMLInputElement | null;
      if (input) input.focus({ preventScroll: true });
    }, 80);
  }, []);

  return (
    <div id="top" className="broadcast-canvas relative min-h-screen flex flex-col pb-24 md:pb-6 overflow-x-clip">
      <SplashScreen />
      {isDark && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
        >
          <img
            src={midnightIndigoBackdrop}
            alt=""
            className="w-full h-full object-cover object-top opacity-65"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#05060F]/35 via-[#05060F]/72 to-[#05060F]/95" />
        </div>
      )}
      <div className="relative z-10 flex flex-col flex-1 min-w-0">
      <TopBar
        lang={lang}
        activeTab={activeTab}
        onlyLive={onlyLive}
        onSelectTab={setActiveTab}
        onToggleLiveCta={handleLiveCta}
      />

      {breakingBanner.active && breakingBanner.text.trim() && (
        <div
          role="status"
          className="bg-gradient-to-r from-[#881337] via-[#BE123C] to-[#881337] text-white px-4 py-2 flex items-center justify-center gap-2 text-xs font-bold shadow-md"
        >
          <Megaphone className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{breakingBanner.text}</span>
        </div>
      )}

      {updateAvailable && (
        <div
          role="status"
          className="bg-[#1D4ED8] dark:bg-[#38BDF8] text-white dark:text-[#070D19] px-4 py-2.5 flex flex-wrap items-center justify-center gap-3 text-xs font-bold"
        >
          <span>
            {t.updateBanner.title} — {t.updateBanner.desc}
          </span>
          <button
            type="button"
            onClick={() => void applyAppUpdate()}
            className="min-h-[34px] px-3.5 rounded-lg bg-white text-[#0A1628] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t.updateBanner.btn}
          </button>
        </div>
      )}

      {notifPerm === 'default' && !notifPromptDismissed && (
        <div
          role="region"
          aria-label="Enable notifications"
          className="bg-[#0A1628] dark:bg-[#0F172A] border-b border-[#38BDF8]/30 text-white px-4 py-2 flex flex-wrap items-center justify-center gap-2.5 text-xs"
        >
          <Bell className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
          <span className="font-semibold text-white/90 text-center">
            {lang === 'ar'
              ? 'تنبيهات الأهداف والمباريات مفعّلة للجميع — اضغط لتصلك على شاشة هاتفك أيضاً'
              : lang === 'fr'
              ? 'Alertes buts & matchs actives — touchez pour activer les notifications'
              : 'Live goal & match alerts are ON — tap to enable phone notifications'}
          </span>
          <button
            type="button"
            onClick={async () => {
              unlockAlertAudio();
              const res = await requestBrowserNotificationPermission();
              setNotifPerm(res);
              if (res === 'granted') {
                showGoalBanner({
                  title: lang === 'ar' ? 'تم تفعيل الإشعارات للجميع ✓' : 'Notifications Enabled ✓',
                  scoreLine:
                    lang === 'ar'
                      ? 'ستصلك إشعارات الأهداف وانطلاق ونهاية المباريات فوراً'
                      : 'You will receive goal, kickoff, and full-time alerts live',
                  minute: 'LIVE',
                  kind: 'goal',
                });
              }
            }}
            className="min-h-[32px] px-3.5 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] text-white font-extrabold cursor-pointer transition-colors"
          >
            {lang === 'ar' ? 'تفعيل على الهاتف' : 'Enable'}
          </button>
          <button
            type="button"
            onClick={() => setNotifPromptDismissed(true)}
            aria-label={t.match.close}
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'matches' && (
          <>
            <HeroSection
              lang={lang}
              isDark={isDark}
              liveCount={liveCount}
              selectedDate={selectedDate}
              dateOptions={dateOptions}
              onSelectDate={setSelectedDate}
              onChangeLang={setLang}
              onToggleTheme={() => setIsDark((d) => !d)}
              onOpenProfile={() => setShowProfileModal(true)}
              onFocusSearch={focusSearch}
              onOpenLeagueSchedule={(leagueId) => setScheduleLeagueId(leagueId)}
            />
            <HomeShowcase
              lang={lang}
              matches={matches}
              favoriteTeamIds={favoriteTeamIds}
              motd={motd}
              selectedLeague={selectedLeague}
              onSelectLeague={setSelectedLeague}
              onOpenMatch={setSelectedMatch}
              onSelectEntity={setSelectedEntity}
              onToggleFavorite={toggleFavorite}
              onOpenLeagueSchedule={setScheduleLeagueId}
              onOpenLeagues={() => {
                setLeaguesHubGroup('all');
                setActiveTab('leagues');
              }}
              onOpenStandings={(mode) => {
                setLeagueHubTarget({ leagueId: 'uefa.champions', mode, trigger: Date.now() });
                setActiveTab('standings');
              }}
              onOpenNews={() => setActiveTab('news')}
              onOpenFavorites={() => setActiveTab('favorites')}
              onScrollToMatches={scrollToMatches}
            />
            <MatchList
              lang={lang}
              selectedDate={selectedDate}
              dateOptions={dateOptions}
              selectedLeague={selectedLeague}
              searchQuery={searchQuery}
              onlyLive={onlyLive}
              loading={loading}
              error={error}
              matches={matches}
              favoriteTeamIds={favoriteTeamIds}
              reminderMatchIds={reminderMatchIds}
              motd={motd}
              onSelectDate={setSelectedDate}
              onSelectLeague={setSelectedLeague}
              onChangeSearch={setSearchQuery}
              onToggleOnlyLive={() => setOnlyLive((v) => !v)}
              onRefresh={() => fetchMatches(selectedDate)}
              onToggleFavorite={toggleFavorite}
              onToggleReminder={handleToggleReminder}
              onOpenMatch={setSelectedMatch}
              onSelectEntity={setSelectedEntity}
              onOpenLeagueHub={(leagueId, mode) => {
                setLeagueHubTarget({ leagueId, mode, trigger: Date.now() });
                setActiveTab('standings');
              }}
              onOpenLeaguesGroup={(group) => {
                setLeaguesHubGroup(group);
                setActiveTab('leagues');
              }}
              onOpenLiveTv={() => setActiveTab('channels')}
              onOpenFavorites={() => setActiveTab('favorites')}
              onResetFilters={() => {
                setSelectedLeague('all');
                setSearchQuery('');
                setOnlyLive(false);
                setSelectedDate(todayIso);
              }}
            />
            <AppDownloadBox lang={lang} />
          </>
        )}

        {activeTab === 'leagues' && (
          <LeaguesHubView
            lang={lang}
            matches={matches}
            heroImageSrc={trophyBanner}
            initialGroup={leaguesHubGroup}
            onSelectLeagueMatches={(leagueId) => {
              setSelectedLeague(leagueId);
              setOnlyLive(false);
              setActiveTab('matches');
            }}
            onOpenLeagueSchedule={setScheduleLeagueId}
            onOpenLeagueDetail={(leagueId, mode) => {
              setLeagueHubTarget({ leagueId, mode, trigger: Date.now() });
              setActiveTab('standings');
            }}
            onOpenMatch={setSelectedMatch}
            onSelectEntity={setSelectedEntity}
            onOpenFullStandings={() => setActiveTab('standings')}
          />
        )}

        {activeTab === 'channels' && (
          <LiveChannelsView
            lang={lang}
            matches={matches}
            onOpenMatch={setSelectedMatch}
            onSelectEntity={setSelectedEntity}
          />
        )}

        {activeTab === 'standings' && (
          <StandingsView
            lang={lang}
            initialLeagueId={leagueHubTarget?.leagueId}
            initialViewMode={leagueHubTarget?.mode}
            initialTrigger={leagueHubTarget?.trigger}
            onSelectEntity={setSelectedEntity}
          />
        )}

        {activeTab === 'predictions' && (
          <PredictionsView
            lang={lang}
            matches={matches}
            onOpenMatch={setSelectedMatch}
            onSelectEntity={setSelectedEntity}
          />
        )}

        {activeTab === 'news' && <NewsView lang={lang} />}

        {activeTab === 'fennecs' && (
          <FennecsView
            lang={lang}
            matches={matches}
            onOpenMatch={setSelectedMatch}
            onSelectEntity={setSelectedEntity}
          />
        )}

        {activeTab === 'favorites' && (
          <FavoritesView
            lang={lang}
            favoriteTeamIds={favoriteTeamIds}
            matches={matches}
            alertPrefs={alertPrefs}
            onUpdateAlertPrefs={setAlertPrefs}
            onPreviewGoalAlert={() => {
              const sampleFav =
                matches.find(
                  (m) =>
                    favoriteTeamIds.includes(m.home.name) ||
                    favoriteTeamIds.includes(m.away.name)
                ) || matches[0];
              const homeLabel = sampleFav
                ? lang === 'ar'
                  ? sampleFav.home.nameAr
                  : sampleFav.home.name
                : lang === 'ar'
                ? 'المنتخب الجزائري'
                : 'Algeria';
              const awayLabel = sampleFav
                ? lang === 'ar'
                  ? sampleFav.away.nameAr
                  : sampleFav.away.name
                : lang === 'ar'
                ? 'شباب بلوزداد'
                : 'CR Belouizdad';
              showGoalBanner({
                title: t.favorites.goalAlertLabel,
                scoreLine: `${homeLabel} ${(sampleFav?.home.score ?? 1) + 1} - ${
                  sampleFav?.away.score ?? 0
                } ${awayLabel}`,
                minute: sampleFav?.minuteDisplay || "74'",
                match: sampleFav,
              });
            }}
            onToggleFavorite={toggleFavorite}
            onOpenMatch={setSelectedMatch}
            onBrowseMatches={() => setActiveTab('matches')}
            onSelectEntity={setSelectedEntity}
          />
        )}
      </main>

      {goalAlertBanner && (
        <div
          role="status"
          aria-live="assertive"
          className={`fixed top-3 md:top-auto md:bottom-6 end-4 z-[80] w-[calc(100%-2rem)] max-w-sm rounded-2xl border bg-[#0A1628]/95 backdrop-blur-md text-white shadow-2xl p-3.5 sm:p-4 flex items-start gap-3 ${
            goalAlertBanner.kind === 'goal'
              ? 'border-[#38BDF8]/80 shadow-[#38BDF8]/20'
              : goalAlertBanner.kind === 'fulltime'
              ? 'border-[#E11D48]/70 shadow-[#E11D48]/20'
              : 'border-blue-400/60 shadow-blue-500/20'
          }`}
        >
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              goalAlertBanner.kind === 'goal'
                ? 'bg-[#2563EB] text-white'
                : goalAlertBanner.kind === 'fulltime'
                ? 'bg-[#E11D48] text-white'
                : 'bg-[#162238] text-[#38BDF8]'
            }`}
          >
            <Bell className="w-4 h-4" />
          </div>
          <div
            className="flex-1 min-w-0 cursor-pointer"
            onClick={() => {
              if (goalAlertBanner.match) setSelectedMatch(goalAlertBanner.match);
              setGoalAlertBanner(null);
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#7DD3FC]">
                {goalAlertBanner.title}
              </span>
              <span className="font-mono text-[11px] font-bold text-slate-300 tabular-nums">
                {goalAlertBanner.minute}
              </span>
            </div>
            <p className="text-sm font-bold mt-0.5 truncate">{goalAlertBanner.scoreLine}</p>
          </div>
          <button
            type="button"
            onClick={() => setGoalAlertBanner(null)}
            aria-label={t.match.close}
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-8 pb-6 border-t border-slate-200/80 dark:border-indigo-300/12 mt-10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#4F5D80] dark:text-[#98A2CC]">
        <span className="font-display font-bold text-[#0A1026] dark:text-white">
          ALGERIA <span className="text-[#4F46E5] dark:text-[#A5B4FC]">SPORTS</span> · {t.footer.tagline}
        </span>
        <span>{t.footer.rights}</span>
      </footer>

      <MobileTabBar
        lang={lang}
        isDark={isDark}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onChangeLang={setLang}
        onToggleTheme={() => setIsDark((d) => !d)}
        onOpenProfile={() => setShowProfileModal(true)}
        onScrollToMatches={scrollToMatches}
      />

      <MatchDetailModal
        lang={lang}
        match={selectedMatch}
        favoriteTeamIds={favoriteTeamIds}
        isReminderSet={selectedMatch ? reminderMatchIds.includes(selectedMatch.id) : false}
        onClose={() => setSelectedMatch(null)}
        onToggleFavorite={toggleFavorite}
        onToggleReminder={handleToggleReminder}
        onSelectEntity={setSelectedEntity}
      />

      <EntityDetailModal
        lang={lang}
        entity={selectedEntity}
        matches={matches}
        favoriteTeamIds={favoriteTeamIds}
        onClose={() => setSelectedEntity(null)}
        onToggleFavorite={toggleFavorite}
        onOpenMatch={setSelectedMatch}
        onSelectEntity={setSelectedEntity}
      />

      <LeagueScheduleModal
        lang={lang}
        leagueId={scheduleLeagueId}
        reminderMatchIds={reminderMatchIds}
        onClose={() => setScheduleLeagueId(null)}
        onOpenMatch={setSelectedMatch}
        onToggleReminder={handleToggleReminder}
        onOpenLeagueHub={(leagueId, mode) => {
          setLeagueHubTarget({ leagueId, mode, trigger: Date.now() });
          setActiveTab('standings');
        }}
      />

      <FanProfileModal
        lang={lang}
        open={showProfileModal}
        alertPrefs={alertPrefs}
        onUpdateAlertPrefs={setAlertPrefs}
        onTestAlert={() => {
          const sampleFav =
            matches.find(
              (m) =>
                favoriteTeamIds.includes(m.home.name) ||
                favoriteTeamIds.includes(m.away.name)
            ) || matches[0];
          const homeLabel = sampleFav
            ? lang === 'ar'
              ? sampleFav.home.nameAr
              : sampleFav.home.name
            : lang === 'ar'
            ? 'المنتخب الجزائري'
            : 'Algeria';
          const awayLabel = sampleFav
            ? lang === 'ar'
              ? sampleFav.away.nameAr
              : sampleFav.away.name
            : lang === 'ar'
            ? 'شباب بلوزداد'
            : 'CR Belouizdad';
          showGoalBanner({
            title: t.favorites.goalAlertLabel,
            scoreLine: `${homeLabel} ${(sampleFav?.home.score ?? 1) + 1} - ${
              sampleFav?.away.score ?? 0
            } ${awayLabel}`,
            minute: sampleFav?.minuteDisplay || "74'",
            match: sampleFav,
            kind: 'goal',
          });
        }}
        onClose={() => setShowProfileModal(false)}
      />
      </div>
    </div>
  );
}
