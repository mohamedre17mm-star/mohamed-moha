import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';

export interface AppConfig {
  appUrl: string;
  appNote: string;
}

const STORAGE_KEY = 'algeria_sports_app_config_v1';

function sanitizeHttpsUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (!/^https:\/\/[^\s<>"'\\]+$/.test(trimmed)) return '';
  return trimmed.slice(0, 300);
}

function readCached(): AppConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { appUrl: '', appNote: '' };
    const parsed = JSON.parse(raw) as Partial<AppConfig>;
    return {
      appUrl: sanitizeHttpsUrl(parsed.appUrl),
      appNote: typeof parsed.appNote === 'string' ? parsed.appNote.slice(0, 200) : '',
    };
  } catch {
    return { appUrl: '', appNote: '' };
  }
}

export function useAppConfig(): AppConfig {
  const [config, setConfig] = useState<AppConfig>(() =>
    typeof window !== 'undefined' ? readCached() : { appUrl: '', appNote: '' }
  );

  useEffect(() => {
    const ref = doc(db, 'settings', 'appConfig');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const next: AppConfig = {
            appUrl: sanitizeHttpsUrl(data.appUrl),
            appNote:
              typeof data.appNote === 'string' ? data.appNote.slice(0, 200) : '',
          };
          setConfig(next);
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
        }
      },
      () => {
        // Ignore read error when offline or rules still deploying
      }
    );
    return () => unsub();
  }, []);

  return config;
}
