import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useLeaderboard } from '../../api/hooks';
import { ApiError } from '../../api/client';
import { Avatar, Badge, Button, EmptyState, ErrorView, FlagBadge, Loading, Screen, Text } from '../../components/ui';
import { colors, fonts, radius, space } from '../../theme';
import { formatDuration, pct } from '../../lib/format';
import type { AppScreenProps } from '../../navigation/types';

export default function LeaderboardScreen({ route, navigation }: AppScreenProps<'Leaderboard'>) {
  const { id } = route.params;
  const { data, error, isLoading, refetch, isRefetching } = useLeaderboard(id);

  if (isLoading) return <Loading label="Loading leaderboard" />;
  if (error) {
    const status = error instanceof ApiError ? error.status : 0;
    if (status === 403 || status === 404) {
      return (
        <Screen edges={[]}>
          <EmptyState title="This leaderboard isn't available" action={<Button title="Go back" variant="secondary" onPress={() => navigation.goBack()} />}>
            The author keeps rankings private for this quiz.
          </EmptyState>
        </Screen>
      );
    }
    return <ErrorView error={error} onRetry={refetch} />;
  }
  if (!data) return null;

  const mine = data.entries.find(e => e.userId === data.me);

  return (
    <Screen edges={['bottom']} onRefresh={refetch} refreshing={isRefetching} testID="screen-leaderboard">
      <Text variant="title" accessibilityRole="header">
        {data.quiz.title}
      </Text>
      <Text variant="small" style={{ marginTop: 4 }}>
        Each person's best attempt. Ties go to whoever finished faster.
      </Text>
      {mine ? (
        <View style={{ marginTop: space.md }}>
          <Badge tone="brand">{`You're ranked ${mine.rank} of ${data.entries.length}`}</Badge>
        </View>
      ) : null}

      {data.entries.length === 0 ? (
        <View style={{ marginTop: space.xl }}>
          <EmptyState title="No one has finished yet" action={<Button title="Take the quiz" onPress={() => navigation.navigate('QuizStart', { id })} />}>
            Finish it first and your name goes at the top.
          </EmptyState>
        </View>
      ) : (
        <View style={styles.list}>
          {data.entries.map((e, i) => {
            const me = e.userId === data.me;
            return (
              <View
                key={e.userId}
                style={[styles.row, i > 0 && styles.divider, me && { backgroundColor: colors.brandSoft }]}
                accessible
                accessibilityLabel={`Rank ${e.rank}, ${e.name}${me ? ', you' : ''}, ${pct(e.score)}, ${formatDuration(e.durationSeconds)}${e.flagged ? `, left the test ${e.tabSwitches} times` : ''}`}
              >
                <View style={[styles.rank, e.rank <= 3 && { backgroundColor: colors.ink, borderColor: colors.ink }]}>
                  <Text style={[styles.rankText, e.rank <= 3 && { color: colors.white }]}>{e.rank}</Text>
                </View>
                <Avatar name={e.name} size={30} />
                <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {e.name}
                    {me ? <Text style={{ color: colors.brandStrong }}> (you)</Text> : null}
                  </Text>
                  {e.flagged ? <FlagBadge tabSwitches={e.tabSwitches} penalty={e.penalty} /> : null}
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.score}>{pct(e.score)}</Text>
                  <Text variant="small">{formatDuration(e.durationSeconds)}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: space.xl, backgroundColor: colors.card, borderRadius: radius.panel, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md, minHeight: 60 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  rank: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontFamily: fonts.bodySemibold, fontSize: 13, color: colors.ink2 },
  score: { fontFamily: fonts.display, fontSize: 18, color: colors.ink, fontVariant: ['tabular-nums'] },
});
