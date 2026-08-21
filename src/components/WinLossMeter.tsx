import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import type { Match } from '../types/match';
import { getOutcome } from '../utils/matchOutcome';

const METER_COLORS = {
  win: colors.win,
  loss: colors.loss,
  unknown: colors.inkMuted,
};

export default function WinLossMeter({
  matches,
  ourTeamId,
}: {
  matches: Match[];
  ourTeamId: string;
}) {
  const stats = useMemo(() => {
    let won = 0;
    let lost = 0;
    let unknown = 0;

    for (const match of matches) {
      if (match.matchStatus !== 'Completed') continue;
      const ourTeam = match.teams.find((t) => t.teamId === ourTeamId);
      if (!ourTeam) continue;

      const outcome = getOutcome(match, ourTeam);
      if (outcome === 'win') won += 1;
      else if (outcome === 'loss') lost += 1;
      else unknown += 1;
    }

    const played = won + lost + unknown;
    const winRate = played > 0 ? Math.round((won / played) * 100) : 0;
    return { won, lost, unknown, played, winRate };
  }, [matches, ourTeamId]);

  if (stats.played === 0) return null;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.label}>Season form</Text>
          <Text style={styles.subLabel}>{stats.played} matches played</Text>
        </View>
        <Text style={styles.winRate}>
          {stats.winRate}
          <Text style={styles.winRateSuffix}>%</Text>
        </Text>
      </View>

      <View style={styles.barTrack}>
        {stats.won > 0 && (
          <View style={[styles.segment, { flex: stats.won, backgroundColor: METER_COLORS.win }]} />
        )}
        {stats.lost > 0 && (
          <View style={[styles.segment, { flex: stats.lost, backgroundColor: METER_COLORS.loss }]} />
        )}
        {stats.unknown > 0 && (
          <View
            style={[styles.segment, { flex: stats.unknown, backgroundColor: METER_COLORS.unknown }]}
          />
        )}
      </View>

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: METER_COLORS.win }]} />
          <Text style={styles.legendText}>
            Won <Text style={styles.legendCount}>{stats.won}</Text>
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: METER_COLORS.loss }]} />
          <Text style={styles.legendText}>
            Lost <Text style={styles.legendCount}>{stats.lost}</Text>
          </Text>
        </View>
        {stats.unknown > 0 && (
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: METER_COLORS.unknown }]} />
            <Text style={styles.legendText}>
              No result <Text style={styles.legendCount}>{stats.unknown}</Text>
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    lineHeight: 15,
    includeFontPadding: false,
    color: colors.inkMuted,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  subLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 18,
    includeFontPadding: false,
    color: colors.inkSecondary,
    marginTop: 2,
  },
  winRate: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    lineHeight: 32,
    includeFontPadding: false,
    color: colors.ink,
  },
  winRateSuffix: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: colors.inkMuted,
  },
  barTrack: {
    flexDirection: 'row',
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    gap: 2,
  },
  segment: {
    height: '100%',
  },
  legendRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 18,
    includeFontPadding: false,
    color: colors.inkSecondary,
  },
  legendCount: {
    fontFamily: 'Inter_700Bold',
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
});
