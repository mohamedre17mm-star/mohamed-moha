/**
 * Verified official league & competition logo URLs from ESPN CDN.
 * Only URLs verified to return real artwork (HTTP 200, non-placeholder) are listed.
 * Country flags serve as clean authentic emblems for domestic leagues without ESPN logos.
 */
export const LEAGUE_LOGOS: Record<string, string> = {
  // UEFA & European Competitions
  'uefa.champions': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png',
  'uefa.europa': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2310.png',
  'uefa.europa.conf': 'https://a.espncdn.com/i/leaguelogos/soccer/500/20296.png',
  'uefa.nations': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2395.png',
  'uefa.super_cup': 'https://a.espncdn.com/i/leaguelogos/soccer/500/1272.png',

  // Top 5 European Leagues
  'eng.1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'esp.1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/15.png',
  'ita.1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/12.png',
  'ger.1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/10.png',
  'fra.1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png',

  // Major Domestic Cups & Super Cups
  'eng.fa': 'https://a.espncdn.com/i/leaguelogos/soccer/500/40.png',
  'eng.league_cup': 'https://a.espncdn.com/i/leaguelogos/soccer/500/41.png',
  'esp.copa_del_rey': 'https://a.espncdn.com/i/leaguelogos/soccer/500/80.png',
  'esp.super_cup': 'https://a.espncdn.com/i/leaguelogos/soccer/500/431.png',
  'ita.coppa_italia': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2192.png',
  'ita.super_cup': 'https://a.espncdn.com/guid/9ac93c94-9f6b-4428-839d-1b8a5fdc7a6a/logos/default-dark.png',
  'ger.dfb_pokal': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2061.png',
  'fra.coupe_de_france': 'https://a.espncdn.com/i/leaguelogos/soccer/500/182.png',

  // Other European Leagues
  'por.1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/14.png',
  'ned.1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/11.png',
  'tur.1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/18.png',
  'bel.1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/6.png',

  // Arab & Saudi Leagues (verified official Saudi Pro League logo + country flags)
  'sau.1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2488.png',
  'dz.1': 'https://a.espncdn.com/i/teamlogos/countries/500/alg.png',
  'dz.2': 'https://a.espncdn.com/i/teamlogos/countries/500/alg.png',
  'algeria.nt': 'https://a.espncdn.com/i/teamlogos/countries/500/alg.png',
  'egy.1': 'https://a.espncdn.com/i/teamlogos/countries/500/egy.png',
  'mar.1': 'https://a.espncdn.com/i/teamlogos/countries/500/mar.png',
  'tun.1': 'https://a.espncdn.com/i/teamlogos/countries/500/tun.png',
  'qat.1': 'https://a.espncdn.com/i/teamlogos/countries/500/qat.png',

  // Americas & Global Continental Tournaments
  'bra.1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/85.png',
  'arg.1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/1.png',
  'usa.1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/19.png',
  'caf.champions': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2391.png',
  'caf.nations': 'https://a.espncdn.com/i/leaguelogos/soccer/500/76.png',
  'afc.champions': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2200.png',
  'conmebol.libertadores': 'https://a.espncdn.com/i/leaguelogos/soccer/500/58.png',
  'concacaf.champions': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2298.png',
  'fifa.world': 'https://a.espncdn.com/i/leaguelogos/soccer/500/4.png',
  'fifa.cwc': 'https://a.espncdn.com/i/leaguelogos/soccer/500/1932.png',
  'fifa.friendly': 'https://a.espncdn.com/i/leaguelogos/soccer/500/53.png',
};

/** Leagues that look best inside a subtle light circular/rounded backdrop because their official crests are dark navy/black. */
export const DARK_CREST_LEAGUES = new Set<string>([
  'uefa.champions',
  'eng.1',
  'ger.dfb_pokal',
  'fra.1',
  'uefa.europa',
  'uefa.europa.conf',
  'eng.fa',
  'eng.league_cup',
  'esp.copa_del_rey',
  'esp.super_cup',
  'ita.super_cup',
  'fra.coupe_de_france',
  'por.1',
  'ned.1',
  'tur.1',
  'bel.1',
  'sau.1',
  'uefa.nations',
  'uefa.super_cup',
  'afc.champions',
  'conmebol.libertadores',
  'concacaf.champions',
  'fifa.world',
  'fifa.cwc',
  'fifa.friendly',
]);

export function getLeagueLogoUrl(leagueId?: string | null): string | undefined {
  if (!leagueId) return undefined;
  return LEAGUE_LOGOS[leagueId];
}
