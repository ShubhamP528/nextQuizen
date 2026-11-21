import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useQuizSummary } from '../../api/hooks';
import { ApiError } from '../../api/client';
import { Badge, Button, Card, EmptyState, ErrorView, Loading, Screen, Text } from '../../components/ui';
import Icon, { type IconName } from '../../components/Icon';
import { colors, fonts, radius, space } from '../../theme';
import { formatDate, pct } from '../../lib/format';
import type { AppScreenProps } from '../../navigation/types';
import type { QuizSettings } from '../../api/types';

export default function QuizStartScreen({ route, navigation }: AppScreenProps<'QuizStart'>) {
  const { id } = route.params;
  const { data, error, isLoading, refetch, isRefetching } = useQuizSummary(id);

  if (isLoading) return <Loading label="Loading quiz" />;
  if (error) {
    const status = error instanceof ApiError ? error.status : 0;
    if (status === 403 || status === 404) {
      return (
        <Screen edges={[]}>
          <EmptyState
            title={status === 404 ? 'Quiz not found' : "You don't have access to this quiz"}
            action={<Button title="Go back" variant="secondary" onPress={() => navigation.goBack()} />}
          >
            {status === 404 ? 'It may have been deleted.' : 'Ask the person who shared it to add you, or check you are in the right organization.'}
          </EmptyState>
        </Screen>
      );
    }
    return <ErrorView error={error} onRetry={refetch} />;
  }
  if (!data) return null;

  const { quiz, canTake, canManage, blockedReason, attemptsUsed, attemptsLeft, hasInProgress, bestScore } = data;
  const s = quiz.settings;
  const outOfAttempts = attemptsLeft === 0 && !hasInProgress;
  const startLabel = hasInProgress ? 'Resume' : attemptsUsed ? `Start attempt ${attemptsUsed + 1}` : 'Start';
  const disabledReason = !canTake ? blockedReason || "You can't take this quiz right now" : outOfAttempts ? `You've used all ${s.maxAttempts} attempts` : null;

  return (
    <Screen edges={['bottom']} onRefresh={refetch} refreshing={isRefetching} testID="screen-quiz-start">
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        {quiz.category ? <Badge>{quiz.category}</Badge> : null}
        {quiz.status !== 'published' ? <Badge tone="warn">{quiz.status === 'draft' ? 'Draft preview' : 'Archived'}</Badge> : null}
        {hasInProgress ? <Badge tone="warn">In progress</Badge> : null}
      </View>
      <Text variant="hero" accessibilityRole="header" style={{ marginTop: space.sm }}>
        {quiz.title}
      </Text>
      {quiz.description ? <Text style={{ color: colors.ink2, marginTop: space.sm }}>{quiz.description}</Text> : null}

      <View style={styles.grid}>
        <Fact label="Questions" value={String(quiz.questionCount)} />
        <Fact label="Time limit" value={s.timeLimitMinutes ? `${s.timeLimitMinutes} min` : 'None'} />
        <Fact label="Pass mark" value={pct(s.passingScore)} />
        <Fact label="Total points" value={String(quiz.totalPoints)} />
        <Fact label="Attempts" value={attemptsLeft === null ? 'Unlimited' : `${attemptsLeft} of ${s.maxAttempts} left`} />
        <Fact label="Due" value={quiz.dueAt ? formatDate(quiz.dueAt, { time: true }) : 'No due date'} />
      </View>

      {bestScore !== null ? (
        <Text style={{ marginTop: space.lg, color: colors.ink2 }}>
          Your best score so far is <Text variant="bodyStrong">{pct(bestScore)}</Text>.
        </Text>
      ) : null}

      {disabledReason ? (
        <View style={styles.notice} accessibilityRole="alert">
          <Text style={{ color: colors.warn, fontFamily: fonts.bodyMedium }}>{disabledReason}</Text>
        </View>
      ) : (
        <View style={{ marginTop: space.lg, gap: space.sm }}>
          <Note icon="check" tone={colors.pass} text="Your answers save as you go. If you lose your connection, come back and continue where you stopped." />
          {s.timeLimitMinutes > 0 ? (
            <Note icon="clock" tone={colors.warn} text="The timer starts when you press start and keeps running if you leave. Your answers are submitted automatically when it runs out." />
          ) : null}
          {s.questionTimeSeconds > 0 ? (
            <Note
              icon="clock"
              tone={colors.warn}
              text={`Each question has ${s.questionTimeSeconds} seconds. Questions come one at a time, you can't go back, and when a question's time runs out the test moves on.`}
            />
          ) : null}
        </View>
      )}

      {!disabledReason && s.tabSwitchPolicy !== 'off' ? (
        <Card style={[styles.rule]}>
          <Text variant="label">Stay in the app until you submit</Text>
          <Text style={{ color: colors.ink2, marginTop: 2 }}>{leaveRule(s)}</Text>
        </Card>
      ) : null}

      <Button
        title={startLabel}
        size="lg"
        disabled={!!disabledReason}
        onPress={() => navigation.navigate('Player', { id })}
        style={{ marginTop: space.xl }}
        testID="button-start"
        accessibilityHint={disabledReason ?? undefined}
      />

      <View style={{ marginTop: space.md, gap: space.xs }}>
        {s.showLeaderboard || canManage ? (
          <LinkRow icon="trophy" label="Leaderboard" onPress={() => navigation.navigate('Leaderboard', { id })} testID="link-leaderboard" />
        ) : null}
        {canManage ? <LinkRow icon="chart" label="Results overview" onPress={() => navigation.navigate('Analytics', { id })} testID="link-analytics" /> : null}
      </View>
    </Screen>
  );
}

function leaveRule(s: QuizSettings): string {
  switch (s.tabSwitchPolicy) {
    case 'penalize':
      return `Leaving the app takes ${s.tabSwitchPenalty}% off your score each time.`;
    case 'auto_submit':
      return `Leaving the app ${s.tabSwitchLimit} ${s.tabSwitchLimit === 1 ? 'time submits' : 'times submits'} your test automatically.`;
    default:
      return 'Leaving the app is recorded and shown next to your result and on the leaderboard.';
  }
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text variant="small">{label}</Text>
      <Text variant="bodyStrong" style={{ marginTop: 2 }}>
        {value}
      </Text>
    </View>
  );
}

function Note({ icon, tone, text }: { icon: IconName; tone: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      <View style={{ paddingTop: 2 }}>
        <Icon name={icon} size={16} color={tone} />
      </View>
      <Text variant="small" style={{ flex: 1, color: colors.ink2 }}>
        {text}
      </Text>
    </View>
  );
}

function LinkRow({ icon, label, onPress, testID }: { icon: IconName; label: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" testID={testID} style={styles.link} hitSlop={4}>
      <Icon name={icon} size={18} color={colors.brand} />
      <Text variant="bodyStrong" style={{ color: colors.brand }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: space.xl,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.control,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  fact: { width: '50%', padding: space.md, borderColor: colors.line, borderBottomWidth: 1, borderRightWidth: 1 },
  notice: { marginTop: space.lg, padding: space.md, borderRadius: radius.control, backgroundColor: colors.warnSoft, borderWidth: 1, borderColor: '#a86a1040' },
  rule: { marginTop: space.lg, backgroundColor: colors.warnSoft, borderColor: '#a86a1040' },
  link: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44 },
});
