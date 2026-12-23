import type { AppLang } from '../i18n/translations';

export interface FanProfileDoc {
  uid: string;
  displayName: string;
  favoriteClub: string;
  favoriteClubAr: string;
}

export interface FanBadgeInfo {
  id: 'champion' | 'podium' | 'sniper' | 'active';
  labelAr: string;
  labelFr: string;
  labelEn: string;
  tone: 'amber' | 'emerald' | 'sky';
}

export function getBadgeLabel(badge: FanBadgeInfo, lang: AppLang): string {
  return lang === 'ar' ? badge.labelAr : lang === 'fr' ? badge.labelFr : badge.labelEn;
}

export function computeUserBadges(stats: {
  rank?: number;
  exact?: number;
  totalPicks?: number;
}): FanBadgeInfo[] {
  const badges: FanBadgeInfo[] = [];
  if (stats.rank === 1 && (stats.totalPicks ?? 0) > 0) {
    badges.push({
      id: 'champion',
      labelAr: 'متصدر الترتيب',
      labelFr: 'N°1',
      labelEn: '#1 Leader',
      tone: 'amber',
    });
  } else if (stats.rank && stats.rank <= 3 && (stats.totalPicks ?? 0) > 0) {
    badges.push({
      id: 'podium',
      labelAr: 'منصة التتويج',
      labelFr: 'Top 3',
      labelEn: 'Top 3',
      tone: 'amber',
    });
  }
  if ((stats.exact ?? 0) >= 1) {
    badges.push({
      id: 'sniper',
      labelAr: 'توقع ذهبي',
      labelFr: 'Score Exact',
      labelEn: 'Exact Hit',
      tone: 'emerald',
    });
  }
  if ((stats.totalPicks ?? 0) >= 3) {
    badges.push({
      id: 'active',
      labelAr: 'مشارك نشط',
      labelFr: 'Actif',
      labelEn: 'Active Fan',
      tone: 'sky',
    });
  }
  return badges;
}

export const POPULAR_FAN_CLUBS: Array<{ name: string; nameAr: string }> = [
  { name: 'Algeria', nameAr: 'المنتخب الجزائري' },
  { name: 'MC Alger', nameAr: 'مولودية الجزائر' },
  { name: 'CR Belouizdad', nameAr: 'شباب بلوزداد' },
  { name: 'USM Alger', nameAr: 'اتحاد العاصمة' },
  { name: 'JS Kabylie', nameAr: 'شبيبة القبائل' },
  { name: 'ES Sétif', nameAr: 'وفاق سطيف' },
  { name: 'CS Constantine', nameAr: 'شباب قسنطينة' },
  { name: 'MC Oran', nameAr: 'مولودية وهران' },
  { name: 'JS Saoura', nameAr: 'شبيبة الساورة' },
  { name: 'Olympique Akbou', nameAr: 'أولمبيك أقبو' },
  { name: 'ASO Chlef', nameAr: 'أولمبي الشلف' },
  { name: 'Real Madrid', nameAr: 'ريال مدريد' },
  { name: 'Barcelona', nameAr: 'برشلونة' },
  { name: 'Manchester City', nameAr: 'مانشستر سيتي' },
  { name: 'Liverpool', nameAr: 'ليفربول' },
  { name: 'Arsenal', nameAr: 'أرسنال' },
  { name: 'Paris Saint-Germain', nameAr: 'باريس سان جيرمان' },
  { name: 'AC Milan', nameAr: 'إي سي ميلان' },
  { name: 'Inter Milan', nameAr: 'إنتر ميلان' },
  { name: 'Bayern Munich', nameAr: 'بايرن ميونخ' },
  { name: 'Al-Ahli', nameAr: 'الأهلي السعودي' },
  { name: 'Al-Hilal', nameAr: 'الهلال السعودي' },
];
