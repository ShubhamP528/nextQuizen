import React from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useAnalytics } from '../../api/hooks';
import { ApiError } from '../../api/client';
import type { Analytics } from '../../api/types';
import { Badge, Button, Card, EmptyState, ErrorView, FlagBadge, Loading, Meter, ResultBadge, Row, Screen, SectionTitle, StatTile, Text } from '../../components/ui';
import { colors, fonts, radius, space } from '../../theme';
import { formatDuration, pct, plural, timeAgo } from '../../lib/format';
import { WEB_URL } from '../../config';
import type { AppScreenProps } from '../../navigation/types';

const HARD_THRESHOLD = 40;

/** Read-only results overview for people who manage the quiz. Editing and export stay on the web. */
export default function AnalyticsScreen({ route, navigation }: AppScreenProps<'Analytics'>) {
  const { id } = route.params;
  const { data, error, isLoading, refetch, isRefetching } = useAnalytics(id);

  if (isLoading) return <Loading label="Loading results" />;
  if (error) {
    const status = error instanceof ApiError ? error.status : 0;
    if (status === 403 || status === 404) {
      return (
        <Screen edges={[]}>
          <EmptyState title="Results aren't available to you" action={<Button title="Go back" variant="secondary" onPress={() => navigation.goBack()} />}>
            Only the author and organization admins can see everyone's results.
          </EmptyState>
        </Screen>
      );
    }
    return <ErrorView error={error} onRetry={refetch} />;
  }
  if (!data) return null;

  const { summary: s, quiz } = data;
  const none = s.attempts === 0;

  return (
    <Screen edges={['bottom']} onRefresh={refetch} refreshing={isRefetching} testID="screen-analytics">
      <Text variant="title" accessibilityRole="header">
        {quiz.title}
      </Text>
      <Text variant="small" style={{ marginTop: 4 }}>
        {plural(quiz.questionCount, 'question')}, pass mark {pct(quiz.passingScore)}
      </Text>

      <View style={styles.tiles}>
        <StatTile label="People" value={s.participants} detail={plural(s.attempts, 'attempt')} />
        <StatTile label="Average" value={none ? '—' : pct(s.average)} />
        <StatTile label="Median" value={none ? '—' : pct(s.median)} />
        <StatTile label="Pass rate" value={none ? '—' : pct(s.passRate)} tone={none ? undefined : s.passRate >= 50 ? 'pass' : 'fail'} />
        <StatTile label="Average time" value={none ? '—' : formatDuration(s.averageDurationSeconds)} />
        <StatTile label="Flagged" value={s.flaggedAttempts} detail="Left the test" />
      </View>

      {data.completion ? <Completion completion={data.completion} /> : null}

      {none ? (
        <View style={{ marginTop: space.xl }}>
          <EmptyState title="No submissions yet">Scores, the distribution and question analysis appear here as people submit.</EmptyState>
        </View>
      ) : (
        <>
          <SectionTitle>Score distribution</SectionTitle>
          <Card>
            <Distribution bands={data.distribution} passingScore={quiz.passingScore} />
          </Card>

          <SectionTitle>Question analysis</SectionTitle>
          <View style={{ gap: space.md }}>
            {data.items.map(item => (
              <Card key={item.index}>
                <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
                  <Text variant="smallStrong">{item.index + 1}.</Text>
                  <Text style={{ flex: 1 }}>{item.question}</Text>
                </View>
                <View style={styles.rateRow}>
                  <View style={{ flex: 1 }}>
                    <Meter value={item.correctRate ?? 0} tone={(item.correctRate ?? 0) < HARD_THRESHOLD ? 'fail' : 'pass'} label="Answered correctly" />
                  </View>
                  <Text variant="smallStrong">{item.correctRate === null ? '—' : pct(item.correctRate)}</Text>
                  {item.correctRate !== null && item.correctRate < HARD_THRESHOLD ? <Badge tone="fail">Hard</Badge> : null}
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.sm }}>
                  {item.picks.map((p, i) => (
                    <Badge key={i} tone={p.isAnswer ? 'pass' : 'neutral'}>
                      {`${String.fromCharCode(65 + i)} ${p.count}`}
                    </Badge>
                  ))}
                </View>
              </Card>
            ))}
          </View>

          <SectionTitle>Submissions</SectionTitle>
          <View style={styles.list}>
            {data.attempts.map((a, i) => (
              <View key={a.id} style={i > 0 ? styles.divider : undefined}>
                <Row
                  title={a.name}
                  subtitle={`${pct(a.score)}, ${formatDuration(a.durationSeconds)}, ${timeAgo(a.submittedAt)}${a.attemptNumber > 1 ? `, attempt ${a.attemptNumber}` : ''}`}
                  right={
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <ResultBadge passed={a.passed} />
                      {a.flagged ? <FlagBadge tabSwitches={a.tabSwitches} penalty={a.penalty} /> : null}
                    </View>
                  }
                  onPress={() => navigation.navigate('Result', { attemptId: a.id })}
                />
              </View>
            ))}
          </View>
        </>
      )}

      <Button
        title="Edit or export on the website"
        variant="secondary"
        icon="link"
        onPress={() => Linking.openURL(`${WEB_URL}/assessments/${id}`)}
        style={{ marginTop: space.xl }}
      />
    </Screen>
  );
}

function Completion({ completion }: { completion: NonNullable<Analytics['completion']> }) {
  const { expected, completed, pending } = completion;
  const all = expected > 0 && completed === expected;
  return (
    <Card style={{ marginTop: space.lg }}>
      <Text variant="label">Completion</Text>
      <Text variant="small" style={{ marginTop: 2, marginBottom: space.sm }}>
        {completed} of {plural(expected, 'person', 'people')} expected have submitted.
      </Text>
      <Meter value={expected ? (completed / expected) * 100 : 0} tone={all ? 'pass' : 'brand'} height={8} label="Completion" />
      {pending.length > 0 ? (
        <>
          <Text variant="smallStrong" style={{ marginTop: space.md }}>
            Still to submit ({pending.length})
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.sm }}>
            {pending.slice(0, 30).map(p => (
              <Badge key={p.id}>{p.name}</Badge>
            ))}
            {pending.length > 30 ? <Text variant="small">and {pending.length - 30} more</Text> : null}
          </View>
        </>
      ) : all ? (
        <Text variant="smallStrong" style={{ color: colors.pass, marginTop: space.sm }}>
          Everyone has submitted.
        </Text>
      ) : null}
    </Card>
  );
}

function Distribution({ bands, passingScore }: { bands: Analytics['distribution']; passingScore: number }) {
  const max = Math.max(1, ...bands.map(b => b.count));
  const HEIGHT = 120;
  const passLeft = `${Math.min(100, Math.max(0, passingScore))}%` as const;
  return (
    <View accessible accessibilityLabel={`Score distribution, pass mark ${passingScore}%. ${bands.map(b => `${b.from} to ${b.to}: ${b.count}`).join(', ')}`}>
      <View style={{ height: HEIGHT + 18 }}>
        <View style={[styles.bars, { height: HEIGHT }]}>
          {bands.map(b => {
            const h = b.count ? Math.max(4, (b.count / max) * (HEIGHT - 16)) : 0;
            return (
              <View key={b.from} style={styles.barCol}>
                {b.count ? <Text style={styles.barCount}>{b.count}</Text> : null}
                <View style={{ height: h, backgroundColor: b.to < passingScore ? colors.pen : colors.brand, borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
              </View>
            );
          })}
        </View>
        <View style={[styles.passLine, { left: passLeft, height: HEIGHT }]} />
        <View style={styles.axis}>
          {bands.map(b => (
            <Text key={b.from} style={styles.axisLabel}>
              {b.from}
            </Text>
          ))}
        </View>
      </View>
      <Text variant="small" style={{ marginTop: space.sm }}>
        Red: below the pass mark. Dashed line: pass mark {passingScore}%.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.xl },
  rateRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.md },
  list: { backgroundColor: colors.card, borderRadius: radius.panel, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, borderBottomWidth: 1, borderBottomColor: colors.lineStrong },
  barCol: { flex: 1, justifyContent: 'flex-end' },
  barCount: { fontFamily: fonts.bodySemibold, fontSize: 11, color: colors.ink, textAlign: 'center', marginBottom: 2 },
  passLine: { position: 'absolute', top: 0, width: 0, borderLeftWidth: 1.5, borderStyle: 'dashed', borderColor: colors.ink },
  axis: { flexDirection: 'row', gap: 4, marginTop: 4 },
  axisLabel: { flex: 1, textAlign: 'center', fontFamily: fonts.body, fontSize: 10, color: colors.muted },
});
