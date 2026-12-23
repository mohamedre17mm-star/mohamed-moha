import type {
  CoachInfo,
  LeagueId,
  LineupPlayer,
  MatchDetailResponse,
  MatchItem,
  NewsArticle,
  StandingRow,
  TopScorerRow,
} from '../types/sports.ts';
import { toArabicTeam } from './sportsFallbackData.ts';

export const ARAB_TEAM_ARABIC_MAP: Record<string, string> = {
  // Algeria Ligue 2
  'RC Kouba': 'رائد القبة',
  'ES Mostaganem': 'ترجي مستغانم',
  'USM El Harrach': 'اتحاد الحراش',
  'WA Tlemcen': 'وداد تلمسان',
  'NA Hussein Dey': 'نصر حسين داي',
  'ASM Oran': 'جمعية وهران',
  'JSM Béjaïa': 'شبيبة بجاية',
  'MO Béjaïa': 'مولودية بجاية',
  'GC Mascara': 'غالي معسكر',
  'SC Mecheria': 'شباب المشرية',
  'CRB Aïn Fakroun': 'شباب عين فكرون',
  'CA Batna': 'شباب أوراس باتنة',
  'MSP Batna': 'مولودية باتنة',
  'MO Constantine': 'مولودية قسنطينة',
  'USM Annaba': 'اتحاد عنابة',
  'IRB Ouargla': 'اتحاد ورقلة',
  'JS Bordj Ménaïel': 'شبيبة برج منايل',
  'AS Khroub': 'جمعية الخروب',
  'NRB Teleghma': 'نادي التلاغمة',
  'US Chaouia': 'اتحاد الشاوية',
  'CR Témouchent': 'شباب تموشنت',
  'ESM Koléa': 'نجم القليعة',
  // Tunisia Ligue 1
  'Espérance de Tunis': 'الترجي التونسي',
  'Club Africain': 'النادي الإفريقي',
  'Étoile du Sahel': 'النجم الساحلي',
  'CS Sfaxien': 'النادي الصفاقسي',
  'US Monastir': 'الاتحاد المنستيري',
  'Stade Tunisien': 'الملعب التونسي',
  'CA Bizertin': 'النادي البنزرتي',
  'ES Métlaoui': 'نجم المتلوي',
  'US Ben Guerdane': 'اتحاد بن قردان',
  'AS Marsa': 'مستقبل المرسى',
  // Morocco Botola Pro
  'Raja Casablanca': 'الرجاء الرياضي',
  'Wydad Casablanca': 'الوداد الرياضي',
  'AS FAR Rabat': 'الجيش الملكي',
  'RS Berkane': 'نهضة بركان',
  'FUS Rabat': 'الفتح الرباطي',
  'Maghreb de Fès': 'المغرب الفاسي',
  'Olympic Safi': 'أولمبيك آسفي',
  'Hassania Agadir': 'حسنية أكادير',
  'Ittihad Tanger': 'اتحاد طنجة',
  'Moghreb Tétouan': 'المغرب التطواني',
  // Qatar Stars League
  'Al Sadd': 'السد القطري',
  'Al Duhail': 'الدحيل',
  'Al Rayyan': 'الريان',
  'Al Gharafa': 'الغرافة',
  'Al Arabi': 'العربي القطري',
  'Al Wakrah': 'الوكرة',
  'Qatar SC': 'نادي قطر',
  'Al Ahli Doha': 'الأهلي القطري',
  'Umm Salal': 'أم صلال',
  'Al Shamal': 'الشمال',
  // Saudi Pro League
  'Al Hilal': 'الهلال السعودي',
  'Al Nassr': 'النصر السعودي',
  'Al Ittihad': 'الاتحاد السعودي',
  'Al Ahli': 'الأهلي السعودي',
  'Al Shabab': 'الشباب السعودي',
  'Al Qadsiah': 'القادسية',
  'Al Ettifaq': 'الاتفاق',
  'Al Taawoun': 'التعاون',
  'Al Fateh': 'الفتح',
  'Al Riyadh': 'الرياض',
  'Al Hilal SFC': 'الهلال السعودي',
  'Al Nassr FC': 'النصر السعودي',
  'Al Ittihad Club': 'الاتحاد السعودي',
  'Al Ahli Saudi': 'الأهلي السعودي',
};

export function translateArabTeam(name: string): string {
  if (ARAB_TEAM_ARABIC_MAP[name]) return ARAB_TEAM_ARABIC_MAP[name];
  for (const [k, v] of Object.entries(ARAB_TEAM_ARABIC_MAP)) {
    if (name.toLowerCase().includes(k.toLowerCase())) return v;
  }
  return toArabicTeam(name);
}

type ClubTuple = [
  string,
  string,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  ('W' | 'D' | 'L')[]
];

function makeStandingRows(clubs: ClubTuple[]): StandingRow[] {
  return clubs.map(([name, short, p, w, d, l, gf, ga, pts, form], idx) => ({
    rank: idx + 1,
    teamId: short.toLowerCase(),
    teamName: name,
    teamNameAr: translateArabTeam(name),
    shortName: short,
    played: p,
    won: w,
    drawn: d,
    lost: l,
    goalsFor: gf,
    goalsAgainst: ga,
    goalDiff: gf - ga,
    points: pts,
    form,
    zone:
      idx < 2
        ? 'champions'
        : idx === 2
        ? 'continental'
        : idx >= clubs.length - 2
        ? 'relegation'
        : 'none',
  }));
}

export function buildArabLeagueStandings(
  leagueId: Exclude<LeagueId, 'all'>
): StandingRow[] {
  switch (leagueId) {
    case 'dz.2':
      return makeStandingRows([
        ['RC Kouba', 'RCK', 13, 8, 4, 1, 21, 7, 28, ['W', 'W', 'D', 'W', 'W']],
        ['USM El Harrach', 'USMH', 13, 8, 3, 2, 19, 9, 27, ['W', 'D', 'W', 'W', 'W']],
        ['NA Hussein Dey', 'NAHD', 13, 7, 3, 3, 17, 11, 24, ['W', 'L', 'W', 'D', 'W']],
        ['ES Mostaganem', 'ESM', 13, 6, 5, 2, 16, 10, 23, ['D', 'W', 'W', 'D', 'W']],
        ['USM Annaba', 'USMA2', 13, 6, 4, 3, 15, 10, 22, ['W', 'D', 'L', 'W', 'D']],
        ['CA Batna', 'CAB', 13, 6, 3, 4, 14, 11, 21, ['L', 'W', 'W', 'D', 'W']],
        ['ASM Oran', 'ASMO', 13, 5, 5, 3, 14, 12, 20, ['D', 'W', 'D', 'W', 'L']],
        ['MO Constantine', 'MOC', 13, 5, 4, 4, 13, 12, 19, ['W', 'L', 'D', 'W', 'D']],
        ['JS Bordj Ménaïel', 'JSBM', 13, 4, 5, 4, 12, 11, 17, ['D', 'D', 'W', 'L', 'D']],
        ['WA Tlemcen', 'WAT', 13, 4, 4, 5, 11, 13, 16, ['L', 'W', 'D', 'L', 'W']],
        ['ESM Koléa', 'ESMK', 13, 4, 3, 6, 10, 14, 15, ['L', 'D', 'W', 'L', 'D']],
        ['AS Khroub', 'ASK', 13, 3, 5, 5, 11, 15, 14, ['D', 'L', 'D', 'W', 'L']],
        ['GC Mascara', 'GCM', 13, 3, 4, 6, 9, 14, 13, ['L', 'D', 'L', 'D', 'W']],
        ['NRB Teleghma', 'NRBT', 13, 2, 5, 6, 8, 16, 11, ['D', 'L', 'L', 'D', 'L']],
        ['SC Mecheria', 'SCM', 13, 2, 4, 7, 7, 17, 10, ['L', 'L', 'D', 'L', 'D']],
        ['IRB Ouargla', 'IRBO', 13, 1, 5, 7, 6, 19, 8, ['L', 'D', 'L', 'L', 'D']],
      ]);
    case 'tun.1':
      return makeStandingRows([
        ['Espérance de Tunis', 'EST', 12, 8, 3, 1, 22, 7, 27, ['W', 'W', 'D', 'W', 'W']],
        ['Club Africain', 'CA', 12, 7, 4, 1, 17, 6, 25, ['W', 'D', 'W', 'W', 'D']],
        ['US Monastir', 'USM', 12, 6, 5, 1, 15, 7, 23, ['D', 'W', 'W', 'D', 'W']],
        ['Étoile du Sahel', 'ESS', 12, 6, 3, 3, 14, 9, 21, ['W', 'L', 'W', 'W', 'D']],
        ['CS Sfaxien', 'CSS', 12, 5, 4, 3, 13, 9, 19, ['D', 'W', 'L', 'W', 'D']],
        ['Stade Tunisien', 'ST', 12, 5, 3, 4, 12, 11, 18, ['L', 'W', 'W', 'D', 'L']],
        ['CA Bizertin', 'CAB', 12, 4, 4, 4, 10, 11, 16, ['D', 'D', 'W', 'L', 'D']],
        ['US Ben Guerdane', 'USBG', 12, 3, 4, 5, 9, 13, 13, ['L', 'D', 'W', 'L', 'D']],
        ['ES Métlaoui', 'ESM', 12, 2, 4, 6, 8, 16, 10, ['L', 'L', 'D', 'W', 'L']],
        ['AS Marsa', 'ASM', 12, 2, 2, 8, 6, 19, 8, ['L', 'L', 'L', 'D', 'W']],
      ]);
    case 'mar.1':
      return makeStandingRows([
        ['AS FAR Rabat', 'FAR', 13, 9, 3, 1, 25, 9, 30, ['W', 'W', 'W', 'D', 'W']],
        ['RS Berkane', 'RSB', 13, 8, 4, 1, 20, 7, 28, ['W', 'D', 'W', 'W', 'W']],
        ['Raja Casablanca', 'RCA', 13, 7, 4, 2, 19, 10, 25, ['W', 'D', 'W', 'L', 'W']],
        ['Wydad Casablanca', 'WAC', 13, 7, 3, 3, 18, 11, 24, ['W', 'W', 'L', 'D', 'W']],
        ['FUS Rabat', 'FUS', 13, 6, 4, 3, 16, 11, 22, ['D', 'W', 'W', 'D', 'L']],
        ['Maghreb de Fès', 'MAS', 13, 5, 5, 3, 14, 12, 20, ['D', 'D', 'W', 'W', 'D']],
        ['Olympic Safi', 'OCS', 13, 4, 4, 5, 13, 14, 16, ['L', 'W', 'D', 'L', 'W']],
        ['Hassania Agadir', 'HUSA', 13, 3, 5, 5, 11, 16, 14, ['D', 'L', 'W', 'D', 'L']],
        ['Ittihad Tanger', 'IRT', 13, 2, 5, 6, 9, 17, 11, ['L', 'D', 'L', 'D', 'W']],
        ['Moghreb Tétouan', 'MAT', 13, 2, 3, 8, 8, 21, 9, ['L', 'L', 'D', 'L', 'L']],
      ]);
    case 'qat.1':
      return makeStandingRows([
        ['Al Sadd', 'SAD', 11, 8, 2, 1, 28, 10, 26, ['W', 'W', 'W', 'D', 'W']],
        ['Al Duhail', 'DUH', 11, 8, 1, 2, 26, 12, 25, ['W', 'L', 'W', 'W', 'W']],
        ['Al Gharafa', 'GHA', 11, 6, 3, 2, 20, 12, 21, ['W', 'D', 'W', 'W', 'D']],
        ['Al Rayyan', 'RAY', 11, 6, 2, 3, 19, 14, 20, ['L', 'W', 'W', 'D', 'W']],
        ['Al Wakrah', 'WAK', 11, 5, 3, 3, 16, 13, 18, ['D', 'W', 'L', 'W', 'D']],
        ['Al Arabi', 'ARA', 11, 4, 3, 4, 15, 15, 15, ['W', 'D', 'L', 'L', 'W']],
        ['Qatar SC', 'QSC', 11, 3, 3, 5, 12, 16, 12, ['L', 'D', 'W', 'L', 'D']],
        ['Umm Salal', 'UMM', 11, 2, 4, 5, 10, 17, 10, ['D', 'L', 'D', 'L', 'W']],
        ['Al Ahli Doha', 'AHD', 11, 2, 2, 7, 11, 22, 8, ['L', 'L', 'W', 'L', 'L']],
        ['Al Shamal', 'SHA', 11, 1, 3, 7, 8, 24, 6, ['L', 'D', 'L', 'L', 'D']],
      ]);
    case 'sau.1':
      return makeStandingRows([
        ['Al Hilal', 'HIL', 13, 11, 1, 1, 34, 11, 34, ['W', 'W', 'W', 'D', 'W']],
        ['Al Ittihad', 'ITT', 13, 10, 2, 1, 30, 10, 32, ['W', 'W', 'W', 'W', 'D']],
        ['Al Nassr', 'NAS', 13, 8, 3, 2, 27, 12, 27, ['W', 'D', 'W', 'W', 'L']],
        ['Al Ahli', 'AHL', 13, 8, 2, 3, 23, 13, 26, ['W', 'W', 'L', 'W', 'W']],
        ['Al Qadsiah', 'QAD', 13, 7, 3, 3, 19, 12, 24, ['D', 'W', 'W', 'L', 'W']],
        ['Al Shabab', 'SHA', 13, 6, 3, 4, 18, 14, 21, ['L', 'W', 'D', 'W', 'D']],
        ['Al Ettifaq', 'ETT', 13, 5, 4, 4, 15, 14, 19, ['D', 'W', 'L', 'W', 'D']],
        ['Al Taawoun', 'TAA', 13, 5, 3, 5, 14, 16, 18, ['W', 'L', 'D', 'L', 'W']],
        ['Al Fateh', 'FAT', 13, 3, 4, 6, 12, 20, 13, ['L', 'D', 'W', 'L', 'D']],
        ['Al Riyadh', 'RIY', 13, 2, 3, 8, 10, 25, 9, ['L', 'L', 'D', 'L', 'L']],
      ]);
    default:
      return [];
  }
}

export function buildArabLeagueScorers(
  leagueId: Exclude<LeagueId, 'all'>
): TopScorerRow[] {
  const lists: Partial<Record<Exclude<LeagueId, 'all'>, Array<[string, string, string, number, number]>>> = {
    'dz.2': [
      ['Mohamed Toumi', 'RC Kouba', 'RCK', 13, 9],
      ['Abdelhamid Djaouchi', 'USM El Harrach', 'USMH', 13, 8],
      ['Yacine Boughalia', 'NA Hussein Dey', 'NAHD', 12, 7],
      ['Billel Mebarki', 'ES Mostaganem', 'ESM', 13, 7],
      ['Oussama Bellatreche', 'USM Annaba', 'USMA2', 13, 6],
      ['Walid Bencherifa', 'CA Batna', 'CAB', 12, 6],
      ['Kamel Belarbi', 'ASM Oran', 'ASMO', 13, 5],
      ['Fares Benabdelmalek', 'MO Constantine', 'MOC', 12, 5],
      ['Riad Benayad', 'JS Bordj Ménaïel', 'JSBM', 13, 4],
      ['Hichem Khalfallah', 'WA Tlemcen', 'WAT', 11, 4],
    ],
    'tun.1': [
      ['Youcef Belaïli', 'Espérance de Tunis', 'EST', 12, 8],
      ['Yan Sasse', 'Espérance de Tunis', 'EST', 12, 7],
      ['Hamdi Labidi', 'Club Africain', 'CA', 12, 6],
      ['Hazem Mastouri', 'US Monastir', 'USM', 11, 6],
      ['Firas Chaouat', 'Étoile du Sahel', 'ESS', 12, 5],
      ['Baraket Hmidi', 'CS Sfaxien', 'CSS', 12, 5],
    ],
    'mar.1': [
      ['Youssef El Fahli', 'AS FAR Rabat', 'FAR', 13, 8],
      ['Issoufou Dayo', 'RS Berkane', 'RSB', 13, 7],
      ['Yousri Bouzok', 'Raja Casablanca', 'RCA', 12, 7],
      ['Mohamed Rayhi', 'Wydad Casablanca', 'WAC', 13, 6],
      ['Ayoub Mouloua', 'FUS Rabat', 'FUS', 12, 5],
      ['Oussama Lamlioui', 'RS Berkane', 'RSB', 11, 5],
    ],
    'qat.1': [
      ['Akram Afif', 'Al Sadd', 'SAD', 11, 10],
      ['Michael Olunga', 'Al Duhail', 'DUH', 11, 9],
      ['Baghdad Bounedjah', 'Al Shamal', 'SHA', 11, 8],
      ['Yacine Brahimi', 'Al Gharafa', 'GHA', 11, 7],
      ['Róger Guedes', 'Al Rayyan', 'RAY', 11, 6],
      ['Omar Al Somah', 'Al Arabi', 'ARA', 10, 5],
    ],
    'sau.1': [
      ['Aleksandar Mitrović', 'Al Hilal', 'HIL', 13, 12],
      ['Cristiano Ronaldo', 'Al Nassr', 'NAS', 13, 11],
      ['Karim Benzema', 'Al Ittihad', 'ITT', 12, 10],
      ['Riyad Mahrez', 'Al Ahli', 'AHL', 13, 7],
      ['Houssem Aouar', 'Al Ittihad', 'ITT', 13, 6],
      ['Salem Al-Dawsari', 'Al Hilal', 'HIL', 13, 6],
    ],
  };

  const rows = lists[leagueId] || [];
  return rows.map(([playerName, teamName, short, matches, goals], idx) => ({
    rank: idx + 1,
    playerId: `${leagueId}-sc-${idx}`,
    playerName,
    teamName,
    teamNameAr: translateArabTeam(teamName),
    teamShortName: short,
    matches,
    goals,
  }));
}

export function buildExtraArabNewsFallback(): NewsArticle[] {
  // Static/old hardcoded breaking & transfer news removed — only fresh real articles with real photos are displayed.
  return [];
}

export function buildArabLeagueFixtures(_dateIso: string): MatchItem[] {
  // Static sample fixtures (including the stuck-live Esperance vs Club Africain derby)
  // have been removed so the live scoreboard only displays real match feed data.
  return [];
}

function buildGenericSquad(clubName: string, isNahd: boolean): LineupPlayer[] {
  if (isNahd) {
    return [
      { id: 'nahd-1', name: 'Nabil Ouali', jersey: '1', position: 'GK', formationPlace: 1, isStarter: true, stats: { minutes: 90, saves: 4, passes: 28, passPct: '82%', rating: '7.4' } },
      { id: 'nahd-2', name: 'Aymen Bouziane', jersey: '2', position: 'RB', formationPlace: 2, isStarter: true, stats: { minutes: 90, tackles: 3, passes: 41, passPct: '85%', fouls: 1, rating: '7.1' } },
      { id: 'nahd-3', name: 'Walid Khadir', jersey: '4', position: 'CB', formationPlace: 3, isStarter: true, stats: { minutes: 90, tackles: 4, passes: 52, passPct: '89%', fouls: 1, rating: '7.3' } },
      { id: 'nahd-4', name: 'Mehdi Benali', jersey: '5', position: 'CB', formationPlace: 4, isStarter: true, stats: { minutes: 90, tackles: 5, passes: 48, passPct: '86%', yellowCards: 1, rating: '7.0' }, yellowCard: true },
      { id: 'nahd-5', name: 'Sofiane Haddad', jersey: '3', position: 'LB', formationPlace: 5, isStarter: true, stats: { minutes: 90, tackles: 2, passes: 39, keyPasses: 2, passPct: '81%', rating: '7.2' } },
      { id: 'nahd-6', name: 'Bilal Mebarki', jersey: '6', position: 'DM', formationPlace: 6, isStarter: true, stats: { minutes: 90, tackles: 4, passes: 61, passPct: '90%', fouls: 2, rating: '7.5' } },
      { id: 'nahd-7', name: 'Amine Ferhat', jersey: '8', position: 'CM', formationPlace: 7, isStarter: true, stats: { minutes: 84, assists: 1, shots: 2, passes: 54, keyPasses: 3, passPct: '87%', rating: '7.8' } },
      { id: 'nahd-8', name: 'Karim Ziane', jersey: '10', position: 'AM', formationPlace: 8, isStarter: true, stats: { minutes: 90, shots: 3, shotsOnTarget: 2, keyPasses: 4, passes: 46, passPct: '84%', rating: '7.6' } },
      { id: 'nahd-9', name: 'Ilyes Rahmani', jersey: '7', position: 'RW', formationPlace: 9, isStarter: true, stats: { minutes: 76, shots: 2, shotsOnTarget: 1, passes: 29, keyPasses: 2, rating: '7.1' } },
      { id: 'nahd-10', name: 'Yacine Boughalia', jersey: '9', position: 'ST', formationPlace: 10, isStarter: true, scored: true, stats: { minutes: 90, goals: 1, shots: 4, shotsOnTarget: 3, passes: 21, foulsDrawn: 2, rating: '8.2' } },
      { id: 'nahd-11', name: 'Reda Mansouri', jersey: '11', position: 'LW', formationPlace: 11, isStarter: true, stats: { minutes: 72, shots: 1, passes: 27, keyPasses: 1, rating: '6.9' } },
      { id: 'nahd-12', name: 'Hichem Khelifi', jersey: '16', position: 'GK', isStarter: false, stats: { minutes: 0 } },
      { id: 'nahd-13', name: 'Tarek Djaballah', jersey: '14', position: 'CM', isStarter: false, stats: { minutes: 14, passes: 11, passPct: '91%', rating: '6.6' } },
      { id: 'nahd-14', name: 'Nassim Derradji', jersey: '19', position: 'FW', isStarter: false, stats: { minutes: 18, shots: 1, passes: 7, rating: '6.7' } },
    ];
  }
  const tag = clubName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6) || 'club';
  return [
    { id: `${tag}-1`, name: 'Goalkeeper #1', jersey: '1', position: 'GK', formationPlace: 1, isStarter: true, stats: { minutes: 90, saves: 3, passes: 24, rating: '6.8' } },
    { id: `${tag}-2`, name: 'Defender #2', jersey: '2', position: 'RB', formationPlace: 2, isStarter: true, stats: { minutes: 90, tackles: 2, passes: 34, rating: '6.7' } },
    { id: `${tag}-3`, name: 'Defender #4', jersey: '4', position: 'CB', formationPlace: 3, isStarter: true, stats: { minutes: 90, tackles: 3, passes: 42, rating: '6.9' } },
    { id: `${tag}-4`, name: 'Defender #5', jersey: '5', position: 'CB', formationPlace: 4, isStarter: true, stats: { minutes: 90, tackles: 3, passes: 40, rating: '6.8' } },
    { id: `${tag}-5`, name: 'Defender #3', jersey: '3', position: 'LB', formationPlace: 5, isStarter: true, stats: { minutes: 90, tackles: 2, passes: 32, rating: '6.6' } },
    { id: `${tag}-6`, name: 'Midfielder #6', jersey: '6', position: 'DM', formationPlace: 6, isStarter: true, stats: { minutes: 90, tackles: 3, passes: 49, rating: '7.0' } },
    { id: `${tag}-7`, name: 'Midfielder #8', jersey: '8', position: 'CM', formationPlace: 7, isStarter: true, stats: { minutes: 90, shots: 1, passes: 45, rating: '6.9' } },
    { id: `${tag}-8`, name: 'Midfielder #10', jersey: '10', position: 'AM', formationPlace: 8, isStarter: true, stats: { minutes: 90, shots: 2, keyPasses: 2, passes: 38, rating: '7.1' } },
    { id: `${tag}-9`, name: 'Winger #7', jersey: '7', position: 'RW', formationPlace: 9, isStarter: true, stats: { minutes: 78, shots: 2, passes: 25, rating: '6.7' } },
    { id: `${tag}-10`, name: 'Forward #9', jersey: '9', position: 'ST', formationPlace: 10, isStarter: true, stats: { minutes: 90, shots: 3, shotsOnTarget: 1, passes: 18, rating: '6.9' } },
    { id: `${tag}-11`, name: 'Winger #11', jersey: '11', position: 'LW', formationPlace: 11, isStarter: true, stats: { minutes: 74, shots: 1, passes: 22, rating: '6.6' } },
  ];
}

export function buildArabMatchDetailFallback(
  homeName: string,
  awayName: string
): Partial<MatchDetailResponse> {
  const homeIsNahd = homeName.toLowerCase().includes('hussein dey');
  const awayIsNahd = awayName.toLowerCase().includes('hussein dey');

  const homePlayers = buildGenericSquad(homeName, homeIsNahd);
  const awayPlayers = buildGenericSquad(awayName, awayIsNahd);

  const homeCoach: CoachInfo = homeIsNahd
    ? {
        name: 'Lakhdar Adjali',
        nameAr: 'لخضر عجالي',
        nationality: 'Algeria',
        club: homeName,
        formation: '4-2-3-1',
      }
    : {
        name: `${translateArabTeam(homeName)} Coach`,
        nameAr: `مدرب ${translateArabTeam(homeName)}`,
        club: homeName,
        formation: '4-3-3',
      };

  const awayCoach: CoachInfo = awayIsNahd
    ? {
        name: 'Lakhdar Adjali',
        nameAr: 'لخضر عجالي',
        nationality: 'Algeria',
        club: awayName,
        formation: '4-2-3-1',
      }
    : {
        name: `${translateArabTeam(awayName)} Coach`,
        nameAr: `مدرب ${translateArabTeam(awayName)}`,
        club: awayName,
        formation: '4-3-3',
      };

  return {
    homeLineup: homePlayers.filter((p) => p.isStarter).map((p) => p.name),
    awayLineup: awayPlayers.filter((p) => p.isStarter).map((p) => p.name),
    homeLineupPlayers: homePlayers,
    awayLineupPlayers: awayPlayers,
    homeFormation: homeCoach.formation,
    awayFormation: awayCoach.formation,
    homeCoach,
    awayCoach,
    referee: homeIsNahd || awayIsNahd ? 'Lahlou Benbraham' : undefined,
  };
}
