export type MatchStatus = 'live' | 'finished' | 'scheduled' | 'postponed';

export type LeagueId =
  | 'all'
  | 'dz.1'
  | 'algeria.nt'
  | 'uefa.champions'
  | 'uefa.europa'
  | 'uefa.europa.conf'
  | 'eng.1'
  | 'eng.league_cup'
  | 'esp.1'
  | 'esp.copa_del_rey'
  | 'fra.1'
  | 'ita.1'
  | 'ger.1'
  | 'caf.champions'
  | 'caf.nations'
  | 'fifa.world';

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
  cleanSheetsHome: number;
  cleanSheetsAway: number;
  meetings: HeadToHeadMeeting[];
  source: 'live' | 'archive';
}

export interface MatchDetailResponse {
  match: MatchItem;
  stats?: MatchStat[];
  homeLineup: string[];
  awayLineup: string[];
  referee?: string;
  attendance?: string;
  h2h?: HeadToHeadSummary;
}
