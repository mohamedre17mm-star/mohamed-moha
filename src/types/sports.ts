export type MatchStatus = 'live' | 'finished' | 'scheduled' | 'postponed';

export type LeagueId =
  | 'all'
  | 'uefa.champions'
  | 'eng.1'
  | 'esp.1'
  | 'ita.1'
  | 'ger.1'
  | 'fra.1'
  | 'uefa.europa'
  | 'uefa.europa.conf'
  | 'eng.fa'
  | 'eng.league_cup'
  | 'esp.copa_del_rey'
  | 'ita.coppa_italia'
  | 'ger.dfb_pokal'
  | 'por.1'
  | 'ned.1'
  | 'tur.1'
  | 'bel.1'
  | 'sau.1'
  | 'bra.1'
  | 'arg.1'
  | 'usa.1'
  | 'caf.champions'
  | 'caf.confed'
  | 'caf.nations'
  | 'fifa.world'
  | 'algeria.nt'
  | 'dz.1'
  | 'dz.2'
  | 'egy.1'
  | 'tun.1'
  | 'mar.1'
  | 'qat.1'
  | 'esp.super_cup'
  | 'ita.super_cup'
  | 'uefa.nations'
  | 'uefa.super_cup'
  | 'fra.coupe_de_france'
  | 'afc.champions'
  | 'conmebol.libertadores'
  | 'concacaf.champions'
  | 'fifa.cwc'
  | 'fifa.friendly'
  | 'world.other';

export interface TeamInfo {
  id: string;
  name: string;
  nameAr: string;
  shortName: string;
  logo?: string;
  score: number | null;
  winner?: boolean;
  form?: string;
}

export interface MatchEvent {
  id: string;
  minute: string;
  type: 'goal' | 'yellow' | 'red' | 'sub' | 'pen_miss';
  teamSide: 'home' | 'away';
  playerName: string;
  detail?: string;
}

export interface MatchStat {
  labelKey: 'possession' | 'shots' | 'shotsOnTarget' | 'corners' | 'fouls' | 'passes';
  home: string;
  away: string;
  homePct: number;
  awayPct: number;
}

export interface MatchItem {
  id: string;
  leagueId: Exclude<LeagueId, 'all'>;
  leagueName: string;
  leagueNameAr: string;
  leagueNameFr: string;
  country: string;
  status: MatchStatus;
  minuteDisplay: string;
  kickoffIso: string;
  kickoffTime: string;
  venue: string;
  venueAr?: string;
  round?: string;
  broadcast?: string;
  home: TeamInfo;
  away: TeamInfo;
  events: MatchEvent[];
  stats: MatchStat[];
  algerianSpotlight?: string;
  source: 'live' | 'schedule';
}

export interface StandingRow {
  rank: number;
  teamId: string;
  teamName: string;
  teamNameAr: string;
  shortName: string;
  logo?: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  form: ('W' | 'D' | 'L')[];
  zone?: 'champions' | 'continental' | 'relegation' | 'none';
}

export interface MatchesResponse {
  date: string;
  fetchedAt: string;
  liveCount: number;
  matches: MatchItem[];
}

export interface StandingsResponse {
  leagueId: Exclude<LeagueId, 'all'>;
  leagueName: string;
  leagueNameAr: string;
  season: string;
  rows: StandingRow[];
  source: 'live' | 'schedule';
}

export interface HeadToHeadMeeting {
  id: string;
  date: string;
  competition: string;
  competitionAr: string;
  homeTeam: string;
  homeTeamAr: string;
  awayTeam: string;
  awayTeamAr: string;
  homeScore: number;
  awayScore: number;
  venue?: string;
}

export interface HeadToHeadSummary {
  totalMeetings: number;
  homeWins: number;
  draws: number;
  awayWins: number;
  homeGoals: number;
  awayGoals: number;
  avgGoalsPerMatch: string;
  avgHomeGoals?: string;
  avgAwayGoals?: string;
  cleanSheetsHome: number;
  cleanSheetsAway: number;
  bothScoredPct?: number;
  over25Pct?: number;
  biggestWin?: {
    score: string;
    date: string;
    winnerTeam: string;
    winnerTeamAr: string;
    winnerSide: 'home' | 'away';
  };
  recentTrend?: Array<'home' | 'draw' | 'away'>;
  meetings: HeadToHeadMeeting[];
  source: 'live' | 'archive';
}

export interface CommentaryItem {
  id: string;
  minute: string;
  text: string;
  isGoal: boolean;
  teamSide?: 'home' | 'away';
  playerName?: string;
  fieldPositionX?: number;
  fieldPositionY?: number;
}

export interface TopScorerRow {
  rank: number;
  playerId: string;
  playerName: string;
  teamName: string;
  teamNameAr: string;
  teamShortName: string;
  teamLogo?: string;
  matches: number;
  goals: number;
}

export interface TopScorersResponse {
  leagueId: Exclude<LeagueId, 'all'>;
  leagueName: string;
  leagueNameAr: string;
  season: string;
  rows: TopScorerRow[];
  source: 'live' | 'schedule';
}

export interface PlayerMatchStats {
  minutes?: number;
  goals?: number;
  assists?: number;
  shots?: number;
  shotsOnTarget?: number;
  passes?: number;
  passPct?: string;
  keyPasses?: number;
  tackles?: number;
  fouls?: number;
  foulsDrawn?: number;
  saves?: number;
  offsides?: number;
  yellowCards?: number;
  redCards?: number;
  rating?: string;
}

export interface CoachInfo {
  name: string;
  nameAr?: string;
  photoUrl?: string;
  nationality?: string;
  club?: string;
  formation?: string;
}

export interface LineupPlayer {
  id?: string;
  name: string;
  shortName?: string;
  jersey?: string;
  position?: string;
  formationPlace?: number;
  photoUrl?: string;
  jerseyImgUrl?: string;
  isStarter?: boolean;
  yellowCard?: boolean;
  redCard?: boolean;
  scored?: boolean;
  subbedOut?: boolean;
  stats?: PlayerMatchStats;
}

export interface MatchDetailResponse {
  match: MatchItem;
  stats?: MatchStat[];
  commentary?: CommentaryItem[];
  homeLineup: string[];
  awayLineup: string[];
  homeLineupPlayers?: LineupPlayer[];
  awayLineupPlayers?: LineupPlayer[];
  homeFormation?: string;
  awayFormation?: string;
  homeCoach?: CoachInfo;
  awayCoach?: CoachInfo;
  referee?: string;
  attendance?: string;
  h2h?: HeadToHeadSummary;
}

export type NewsCategory = 'all' | 'breaking' | 'transfers' | 'algeria' | 'europe' | 'world';

export interface NewsArticle {
  id: string;
  category: Exclude<NewsCategory, 'all'>;
  categoryLabel: string;
  categoryLabelAr: string;
  categoryLabelFr: string;
  title: string;
  titleAr?: string;
  titleFr?: string;
  summary: string;
  summaryAr?: string;
  summaryFr?: string;
  body?: string;
  bodyAr?: string;
  bodyFr?: string;
  imageUrl: string;
  publishedAt: string;
  sourceName: string;
  externalUrl?: string;
  originalLang?: 'ar' | 'fr' | 'en';
}

export interface NewsResponse {
  fetchedAt: string;
  articles: NewsArticle[];
}

export interface MatchPredictionResult {
  matchId: string;
  homeWinPct: number;
  drawPct: number;
  awayWinPct: number;
  predictedScore: string;
  confidencePct: number;
  recommendedPick: string;
  bothTeamsToScore: boolean;
  over25Goals: boolean;
  reasoning: string;
  keyPlayers: string[];
  lang: 'ar' | 'fr' | 'en';
  generatedAt: string;
}
