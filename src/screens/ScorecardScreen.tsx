import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getScorecard } from '../api/stumpsApi';
import { usePolling } from '../hooks/usePolling';
import { colors } from '../theme/colors';
import type { RootStackParamList } from '../navigation/types';
import type { BattingPlayer, BowlingPlayer, Innings, Scorecard } from '../types/scorecard';

type Props = NativeStackScreenProps<RootStackParamList, 'Scorecard'>;

const POLL_INTERVAL_MS = 15000;

function LiveBadge() {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });

  return (
    <View style={styles.liveBadge}>
      <Animated.View style={[styles.liveDot, { opacity }]} />
      <Text style={styles.liveBadgeText}>LIVE</Text>
    </View>
  );
}

function runRate(teamScore: number, totalBalls: number): string {
  if (!totalBalls) return '0.00';
  return ((teamScore / totalBalls) * 6).toFixed(2);
}

// The API omits the whole-overs digit ("." -> ".4") or the balls digit ("3." -> "3.0").
function formatOvers(overs: string): string {
  const [whole, balls] = overs.split('.');
  return `${whole || '0'}.${balls || '0'}`;
}

function BattingTable({ innings }: { innings: Innings }) {
  const battingPlayers = innings.battingPlayers ?? [];

  const topScorer = useMemo(() => {
    return battingPlayers.reduce<BattingPlayer | null>((best, p) => {
      if (p.runs === null) return best;
      if (!best || p.runs > (best.runs ?? -1)) return p;
      return best;
    }, null);
  }, [battingPlayers]);

  if (battingPlayers.length === 0) {
    return (
      <View style={styles.table}>
        <Text style={styles.tableTitle}>{innings.battingTeamName} · Batting</Text>
        <Text style={styles.notStartedText}>Yet to bat</Text>
      </View>
    );
  }

  return (
    <View style={styles.table}>
      <Text style={styles.tableTitle}>{innings.battingTeamName} · Batting</Text>
      <View style={styles.tableHeaderRow}>
        <Text style={[styles.tableHeaderCell, styles.nameCol]}>Batter</Text>
        <Text style={[styles.tableHeaderCell, styles.smallCol]}>R</Text>
        <Text style={[styles.tableHeaderCell, styles.smallCol]}>B</Text>
        <Text style={[styles.tableHeaderCell, styles.smallCol]}>4s</Text>
        <Text style={[styles.tableHeaderCell, styles.smallCol]}>6s</Text>
        <Text style={[styles.tableHeaderCell, styles.srCol]}>SR</Text>
      </View>
      {battingPlayers
        .slice()
        .sort((a, b) => a.playOrder - b.playOrder)
        .map((p) => {
          const isTop = topScorer?.profileId === p.profileId;
          const notOut = p.dismissalStatus?.toLowerCase() === 'not out';
          return (
            <View
              key={p.profileId}
              style={[styles.tableRow, isTop && styles.tableRowHighlight]}
            >
              <View style={styles.nameCol}>
                <Text style={styles.playerName} numberOfLines={1}>
                  {p.playerName}
                  {notOut ? ' *' : ''}
                </Text>
                <Text
                  style={[styles.dismissal, notOut && styles.dismissalNotOut]}
                  numberOfLines={1}
                >
                  {p.dismissalStatus ?? 'did not bat'}
                </Text>
              </View>
              <Text style={[styles.cell, styles.smallCol, isTop && styles.cellHighlight]}>
                {p.runs ?? 0}
              </Text>
              <Text style={[styles.cell, styles.smallCol]}>{p.balls ?? 0}</Text>
              <Text style={[styles.cell, styles.smallCol]}>{p.fours ?? 0}</Text>
              <Text style={[styles.cell, styles.smallCol]}>{p.sixes ?? 0}</Text>
              <Text style={[styles.cell, styles.srCol]}>{p.strikeRate}</Text>
            </View>
          );
        })}
    </View>
  );
}

function BowlingTable({ innings }: { innings: Innings }) {
  const bowlingPlayers = innings.bowlingPlayers ?? [];

  const topBowler = useMemo(() => {
    return bowlingPlayers.reduce<BowlingPlayer | null>((best, p) => {
      const wickets = p.wickets ?? 0;
      const bestWickets = best?.wickets ?? 0;
      if (!best) return wickets > 0 ? p : best;
      if (wickets > bestWickets) return p;
      if (wickets === bestWickets && wickets > 0) {
        return parseFloat(p.economy) < parseFloat(best.economy) ? p : best;
      }
      return best;
    }, null);
  }, [bowlingPlayers]);

  if (bowlingPlayers.length === 0) {
    return (
      <View style={styles.table}>
        <Text style={styles.tableTitle}>{innings.bowlingTeamName} · Bowling</Text>
        <Text style={styles.notStartedText}>Yet to bowl</Text>
      </View>
    );
  }

  return (
    <View style={styles.table}>
      <Text style={styles.tableTitle}>{innings.bowlingTeamName} · Bowling</Text>
      <View style={styles.tableHeaderRow}>
        <Text style={[styles.tableHeaderCell, styles.nameCol]}>Bowler</Text>
        <Text style={[styles.tableHeaderCell, styles.smallCol]}>O</Text>
        <Text style={[styles.tableHeaderCell, styles.smallCol]}>M</Text>
        <Text style={[styles.tableHeaderCell, styles.smallCol]}>R</Text>
        <Text style={[styles.tableHeaderCell, styles.smallCol]}>W</Text>
        <Text style={[styles.tableHeaderCell, styles.srCol]}>Econ</Text>
      </View>
      {bowlingPlayers
        .slice()
        .sort((a, b) => a.bowlOrder - b.bowlOrder)
        .map((p) => {
          const isTop = topBowler?.profileId === p.profileId && (p.wickets ?? 0) > 0;
          return (
            <View
              key={p.profileId}
              style={[styles.tableRow, isTop && styles.tableRowHighlight]}
            >
              <Text style={[styles.playerName, styles.nameCol]} numberOfLines={1}>
                {p.playerName}
              </Text>
              <Text style={[styles.cell, styles.smallCol]}>{formatOvers(p.overs)}</Text>
              <Text style={[styles.cell, styles.smallCol]}>{p.maidens ?? 0}</Text>
              <Text style={[styles.cell, styles.smallCol]}>{p.runsConceded ?? 0}</Text>
              <Text style={[styles.cell, styles.smallCol, isTop && styles.cellHighlight]}>
                {p.wickets ?? 0}
              </Text>
              <Text style={[styles.cell, styles.srCol]}>{p.economy}</Text>
            </View>
          );
        })}
    </View>
  );
}

export default function ScorecardScreen({ navigation, route }: Props) {
  const { matchId } = route.params;
  const [scorecard, setScorecard] = useState<Scorecard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [inningsIndex, setInningsIndex] = useState(0);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await getScorecard(matchId);
      setScorecard(data);
    } catch {
      setError("Couldn't load the scorecard. Pull to try again isn't available yet — go back and reopen.");
    }
  }, [matchId]);

  useEffect(() => {
    load();
  }, [load]);

  const isUnfinished = scorecard !== null && scorecard.matchStatus !== 'Completed';
  usePolling(load, POLL_INTERVAL_MS, isUnfinished);

  const innings = scorecard?.innnings ?? [];
  const activeInnings = innings[inningsIndex];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.backButton}>
          <Text style={styles.backButtonText}>‹</Text>
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Scorecard
          </Text>
          {scorecard?.matchResult ? (
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {scorecard.matchResult}
            </Text>
          ) : null}
        </View>
        {scorecard?.matchStatus === 'In progress' && <LiveBadge />}
      </View>

      {scorecard === null && !error ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error && scorecard === null ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : innings.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyText}>
            {scorecard?.matchStatus === 'Scheduled'
              ? "This match hasn't started yet — the scorecard will appear once play begins."
              : 'No scorecard data is available for this match.'}
          </Text>
        </View>
      ) : (
        <>
          {innings.length > 1 && (
            <View style={styles.inningsTabs}>
              {innings.map((inn, idx) => {
                const active = idx === inningsIndex;
                return (
                  <Pressable
                    key={inn.inningsNo}
                    onPress={() => setInningsIndex(idx)}
                    style={[styles.inningsTab, active && styles.inningsTabActive]}
                  >
                    <Text
                      style={[styles.inningsTabText, active && styles.inningsTabTextActive]}
                      numberOfLines={1}
                    >
                      {inn.battingTeamName}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {activeInnings && (
            <ScrollView contentContainerStyle={styles.scrollContent}>
              <View style={styles.scoreSummary}>
                <Text style={styles.scoreSummaryTeam}>{activeInnings.battingTeamName}</Text>
                {activeInnings.teamScore === null ? (
                  <Text style={styles.scoreSummaryPending}>Yet to bat</Text>
                ) : (
                  <>
                    <View style={styles.scoreSummaryRow}>
                      <Text style={styles.scoreSummaryScore}>
                        {activeInnings.teamScore}-{activeInnings.wickets ?? 0}
                      </Text>
                      <Text style={styles.scoreSummaryOvers}>({activeInnings.overs} ov)</Text>
                    </View>
                    <Text style={styles.scoreSummaryRR}>
                      CRR {runRate(activeInnings.teamScore, activeInnings.totalBalls)}
                    </Text>
                  </>
                )}
              </View>

              <BattingTable innings={activeInnings} />
              <BowlingTable innings={activeInnings} />
            </ScrollView>
          )}
        </>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  backButtonText: {
    fontSize: 22,
    lineHeight: 24,
    includeFontPadding: false,
    color: colors.ink,
    marginTop: -2,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    lineHeight: 23,
    includeFontPadding: false,
    color: colors.ink,
  },
  headerSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 16,
    includeFontPadding: false,
    color: colors.inkSecondary,
    marginTop: 1,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.liveTint,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.live,
  },
  liveBadgeText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
    lineHeight: 15,
    includeFontPadding: false,
    letterSpacing: 0.4,
    color: colors.live,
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
  emptyText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
    includeFontPadding: false,
    color: colors.inkMuted,
    textAlign: 'center',
  },
  inningsTabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  inningsTab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inningsTabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  inningsTabText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    lineHeight: 18,
    includeFontPadding: false,
    color: colors.inkSecondary,
  },
  inningsTabTextActive: {
    color: colors.surface,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  scoreSummary: {
    backgroundColor: colors.brand.navy,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
  },
  scoreSummaryTeam: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    lineHeight: 18,
    includeFontPadding: false,
    color: colors.inkMuted,
  },
  scoreSummaryRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 4,
  },
  scoreSummaryScore: {
    fontFamily: 'Inter_700Bold',
    fontSize: 32,
    lineHeight: 38,
    includeFontPadding: false,
    color: colors.surface,
    fontVariant: ['tabular-nums'],
  },
  scoreSummaryOvers: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    lineHeight: 20,
    includeFontPadding: false,
    color: colors.inkMuted,
  },
  scoreSummaryRR: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 16,
    includeFontPadding: false,
    color: colors.inkMuted,
    marginTop: 6,
  },
  scoreSummaryPending: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    lineHeight: 23,
    includeFontPadding: false,
    color: colors.inkMuted,
    marginTop: 4,
  },
  table: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  tableTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    lineHeight: 18,
    includeFontPadding: false,
    color: colors.ink,
    marginBottom: 10,
  },
  notStartedText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 18,
    includeFontPadding: false,
    color: colors.inkMuted,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },
  tableHeaderCell: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    lineHeight: 15,
    includeFontPadding: false,
    color: colors.inkMuted,
    letterSpacing: 0.3,
    textAlign: 'right',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceSubtle,
  },
  tableRowHighlight: {
    backgroundColor: colors.highlightBg,
    marginHorizontal: -14,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  nameCol: {
    flex: 1,
    paddingRight: 6,
    textAlign: 'left',
  },
  smallCol: {
    width: 30,
    textAlign: 'right',
  },
  srCol: {
    width: 52,
    textAlign: 'right',
  },
  playerName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    lineHeight: 18,
    includeFontPadding: false,
    color: colors.ink,
  },
  dismissal: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 15,
    includeFontPadding: false,
    color: colors.inkMuted,
    marginTop: 1,
  },
  dismissalNotOut: {
    color: colors.win,
  },
  cell: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 18,
    includeFontPadding: false,
    color: colors.ink,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
  cellHighlight: {
    fontFamily: 'Inter_700Bold',
    color: colors.highlightText,
  },
});
