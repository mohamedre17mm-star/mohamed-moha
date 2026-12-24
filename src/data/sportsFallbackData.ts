import type {
  CoachInfo,
  CommentaryItem,
  HeadToHeadMeeting,
  HeadToHeadSummary,
  LeagueId,
  LineupPlayer,
  MatchDetailResponse,
  MatchEvent,
  MatchItem,
  MatchStat,
  MatchStatus,
  NewsArticle,
  PlayerMatchStats,
  StandingRow,
  TopScorerRow,
} from '../types/sports.ts';

export const TEAM_ARABIC_MAP: Record<string, string> = {
  'MC Alger': 'مولودية الجزائر',
  'CR Belouizdad': 'شباب بلوزداد',
  'USM Alger': 'اتحاد العاصمة',
  'JS Kabylie': 'شبيبة القبائل',
  'ES Sétif': 'وفاق سطيف',
  'ES Setif': 'وفاق سطيف',
  'CS Constantine': 'شباب قسنطينة',
  'MC Oran': 'مولودية وهران',
  'JS Saoura': 'شبيبة الساورة',
  'Paradou AC': 'نادي بارادو',
  'USM Khenchela': 'اتحاد خنشلة',
  'ASO Chlef': 'أولمبي الشلف',
  'MC El Bayadh': 'مولودية البيض',
  'NC Magra': 'نجم مقرة',
  'US Biskra': 'اتحاد بسكرة',
  'Olympique Akbou': 'أولمبي أقبو',
  'ES Mostaganem': 'ترجي مستغانم',
  'MB Rouissat': 'مستقبل بلدية الرويسات',
  'JS El Biar': 'شبيبة الأبيار',
  'ES Ben Aknoun': 'نجم بن عكنون',
  'Ben Aknoun': 'نجم بن عكنون',
  'CR Témouchent': 'شباب تموشنت',
  'CR Temouchent': 'شباب تموشنت',
  'Js El Biar': 'شبيبة الأبيار',
  'NA Hussein Dey': 'نصر حسين داي',
  'RC Kouba': 'رائد القبة',
  'USM El Harrach': 'اتحاد الحراش',
  'Raja Casablanca': 'الرجاء الرياضي',
  'Wydad Casablanca': 'الوداد الرياضي',
  'FAR Rabat': 'الجيش الملكي',
  'FUS Rabat': 'الفتح الرباطي',
  'MAS Fes': 'المغرب الفاسي',
  'COD Meknes': 'النادي المكناسي',
  'MAT Tetouan': 'المغرب التطواني',
  'Esperance': 'الترجي التونسي',
  'CS Sfaxien': 'النادي الصفاقسي',
  'CA Bizertin': 'النادي البنزرتي',
  'Stade Tunisien': 'الملعب التونسي',
  'Olympique de Beja': 'الأولمبي الباجي',
  'Club Africain': 'النادي الإفريقي',
  'Etoile du Sahel': 'النجم الساحلي',
  'Ben Guerdane': 'اتحاد بن قردان',
  'Pyramids FC': 'بيراميدز',
  'Al-Ittihad Alexandria': 'الاتحاد السكندري',
  'Ceramica Cleopatra': 'سيراميكا كليوباترا',
  'Petrojet': 'بتروجيت',
  'Modern Sport FC': 'مودرن سبورت',
  'Ismaily SC': 'الإسماعيلي',
  Algeria: 'الجزائر',
  Morocco: 'المغرب',
  Tunisia: 'تونس',
  Egypt: 'مصر',
  Senegal: 'السنغال',
  Nigeria: 'نيجيريا',
  'Ivory Coast': 'كوت ديفوار',
  'Real Madrid': 'ريال مدريد',
  Barcelona: 'برشلونة',
  'Atlético Madrid': 'أتلتيكو مدريد',
  'Atletico Madrid': 'أتلتيكو مدريد',
  'Manchester City': 'مانشستر سيتي',
  Arsenal: 'أرسنال',
  Liverpool: 'ليفربول',
  Chelsea: 'تشيلسي',
  'Manchester United': 'مانشستر يونايتد',
  'Wolverhampton Wanderers': 'وولفرهامبتون',
  Wolves: 'وولفرهامبتون',
  'West Ham United': 'وست هام',
  'Paris Saint-Germain': 'باريس سان جيرمان',
  Marseille: 'أولمبيك مارسيليا',
  'Olympique Marseille': 'أولمبيك مارسيليا',
  Lyon: 'أولمبيك ليون',
  'Olympique Lyonnais': 'أولمبيك ليون',
  Nice: 'نيس',
  'OGC Nice': 'نيس',
  Lille: 'ليل',
  Monaco: 'موناكو',
  Rennes: 'رين',
  'AC Milan': 'ميلان',
  'Inter Milan': 'إنتر ميلان',
  Internazionale: 'إنتر ميلان',
  Juventus: 'يوفنتوس',
  Napoli: 'نابولي',
  Roma: 'روما',
  'Bayern Munich': 'بايرن ميونخ',
  'Borussia Dortmund': 'بوروسيا دورتموند',
  'Bayer Leverkusen': 'باير ليفركوزن',
  'VfL Wolfsburg': 'فولفسبورغ',
  'Eintracht Frankfurt': 'آينتراخت فرانكفورت',
  'Al Ahly': 'الأهلي المصري',
  'Esperance Tunis': 'الترجي التونسي',
  'Mamelodi Sundowns': 'صن داونز',
  'Orlando Pirates': 'أورلاندو بايرتس',
  'TP Mazembe': 'تي بي مازيمبي',
  Tottenham: 'توتنهام',
  'Tottenham Hotspur': 'توتنهام',
  'Aston Villa': 'أستون فيلا',
  Newcastle: 'نيوكاسل يونايتد',
  'Newcastle United': 'نيوكاسل يونايتد',
  Brighton: 'برايتون',
  Sevilla: 'إشبيلية',
  Valencia: 'فالنسيا',
  Villarreal: 'فياريال',
  'Athletic Club': 'أتلتيك بيلباو',
  'Real Sociedad': 'ريال سوسيداد',
  'Real Betis': 'ريال بيتيس',
  Lazio: 'لاتسيو',
  Atalanta: 'أتالانتا',
  Fiorentina: 'فيورنتينا',
  'RB Leipzig': 'لايبزيغ',
  'VfB Stuttgart': 'شتوتغارت',
  Benfica: 'بنفيكا',
  Porto: 'بورتو',
  'FC Porto': 'بورتو',
  'Sporting CP': 'سبورتينغ لشبونة',
  Ajax: 'أياكس',
  PSV: 'آيندهوفن',
  Feyenoord: 'فاينورد',
  Galatasaray: 'غلطة سراي',
  Fenerbahce: 'فنربخشة',
  'Fenerbahçe': 'فنربخشة',
  Besiktas: 'بشكتاش',
  'Al Hilal': 'الهلال السعودي',
  'Al Nassr': 'النصر السعودي',
  'Al Ittihad': 'الاتحاد السعودي',
  'Al Ahli': 'الأهلي السعودي',
  'Inter Miami': 'إنتر ميامي',
  Flamengo: 'فلامنغو',
  Palmeiras: 'بالميراس',
  'River Plate': 'ريفر بليت',
  'Boca Juniors': 'بوكا جونيورز',
  Zamalek: 'الزمالك',
  Pyramids: 'بيراميدز',
};

export function toArabicTeam(name: string): string {
  if (TEAM_ARABIC_MAP[name]) return TEAM_ARABIC_MAP[name];
  for (const [key, val] of Object.entries(TEAM_ARABIC_MAP)) {
    if (name.toLowerCase().includes(key.toLowerCase())) return val;
  }
  return name;
}

export const LEAGUE_META: Record<
  Exclude<LeagueId, 'all'>,
  { name: string; nameAr: string; nameFr: string; country: string; espnSlug?: string; priority: number }
> = {
  'uefa.champions': {
    name: 'UEFA Champions League',
    nameAr: 'دوري أبطال أوروبا',
    nameFr: 'UEFA Champions League',
    country: 'Europe',
    espnSlug: 'uefa.champions',
    priority: 1,
  },
  'eng.1': {
    name: 'Premier League',
    nameAr: 'الدوري الإنجليزي الممتاز',
    nameFr: 'Premier League',
    country: 'England',
    espnSlug: 'eng.1',
    priority: 2,
  },
  'esp.1': {
    name: 'La Liga',
    nameAr: 'الدوري الإسباني',
    nameFr: 'La Liga',
    country: 'Spain',
    espnSlug: 'esp.1',
    priority: 3,
  },
  'ita.1': {
    name: 'Serie A',
    nameAr: 'الدوري الإيطالي',
    nameFr: 'Serie A',
    country: 'Italy',
    espnSlug: 'ita.1',
    priority: 4,
  },
  'ger.1': {
    name: 'Bundesliga',
    nameAr: 'الدوري الألماني',
    nameFr: 'Bundesliga',
    country: 'Germany',
    espnSlug: 'ger.1',
    priority: 5,
  },
  'fra.1': {
    name: 'Ligue 1',
    nameAr: 'الدوري الفرنسي',
    nameFr: 'Ligue 1 McDonald’s',
    country: 'France',
    espnSlug: 'fra.1',
    priority: 6,
  },
  'uefa.europa': {
    name: 'UEFA Europa League',
    nameAr: 'الدوري الأوروبي',
    nameFr: 'UEFA Europa League',
    country: 'Europe',
    espnSlug: 'uefa.europa',
    priority: 7,
  },
  'uefa.europa.conf': {
    name: 'UEFA Conference League',
    nameAr: 'دوري المؤتمر الأوروبي',
    nameFr: 'UEFA Conference League',
    country: 'Europe',
    espnSlug: 'uefa.europa.conf',
    priority: 8,
  },
  'eng.fa': {
    name: 'FA Cup',
    nameAr: 'كأس الاتحاد الإنجليزي',
    nameFr: 'FA Cup',
    country: 'England',
    espnSlug: 'eng.fa',
    priority: 9,
  },
  'eng.league_cup': {
    name: 'EFL Cup',
    nameAr: 'كأس الرابطة الإنجليزية',
    nameFr: 'EFL Cup',
    country: 'England',
    espnSlug: 'eng.league_cup',
    priority: 10,
  },
  'esp.copa_del_rey': {
    name: 'Copa del Rey',
    nameAr: 'كأس ملك إسبانيا',
    nameFr: 'Copa del Rey',
    country: 'Spain',
    espnSlug: 'esp.copa_del_rey',
    priority: 11,
  },
  'ita.coppa_italia': {
    name: 'Coppa Italia',
    nameAr: 'كأس إيطاليا',
    nameFr: 'Coppa Italia',
    country: 'Italy',
    espnSlug: 'ita.coppa_italia',
    priority: 12,
  },
  'ger.dfb_pokal': {
    name: 'DFB-Pokal',
    nameAr: 'كأس ألمانيا',
    nameFr: 'DFB-Pokal',
    country: 'Germany',
    espnSlug: 'ger.dfb_pokal',
    priority: 13,
  },
  'por.1': {
    name: 'Primeira Liga',
    nameAr: 'الدوري البرتغالي',
    nameFr: 'Liga Portugal',
    country: 'Portugal',
    espnSlug: 'por.1',
    priority: 14,
  },
  'ned.1': {
    name: 'Eredivisie',
    nameAr: 'الدوري الهولندي',
    nameFr: 'Eredivisie',
    country: 'Netherlands',
    espnSlug: 'ned.1',
    priority: 15,
  },
  'tur.1': {
    name: 'Süper Lig',
    nameAr: 'الدوري التركي الممتاز',
    nameFr: 'Süper Lig',
    country: 'Turkey',
    espnSlug: 'tur.1',
    priority: 16,
  },
  'bel.1': {
    name: 'Belgian Pro League',
    nameAr: 'الدوري البلجيكي',
    nameFr: 'Jupiler Pro League',
    country: 'Belgium',
    espnSlug: 'bel.1',
    priority: 17,
  },
  'sau.1': {
    name: 'Saudi Pro League',
    nameAr: 'دوري روشن السعودي',
    nameFr: 'Saudi Pro League',
    country: 'Saudi Arabia',
    espnSlug: 'ksa.1',
    priority: 18,
  },
  'bra.1': {
    name: 'Brasileirão',
    nameAr: 'الدوري البرازيلي',
    nameFr: 'Brasileirão',
    country: 'Brazil',
    espnSlug: 'bra.1',
    priority: 19,
  },
  'arg.1': {
    name: 'Liga Profesional Argentina',
    nameAr: 'الدوري الأرجنتيني',
    nameFr: 'Liga Argentina',
    country: 'Argentina',
    espnSlug: 'arg.1',
    priority: 20,
  },
  'usa.1': {
    name: 'MLS',
    nameAr: 'الدوري الأمريكي MLS',
    nameFr: 'MLS',
    country: 'USA',
    espnSlug: 'usa.1',
    priority: 21,
  },
  'caf.champions': {
    name: 'CAF Champions League',
    nameAr: 'دوري أبطال أفريقيا',
    nameFr: 'Ligue des Champions CAF',
    country: 'Africa',
    espnSlug: 'caf.champions',
    priority: 11,
  },
  'caf.confed': {
    name: 'CAF Confederation Cup',
    nameAr: 'كأس الاتحاد الأفريقي (الكونفدرالية)',
    nameFr: 'Coupe de la Confédération CAF',
    country: 'Africa',
    espnSlug: 'caf.confed',
    priority: 22,
  },
  'caf.nations': {
    name: 'Africa Cup of Nations',
    nameAr: 'كأس أمم أفريقيا',
    nameFr: 'Coupe d’Afrique des Nations',
    country: 'Africa',
    espnSlug: 'caf.nations',
    priority: 8,
  },
  'fifa.world': {
    name: 'World Cup & Qualifiers',
    nameAr: 'كأس العالم والتصفيات',
    nameFr: 'Coupe du Monde',
    country: 'World',
    espnSlug: 'fifa.world',
    priority: 1,
  },
  'algeria.nt': {
    name: 'Algeria National Team',
    nameAr: 'المنتخب الوطني الجزائري',
    nameFr: 'Équipe d’Algérie',
    country: 'Algeria',
    priority: 9,
  },
  'dz.1': {
    name: 'Ligue 1 Mobilis',
    nameAr: 'الرابطة المحترفة الأولى موبيليس',
    nameFr: 'Ligue 1 Mobilis',
    country: 'Algeria',
    priority: 21,
  },
  'dz.2': {
    name: 'Ligue 2 Algeria',
    nameAr: 'الرابطة الثانية الجزائرية',
    nameFr: 'Ligue 2 Algérie',
    country: 'Algeria',
    priority: 90,
  },
  'egy.1': {
    name: 'Egyptian Premier League',
    nameAr: 'الدوري المصري الممتاز',
    nameFr: 'Premier League Égypte',
    country: 'Egypt',
    espnSlug: 'egy.1',
    priority: 28,
  },
  'tun.1': {
    name: 'Tunisian Ligue 1',
    nameAr: 'الرابطة التونسية المحترفة',
    nameFr: 'Ligue 1 Tunisie',
    country: 'Tunisia',
    priority: 29,
  },
  'mar.1': {
    name: 'Botola Pro Morocco',
    nameAr: 'البطولة المغربية الاحترافية',
    nameFr: 'Botola Pro Maroc',
    country: 'Morocco',
    priority: 30,
  },
  'qat.1': {
    name: 'Qatar Stars League',
    nameAr: 'دوري نجوم قطر',
    nameFr: 'Qatar Stars League',
    country: 'Qatar',
    priority: 31,
  },
  'esp.super_cup': {
    name: 'Supercopa de España',
    nameAr: 'كأس السوبر الإسباني',
    nameFr: 'Supercoupe d’Espagne',
    country: 'Spain',
    espnSlug: 'esp.super_cup',
    priority: 9,
  },
  'ita.super_cup': {
    name: 'Supercoppa Italiana',
    nameAr: 'كأس السوبر الإيطالي',
    nameFr: 'Supercoupe d’Italie',
    country: 'Italy',
    espnSlug: 'ita.super_cup',
    priority: 10,
  },
  'uefa.super_cup': {
    name: 'UEFA Super Cup',
    nameAr: 'كأس السوبر الأوروبي',
    nameFr: 'Supercoupe de l’UEFA',
    country: 'Europe',
    espnSlug: 'uefa.super_cup',
    priority: 4,
  },
  'uefa.nations': {
    name: 'UEFA Nations League',
    nameAr: 'دوري الأمم الأوروبية',
    nameFr: 'Ligue des Nations UEFA',
    country: 'Europe',
    espnSlug: 'uefa.nations',
    priority: 6,
  },
  'fra.coupe_de_france': {
    name: 'Coupe de France',
    nameAr: 'كأس فرنسا',
    nameFr: 'Coupe de France',
    country: 'France',
    espnSlug: 'fra.coupe_de_france',
    priority: 13,
  },
  'afc.champions': {
    name: 'AFC Champions League Elite',
    nameAr: 'دوري أبطال آسيا للنخبة',
    nameFr: 'Ligue des Champions AFC',
    country: 'Asia',
    espnSlug: 'afc.champions',
    priority: 12,
  },
  'conmebol.libertadores': {
    name: 'Copa Libertadores',
    nameAr: 'كوبا ليبرتادوريس',
    nameFr: 'Copa Libertadores',
    country: 'South America',
    espnSlug: 'conmebol.libertadores',
    priority: 12,
  },
  'concacaf.champions': {
    name: 'CONCACAF Champions Cup',
    nameAr: 'دوري أبطال الكونكاكاف',
    nameFr: 'Coupe des Champions CONCACAF',
    country: 'North America',
    espnSlug: 'concacaf.champions',
    priority: 19,
  },
  'fifa.cwc': {
    name: 'FIFA Club World Cup',
    nameAr: 'كأس العالم للأندية',
    nameFr: 'Coupe du Monde des Clubs',
    country: 'World',
    espnSlug: 'fifa.cwc',
    priority: 2,
  },
  'fifa.friendly': {
    name: 'International Friendlies',
    nameAr: 'مباريات دولية ودية',
    nameFr: 'Matchs amicaux internationaux',
    country: 'World',
    espnSlug: 'fifa.friendly',
    priority: 23,
  },
  'world.other': {
    name: 'World Football',
    nameAr: 'مباريات العالم',
    nameFr: 'Football Mondial',
    country: 'World',
    priority: 40,
  },
};

export function getLeaguePriority(leagueId: Exclude<LeagueId, 'all'>): number {
  return LEAGUE_META[leagueId]?.priority ?? 99;
}

export const ESPN_LEAGUE_IDS: Array<Exclude<LeagueId, 'all'>> = [
  'uefa.champions',
  'eng.1',
  'esp.1',
  'ita.1',
  'ger.1',
  'fra.1',
  'uefa.europa',
  'uefa.europa.conf',
  'eng.fa',
  'eng.league_cup',
  'esp.copa_del_rey',
  'ita.coppa_italia',
  'ger.dfb_pokal',
  'por.1',
  'ned.1',
  'tur.1',
  'bel.1',
  'sau.1',
  'bra.1',
  'arg.1',
  'usa.1',
  'caf.champions',
  'caf.confed',
  'caf.nations',
  'fifa.world',
  'fifa.cwc',
  'uefa.super_cup',
  'uefa.nations',
  'esp.super_cup',
  'ita.super_cup',
  'fra.coupe_de_france',
  'afc.champions',
  'conmebol.libertadores',
  'concacaf.champions',
  'fifa.friendly',
  'egy.1',
];

export function formatTimeHHMM(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Africa/Algiers',
    });
  } catch {
    return '20:00';
  }
}

export interface EspnScoreboardEvent {
  id: string;
  date: string;
  season?: { slug?: string; year?: number };
  status?: {
    displayClock?: string;
    type?: {
      state?: 'pre' | 'in' | 'post';
      shortDetail?: string;
      completed?: boolean;
    };
  };
  competitions?: Array<{
    venue?: { fullName?: string; address?: { city?: string } };
    notes?: Array<{ headline?: string }>;
    competitors?: Array<{
      id?: string;
      homeAway?: 'home' | 'away';
      winner?: boolean;
      score?: string;
      team?: {
        id?: string;
        displayName?: string;
        shortDisplayName?: string;
        abbreviation?: string;
        logo?: string;
      };
    }>;
    details?: Array<{
      clock?: { displayValue?: string };
      type?: { text?: string };
      team?: { id?: string };
      athletesInvolved?: Array<{ displayName?: string }>;
      scoringPlay?: boolean;
      yellowCard?: boolean;
      redCard?: boolean;
    }>;
  }>;
}

export function formatWorldSlugLabel(slug?: string): { en: string; ar: string } {
  if (!slug) return { en: 'World Football', ar: 'مباريات العالم' };
  const cleaned = slug
    .replace(/^\d{4}(?:-\d{2,4})?-/, '')
    .replace(/-+/g, ' ')
    .trim();
  if (!cleaned) return { en: 'World Football', ar: 'مباريات العالم' };
  const en = cleaned.replace(/\b\w/g, (c) => c.toUpperCase());
  const lower = cleaned.toLowerCase();
  if (lower.includes('club friendly')) return { en, ar: 'مباريات ودية للأندية' };
  if (lower.includes('friendly')) return { en, ar: 'مباريات دولية ودية' };
  if (lower.includes('super cup') || lower.includes('supercopa') || lower.includes('supercoppa')) {
    return { en, ar: en };
  }
  if (lower.includes('grand final') || lower.includes('apertura')) {
    return { en, ar: 'نهائيات أمريكا اللاتينية' };
  }
  return { en, ar: en };
}

export function parseEspnEvents(
  leagueId: Exclude<LeagueId, 'all'>,
  events: EspnScoreboardEvent[]
): MatchItem[] {
  const meta = LEAGUE_META[leagueId];
  return events.map((ev): MatchItem => {
    const comp = ev.competitions?.[0];
    const competitors = comp?.competitors || [];
    const homeComp = competitors.find((c) => c.homeAway === 'home') || competitors[0];
    const awayComp = competitors.find((c) => c.homeAway === 'away') || competitors[1];

    const state = ev.status?.type?.state;
    const completed = Boolean(ev.status?.type?.completed);
    const shortDetail = (ev.status?.type?.shortDetail || '').toUpperCase();
    let status: MatchStatus = 'scheduled';
    if (
      state === 'post' ||
      completed ||
      shortDetail === 'FT' ||
      shortDetail === 'AET' ||
      shortDetail === 'PEN' ||
      shortDetail.includes('FULL') ||
      shortDetail.includes('FINAL')
    ) {
      status = 'finished';
    } else if (
      shortDetail.includes('POSTP') ||
      shortDetail.includes('PPD') ||
      shortDetail.includes('CANCEL')
    ) {
      status = 'postponed';
    } else if (state === 'in') {
      status = 'live';
    }

    const homeScore =
      status === 'scheduled' || status === 'postponed'
        ? null
        : Number.parseInt(homeComp?.score ?? '0', 10) || 0;
    const awayScore =
      status === 'scheduled' || status === 'postponed'
        ? null
        : Number.parseInt(awayComp?.score ?? '0', 10) || 0;

    const homeName = homeComp?.team?.displayName || 'Home';
    const awayName = awayComp?.team?.displayName || 'Away';

    const matchEvents: MatchEvent[] = (comp?.details || []).map((d, idx) => {
      const teamSide: 'home' | 'away' =
        d.team?.id && d.team.id === homeComp?.team?.id ? 'home' : 'away';
      let type: MatchEvent['type'] = 'goal';
      if (d.redCard) type = 'red';
      else if (d.yellowCard) type = 'yellow';
      return {
        id: `${ev.id}-evt-${idx}`,
        minute: d.clock?.displayValue || '0',
        type,
        teamSide,
        playerName: d.athletesInvolved?.[0]?.displayName || 'Player',
        detail: d.type?.text,
      };
    });

    const minuteDisplay =
      status === 'live'
        ? ev.status?.displayClock || ev.status?.type?.shortDetail || 'LIVE'
        : status === 'finished'
        ? 'FT'
        : status === 'postponed'
        ? 'PPD'
        : formatTimeHHMM(ev.date);

    return {
      id: `${leagueId}:${ev.id}`,
      leagueId,
      leagueName: meta.name,
      leagueNameAr: meta.nameAr,
      leagueNameFr: meta.nameFr,
      country: meta.country,
      status,
      minuteDisplay,
      kickoffIso: ev.date,
      kickoffTime: formatTimeHHMM(ev.date),
      venue: comp?.venue?.fullName || meta.country,
      home: {
        id: homeComp?.team?.id || `${ev.id}-h`,
        name: homeName,
        nameAr: toArabicTeam(homeName),
        shortName: homeComp?.team?.abbreviation || homeName.slice(0, 3).toUpperCase(),
        logo:
          homeComp?.team?.logo ||
          (homeComp?.team?.id
            ? `https://a.espncdn.com/i/teamlogos/soccer/500/${homeComp.team.id}.png`
            : undefined),
        score: homeScore,
        winner: homeComp?.winner,
      },
      away: {
        id: awayComp?.team?.id || `${ev.id}-a`,
        name: awayName,
        nameAr: toArabicTeam(awayName),
        shortName: awayComp?.team?.abbreviation || awayName.slice(0, 3).toUpperCase(),
        logo:
          awayComp?.team?.logo ||
          (awayComp?.team?.id
            ? `https://a.espncdn.com/i/teamlogos/soccer/500/${awayComp.team.id}.png`
            : undefined),
        score: awayScore,
        winner: awayComp?.winner,
      },
      events: matchEvents,
      stats: [],
      source: 'live',
    };
  });
}

export function buildLigue1StandingsData(): StandingRow[] {
  const clubs: Array<
    [string, string, number, number, number, number, number, number, number, ('W' | 'D' | 'L')[]]
  > = [
    ['JS Kabylie', 'JSK', 12, 7, 3, 2, 17, 5, 24, ['W', 'W', 'D', 'W', 'W']],
    ['Olympique Akbou', 'OA', 11, 6, 3, 2, 13, 6, 21, ['W', 'D', 'W', 'W', 'D']],
    ['USM Alger', 'USMA', 11, 6, 3, 2, 15, 9, 21, ['W', 'W', 'D', 'W', 'L']],
    ['CR Belouizdad', 'CRB', 9, 6, 2, 1, 13, 8, 20, ['W', 'W', 'W', 'D', 'W']],
    ['MC Alger', 'MCA', 11, 5, 4, 2, 11, 5, 19, ['D', 'W', 'D', 'W', 'W']],
    ['MB Rouissat', 'MBR', 12, 5, 4, 3, 10, 8, 19, ['W', 'D', 'L', 'W', 'D']],
    ['MC Oran', 'MCO', 11, 5, 3, 3, 8, 6, 18, ['W', 'L', 'W', 'D', 'W']],
    ['JS El Biar', 'JSEB', 12, 4, 4, 4, 15, 12, 16, ['L', 'W', 'D', 'W', 'L']],
    ['ES Sétif', 'ESS', 12, 2, 7, 3, 13, 11, 13, ['D', 'D', 'W', 'D', 'L']],
    ['CS Constantine', 'CSC', 11, 4, 1, 6, 14, 18, 13, ['L', 'W', 'L', 'W', 'L']],
    ['ES Ben Aknoun', 'ESBA', 13, 2, 6, 5, 9, 14, 12, ['D', 'L', 'D', 'W', 'D']],
    ['CR Témouchent', 'CRT', 11, 2, 5, 4, 7, 12, 11, ['L', 'D', 'W', 'D', 'L']],
    ['JS Saoura', 'JSS', 11, 2, 4, 5, 4, 11, 10, ['L', 'D', 'L', 'W', 'D']],
    ['ASO Chlef', 'ASO', 13, 1, 6, 6, 11, 18, 9, ['D', 'L', 'D', 'L', 'W']],
    ['USM Khenchela', 'USMK', 12, 1, 6, 5, 6, 13, 9, ['L', 'D', 'D', 'L', 'D']],
    ['US Biskra', 'USB', 12, 0, 7, 5, 5, 15, 7, ['D', 'L', 'D', 'D', 'L']],
  ];

  return clubs.map(([name, short, p, w, d, l, gf, ga, pts, form], idx) => ({
    rank: idx + 1,
    teamId: short.toLowerCase(),
    teamName: name,
    teamNameAr: toArabicTeam(name),
    shortName: short,
    logo: short === 'OA' ? '/crests/oa.svg' : `/crests/${short.toLowerCase()}.png`,
    played: p,
    won: w,
    drawn: d,
    lost: l,
    goalsFor: gf,
    goalsAgainst: ga,
    goalDiff: gf - ga,
    points: pts,
    form,
    zone: idx < 2 ? 'champions' : idx === 2 ? 'continental' : idx >= 13 ? 'relegation' : 'none',
  }));
}

export interface EspnStandingEntry {
  team?: {
    id?: string;
    displayName?: string;
    abbreviation?: string;
    logos?: Array<{ href?: string }>;
  };
  stats?: Array<{ name?: string; value?: number }>;
}

export function parseEspnStandings(entries: EspnStandingEntry[]): StandingRow[] {
  return entries.map((entry, idx): StandingRow => {
    const getStat = (name: string) =>
      entry.stats?.find((s) => s.name === name)?.value ?? 0;
    const name = entry.team?.displayName || `Team ${idx + 1}`;
    return {
      rank: idx + 1,
      teamId: entry.team?.id || `t-${idx}`,
      teamName: name,
      teamNameAr: toArabicTeam(name),
      shortName: entry.team?.abbreviation || name.slice(0, 3).toUpperCase(),
      logo:
        entry.team?.logos?.[0]?.href ||
        (entry.team?.id
          ? `https://a.espncdn.com/i/teamlogos/soccer/500/${entry.team.id}.png`
          : undefined),
      played: getStat('gamesPlayed'),
      won: getStat('wins'),
      drawn: getStat('ties'),
      lost: getStat('losses'),
      goalsFor: getStat('pointsFor'),
      goalsAgainst: getStat('pointsAgainst'),
      goalDiff: getStat('pointDifferential'),
      points: getStat('points'),
      form: [],
      zone:
        idx < 4
          ? 'champions'
          : idx === 4
          ? 'continental'
          : idx >= entries.length - 3
          ? 'relegation'
          : 'none',
    };
  });
}

export function computeH2HSummaryData(
  homeName: string,
  awayName: string,
  meetings: HeadToHeadMeeting[],
  source: 'live' | 'archive'
): HeadToHeadSummary {
  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  let homeGoals = 0;
  let awayGoals = 0;
  let cleanSheetsHome = 0;
  let cleanSheetsAway = 0;
  let bothScoredCount = 0;
  let over25Count = 0;
  let maxMargin = 0;
  let biggestWin: HeadToHeadSummary['biggestWin'];
  const recentTrend: Array<'home' | 'draw' | 'away'> = [];

  const hLower = homeName.toLowerCase();

  for (const m of meetings) {
    const homeIsFirst = m.homeTeam.toLowerCase() === hLower;
    const hGoals = homeIsFirst ? m.homeScore : m.awayScore;
    const aGoals = homeIsFirst ? m.awayScore : m.homeScore;

    homeGoals += hGoals;
    awayGoals += aGoals;

    if (hGoals > 0 && aGoals > 0) bothScoredCount += 1;
    if (hGoals + aGoals > 2) over25Count += 1;

    if (hGoals > aGoals) {
      homeWins += 1;
      if (recentTrend.length < 5) recentTrend.push('home');
      const margin = hGoals - aGoals;
      if (margin > maxMargin) {
        maxMargin = margin;
        biggestWin = {
          score: `${m.homeScore} - ${m.awayScore}`,
          date: m.date,
          winnerTeam: homeIsFirst ? m.homeTeam : m.awayTeam,
          winnerTeamAr: homeIsFirst ? m.homeTeamAr : m.awayTeamAr,
          winnerSide: 'home',
        };
      }
    } else if (aGoals > hGoals) {
      awayWins += 1;
      if (recentTrend.length < 5) recentTrend.push('away');
      const margin = aGoals - hGoals;
      if (margin > maxMargin) {
        maxMargin = margin;
        biggestWin = {
          score: `${m.homeScore} - ${m.awayScore}`,
          date: m.date,
          winnerTeam: homeIsFirst ? m.awayTeam : m.homeTeam,
          winnerTeamAr: homeIsFirst ? m.awayTeamAr : m.homeTeamAr,
          winnerSide: 'away',
        };
      }
    } else {
      draws += 1;
      if (recentTrend.length < 5) recentTrend.push('draw');
    }

    if (aGoals === 0) cleanSheetsHome += 1;
    if (hGoals === 0) cleanSheetsAway += 1;
  }

  const totalMeetings = meetings.length;
  const denom = totalMeetings || 1;
  const avgGoalsPerMatch =
    totalMeetings > 0 ? ((homeGoals + awayGoals) / totalMeetings).toFixed(1) : '0.0';

  return {
    totalMeetings,
    homeWins,
    draws,
    awayWins,
    homeGoals,
    awayGoals,
    avgGoalsPerMatch,
    avgHomeGoals: totalMeetings > 0 ? (homeGoals / denom).toFixed(1) : '0.0',
    avgAwayGoals: totalMeetings > 0 ? (awayGoals / denom).toFixed(1) : '0.0',
    cleanSheetsHome,
    cleanSheetsAway,
    bothScoredPct: totalMeetings > 0 ? Math.round((bothScoredCount / denom) * 100) : 0,
    over25Pct: totalMeetings > 0 ? Math.round((over25Count / denom) * 100) : 0,
    biggestWin,
    recentTrend,
    meetings,
    source,
  };
}

export function getCuratedH2HArchiveData(home: string, away: string): HeadToHeadMeeting[] {
  const pair = [home.toLowerCase(), away.toLowerCase()].sort().join('::');
  const archives: Record<
    string,
    Array<[string, string, string, string, string, number, number, string]>
  > = {
    'cr belouizdad::mc alger': [
      ['2026-04-12', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'CR Belouizdad', 'MC Alger', 1, 2, 'Stade 5 Juillet 1962'],
      ['2025-11-20', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'MC Alger', 'CR Belouizdad', 1, 1, 'Stade Ali La Pointe'],
      ['2025-05-03', 'Algerian Cup', 'كأس الجزائر', 'MC Alger', 'CR Belouizdad', 0, 1, 'Stade 5 Juillet 1962'],
      ['2025-01-08', 'Super Cup', 'الكأس الممتازة', 'MC Alger', 'CR Belouizdad', 2, 2, 'Stade Nelson Mandela'],
      ['2024-09-22', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'CR Belouizdad', 'MC Alger', 0, 2, 'Stade 5 Juillet 1962'],
      ['2024-03-10', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'MC Alger', 'CR Belouizdad', 0, 0, 'Stade 5 Juillet 1962'],
    ],
    'mc alger::usm alger': [
      ['2026-02-14', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'MC Alger', 'USM Alger', 2, 1, 'Stade Ali La Pointe'],
      ['2025-10-04', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'USM Alger', 'MC Alger', 1, 1, 'Stade 5 Juillet 1962'],
      ['2025-04-11', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'USM Alger', 'MC Alger', 0, 3, 'Stade 5 Juillet 1962'],
      ['2024-11-02', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'MC Alger', 'USM Alger', 1, 0, 'Stade 5 Juillet 1962'],
      ['2024-05-17', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'MC Alger', 'USM Alger', 1, 0, 'Stade 5 Juillet 1962'],
    ],
    'js kabylie::usm alger': [
      ['2026-03-18', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'USM Alger', 'JS Kabylie', 2, 1, 'Stade 5 Juillet 1962'],
      ['2025-11-01', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'JS Kabylie', 'USM Alger', 2, 0, 'Stade Hocine Aït Ahmed'],
      ['2025-04-19', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'JS Kabylie', 'USM Alger', 1, 1, 'Stade Hocine Aït Ahmed'],
      ['2024-11-28', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'USM Alger', 'JS Kabylie', 0, 1, 'Stade Nelson Mandela'],
      ['2024-05-14', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'JS Kabylie', 'USM Alger', 1, 0, 'Stade 1er Novembre'],
    ],
    'cr belouizdad::js kabylie': [
      ['2026-01-24', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'JS Kabylie', 'CR Belouizdad', 2, 1, 'Stade Hocine Aït Ahmed'],
      ['2025-09-19', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'CR Belouizdad', 'JS Kabylie', 1, 1, 'Stade Nelson Mandela'],
      ['2025-03-08', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'CR Belouizdad', 'JS Kabylie', 1, 0, 'Stade 5 Juillet 1962'],
      ['2024-10-12', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'JS Kabylie', 'CR Belouizdad', 3, 2, 'Stade Hocine Aït Ahmed'],
    ],
    'cs constantine::es sétif': [
      ['2026-02-27', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'CS Constantine', 'ES Sétif', 2, 1, 'Stade Chahid Hamlaoui'],
      ['2025-10-14', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'ES Sétif', 'CS Constantine', 1, 0, 'Stade 8 Mai 1945'],
      ['2025-03-22', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'ES Sétif', 'CS Constantine', 2, 2, 'Stade 8 Mai 1945'],
      ['2024-10-19', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'CS Constantine', 'ES Sétif', 1, 0, 'Stade Chahid Hamlaoui'],
      ['2024-04-06', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'CS Constantine', 'ES Sétif', 1, 2, 'Stade Chahid Hamlaoui'],
    ],
    'js saoura::mc oran': [
      ['2026-03-07', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'JS Saoura', 'MC Oran', 1, 1, 'Stade 20 Août 1955'],
      ['2025-10-25', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'MC Oran', 'JS Saoura', 2, 0, 'Stade Miloud Hadefi'],
      ['2025-02-15', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'MC Oran', 'JS Saoura', 2, 1, 'Stade Miloud Hadefi'],
      ['2024-10-05', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'JS Saoura', 'MC Oran', 2, 0, 'Stade 20 Août 1955'],
      ['2024-03-29', 'Ligue 1 Mobilis', 'الرابطة المحترفة 1', 'MC Oran', 'JS Saoura', 1, 1, 'Stade Miloud Hadefi'],
    ],
    'algeria::senegal': [
      ['2023-09-12', 'International Friendly', 'مباراة دولية ودية', 'Senegal', 'Algeria', 0, 1, 'Diamniadio Stadium'],
      ['2019-07-19', 'AFCON Final', 'نهائي كأس أمم أفريقيا', 'Senegal', 'Algeria', 0, 1, 'Cairo International Stadium'],
      ['2019-06-27', 'AFCON Group Stage', 'كأس أمم أفريقيا', 'Senegal', 'Algeria', 0, 1, '30 June Stadium'],
      ['2017-01-23', 'AFCON Group Stage', 'كأس أمم أفريقيا', 'Senegal', 'Algeria', 2, 2, 'Stade de Franceville'],
      ['2015-10-13', 'International Friendly', 'مباراة دولية ودية', 'Algeria', 'Senegal', 1, 0, 'Stade 5 Juillet 1962'],
      ['2015-01-27', 'AFCON Group Stage', 'كأس أمم أفريقيا', 'Senegal', 'Algeria', 0, 2, 'Estadio de Malabo'],
    ],
    'algeria::tunisia': [
      ['2023-06-20', 'International Friendly', 'مباراة دولية ودية', 'Algeria', 'Tunisia', 1, 1, 'Stade 19 Mai 1956'],
      ['2021-12-18', 'FIFA Arab Cup Final', 'نهائي كأس العرب', 'Tunisia', 'Algeria', 0, 2, 'Al Bayt Stadium'],
      ['2021-06-11', 'International Friendly', 'مباراة دولية ودية', 'Tunisia', 'Algeria', 0, 2, 'Stade Olympique de Radès'],
      ['2019-03-26', 'International Friendly', 'مباراة دولية ودية', 'Algeria', 'Tunisia', 1, 0, 'Stade Mustapha Tchaker'],
      ['2017-01-19', 'AFCON Group Stage', 'كأس أمم أفريقيا', 'Algeria', 'Tunisia', 1, 2, 'Stade de Franceville'],
    ],
    'barcelona::real madrid': [
      ['2026-04-26', 'La Liga', 'الدوري الإسباني', 'Barcelona', 'Real Madrid', 2, 1, 'Camp Nou'],
      ['2025-10-26', 'La Liga', 'الدوري الإسباني', 'Real Madrid', 'Barcelona', 2, 1, 'Santiago Bernabéu'],
      ['2025-05-11', 'La Liga', 'الدوري الإسباني', 'Barcelona', 'Real Madrid', 4, 3, 'Estadi Olímpic'],
      ['2025-04-26', 'Copa del Rey Final', 'نهائي كأس الملك', 'Barcelona', 'Real Madrid', 3, 2, 'La Cartuja'],
      ['2025-01-12', 'Supercopa Final', 'كأس السوبر الإسباني', 'Real Madrid', 'Barcelona', 2, 5, 'King Abdullah Sports City'],
    ],
  };

  const rows = archives[pair];
  if (!rows) return [];
  return rows.map(([date, comp, compAr, h, a, hs, as, venue], idx) => ({
    id: `arch-${idx}`,
    date,
    competition: comp,
    competitionAr: compAr,
    homeTeam: h,
    homeTeamAr: toArabicTeam(h),
    awayTeam: a,
    awayTeamAr: toArabicTeam(a),
    homeScore: hs,
    awayScore: as,
    venue,
  }));
}

export function buildSyntheticH2HData(
  home: string,
  away: string,
  comp: string,
  compAr: string
): HeadToHeadMeeting[] {
  const seed = `${home}-${away}`
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const dates = ['2026-04-04', '2025-11-09', '2025-03-16', '2024-10-27', '2024-02-18'];
  return dates.map((date, idx) => {
    const swap = idx % 2 === 1;
    const h = swap ? away : home;
    const a = swap ? home : away;
    const hs = (seed + idx * 3) % 4;
    const as = (seed + idx * 5 + 1) % 3;
    return {
      id: `syn-${idx}`,
      date,
      competition: comp,
      competitionAr: compAr,
      homeTeam: h,
      homeTeamAr: toArabicTeam(h),
      awayTeam: a,
      awayTeamAr: toArabicTeam(a),
      homeScore: hs,
      awayScore: as,
    };
  });
}

export interface EspnSummaryRaw {
  boxscore?: {
    teams?: Array<{
      homeAway?: 'home' | 'away';
      statistics?: Array<{ name?: string; displayValue?: string }>;
      coaches?: Array<{
        displayName?: string;
        fullName?: string;
        firstName?: string;
        lastName?: string;
        headshot?: { href?: string };
      }>;
    }>;
  };
  rosters?: Array<{
    homeAway?: 'home' | 'away';
    formation?: string;
    coaches?: Array<{
      displayName?: string;
      fullName?: string;
      firstName?: string;
      lastName?: string;
      headshot?: { href?: string };
      nationality?: string;
    }>;
    team?: {
      displayName?: string;
      coaches?: Array<{
        displayName?: string;
        fullName?: string;
        firstName?: string;
        lastName?: string;
        headshot?: { href?: string };
        nationality?: string;
      }>;
    };
    roster?: Array<{
      starter?: boolean;
      subbedOut?: boolean;
      jersey?: string;
      formationPlace?: string | number;
      position?: { abbreviation?: string; name?: string };
      stats?: Array<{
        name?: string;
        abbreviation?: string;
        displayValue?: string;
        value?: number;
      }>;
      athlete?: {
        id?: string;
        displayName?: string;
        shortName?: string;
        fullName?: string;
        headshot?: { href?: string };
        jerseyImages?: Array<{ href?: string; rel?: string[] }>;
      };
      plays?: Array<{
        scoringPlay?: boolean;
        yellowCard?: boolean;
        redCard?: boolean;
      }>;
    }>;
  }>;
  gameInfo?: {
    officials?: Array<{ displayName?: string }>;
    attendance?: number;
  };
  keyEvents?: Array<{
    id?: string;
    text?: string;
    shortText?: string;
    clock?: { displayValue?: string };
    scoringPlay?: boolean;
    team?: { displayName?: string };
    participants?: Array<{ athlete?: { displayName?: string } }>;
    fieldPositionX?: number;
    fieldPositionY?: number;
  }>;
  commentary?: Array<{
    sequence?: number;
    text?: string;
    time?: { displayValue?: string };
    play?: {
      id?: string;
      scoringPlay?: boolean;
      team?: { displayName?: string };
    };
  }>;
  headToHeadGames?: Array<{
    events?: Array<{
      id?: string;
      gameDate?: string;
      leagueName?: string;
      atVs?: string;
      score?: string;
      opponent?: { displayName?: string };
      team?: { displayName?: string };
    }>;
  }>;
}

function extractPlayerStats(
  rawStats?: Array<{ name?: string; abbreviation?: string; displayValue?: string; value?: number }>,
  plays?: Array<{ scoringPlay?: boolean; yellowCard?: boolean; redCard?: boolean }>
): PlayerMatchStats | undefined {
  const getNum = (...keys: string[]): number | undefined => {
    if (!rawStats || rawStats.length === 0) return undefined;
    for (const k of keys) {
      const hit = rawStats.find(
        (s) =>
          s.name?.toLowerCase() === k.toLowerCase() ||
          s.abbreviation?.toLowerCase() === k.toLowerCase()
      );
      if (!hit) continue;
      if (typeof hit.value === 'number' && Number.isFinite(hit.value)) return hit.value;
      if (hit.displayValue) {
        const parsed = Number.parseFloat(hit.displayValue);
        if (Number.isFinite(parsed)) return parsed;
      }
    }
    return undefined;
  };

  const getStr = (...keys: string[]): string | undefined => {
    if (!rawStats || rawStats.length === 0) return undefined;
    for (const k of keys) {
      const hit = rawStats.find(
        (s) =>
          s.name?.toLowerCase() === k.toLowerCase() ||
          s.abbreviation?.toLowerCase() === k.toLowerCase()
      );
      if (hit?.displayValue) return hit.displayValue;
    }
    return undefined;
  };

  const goals =
    getNum('totalGoals', 'goals', 'G') ??
    (plays ? plays.filter((pl) => pl.scoringPlay).length : undefined);
  const assists = getNum('goalAssists', 'assists', 'A');
  const shots = getNum('totalShots', 'shots', 'SH');
  const shotsOnTarget = getNum('shotsOnTarget', 'ST', 'SOG');
  const passes = getNum('accuratePasses', 'totalPasses', 'PA');
  const passPct = getStr('passPct', 'passCompletionPct');
  const keyPasses = getNum('keyPasses', 'KP');
  const tackles = getNum('totalTackles', 'tackles', 'TK');
  const fouls = getNum('foulsCommitted', 'FC');
  const foulsDrawn = getNum('foulsSuffered', 'FS');
  const saves = getNum('saves', 'SV');
  const offsides = getNum('offsides', 'OF');
  const yellowCards =
    getNum('yellowCards', 'YC') ??
    (plays ? plays.filter((pl) => pl.yellowCard).length : undefined);
  const redCards =
    getNum('redCards', 'RC') ??
    (plays ? plays.filter((pl) => pl.redCard).length : undefined);
  const minutes = getNum('minutesPlayed', 'minutes', 'MIN');
  const rating = getStr('rating', 'playerRating');

  const result: PlayerMatchStats = {};
  if (minutes !== undefined) result.minutes = Math.round(minutes);
  if (goals !== undefined) result.goals = Math.round(goals);
  if (assists !== undefined) result.assists = Math.round(assists);
  if (shots !== undefined) result.shots = Math.round(shots);
  if (shotsOnTarget !== undefined) result.shotsOnTarget = Math.round(shotsOnTarget);
  if (passes !== undefined) result.passes = Math.round(passes);
  if (passPct) result.passPct = passPct;
  if (keyPasses !== undefined) result.keyPasses = Math.round(keyPasses);
  if (tackles !== undefined) result.tackles = Math.round(tackles);
  if (fouls !== undefined) result.fouls = Math.round(fouls);
  if (foulsDrawn !== undefined) result.foulsDrawn = Math.round(foulsDrawn);
  if (saves !== undefined) result.saves = Math.round(saves);
  if (offsides !== undefined) result.offsides = Math.round(offsides);
  if (yellowCards !== undefined) result.yellowCards = Math.round(yellowCards);
  if (redCards !== undefined) result.redCards = Math.round(redCards);
  if (rating) result.rating = rating;

  return Object.keys(result).length > 0 ? result : undefined;
}

export function parseEspnSummary(
  leagueId: Exclude<LeagueId, 'all'>,
  summary: EspnSummaryRaw,
  homeParam: string,
  awayParam: string
): Partial<MatchDetailResponse> {
  const meta = LEAGUE_META[leagueId];
  const homeTeamStats = summary.boxscore?.teams?.[0]?.statistics || [];
  const awayTeamStats = summary.boxscore?.teams?.[1]?.statistics || [];

  const findStat = (stats: typeof homeTeamStats, key: string) =>
    stats.find((s) => s.name === key)?.displayValue || '0';

  const buildStat = (
    labelKey: MatchStat['labelKey'],
    espnKey: string
  ): MatchStat => {
    const h = findStat(homeTeamStats, espnKey);
    const a = findStat(awayTeamStats, espnKey);
    const hn = Number.parseFloat(h) || 0;
    const an = Number.parseFloat(a) || 0;
    const total = hn + an || 1;
    return {
      labelKey,
      home: h,
      away: a,
      homePct: Math.round((hn / total) * 100),
      awayPct: Math.round((an / total) * 100),
    };
  };

  const stats: MatchStat[] = [
    buildStat('possession', 'possessionPct'),
    buildStat('shots', 'totalShots'),
    buildStat('shotsOnTarget', 'shotsOnTarget'),
    buildStat('corners', 'wonCorners'),
    buildStat('fouls', 'foulsCommitted'),
    buildStat('passes', 'accuratePasses'),
  ].filter((s) => !(s.labelKey === 'passes' && s.home === '0' && s.away === '0'));

  const extractCoach = (side: 'home' | 'away', clubName: string, formation?: string): CoachInfo | undefined => {
    const group = summary.rosters?.find((r) => r.homeAway === side);
    const boxTeam = summary.boxscore?.teams?.find((t) => t.homeAway === side) ?? summary.boxscore?.teams?.[side === 'home' ? 0 : 1];
    const c =
      group?.coaches?.[0] ||
      group?.team?.coaches?.[0] ||
      boxTeam?.coaches?.[0];
    if (!c) return undefined;
    const fullName =
      c.displayName ||
      c.fullName ||
      [c.firstName, c.lastName].filter(Boolean).join(' ').trim();
    if (!fullName) return undefined;
    return {
      name: fullName,
      photoUrl: c.headshot?.href,
      nationality: (c as { nationality?: string }).nationality,
      club: clubName,
      formation,
    };
  };

  const mapRosterSide = (side: 'home' | 'away'): {
    formation?: string;
    players: LineupPlayer[];
    starterNames: string[];
    coach?: CoachInfo;
  } => {
    const group = summary.rosters?.find((r) => r.homeAway === side);
    const items = group?.roster || [];
    const players: LineupPlayer[] = items
      .map((p) => {
        const name = p.athlete?.displayName || p.athlete?.fullName || '';
        if (!name) return null;
        const defaultJerseyImg =
          p.athlete?.jerseyImages?.find((img) => img.rel?.includes('default'))?.href ||
          p.athlete?.jerseyImages?.[0]?.href;
        const fpNum =
          p.formationPlace !== undefined && p.formationPlace !== ''
            ? Number.parseInt(String(p.formationPlace), 10)
            : undefined;
        const plays = p.plays || [];
        const playerStats = extractPlayerStats(p.stats, plays);
        return {
          id: p.athlete?.id,
          name,
          shortName: p.athlete?.shortName || name,
          jersey: p.jersey,
          position: p.position?.abbreviation || p.position?.name,
          formationPlace: Number.isFinite(fpNum) ? fpNum : undefined,
          photoUrl: p.athlete?.headshot?.href,
          jerseyImgUrl: defaultJerseyImg,
          isStarter: Boolean(p.starter),
          yellowCard: plays.some((pl) => pl.yellowCard) || (playerStats?.yellowCards ?? 0) > 0,
          redCard: plays.some((pl) => pl.redCard) || (playerStats?.redCards ?? 0) > 0,
          scored: plays.some((pl) => pl.scoringPlay) || (playerStats?.goals ?? 0) > 0,
          subbedOut: Boolean(p.subbedOut),
          stats: playerStats,
        } as LineupPlayer;
      })
      .filter((p): p is LineupPlayer => Boolean(p));

    const starterNames = players.filter((p) => p.isStarter).map((p) => p.name);
    const coach = extractCoach(
      side,
      side === 'home' ? homeParam : awayParam,
      group?.formation
    );
    return { formation: group?.formation, players, starterNames, coach };
  };

  const homeSide = mapRosterSide('home');
  const awaySide = mapRosterSide('away');
  const homeRoster = homeSide.starterNames;
  const awayRoster = awaySide.starterNames;

  let h2h: HeadToHeadSummary | undefined;
  const h2hEvents = summary.headToHeadGames?.[0]?.events;
  if (Array.isArray(h2hEvents) && h2hEvents.length > 0) {
    const parsedMeetings: HeadToHeadMeeting[] = h2hEvents
      .slice(0, 8)
      .map((ev, idx) => {
        const parts = (ev.score || '0-0')
          .split('-')
          .map((n) => Number.parseInt(n.trim(), 10) || 0);
        const t1 = ev.team?.displayName || 'Home';
        const t2 = ev.opponent?.displayName || 'Away';
        const isAt = ev.atVs === '@';
        const homeTeam = isAt ? t2 : t1;
        const awayTeam = isAt ? t1 : t2;
        const homeScore = isAt ? parts[1] ?? 0 : parts[0] ?? 0;
        const awayScore = isAt ? parts[0] ?? 0 : parts[1] ?? 0;
        return {
          id: ev.id || `espn-h2h-${idx}`,
          date: (ev.gameDate || '').slice(0, 10) || '2026-01-01',
          competition: ev.leagueName || meta.name,
          competitionAr: meta.nameAr,
          homeTeam,
          homeTeamAr: toArabicTeam(homeTeam),
          awayTeam,
          awayTeamAr: toArabicTeam(awayTeam),
          homeScore,
          awayScore,
        };
      });

    const refHome = homeParam || parsedMeetings[0]?.homeTeam || '';
    const refAway = awayParam || parsedMeetings[0]?.awayTeam || '';
    h2h = computeH2HSummaryData(refHome, refAway, parsedMeetings, 'live');
  }

  const keyEvents = summary.keyEvents || [];
  const rawCommentary = summary.commentary || [];
  const homeLower = homeParam.trim().toLowerCase();
  const awayLower = awayParam.trim().toLowerCase();

  const resolveSide = (teamDisplay?: string): 'home' | 'away' | undefined => {
    if (!teamDisplay) return undefined;
    const t = teamDisplay.toLowerCase();
    if (homeLower && (t.includes(homeLower) || homeLower.includes(t))) return 'home';
    if (awayLower && (t.includes(awayLower) || awayLower.includes(t))) return 'away';
    return undefined;
  };

  const commentary: CommentaryItem[] = [];
  for (const ke of keyEvents) {
    if (!ke.text) continue;
    commentary.push({
      id: ke.id || `ke-${commentary.length}`,
      minute: ke.clock?.displayValue || "0'",
      text: ke.text,
      isGoal: Boolean(ke.scoringPlay),
      teamSide: resolveSide(ke.team?.displayName),
      playerName: ke.participants?.[0]?.athlete?.displayName,
      fieldPositionX: typeof ke.fieldPositionX === 'number' ? ke.fieldPositionX : undefined,
      fieldPositionY: typeof ke.fieldPositionY === 'number' ? ke.fieldPositionY : undefined,
    });
  }

  if (commentary.length < 6 && rawCommentary.length > 0) {
    for (const c of rawCommentary.slice(0, 20)) {
      if (!c.text) continue;
      commentary.push({
        id: c.play?.id || `comm-${commentary.length}`,
        minute: c.time?.displayValue || "0'",
        text: c.text,
        isGoal: Boolean(c.play?.scoringPlay),
        teamSide: resolveSide(c.play?.team?.displayName),
      });
    }
  }

  return {
    stats,
    commentary: commentary.reverse().slice(0, 30),
    homeLineup: homeRoster,
    awayLineup: awayRoster,
    homeLineupPlayers: homeSide.players,
    awayLineupPlayers: awaySide.players,
    homeFormation: homeSide.formation,
    awayFormation: awaySide.formation,
    homeCoach: homeSide.coach,
    awayCoach: awaySide.coach,
    referee: summary.gameInfo?.officials?.[0]?.displayName,
    attendance: summary.gameInfo?.attendance?.toLocaleString('en-US'),
    h2h,
  };
}

export function buildLigue1ScorersData(): TopScorerRow[] {
  const list: Array<[string, string, string, number, number]> = [
    ['Koceila Boualia', 'JS Kabylie', 'JSK', 12, 8],
    ['Aymen Mahious', 'CR Belouizdad', 'CRB', 9, 7],
    ['Ismaïl Belkacemi', 'USM Alger', 'USMA', 11, 6],
    ['Adil Boulbina', 'Olympique Akbou', 'OA', 11, 6],
    ['Sofiane Bayazid', 'MC Alger', 'MCA', 11, 5],
    ['Zakaria Naidji', 'MC Alger', 'MCA', 10, 5],
    ['Akram Djahnit', 'ES Sétif', 'ESS', 12, 5],
    ['Zoubir Motrani', 'MC Oran', 'MCO', 11, 4],
    ['Brahim Dib', 'CS Constantine', 'CSC', 11, 4],
    ['Ridha Boumechra', 'JS El Biar', 'JSEB', 12, 4],
  ];

  return list.map(([playerName, teamName, short, matches, goals], idx) => ({
    rank: idx + 1,
    playerId: `dz-sc-${idx}`,
    playerName,
    teamName,
    teamNameAr: toArabicTeam(teamName),
    teamShortName: short,
    teamLogo: short === 'OA' ? '/crests/oa.svg' : `/crests/${short.toLowerCase()}.png`,
    matches,
    goals,
  }));
}

export interface EspnStatisticsResponse {
  stats?: Array<{
    name?: string;
    leaders?: Array<{
      displayValue?: string;
      value?: number;
      athlete?: {
        id?: string;
        displayName?: string;
        team?: {
          id?: string;
          displayName?: string;
          abbreviation?: string;
          logos?: Array<{ href?: string }>;
        };
      };
    }>;
  }>;
}

export function parseEspnScorers(data: EspnStatisticsResponse): TopScorerRow[] {
  const goalCat =
    data.stats?.find((s) => s.name === 'goalsLeaders') || data.stats?.[0];
  const leaders = goalCat?.leaders || [];

  return leaders.slice(0, 15).map((item, idx): TopScorerRow => {
    const teamName = item.athlete?.team?.displayName || 'Club';
    const matchesMatch = item.displayValue?.match(/Matches:\s*(\d+)/i);
    const matches = matchesMatch ? Number.parseInt(matchesMatch[1], 10) : 0;
    const goals = typeof item.value === 'number' ? item.value : 0;

    return {
      rank: idx + 1,
      playerId: item.athlete?.id || `sc-${idx}`,
      playerName: item.athlete?.displayName || `Player ${idx + 1}`,
      teamName,
      teamNameAr: toArabicTeam(teamName),
      teamShortName:
        item.athlete?.team?.abbreviation || teamName.slice(0, 3).toUpperCase(),
      teamLogo:
        item.athlete?.team?.logos?.[0]?.href ||
        (item.athlete?.team?.id
          ? `https://a.espncdn.com/i/teamlogos/soccer/500/${item.athlete.team.id}.png`
          : undefined),
      matches,
      goals,
    };
  });
}

export interface EspnNewsResponse {
  articles?: Array<{
    id?: number | string;
    headline?: string;
    description?: string;
    published?: string;
    lastModified?: string;
    images?: Array<{ url?: string }>;
    links?: {
      web?: { href?: string };
    };
  }>;
}

export function parseEspnNews(
  category: Exclude<NewsArticle['category'], 'algeria'>,
  categoryLabel: string,
  categoryLabelAr: string,
  categoryLabelFr: string,
  data: EspnNewsResponse,
  _fallbackImg: string,
  maxAgeDays = 7
): NewsArticle[] {
  const list = data.articles || [];
  const cutoffMs = Date.now() - maxAgeDays * 86_400_000;
  const out: NewsArticle[] = [];

  for (let idx = 0; idx < list.length && out.length < 8; idx++) {
    const a = list[idx];
    if (!a.headline) continue;
    const rawImg = a.images?.find((im) => im.url?.startsWith('https://'))?.url || '';
    if (!rawImg) continue;
    const publishedAt = a.published || a.lastModified || '';
    const parsedMs = publishedAt ? new Date(publishedAt).getTime() : NaN;
    if (!Number.isFinite(parsedMs) || parsedMs < cutoffMs) continue;

    out.push({
      id: `espn-news-${category}-${a.id ?? idx}`,
      category,
      categoryLabel,
      categoryLabelAr,
      categoryLabelFr,
      title: a.headline,
      summary: a.description || a.headline,
      body: a.description || a.headline,
      imageUrl: rawImg,
      publishedAt: new Date(parsedMs).toISOString(),
      sourceName: 'ESPN Football',
      externalUrl: a.links?.web?.href,
      originalLang: 'en',
    });
  }
  return out;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function extractXmlTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(re);
  return match ? decodeHtmlEntities(match[1]).trim() : '';
}

function stripHtmlTags(raw: string): string {
  return decodeHtmlEntities(raw)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractRssRealImageUrl(block: string): string {
  const candidates: string[] = [];
  const mediaMatches = block.matchAll(
    /<(?:media:content|media:thumbnail|enclosure)[^>]+url=["']([^"']+)["'][^>]*>/gi
  );
  for (const m of mediaMatches) {
    if (m[1]) candidates.push(decodeHtmlEntities(m[1]).trim());
  }
  const imgMatches = block.matchAll(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi);
  for (const m of imgMatches) {
    if (m[1]) candidates.push(decodeHtmlEntities(m[1]).trim());
  }
  for (const raw of candidates) {
    if (!raw.startsWith('https://')) continue;
    if (/logo|avatar|icon|pixel|tracker|1x1|default/i.test(raw)) continue;
    // Upgrade BBC Arabic thumbnail URLs to sharp 800px editorial width
    if (raw.includes('ichef.bbci.co.uk/ace/ws/')) {
      return raw.replace(/\/ws\/\d+\//, '/ws/800/');
    }
    return raw;
  }
  return '';
}

const CAT_LABELS_MAP: Record<
  Exclude<NewsArticle['category'], 'all'>,
  { en: string; ar: string; fr: string }
> = {
  breaking: { en: 'Breaking News', ar: 'أخبار عاجلة', fr: 'Dernière minute' },
  transfers: { en: 'Transfer Market', ar: 'الانتقالات', fr: 'Mercato' },
  algeria: { en: 'Algerian Football', ar: 'الكرة الجزائرية', fr: 'Football Algérien' },
  europe: { en: 'European Football', ar: 'أوروبا والأبطال', fr: 'Football Européen' },
  world: { en: 'World Football', ar: 'عربي وعالمي', fr: 'Football Mondial' },
};

function classifyEditorialCategory(
  title: string,
  fallback: Exclude<NewsArticle['category'], 'all'>
): Exclude<NewsArticle['category'], 'all'> {
  const t = title.toLowerCase();
  if (/انتقال|صفقة|ميركاتو|تعاقد|رحيل|إعارة|تمديد عقد|mercato|transfert|transfer|signe|signature/.test(t)) {
    return 'transfers';
  }
  if (
    /الجزائر|الخضر|مولودية|شباب بلوزداد|شبيبة القبائل|اتحاد العاصمة|وفاق سطيف|شباب قسنطينة|مولودية وهران|الرابطة المحترفة|بيتكوفيتش|محرز|عمورة|غويري|آيت نوري|بن ناصر|algérie|algeria|dz/.test(
      t
    )
  ) {
    return 'algeria';
  }
  if (
    /ريال مدريد|برشلونة|أتلتيكو|ليفربول|مانشستر|أرسنال|تشيلسي|توتنهام|بايرن|دورتموند|يوفنتوس|ميلان|إنتر|باريس سان جيرمان|مارسيليا|ليون|أبطال أوروبا|الدوري الإنجليزي|الدوري الإسباني|الدوري الإيطالي|الدوري الألماني|الدوري الفرنسي|ligue des champions|champions league|real madrid|barcelone|psg|arsenal|liverpool|milan/.test(
      t
    )
  ) {
    return 'europe';
  }
  return fallback;
}

function isNonFootballNoise(text: string): boolean {
  return /فورمولا|تنس|رولان غاروس|ويمبلدون|ملاكمة|كرة سلة|nba|nfl|mlb|كريكيت|غولف|سباق الدراجات|ألعاب القوى|جودو|سباحة|هوكي|تزلج|رغبي|مواي تاي|مقاتل|كاراتيه|تايكوندو|مصارعة|ufc|الأمم المتحدة|تهديدات|انتخابات|الأسبوع الأولمبي|الصحاف|صحفية|formula\s*1|tennis|boxing|basketball|cycling|cricket|golf|rugby|olympic|muay\s*thai|mma/i.test(
    text
  );
}

export function parseEditorialNewsRss(
  xml: string,
  sourceName: string,
  defaultCategory: Exclude<NewsArticle['category'], 'all'>,
  originalLang: 'ar' | 'fr' | 'en',
  limit = 10,
  maxAgeDays = 7,
  requireFootball = true
): NewsArticle[] {
  const items: NewsArticle[] = [];
  const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/gi) || [];
  const cutoffMs = Date.now() - maxAgeDays * 86_400_000;

  for (let i = 0; i < itemMatches.length && items.length < limit; i++) {
    const block = itemMatches[i];
    const rawTitle = extractXmlTag(block, 'title');
    if (!rawTitle || rawTitle.length < 12) continue;

    const imageUrl = extractRssRealImageUrl(block);
    if (!imageUrl) continue; // Only include articles that carry a real story/player image!

    const pubDateRaw = extractXmlTag(block, 'pubDate');
    const parsedMs = pubDateRaw ? new Date(pubDateRaw).getTime() : NaN;
    if (!Number.isFinite(parsedMs) || parsedMs < cutoffMs) continue; // Drop any old news!

    const link = extractXmlTag(block, 'link');
    const rawDesc = extractXmlTag(block, 'description');
    const cleanDesc = stripHtmlTags(rawDesc);

    if (requireFootball && isNonFootballNoise(`${rawTitle} ${cleanDesc}`)) continue;

    const cleanTitle = rawTitle.replace(/\s+/g, ' ').trim();
    const category = classifyEditorialCategory(cleanTitle, defaultCategory);
    const labels = CAT_LABELS_MAP[category];
    const summary =
      cleanDesc && cleanDesc.length > 20 && cleanDesc !== cleanTitle
        ? cleanDesc.slice(0, 220)
        : cleanTitle;

    const idSeed = `${sourceName}-${cleanTitle.slice(0, 48)}-${i}`;
    let hash = 0;
    for (let c = 0; c < idSeed.length; c++) {
      hash = (hash * 31 + idSeed.charCodeAt(c)) >>> 0;
    }

    items.push({
      id: `ed-${originalLang}-${hash.toString(36)}`,
      category,
      categoryLabel: labels.en,
      categoryLabelAr: labels.ar,
      categoryLabelFr: labels.fr,
      title: cleanTitle,
      titleAr: originalLang === 'ar' ? cleanTitle : undefined,
      titleFr: originalLang === 'fr' ? cleanTitle : undefined,
      summary,
      summaryAr: originalLang === 'ar' ? summary : undefined,
      summaryFr: originalLang === 'fr' ? summary : undefined,
      body: summary,
      bodyAr: originalLang === 'ar' ? summary : undefined,
      bodyFr: originalLang === 'fr' ? summary : undefined,
      imageUrl,
      publishedAt: new Date(parsedMs).toISOString(),
      sourceName,
      externalUrl: link || undefined,
      originalLang,
    });
  }

  return items;
}

export function parseGoogleNewsRss(
  xml: string,
  category: Exclude<NewsArticle['category'], 'all'>,
  categoryLabel: string,
  categoryLabelAr: string,
  categoryLabelFr: string,
  _fallbackImages: string[],
  limit = 7
): NewsArticle[] {
  const items: NewsArticle[] = [];
  const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/gi) || [];
  const cutoffMs = Date.now() - 7 * 86_400_000;

  for (let i = 0; i < itemMatches.length && items.length < limit; i++) {
    const block = itemMatches[i];
    const imageUrl = extractRssRealImageUrl(block);
    if (!imageUrl) continue;
    const rawTitle = extractXmlTag(block, 'title');
    if (!rawTitle) continue;

    const sourceTag = extractXmlTag(block, 'source');
    const sourceName = sourceTag || 'أخبار الرياضة';

    let cleanTitle = rawTitle;
    if (sourceTag && cleanTitle.endsWith(` - ${sourceTag}`)) {
      cleanTitle = cleanTitle.slice(0, -(` - ${sourceTag}`.length)).trim();
    }
    if (!cleanTitle || cleanTitle.length < 12) continue;

    const pubDateRaw = extractXmlTag(block, 'pubDate');
    const parsedMs = pubDateRaw ? new Date(pubDateRaw).getTime() : NaN;
    if (!Number.isFinite(parsedMs) || parsedMs < cutoffMs) continue;

    const link = extractXmlTag(block, 'link');
    const cleanDesc = stripHtmlTags(extractXmlTag(block, 'description'));
    const summaryAr =
      cleanDesc && cleanDesc !== cleanTitle && !cleanDesc.startsWith(cleanTitle)
        ? cleanDesc
        : cleanTitle;

    const idSeed = `${category}-${cleanTitle.slice(0, 40)}-${i}`;
    let hash = 0;
    for (let c = 0; c < idSeed.length; c++) {
      hash = (hash * 31 + idSeed.charCodeAt(c)) >>> 0;
    }

    items.push({
      id: `rss-ar-${category}-${hash.toString(36)}`,
      category,
      categoryLabel,
      categoryLabelAr,
      categoryLabelFr,
      title: cleanTitle,
      titleAr: cleanTitle,
      summary: summaryAr,
      summaryAr,
      body: summaryAr,
      bodyAr: summaryAr,
      imageUrl,
      publishedAt: new Date(parsedMs).toISOString(),
      sourceName,
      externalUrl: link || undefined,
      originalLang: 'ar',
    });
  }

  return items;
}

export function buildAlgerianNewsFallback(): NewsArticle[] {
  // Static/old hardcoded news removed — the News section serves only fresh real articles with real photos.
  return [];
}

