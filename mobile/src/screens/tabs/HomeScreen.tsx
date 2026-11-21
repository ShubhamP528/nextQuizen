import React from 'react';
import { View } from 'react-native';
import { useDashboard } from '../../api/hooks';
import type { AssignedQuiz, Dashboard, OrgOverview } from '../../api/types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorView,
  Loading,
  ResultBadge,
  Row,
  Screen,
  SectionTitle,
  StatTile,
  Text,
} from '../../components/ui';
import { colors, fonts, space } from '../../theme';
import { formatDate, pct, plural, timeAgo } from '../../lib/format';
import type { TabScreenProps } from '../../navigation/types';

type Nav = TabScreenProps<'Home'>['navigation'];

export default function HomeScreen({ navigation }: TabScreenProps<'Home'>) {
  const { data, isLoading, error, refetch, isRefetching } = useDashboard();

  if (isLoading) return <Loading label="Loading your dashboard" />;
  if (error || !data) return <ErrorView error={error} onRetry={refetch} />;

  const firstName = data.context.user.name.split(' ')[0];
  return (
    <Screen onRefresh={refetch} refreshing={isRefetching} testID="screen-home">
      {data.context.staff && data.overview ? (
        <StaffHome data={data} overview={data.overview} firstName={firstName} navigation={navigation} />
      ) : (
        <LearnerHome data={data} firstName={firstName} navigation={navigation} />
      )}
    </Screen>
  );
}

function Greeting({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={{ marginBottom: space.xl }}>
      <Text variant="hero" accessibilityRole="header">
        {title}
      </Text>
      <Text style={{ color: colors.ink2, marginTop: space.xs }}>{subtitle}</Text>
    </View>
  );
}

// ---------- Learner ----------

const STATE_BADGE: Record<AssignedQuiz['state'], { label: string; tone: 'brand' | 'warn' | 'pass' | 'fail' | 'neutral' }> = {
  todo: { label: 'To do', tone: 'brand' },
  in_progress: { label: 'In progress', tone: 'warn' },
  done: { label: 'Done', tone: 'pass' },
  missed: { label: 'Missed', tone: 'fail' },
  upcoming: { label: 'Opens later', tone: 'neutral' },
};

function assignedMeta(q: AssignedQuiz): string {
  const parts = [plural(q.questionCount, 'question')];
  if (q.settings?.timeLimitMinutes) parts.push(`${q.settings.timeLimitMinutes} min`);
  if (q.dueAt) parts.push(`due ${formatDate(q.dueAt, { time: true })}`);
  return parts.join(', ');
}

function actionLabel(q: AssignedQuiz): string | null {
  if (q.state === 'in_progress') return 'Resume';
  if (q.state === 'todo') return 'Start';
  if (q.state === 'done' && q.attemptsLeft !== 0) return 'Try again';
  return null;
}

function AssignedCard({ quiz, navigation }: { quiz: AssignedQuiz; navigation: Nav }) {
  const badge = STATE_BADGE[quiz.state];
  const action = actionLabel(quiz);
  return (
    <Card
      onPress={() => navigation.navigate('QuizStart', { id: quiz.id })}
      testID={`quiz-${quiz.id}`}
      accessibilityLabel={`${quiz.title}, ${badge.label}`}
      style={{ marginBottom: space.md }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={2}>
          {quiz.title}
        </Text>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </View>
      <Text variant="small" style={{ marginTop: space.xs }}>
        {assignedMeta(quiz)}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.md }}>
        <Text variant="small" style={{ color: colors.ink2 }}>
          {quiz.bestScore !== null ? `Best ${pct(quiz.bestScore)}` : ''}
        </Text>
        {action ? (
          <Button
            title={action}
            size="sm"
            variant={quiz.state === 'done' ? 'secondary' : 'primary'}
            onPress={() => navigation.navigate('QuizStart', { id: quiz.id })}
          />
        ) : null}
      </View>
    </Card>
  );
}

function LearnerHome({ data, firstName, navigation }: { data: Dashboard; firstName: string; navigation: Nav }) {
  const { context, learner, assigned, recent } = data;
  const t = context.terms;
  const pending = assigned.filter(q => q.state === 'todo' || q.state === 'in_progress');

  const subtitle = context.org
    ? pending.length
      ? `You have ${pending.length} ${pending.length === 1 ? t.assessment.toLowerCase() : t.assessments.toLowerCase()} waiting in ${context.org.name}.`
      : `You're all caught up in ${context.org.name}.`
    : 'Your personal space. Practise with public quizzes or join your school or company.';

  return (
    <>
      <Greeting title={`Hi ${firstName}`} subtitle={subtitle} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        <StatTile label="Completed" value={learner.attempts} detail={plural(learner.quizzes, 'quiz', 'quizzes')} />
        <StatTile label="Average score" value={pct(learner.averageScore)} />
        <StatTile label="Pass rate" value={pct(learner.passRate)} />
        <StatTile label="Waiting for you" value={pending.length} />
      </View>

      {!context.org ? (
        <Card style={{ marginTop: space.xl }}>
          <Text variant="heading" accessibilityRole="header">
            Join your school or company
          </Text>
          <Text style={{ color: colors.ink2, marginTop: space.xs }}>
            Enter the join code from your teacher or HR team to see the tests assigned to you.
          </Text>
          <Button title="Enter a join code" onPress={() => navigation.navigate('JoinOrg')} style={{ marginTop: space.lg }} testID="button-join-org" />
        </Card>
      ) : (
        <>
          <SectionTitle>Assigned to you</SectionTitle>
          {assigned.length ? (
            assigned.slice(0, 6).map(q => <AssignedCard key={q.id} quiz={q} navigation={navigation} />)
          ) : (
            <EmptyState title={`No ${t.assessments.toLowerCase()} yet`}>
              When a {t.instructor.toLowerCase()} assigns one to you, it appears here.
            </EmptyState>
          )}
        </>
      )}

      <SectionTitle>Recent results</SectionTitle>
      {recent.length ? (
        <Card style={{ padding: 0 }}>
          {recent.map((a, i) => (
            <View key={a.id} style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.line } : undefined}>
              <Row
                title={a.quizTitle}
                subtitle={timeAgo(a.submittedAt)}
                onPress={() => navigation.navigate('Result', { attemptId: a.id })}
                testID={`attempt-${a.id}`}
                right={
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Text style={{ fontFamily: fonts.display, fontSize: 18 }}>{pct(a.score)}</Text>
                    <ResultBadge passed={a.passed} />
                  </View>
                }
              />
            </View>
          ))}
        </Card>
      ) : (
        <EmptyState
          title="You haven't taken anything yet"
          action={<Button title="Explore public quizzes" variant="secondary" onPress={() => navigation.navigate('Explore')} />}
        >
          Practise with quizzes from the public library.
        </EmptyState>
      )}
    </>
  );
}

// ---------- Staff ----------

function StaffHome({ data, overview: o, firstName, navigation }: { data: Dashboard; overview: OrgOverview; firstName: string; navigation: Nav }) {
  const { context } = data;
  const t = context.terms;
  return (
    <>
      <Greeting title={`Good to see you, ${firstName}`} subtitle={`${context.org?.name ?? ''} at a glance.`} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        <StatTile label={t.members} value={o.learners} detail={`${o.staff} staff, ${plural(o.groups, t.group.toLowerCase(), t.groups.toLowerCase())}`} />
        <StatTile label={`Live ${t.assessments.toLowerCase()}`} value={o.published} detail={o.drafts ? `${o.drafts} in draft` : 'No drafts'} />
        <StatTile label="Submissions, 30 days" value={o.attempts30d} />
        <StatTile
          label="Pass rate, 30 days"
          value={pct(o.passRate30d)}
          detail={o.averageScore30d !== null ? `Average ${pct(o.averageScore30d)}` : 'No submissions yet'}
        />
      </View>

      <SectionTitle>Submissions, last 14 days</SectionTitle>
      <Card>
        <ActivityBars data={o.activity} />
      </Card>

      <SectionTitle>Due soon</SectionTitle>
      {o.upcoming.length ? (
        <Card style={{ padding: 0 }}>
          {o.upcoming.map((q, i) => (
            <View key={q.id} style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.line } : undefined}>
              <Row title={q.title} subtitle={`Due ${formatDate(q.dueAt, { time: true })}`} onPress={() => navigation.navigate('Analytics', { id: q.id })} />
            </View>
          ))}
        </Card>
      ) : (
        <EmptyState title="Nothing due">Set a due date when you assign a {t.assessment.toLowerCase()} on the website.</EmptyState>
      )}

      <SectionTitle>Latest submissions</SectionTitle>
      {o.recent.length ? (
        <Card style={{ padding: 0 }}>
          {o.recent.map((a, i) => (
            <View key={a.id} style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.line } : undefined}>
              <Row
                title={a.name}
                subtitle={`${a.quizTitle}, ${timeAgo(a.submittedAt)}`}
                onPress={() => navigation.navigate('Result', { attemptId: a.id })}
                testID={`attempt-${a.id}`}
                right={
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Text style={{ fontFamily: fonts.display, fontSize: 18 }}>{pct(a.score)}</Text>
                    <ResultBadge passed={a.passed} />
                  </View>
                }
              />
            </View>
          ))}
        </Card>
      ) : (
        <EmptyState title="No submissions yet">Once someone finishes a {t.assessment.toLowerCase()}, their score shows up here.</EmptyState>
      )}
    </>
  );
}

/** Daily submissions as columns built from Views (no chart library). */
function ActivityBars({ data }: { data: { date: string; attempts: number }[] }) {
  const max = Math.max(1, ...data.map(d => d.attempts));
  const total = data.reduce((s, d) => s + d.attempts, 0);
  const label = (iso: string) => {
    const d = new Date(`${iso}T00:00:00`);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  };
  return (
    <View accessible accessibilityLabel={`${total} submissions in the last 14 days`}>
      <View style={{ height: 120, flexDirection: 'row', alignItems: 'flex-end', gap: 4, borderBottomWidth: 1, borderBottomColor: colors.lineStrong }}>
        {data.map(d => (
          <View key={d.date} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
            {d.attempts > 0 && d.attempts === max ? (
              <Text variant="small" style={{ fontSize: 11, color: colors.ink, fontFamily: fonts.bodySemibold }}>
                {d.attempts}
              </Text>
            ) : null}
            <View
              style={{
                width: '100%',
                height: d.attempts ? Math.max(4, (d.attempts / max) * 96) : 0,
                backgroundColor: colors.brand,
                borderTopLeftRadius: 3,
                borderTopRightRadius: 3,
              }}
            />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <Text variant="small" style={{ fontSize: 11 }}>{data[0] ? label(data[0].date) : ''}</Text>
        <Text variant="small" style={{ fontSize: 11 }}>{data.length ? label(data[data.length - 1].date) : ''}</Text>
      </View>
      {total === 0 ? (
        <Text variant="small" style={{ marginTop: space.sm }}>
          No submissions in the last two weeks.
        </Text>
      ) : null}
    </View>
  );
}
