export type GoalSoundPreset = 'classic' | 'whistle' | 'horn' | 'chime' | 'arcade' | 'none';
export type VibrationPatternId = 'double' | 'triple' | 'pulse' | 'long' | 'urgent' | 'off';

export interface GoalAlertPrefs {
  enabled: boolean;
  sound: boolean;
  kickoff: boolean;
  lineups: boolean;
  allGoals: boolean;
  fullTime: boolean;
  soundPreset: GoalSoundPreset;
  soundVolume: number; // 0.2 to 1
  vibrationPattern: VibrationPatternId;
}

export const SOUND_PRESET_OPTIONS: Array<{
  id: GoalSoundPreset;
  ar: string;
  fr: string;
  en: string;
  descAr: string;
  descFr: string;
  descEn: string;
}> = [
  {
    id: 'classic',
    ar: 'نغمة الملعب',
    fr: 'Classique',
    en: 'Stadium Chime',
    descAr: 'تصاعد كلاسيكي مميز',
    descFr: 'Accord montant classique',
    descEn: 'Rising classic chord',
  },
  {
    id: 'whistle',
    ar: 'صفارة الحكم',
    fr: 'Sifflet',
    en: 'Ref Whistle',
    descAr: 'صفارة سريعة وحادة',
    descFr: 'Coup de sifflet vibrant',
    descEn: 'Crisp referee trill',
  },
  {
    id: 'horn',
    ar: 'بوق الهدف',
    fr: 'Corne',
    en: 'Goal Horn',
    descAr: 'صوت بوق مدرجات قوي',
    descFr: 'Corne de tribune puissante',
    descEn: 'Bold stadium brass horn',
  },
  {
    id: 'chime',
    ar: 'جرس هادئ',
    fr: 'Carillon doux',
    en: 'Soft Bell',
    descAr: 'رنين ناعم وغير مزعج',
    descFr: 'Sonnerie douce et claire',
    descEn: 'Clean gentle harmonic',
  },
  {
    id: 'arcade',
    ar: 'إيقاع حماسي',
    fr: 'Synthé vif',
    en: 'Fast Pulse',
    descAr: 'نغمة سريعة ومبهجة',
    descFr: 'Mélodie rapide et vive',
    descEn: 'Upbeat rapid synth',
  },
  {
    id: 'none',
    ar: 'بدون صوت',
    fr: 'Silencieux',
    en: 'Silent',
    descAr: 'تنبيه مرئي أو اهتزاز فقط',
    descFr: 'Visuel / vibration seule',
    descEn: 'Visual or vibration only',
  },
];

export const VIBRATION_PATTERN_OPTIONS: Array<{
  id: VibrationPatternId;
  pattern: number[];
  ar: string;
  fr: string;
  en: string;
  bars: number[];
}> = [
  { id: 'double', pattern: [180, 70, 180], ar: 'مزدوج كلاسيكي', fr: 'Double', en: 'Classic Double', bars: [2, 1, 2] },
  { id: 'triple', pattern: [110, 60, 110, 60, 260], ar: 'ثلاثي احتفالي', fr: 'Triple', en: 'Triple Burst', bars: [1, 1, 3] },
  { id: 'pulse', pattern: [90], ar: 'نبضة خفيفة', fr: 'Courte', en: 'Light Pulse', bars: [1] },
  { id: 'long', pattern: [420, 90, 240], ar: 'طويل قوي', fr: 'Longue', en: 'Long Buzz', bars: [3, 2] },
  { id: 'urgent', pattern: [100, 50, 100, 50, 100, 120, 280], ar: 'سريع متتابع', fr: 'Intense', en: 'Urgent Alert', bars: [1, 1, 1, 3] },
  { id: 'off', pattern: [], ar: 'إيقاف الاهتزاز', fr: 'Désactivée', en: 'Off', bars: [] },
];

export function getVibrationArray(id: VibrationPatternId): number[] {
  return VIBRATION_PATTERN_OPTIONS.find((opt) => opt.id === id)?.pattern ?? [180, 70, 180];
}

export function triggerAlertVibration(patternId?: VibrationPatternId, kind: 'goal' | 'kickoff' | 'lineup' | 'fulltime' = 'goal'): boolean {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return false;
    }
    const chosenId = patternId ?? readGoalAlertPrefs().vibrationPattern;
    if (chosenId === 'off') return false;
    const basePattern = getVibrationArray(chosenId);
    if (basePattern.length === 0) return false;
    const pattern =
      kind === 'goal'
        ? basePattern
        : kind === 'fulltime'
        ? [140, 60, 140, 60, 220]
        : [Math.min(140, basePattern[0] || 120)];
    return navigator.vibrate(pattern);
  } catch {
    return false;
  }
}

export function isVibrationSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

const VALID_SOUND_PRESETS = new Set<GoalSoundPreset>(['classic', 'whistle', 'horn', 'chime', 'arcade', 'none']);
const VALID_VIBRATION_IDS = new Set<VibrationPatternId>(['double', 'triple', 'pulse', 'long', 'urgent', 'off']);

const PREFS_KEY = 'algeria_sports_alert_prefs_v2';

export function readGoalAlertPrefs(): GoalAlertPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GoalAlertPrefs>;
      const soundPreset: GoalSoundPreset =
        parsed.soundPreset && VALID_SOUND_PRESETS.has(parsed.soundPreset)
          ? parsed.soundPreset
          : 'classic';
      const vibrationPattern: VibrationPatternId =
        parsed.vibrationPattern && VALID_VIBRATION_IDS.has(parsed.vibrationPattern)
          ? parsed.vibrationPattern
          : 'double';
      const rawVol = typeof parsed.soundVolume === 'number' && Number.isFinite(parsed.soundVolume)
        ? parsed.soundVolume
        : 0.85;
      const soundVolume = Math.max(0.2, Math.min(1, rawVol));
      return {
        enabled: parsed.enabled !== false,
        sound: parsed.sound !== false,
        kickoff: parsed.kickoff !== false,
        lineups: parsed.lineups !== false,
        allGoals: parsed.allGoals !== false,
        fullTime: parsed.fullTime !== false,
        soundPreset,
        soundVolume,
        vibrationPattern,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    enabled: true,
    sound: true,
    kickoff: true,
    lineups: true,
    allGoals: true,
    fullTime: true,
    soundPreset: 'classic',
    soundVolume: 0.85,
    vibrationPattern: 'double',
  };
}

export function writeGoalAlertPrefs(prefs: GoalAlertPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * Call from a user gesture (tap/click) so mobile browsers allow alert audio playback.
 */
export function unlockAlertAudio(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    // Emit a tiny silent pulse to fully unlock iOS Safari audio output
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // ignore blocked audio
  }
}

function playPresetNotes(
  ctx: AudioContext,
  preset: GoalSoundPreset,
  kind: 'goal' | 'kickoff' | 'lineup' | 'fulltime',
  volumeScale: number
): void {
  if (preset === 'none') return;
  const now = ctx.currentTime;
  const vol = Math.max(0.15, Math.min(1, volumeScale));

  if (kind !== 'goal') {
    const notes =
      kind === 'fulltime'
        ? [783.99, 987.77, 1174.66]
        : kind === 'kickoff'
        ? [880, 1174.66]
        : [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.085);
      gain.gain.setValueAtTime(0.001, now + idx * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.14 * vol, now + idx * 0.085 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.085 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.085);
      osc.stop(now + idx * 0.085 + 0.3);
    });
    return;
  }

  if (preset === 'whistle') {
    // Dual referee whistle bursts with subtle pitch vibrato
    const bursts = [
      { start: 0, dur: 0.22 },
      { start: 0.28, dur: 0.36 },
    ];
    for (const b of bursts) {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2850, now + b.start);
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(34, now + b.start);
      lfoGain.gain.setValueAtTime(95, now + b.start);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      gain.gain.setValueAtTime(0.001, now + b.start);
      gain.gain.exponentialRampToValueAtTime(0.2 * vol, now + b.start + 0.02);
      gain.gain.setValueAtTime(0.18 * vol, now + b.start + b.dur - 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + b.start + b.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      lfo.start(now + b.start);
      osc.start(now + b.start);
      lfo.stop(now + b.start + b.dur + 0.02);
      osc.stop(now + b.start + b.dur + 0.02);
    }
    return;
  }

  if (preset === 'horn') {
    // Bold stadium brass goal horn
    const freqs = [196, 246.94, 293.66];
    for (const freq of freqs) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, now);
      filter.frequency.exponentialRampToValueAtTime(520, now + 0.72);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.095 * vol, now + 0.04);
      gain.gain.setValueAtTime(0.085 * vol, now + 0.52);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.76);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.78);
    }
    return;
  }

  if (preset === 'chime') {
    // Soft modern harmonic bell
    const bellNotes = [
      { freq: 880, delay: 0, dur: 0.65, amp: 0.16 },
      { freq: 1318.5, delay: 0.09, dur: 0.58, amp: 0.11 },
      { freq: 1760, delay: 0.18, dur: 0.55, amp: 0.08 },
    ];
    for (const n of bellNotes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.delay);
      gain.gain.setValueAtTime(0.001, now + n.delay);
      gain.gain.exponentialRampToValueAtTime(n.amp * vol, now + n.delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.delay + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.delay);
      osc.stop(now + n.delay + n.dur + 0.02);
    }
    return;
  }

  if (preset === 'arcade') {
    // Fast energetic rising synth arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = now + idx * 0.055;
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(0.075 * vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.13);
    });
    return;
  }

  // Default: 'classic' stadium chord
  const notes = [587.33, 783.99, 1046.5, 1318.5];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.085);
    gain.gain.setValueAtTime(0.001, now + idx * 0.085);
    gain.gain.exponentialRampToValueAtTime(0.22 * vol, now + idx * 0.085 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.085 + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.085);
    osc.stop(now + idx * 0.085 + 0.32);
  });
}

export function playAlertChime(
  kind: 'goal' | 'kickoff' | 'lineup' | 'fulltime' = 'goal',
  overridePrefs?: Partial<Pick<GoalAlertPrefs, 'soundPreset' | 'soundVolume' | 'vibrationPattern'>>
): void {
  try {
    const saved = readGoalAlertPrefs();
    const preset = overridePrefs?.soundPreset ?? saved.soundPreset;
    const volume = overridePrefs?.soundVolume ?? saved.soundVolume;
    const vibrationPattern = overridePrefs?.vibrationPattern ?? saved.vibrationPattern;

    // Gentle/custom vibration feedback on mobile phones
    triggerAlertVibration(vibrationPattern, kind);

    if (preset === 'none') return;
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    playPresetNotes(ctx, preset, kind, volume);
  } catch {
    // ignore blocked autoplay audio
  }
}

export function previewGoalSound(preset: GoalSoundPreset, volume = 0.85): void {
  unlockAlertAudio();
  if (preset === 'none') return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    playPresetNotes(ctx, preset, 'goal', volume);
  } catch {
    // ignore blocked audio
  }
}

export function playGoalChime(): void {
  playAlertChime('goal');
}

export function getNotificationDiagnostics(): {
  permission: 'granted' | 'denied' | 'default' | 'unsupported';
  isIOS: boolean;
  isStandalone: boolean;
  isInIframe: boolean;
  needsIOSInstall: boolean;
} {
  if (typeof window === 'undefined') {
    return {
      permission: 'unsupported',
      isIOS: false,
      isStandalone: false,
      isInIframe: false,
      needsIOSInstall: false,
    };
  }
  const ua = (navigator.userAgent || '').toLowerCase();
  const isIOS = /iphone|ipad|ipod/.test(ua);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  let isInIframe = false;
  try {
    isInIframe = window.self !== window.top;
  } catch {
    isInIframe = true;
  }
  const hasNotificationApi = typeof Notification !== 'undefined';
  const permission: 'granted' | 'denied' | 'default' | 'unsupported' = hasNotificationApi
    ? Notification.permission
    : 'unsupported';
  return {
    permission,
    isIOS,
    isStandalone,
    isInIframe,
    needsIOSInstall: isIOS && !isStandalone && !hasNotificationApi,
  };
}

async function getActiveServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing?.active) return existing;
    if (!existing && import.meta.env.PROD) {
      await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {});
    }
    const readyPromise = navigator.serviceWorker.ready;
    const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500));
    const ready = await Promise.race([readyPromise, timeoutPromise]);
    return ready || existing || null;
  } catch {
    return null;
  }
}

export async function requestBrowserNotificationPermission(): Promise<
  'granted' | 'denied' | 'default' | 'unsupported'
> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    // Ensure SW is ready in parallel so showNotification works immediately on Android Chrome
    void getActiveServiceWorkerRegistration();
    if (Notification.permission === 'granted' || Notification.permission === 'denied') {
      return Notification.permission;
    }
    // Support both Promise-based and legacy callback requestPermission
    const res = await new Promise<NotificationPermission>((resolve) => {
      try {
        const maybePromise = Notification.requestPermission(resolve);
        if (maybePromise && typeof maybePromise.then === 'function') {
          maybePromise.then(resolve).catch(() => resolve(Notification.permission));
        }
      } catch {
        resolve(Notification.permission);
      }
    });
    return res;
  } catch {
    return Notification.permission;
  }
}

export async function sendBrowserGoalNotification(
  title: string,
  body: string,
  tag?: string
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return false;
  if (Notification.permission !== 'granted') return false;

  const prefs = readGoalAlertPrefs();
  const customVibrate = getVibrationArray(prefs.vibrationPattern);
  const options: NotificationOptions & {
    renotify?: boolean;
    vibrate?: number[];
    silent?: boolean;
    data?: { url: string };
  } = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/favicon-64x64.png',
    tag: tag || `algeria-sports-${Date.now()}`,
    renotify: true,
    silent: !prefs.sound || prefs.soundPreset === 'none',
    ...(customVibrate.length > 0 ? { vibrate: customVibrate } : {}),
    data: { url: '/' },
  };

  // On Android Chrome & installed PWAs, ONLY ServiceWorkerRegistration.showNotification works
  const reg = await getActiveServiceWorkerRegistration();
  if (reg && typeof reg.showNotification === 'function') {
    try {
      await reg.showNotification(title, options);
      return true;
    } catch {
      // fall through to window Notification fallback for desktop
    }
  }

  try {
    new Notification(title, {
      body,
      icon: options.icon,
      badge: options.badge,
      tag: options.tag,
      silent: options.silent,
    });
    return true;
  } catch {
    return false;
  }
}
