import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useReview } from '../../api/hooks';
import { ApiError } from '../../api/client';
import type { ReviewQuestion } from '../../api/types';
import { Badge, Bubble, Button, Card, EmptyState, ErrorView, FlagBadge, Loading, Screen, SectionTitle, Text, type BubbleState } from '../../components/ui';
import Icon from '../../components/Icon';
import { colors, fonts, radius, space } from '../../theme';
import { formatDate, formatDuration, letterFor, pct } from '../../lib/format';
import type { AppScreenProps } from '../../navigation/types';

const fmtPoints = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export default function ResultScreen({ route, navigation }: AppScreenProps<'Result'>) {
  const { attemptId } = route.params;
  const { data: r, error, isLoading, refetch, isRefetching } = useReview(attemptId);

  if (isLoading) return <Loading label="Loading your result" />;
  if (error) {
    const status = error instanceof ApiError ? error.status : 0;
    if (status === 403 || status === 404) {
      return (
        <Screen edges={[]}>
          <EmptyState title={status === 404 ? 'Result not found' : "You can't view this result"} action={<Button title="Go back" variant="secondary" onPress={() => navigation.goBack()} />} />
        </Screen>
      );
    }
    return <ErrorView error={error} onRetry={refetch} />;
  }
  if (!r) return null;

  const viewingOther = r.canManage && !r.taker.isMe;
  const correctCount = r.questions.filter(q => q.isCorrect).length;

  return (
    <Screen edges={['bottom']} onRefresh={refetch} refreshing={isRefetching} testID="screen-result">
      <Card style={{ padding: space.xl }}>
        <Text variant="small">
          {viewingOther ? `${r.taker.name}'s score on ` : 'Your score on '}
          <Text variant="smallStrong">{r.quiz.title}</Text>
        </Text>

        {/* The signature moment: the score, underlined with a highlighter stroke */}
        <View style={styles.scoreWrap} accessible accessibilityLabel={`Score ${pct(r.score)}`}>
          <View style={styles.highlighter} />
          <Text style={styles.score} testID="result-score">
            {pct(r.score)}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
          <View style={[styles.verdict, { backgroundColor: r.passed ? colors.pass : colors.pen }]}>
            {r.passed ? <Icon name="check" size={14} color={colors.white} strokeWidth={2.6} /> : null}
            <Text style={styles.verdictText}>{r.passed ? 'Passed' : 'Not passed'}</Text>
          </View>
          <Text variant="small" style={{ color: colors.ink2 }}>
            Pass mark {pct(r.quiz.passingScore)}
          </Text>
        </View>

        {r.submitReason === 'time' ? (
          <Text variant="small" style={{ color: colors.warn, marginTop: space.md }}>
            Time ran out, so the answers saved at that moment were submitted automatically.
          </Text>
        ) : null}
        {r.submitReason === 'tab_switch' ? (
          <Text variant="small" style={{ color: colors.pen, marginTop: space.md }}>
            The test was submitted automatically after leaving it {r.integrity.tabSwitches} times.
          </Text>
        ) : null}
        {r.integrity.flagged ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap', marginTop: space.md }}>
            <FlagBadge tabSwitches={r.integrity.tabSwitches} />
            {r.integrity.penalty > 0 ? (
              <Text variant="small" style={{ color: colors.ink2 }}>
                {pct(r.integrity.penalty)} deducted from {pct(r.integrity.rawScore)}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.stats}>
          <Stat label="Correct" value={`${r.correct} of ${r.total}`} />
          <Stat label="Points" value={`${fmtPoints(r.pointsEarned)} of ${fmtPoints(r.pointsTotal)}`} />
          <Stat label="Time taken" value={formatDuration(r.durationSeconds)} />
          <Stat label="Attempt" value={`#${r.attemptNumber}`} />
          <Stat label="Submitted" value={formatDate(r.submittedAt, { time: true })} wide />
        </View>
      </Card>

      <View style={{ gap: space.sm, marginTop: space.lg }}>
        {!viewingOther ? <Button title="Try again" onPress={() => navigation.navigate('QuizStart', { id: r.quiz.id })} testID="button-try-again" /> : null}
        {r.quiz.showLeaderboard ? <Button title="Leaderboard" variant="secondary" icon="trophy" onPress={() => navigation.navigate('Leaderboard', { id: r.quiz.id })} /> : null}
        <Button
          title={viewingOther ? 'Back' : 'Done'}
          variant="ghost"
          onPress={() => (viewingOther ? navigation.goBack() : navigation.navigate('Tabs', { screen: 'Home' }))}
          testID="button-done"
        />
      </View>

      {r.revealed ? (
        <>
          <SectionTitle
            action={
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Badge tone="pass">{`${correctCount} correct`}</Badge>
                <Badge tone="fail">{`${r.questions.length - correctCount} wrong`}</Badge>
              </View>
            }
          >
            Answers
          </SectionTitle>
          <View style={{ gap: space.md }}>
            {r.questions.map((q, i) => (
              <ReviewCard key={q.index} q={q} number={i + 1} viewer={viewingOther ? r.taker.name : null} />
            ))}
          </View>
        </>
      ) : (
        <Card style={{ marginTop: space.xl }}>
          <Text variant="label">Answers aren't shown yet</Text>
          <Text style={{ color: colors.ink2, marginTop: 4 }}>
            {r.quiz.revealAnswers === 'after_due' && r.quiz.dueAt
              ? `Correct answers appear after the due date, ${formatDate(r.quiz.dueAt, { time: true })}.`
              : 'The author chose not to share the correct answers for this quiz.'}
          </Text>
        </Card>
      )}
    </Screen>
  );
}

function Stat({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <View style={{ width: wide ? '100%' : '50%', paddingVertical: space.sm }}>
      <Text variant="small">{label}</Text>
      <Text variant="bodyStrong" style={{ fontFamily: fonts.displaySemibold, fontSize: 18 }}>
        {value}
      </Text>
    </View>
  );
}

function ReviewCard({ q, number, viewer }: { q: ReviewQuestion; number: number; viewer: string | null }) {
  const who = viewer ? `${viewer}'s answer` : 'Your answer';
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm }}>
        <Text variant="smallStrong">Question {number}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text variant="small">
            {q.isCorrect ? fmtPoints(q.points) : 0}/{fmtPoints(q.points)}
          </Text>
          {q.selected === null ? <Badge>Not answered</Badge> : <Badge tone={q.isCorrect ? 'pass' : 'fail'}>{q.isCorrect ? 'Correct' : 'Incorrect'}</Badge>}
        </View>
      </View>
      <Text style={{ fontSize: 16, lineHeight: 23, marginTop: space.sm }}>{q.question}</Text>

      <View style={{ gap: space.sm, marginTop: space.md }}>
        {q.options.map((opt, i) => {
          const isAnswer = opt === q.answer;
          const isPick = opt === q.selected;
          let state: BubbleState = 'empty';
          let label = '';
          if (isAnswer && isPick) {
            state = 'correct';
            label = `${who}, correct`;
          } else if (isPick) {
            state = 'wrong';
            label = who;
          } else if (isAnswer) {
            state = 'missed';
            label = 'Correct answer';
          }
          return (
            <View
              key={i}
              accessible
              accessibilityLabel={`${letterFor(i)}. ${opt}${label ? `. ${label}` : ''}`}
              style={[
                styles.option,
                state === 'correct' && { backgroundColor: colors.passSoft, borderColor: '#0f7d5655' },
                state === 'wrong' && { backgroundColor: colors.penSoft, borderColor: '#c9354a55' },
                state === 'missed' && { borderColor: colors.pass, borderStyle: 'dashed' },
              ]}
            >
              <Bubble letter={letterFor(i)} state={state} size={28} />
              <Text style={{ flex: 1 }}>{opt}</Text>
              {label ? (
                <Text variant="small" style={{ color: state === 'wrong' ? colors.pen : colors.pass, fontFamily: fonts.bodySemibold }}>
                  {label}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>

      {q.explanation ? (
        <View style={styles.explanation}>
          <Text variant="smallStrong">Why</Text>
          <Text variant="small" style={{ color: colors.ink2, marginTop: 2 }}>
            {q.explanation}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  scoreWrap: { alignSelf: 'flex-start', marginVertical: space.md, paddingHorizontal: 4 },
  highlighter: { position: 'absolute', left: 0, right: 0, bottom: 10, height: 26, backgroundColor: colors.mark, borderRadius: 3, transform: [{ rotate: '-1.5deg' }] },
  score: { fontFamily: fonts.display, fontSize: 72, lineHeight: 80, color: colors.ink, letterSpacing: -2, fontVariant: ['tabular-nums'] },
  verdict: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  verdictText: { color: colors.white, fontFamily: fonts.bodySemibold, fontSize: 13 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', marginTop: space.lg, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.line },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.control, borderWidth: 1, borderColor: colors.line },
  explanation: { marginTop: space.md, padding: space.md, backgroundColor: colors.paper, borderRadius: radius.control },
});
