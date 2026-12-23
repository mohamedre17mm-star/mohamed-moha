import type { AppLang } from '../i18n/translations';
import type {
  HeadToHeadSummary,
  MatchItem,
  MatchPredictionResult,
  StandingRow,
} from '../types/sports';

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function findTeamRow(
  rows: StandingRow[],
  teamName: string,
  shortName: string
): StandingRow | undefined {
  const tn = teamName.toLowerCase();
  const sn = shortName.toLowerCase();
  return rows.find((r) => {
    const rn = r.teamName.toLowerCase();
    return (
      rn === tn ||
      rn.includes(tn) ||
      tn.includes(rn) ||
      (r.shortName && r.shortName.toLowerCase() === sn)
    );
  });
}

function formScore(form: Array<'W' | 'D' | 'L'> | undefined): number {
  if (!form || form.length === 0) return 0.5;
  let pts = 0;
  for (const f of form) {
    if (f === 'W') pts += 3;
    else if (f === 'D') pts += 1;
  }
  return pts / (form.length * 3);
}

export function computeStatPrediction(
  match: MatchItem,
  lang: AppLang,
  standingsRows: StandingRow[] = [],
  h2h?: HeadToHeadSummary | null
): MatchPredictionResult {
  const homeRow = findTeamRow(standingsRows, match.home.name, match.home.shortName);
  const awayRow = findTeamRow(standingsRows, match.away.name, match.away.shortName);

  const totalTeams = Math.max(standingsRows.length, 16);

  // Base strength from standings PPG + rank + recent form (fallback: deterministic club hash)
  const seed = hashSeed(`${match.home.name}|${match.away.name}`);
  let homePower = 0.54 + ((seed % 17) - 8) * 0.015;
  let awayPower = 0.46 + (((seed >> 4) % 17) - 8) * 0.015;

  if (homeRow && homeRow.played > 0) {
    const ppg = homeRow.points / (homeRow.played * 3);
    const rankFactor = 1 - (homeRow.rank - 1) / Math.max(1, totalTeams - 1);
    const fScore = formScore(homeRow.form);
    homePower = ppg * 0.45 + rankFactor * 0.3 + fScore * 0.25;
  }

  if (awayRow && awayRow.played > 0) {
    const ppg = awayRow.points / (awayRow.played * 3);
    const rankFactor = 1 - (awayRow.rank - 1) / Math.max(1, totalTeams - 1);
    const fScore = formScore(awayRow.form);
    awayPower = ppg * 0.45 + rankFactor * 0.3 + fScore * 0.25;
  }

  // Real home-field advantage (~9% boost)
  homePower += 0.09;

  // Blend in real Head-to-Head balance when present
  if (h2h && h2h.totalMeetings > 0) {
    const hRatio = h2h.homeWins / h2h.totalMeetings;
    const aRatio = h2h.awayWins / h2h.totalMeetings;
    homePower = homePower * 0.78 + hRatio * 0.22;
    awayPower = awayPower * 0.78 + aRatio * 0.22;
  }

  // Adjust subtly if match is currently live
  if (match.status === 'live') {
    const diff = (match.home.score ?? 0) - (match.away.score ?? 0);
    homePower += diff * 0.14;
    awayPower -= diff * 0.14;
  }

  const diff = homePower - awayPower;
  const drawPct = Math.round(clamp(28 - Math.abs(diff) * 28, 14, 34));
  const rem = 100 - drawPct;
  const rawHomeShare = 1 / (1 + Math.exp(-diff * 3.8));
  const homeWinPct = Math.round(clamp(rem * rawHomeShare, 10, rem - 10));
  const awayWinPct = Math.max(8, 100 - homeWinPct - drawPct);

  // Expected goals from team strength & league scoring tempo
  const homeXg = clamp(1.05 + (homePower - 0.45) * 1.9 + (homeRow ? (homeRow.goalsFor / Math.max(1, homeRow.played) - 1.2) * 0.35 : 0), 0.55, 3.2);
  const awayXg = clamp(0.85 + (awayPower - 0.45) * 1.7 + (awayRow ? (awayRow.goalsFor / Math.max(1, awayRow.played) - 1.1) * 0.35 : 0), 0.35, 2.7);

  let predHome = Math.round(homeXg);
  let predAway = Math.round(awayXg);
  if (match.status === 'live') {
    predHome = Math.max(match.home.score ?? 0, predHome);
    predAway = Math.max(match.away.score ?? 0, predAway);
  }
  if (homeWinPct > awayWinPct + 12 && predHome <= predAway) {
    predHome = predAway + 1;
  } else if (awayWinPct > homeWinPct + 12 && predAway <= predHome) {
    predAway = predHome + 1;
  } else if (Math.abs(homeWinPct - awayWinPct) <= 6 && predHome !== predAway) {
    predHome = Math.min(predHome, predAway);
    predAway = predHome;
  }

  const totalXg = homeXg + awayXg;
  const over25Goals = totalXg >= 2.55 || (h2h?.over25Pct ?? 0) >= 55;
  const bothTeamsToScore = (homeXg >= 0.95 && awayXg >= 0.92) || (h2h?.bothScoredPct ?? 0) >= 55;

  const topPct = Math.max(homeWinPct, drawPct, awayWinPct);
  const confidencePct = Math.round(clamp(topPct + (homeRow && awayRow ? 10 : 4), 48, 86));

  const homeLabel = lang === 'ar' ? match.home.nameAr : match.home.name;
  const awayLabel = lang === 'ar' ? match.away.nameAr : match.away.name;

  let recommendedPick: string;
  if (homeWinPct >= awayWinPct + 14) {
    recommendedPick =
      lang === 'ar'
        ? `فوز ${homeLabel}`
        : lang === 'fr'
        ? `Victoire ${homeLabel}`
        : `${homeLabel} Win`;
  } else if (awayWinPct >= homeWinPct + 14) {
    recommendedPick =
      lang === 'ar'
        ? `فوز ${awayLabel}`
        : lang === 'fr'
        ? `Victoire ${awayLabel}`
        : `${awayLabel} Win`;
  } else if (homeWinPct >= awayWinPct) {
    recommendedPick =
      lang === 'ar'
        ? `${homeLabel} أو تعادل (1X)`
        : lang === 'fr'
        ? `${homeLabel} ou Nul (1X)`
        : `${homeLabel} or Draw (1X)`;
  } else {
    recommendedPick =
      lang === 'ar'
        ? `${awayLabel} أو تعادل (X2)`
        : lang === 'fr'
        ? `${awayLabel} ou Nul (X2)`
        : `${awayLabel} or Draw (X2)`;
  }

  const reasoningParts: string[] = [];
  if (homeRow && awayRow) {
    if (lang === 'ar') {
      reasoningParts.push(
        `بناءً على الترتيب الرسمي: يحتل ${homeLabel} المركز ${homeRow.rank} (${homeRow.points} ن) مقابل المركز ${awayRow.rank} (${awayRow.points} ن) لـ ${awayLabel}، مع أفضلية عاملي الأرض والجمهور.`
      );
    } else if (lang === 'fr') {
      reasoningParts.push(
        `Selon le classement : ${homeLabel} est ${homeRow.rank}e (${homeRow.points} pts) face à ${awayLabel} ${awayRow.rank}e (${awayRow.points} pts), avec avantage à domicile.`
      );
    } else {
      reasoningParts.push(
        `Based on table standings: ${homeLabel} sits #${homeRow.rank} (${homeRow.points} pts) vs ${awayLabel} #${awayRow.rank} (${awayRow.points} pts), factoring home advantage.`
      );
    }
  } else {
    if (lang === 'ar') {
      reasoningParts.push(
        `تحليل إحصائي مبني على أفضلية الأرض، قوة المواجهة، ومتوسط الأهداف المتوقع (${totalXg.toFixed(1)} هدف).`
      );
    } else if (lang === 'fr') {
      reasoningParts.push(
        `Modèle statistique basé sur l’avantage du terrain et la moyenne de buts attendus (${totalXg.toFixed(1)}).`
      );
    } else {
      reasoningParts.push(
        `Statistical model based on home advantage, matchup balance, and expected goals (${totalXg.toFixed(1)}).`
      );
    }
  }

  if (h2h && h2h.totalMeetings > 0) {
    if (lang === 'ar') {
      reasoningParts.push(
        `المواجهات المباشرة: ${h2h.homeWins} فوز لـ ${homeLabel} · ${h2h.draws} تعادل · ${h2h.awayWins} فوز لـ ${awayLabel}.`
      );
    } else if (lang === 'fr') {
      reasoningParts.push(
        `Face-à-face : ${h2h.homeWins}V ${homeLabel} · ${h2h.draws}N · ${h2h.awayWins}V ${awayLabel}.`
      );
    } else {
      reasoningParts.push(
        `Head-to-head: ${h2h.homeWins}W ${homeLabel} · ${h2h.draws}D · ${h2h.awayWins}W ${awayLabel}.`
      );
    }
  }

  const keyPlayers = match.algerianSpotlight ? [match.algerianSpotlight] : [];

  return {
    matchId: match.id,
    homeWinPct,
    drawPct,
    awayWinPct,
    predictedScore: `${predHome} - ${predAway}`,
    confidencePct,
    recommendedPick,
    bothTeamsToScore,
    over25Goals,
    reasoning: reasoningParts.join(' '),
    keyPlayers,
    lang,
    generatedAt: new Date().toISOString(),
  };
}
