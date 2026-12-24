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

export interface MatchBroadcastChannel {
  id: string;
  name: string;
  nameAr: string;
  regionAr: string;
  regionFr: string;
  regionEn: string;
  regionGroup: 'arab' | 'europe' | 'world';
  isFree: boolean;
  satellite: string;
  altSatellite?: string;
  frequency?: string;
  polarization?: 'H' | 'V';
  symbolRate?: string;
  fec?: string;
  watchUrl?: string;
  noteAr?: string;
  noteEn?: string;
}

const CH: Record<string, MatchBroadcastChannel> = {
  bein14: {
    id: 'bein-1-4',
    name: 'beIN SPORTS 1–4 HD',
    nameAr: 'beIN SPORTS 1–4 HD',
    regionAr: 'العالم العربي وشمال أفريقيا',
    regionFr: 'MENA / Afrique du Nord',
    regionEn: 'MENA',
    regionGroup: 'arab',
    isFree: false,
    satellite: 'Eutelsat 8WB (8°W)',
    altSatellite: "Es'hailSat 2 (25.5°E) · 10810 H 27500",
    frequency: '11013',
    polarization: 'H',
    symbolRate: '27500',
    fec: '2/3 DVB-S2',
    watchUrl: 'https://www.tod.tv/',
  },
  bein59: {
    id: 'bein-5-9',
    name: 'beIN SPORTS 5–9 HD',
    nameAr: 'beIN SPORTS 5–9 HD',
    regionAr: 'العالم العربي وشمال أفريقيا',
    regionFr: 'MENA / Afrique du Nord',
    regionEn: 'MENA',
    regionGroup: 'arab',
    isFree: false,
    satellite: 'Eutelsat 8WB (8°W)',
    altSatellite: "Es'hailSat 2 (25.5°E) · 10850 H 27500",
    frequency: '11054',
    polarization: 'H',
    symbolRate: '27500',
    fec: '2/3 DVB-S2',
    watchUrl: 'https://www.tod.tv/',
  },
  beinMax: {
    id: 'bein-max',
    name: 'beIN SPORTS MAX / TOD',
    nameAr: 'beIN SPORTS MAX / TOD',
    regionAr: 'العالم العربي وشمال أفريقيا',
    regionFr: 'MENA / TOD',
    regionEn: 'MENA / TOD',
    regionGroup: 'arab',
    isFree: false,
    satellite: 'Eutelsat 8WB (8°W)',
    altSatellite: "Es'hailSat 2 (25.5°E) · 10810 V 27500",
    frequency: '12604',
    polarization: 'H',
    symbolRate: '27500',
    fec: '2/3 DVB-S2',
    watchUrl: 'https://www.tod.tv/',
  },
  entv1: {
    id: 'entv-1',
    name: 'Programme National HD (ENTV)',
    nameAr: 'الجزائرية الأولى الأرضية HD',
    regionAr: 'الجزائر · مفتوحة (BISS)',
    regionFr: 'Algérie · Clair (BISS)',
    regionEn: 'Algeria · FTA (BISS)',
    regionGroup: 'arab',
    isFree: true,
    satellite: 'Nilesat 7°W',
    frequency: '11680',
    polarization: 'H',
    symbolRate: '27500',
    fec: '2/3 DVB-S2',
    watchUrl: 'https://www.youtube.com/@ChaineEPTV',
  },
  entv6: {
    id: 'entv-6',
    name: 'TV6 Algérie (Youth)',
    nameAr: 'الجزائرية السادسة (الشبابية TV6)',
    regionAr: 'الجزائر · مفتوحة',
    regionFr: 'Algérie · Gratuit',
    regionEn: 'Algeria · FTA',
    regionGroup: 'arab',
    isFree: true,
    satellite: 'Nilesat 7°W',
    frequency: '11680',
    polarization: 'H',
    symbolRate: '27500',
    fec: '2/3 DVB-S2',
    watchUrl: 'https://www.youtube.com/@ChaineEPTV',
  },
  arryadia: {
    id: 'arryadia',
    name: 'Arryadia TNT HD',
    nameAr: 'الرياضية المغربية (Arryadia)',
    regionAr: 'المغرب · مفتوحة',
    regionFr: 'Maroc · Gratuit',
    regionEn: 'Morocco · FTA',
    regionGroup: 'arab',
    isFree: true,
    satellite: 'Nilesat 7°W',
    frequency: '11474',
    polarization: 'V',
    symbolRate: '27500',
    fec: '3/4',
    watchUrl: 'https://snrtlive.ma/ar/arryadia',
  },
  wataniya1: {
    id: 'wataniya-1',
    name: 'Al Wataniya 1 HD',
    nameAr: 'الوطنية التونسية 1',
    regionAr: 'تونس · مفتوحة',
    regionFr: 'Tunisie · Gratuit',
    regionEn: 'Tunisia · FTA',
    regionGroup: 'arab',
    isFree: true,
    satellite: 'Nilesat 7°W',
    frequency: '10796',
    polarization: 'V',
    symbolRate: '27500',
    fec: '5/6',
  },
  ontime: {
    id: 'ontime-sports',
    name: 'ON Time Sports HD',
    nameAr: 'ON Time Sports HD',
    regionAr: 'مصر · مفتوحة',
    regionFr: 'Égypte · Gratuit',
    regionEn: 'Egypt · FTA',
    regionGroup: 'arab',
    isFree: true,
    satellite: 'Nilesat 7°W',
    frequency: '11862',
    polarization: 'V',
    symbolRate: '27500',
    fec: '5/6',
  },
  alkass: {
    id: 'alkass',
    name: 'Alkass Sports 1–4 HD',
    nameAr: 'قنوات الكأس القطرية 1–4 HD',
    regionAr: 'قطر · مفتوحة',
    regionFr: 'Qatar · Gratuit',
    regionEn: 'Qatar · FTA',
    regionGroup: 'arab',
    isFree: true,
    satellite: 'Nilesat 7°W',
    altSatellite: 'Badr 26°E · 12245 V 27500',
    frequency: '11919',
    polarization: 'H',
    symbolRate: '27500',
    fec: '3/4',
    watchUrl: 'https://www.youtube.com/@alkasssports/streams',
  },
  ssc: {
    id: 'ssc-hd',
    name: 'SSC Sports 1–5 HD',
    nameAr: 'SSC Sports السعودية HD',
    regionAr: 'السعودية · عرب سات / بدر',
    regionFr: 'Arabie saoudite · Badr 26°E',
    regionEn: 'Saudi Arabia · Badr 26°E',
    regionGroup: 'arab',
    isFree: false,
    satellite: 'Badr 26°E (Arabsat)',
    frequency: '12418',
    polarization: 'H',
    symbolRate: '27500',
    fec: '3/4 DVB-S2',
    watchUrl: 'https://shahid.mbc.net/ar/sports',
  },
  adSports: {
    id: 'ad-sports',
    name: 'Abu Dhabi Sports 1–2 HD',
    nameAr: 'أبوظبي الرياضية 1–2 HD',
    regionAr: 'الإمارات · مفتوحة',
    regionFr: 'Émirats · Gratuit',
    regionEn: 'UAE · FTA',
    regionGroup: 'arab',
    isFree: true,
    satellite: 'Nilesat 7°W',
    frequency: '11411',
    polarization: 'H',
    symbolRate: '30000',
    fec: '3/4',
  },
  dubaiSports: {
    id: 'dubai-sports',
    name: 'Dubai Sports 1–2 HD',
    nameAr: 'دبي الرياضية 1–2 HD',
    regionAr: 'الإمارات · مفتوحة',
    regionFr: 'Émirats · Gratuit',
    regionEn: 'UAE · FTA',
    regionGroup: 'arab',
    isFree: true,
    satellite: 'Nilesat 7°W',
    frequency: '12322',
    polarization: 'V',
    symbolRate: '30000',
    fec: '3/4',
  },
  canalPlusFoot: {
    id: 'canal-plus-foot',
    name: 'Canal+ Foot HD',
    nameAr: 'Canal+ Foot (فرنسا)',
    regionAr: 'فرنسا · مشفرة',
    regionFr: 'France · Payant',
    regionEn: 'France · Pay TV',
    regionGroup: 'europe',
    isFree: false,
    satellite: 'Astra 19.2°E',
    frequency: '12012',
    polarization: 'V',
    symbolRate: '29700',
    fec: '2/3 DVB-S2',
  },
  beinFr: {
    id: 'bein-fr',
    name: 'beIN Sports FR 1–3 HD',
    nameAr: 'beIN Sports الفرنسية 1–3 HD',
    regionAr: 'فرنسا · مشفرة',
    regionFr: 'France · Payant',
    regionEn: 'France · Pay TV',
    regionGroup: 'europe',
    isFree: false,
    satellite: 'Astra 19.2°E',
    frequency: '12168',
    polarization: 'V',
    symbolRate: '29700',
    fec: '2/3 DVB-S2',
  },
  lequipe: {
    id: 'lequipe-tv',
    name: "L'Équipe TV HD",
    nameAr: "قناة L'Équipe (فرنسا)",
    regionAr: 'فرنسا · مفتوحة TNT',
    regionFr: 'France · TNT Gratuit',
    regionEn: 'France · FTA TNT',
    regionGroup: 'europe',
    isFree: true,
    satellite: 'Eutelsat 5°W',
    frequency: '11471',
    polarization: 'V',
    symbolRate: '29950',
    fec: '3/4',
  },
  tf1: {
    id: 'tf1-m6',
    name: 'TF1 / M6 HD',
    nameAr: 'TF1 / M6 (فرنسا)',
    regionAr: 'فرنسا · مفتوحة',
    regionFr: 'France · Gratuit',
    regionEn: 'France · FTA',
    regionGroup: 'europe',
    isFree: true,
    satellite: 'Eutelsat 5°W',
    frequency: '11509',
    polarization: 'H',
    symbolRate: '29500',
    fec: '8/9',
  },
  skyUk: {
    id: 'sky-sports-uk',
    name: 'Sky Sports Premier League / Football',
    nameAr: 'Sky Sports (بريطانيا)',
    regionAr: 'بريطانيا · مشفرة',
    regionFr: 'Royaume-Uni · Payant',
    regionEn: 'UK · Pay TV',
    regionGroup: 'europe',
    isFree: false,
    satellite: 'Astra 28.2°E',
    frequency: '11914',
    polarization: 'H',
    symbolRate: '27500',
    fec: '2/3 DVB-S2',
  },
  tntUk: {
    id: 'tnt-sports-uk',
    name: 'TNT Sports 1–4 HD',
    nameAr: 'TNT Sports (بريطانيا)',
    regionAr: 'بريطانيا · مشفرة',
    regionFr: 'Royaume-Uni · Payant',
    regionEn: 'UK · Pay TV',
    regionGroup: 'europe',
    isFree: false,
    satellite: 'Astra 28.2°E',
    frequency: '11344',
    polarization: 'H',
    symbolRate: '27500',
    fec: '2/3 DVB-S2',
  },
  itvBbc: {
    id: 'itv-bbc',
    name: 'BBC One / ITV1 HD',
    nameAr: 'BBC One / ITV1 (بريطانيا)',
    regionAr: 'بريطانيا · مفتوحة',
    regionFr: 'Royaume-Uni · Gratuit',
    regionEn: 'UK · FTA',
    regionGroup: 'europe',
    isFree: true,
    satellite: 'Astra 28.2°E',
    frequency: '10758',
    polarization: 'V',
    symbolRate: '22000',
    fec: '5/6',
  },
  movistar: {
    id: 'movistar-laliga',
    name: 'Movistar+ LaLiga / Campeones',
    nameAr: 'Movistar+ (إسبانيا)',
    regionAr: 'إسبانيا · مشفرة',
    regionFr: 'Espagne · Payant',
    regionEn: 'Spain · Pay TV',
    regionGroup: 'europe',
    isFree: false,
    satellite: 'Astra 19.2°E',
    frequency: '10818',
    polarization: 'V',
    symbolRate: '22000',
    fec: '2/3 DVB-S2',
  },
  daznEu: {
    id: 'dazn-eu',
    name: 'DAZN 1–2 HD',
    nameAr: 'DAZN 1–2 HD (أوروبا)',
    regionAr: 'إسبانيا / إيطاليا / ألمانيا',
    regionFr: 'Europe · DAZN',
    regionEn: 'Europe · DAZN',
    regionGroup: 'europe',
    isFree: false,
    satellite: 'Astra 19.2°E',
    frequency: '11171',
    polarization: 'H',
    symbolRate: '22000',
    fec: '3/4',
    watchUrl: 'https://www.dazn.com/',
  },
  skyIt: {
    id: 'sky-sport-it',
    name: 'Sky Sport Uno / Calcio HD',
    nameAr: 'Sky Sport (إيطاليا)',
    regionAr: 'إيطاليا · مشفرة',
    regionFr: 'Italie · Payant',
    regionEn: 'Italy · Pay TV',
    regionGroup: 'europe',
    isFree: false,
    satellite: 'Hotbird 13°E',
    frequency: '11900',
    polarization: 'H',
    symbolRate: '29900',
    fec: '3/4 DVB-S2',
  },
  canale5: {
    id: 'canale-5',
    name: 'Canale 5 / Italia 1 HD',
    nameAr: 'Canale 5 / Italia 1 (إيطاليا)',
    regionAr: 'إيطاليا · مفتوحة',
    regionFr: 'Italie · Gratuit',
    regionEn: 'Italy · FTA',
    regionGroup: 'europe',
    isFree: true,
    satellite: 'Hotbird 13°E',
    frequency: '11919',
    polarization: 'V',
    symbolRate: '29900',
    fec: '5/6',
  },
  skyDe: {
    id: 'sky-bundesliga',
    name: 'Sky Sport Bundesliga HD',
    nameAr: 'Sky Sport Bundesliga (ألمانيا)',
    regionAr: 'ألمانيا · مشفرة',
    regionFr: 'Allemagne · Payant',
    regionEn: 'Germany · Pay TV',
    regionGroup: 'europe',
    isFree: false,
    satellite: 'Astra 19.2°E',
    frequency: '11758',
    polarization: 'H',
    symbolRate: '27500',
    fec: '9/10 DVB-S2',
  },
  zdfArd: {
    id: 'zdf-ard',
    name: 'ZDF / Das Erste HD',
    nameAr: 'ZDF / ARD (ألمانيا)',
    regionAr: 'ألمانيا · مفتوحة',
    regionFr: 'Allemagne · Gratuit',
    regionEn: 'Germany · FTA',
    regionGroup: 'europe',
    isFree: true,
    satellite: 'Astra 19.2°E',
    frequency: '11362',
    polarization: 'H',
    symbolRate: '22000',
    fec: '2/3',
  },
  sportTvPt: {
    id: 'sport-tv-pt',
    name: 'Sport TV 1–3 HD',
    nameAr: 'Sport TV (البرتغال)',
    regionAr: 'البرتغال · مشفرة',
    regionFr: 'Portugal · Payant',
    regionEn: 'Portugal · Pay TV',
    regionGroup: 'europe',
    isFree: false,
    satellite: 'Hispasat 30°W',
    frequency: '12246',
    polarization: 'H',
    symbolRate: '27500',
    fec: '3/4 DVB-S2',
  },
  ziggoNl: {
    id: 'ziggo-espn-nl',
    name: 'ESPN / Ziggo Sport NL',
    nameAr: 'ESPN / Ziggo Sport (هولندا)',
    regionAr: 'هولندا · مشفرة',
    regionFr: 'Pays-Bas · Payant',
    regionEn: 'Netherlands · Pay TV',
    regionGroup: 'europe',
    isFree: false,
    satellite: 'Astra 23.5°E',
    frequency: '12129',
    polarization: 'V',
    symbolRate: '29900',
    fec: '2/3 DVB-S2',
  },
  trtSpor: {
    id: 'trt-spor',
    name: 'TRT Spor / TRT 1 HD',
    nameAr: 'TRT Spor (تركيا)',
    regionAr: 'تركيا · مفتوحة',
    regionFr: 'Turquie · Gratuit',
    regionEn: 'Turkey · FTA',
    regionGroup: 'europe',
    isFree: true,
    satellite: 'Türksat 42°E',
    frequency: '11054',
    polarization: 'V',
    symbolRate: '30000',
    fec: '3/4',
  },
  beinTr: {
    id: 'bein-tr',
    name: 'beIN Sports 1 TR HD',
    nameAr: 'beIN Sports التركية 1 HD',
    regionAr: 'تركيا · مشفرة',
    regionFr: 'Turquie · Payant',
    regionEn: 'Turkey · Pay TV',
    regionGroup: 'europe',
    isFree: false,
    satellite: 'Türksat 42°E',
    frequency: '11676',
    polarization: 'V',
    symbolRate: '24444',
    fec: '3/4',
  },
  arenaSport: {
    id: 'arena-sport',
    name: 'Arena Sport Premium HD',
    nameAr: 'Arena Sport Premium (البلقان)',
    regionAr: 'أوروبا الشرقية · مشفرة',
    regionFr: 'Balkans · Payant',
    regionEn: 'Balkans · Pay TV',
    regionGroup: 'europe',
    isFree: false,
    satellite: 'Eutelsat 16°E',
    frequency: '11554',
    polarization: 'V',
    symbolRate: '30000',
    fec: '5/6',
  },
  iribVarzesh: {
    id: 'irib-varzesh',
    name: 'IRIB Varzesh HD',
    nameAr: 'IRIB Varzesh (آسيا)',
    regionAr: 'آسيا · مفتوحة',
    regionFr: 'Asie · Gratuit',
    regionEn: 'Asia · FTA',
    regionGroup: 'world',
    isFree: true,
    satellite: 'Badr 26°E',
    frequency: '11881',
    polarization: 'H',
    symbolRate: '27500',
    fec: '3/4',
  },
  superSport: {
    id: 'supersport-af',
    name: 'SuperSport Premier / Football',
    nameAr: 'SuperSport (أفريقيا)',
    regionAr: 'أفريقيا · مشفرة',
    regionFr: 'Afrique · Payant',
    regionEn: 'Africa · Pay TV',
    regionGroup: 'world',
    isFree: false,
    satellite: 'Eutelsat 36°E',
    frequency: '12437',
    polarization: 'H',
    symbolRate: '27500',
    fec: '3/4',
  },
  espnUs: {
    id: 'espn-paramount-us',
    name: 'Paramount+ / ESPN+ / Peacock / NBC',
    nameAr: 'ESPN+ / NBC / Paramount+ (أمريكا)',
    regionAr: 'أمريكا · بث رسمي',
    regionFr: 'USA · Streaming',
    regionEn: 'USA · TV & Streaming',
    regionGroup: 'world',
    isFree: false,
    satellite: 'Streaming / US Cable',
  },
  tycEspn: {
    id: 'tyc-espn-sur',
    name: 'ESPN Sur / TyC Sports',
    nameAr: 'ESPN Sur / TyC Sports',
    regionAr: 'أمريكا الجنوبية',
    regionFr: 'Amérique du Sud',
    regionEn: 'South America',
    regionGroup: 'world',
    isFree: false,
    satellite: 'Intelsat / Streaming',
  },
  appleMls: {
    id: 'apple-mls',
    name: 'Apple TV (MLS Season Pass)',
    nameAr: 'Apple TV (MLS)',
    regionAr: 'عالمي · بث رسمي',
    regionFr: 'Mondial · Streaming',
    regionEn: 'Global · Streaming',
    regionGroup: 'world',
    isFree: false,
    satellite: 'App / Web',
    watchUrl: 'https://tv.apple.com/',
  },
  fifaPlus: {
    id: 'fifa-plus',
    name: 'FIFA+ (Free Official)',
    nameAr: 'FIFA+ (مجاني رسمي)',
    regionAr: 'عالمي · مجاني عبر التطبيق',
    regionFr: 'Mondial · Gratuit',
    regionEn: 'Global · Free',
    regionGroup: 'world',
    isFree: true,
    satellite: 'App / Web',
    watchUrl: 'https://www.plus.fifa.com/',
  },
  cafTv: {
    id: 'caf-tv',
    name: 'CAF TV (Official Free)',
    nameAr: 'CAF TV (مجاني رسمي)',
    regionAr: 'أفريقيا · يوتيوب رسمي',
    regionFr: 'Afrique · YouTube Officiel',
    regionEn: 'Africa · Official YouTube',
    regionGroup: 'world',
    isFree: true,
    satellite: 'YouTube Official',
    watchUrl: 'https://www.youtube.com/@CAF_TV/streams',
  },
};

const LEAGUE_GLOBAL_CHANNELS: Partial<Record<Exclude<LeagueId, 'all'>, MatchBroadcastChannel[]>> = {
  'uefa.champions': [CH.bein14, CH.canalPlusFoot, CH.tntUk, CH.movistar, CH.skyIt, CH.daznEu, CH.trtSpor, CH.iribVarzesh, CH.arenaSport, CH.superSport, CH.espnUs],
  'uefa.europa': [CH.bein59, CH.canalPlusFoot, CH.tntUk, CH.movistar, CH.skyIt, CH.trtSpor, CH.zdfArd, CH.arenaSport, CH.superSport, CH.espnUs],
  'uefa.europa.conf': [CH.bein59, CH.canalPlusFoot, CH.tntUk, CH.movistar, CH.skyIt, CH.trtSpor, CH.arenaSport, CH.espnUs],
  'uefa.super_cup': [CH.bein14, CH.canalPlusFoot, CH.tntUk, CH.movistar, CH.skyIt, CH.trtSpor, CH.zdfArd, CH.iribVarzesh, CH.superSport, CH.espnUs],
  'uefa.nations': [CH.bein14, CH.tf1, CH.zdfArd, CH.itvBbc, CH.canale5, CH.trtSpor, CH.arenaSport, CH.espnUs],
  'eng.1': [CH.bein14, CH.skyUk, CH.tntUk, CH.canalPlusFoot, CH.daznEu, CH.arenaSport, CH.beinTr, CH.superSport, CH.iribVarzesh, CH.espnUs],
  'eng.fa': [CH.bein14, CH.itvBbc, CH.beinFr, CH.daznEu, CH.arenaSport, CH.superSport, CH.espnUs],
  'eng.league_cup': [CH.bein14, CH.skyUk, CH.beinFr, CH.daznEu, CH.arenaSport, CH.superSport, CH.espnUs],
  'esp.1': [CH.bein14, CH.movistar, CH.daznEu, CH.beinFr, CH.skyUk, CH.arenaSport, CH.iribVarzesh, CH.superSport, CH.espnUs],
  'esp.copa_del_rey': [CH.ssc, CH.bein14, CH.lequipe, CH.movistar, CH.daznEu, CH.espnUs],
  'esp.super_cup': [CH.ssc, CH.bein14, CH.lequipe, CH.movistar, CH.iribVarzesh, CH.espnUs],
  'ita.1': [CH.adSports, CH.daznEu, CH.skyIt, CH.canale5, CH.tntUk, CH.arenaSport, CH.superSport, CH.espnUs],
  'ita.coppa_italia': [CH.adSports, CH.canale5, CH.lequipe, CH.daznEu, CH.espnUs],
  'ita.super_cup': [CH.adSports, CH.ssc, CH.canale5, CH.lequipe, CH.iribVarzesh, CH.espnUs],
  'ger.1': [CH.bein59, CH.skyDe, CH.daznEu, CH.beinFr, CH.zdfArd, CH.skyUk, CH.arenaSport, CH.espnUs],
  'ger.dfb_pokal': [CH.dubaiSports, CH.zdfArd, CH.skyDe, CH.lequipe, CH.espnUs],
  'fra.1': [CH.bein14, CH.daznEu, CH.beinFr, CH.canalPlusFoot, CH.arenaSport, CH.espnUs],
  'fra.coupe_de_france': [CH.bein14, CH.lequipe, CH.tf1, CH.beinFr, CH.espnUs],
  'por.1': [CH.ssc, CH.sportTvPt, CH.beinFr, CH.arenaSport, CH.espnUs],
  'ned.1': [CH.ziggoNl, CH.bein14, CH.daznEu, CH.espnUs],
  'tur.1': [CH.beinTr, CH.trtSpor, CH.bein59, CH.espnUs],
  'bel.1': [CH.daznEu, CH.espnUs, CH.bein59],
  'sau.1': [CH.ssc, CH.canalPlusFoot, CH.daznEu, CH.sportTvPt, CH.iribVarzesh, CH.espnUs],
  'afc.champions': [CH.ssc, CH.alkass, CH.adSports, CH.bein59, CH.iribVarzesh, CH.espnUs],
  'caf.champions': [CH.bein59, CH.entv1, CH.cafTv, CH.superSport, CH.arryadia],
  'caf.confed': [CH.bein59, CH.entv1, CH.cafTv, CH.superSport, CH.arryadia],
  'caf.nations': [CH.beinMax, CH.entv1, CH.arryadia, CH.cafTv, CH.beinFr, CH.superSport, CH.zdfArd],
  'fifa.world': [CH.beinMax, CH.entv1, CH.tf1, CH.itvBbc, CH.zdfArd, CH.canale5, CH.trtSpor, CH.fifaPlus, CH.superSport, CH.espnUs],
  'fifa.cwc': [CH.daznEu, CH.bein14, CH.ssc, CH.tf1, CH.fifaPlus, CH.iribVarzesh, CH.superSport, CH.espnUs],
  'fifa.friendly': [CH.entv1, CH.bein14, CH.tf1, CH.zdfArd, CH.itvBbc, CH.trtSpor, CH.fifaPlus],
  'conmebol.libertadores': [CH.bein59, CH.tycEspn, CH.sportTvPt, CH.superSport, CH.espnUs],
  'concacaf.champions': [CH.espnUs, CH.bein59, CH.tycEspn],
  'bra.1': [CH.ssc, CH.tycEspn, CH.sportTvPt, CH.daznEu, CH.espnUs],
  'arg.1': [CH.tycEspn, CH.bein59, CH.daznEu, CH.espnUs],
  'usa.1': [CH.appleMls, CH.dubaiSports, CH.espnUs],
  'algeria.nt': [CH.entv1, CH.entv6, CH.beinMax, CH.arryadia, CH.cafTv, CH.beinFr],
  'dz.1': [CH.entv6, CH.entv1],
  'dz.2': [CH.entv6, CH.entv1],
  'egy.1': [CH.ontime, CH.dubaiSports, CH.alkass],
  'tun.1': [CH.wataniya1, CH.alkass],
  'mar.1': [CH.arryadia, CH.dubaiSports, CH.alkass],
  'qat.1': [CH.alkass, CH.bein14],
  'world.other': [CH.bein14, CH.daznEu, CH.alkass, CH.dubaiSports, CH.trtSpor, CH.fifaPlus, CH.espnUs],
};

export function getMatchGlobalChannels(match: MatchItem): MatchBroadcastChannel[] {
  const list = LEAGUE_GLOBAL_CHANNELS[match.leagueId] || LEAGUE_GLOBAL_CHANNELS['world.other'] || [];
  return list;
}
