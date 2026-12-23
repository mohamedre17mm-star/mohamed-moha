import type { AppLang } from '../i18n/translations';
import type { LeagueId, MatchItem } from '../types/sports';

const REMINDERS_KEY = 'algeria_sports_kickoff_reminders_v1';

const LEAGUE_CHANNEL_FALLBACK: Partial<Record<Exclude<LeagueId, 'all'>, { ar: string; fr: string; en: string }>> = {
  'uefa.champions': { ar: 'beIN Sports 1-3 HD', fr: 'beIN Sports / Canal+', en: 'beIN Sports HD' },
  'eng.1': { ar: 'beIN Sports 1 HD', fr: 'Canal+ Foot / beIN', en: 'beIN Sports 1 HD' },
  'esp.1': { ar: 'beIN Sports 3 HD', fr: 'beIN Sports 1 FR', en: 'beIN Sports 3 HD' },
  'ita.1': { ar: 'أبوظبي الرياضية / Starzplay', fr: 'DAZN Italia', en: 'AD Sports / DAZN' },
  'ger.1': { ar: 'beIN Sports 5 HD', fr: 'beIN Sports 2 FR', en: 'beIN Sports 5 HD' },
  'fra.1': { ar: 'beIN Sports 4 HD', fr: 'DAZN / beIN Sports', en: 'beIN Sports 4 HD' },
  'uefa.europa': { ar: 'beIN Sports HD', fr: 'Canal+ / beIN Sports', en: 'beIN Sports HD' },
  'uefa.europa.conf': { ar: 'beIN Sports HD', fr: 'Canal+ / beIN Sports', en: 'beIN Sports HD' },
  'eng.fa': { ar: 'beIN Sports HD', fr: 'beIN Sports FR', en: 'beIN Sports / ITV' },
  'eng.league_cup': { ar: 'beIN Sports HD', fr: 'beIN Sports HD', en: 'beIN Sports HD' },
  'esp.copa_del_rey': { ar: 'SSC Sports / beIN', fr: 'L’Équipe / beIN', en: 'SSC / beIN Sports' },
  'ita.coppa_italia': { ar: 'أبوظبي الرياضية بريميوم', fr: 'L’Équipe Live', en: 'AD Sports Premium' },
  'ger.dfb_pokal': { ar: 'دبي الرياضية / beIN', fr: 'L’Équipe Live', en: 'Dubai Sports / DFB' },
  'por.1': { ar: 'SSC Sports / Sport TV', fr: 'beIN Sports FR', en: 'SSC / Sport TV' },
  'ned.1': { ar: 'beIN Sports Xtra / ESPN', fr: 'DAZN', en: 'ESPN / beIN Sports' },
  'tur.1': { ar: 'beIN Sports التركية / HD', fr: 'beIN Sports', en: 'beIN Sports TR' },
  'bel.1': { ar: 'DAZN / ESPN', fr: 'DAZN Belgium', en: 'DAZN Pro League' },
  'sau.1': { ar: 'SSC Sports', fr: 'SSC Sports', en: 'SSC Sports' },
  'bra.1': { ar: 'SSC Sports / Premiere', fr: 'DAZN', en: 'Premiere / Fanatiz' },
  'arg.1': { ar: 'ESPN / TyC Sports', fr: 'DAZN', en: 'ESPN / TyC Sports' },
  'usa.1': { ar: 'Apple TV (MLS Season Pass)', fr: 'Apple TV (MLS)', en: 'Apple TV MLS' },
  'caf.champions': { ar: 'beIN Sports 6 HD', fr: 'beIN Sports 6 HD', en: 'beIN Sports 6 HD' },
  'caf.confed': { ar: 'beIN Sports 6 HD / ENTV', fr: 'beIN Sports 6 HD', en: 'beIN Sports 6 HD' },
  'caf.nations': { ar: 'beIN Sports MAX / ENTV', fr: 'beIN Sports MAX', en: 'beIN Sports MAX' },
  'fifa.world': { ar: 'beIN Sports MAX / ENTV', fr: 'beIN Sports / TF1', en: 'beIN Sports / FIFA+' },
  'algeria.nt': { ar: 'الجزائرية الأولى / beIN Sports', fr: 'ENTV / beIN Sports', en: 'ENTV / beIN Sports' },
  'dz.1': { ar: 'الجزائرية السادسة (الشبابية)', fr: 'TV6 Algérie', en: 'Algeria TV6' },
  'dz.2': { ar: 'الجزائرية الشبابية / المباشر', fr: 'TV6 / Web Live', en: 'TV6 / Web Live' },
  'egy.1': { ar: 'ON Time Sports', fr: 'ON Time Sports', en: 'ON Time Sports' },
  'tun.1': { ar: 'الوطنية التونسية 1', fr: 'Wataniya 1', en: 'Wataniya 1' },
  'mar.1': { ar: 'الرياضية المغربية (Arryadia)', fr: 'Arryadia TNT', en: 'Arryadia TNT' },
  'qat.1': { ar: 'الكأس القطرية / beIN Sports', fr: 'Alkass / beIN Sports', en: 'Alkass / beIN Sports' },
};

export function getBroadcastChannel(match: MatchItem, lang: AppLang): string {
  if (match.broadcast && match.broadcast.trim().length > 0) {
    return match.broadcast.trim();
  }
  const fb = LEAGUE_CHANNEL_FALLBACK[match.leagueId];
  if (!fb) return '';
  return lang === 'ar' ? fb.ar : lang === 'fr' ? fb.fr : fb.en;
}

export function readReminderIds(): string[] {
  try {
    const raw = localStorage.getItem(REMINDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function writeReminderIds(ids: string[]): void {
  try {
    localStorage.setItem(REMINDERS_KEY, JSON.stringify(Array.from(new Set(ids)).slice(0, 50)));
  } catch {
    // ignore storage errors
  }
}

export interface OfficialBroadcaster {
  id: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  url: string;
  free?: boolean;
}

export const OFFICIAL_BROADCASTERS: OfficialBroadcaster[] = [
  {
    id: 'caf',
    nameAr: 'CAF TV (رسمي مجاني)',
    nameEn: 'CAF TV (Official Free)',
    descAr: 'مباريات أفريقية مباشرة وملخصات رسمية',
    descEn: 'Official African streams & highlights',
    url: 'https://www.youtube.com/@CAF_TV/streams',
    free: true,
  },
  {
    id: 'fifa',
    nameAr: 'FIFA+ (رسمي مجاني)',
    nameEn: 'FIFA+ (Official Free)',
    descAr: 'بث مباشر مجاني وإعادة مباريات عالمية',
    descEn: 'Free live matches & official replays',
    url: 'https://www.plus.fifa.com/',
    free: true,
  },
  {
    id: 'entv',
    nameAr: 'التلفزيون الجزائري EPTV',
    nameEn: 'Algeria EPTV / TV6',
    descAr: 'الجزائرية الأولى والشبابية (المنتخب والبطولة)',
    descEn: 'National team & Ligue 1 Algeria',
    url: 'https://www.youtube.com/@ChaineEPTV',
    free: true,
  },
  {
    id: 'tod',
    nameAr: 'beIN SPORTS / TOD',
    nameEn: 'beIN SPORTS / TOD',
    descAr: 'أبطال أوروبا، الإنجليزي، الإسباني، الفرنسي وأفريقيا',
    descEn: 'UCL, EPL, LaLiga, Ligue 1 & CAF',
    url: 'https://www.tod.tv/',
  },
  {
    id: 'alkass',
    nameAr: 'قنوات الكأس Alkass',
    nameEn: 'Alkass Sports',
    descAr: 'بث واستوديوهات البطولات العربية والآسيوية',
    descEn: 'Arab & Asian football coverage',
    url: 'https://www.youtube.com/@alkasssports/streams',
    free: true,
  },
  {
    id: 'ssc',
    nameAr: 'SSC / شاهد الرياضي',
    nameEn: 'SSC / Shahid Sports',
    descAr: 'الدوري السعودي وكأس الملك والبطولات القارية',
    descEn: 'Saudi Pro League & regional cups',
    url: 'https://shahid.mbc.net/ar/sports',
  },
  {
    id: 'dazn',
    nameAr: 'DAZN',
    nameEn: 'DAZN Sports',
    descAr: 'بث رسمي لدوريات أوروبية وعالمية مختارة',
    descEn: 'Official European & global streams',
    url: 'https://www.dazn.com/',
  },
  {
    id: 'arryadia',
    nameAr: 'الرياضية Arryadia',
    nameEn: 'Arryadia TNT',
    descAr: 'الدوري المغربي ومباريات شمال أفريقيا',
    descEn: 'Botola Pro & North African matches',
    url: 'https://snrtlive.ma/ar/arryadia',
    free: true,
  },
];

export function getOfficialWatchLink(
  match: MatchItem,
  lang: AppLang
): { label: string; url: string; free?: boolean } {
  const id = match.leagueId;
  const pick = (b: OfficialBroadcaster) => ({
    label: lang === 'ar' ? b.nameAr : b.nameEn,
    url: b.url,
    free: b.free,
  });
  if (id === 'caf.champions' || id === 'caf.confed' || id === 'caf.nations') {
    return pick(OFFICIAL_BROADCASTERS[0]);
  }
  if (id === 'algeria.nt' || id === 'dz.1' || id === 'dz.2') {
    return pick(OFFICIAL_BROADCASTERS[2]);
  }
  if (id === 'sau.1' || id === 'esp.copa_del_rey') {
    return pick(OFFICIAL_BROADCASTERS[5]);
  }
  if (id === 'mar.1') {
    return pick(OFFICIAL_BROADCASTERS[7]);
  }
  if (id === 'qat.1') {
    return pick(OFFICIAL_BROADCASTERS[4]);
  }
  if (id === 'ita.1' || id === 'bel.1' || id === 'bra.1' || id === 'arg.1') {
    return pick(OFFICIAL_BROADCASTERS[6]);
  }
  if (id === 'fifa.world') {
    return pick(OFFICIAL_BROADCASTERS[1]);
  }
  return pick(OFFICIAL_BROADCASTERS[3]);
}

export async function requestNotificationPermissionIfNeeded(): Promise<boolean> {
  try {
    if (typeof Notification === 'undefined') return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    const perm = await Notification.requestPermission();
    return perm === 'granted';
  } catch {
    return false;
  }
}
