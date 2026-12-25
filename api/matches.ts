interface VercelLikeReq {
  query?: Record<string, string | string[] | undefined>;
  url?: string;
}

interface VercelLikeRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (body: unknown) => void };
}

interface LiveScoreTeam {
  ID?: string;
  Nm?: string;
  Img?: string;
  Abr?: string;
}

interface LiveScoreEvent {
  Eid?: string;
  T1?: LiveScoreTeam[];
  T2?: LiveScoreTeam[];
  Tr1?: string;
  Tr2?: string;
  Eps?: string;
  Esid?: number;
  Esd?: number;
  ErnInf?: string;
}

interface LiveScoreStage {
  Snm?: string;
  Cnm?: string;
  Events?: LiveScoreEvent[];
}

const TEAM_AR: Record<string, string> = {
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
  'Js El Biar': 'شبيبة الأبيار',
  'ES Ben Aknoun': 'نجم بن عكنون',
  'Ben Aknoun': 'نجم بن عكنون',
  'CR Temouchent': 'شباب تموشنت',
  'Raja Casablanca': 'الرجاء الرياضي',
  'Wydad Casablanca': 'الوداد الرياضي',
  'FAR Rabat': 'الجيش الملكي',
  'FUS Rabat': 'الفتح الرباطي',
  'MAS Fes': 'المغرب الفاسي',
  'COD Meknes': 'النادي المكناسي',
  'MAT Tetouan': 'المغرب التطواني',
  Esperance: 'الترجي التونسي',
  'CS Sfaxien': 'النادي الصفاقسي',
  'CA Bizertin': 'النادي البنزرتي',
  'Stade Tunisien': 'الملعب التونسي',
  'Olympique de Beja': 'الأولمبي الباجي',
  'Ben Guerdane': 'اتحاد بن قردان',
  'Al Ahly': 'الأهلي المصري',
  Zamalek: 'الزمالك',
  'Al-Ittihad Alexandria': 'الاتحاد السكندري',
  'Ceramica Cleopatra': 'سيراميكا كليوباترا',
  Petrojet: 'بتروجيت',
  'Modern Sport FC': 'مودرن سبورت',
  'Ismaily SC': 'الإسماعيلي',
  Algeria: 'الجزائر',
};

const COUNTRY_AR: Record<string, string> = {
  algeria: 'الجزائر',
  morocco: 'المغرب',
  tunisia: 'تونس',
  egypt: 'مصر',
  libya: 'ليبيا',
  iraq: 'العراق',
  jordan: 'الأردن',
  bahrain: 'البحرين',
  qatar: 'قطر',
  'saudi arabia': 'السعودية',
  'united arab emirates': 'الإمارات',
  iran: 'إيران',
  england: 'إنجلترا',
  spain: 'إسبانيا',
  italy: 'إيطاليا',
  germany: 'ألمانيا',
  france: 'فرنسا',
  scotland: 'اسكتلندا',
  wales: 'ويلز',
  'northern ireland': 'أيرلندا الشمالية',
  belgium: 'بلجيكا',
  netherlands: 'هولندا',
  portugal: 'البرتغال',
  turkiye: 'تركيا',
  turkey: 'تركيا',
  ghana: 'غانا',
  tanzania: 'تنزانيا',
  cameroon: 'الكاميرون',
  australia: 'أستراليا',
};

function toAr(name: string): string {
  if (TEAM_AR[name]) return TEAM_AR[name];
  for (const [k, v] of Object.entries(TEAM_AR)) {
    if (name.toLowerCase().includes(k.toLowerCase())) return v;
  }
  return name;
}

function mapStage(countryRaw: string, stageRaw: string) {
  const c = countryRaw.trim().toLowerCase();
  const s = stageRaw.trim().toLowerCase();
  if (c === 'algeria') {
    if (s.includes('2')) {
      return {
        leagueId: 'dz.2',
        name: 'Ligue 2 Algeria',
        nameAr: 'الرابطة الثانية الجزائرية',
        nameFr: 'Ligue 2 Algérie',
        country: 'Algeria',
        priority: 3,
      };
    }
    return {
      leagueId: 'dz.1',
      name: 'Ligue 1 Mobilis',
      nameAr: 'الرابطة المحترفة 1 الجزائرية',
      nameFr: 'Ligue 1 Mobilis',
      country: 'Algeria',
      priority: 1,
    };
  }
  if (c === 'tunisia' && (s.includes('ligue i') || s.includes('ligue 1'))) {
    return {
      leagueId: 'tun.1',
      name: 'Tunisian Ligue 1',
      nameAr: 'الرابطة التونسية المحترفة',
      nameFr: 'Ligue 1 Tunisie',
      country: 'Tunisia',
      priority: 6,
    };
  }
  if (c === 'morocco' && s.includes('botola')) {
    return {
      leagueId: 'mar.1',
      name: 'Botola Pro',
      nameAr: 'البطولة المغربية الاحترافية',
      nameFr: 'Botola Pro',
      country: 'Morocco',
      priority: 6,
    };
  }
  if (c === 'egypt' && s.includes('premier league')) {
    return {
      leagueId: 'egy.1',
      name: 'Egyptian Premier League',
      nameAr: 'الدوري المصري الممتاز',
      nameFr: 'Premier League Égypte',
      country: 'Egypt',
      priority: 6,
    };
  }
  if (c === 'saudi arabia' && s.includes('pro league')) {
    return {
      leagueId: 'sau.1',
      name: 'Saudi Pro League',
      nameAr: 'دوري روشن السعودي',
      nameFr: 'Saudi Pro League',
      country: 'Saudi Arabia',
      priority: 4,
    };
  }
  if (c === 'qatar' && s.includes('stars league')) {
    return {
      leagueId: 'qat.1',
      name: 'Qatar Stars League',
      nameAr: 'دوري نجوم قطر',
      nameFr: 'Qatar Stars League',
      country: 'Qatar',
      priority: 7,
    };
  }
  if (c === 'england' && s === 'premier league') {
    return {
      leagueId: 'eng.1',
      name: 'Premier League',
      nameAr: 'الدوري الإنجليزي الممتاز',
      nameFr: 'Premier League',
      country: 'England',
      priority: 2,
    };
  }
  if (c === 'spain' && (s === 'laliga' || s === 'la liga')) {
    return {
      leagueId: 'esp.1',
      name: 'La Liga',
      nameAr: 'الدوري الإسباني',
      nameFr: 'La Liga',
      country: 'Spain',
      priority: 2,
    };
  }
  if (c === 'italy' && s === 'serie a') {
    return {
      leagueId: 'ita.1',
      name: 'Serie A',
      nameAr: 'الدوري الإيطالي',
      nameFr: 'Serie A',
      country: 'Italy',
      priority: 2,
    };
  }
  if (c === 'germany' && s === 'bundesliga') {
    return {
      leagueId: 'ger.1',
      name: 'Bundesliga',
      nameAr: 'الدوري الألماني',
      nameFr: 'Bundesliga',
      country: 'Germany',
      priority: 2,
    };
  }
  if (c === 'france' && s === 'ligue 1') {
    return {
      leagueId: 'fra.1',
      name: 'Ligue 1',
      nameAr: 'الدوري الفرنسي',
      nameFr: 'Ligue 1',
      country: 'France',
      priority: 2,
    };
  }
  if (c === 'belgium' && s.includes('pro league')) {
    return {
      leagueId: 'bel.1',
      name: 'Belgian Pro League',
      nameAr: 'الدوري البلجيكي',
      nameFr: 'Pro League Belgique',
      country: 'Belgium',
      priority: 8,
    };
  }
  if (c === 'portugal' && s.includes('primeira')) {
    return {
      leagueId: 'por.1',
      name: 'Primeira Liga',
      nameAr: 'الدوري البرتغالي',
      nameFr: 'Liga Portugal',
      country: 'Portugal',
      priority: 5,
    };
  }
  if (c === 'netherlands' && s.includes('eredivisie')) {
    return {
      leagueId: 'ned.1',
      name: 'Eredivisie',
      nameAr: 'الدوري الهولندي',
      nameFr: 'Eredivisie',
      country: 'Netherlands',
      priority: 5,
    };
  }
  if ((c === 'turkiye' || c === 'turkey') && s.includes('super lig')) {
    return {
      leagueId: 'tur.1',
      name: 'Süper Lig',
      nameAr: 'الدوري التركي',
      nameFr: 'Süper Lig',
      country: 'Turkey',
      priority: 5,
    };
  }
  const cAr = COUNTRY_AR[c] || countryRaw;
  const en = countryRaw ? `${countryRaw} - ${stageRaw}` : stageRaw;
  return {
    leagueId: 'world.other',
    name: en,
    nameAr: cAr ? `${stageRaw} (${cAr})` : stageRaw,
    nameFr: en,
    country: countryRaw || 'World',
    priority: 12,
  };
}

export default async function handler(req: VercelLikeReq, res: VercelLikeRes) {
  const rawDate = Array.isArray(req.query?.date) ? req.query?.date[0] : req.query?.date;
  const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' });
  const dateParam = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayIso;
  const compactDate = dateParam.replace(/-/g, '');

  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
  res.setHeader('Access-Control-Allow-Origin', '*');

  try {
    const lsRes = await fetch(
      `https://prod-public-api.livescore.com/v1/api/app/date/soccer/${compactDate}/1?MD=1`,
      { signal: AbortSignal.timeout(7000) }
    );
    const data = (await lsRes.json()) as { Stages?: LiveScoreStage[] };

    const matches: Array<{
      id: string;
      leagueId: string;
      leagueName: string;
      leagueNameAr: string;
      leagueNameFr: string;
      country: string;
      status: 'live' | 'scheduled' | 'finished' | 'postponed';
      minuteDisplay: string;
      kickoffIso: string;
      kickoffTime: string;
      venue: string;
      round?: string;
      home: {
        id: string;
        name: string;
        nameAr: string;
        shortName: string;
        logo?: string;
        score: number | null;
        winner?: boolean;
      };
      away: {
        id: string;
        name: string;
        nameAr: string;
        shortName: string;
        logo?: string;
        score: number | null;
        winner?: boolean;
      };
      events: never[];
      stats: never[];
      algerianSpotlight?: string;
      source: 'live';
      _priority?: number;
    }> = [];

    for (const stage of data.Stages || []) {
      const countryRaw = stage.Cnm || '';
      const stageRaw = stage.Snm || 'Football';
      const mapped = mapStage(countryRaw, stageRaw);
      if (
        mapped.leagueId === 'world.other' &&
        /northern premier|southern league|isthmian/i.test(stageRaw)
      ) {
        continue;
      }

      for (const ev of stage.Events || []) {
        const eid = ev.Eid;
        const home = ev.T1?.[0];
        const away = ev.T2?.[0];
        if (!eid || !home?.Nm || !away?.Nm) continue;

        const esdStr = ev.Esd ? String(ev.Esd) : '';
        const hh = esdStr.length >= 12 ? esdStr.slice(8, 10) : '18';
        const mm = esdStr.length >= 12 ? esdStr.slice(10, 12) : '00';
        const yy = esdStr.length >= 8 ? esdStr.slice(0, 4) : dateParam.slice(0, 4);
        const mo = esdStr.length >= 8 ? esdStr.slice(4, 6) : dateParam.slice(5, 7);
        const dd = esdStr.length >= 8 ? esdStr.slice(6, 8) : dateParam.slice(8, 10);
        const kickoffTime = `${hh}:${mm}`;
        const kickoffIso = `${yy}-${mo}-${dd}T${hh}:${mm}:00+01:00`;

        const eps = (ev.Eps || 'NS').trim();
        const epsUpper = eps.toUpperCase();
        let status: 'live' | 'scheduled' | 'finished' | 'postponed' = 'scheduled';
        if (
          epsUpper === 'FT' ||
          epsUpper === 'AET' ||
          epsUpper === 'AP' ||
          epsUpper === 'PEN' ||
          epsUpper === 'AWARD' ||
          epsUpper === 'WO'
        ) {
          status = 'finished';
        } else if (
          epsUpper.includes('POST') ||
          epsUpper.includes('CANC') ||
          epsUpper.includes('ABAND') ||
          epsUpper.includes('SUSP') ||
          epsUpper === 'PPD'
        ) {
          status = 'postponed';
        } else if (
          epsUpper === 'HT' ||
          epsUpper === 'LIVE' ||
          epsUpper.includes("'") ||
          ev.Esid === 2 ||
          ev.Esid === 3 ||
          ev.Esid === 4
        ) {
          status = 'live';
        }

        const pH = ev.Tr1 !== undefined && ev.Tr1 !== '' ? Number.parseInt(ev.Tr1, 10) : null;
        const pA = ev.Tr2 !== undefined && ev.Tr2 !== '' ? Number.parseInt(ev.Tr2, 10) : null;
        const homeScore =
          status === 'scheduled' || status === 'postponed' || pH === null || Number.isNaN(pH)
            ? null
            : pH;
        const awayScore =
          status === 'scheduled' || status === 'postponed' || pA === null || Number.isNaN(pA)
            ? null
            : pA;

        const isAlgeriaNT =
          home.Nm.toLowerCase() === 'algeria' || away.Nm.toLowerCase() === 'algeria';
        const effectiveLeagueId = isAlgeriaNT ? 'algeria.nt' : mapped.leagueId;

        matches.push({
          id: `${effectiveLeagueId}:ls-${eid}`,
          leagueId: effectiveLeagueId,
          leagueName: isAlgeriaNT ? 'Algeria National Team' : mapped.name,
          leagueNameAr: isAlgeriaNT ? 'المنتخب الوطني الجزائري' : mapped.nameAr,
          leagueNameFr: isAlgeriaNT ? 'Algérie EN' : mapped.nameFr,
          country: mapped.country,
          status,
          minuteDisplay:
            status === 'live'
              ? eps
              : status === 'finished'
              ? 'FT'
              : status === 'postponed'
              ? 'PPD'
              : kickoffTime,
          kickoffIso,
          kickoffTime,
          venue: mapped.country === 'Algeria' ? 'الجزائر · Ligue 1 Mobilis' : stageRaw,
          round: ev.ErnInf ? `J${ev.ErnInf}` : stageRaw,
          home: {
            id: home.ID || `ls-${eid}-h`,
            name: home.Nm,
            nameAr: toAr(home.Nm),
            shortName: home.Abr || home.Nm.slice(0, 3).toUpperCase(),
            logo:
              home.Img && home.Img.startsWith('enet/')
                ? `https://lsm-static-prod.livescore.com/medium/${home.Img}`
                : undefined,
            score: homeScore,
            winner:
              homeScore !== null && awayScore !== null ? homeScore > awayScore : undefined,
          },
          away: {
            id: away.ID || `ls-${eid}-a`,
            name: away.Nm,
            nameAr: toAr(away.Nm),
            shortName: away.Abr || away.Nm.slice(0, 3).toUpperCase(),
            logo:
              away.Img && away.Img.startsWith('enet/')
                ? `https://lsm-static-prod.livescore.com/medium/${away.Img}`
                : undefined,
            score: awayScore,
            winner:
              homeScore !== null && awayScore !== null ? awayScore > homeScore : undefined,
          },
          events: [],
          stats: [],
          ...(isAlgeriaNT
            ? { algerianSpotlight: 'محاربو الصحراء · Les Fennecs' }
            : mapped.leagueId === 'dz.1'
            ? { algerianSpotlight: 'البطولة الجزائرية · Ligue 1 Mobilis' }
            : {}),
          source: 'live',
          _priority: isAlgeriaNT ? 0 : mapped.priority,
        });
      }
    }

    const isOtherArabOrWorld = (id: string) =>
      id === 'sau.1' ||
      id === 'egy.1' ||
      id === 'mar.1' ||
      id === 'tun.1' ||
      id === 'qat.1' ||
      id === 'dz.2' ||
      id === 'world.other';
    const bucket = (id: string, status: string) => {
      if (isOtherArabOrWorld(id)) return status === 'live' ? 2 : status === 'scheduled' ? 3 : 5;
      return status === 'live' ? 0 : status === 'scheduled' ? 1 : 4;
    };

    matches.sort((a, b) => {
      const bDiff = bucket(a.leagueId, a.status) - bucket(b.leagueId, b.status);
      if (bDiff !== 0) return bDiff;
      if ((a._priority ?? 12) !== (b._priority ?? 12)) return (a._priority ?? 12) - (b._priority ?? 12);
      return a.kickoffTime.localeCompare(b.kickoffTime);
    });

    const cleaned = matches.map(({ _priority: _, ...rest }) => rest);

    res.status(200).json({
      date: dateParam,
      fetchedAt: new Date().toISOString(),
      liveCount: cleaned.filter((m) => m.status === 'live').length,
      matches: cleaned,
    });
  } catch (err) {
    res.status(500).json({
      date: dateParam,
      fetchedAt: new Date().toISOString(),
      liveCount: 0,
      matches: [],
      error: err instanceof Error ? err.message : 'Upstream error',
    });
  }
}
