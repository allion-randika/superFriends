export interface BattingPlayer {
  profileId: string;
  playerName: string;
  playOrder: number;
  dismissalStatus: string | null;
  runs: number | null;
  balls: number | null;
  fours: number | null;
  sixes: number | null;
  strikeRate: string;
}

export interface BowlingPlayer {
  profileId: string;
  playerName: string;
  bowlOrder: number;
  overs: string;
  maidens: number | null;
  runsConceded: number | null;
  wickets: number | null;
  economy: string;
}

export interface Innings {
  inningsNo: number;
  battingTeamId: string;
  bowlingTeamId: string;
  battingTeamName: string;
  bowlingTeamName: string;
  teamScore: number | null;
  wickets: number | null;
  overs: string;
  totalBalls: number;
  // Omitted entirely by the API for an innings that hasn't started yet.
  battingPlayers?: BattingPlayer[];
  bowlingPlayers?: BowlingPlayer[];
}

export interface Scorecard {
  matchId: string;
  matchStatus: 'Completed' | 'In progress' | 'Scheduled';
  matchResult?: string | null;
  innnings: Innings[];
}
