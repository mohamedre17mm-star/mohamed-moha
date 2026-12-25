import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Globe2,
  Layers,
  Newspaper,
  Search,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import { loadStandingsWithFallback } from '../services/sportsClientApi';
import { matchesSearchQuery } from '../utils/searchNormalize';
import type { LeagueId, MatchItem, StandingRow } from '../types/sports';
import { ClubBadge } from './ClubBadge';
import type { EntityDetailPayload } from './EntityDetailModal';
import { LeagueLogo } from './LeagueLogo';
import type { LeagueHubMode } from './StandingsView';

export type LeagueGroupKey = 'all' | 'dz' | 'top5' | 'europe' | 'africa' | 'world' | 'arab';

interface CompetitionEntry {
  id: Exclude<LeagueId, 'all'>;
  ar: string;
  fr: string;
  en: string;
  countryAr: string;
  countryFr: string;
  countryEn: string;
  tag: string;
}

export interface CompetitionGroup {
  key: Exclude<LeagueGroupKey, 'all'>;
  titleAr: string;
  titleFr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleFr: string;
  subtitleEn: string;
  accent: string;
  items: CompetitionEntry[];
}

export const COMPETITION_GROUPS: CompetitionGroup[] = [
  {
    key: 'dz',
    titleAr: 'الجزائر · الدوريات والمنتخب',
    titleFr: 'Algérie · Ligues & Sélection',
    titleEn: 'Algeria · Leagues & National Team',
    subtitleAr: 'الرابطة الأولى والثانية المحترفتان والمنتخب الوطني الجزائري',
    subtitleFr: 'Ligue 1, Ligue 2 algériennes et les Fennecs',
    subtitleEn: 'Algerian Ligue 1, Ligue 2 and the National Team',
    accent: 'text-[#1D4ED8] dark:text-[#38BDF8]',
    items: [
      {
        id: 'dz.1',
        ar: 'الدوري الجزائري الأول',
        fr: 'Ligue 1 Mobilis',
        en: 'Algerian Ligue 1',
        countryAr: 'الجزائر',
        countryFr: 'Algérie',
        countryEn: 'Algeria',
        tag: 'DZ1',
      },
      {
        id: 'dz.2',
        ar: 'الدوري الجزائري الثاني',
        fr: 'Ligue 2 Algérie',
        en: 'Algerian Ligue 2',
        countryAr: 'الجزائر',
        countryFr: 'Algérie',
        countryEn: 'Algeria',
        tag: 'DZ2',
      },
      {
        id: 'algeria.nt',
        ar: 'المنتخب الوطني الجزائري',
        fr: 'Algérie (EN)',
        en: 'Algeria National Team',
        countryAr: 'الجزائر',
        countryFr: 'Algérie',
        countryEn: 'Algeria',
        tag: 'FEN',
      },
    ],
  },
  {
    key: 'top5',
    titleAr: 'الدوريات الأوروبية الكبرى',
    titleFr: 'Top 5 Championnats Européens',
    titleEn: 'Top 5 European Leagues',
    subtitleAr: 'أقوى خمسة دوريات محلية في العالم في صفحة واحدة',
    subtitleFr: 'Les cinq plus grands championnats nationaux réunis',
    subtitleEn: 'The five premier domestic leagues together',
    accent: 'text-[#0A1628] dark:text-white',
    items: [
      {
        id: 'eng.1',
        ar: 'الدوري الإنجليزي الممتاز',
        fr: 'Premier League',
        en: 'Premier League',
        countryAr: 'إنجلترا',
        countryFr: 'Angleterre',
        countryEn: 'England',
        tag: 'ENG',
      },
      {
        id: 'esp.1',
        ar: 'الدوري الإسباني',
        fr: 'La Liga',
        en: 'La Liga',
        countryAr: 'إسبانيا',
        countryFr: 'Espagne',
        countryEn: 'Spain',
        tag: 'ESP',
      },
      {
        id: 'ita.1',
        ar: 'الدوري الإيطالي',
        fr: 'Serie A',
        en: 'Serie A',
        countryAr: 'إيطاليا',
        countryFr: 'Italie',
        countryEn: 'Italy',
        tag: 'ITA',
      },
      {
        id: 'ger.1',
        ar: 'الدوري الألماني',
        fr: 'Bundesliga',
        en: 'Bundesliga',
        countryAr: 'ألمانيا',
        countryFr: 'Allemagne',
        countryEn: 'Germany',
        tag: 'GER',
      },
      {
        id: 'fra.1',
        ar: 'الدوري الفرنسي',
        fr: 'Ligue 1 France',
        en: 'Ligue 1 France',
        countryAr: 'فرنسا',
        countryFr: 'France',
        countryEn: 'France',
        tag: 'FRA',
      },
    ],
  },
  {
    key: 'europe',
    titleAr: 'المسابقات والكؤوس الأوروبية',
    titleFr: 'Compétitions & Coupes d’Europe',
    titleEn: 'European Competitions & Cups',
    subtitleAr: 'دوري الأبطال والدوري الأوروبي والمؤتمر والكؤوس الكبرى',
    subtitleFr: 'Ligue des Champions, Europa, Conférence et coupes',
    subtitleEn: 'Champions League, Europa, Conference and major cups',
    accent: 'text-[#1D4ED8] dark:text-[#7DD3FC]',
    items: [
      {
        id: 'uefa.champions',
        ar: 'دوري أبطال أوروبا',
        fr: 'Ligue des Champions',
        en: 'UEFA Champions League',
        countryAr: 'أوروبا',
        countryFr: 'Europe',
        countryEn: 'Europe',
        tag: 'UCL',
      },
      {
        id: 'uefa.europa',
        ar: 'الدوري الأوروبي',
        fr: 'Ligue Europa',
        en: 'UEFA Europa League',
        countryAr: 'أوروبا',
        countryFr: 'Europe',
        countryEn: 'Europe',
        tag: 'UEL',
      },
      {
        id: 'uefa.europa.conf',
        ar: 'دوري المؤتمر الأوروبي',
        fr: 'Ligue Conférence',
        en: 'Conference League',
        countryAr: 'أوروبا',
        countryFr: 'Europe',
        countryEn: 'Europe',
        tag: 'UECL',
      },
      {
        id: 'eng.fa',
        ar: 'كأس الاتحاد الإنجليزي',
        fr: 'FA Cup',
        en: 'FA Cup',
        countryAr: 'إنجلترا',
        countryFr: 'Angleterre',
        countryEn: 'England',
        tag: 'FAC',
      },
      {
        id: 'esp.copa_del_rey',
        ar: 'كأس ملك إسبانيا',
        fr: 'Copa del Rey',
        en: 'Copa del Rey',
        countryAr: 'إسبانيا',
        countryFr: 'Espagne',
        countryEn: 'Spain',
        tag: 'CDR',
      },
      {
        id: 'ita.coppa_italia',
        ar: 'كأس إيطاليا',
        fr: 'Coppa Italia',
        en: 'Coppa Italia',
        countryAr: 'إيطاليا',
        countryFr: 'Italie',
        countryEn: 'Italy',
        tag: 'COP',
      },
      {
        id: 'ger.dfb_pokal',
        ar: 'كأس ألمانيا',
        fr: 'DFB-Pokal',
        en: 'DFB-Pokal',
        countryAr: 'ألمانيا',
        countryFr: 'Allemagne',
        countryEn: 'Germany',
        tag: 'DFB',
      },
      {
        id: 'uefa.super_cup',
        ar: 'كأس السوبر الأوروبي',
        fr: 'Supercoupe UEFA',
        en: 'UEFA Super Cup',
        countryAr: 'أوروبا',
        countryFr: 'Europe',
        countryEn: 'Europe',
        tag: 'USC',
      },
      {
        id: 'uefa.nations',
        ar: 'دوري الأمم الأوروبية',
        fr: 'Ligue des Nations',
        en: 'UEFA Nations League',
        countryAr: 'أوروبا',
        countryFr: 'Europe',
        countryEn: 'Europe',
        tag: 'UNL',
      },
      {
        id: 'esp.super_cup',
        ar: 'كأس السوبر الإسباني',
        fr: 'Supercoupe d’Espagne',
        en: 'Supercopa de España',
        countryAr: 'إسبانيا',
        countryFr: 'Espagne',
        countryEn: 'Spain',
        tag: 'SCE',
      },
      {
        id: 'ita.super_cup',
        ar: 'كأس السوبر الإيطالي',
        fr: 'Supercoupe d’Italie',
        en: 'Supercoppa Italiana',
        countryAr: 'إيطاليا',
        countryFr: 'Italie',
        countryEn: 'Italy',
        tag: 'SCI',
      },
      {
        id: 'fra.coupe_de_france',
        ar: 'كأس فرنسا',
        fr: 'Coupe de France',
        en: 'Coupe de France',
        countryAr: 'فرنسا',
        countryFr: 'France',
        countryEn: 'France',
        tag: 'CDF',
      },
    ],
  },
  {
    key: 'africa',
    titleAr: 'المسابقات الأفريقية',
    titleFr: 'Compétitions Africaines',
    titleEn: 'African Competitions',
    subtitleAr: 'بطولات الأندية والمنتخبات القارية تحت مظلة الكاف',
    subtitleFr: 'Tournois CAF des clubs et des sélections',
    subtitleEn: 'CAF club tournaments and continental nations cup',
    accent: 'text-[#BE123C] dark:text-[#FB7185]',
    items: [
      {
        id: 'caf.champions',
        ar: 'دوري أبطال أفريقيا',
        fr: 'Ligue des Champions CAF',
        en: 'CAF Champions League',
        countryAr: 'أفريقيا',
        countryFr: 'Afrique',
        countryEn: 'Africa',
        tag: 'CCL',
      },
      {
        id: 'caf.confed',
        ar: 'كأس الكونفدرالية الأفريقية',
        fr: 'Coupe de la Confédération',
        en: 'CAF Confederation Cup',
        countryAr: 'أفريقيا',
        countryFr: 'Afrique',
        countryEn: 'Africa',
        tag: 'CCC',
      },
      {
        id: 'caf.nations',
        ar: 'كأس أمم أفريقيا',
        fr: 'Coupe d’Afrique (CAN)',
        en: 'AFCON',
        countryAr: 'أفريقيا',
        countryFr: 'Afrique',
        countryEn: 'Africa',
        tag: 'CAN',
      },
    ],
  },
  {
    key: 'world',
    titleAr: 'المسابقات العالمية والأمريكية',
    titleFr: 'Compétitions Mondiales & Amériques',
    titleEn: 'World & Americas Competitions',
    subtitleAr: 'كأس العالم والدوريات الكبرى في البرازيل والأرجنتين وأمريكا',
    subtitleFr: 'Coupe du Monde, Brasileirão, Argentine et MLS',
    subtitleEn: 'World Cup, Brasileirão, Argentine Primera and MLS',
    accent: 'text-[#1D4ED8] dark:text-[#38BDF8]',
    items: [
      {
        id: 'fifa.world',
        ar: 'كأس العالم والتصفيات',
        fr: 'Coupe du Monde',
        en: 'FIFA World Cup',
        countryAr: 'العالم',
        countryFr: 'Monde',
        countryEn: 'World',
        tag: 'WC',
      },
      {
        id: 'bra.1',
        ar: 'الدوري البرازيلي',
        fr: 'Brasileirão',
        en: 'Brasileirão',
        countryAr: 'البرازيل',
        countryFr: 'Brésil',
        countryEn: 'Brazil',
        tag: 'BRA',
      },
      {
        id: 'arg.1',
        ar: 'الدوري الأرجنتيني',
        fr: 'Liga Argentina',
        en: 'Argentine Primera',
        countryAr: 'الأرجنتين',
        countryFr: 'Argentine',
        countryEn: 'Argentina',
        tag: 'ARG',
      },
      {
        id: 'usa.1',
        ar: 'الدوري الأمريكي MLS',
        fr: 'MLS',
        en: 'MLS',
        countryAr: 'أمريكا',
        countryFr: 'États-Unis',
        countryEn: 'USA',
        tag: 'MLS',
      },
      {
        id: 'fifa.cwc',
        ar: 'كأس العالم للأندية',
        fr: 'Coupe du Monde des Clubs',
        en: 'FIFA Club World Cup',
        countryAr: 'العالم',
        countryFr: 'Monde',
        countryEn: 'World',
        tag: 'CWC',
      },
      {
        id: 'afc.champions',
        ar: 'دوري أبطال آسيا للنخبة',
        fr: 'Ligue des Champions AFC',
        en: 'AFC Champions League',
        countryAr: 'آسيا',
        countryFr: 'Asie',
        countryEn: 'Asia',
        tag: 'ACL',
      },
      {
        id: 'conmebol.libertadores',
        ar: 'كوبا ليبرتادوريس',
        fr: 'Copa Libertadores',
        en: 'Copa Libertadores',
        countryAr: 'أمريكا الجنوبية',
        countryFr: 'Amérique du Sud',
        countryEn: 'South America',
        tag: 'LIB',
      },
    ],
  },
  {
    key: 'arab',
    titleAr: 'المسابقات العربية',
    titleFr: 'Championnats Arabes',
    titleEn: 'Arab Competitions',
    subtitleAr: 'أقوى البطولات العربية: الجزائري، السعودي، المصري، التونسي، المغربي والقطري',
    subtitleFr: 'Algérie, Saudi Pro, Égypte, Tunisie, Botola Pro et Qatar',
    subtitleEn: 'Algeria, Saudi Pro, Egypt, Tunisia, Morocco and Qatar leagues',
    accent: 'text-[#BE123C] dark:text-[#FB7185]',
    items: [
      {
        id: 'dz.1',
        ar: 'الرابطة المحترفة 1 الجزائرية',
        fr: 'Ligue 1 Mobilis',
        en: 'Ligue 1 Mobilis',
        countryAr: 'الجزائر',
        countryFr: 'Algérie',
        countryEn: 'Algeria',
        tag: 'ALG',
      },
      {
        id: 'sau.1',
        ar: 'دوري روشن السعودي',
        fr: 'Saudi Pro League',
        en: 'Saudi Pro League',
        countryAr: 'السعودية',
        countryFr: 'Arabie Saoudite',
        countryEn: 'Saudi Arabia',
        tag: 'KSA',
      },
      {
        id: 'egy.1',
        ar: 'الدوري المصري الممتاز',
        fr: 'Égypte Premier League',
        en: 'Egyptian Premier League',
        countryAr: 'مصر',
        countryFr: 'Égypte',
        countryEn: 'Egypt',
        tag: 'EGY',
      },
      {
        id: 'tun.1',
        ar: 'الدوري التونسي الممتاز',
        fr: 'Ligue 1 Tunisie',
        en: 'Tunisian Ligue 1',
        countryAr: 'تونس',
        countryFr: 'Tunisie',
        countryEn: 'Tunisia',
        tag: 'TUN',
      },
      {
        id: 'mar.1',
        ar: 'البطولة المغربية الاحترافية',
        fr: 'Botola Pro Maroc',
        en: 'Botola Pro Morocco',
        countryAr: 'المغرب',
        countryFr: 'Maroc',
        countryEn: 'Morocco',
        tag: 'MAR',
      },
      {
        id: 'qat.1',
        ar: 'دوري نجوم قطر',
        fr: 'Qatar Stars League',
        en: 'Qatar Stars League',
        countryAr: 'قطر',
        countryFr: 'Qatar',
        countryEn: 'Qatar',
        tag: 'QAT',
      },
    ],
  },
];

interface LeaguesHubViewProps {
  lang: AppLang;
  matches: MatchItem[];
  heroImageSrc: string;
  initialGroup?: LeagueGroupKey;
  onSelectLeagueMatches: (leagueId: LeagueId) => void;
  onOpenLeagueSchedule?: (leagueId: Exclude<LeagueId, 'all'>) => void;
  onOpenLeagueDetail: (leagueId: Exclude<LeagueId, 'all'>, mode: LeagueHubMode) => void;
  onOpenMatch: (match: MatchItem) => void;
  onSelectEntity?: (entity: EntityDetailPayload) => void;
  onOpenFullStandings: () => void;
}

export function LeaguesHubView({
  lang,
  matches,
  heroImageSrc,
  initialGroup = 'all',
  onSelectLeagueMatches,
  onOpenLeagueSchedule,
  onOpenLeagueDetail,
  onOpenMatch,
  onSelectEntity,
  onOpenFullStandings,
}: LeaguesHubViewProps) {
  const isAr = lang === 'ar';
  const [activeGroup, setActiveGroup] = useState<LeagueGroupKey>(initialGroup);
  const [query, setQuery] = useState('');
  const [showAllSnapshots, setShowAllSnapshots] = useState(false);
  const [standingsMap, setStandingsMap] = useState<Record<string, StandingRow[]>>({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const [expandedLeagueId, setExpandedLeagueId] = useState<string | null>(null);

  useEffect(() => {
    setActiveGroup(initialGroup);
  }, [initialGroup]);

  const loadSnapshot = useCallback(
    async (leagueId: Exclude<LeagueId, 'all'>) => {
      if (standingsMap[leagueId] || loadingMap[leagueId]) return;
      setLoadingMap((prev) => ({ ...prev, [leagueId]: true }));
      try {
        const res = await loadStandingsWithFallback(leagueId);
        setStandingsMap((prev) => ({
          ...prev,
          [leagueId]: (res.rows || []).slice(0, 4),
        }));
      } catch {
        setStandingsMap((prev) => ({ ...prev, [leagueId]: [] }));
      } finally {
        setLoadingMap((prev) => ({ ...prev, [leagueId]: false }));
      }
    },
    [standingsMap, loadingMap]
  );

  // Batch load top-4 snapshots for visible leagues when user clicks "عرض الترتيب معاً"
  useEffect(() => {
    if (!showAllSnapshots) return;
    const priorityIds: Array<Exclude<LeagueId, 'all'>> = [
      'dz.1',
      'dz.2',
      'eng.1',
      'esp.1',
      'ita.1',
      'ger.1',
      'fra.1',
      'uefa.champions',
      'uefa.europa',
      'caf.champions',
      'sau.1',
      'egy.1',
      'tun.1',
      'mar.1',
    ];
    let cancelled = false;
    const run = async () => {
      const targetIds = priorityIds.filter((id) => !standingsMap[id]);
      const chunks: Array<Array<Exclude<LeagueId, 'all'>>> = [];
      for (let i = 0; i < targetIds.length; i += 4) {
        chunks.push(targetIds.slice(i, i + 4));
      }
      for (const chunk of chunks) {
        if (cancelled) break;
        await Promise.all(chunk.map((id) => loadSnapshot(id)));
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAllSnapshots]);

  const countsByLeague = useMemo(() => {
    const map = new Map<string, { total: number; live: number; fixtures: MatchItem[] }>();
    for (const m of matches) {
      const existing = map.get(m.leagueId) || { total: 0, live: 0, fixtures: [] };
      existing.total += 1;
      if (m.status === 'live') existing.live += 1;
      if (existing.fixtures.length < 3) existing.fixtures.push(m);
      map.set(m.leagueId, existing);
    }
    return map;
  }, [matches]);

  const totalCompetitions = useMemo(
    () => COMPETITION_GROUPS.reduce((sum, g) => sum + g.items.length, 0),
    []
  );

  const totalLiveGames = useMemo(
    () => matches.filter((m) => m.status === 'live').length,
    [matches]
  );

  const visibleGroups = useMemo(() => {
    const q = query.trim();
    const isSearching = q.length > 0;
    return COMPETITION_GROUPS.filter(
      (g) => isSearching || activeGroup === 'all' || g.key === activeGroup
    )
      .map((g) => ({
        ...g,
        items: g.items.filter((item) => {
          if (!isSearching) return true;
          const hay = `${item.ar} ${item.fr} ${item.en} ${item.countryAr} ${item.countryFr} ${item.countryEn} ${item.tag}`;
          return matchesSearchQuery(hay, q);
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [activeGroup, query]);

  const DirArrow = isAr ? ArrowLeft : ArrowRight;

  const groupTabs: Array<{ key: LeagueGroupKey; label: string }> = [
    { key: 'all', label: isAr ? 'الكل معاً' : lang === 'fr' ? 'Toutes' : 'All Together' },
    { key: 'dz', label: isAr ? 'الجزائر' : lang === 'fr' ? 'Algérie' : 'Algeria' },
    { key: 'top5', label: isAr ? 'الدوريات الكبرى' : lang === 'fr' ? 'Top 5' : 'Top 5' },
    { key: 'europe', label: isAr ? 'أوروبا' : lang === 'fr' ? 'Europe' : 'Europe' },
    { key: 'africa', label: isAr ? 'أفريقيا' : lang === 'fr' ? 'Afrique' : 'Africa' },
    { key: 'world', label: isAr ? 'العالم' : lang === 'fr' ? 'Monde' : 'World' },
    { key: 'arab', label: isAr ? 'العرب' : lang === 'fr' ? 'Arabe' : 'Arab' },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-6">
      {/* Editorial Header Banner */}
      <div className="relative rounded-2xl overflow-hidden bg-[#070D19] border border-slate-200/85 dark:border-white/[0.1] min-h-[190px] sm:min-h-[210px] flex flex-col justify-between">
        <img
          src={heroImageSrc}
          alt={isAr ? 'كأس البطولات العالمية والأفريقية والعربية' : 'Championship trophy'}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#070D19] via-[#070D19]/70 to-[#070D19]/35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-l from-[#070D19]/85 via-[#070D19]/35 to-transparent"
        />

        <div className="relative z-10 p-5 sm:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="text-[11px] font-extrabold tracking-widest uppercase text-[#38BDF8]">
              {isAr
                ? 'مركز البطولات الموحّد · ضغطة واحدة'
                : lang === 'fr'
                ? 'Portail unifié des compétitions'
                : 'Unified Competitions Hub'}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-white leading-tight">
              {isAr
                ? 'كل الدوريات والبطولات معاً في شاشة واحدة'
                : lang === 'fr'
                ? 'Toutes les ligues et coupes réunies'
                : 'Every League & Tournament Together'}
            </h1>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed max-w-xl">
              {isAr
                ? 'الدوري الجزائري الأول والثاني، الدوريات الخمسة الكبرى، البطولات الأوروبية والأفريقية والعالمية والعربية — بضغطة واحدة مع الترتيب المباشر ومباريات اليوم.'
                : lang === 'fr'
                ? 'Ligue 1 et 2 d’Algérie, Top 5 européen, coupes d’Europe, d’Afrique, du Monde et championnats arabes en un seul clic.'
                : 'Algerian Ligue 1 & 2, Europe’s Top 5, UEFA, CAF, World Cup and Arab competitions accessible together in one tap.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowAllSnapshots((v) => !v)}
              className={`min-h-[46px] px-5 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                showAllSnapshots
                  ? 'bg-[#E11D48] text-white'
                  : 'bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#070D19]'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>
                {showAllSnapshots
                  ? isAr
                    ? 'إخفاء الترتيب المختصر'
                    : 'Hide Live Snapshots'
                  : isAr
                  ? 'عرض الترتيب للجميع معاً'
                  : lang === 'fr'
                  ? 'Afficher les classements'
                  : 'Show All Standings'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenFullStandings}
              className="min-h-[46px] px-4 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-4 h-4 text-[#38BDF8]" />
              <span>{isAr ? 'الترتيب الكامل' : lang === 'fr' ? 'Classement complet' : 'Full Tables'}</span>
            </button>
          </div>
        </div>

        {/* Inline Figures Row */}
        <div className="relative z-10 px-5 sm:px-7 py-3.5 border-t border-white/10 bg-black/30 backdrop-blur-sm flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/80">
          <span className="inline-flex items-center gap-1.5">
            <Globe2 className="w-3.5 h-3.5 text-[#38BDF8]" />
            <strong className="font-mono tabular-nums text-white">{totalCompetitions}</strong>
            <span>{isAr ? 'بطولة ودوري' : 'competitions'}</span>
          </span>
          <span className="text-white/25" aria-hidden="true">·</span>
          <span>
            <strong className="font-mono tabular-nums text-white">{COMPETITION_GROUPS.length}</strong>{' '}
            {isAr ? 'مجموعات رئيسية' : 'regions'}
          </span>
          <span className="text-white/25" aria-hidden="true">·</span>
          <span>
            <strong className="font-mono tabular-nums text-white">{matches.length}</strong>{' '}
            {isAr ? 'مباراة اليوم' : 'matches today'}
          </span>
          {totalLiveGames > 0 && (
            <>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="text-[#FB7185] font-bold">
                <strong className="font-mono tabular-nums">{totalLiveGames}</strong>{' '}
                {isAr ? 'مباشر الآن' : 'live now'}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Category Filter Strip + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {groupTabs.map((tab) => {
            const active = activeGroup === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveGroup(tab.key)}
                className={`min-h-[42px] px-4 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0A1628] text-white dark:bg-[#38BDF8] dark:text-[#070D19]'
                    : 'bg-white dark:bg-[#0F172A] text-[#526277] dark:text-[#94A3B8] border border-slate-200/80 dark:border-white/[0.08] hover:text-[#0A1628] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 lg:w-[320px] shrink-0">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              inputMode="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isAr ? 'ابحث عن دوري أو كأس...' : 'Search league or cup...'}
              aria-label={isAr ? 'ابحث عن دوري أو كأس' : 'Search league or cup'}
              className={`w-full min-h-[42px] ps-9 ${
                query.trim() ? 'pe-9' : 'pe-3'
              } rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200/85 dark:border-white/[0.09] text-xs text-[#0A1628] dark:text-white placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:focus:ring-[#38BDF8]`}
            />
            {query.trim() && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                className="w-6 h-6 rounded-full hover:bg-slate-200/80 dark:hover:bg-white/10 text-[#64748B] flex items-center justify-center absolute top-1/2 -translate-y-1/2 end-2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => onSelectLeagueMatches('all')}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#1D4ED8]/10 dark:bg-[#38BDF8]/15 text-[#1D4ED8] dark:text-[#38BDF8] text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#1D4ED8]/20"
          >
            {isAr ? 'كل المباريات' : 'All Matches'}
          </button>
        </div>
      </div>

      {/* Grouped Competition Sections — All Visible Together */}
      {visibleGroups.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-white/[0.08] p-10 text-center space-y-2">
          <p className="font-display text-base font-bold text-[#0A1628] dark:text-white">
            {isAr ? 'لا توجد بطولات مطابقة للبحث' : 'No matching competitions'}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveGroup('all');
            }}
            className="min-h-[40px] px-4 rounded-xl bg-[#0A1628] dark:bg-[#38BDF8] text-white dark:text-[#070D19] text-xs font-bold cursor-pointer mt-2"
          >
            {isAr ? 'عرض كل البطولات' : 'Show all competitions'}
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {visibleGroups.map((group) => {
            const title = isAr ? group.titleAr : lang === 'fr' ? group.titleFr : group.titleEn;
            const subtitle = isAr
              ? group.subtitleAr
              : lang === 'fr'
              ? group.subtitleFr
              : group.subtitleEn;

            return (
              <div key={group.key} className="space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-slate-200/85 dark:border-white/[0.08]">
                  <div>
                    <h2 className={`font-display text-lg sm:text-xl font-black ${group.accent}`}>
                      {title}
                    </h2>
                    <p className="text-xs text-[#526277] dark:text-[#94A3B8] mt-0.5">{subtitle}</p>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                    {group.items.length} {isAr ? 'مسابقات' : 'leagues'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {group.items.map((item) => {
                    const stats = countsByLeague.get(item.id) || {
                      total: 0,
                      live: 0,
                      fixtures: [],
                    };
                    const leagueName = isAr ? item.ar : lang === 'fr' ? item.fr : item.en;
                    const countryName = isAr
                      ? item.countryAr
                      : lang === 'fr'
                      ? item.countryFr
                      : item.countryEn;
                    const isExpanded = showAllSnapshots || expandedLeagueId === item.id;
                    const rows = standingsMap[item.id] || [];
                    const isLoadingRows = Boolean(loadingMap[item.id]);

                    return (
                      <article
                        key={item.id}
                        className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-white/[0.08] hover:border-[#1D4ED8]/45 dark:hover:border-[#38BDF8]/45 transition-colors flex flex-col overflow-hidden"
                      >
                        <div className="p-4 space-y-3 flex-1">
                          {/* Top Identity Row */}
                          <div className="flex items-start justify-between gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                onOpenLeagueSchedule
                                  ? onOpenLeagueSchedule(item.id)
                                  : onSelectLeagueMatches(item.id)
                              }
                              className="flex items-center gap-3 min-w-0 text-start cursor-pointer group"
                            >
                              <LeagueLogo
                                leagueId={item.id}
                                alt={leagueName}
                                size="lg"
                                fallbackLabel={item.tag}
                              />
                              <div className="min-w-0">
                                <h3 className="font-display text-sm sm:text-[15px] font-extrabold text-[#0A1628] dark:text-white group-hover:text-[#4F46E5] dark:group-hover:text-[#A5B4FC] leading-snug truncate transition-colors">
                                  {leagueName}
                                </h3>
                                <p className="text-[11px] text-[#526277] dark:text-[#94A3B8] mt-0.5 flex items-center gap-1.5">
                                  <span>{countryName}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums font-semibold">
                                    {stats.total > 0
                                      ? `${stats.total} ${isAr ? 'مباراة' : 'games'}`
                                      : isAr
                                      ? 'جدول الموسم'
                                      : 'Season'}
                                  </span>
                                  {stats.live > 0 && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-[#BE123C] dark:text-[#FB7185] font-extrabold">
                                        {stats.live} {isAr ? 'مباشر' : 'LIVE'}
                                      </span>
                                    </>
                                  )}
                                </p>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (expandedLeagueId === item.id) {
                                  setExpandedLeagueId(null);
                                } else {
                                  setExpandedLeagueId(item.id);
                                  void loadSnapshot(item.id);
                                }
                              }}
                              aria-label={isAr ? 'عرض الترتيب السريع' : 'Toggle mini table'}
                              className="min-h-[36px] min-w-[36px] rounded-lg bg-[#F3F5F9] dark:bg-[#070D19] text-[#526277] dark:text-[#94A3B8] hover:text-[#1D4ED8] dark:hover:text-[#38BDF8] flex items-center justify-center cursor-pointer shrink-0"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </div>

                          {/* Today's Fixtures Preview (Real Data) */}
                          {stats.fixtures.length > 0 && (
                            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06] border-t border-black/[0.05] dark:border-white/[0.06] pt-1">
                              {stats.fixtures.map((m) => {
                                const h = isAr ? m.home.nameAr : m.home.name;
                                const a = isAr ? m.away.nameAr : m.away.name;
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => onOpenMatch(m)}
                                    className="w-full py-2 flex items-center justify-between gap-2 text-start text-xs hover:text-[#1D4ED8] dark:hover:text-[#38BDF8] cursor-pointer"
                                  >
                                    <span className="truncate font-semibold text-[#0A1628] dark:text-[#E2E8F0]">
                                      {h} <span className="text-[#94A3B8] font-normal">×</span> {a}
                                    </span>
                                    <span
                                      className={`font-mono tabular-nums text-[11px] font-bold shrink-0 ${
                                        m.status === 'live'
                                          ? 'text-[#BE123C] dark:text-[#FB7185]'
                                          : 'text-[#526277] dark:text-[#94A3B8]'
                                      }`}
                                    >
                                      {m.status === 'scheduled'
                                        ? m.kickoffTime
                                        : `${m.home.score ?? 0}-${m.away.score ?? 0}`}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Optional Inline Top-4 Standings Preview */}
                          {isExpanded && (
                            <div className="border-t border-slate-200/75 dark:border-white/[0.07] pt-2.5 space-y-1.5">
                              {isLoadingRows ? (
                                <div className="space-y-1.5">
                                  {[1, 2, 3].map((n) => (
                                    <div
                                      key={n}
                                      className="h-6 rounded bg-black/[0.05] dark:bg-white/[0.06] animate-pulse"
                                    />
                                  ))}
                                </div>
                              ) : rows.length > 0 ? (
                                rows.map((row) => (
                                  <button
                                    key={`${item.id}-${row.teamId}-${row.rank}`}
                                    type="button"
                                    onClick={() =>
                                      onSelectEntity?.({
                                        kind: 'club',
                                        name: row.teamName,
                                        nameAr: row.teamNameAr,
                                        shortName: row.shortName,
                                        logo: row.logo,
                                        leagueId: item.id,
                                        standing: row,
                                      })
                                    }
                                    className="w-full py-1 flex items-center justify-between gap-2 text-xs hover:text-[#1D4ED8] dark:hover:text-[#38BDF8] cursor-pointer"
                                  >
                                    <span className="flex items-center gap-2 min-w-0">
                                      <span className="font-mono tabular-nums text-[11px] font-bold w-4 text-[#1D4ED8] dark:text-[#38BDF8] shrink-0">
                                        {row.rank}
                                      </span>
                                      <ClubBadge
                                        name={row.teamName}
                                        shortName={row.shortName}
                                        logo={row.logo}
                                        size="sm"
                                      />
                                      <span className="truncate font-semibold text-[#0A1628] dark:text-[#E2E8F0]">
                                        {isAr ? row.teamNameAr : row.teamName}
                                      </span>
                                    </span>
                                    <span className="font-mono tabular-nums text-[11px] font-bold text-[#0A1628] dark:text-white shrink-0">
                                      {row.points} {isAr ? 'ن' : 'pt'}
                                    </span>
                                  </button>
                                ))
                              ) : (
                                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                                  {isAr
                                    ? 'اضغط الترتيب أدناه لفتح جدول البطولة.'
                                    : 'Tap Standings below to view full table.'}
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        {/* One-Tap Action Footer */}
                        <div className="px-3 py-2.5 bg-[#F3F5F9] dark:bg-[#0C1526] border-t border-slate-200/75 dark:border-white/[0.07] flex items-center justify-between gap-1.5 text-[11px] font-bold">
                          <div className="flex items-center gap-1 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onOpenLeagueDetail(item.id, 'standings')}
                              className="min-h-[34px] px-2.5 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.07] text-[#0A1628] dark:text-white inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trophy className="w-3 h-3 text-[#1D4ED8] dark:text-[#38BDF8]" />
                              <span>{isAr ? 'الترتيب' : 'Table'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenLeagueDetail(item.id, 'scorers')}
                              className="min-h-[34px] px-2.5 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.07] text-[#526277] dark:text-[#CBD5E1] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>{isAr ? 'الهدافون' : 'Scorers'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenLeagueDetail(item.id, 'news')}
                              className="min-h-[34px] px-2.5 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.07] text-[#526277] dark:text-[#CBD5E1] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Newspaper className="w-3 h-3" />
                              <span>{isAr ? 'أخبار' : 'News'}</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              onOpenLeagueSchedule
                                ? onOpenLeagueSchedule(item.id)
                                : onSelectLeagueMatches(item.id)
                            }
                            className="min-h-[34px] px-2.5 rounded-lg text-[#4F46E5] dark:text-[#A5B4FC] hover:bg-[#4F46E5]/10 dark:hover:bg-[#6366F1]/18 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <span>{isAr ? 'الرزنامة' : lang === 'fr' ? 'Calendrier' : 'Schedule'}</span>
                            <DirArrow className="w-3 h-3" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
