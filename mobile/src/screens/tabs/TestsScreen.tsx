import React, { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { useAssigned, useManaged } from '../../api/hooks';
import type { AssignedQuiz, ManagedQuiz } from '../../api/types';
import { useSession } from '../../auth/AuthProvider';
import { Badge, Button, Card, EmptyState, ErrorView, Loading, PageTitle, Screen, SectionTitle, Text } from '../../components/ui';
import { colors, fonts, radius, space, TOUCH } from '../../theme';
import { formatDate, pct, plural } from '../../lib/format';
import { WEB_URL } from '../../config';
import type { TabScreenProps } from '../../navigation/types';

type Nav = TabScreenProps<'Tests'>['navigation'];

export default function TestsScreen({ navigation }: TabScreenProps<'Tests'>) {
  const ctx = useSession();
  const staffRole = ctx.role === 'owner' || ctx.role === 'admin' || ctx.role === 'instructor';
  if (ctx.org && !staffRole) return <LearnerTests navigation={navigation} />;
  return <ManagedTests navigation={navigation} canSeeAll={!!ctx.org && (ctx.role === 'owner' || ctx.role === 'admin')} />;
}

// ---------- Learner ----------

const STATE_BADGE: Record<AssignedQuiz['state'], { label: string; tone: 'brand' | 'warn' | 'pass' | 'fail' | 'neutral' }> = {
  todo: { label: 'To do', tone: 'brand' },
  in_progress: { label: 'In progress', tone: 'warn' },
  done: { label: 'Done', tone: 'pass' },
  missed: { label: 'Missed', tone: 'fail' },
  upcoming: { label: 'Opens later', tone: 'neutral' },
};

function LearnerTests({ navigation }: { navigation: Nav }) {
  const ctx = useSession();
  const t = ctx.terms;
  const { data, isLoading, error, refetch, isRefetching } = useAssigned();

  if (isLoading) return <Loading label={`Loading your ${t.assessments.toLowerCase()}`} />;
  if (error || !data) return <ErrorView error={error} onRetry={refetch} />;

  const groups: { title: string; items: AssignedQuiz[] }[] = [
    { title: 'To do', items: data.filter(q => q.state === 'todo' || q.state === 'in_progress') },
    { title: 'Done', items: data.filter(q => q.state === 'done') },
    { title: 'Missed or not open yet', items: data.filter(q => q.state === 'missed' || q.state === 'upcoming') },
  ];

  return (
    <Screen onRefresh={refetch} refreshing={isRefetching} testID="screen-tests">
      <PageTitle title={`My ${t.assessments.toLowerCase()}`} subtitle={`Everything assigned to you in ${ctx.org?.name ?? 'your organization'}.`} />
      {data.length === 0 ? (
        <EmptyState title={`No ${t.assessments.toLowerCase()} yet`}>
          When a {t.instructor.toLowerCase()} assigns one to you, it appears here.
        </EmptyState>
      ) : (
        groups
          .filter(g => g.items.length)
          .map(g => (
            <View key={g.title}>
              <SectionTitle>{g.title}</SectionTitle>
              {g.items.map(q => {
                const badge = STATE_BADGE[q.state];
                const meta = [plural(q.questionCount, 'question')];
                if (q.settings?.timeLimitMinutes) meta.push(`${q.settings.timeLimitMinutes} min`);
                if (q.dueAt) meta.push(`due ${formatDate(q.dueAt, { time: true })}`);
                return (
                  <Card
                    key={q.id}
                    onPress={() => navigation.navigate('QuizStart', { id: q.id })}
                    testID={`quiz-${q.id}`}
                    accessibilityLabel={`${q.title}, ${badge.label}`}
                    style={{ marginBottom: space.md }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
                      <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={2}>
                        {q.title}
                      </Text>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                    </View>
                    <Text variant="small" style={{ marginTop: space.xs }}>
                      {meta.join(', ')}
                    </Text>
                    {q.bestScore !== null ? (
                      <Text variant="smallStrong" style={{ marginTop: space.sm }}>
                        Best {pct(q.bestScore)}
                        {q.attemptsLeft !== null ? `, ${plural(q.attemptsLeft, 'attempt')} left` : ''}
                      </Text>
                    ) : null}
                  </Card>
                );
              })}
            </View>
          ))
      )}
    </Screen>
  );
}

// ---------- Staff / personal ----------

function ManagedTests({ navigation, canSeeAll }: { navigation: Nav; canSeeAll: boolean }) {
  const ctx = useSession();
  const t = ctx.terms;
  const [scope, setScope] = useState<'mine' | 'org'>('mine');
  const { data, isLoading, error, refetch, isRefetching } = useManaged(scope);
  const noun = ctx.org ? t.assessments : 'Quizzes';

  return (
    <Screen onRefresh={refetch} refreshing={isRefetching} testID="screen-tests">
      <PageTitle
        title={ctx.org ? noun : 'My quizzes'}
        subtitle={ctx.org ? `Follow results for ${noun.toLowerCase()} in ${ctx.org.name}.` : 'Quizzes in your personal space.'}
      />

      {canSeeAll ? (
        <View style={{ flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius.control, borderWidth: 1, borderColor: colors.line, padding: 3, marginBottom: space.lg }} accessibilityRole="tablist">
          {(['mine', 'org'] as const).map(s => {
            const active = scope === s;
            return (
              <Pressable
                key={s}
                onPress={() => setScope(s)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                testID={`scope-${s}`}
                style={{ flex: 1, minHeight: TOUCH - 4, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control - 2, backgroundColor: active ? colors.ink : 'transparent' }}
              >
                <Text style={{ fontFamily: fonts.bodySemibold, color: active ? colors.white : colors.ink2 }}>{s === 'mine' ? 'Mine' : "Everyone's"}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {isLoading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorView error={error} onRetry={refetch} />
      ) : data.length === 0 ? (
        <EmptyState title={`No ${noun.toLowerCase()} yet`}>Create your first one on the website. It shows up here with its results.</EmptyState>
      ) : (
        data.map(q => <ManagedRow key={q.id} quiz={q} navigation={navigation} terms={t} showAuthor={scope === 'org'} />)
      )}

      <Card style={{ marginTop: space.xl, backgroundColor: colors.brandSoft, borderColor: '#2346d833' }}>
        <Text variant="bodyStrong">Create and edit on the website</Text>
        <Text variant="small" style={{ color: colors.ink2, marginTop: 2 }}>
          The builder, AI drafting and assigning to {t.groups.toLowerCase()} work best on a bigger screen.
        </Text>
        <Button
          title={`New ${(ctx.org ? t.assessment : 'quiz').toLowerCase()} on the web`}
          variant="secondary"
          icon="link"
          onPress={() => Linking.openURL(`${WEB_URL}/assessments/new`)}
          style={{ marginTop: space.md }}
          testID="button-open-builder"
        />
      </Card>
    </Screen>
  );
}

const STATUS: Record<ManagedQuiz['status'], { label: string; tone: 'neutral' | 'pass' | 'warn' }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  published: { label: 'Live', tone: 'pass' },
  archived: { label: 'Archived', tone: 'warn' },
};

function audience(visibility: ManagedQuiz['visibility'], groups: string): string {
  return (
    {
      public: 'Public library',
      link: 'Anyone with the link',
      org: 'Whole organization',
      assigned: `Assigned ${groups.toLowerCase()} or people`,
      private: 'Only me',
    }[visibility] ?? visibility
  );
}

function ManagedRow({ quiz: q, navigation, terms, showAuthor }: { quiz: ManagedQuiz; navigation: Nav; terms: { groups: string }; showAuthor: boolean }) {
  const status = STATUS[q.status];
  return (
    <Card
      onPress={() => navigation.navigate('Analytics', { id: q.id })}
      testID={`quiz-${q.id}`}
      accessibilityLabel={`${q.title}, ${status.label}. Open results`}
      style={{ marginBottom: space.md }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={2}>
          {q.title}
        </Text>
        <Badge tone={status.tone}>{status.label}</Badge>
      </View>
      <Text variant="small" style={{ marginTop: space.xs }}>
        {audience(q.visibility, terms.groups)}
        {q.dueAt ? `, due ${formatDate(q.dueAt, { time: true })}` : ''}
        {showAuthor && q.author ? `, by ${q.author}` : ''}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.md }}>
        <Text variant="smallStrong">
          {plural(q.questionCount, 'question')}, {plural(q.participants, 'person', 'people')}, avg {q.averageScore === null ? '—' : pct(q.averageScore)}
        </Text>
        <Button title="Preview" size="sm" variant="ghost" onPress={() => navigation.navigate('QuizStart', { id: q.id })} testID={`preview-${q.id}`} />
      </View>
    </Card>
  );
}
