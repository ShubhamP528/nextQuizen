import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLibrary } from '../../api/hooks';
import type { LibraryQuiz } from '../../api/types';
import { Avatar, Badge, Button, Card, EmptyState, ErrorView, Loading, Text } from '../../components/ui';
import Icon from '../../components/Icon';
import { colors, fonts, radius, space, TOUCH } from '../../theme';
import { plural } from '../../lib/format';
import type { TabScreenProps } from '../../navigation/types';

export default function ExploreScreen({ navigation }: TabScreenProps<'Explore'>) {
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<LibraryQuiz[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

  const { data, isLoading, isFetching, error, refetch } = useLibrary(q, category, page);

  // New search or subject: start again from page 1
  useEffect(() => {
    setPage(1);
    setItems([]);
  }, [q, category]);

  // Append each loaded page (page 1 replaces)
  useEffect(() => {
    if (!data || data.page !== page) return;
    setItems(prev => (page === 1 ? data.items : [...prev, ...data.items.filter(i => !prev.some(p => p.id === i.id))]));
    if (data.categories.length) setCategories(data.categories);
  }, [data, page]);

  // Light debounce so results follow typing without a request per keystroke
  useEffect(() => {
    const t = setTimeout(() => setQ(input.trim()), 400);
    return () => clearTimeout(t);
  }, [input]);

  const refresh = () => {
    if (page === 1) refetch();
    else setPage(1);
  };

  const header = (
    <View>
      <Text variant="hero" accessibilityRole="header">
        Public library
      </Text>
      <Text style={{ color: colors.ink2, marginTop: space.xs }}>Free quizzes shared by teachers, trainers and learners.</Text>

      <View style={{ marginTop: space.lg, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radius.control, paddingHorizontal: space.md }}>
        <Icon name="search" size={18} color={colors.muted} />
        <TextInput
          value={input}
          onChangeText={setInput}
          onSubmitEditing={() => setQ(input.trim())}
          placeholder="Search by title, subject or topic"
          placeholderTextColor="#66728fb3"
          returnKeyType="search"
          accessibilityLabel="Search quizzes"
          testID="input-search"
          style={{ flex: 1, minHeight: TOUCH, marginLeft: space.sm, fontFamily: fonts.body, fontSize: 16, color: colors.ink }}
        />
      </View>

      {categories.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: space.md, marginHorizontal: -space.lg }} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm }}>
          {['', ...categories].map(c => {
            const active = category === c;
            return (
              <Pressable
                key={c || 'all'}
                onPress={() => setCategory(c)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                testID={`category-${c || 'all'}`}
                style={{ minHeight: 36, paddingHorizontal: space.md, borderRadius: radius.pill, borderWidth: 1, justifyContent: 'center', borderColor: active ? colors.ink : colors.lineStrong, backgroundColor: active ? colors.ink : colors.card }}
              >
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: active ? colors.white : colors.ink2 }}>{c || 'All subjects'}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {data ? (
        <Text variant="small" style={{ marginTop: space.lg, marginBottom: space.sm }} accessibilityLiveRegion="polite">
          {plural(data.total, 'quiz', 'quizzes')}
          {q ? ` matching "${q}"` : ''}
          {category ? ` in ${category}` : ''}
        </Text>
      ) : null}
    </View>
  );

  const hasMore = !!data && page < data.pageCount;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top']} testID="screen-explore">
      <FlatList
        data={items}
        keyExtractor={i => i.id}
        contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl, gap: space.md }}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={isFetching && page === 1 && items.length > 0} onRefresh={refresh} tintColor={colors.brand} colors={[colors.brand]} />}
        renderItem={({ item }) => <LibraryCard quiz={item} onPress={() => navigation.navigate('QuizStart', { id: item.id })} />}
        ListEmptyComponent={
          isLoading ? (
            <Loading label="Loading quizzes" />
          ) : error ? (
            <ErrorView error={error} onRetry={refetch} />
          ) : (
            <EmptyState
              title={q || category ? 'Nothing matches that search' : 'The library is empty for now'}
              action={
                q || category ? (
                  <Button
                    title="Clear search"
                    variant="secondary"
                    onPress={() => {
                      setInput('');
                      setQ('');
                      setCategory('');
                    }}
                  />
                ) : undefined
              }
            >
              {q || category ? 'Try a broader word, or browse all subjects.' : 'Public quizzes people share will appear here.'}
            </EmptyState>
          )
        }
        ListFooterComponent={
          hasMore ? (
            <Button title="Load more" variant="secondary" loading={isFetching && page > 1} onPress={() => setPage(p => p + 1)} testID="button-load-more" />
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

function QuestionStrip({ count }: { count: number }) {
  const shown = Math.min(count, 10);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: shown }, (_, i) => (
        <View key={i} style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: colors.ink, backgroundColor: i === 0 ? colors.ink : 'transparent' }} />
      ))}
      {count > shown ? <Text style={{ fontSize: 11, fontFamily: fonts.bodySemibold, color: colors.muted, marginLeft: 2 }}>+{count - shown}</Text> : null}
    </View>
  );
}

function LibraryCard({ quiz, onPress }: { quiz: LibraryQuiz; onPress: () => void }) {
  return (
    <Card onPress={onPress} testID={`quiz-${quiz.id}`} accessibilityLabel={`${quiz.title}, ${plural(quiz.questionCount, 'question')}. Start quiz`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
        <QuestionStrip count={quiz.questionCount} />
        {quiz.attempts > 0 ? (
          <Text variant="small">Taken {quiz.attempts} {quiz.attempts === 1 ? 'time' : 'times'}</Text>
        ) : (
          <Badge tone="brand">New</Badge>
        )}
      </View>
      <Text variant="heading" style={{ marginTop: space.md }} numberOfLines={3}>
        {quiz.title}
      </Text>
      {quiz.description ? (
        <Text variant="small" style={{ color: colors.ink2, marginTop: space.xs }} numberOfLines={2}>
          {quiz.description}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md, marginTop: space.sm }}>
        <Text variant="small" style={{ color: colors.ink2 }}>{plural(quiz.questionCount, 'question')}</Text>
        {quiz.timeLimitMinutes > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name="clock" size={14} color={colors.muted} />
            <Text variant="small" style={{ color: colors.ink2 }}>{quiz.timeLimitMinutes} min</Text>
          </View>
        ) : null}
        {quiz.category ? <Badge>{quiz.category}</Badge> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.line, marginTop: space.lg, paddingTop: space.md, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flex: 1, minWidth: 0 }}>
          <Avatar name={quiz.author} size={24} />
          <Text variant="small" numberOfLines={1} style={{ flexShrink: 1 }}>
            {quiz.author}
          </Text>
        </View>
        <View style={{ backgroundColor: colors.ink, borderRadius: radius.control, paddingHorizontal: space.md, paddingVertical: 6 }}>
          <Text style={{ color: colors.white, fontFamily: fonts.bodySemibold, fontSize: 13 }}>Start quiz</Text>
        </View>
      </View>
    </Card>
  );
}
