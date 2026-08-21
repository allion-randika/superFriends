import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import type { Match } from '../types/match';
import { getOutcome, type Outcome } from '../utils/matchOutcome';

function formatDate(dateStr: string, timeStr: string): { date: string; time: string } {
  const parsed = new Date(`${dateStr}T${timeStr}:00`);
  return {
    date: parsed.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
    time: parsed.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
  };
}

function LiveDot() {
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
  return <Animated.View style={[styles.liveDot, { opacity }]} />;
}

const OUTCOME_META: Record<Outcome, { label: string; accent: string; bg: string; text: string }> = {
  win: { label: 'WON', accent: colors.win, bg: colors.winTint, text: colors.win },
  loss: { label: 'LOST', accent: colors.loss, bg: colors.lossTint, text: colors.loss },
  live: { label: 'LIVE', accent: colors.live, bg: colors.liveTint, text: colors.live },
  upcoming: { label: 'UPCOMING', accent: colors.upcoming, bg: colors.upcomingTint, text: colors.upcoming },
  unknown: { label: 'RESULT N/A', accent: colors.inkMuted, bg: colors.surfaceMuted, text: colors.inkSecondary },
};

export default function MatchCard({ match, ourTeamId }: { match: Match; ourTeamId: string }) {
  const ourTeam = match.teams.find((t) => t.teamId === ourTeamId);
  const opponent = match.teams.find((t) => t.teamId !== ourTeamId);
  if (!ourTeam || !opponent) return null;

  const outcome = getOutcome(match, ourTeam);
  const meta = OUTCOME_META[outcome];
  const { date, time } = formatDate(match.matchDate, match.matchTime);

  return (
    <View style={[styles.card, { borderLeftColor: meta.accent }]}>
      <View style={styles.topRow}>
        <View style={styles.badges}>
          <View style={styles.formatBadge}>
            <Text style={styles.formatBadgeText}>{match.matchFormat}</Text>
          </View>
          {match.tournamentName ? (
            <Text style={styles.tournament} numberOfLines={1}>
              {match.tournamentName}
            </Text>
          ) : null}
        </View>
        <View style={[styles.statusPill, { backgroundColor: meta.bg }]}>
          {outcome === 'live' && <LiveDot />}
          <Text style={[styles.statusPillText, { color: meta.text }]}>{meta.label}</Text>
        </View>
      </View>

      <View style={styles.teams}>
        <View style={styles.teamRow}>
          <Text style={[styles.teamName, styles.ourTeamName]} numberOfLines={1}>
            {ourTeam.teamName}
          </Text>
          <Text style={styles.score}>{ourTeam.teamScore ?? '—'}</Text>
        </View>
        <View style={styles.teamRow}>
          <Text style={styles.teamName} numberOfLines={1}>
            {opponent.teamName}
          </Text>
          <Text style={styles.score}>{opponent.teamScore ?? '—'}</Text>
        </View>
      </View>

      {match.matchResult ? <Text style={styles.result}>{match.matchResult}</Text> : null}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {date} · {time}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderLeftWidth: 4,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 8,
  },
  formatBadge: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  formatBadgeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    lineHeight: 15,
    includeFontPadding: false,
    color: colors.inkSecondary,
    letterSpacing: 0.3,
  },
  tournament: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 16,
    includeFontPadding: false,
    color: colors.inkMuted,
    flexShrink: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusPillText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
    lineHeight: 15,
    includeFontPadding: false,
    letterSpacing: 0.4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.live,
  },
  teams: {
    gap: 8,
    marginBottom: 4,
  },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  teamName: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    lineHeight: 20,
    includeFontPadding: false,
    color: colors.ink,
  },
  ourTeamName: {
    fontFamily: 'Inter_700Bold',
  },
  score: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    lineHeight: 20,
    includeFontPadding: false,
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  result: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 16,
    includeFontPadding: false,
    color: colors.inkSecondary,
    marginTop: 8,
  },
  footer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
  },
  footerText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 16,
    includeFontPadding: false,
    color: colors.inkMuted,
  },
});
