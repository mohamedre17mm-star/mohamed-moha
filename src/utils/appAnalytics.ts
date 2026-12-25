import {
  collection,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

export type AnalyticsPlatform = 'android' | 'ios' | 'desktop' | 'other';

export interface AppAnalyticsSummary {
  totalVisits: number;
  todayVisits: number;
  totalInstalls: number;
  todayInstalls: number;
  androidInstalls: number;
  iosInstalls: number;
  desktopInstalls: number;
  recentDays: Array<{ date: string; visits: number; installs: number }>;
}

function getTodayAlgiers(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' });
}

function detectPlatform(): AnalyticsPlatform {
  if (typeof navigator === 'undefined') return 'other';
  const ua = (navigator.userAgent || '').toLowerCase();
  if (/android/.test(ua)) return 'android';
  if (
    /iphone|ipad|ipod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  ) {
    return 'ios';
  }
  if (/windows|macintosh|linux|cros/.test(ua)) return 'desktop';
  return 'other';
}

function isLocalDevHost(): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname || '';
  return host === 'localhost' || host === '127.0.0.1';
}

function makeEventId(prefix: 'v' | 'i', dateIso: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${dateIso.replace(/-/g, '')}_${Date.now().toString(36)}_${rand}`.slice(0, 120);
}

/**
 * Records at most ONE anonymous visit event per device per Algeria calendar day.
 */
export async function trackDailyVisit(): Promise<void> {
  if (isLocalDevHost()) return;
  const today = getTodayAlgiers();
  const storageKey = `dz_stat_visit_${today}`;
  try {
    if (localStorage.getItem(storageKey) === '1') return;
    localStorage.setItem(storageKey, '1');
  } catch {
    // ignore storage errors
  }

  try {
    const id = makeEventId('v', today);
    await setDoc(doc(db, 'analyticsEvents', id), {
      type: 'visit',
      date: today,
      platform: detectPlatform(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Keep app UX completely silent if offline or blocked
  }
}

/**
 * Records at most ONE anonymous PWA install event per device ever.
 */
export async function trackAppInstall(): Promise<void> {
  if (isLocalDevHost()) return;
  const storageKey = 'dz_stat_install_recorded_v1';
  try {
    if (localStorage.getItem(storageKey) === '1') return;
    localStorage.setItem(storageKey, '1');
  } catch {
    // ignore storage errors
  }

  try {
    const today = getTodayAlgiers();
    const id = makeEventId('i', today);
    await setDoc(doc(db, 'analyticsEvents', id), {
      type: 'install',
      date: today,
      platform: detectPlatform(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Keep app UX completely silent if offline or blocked
  }
}

/**
 * Admin-only stats fetch. Returns null quietly on permission-denied so non-admins see nothing.
 */
export async function fetchOwnerAppStats(): Promise<AppAnalyticsSummary | null> {
  try {
    const col = collection(db, 'analyticsEvents');
    const today = getTodayAlgiers();

    const [visitsCountSnap, installsCountSnap, recentSnap] = await Promise.all([
      getCountFromServer(query(col, where('type', '==', 'visit'))),
      getCountFromServer(query(col, where('type', '==', 'install'))),
      getDocs(query(col, orderBy('createdAt', 'desc'), limit(250))),
    ]);

    const dayMap = new Map<string, { visits: number; installs: number }>();
    let todayVisits = 0;
    let todayInstalls = 0;
    let androidInstalls = 0;
    let iosInstalls = 0;
    let desktopInstalls = 0;

    for (const d of recentSnap.docs) {
      const data = d.data();
      const type = data.type === 'install' ? 'install' : 'visit';
      const dateStr = typeof data.date === 'string' ? data.date : '';
      const platform = typeof data.platform === 'string' ? data.platform : 'other';

      if (dateStr) {
        const cur = dayMap.get(dateStr) || { visits: 0, installs: 0 };
        if (type === 'visit') cur.visits += 1;
        else cur.installs += 1;
        dayMap.set(dateStr, cur);
      }

      if (dateStr === today) {
        if (type === 'visit') todayVisits += 1;
        else todayInstalls += 1;
      }

      if (type === 'install') {
        if (platform === 'android') androidInstalls += 1;
        else if (platform === 'ios') iosInstalls += 1;
        else if (platform === 'desktop') desktopInstalls += 1;
      }
    }

    const recentDays = Array.from(dayMap.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 7)
      .map(([date, counts]) => ({ date, ...counts }));

    return {
      totalVisits: visitsCountSnap.data().count,
      todayVisits,
      totalInstalls: installsCountSnap.data().count,
      todayInstalls,
      androidInstalls,
      iosInstalls,
      desktopInstalls,
      recentDays,
    };
  } catch {
    return null;
  }
}
