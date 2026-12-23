export interface ClubBadgePalette {
  primary: string;
  secondary: string;
  cityAr: string;
  cityEn: string;
}

export const CLUB_PALETTES: Record<string, ClubBadgePalette> = {
  'MC Alger': { primary: '#047857', secondary: '#D21034', cityAr: 'الجزائر', cityEn: 'Algiers' },
  'CR Belouizdad': { primary: '#D21034', secondary: '#FFFFFF', cityAr: 'الجزائر', cityEn: 'Algiers' },
  'USM Alger': { primary: '#B91C1C', secondary: '#111827', cityAr: 'الجزائر', cityEn: 'Algiers' },
  'JS Kabylie': { primary: '#EAB308', secondary: '#15803D', cityAr: 'تيزي وزو', cityEn: 'Tizi Ouzou' },
  'ES Sétif': { primary: '#111827', secondary: '#F8FAFC', cityAr: 'سطيف', cityEn: 'Sétif' },
  'CS Constantine': { primary: '#166534', secondary: '#111827', cityAr: 'قسنطينة', cityEn: 'Constantine' },
  'MC Oran': { primary: '#DC2626', secondary: '#FFFFFF', cityAr: 'وهران', cityEn: 'Oran' },
  'JS Saoura': { primary: '#15803D', secondary: '#FACC15', cityAr: 'بشار', cityEn: 'Béchar' },
  'Olympique Akbou': { primary: '#0284C7', secondary: '#FFFFFF', cityAr: 'أقبو', cityEn: 'Akbou' },
  'MB Rouissat': { primary: '#15803D', secondary: '#FFFFFF', cityAr: 'ورقلة', cityEn: 'Ouargla' },
  'NA Hussein Dey': { primary: '#D21034', secondary: '#FACC15', cityAr: 'حسين داي · الجزائر', cityEn: 'Hussein Dey, Algiers' },
  'RC Kouba': { primary: '#15803D', secondary: '#FFFFFF', cityAr: 'القبة · الجزائر', cityEn: 'Kouba, Algiers' },
  'USM El Harrach': { primary: '#FACC15', secondary: '#111827', cityAr: 'الحراش · الجزائر', cityEn: 'El Harrach, Algiers' },
  'ES Mostaganem': { primary: '#15803D', secondary: '#FFFFFF', cityAr: 'مستغانم', cityEn: 'Mostaganem' },
  'JS El Biar': { primary: '#DC2626', secondary: '#1E3A8A', cityAr: 'الأبيار', cityEn: 'El Biar' },
  'ES Ben Aknoun': { primary: '#B91C1C', secondary: '#FFFFFF', cityAr: 'بن عكنون', cityEn: 'Ben Aknoun' },
  'CR Témouchent': { primary: '#DC2626', secondary: '#111827', cityAr: 'عين تموشنت', cityEn: 'Aïn Témouchent' },
  'ASO Chlef': { primary: '#DC2626', secondary: '#FFFFFF', cityAr: 'الشلف', cityEn: 'Chlef' },
  'USM Khenchela': { primary: '#111827', secondary: '#FFFFFF', cityAr: 'خنشلة', cityEn: 'Khenchela' },
  'US Biskra': { primary: '#15803D', secondary: '#FFFFFF', cityAr: 'بسكرة', cityEn: 'Biskra' },
  Algeria: { primary: '#047857', secondary: '#D21034', cityAr: 'الجزائر', cityEn: 'Algeria' },
  Senegal: { primary: '#15803D', secondary: '#FACC15', cityAr: 'السنغال', cityEn: 'Senegal' },
  'Real Madrid': { primary: '#1E3A8A', secondary: '#F59E0B', cityAr: 'مدريد', cityEn: 'Madrid' },
  Barcelona: { primary: '#1D4ED8', secondary: '#B91C1C', cityAr: 'برشلونة', cityEn: 'Barcelona' },
  'Manchester City': { primary: '#38BDF8', secondary: '#0F172A', cityAr: 'مانشستر', cityEn: 'Manchester' },
  'Paris Saint-Germain': { primary: '#0F172A', secondary: '#DC2626', cityAr: 'باريس', cityEn: 'Paris' },
};

export interface AlgerianStarProfile {
  name: string;
  nameAr: string;
  positionAr: string;
  positionEn: string;
  club: string;
  clubAr: string;
  number: string;
}

export const ALGERIAN_STARS: AlgerianStarProfile[] = [
  {
    name: 'Riyad Mahrez',
    nameAr: 'رياض محرز',
    positionAr: 'جناح أيمن · القائد',
    positionEn: 'Right Winger · Captain',
    club: 'Al-Shamal SC',
    clubAr: 'الشمال القطري',
    number: '7',
  },
  {
    name: 'Mohamed Amoura',
    nameAr: 'محمد أمين عمورة',
    positionAr: 'مهاجم',
    positionEn: 'Forward',
    club: 'OGC Nice',
    clubAr: 'نيس الفرنسي',
    number: '18',
  },
  {
    name: 'Rayan Aït-Nouri',
    nameAr: 'ريان آيت نوري',
    positionAr: 'ظهير أيسر',
    positionEn: 'Left Back',
    club: 'Manchester City',
    clubAr: 'مانشستر سيتي',
    number: '21',
  },
  {
    name: 'Amine Gouiri',
    nameAr: 'أمين غويري',
    positionAr: 'مهاجم',
    positionEn: 'Forward',
    club: 'Olympique Marseille',
    clubAr: 'أولمبيك مارسيليا',
    number: '9',
  },
  {
    name: 'Ibrahim Maza',
    nameAr: 'إبراهيم مازة',
    positionAr: 'صانع ألعاب',
    positionEn: 'Attacking Midfielder',
    club: 'Bayer Leverkusen',
    clubAr: 'باير ليفركوزن',
    number: '10',
  },
  {
    name: 'Anis Hadj Moussa',
    nameAr: 'أنيس حاج موسى',
    positionAr: 'جناح أيمن',
    positionEn: 'Right Winger',
    club: 'Feyenoord',
    clubAr: 'فاينورد',
    number: '23',
  },
  {
    name: 'Ramy Bensebaïni',
    nameAr: 'رامي بن سبعيني',
    positionAr: 'مدافع',
    positionEn: 'Defender',
    club: 'Borussia Dortmund',
    clubAr: 'بوروسيا دورتموند',
    number: '5',
  },
  {
    name: 'Jaouen Hadjam',
    nameAr: 'جوان حجام',
    positionAr: 'ظهير أيسر',
    positionEn: 'Left Back',
    club: 'Brighton',
    clubAr: 'برايتون',
    number: '3',
  },
  {
    name: 'Ismaël Bennacer',
    nameAr: 'إسماعيل بن ناصر',
    positionAr: 'وسط ميدان',
    positionEn: 'Midfielder',
    club: 'Al-Gharafa SC',
    clubAr: 'الغرافة القطري',
    number: '4',
  },
  {
    name: 'Hicham Boudaoui',
    nameAr: 'هشام بوداوي',
    positionAr: 'وسط ميدان',
    positionEn: 'Midfielder',
    club: 'OGC Nice',
    clubAr: 'نيس الفرنسي',
    number: '6',
  },
  {
    name: 'Farès Chaïbi',
    nameAr: 'فارس شايبي',
    positionAr: 'وسط هجومي',
    positionEn: 'Attacking Midfielder',
    club: 'Eintracht Frankfurt',
    clubAr: 'آينتراخت فرانكفورت',
    number: '8',
  },
  {
    name: 'Rafik Belghali',
    nameAr: 'رفيق بلغالي',
    positionAr: 'ظهير أيمن',
    positionEn: 'Right Back',
    club: 'Torino',
    clubAr: 'تورينو',
    number: '2',
  },
];

export const LOCAL_CREST_MAP: Record<string, string> = {
  'JS Kabylie': '/crests/jsk.png',
  'Olympique Akbou': '/crests/oa.svg',
  'USM Alger': '/crests/usma.png',
  'CR Belouizdad': '/crests/crb.png',
  'MC Alger': '/crests/mca.png',
  'MC Algiers': '/crests/mca.png',
  'MB Rouissat': '/crests/mbr.png',
  'MC Oran': '/crests/mco.png',
  'JS El Biar': '/crests/jseb.png',
  'ES Sétif': '/crests/ess.png',
  'ES Setif': '/crests/ess.png',
  'CS Constantine': '/crests/csc.png',
  'ES Ben Aknoun': '/crests/esba.png',
  'CR Témouchent': '/crests/crt.png',
  'CR Temouchent': '/crests/crt.png',
  'JS Saoura': '/crests/jss.png',
  'ASO Chlef': '/crests/aso.png',
  'USM Khenchela': '/crests/usmk.png',
  'US Biskra': '/crests/usb.png',
  Algeria: '/crests/alg.png',
  'Algeria National Team': '/crests/alg.png',
  'Real Madrid': '/crests/rma.png',
  'Real Madrid CF': '/crests/rma.png',
  Barcelona: '/crests/bar.png',
  'FC Barcelona': '/crests/bar.png',
};

const LOWER_CREST_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(LOCAL_CREST_MAP).map(([k, v]) => [k.toLowerCase(), v])
);

export function resolveLocalCrest(name?: string): string | undefined {
  if (!name) return undefined;
  return LOCAL_CREST_MAP[name] || LOWER_CREST_MAP[name.trim().toLowerCase()];
}

export const QUICK_PICK_CLUBS = [
  { id: 'mca', name: 'MC Alger', nameAr: 'مولودية الجزائر', shortName: 'MCA', logo: '/crests/mca.png' },
  { id: 'crb', name: 'CR Belouizdad', nameAr: 'شباب بلوزداد', shortName: 'CRB', logo: '/crests/crb.png' },
  { id: 'jsk', name: 'JS Kabylie', nameAr: 'شبيبة القبائل', shortName: 'JSK', logo: '/crests/jsk.png' },
  { id: 'usma', name: 'USM Alger', nameAr: 'اتحاد العاصمة', shortName: 'USMA', logo: '/crests/usma.png' },
  { id: 'ess', name: 'ES Sétif', nameAr: 'وفاق سطيف', shortName: 'ESS', logo: '/crests/ess.png' },
  { id: 'alg', name: 'Algeria', nameAr: 'المنتخب الجزائري', shortName: 'ALG', logo: '/crests/alg.png' },
  { id: 'rma', name: 'Real Madrid', nameAr: 'ريال مدريد', shortName: 'RMA', logo: '/crests/rma.png' },
  { id: 'bar', name: 'Barcelona', nameAr: 'برشلونة', shortName: 'BAR', logo: '/crests/bar.png' },
];
