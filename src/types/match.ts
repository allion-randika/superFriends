export type MatchStatus = 'Completed' | 'In progress' | 'Scheduled';

export interface MatchTeam {
  teamId: string;
  teamName: string;
  teamScore: string | null;
}

export interface Match {
  tournamentName: string | null;
  tournamentId: string | null;
  matchId: string;
  matchTitle: string;
  matchFormat: string;
  matchDate: string;
  matchTime: string;
  matchStatus: MatchStatus;
  matchResult: string | null;
  teams: MatchTeam[];
}
