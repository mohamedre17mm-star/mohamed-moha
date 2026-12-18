export type AppLang = 'ar' | 'fr' | 'en';

export const TRANSLATIONS: Record<
  AppLang,
  {
    dir: 'rtl' | 'ltr';
    nav: {
      matches: string;
      standings: string;
      fennecs: string;
      favorites: string;
      liveCta: string;
    };
    hero: {
      kicker: string;
      title: string;
      subtitle: string;
      imgAlt: string;
    };
    kpi: {
      totalMatches: string;
      liveNow: string;
      dzFixtures: string;
      followedClubs: string;
    };
    filters: {
      allLeagues: string;
      searchPlaceholder: string;
      onlyLive: string;
      refresh: string;
      yesterday: string;
      today: string;
      tomorrow: string;
    };
    status: {
      live: string;
      finished: string;
      scheduled: string;
      postponed: string;
    };
    match: {
      timeline: string;
      stats: string;
      lineups: string;
      venue: string;
      round: string;
      broadcast: string;
      noEvents: string;
      noStats: string;
      possession: string;
      shots: string;
      shotsOnTarget: string;
      corners: string;
      fouls: string;
      passes: string;
      goal: string;
      yellowCard: string;
      redCard: string;
      substitution: string;
      close: string;
      loadingDetails: string;
      homeLineup: string;
      awayLineup: string;
      h2hTab: string;
      h2hTitle: string;
      h2hMeetings: string;
      h2hDraws: string;
      h2hWins: string;
      h2hTotalGoals: string;
      h2hAvgGoals: string;
      h2hCleanSheets: string;
      h2hHistoryTitle: string;
      h2hNoHistory: string;
      h2hDrawLabel: string;
    };
    standings: {
      title: string;
      subtitle: string;
      rank: string;
      club: string;
      played: string;
      won: string;
      drawn: string;
      lost: string;
      gd: string;
      points: string;
      form: string;
      championsZone: string;
      continentalZone: string;
      relegationZone: string;
      emptyTable: string;
    };
    fennecs: {
      title: string;
      subtitle: string;
      emblemAlt: string;
      stadiumAlt: string;
      squadTitle: string;
      nextFixtures: string;
      coachLabel: string;
      coachName: string;
      homeStadium: string;
      homeStadiumVal: string;
      fifaRank: string;
      afconTitles: string;
    };
    favorites: {
      title: string;
      subtitle: string;
      emptyTitle: string;
      emptyDesc: string;
      browseMatches: string;
      quickPick: string;
      matchesTitle: string;
    };
    states: {
      loadingMatches: string;
      noMatchesTitle: string;
      noMatchesDesc: string;
      resetFilters: string;
      errorLoad: string;
      retry: string;
    };
    footer: {
      tagline: string;
      rights: string;
    };
  }
> = {
  ar: {
    dir: 'rtl',
    nav: {
      matches: 'المباريات',
      standings: 'الترتيب',
      fennecs: 'الخضر',
      favorites: 'المفضلة',
      liveCta: 'مباشر الآن',
    },
    hero: {
      kicker: 'الرياضة الجزائرية والعالمية · نتائج لحظية',
      title: 'مباريات اليوم ونتائج كرة القدم مباشرة',
      subtitle:
        'تغطية شاملة للرابطة المحترفة الأولى موبيليس، مباريات المنتخب الوطني الجزائري، والبطولات الأوروبية والأفريقية في مكان واحد.',
      imgAlt: 'علم الجزائر مع الزليج الجزائري التقليدي وكرة القدم',
    },
    kpi: {
      totalMatches: 'مباريات اليوم',
      liveNow: 'مباريات مباشرة',
      dzFixtures: 'البطولة الوطنية',
      followedClubs: 'الفرق المتابعة',
    },
    filters: {
      allLeagues: 'كل البطولات',
      searchPlaceholder: 'ابحث عن فريق أو بطولة...',
      onlyLive: 'المباشر فقط',
      refresh: 'تحديث',
      yesterday: 'الأمس',
      today: 'اليوم',
      tomorrow: 'غداً',
    },
    status: {
      live: 'مباشر',
      finished: 'انتهت',
      scheduled: 'لم تبدأ',
      postponed: 'مؤجلة',
    },
    match: {
      timeline: 'أحداث المباراة',
      stats: 'الإحصائيات',
      lineups: 'التشكيلة',
      venue: 'الملعب',
      round: 'الجولة',
      broadcast: 'القناة الناقلة',
      noEvents: 'لا توجد أحداث مسجلة حتى الآن',
      noStats: 'الإحصائيات ستتوفر فور انطلاق المباراة أو توفر التغطية التفصيلية',
      possession: 'الاستحواذ',
      shots: 'التسديدات',
      shotsOnTarget: 'على المرمى',
      corners: 'الركنيات',
      fouls: 'الأخطاء',
      passes: 'التمريرات',
      goal: 'هدف',
      yellowCard: 'بطاقة صفراء',
      redCard: 'بطاقة حمراء',
      substitution: 'تبديل',
      close: 'إغلاق',
      loadingDetails: 'جاري تحميل تفاصيل المباراة...',
      homeLineup: 'تشكيلة المضيف',
      awayLineup: 'تشكيلة الضيف',
      h2hTab: 'المواجهات المباشرة',
      h2hTitle: 'ملخص المواجهات المباشرة',
      h2hMeetings: 'إجمالي اللقاءات',
      h2hDraws: 'تعادل',
      h2hWins: 'فوز',
      h2hTotalGoals: 'الأهداف المسجلة',
      h2hAvgGoals: 'معدل الأهداف/مباراة',
      h2hCleanSheets: 'شباك نظيفة',
      h2hHistoryTitle: 'سجل اللقاءات السابقة',
      h2hNoHistory: 'لا يتوفر سجل مواجهات سابقة لهذه المباراة حالياً.',
      h2hDrawLabel: 'تعادل',
    },
    standings: {
      title: 'جدول الترتيب',
      subtitle: 'الترتيب الرسمي للأندية وفارق الأهداف ونقاط الموسم',
      rank: '#',
      club: 'الفريق',
      played: 'ل',
      won: 'ف',
      drawn: 'ت',
      lost: 'خ',
      gd: 'ف.أ',
      points: 'ن',
      form: 'آخر 5',
      championsZone: 'تأهل قاري / أبطال',
      continentalZone: 'مقعد قاري',
      relegationZone: 'منطقة الهبوط',
      emptyTable: 'الجدول غير متوفر حالياً لهذه البطولة.',
    },
    fennecs: {
      title: 'محاربو الصحراء · المنتخب الوطني',
      subtitle: 'أخبار ومواعيد الخضر ومتابعة أبرز اللاعبين الجزائريين في الملاعب العالمية.',
      emblemAlt: 'شعار الفنك الجزائري وكرة القدم',
      stadiumAlt: 'ملعب كرة قدم ليلي في الجزائر',
      squadTitle: 'نجوم الجزائر في الملاعب الدولية',
      nextFixtures: 'مباريات المنتخب الجزائري',
      coachLabel: 'الناخب الوطني',
      coachName: 'إبراهيم حمداني',
      homeStadium: 'المعقل الرئيسي',
      homeStadiumVal: 'ملعب نيلسون مانديلا / حسين آيت أحمد',
      fifaRank: 'لقب أمم أفريقيا',
      afconTitles: '2 (1990، 2019)',
    },
    favorites: {
      title: 'الفرق المفضلة',
      subtitle: 'اختر أنديتك المفضلة لمتابعة مبارياتها ونتائجها بسرعة.',
      emptyTitle: 'لم تقم بإضافة فرق مفضلة بعد',
      emptyDesc: 'اضغط على أيقونة النجمة بجانب أي نادي أو اختر من الأندية الجزائرية والعالمية أدناه.',
      browseMatches: 'استعراض المباريات',
      quickPick: 'أندية مقترحة للمتابعة',
      matchesTitle: 'مباريات فرقك المفضلة',
    },
    states: {
      loadingMatches: 'جاري جلب نتائج المباريات...',
      noMatchesTitle: 'لا توجد مباريات مطابقة',
      noMatchesDesc: 'جرّب اختيار يوم آخر أو تغيير فلتر البطولة.',
      resetFilters: 'إظهار كل المباريات',
      errorLoad: 'تعذر تحديث البيانات حالياً',
      retry: 'إعادة المحاولة',
    },
    footer: {
      tagline: 'ALGERIA SPORTS — منصة متابعة كرة القدم الجزائرية والعالمية',
      rights: 'جميع الأوقات بتوقيت الجزائر (CET / UTC+1)',
    },
  },
  fr: {
    dir: 'ltr',
    nav: {
      matches: 'Matchs',
      standings: 'Classement',
      fennecs: 'Fennecs',
      favorites: 'Favoris',
      liveCta: 'En Direct',
    },
    hero: {
      kicker: 'Football Algérien & International · Scores en direct',
      title: 'Matchs du jour et résultats en direct',
      subtitle:
        'Suivez la Ligue 1 Mobilis, l’Équipe Nationale d’Algérie, la Ligue des Champions et les grands championnats européens en temps réel.',
      imgAlt: 'Drapeau algérien avec zellige traditionnel et ballon de football',
    },
    kpi: {
      totalMatches: 'Matchs du jour',
      liveNow: 'En direct',
      dzFixtures: 'Ligue 1 Algérie',
      followedClubs: 'Clubs suivis',
    },
    filters: {
      allLeagues: 'Toutes',
      searchPlaceholder: 'Rechercher une équipe ou ligue...',
      onlyLive: 'Direct uniquement',
      refresh: 'Actualiser',
      yesterday: 'Hier',
      today: 'Aujourd’hui',
      tomorrow: 'Demain',
    },
    status: {
      live: 'LIVE',
      finished: 'Terminé',
      scheduled: 'À venir',
      postponed: 'Reporté',
    },
    match: {
      timeline: 'Temps forts',
      stats: 'Statistiques',
      lineups: 'Compositions',
      venue: 'Stade',
      round: 'Journée',
      broadcast: 'Diffusion',
      noEvents: 'Aucun événement enregistré pour le moment',
      noStats: 'Les statistiques détaillées seront affichées dès qu’elles seront disponibles',
      possession: 'Possession',
      shots: 'Tirs',
      shotsOnTarget: 'Tirs cadrés',
      corners: 'Corners',
      fouls: 'Fautes',
      passes: 'Passes',
      goal: 'But',
      yellowCard: 'Carton jaune',
      redCard: 'Carton rouge',
      substitution: 'Remplacement',
      close: 'Fermer',
      loadingDetails: 'Chargement des détails du match...',
      homeLineup: 'Composition domicile',
      awayLineup: 'Composition extérieur',
      h2hTab: 'Face-à-face',
      h2hTitle: 'Bilan des confrontations',
      h2hMeetings: 'Matchs joués',
      h2hDraws: 'Nuls',
      h2hWins: 'Victoires',
      h2hTotalGoals: 'Buts marqués',
      h2hAvgGoals: 'Buts / match',
      h2hCleanSheets: 'Clean sheets',
      h2hHistoryTitle: 'Historique des rencontres',
      h2hNoHistory: 'Aucun historique récent disponible pour cette affiche.',
      h2hDrawLabel: 'Nul',
    },
    standings: {
      title: 'Classements',
      subtitle: 'Tableau officiel des championnats, différence de buts et points',
      rank: '#',
      club: 'Équipe',
      played: 'J',
      won: 'G',
      drawn: 'N',
      lost: 'P',
      gd: 'Diff',
      points: 'Pts',
      form: 'Forme',
      championsZone: 'Qualification Continentale / LDC',
      continentalZone: 'Place Continentale',
      relegationZone: 'Zone de relégation',
      emptyTable: 'Classement indisponible pour cette compétition.',
    },
    fennecs: {
      title: 'Les Fennecs · Équipe d’Algérie',
      subtitle: 'Calendrier de l’EN et suivi des internationaux algériens à l’étranger.',
      emblemAlt: 'Emblème du Fennec algérien et football',
      stadiumAlt: 'Stade algérien illuminé la nuit',
      squadTitle: 'Internationaux Algériens à suivre',
      nextFixtures: 'Affiches de l’Algérie',
      coachLabel: 'Sélectionneur',
      coachName: 'Brahim Hemdani',
      homeStadium: 'Stades principaux',
      homeStadiumVal: 'Stade Nelson Mandela / Hocine Aït Ahmed',
      fifaRank: 'Titres CAN',
      afconTitles: '2 (1990, 2019)',
    },
    favorites: {
      title: 'Mes Favoris',
      subtitle: 'Suivez vos clubs algériens et européens préférés en un coup d’œil.',
      emptyTitle: 'Aucun club favori enregistré',
      emptyDesc: 'Touchez l’étoile sur un match ou sélectionnez des clubs ci-dessous.',
      browseMatches: 'Voir les matchs',
      quickPick: 'Clubs populaires à suivre',
      matchesTitle: 'Matchs de vos favoris',
    },
    states: {
      loadingMatches: 'Chargement des scores...',
      noMatchesTitle: 'Aucun match trouvé',
      noMatchesDesc: 'Essayez une autre date ou réinitialisez les filtres.',
      resetFilters: 'Tout afficher',
      errorLoad: 'Impossible d’actualiser les scores',
      retry: 'Réessayer',
    },
    footer: {
      tagline: 'ALGERIA SPORTS — Portail football algérien et international',
      rights: 'Heures affichées en heure d’Alger (UTC+1)',
    },
  },
  en: {
    dir: 'ltr',
    nav: {
      matches: 'Matches',
      standings: 'Standings',
      fennecs: 'Fennecs',
      favorites: 'Favorites',
      liveCta: 'Live Now',
    },
    hero: {
      kicker: 'Algerian & Global Football · Live Matchday',
      title: 'Today’s football fixtures and live scores',
      subtitle:
        'Follow Ligue 1 Mobilis, the Algeria National Team, CAF & UEFA Champions League, and top European leagues in one crisp scoreboard.',
      imgAlt: 'Algerian national flag with traditional Zellige mosaic and football',
    },
    kpi: {
      totalMatches: 'Today’s Fixtures',
      liveNow: 'Live Matches',
      dzFixtures: 'Algerian Ligue 1',
      followedClubs: 'Followed Clubs',
    },
    filters: {
      allLeagues: 'All Leagues',
      searchPlaceholder: 'Search club or competition...',
      onlyLive: 'Live Only',
      refresh: 'Refresh',
      yesterday: 'Yesterday',
      today: 'Today',
      tomorrow: 'Tomorrow',
    },
    status: {
      live: 'LIVE',
      finished: 'FT',
      scheduled: 'Scheduled',
      postponed: 'Postponed',
    },
    match: {
      timeline: 'Match Events',
      stats: 'Match Stats',
      lineups: 'Lineups',
      venue: 'Stadium',
      round: 'Round',
      broadcast: 'Broadcast',
      noEvents: 'No key events recorded yet',
      noStats: 'Detailed match stats appear once kickoff data is available',
      possession: 'Possession',
      shots: 'Total Shots',
      shotsOnTarget: 'On Target',
      corners: 'Corners',
      fouls: 'Fouls',
      passes: 'Passes',
      goal: 'Goal',
      yellowCard: 'Yellow Card',
      redCard: 'Red Card',
      substitution: 'Substitution',
      close: 'Close',
      loadingDetails: 'Loading match center...',
      homeLineup: 'Home Starting XI',
      awayLineup: 'Away Starting XI',
      h2hTab: 'Head-to-Head',
      h2hTitle: 'Head-to-Head Summary',
      h2hMeetings: 'Meetings',
      h2hDraws: 'Draws',
      h2hWins: 'Wins',
      h2hTotalGoals: 'Goals Scored',
      h2hAvgGoals: 'Avg Goals / Match',
      h2hCleanSheets: 'Clean Sheets',
      h2hHistoryTitle: 'Previous Meetings',
      h2hNoHistory: 'No recent head-to-head history available for this fixture.',
      h2hDrawLabel: 'Draw',
    },
    standings: {
      title: 'League Standings',
      subtitle: 'Official table standings, goal difference, and points',
      rank: '#',
      club: 'Club',
      played: 'P',
      won: 'W',
      drawn: 'D',
      lost: 'L',
      gd: 'GD',
      points: 'PTS',
      form: 'Form',
      championsZone: 'Champions / Continental',
      continentalZone: 'Continental Cup',
      relegationZone: 'Relegation Zone',
      emptyTable: 'Standings are currently unavailable for this competition.',
    },
    fennecs: {
      title: 'Les Fennecs · Algeria National Team',
      subtitle: 'National team fixtures and Algerian international stars across world football.',
      emblemAlt: 'Algerian Fennec fox emblem and football',
      stadiumAlt: 'Algerian football stadium illuminated at night',
      squadTitle: 'Algerian Stars Abroad',
      nextFixtures: 'Algeria Fixtures',
      coachLabel: 'Head Coach',
      coachName: 'Brahim Hemdani',
      homeStadium: 'Home Venues',
      homeStadiumVal: 'Nelson Mandela / Hocine Aït Ahmed',
      fifaRank: 'AFCON Titles',
      afconTitles: '2 (1990, 2019)',
    },
    favorites: {
      title: 'Favorite Clubs',
      subtitle: 'Pin your favorite Algerian and international teams for quick score tracking.',
      emptyTitle: 'No favorite clubs saved yet',
      emptyDesc: 'Tap the star icon on any match or pick from popular clubs below.',
      browseMatches: 'Browse Matches',
      quickPick: 'Popular Clubs to Follow',
      matchesTitle: 'Matches for Your Clubs',
    },
    states: {
      loadingMatches: 'Fetching live scores...',
      noMatchesTitle: 'No matching fixtures',
      noMatchesDesc: 'Try switching dates or clearing your competition filter.',
      resetFilters: 'Show All Matches',
      errorLoad: 'Unable to refresh scores right now',
      retry: 'Try Again',
    },
    footer: {
      tagline: 'ALGERIA SPORTS — Algerian & Global Football Scoreboard',
      rights: 'All kickoff times shown in Algiers Time (UTC+1)',
    },
  },
};
