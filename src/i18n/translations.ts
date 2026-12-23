export type AppLang = 'ar' | 'fr' | 'en';

export const TRANSLATIONS: Record<
  AppLang,
  {
    dir: 'rtl' | 'ltr';
    nav: {
      matches: string;
      standings: string;
      predictions: string;
      news: string;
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
      h2hBtts: string;
      h2hOver25: string;
      h2hBiggestWin: string;
      h2hRecentStreak: string;
      h2hAllCompetitions: string;
      h2hViewFull: string;
      h2hPerMatch: string;
      goalReplayTitle: string;
      replayGoal: string;
      minuteByMinute: string;
      noCommentary: string;
      fanZoneTab: string;
      pollTitle: string;
      pollVoteHint: string;
      drawOption: string;
      totalVotes: string;
      signInGoogle: string;
      signOut: string;
      signInPrompt: string;
      commentsTitle: string;
      commentPlaceholder: string;
      postComment: string;
      deleteComment: string;
      noComments: string;
      supporting: string;
      neutralFan: string;
      localModeHint: string;
      syncError: string;
      standingsTab: string;
      standingsQuickTitle: string;
      standingsQuickBtn: string;
      formationLabel: string;
      startersLabel: string;
      benchLabel: string;
      noLineupsYet: string;
      adminBadge: string;
    };
    standings: {
      title: string;
      subtitle: string;
      standingsTab: string;
      scorersTab: string;
      scorersTitle: string;
      scorersSubtitle: string;
      player: string;
      goals: string;
      matchesPlayed: string;
      emptyScorers: string;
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
      alertsTitle: string;
      alertsDesc: string;
      alertsEnabled: string;
      alertsSound: string;
      alertsBrowser: string;
      alertsBrowserGranted: string;
      alertsBrowserDenied: string;
      alertsTestBtn: string;
      goalAlertLabel: string;
      kickoffAlertLabel: string;
      lineupAlertLabel: string;
      alertsKickoffToggle: string;
      alertsLineupToggle: string;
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
    news: {
      title: string;
      subtitle: string;
      allCategories: string;
      breakingCat: string;
      transfersCat: string;
      algeriaCat: string;
      europeCat: string;
      worldCat: string;
      readMore: string;
      openSource: string;
      refresh: string;
      empty: string;
      latestTag: string;
      translateLabel: string;
      translateToAr: string;
      translating: string;
      translatedBadge: string;
      originalText: string;
      translateError: string;
      translateNeedsKey: string;
      breakingTicker: string;
      liveUpdates: string;
      lastUpdated: string;
      justNow: string;
      minsAgo: string;
      hoursAgo: string;
      daysAgo: string;
    };
    predictions: {
      title: string;
      subtitle: string;
      generateBtn: string;
      generating: string;
      predictedScore: string;
      confidence: string;
      recommendedPick: string;
      bttsYes: string;
      bttsNo: string;
      over25Yes: string;
      under25: string;
      keyPlayers: string;
      reasoningTitle: string;
      homeWin: string;
      draw: string;
      awayWin: string;
      needsKeyError: string;
      genericError: string;
      emptyMatches: string;
      refreshBtn: string;
    };
    updateBanner: {
      title: string;
      desc: string;
      btn: string;
    };
  }
> = {
  ar: {
    dir: 'rtl',
    nav: {
      matches: 'المباريات',
      standings: 'الترتيب والهدافون',
      predictions: 'التوقعات',
      news: 'الأخبار',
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
      h2hBtts: 'تسجيل الفريقين (BTTS)',
      h2hOver25: 'أكثر من 2.5 هدف',
      h2hBiggestWin: 'أكبر فوز مسجل',
      h2hRecentStreak: 'نتائج آخر اللقاءات',
      h2hAllCompetitions: 'كل البطولات',
      h2hViewFull: 'التفاصيل الكاملة',
      h2hPerMatch: 'هدف / لقاء',
      goalReplayTitle: 'إعادة الأهداف على الملعب (2D)',
      replayGoal: 'إعادة اللقطة',
      minuteByMinute: 'التعليق المباشر دقيقة بدقيقة',
      noCommentary: 'التعليق التفصيلي سيتوفر مع انطلاق أحداث المباراة.',
      fanZoneTab: 'توقعات وتعليقات',
      pollTitle: 'من سيفوز في هذه المباراة؟',
      pollVoteHint: 'صوّت لتوقعك وشاهد رأي الجماهير مباشرة',
      drawOption: 'تعادل',
      totalVotes: 'مجموع الأصوات',
      signInGoogle: 'الدخول بحساب Google',
      signOut: 'خروج',
      signInPrompt: 'سجّل الدخول بحساب Google للمشاركة في التصويت والتعليقات المباشرة مع بقية المشجعين.',
      commentsTitle: 'تعليقات المشجعين',
      commentPlaceholder: 'اكتب تعليقك أو توقعك للمباراة...',
      postComment: 'نشر التعليق',
      deleteComment: 'حذف',
      noComments: 'كن أول من يعلق على هذه المباراة.',
      supporting: 'يشجع',
      neutralFan: 'محايد',
      localModeHint: 'وضع المعاينة المحلي — سجّل الدخول للمزامنة الفورية مع كل الأجهزة.',
      syncError: 'تعذر إرسال البيانات الآن، حاول مرة أخرى.',
      standingsTab: 'الترتيب',
      standingsQuickTitle: 'موقع الفريقين في جدول الترتيب',
      standingsQuickBtn: 'عرض الترتيب الكامل',
      formationLabel: 'التشكيل التكتيكي',
      startersLabel: 'التشكيلة الأساسية',
      benchLabel: 'البدلاء',
      noLineupsYet: 'ستظهر التشكيلة الرسمية وصور اللاعبين فور إعلانها قبل المباراة.',
      adminBadge: 'أدمين',
    },
    standings: {
      title: 'جدول الترتيب',
      subtitle: 'الترتيب الرسمي للأندية وفارق الأهداف ونقاط الموسم',
      standingsTab: 'الترتيب',
      scorersTab: 'الهدافون',
      scorersTitle: 'قائمة الهدافين',
      scorersSubtitle: 'أفضل هدافي البطولة وعدد المباريات والأهداف المسجلة',
      player: 'اللاعب',
      goals: 'الأهداف',
      matchesPlayed: 'المباريات',
      emptyScorers: 'قائمة الهدافين غير متوفرة حالياً لهذه البطولة.',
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
      alertsTitle: 'تنبيهات أهداف أنديتك المفضلة',
      alertsDesc: 'استلم إشعاراً فورياً مع صافرة صوتية عند تسجيل هدف لفرقك المتابعة أثناء التحديث المباشر.',
      alertsEnabled: 'تفعيل تنبيهات الأهداف',
      alertsSound: 'صوت صافرة الهدف',
      alertsBrowser: 'إشعارات المتصفح',
      alertsBrowserGranted: 'مفعّلة',
      alertsBrowserDenied: 'مرفوضة من المتصفح',
      alertsTestBtn: 'تجربة التنبيه',
      goalAlertLabel: 'هدف جديد!',
      kickoffAlertLabel: 'انطلاق المباراة!',
      lineupAlertLabel: 'إعلان التشكيلة الرسمية!',
      alertsKickoffToggle: 'تنبيه بداية المباراة',
      alertsLineupToggle: 'تنبيه تشكيلة الفريقين',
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
      tagline: 'ALGERIA SPORTS — منصة متابعة كرة القدم الجزائرية والعربية والعالمية',
      rights: 'جميع الأوقات بتوقيت الجزائر (CET / UTC+1)',
    },
    news: {
      title: 'آخر الأخبار الرياضية والانتقالات',
      subtitle: 'أخبار حصرية وعاجلة، سوق الانتقالات، البطولة الجزائرية، الدوريات العربية والعالمية.',
      allCategories: 'كل الأخبار',
      breakingCat: 'عاجل وحصري',
      transfersCat: 'الانتقالات',
      algeriaCat: 'الجزائر',
      europeCat: 'أوروبا والأبطال',
      worldCat: 'عربي وعالمي',
      readMore: 'اقرأ التفاصيل',
      openSource: 'المصدر الأصلي',
      refresh: 'تحديث الأخبار',
      empty: 'لا توجد أخبار متوفرة في هذا التصنيف حالياً.',
      latestTag: 'آخر الأخبار',
      translateLabel: 'ترجمة الخبر:',
      translateToAr: 'ترجمة للعربية',
      translating: 'جاري الترجمة...',
      translatedBadge: 'مترجم',
      originalText: 'النص الأصلي',
      translateError: 'تعذر إتمام الترجمة حالياً، حاول مرة أخرى.',
      translateNeedsKey: 'الترجمة الفورية تتطلب تفعيل مفتاح GEMINI_API_KEY في إعدادات المشروع.',
      breakingTicker: 'عاجل الآن',
      liveUpdates: 'تحديث لحظة بلحظة',
      lastUpdated: 'آخر تحديث',
      justNow: 'الآن',
      minsAgo: 'منذ {n} د',
      hoursAgo: 'منذ {n} س',
      daysAgo: 'منذ {n} ي',
    },
    predictions: {
      title: 'توقعات المباريات بالذكاء الاصطناعي',
      subtitle: 'تحليلات فنية واحتمالات الفوز والنتيجة المتوقعة لمباريات الدوري الجزائري، البطولات العربية، ودوريات أوروبا.',
      generateBtn: 'توليد التوقع الذكي',
      generating: 'جاري التحليل...',
      predictedScore: 'النتيجة المتوقعة',
      confidence: 'نسبة الثقة',
      recommendedPick: 'الاختيار المقترح',
      bttsYes: 'الفريقان يسجلان: نعم',
      bttsNo: 'الفريقان يسجلان: لا',
      over25Yes: 'أكثر من 2.5 هدف',
      under25: 'أقل من 2.5 هدف',
      keyPlayers: 'لاعبون للحسم',
      reasoningTitle: 'التحليل الفني',
      homeWin: 'فوز المضيف',
      draw: 'تعادل',
      awayWin: 'فوز الضيف',
      needsKeyError: 'خدمة التوقعات بالذكاء الاصطناعي تتطلب تفعيل GEMINI_API_KEY في Settings > Secrets.',
      genericError: 'تعذر توليد التوقع الآن، حاول مرة أخرى.',
      emptyMatches: 'لا توجد مباريات متاحة للتوقع في هذا اليوم.',
      refreshBtn: 'إعادة التوقع',
    },
    updateBanner: {
      title: 'تحديث جديد متوفر للتطبيق',
      desc: 'تمت إضافة ميزات وبطولات عربية جديدة — اضغط لتحديث التطبيق فوراً.',
      btn: 'تحديث الآن',
    },
  },
  fr: {
    dir: 'ltr',
    nav: {
      matches: 'Matchs',
      standings: 'Classement',
      predictions: 'Pronostics IA',
      news: 'Actualités',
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
      h2hBtts: 'Les 2 équipes marquent',
      h2hOver25: 'Plus de 2,5 buts',
      h2hBiggestWin: 'Plus large victoire',
      h2hRecentStreak: 'Série récente',
      h2hAllCompetitions: 'Toutes compétitions',
      h2hViewFull: 'Historique complet',
      h2hPerMatch: 'buts / match',
      goalReplayTitle: 'Replay des buts sur le terrain (2D)',
      replayGoal: 'Rejouer',
      minuteByMinute: 'Commentaire minute par minute',
      noCommentary: 'Le commentaire en direct apparaîtra dès le coup d’envoi.',
      fanZoneTab: 'Pronostics & Avis',
      pollTitle: 'Qui va gagner ce match ?',
      pollVoteHint: 'Votez et suivez l’avis des supporters en temps réel',
      drawOption: 'Match nul',
      totalVotes: 'Total des votes',
      signInGoogle: 'Connexion Google',
      signOut: 'Déconnexion',
      signInPrompt: 'Connectez-vous avec Google pour voter et publier des commentaires partagés.',
      commentsTitle: 'Fil des supporters',
      commentPlaceholder: 'Partagez votre avis sur le match...',
      postComment: 'Publier',
      deleteComment: 'Supprimer',
      noComments: 'Soyez le premier supporter à commenter.',
      supporting: 'Soutient',
      neutralFan: 'Neutre',
      localModeHint: 'Mode local — connectez-vous pour synchroniser sur tous les appareils.',
      syncError: 'Impossible d’enregistrer pour le moment.',
      standingsTab: 'Classement',
      standingsQuickTitle: 'Position des deux équipes',
      standingsQuickBtn: 'Voir le classement',
      formationLabel: 'Schéma tactique',
      startersLabel: 'Onze de départ',
      benchLabel: 'Remplaçants',
      noLineupsYet: 'Les compositions officielles et photos apparaîtront dès leur annonce.',
      adminBadge: 'Admin',
    },
    standings: {
      title: 'Classements',
      subtitle: 'Tableau officiel des championnats, différence de buts et points',
      standingsTab: 'Classement',
      scorersTab: 'Buteurs',
      scorersTitle: 'Meilleurs buteurs',
      scorersSubtitle: 'Classement des buteurs, matchs joués et réalisations',
      player: 'Joueur',
      goals: 'Buts',
      matchesPlayed: 'MJ',
      emptyScorers: 'Classement des buteurs indisponible pour cette compétition.',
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
      alertsTitle: 'Alertes buts de vos favoris',
      alertsDesc: 'Recevez une alerte et un coup de sifflet dès qu’un club suivi marque un but.',
      alertsEnabled: 'Activer les alertes buts',
      alertsSound: 'Sifflet sonore',
      alertsBrowser: 'Notifications navigateur',
      alertsBrowserGranted: 'Activées',
      alertsBrowserDenied: 'Bloquées par le navigateur',
      alertsTestBtn: 'Tester l’alerte',
      goalAlertLabel: 'BUT !',
      kickoffAlertLabel: 'Coup d’envoi !',
      lineupAlertLabel: 'Compositions officielles !',
      alertsKickoffToggle: 'Alerte coup d’envoi',
      alertsLineupToggle: 'Alerte compositions',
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
      tagline: 'ALGERIA SPORTS — Portail football algérien, arabe et international',
      rights: 'Heures affichées en heure d’Alger (UTC+1)',
    },
    news: {
      title: 'Actualités & Mercato',
      subtitle: 'Dernières infos exclusives, mercato, Ligue 1 Mobilis, championnats arabes et mondiaux.',
      allCategories: 'Toutes',
      breakingCat: 'Exclusif',
      transfersCat: 'Mercato',
      algeriaCat: 'Algérie',
      europeCat: 'Europe & LDC',
      worldCat: 'Arabe & Monde',
      readMore: 'Lire l’article',
      openSource: 'Source officielle',
      refresh: 'Actualiser',
      empty: 'Aucune actualité disponible dans cette catégorie.',
      latestTag: 'À la une',
      translateLabel: 'Traduire :',
      translateToAr: 'Traduire en arabe',
      translating: 'Traduction...',
      translatedBadge: 'Traduit',
      originalText: 'Original',
      translateError: 'Impossible de traduire cet article pour le moment.',
      translateNeedsKey: 'La traduction instantanée nécessite GEMINI_API_KEY dans les paramètres.',
      breakingTicker: 'En direct',
      liveUpdates: 'Mise à jour en temps réel',
      lastUpdated: 'Mis à jour',
      justNow: 'À l’instant',
      minsAgo: 'Il y a {n} min',
      hoursAgo: 'Il y a {n} h',
      daysAgo: 'Il y a {n} j',
    },
    predictions: {
      title: 'Pronostics IA des Matchs',
      subtitle: 'Analyses tactiques, probabilités et scores prédits pour la Ligue 1, les ligues arabes et l’Europe.',
      generateBtn: 'Générer le pronostic IA',
      generating: 'Analyse en cours...',
      predictedScore: 'Score prédit',
      confidence: 'Confiance',
      recommendedPick: 'Choix conseillé',
      bttsYes: 'Les 2 marquent : Oui',
      bttsNo: 'Les 2 marquent : Non',
      over25Yes: '+2,5 buts',
      under25: '-2,5 buts',
      keyPlayers: 'Joueurs clés',
      reasoningTitle: 'Analyse tactique',
      homeWin: 'Domicile',
      draw: 'Nul',
      awayWin: 'Extérieur',
      needsKeyError: 'Les pronostics IA nécessitent GEMINI_API_KEY dans Settings > Secrets.',
      genericError: 'Impossible de générer ce pronostic pour le moment.',
      emptyMatches: 'Aucun match disponible pour ce jour.',
      refreshBtn: 'Actualiser',
    },
    updateBanner: {
      title: 'Nouvelle version disponible',
      desc: 'De nouvelles ligues arabes et fonctions sont prêtes. Mettez à jour maintenant.',
      btn: 'Mettre à jour',
    },
  },
  en: {
    dir: 'ltr',
    nav: {
      matches: 'Matches',
      standings: 'Standings',
      predictions: 'AI Picks',
      news: 'News',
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
      h2hBtts: 'Both Teams Scored',
      h2hOver25: 'Over 2.5 Goals',
      h2hBiggestWin: 'Biggest Victory',
      h2hRecentStreak: 'Recent H2H Form',
      h2hAllCompetitions: 'All Competitions',
      h2hViewFull: 'Full H2H Breakdown',
      h2hPerMatch: 'goals / match',
      goalReplayTitle: '2D Pitch Goal Replay',
      replayGoal: 'Replay Goal',
      minuteByMinute: 'Minute-by-Minute Commentary',
      noCommentary: 'Live play-by-play commentary will appear once action begins.',
      fanZoneTab: 'Poll & Comments',
      pollTitle: 'Who will win this match?',
      pollVoteHint: 'Cast your prediction and see live fan consensus',
      drawOption: 'Draw',
      totalVotes: 'Total votes',
      signInGoogle: 'Sign in with Google',
      signOut: 'Sign out',
      signInPrompt: 'Sign in with Google to cast your match prediction and post live fan comments.',
      commentsTitle: 'Fan Comments',
      commentPlaceholder: 'Share your thoughts on this match...',
      postComment: 'Post Comment',
      deleteComment: 'Delete',
      noComments: 'Be the first fan to comment on this match.',
      supporting: 'Backing',
      neutralFan: 'Neutral',
      localModeHint: 'Local mode — sign in to sync predictions and comments across devices.',
      syncError: 'Could not save right now, please retry.',
      standingsTab: 'Standings',
      standingsQuickTitle: 'League table position',
      standingsQuickBtn: 'View full table',
      formationLabel: 'Formation',
      startersLabel: 'Starting XI',
      benchLabel: 'Substitutes',
      noLineupsYet: 'Official starting XIs and player photos appear once announced.',
      adminBadge: 'Admin',
    },
    standings: {
      title: 'League Standings',
      subtitle: 'Official table standings, goal difference, and points',
      standingsTab: 'Standings',
      scorersTab: 'Top Scorers',
      scorersTitle: 'Top Scorers',
      scorersSubtitle: 'Leading goalscorers across the competition',
      player: 'Player',
      goals: 'Goals',
      matchesPlayed: 'MP',
      emptyScorers: 'Top scorers data is currently unavailable for this league.',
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
      alertsTitle: 'Favorite Club Goal Alerts',
      alertsDesc: 'Get an instant alert and whistle chime whenever one of your followed clubs scores.',
      alertsEnabled: 'Enable goal alerts',
      alertsSound: 'Goal whistle chime',
      alertsBrowser: 'Browser notifications',
      alertsBrowserGranted: 'Enabled',
      alertsBrowserDenied: 'Blocked by browser',
      alertsTestBtn: 'Preview alert',
      goalAlertLabel: 'GOAL!',
      kickoffAlertLabel: 'Match Kickoff!',
      lineupAlertLabel: 'Lineups Announced!',
      alertsKickoffToggle: 'Kickoff alerts',
      alertsLineupToggle: 'Starting lineups alerts',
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
      tagline: 'ALGERIA SPORTS — Algerian, Arab & Global Football Scoreboard',
      rights: 'All kickoff times shown in Algiers Time (UTC+1)',
    },
    news: {
      title: 'Breaking News & Transfers',
      subtitle: 'Exclusive headlines, transfer market moves, Algerian Ligue 1 & 2, Arab and world football.',
      allCategories: 'All News',
      breakingCat: 'Breaking',
      transfersCat: 'Transfers',
      algeriaCat: 'Algeria',
      europeCat: 'Europe & UCL',
      worldCat: 'Arab & World',
      readMore: 'Read Story',
      openSource: 'Original Source',
      refresh: 'Refresh',
      empty: 'No news stories available in this category right now.',
      latestTag: 'Latest',
      translateLabel: 'Translate:',
      translateToAr: 'Translate to Arabic',
      translating: 'Translating...',
      translatedBadge: 'Translated',
      originalText: 'Original',
      translateError: 'Unable to translate this article right now.',
      translateNeedsKey: 'Instant translation requires GEMINI_API_KEY in Settings > Secrets.',
      breakingTicker: 'Breaking',
      liveUpdates: 'Live Updates',
      lastUpdated: 'Updated',
      justNow: 'Just now',
      minsAgo: '{n}m ago',
      hoursAgo: '{n}h ago',
      daysAgo: '{n}d ago',
    },
    predictions: {
      title: 'AI Match Predictions',
      subtitle: 'Win probabilities, predicted scores, and tactical breakdowns for Algeria, Arab leagues, and global football.',
      generateBtn: 'Generate AI Pick',
      generating: 'Analyzing...',
      predictedScore: 'Predicted Score',
      confidence: 'Confidence',
      recommendedPick: 'Recommended Pick',
      bttsYes: 'Both Teams Score: Yes',
      bttsNo: 'Both Teams Score: No',
      over25Yes: 'Over 2.5 Goals',
      under25: 'Under 2.5 Goals',
      keyPlayers: 'Key Players',
      reasoningTitle: 'Tactical Insight',
      homeWin: 'Home',
      draw: 'Draw',
      awayWin: 'Away',
      needsKeyError: 'AI predictions require GEMINI_API_KEY configured in Settings > Secrets.',
      genericError: 'Could not generate a prediction right now.',
      emptyMatches: 'No fixtures available to predict for this date.',
      refreshBtn: 'Refresh Pick',
    },
    updateBanner: {
      title: 'New App Update Ready',
      desc: 'New Arab leagues and features are available — tap to update immediately.',
      btn: 'Update Now',
    },
  },
};
