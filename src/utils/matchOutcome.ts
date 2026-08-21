import type { Match, MatchTeam } from '../types/match';

export type Outcome = 'win' | 'loss' | 'live' | 'upcoming' | 'unknown';

export function getOutcome(match: Match, ourTeam: MatchTeam): Outcome {
  if (match.matchStatus === 'In progress') return 'live';
  if (match.matchStatus === 'Scheduled') return 'upcoming';
  if (!match.matchResult) return 'unknown';
  return match.matchResult.toUpperCase().startsWith(ourTeam.teamName.toUpperCase())
    ? 'win'
    : 'loss';
}
