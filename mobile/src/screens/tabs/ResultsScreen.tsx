import React from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMyAttempts } from '../../api/hooks';
import type { AttemptListItem } from '../../api/types';
import { Button, Card, EmptyState, ErrorView, FlagBadge, Loading, PageTitle, ResultBadge, Text } from '../../components/ui';
import { colors, fonts, space } from '../../theme';
import { formatDate, pct } from '../../lib/format';
import type { TabScreenProps } from '../../navigation/types';

export default function ResultsScreen({ navigation }: TabScreenProps<'Results'>) {
  const { data, isLoading, error, refetch, isRefetching } = useMyAttempts();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top']} testID="screen-results">
      {isLoading ? (
        <Loading label="Loading your results" />
      ) : error || !data ? (
        <ErrorView error={error} onRetry={refetch} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={a => a.id}
          contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl, gap: space.md }}
          ListHeaderComponent={<PageTitle title="My results" subtitle="Every quiz you've submitted, newest first." />}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.brand} colors={[colors.brand]} />}
          renderItem={({ item }) => <AttemptCard attempt={item} onPress={() => navigation.navigate('Result', { attemptId: item.id })} />}
          ListEmptyComponent={
            <EmptyState
              title="No results yet"
              action={<Button title="Explore public quizzes" variant="secondary" onPress={() => navigation.navigate('Explore')} testID="button-explore" />}
            >
              When you submit a quiz, your score and answers are kept here.
            </EmptyState>
          }
        />
      )}
    </SafeAreaView>
  );
}

function AttemptCard({ attempt: a, onPress }: { attempt: AttemptListItem; onPress: () => void }) {
  return (
    <Card onPress={onPress} testID={`attempt-${a.id}`} accessibilityLabel={`${a.quizTitle}, ${pct(a.score)}, ${a.passed ? 'passed' : 'not passed'}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="bodyStrong" numberOfLines={2}>
            {a.quizTitle}
          </Text>
          <Text variant="small" style={{ marginTop: 2 }}>
            {a.correct}/{a.total} correct, {formatDate(a.submittedAt, { time: true })}
            {a.attemptNumber > 1 ? `, attempt ${a.attemptNumber}` : ''}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.ink }}>{pct(a.score)}</Text>
          <ResultBadge passed={a.passed} />
        </View>
      </View>
      {a.flagged ? (
        <View style={{ marginTop: space.sm }}>
          <FlagBadge tabSwitches={a.tabSwitches} />
        </View>
      ) : null}
    </Card>
  );
}
