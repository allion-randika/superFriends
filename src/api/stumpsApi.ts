import { STUMPS_API_BASE_URL, STUMPS_API_KEY, STUMPS_TOKEN } from './config';
import type { Match } from '../types/match';
import type { Scorecard } from '../types/scorecard';

async function stumpsFetch<T>(path: string): Promise<T> {
  const response = await fetch(`${STUMPS_API_BASE_URL}${path}`, {
    headers: {
      apiKey: STUMPS_API_KEY,
      Token: STUMPS_TOKEN,
    },
  });

  if (!response.ok) {
    throw new Error(`Stumps API request failed (${response.status}): ${path}`);
  }

  return response.json();
}

export function getClubMatches(clubId: string): Promise<Match[]> {
  return stumpsFetch<Match[]>(`/clubs/id/${clubId}/matches`);
}

export function getScorecard(matchId: string): Promise<Scorecard> {
  return stumpsFetch<Scorecard>(`/matches/id/${matchId}/scorecard`);
}
