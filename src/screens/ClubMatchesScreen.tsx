import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getClubMatches } from '../api/stumpsApi';
import { CLUB_ID, TEAM_ID, TEAM_NAME } from '../api/config';
import MatchCard from '../components/MatchCard';
import WinLossMeter from '../components/WinLossMeter';
import { usePolling } from '../hooks/usePolling';
import { colors } from '../theme/colors';
import type { RootStackParamList } from '../navigation/types';
import type { Match } from '../types/match';

type Props = NativeStackScreenProps<RootStackParamList, 'ClubMatches'>;

const POLL_INTERVAL_MS = 30000;

type Filter = 'all' | 'live' | 'upcoming' | 'results';

function matchesFilter(match: Match, filter: Filter): boolean {
  if (filter === 'all') return true;
  if (filter === 'live') return match.matchStatus === 'In progress';
  if (filter === 'upcoming') return match.matchStatus === 'Scheduled';
  return match.matchStatus === 'Completed';
}

function sortMatches(a: Match, b: Match): number {
  const rank = { 'In progress': 0, Scheduled: 1, Completed: 2 } as const;
  const rankDiff = rank[a.matchStatus] - rank[b.matchStatus];
  if (rankDiff !== 0) return rankDiff;

  const aTime = `${a.matchDate}T${a.matchTime}`;
  const bTime = `${b.matchDate}T${b.matchTime}`;
  return a.matchStatus === 'Completed' ? bTime.localeCompare(aTime) : aTime.localeCompare(bTime);
}

const FILTERS: { key: Filter; label: string; dotColor: string | null }[] = [
  { key: 'all', label: 'All', dotColor: null },
  { key: 'live', label: 'Live', dotColor: colors.live },
  { key: 'upcoming', label: 'Upcoming', dotColor: colors.upcoming },
  { key: 'results', label: 'Results', dotColor: colors.win },
];

export default function ClubMatchesScreen({ navigation }: Props) {
  const [allMatches, setAllMatches] = useState<Match[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  // The API doesn't keep team IDs stable across seasons, so re-resolve the
  // current ID by name from each fresh fetch; TEAM_ID is only a fallback.
  const [teamId, setTeamId] = useState(TEAM_ID);

  const load = useCallback(async () => {
    try {
      setError(null);
      const matches = await getClubMatches(CLUB_ID);
      const resolvedTeam = matches
        .flatMap((m) => m.teams)
        .find((t) => t.teamName.toLowerCase() === TEAM_NAME.toLowerCase());
      const effectiveTeamId = resolvedTeam?.teamId ?? TEAM_ID;
      setTeamId(effectiveTeamId);
      const teamMatches = matches.filter((m) => m.teams.some((t) => t.teamId === effectiveTeamId));
      teamMatches.sort(sortMatches);
      setAllMatches(teamMatches);
    } catch {
      setError("Couldn't load matches. Pull down to try again.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const hasUnfinishedMatches =
    allMatches !== null && allMatches.some((m) => m.matchStatus !== 'Completed');
  usePolling(load, POLL_INTERVAL_MS, hasUnfinishedMatches);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const counts = useMemo(() => {
    const source = allMatches ?? [];
    return {
      all: source.length,
      live: source.filter((m) => m.matchStatus === 'In progress').length,
      upcoming: source.filter((m) => m.matchStatus === 'Scheduled').length,
      results: source.filter((m) => m.matchStatus === 'Completed').length,
    };
  }, [allMatches]);

  const visibleMatches = useMemo(
    () => (allMatches ?? []).filter((m) => matchesFilter(m, filter)),
    [allMatches, filter]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Club Matches</Text>
        <Text style={styles.subtitle}>Ragama Super Friends</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[styles.chip, active && styles.chipActive]}
            >
              {f.dotColor && (
                <View style={[styles.chipDot, { backgroundColor: f.dotColor }]} />
              )}
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
              <View style={[styles.chipCount, active && styles.chipCountActive]}>
                <Text style={[styles.chipCountText, active && styles.chipCountTextActive]}>
                  {counts[f.key]}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {allMatches && allMatches.length > 0 && (
        <WinLossMeter matches={allMatches} ourTeamId={teamId} />
      )}

      {allMatches === null && !error ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error && allMatches === null ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={visibleMatches}
          keyExtractor={(item) => item.matchId}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => navigation.navigate('Scorecard', { matchId: item.matchId })}
              style={({ pressed }) => pressed && styles.cardPressed}
            >
              <MatchCard match={item} ourTeamId={teamId} />
            </Pressable>
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No matches in this category yet.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.pageBackground,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    lineHeight: 30,
    includeFontPadding: false,
    color: colors.ink,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 19,
    includeFontPadding: false,
    color: colors.inkSecondary,
    marginTop: 2,
  },
  filterScroll: {
    minHeight: 64,
    flexGrow: 0,
    flexShrink: 0,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  chipText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    lineHeight: 18,
    includeFontPadding: false,
    textAlignVertical: 'center',
    color: colors.inkSecondary,
  },
  chipTextActive: {
    color: colors.surface,
  },
  chipCount: {
    minWidth: 22,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipCountActive: {
    backgroundColor: 'rgba(255,255,255,0.24)',
  },
  chipCountText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
    lineHeight: 15,
    includeFontPadding: false,
    textAlignVertical: 'center',
    color: colors.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  chipCountTextActive: {
    color: colors.surface,
  },
  list: {
    flex: 1,
  },
  cardPressed: {
    opacity: 0.7,
  },
  listContent: {
    flexGrow: 1,
    paddingTop: 4,
    paddingBottom: 24,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  errorText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: colors.loss,
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 64,
  },
  emptyText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: colors.inkMuted,
    textAlign: 'center',
  },
});
