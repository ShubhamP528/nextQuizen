import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  AppState,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type AppStateStatus,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, ApiError } from '../../api/client';
import { useInvalidateAfterSubmit } from '../../api/hooks';
import type { Finished, LeaveResult, PlayerQuestion, PlayerState } from '../../api/types';
import { Bubble, Button, ErrorView, Loading, Meter, Text } from '../../components/ui';
import Icon from '../../components/Icon';
import { colors, fonts, radius, space, TOUCH } from '../../theme';
import { clock, letterFor } from '../../lib/format';
import type { AppScreenProps } from '../../navigation/types';

const AUTOSAVE_DELAY_MS = 700;
const RETRY_DELAY_MS = 4000;

type Phase = 'loading' | 'playing' | 'submitting' | 'done' | 'error';
type SaveState = 'idle' | 'saving' | 'saved' | 'retrying' | 'stopped';

const isFinished = (d: PlayerState | Finished): d is Finished => 'finished' in d && d.finished === true;

/**
 * The answer sheet. The server owns the clock, the question order and (in
 * per-question mode) which question is on screen; this screen renders it,
 * autosaves, and reports when the person leaves the app.
 */
export default function PlayerScreen({ route, navigation }: AppScreenProps<'Player'>) {
  const { id: quizId } = route.params;
  const invalidate = useInvalidateAfterSubmit();

  const [phase, setPhase] = useState<Phase>('loading');
  const [loadError, setLoadError] = useState<unknown>(null);
  const [data, setData] = useState<PlayerState | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [current, setCurrent] = useState(0);
  const [flags, setFlags] = useState<Set<number>>(() => new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [now, setNow] = useState(Date.now());
  const [tabSwitches, setTabSwitches] = useState(0);
  const [leftWarning, setLeftWarning] = useState<LeaveResult | null>(null);

  const offsetRef = useRef(0); // server clock minus device clock
  const dirtyRef = useRef<Record<string, string>>({});
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoSubmittedRef = useRef(false);
  const advancingRef = useRef(false);
  const warnedRef = useRef({ five: false, one: false });
  const allowLeaveRef = useRef(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const attemptId = data?.attemptId;
  const sequential = !!data?.sequential;
  const questions = useMemo<PlayerQuestion[]>(() => data?.questions ?? [], [data]);
  const total = data ? (sequential ? data.total : questions.length) : 0;
  const answeredCount = sequential ? Object.keys(answers).length : questions.filter(q => answers[String(q.index)]).length;
  const policy = data?.rules.tabSwitchPolicy ?? 'off';

  // ---------- Leaving for the result ----------

  const goToResult = useCallback(
    (id: string, message?: string) => {
      allowLeaveRef.current = true;
      setPhase('done');
      invalidate(quizId);
      if (message) Alert.alert('Test submitted', message);
      navigation.replace('Result', { attemptId: id });
    },
    [invalidate, navigation, quizId]
  );

  const load = useCallback((d: PlayerState) => {
    offsetRef.current = new Date(d.serverNow).getTime() - Date.now();
    setData(d);
    setAnswers(d.answers || {});
    setTabSwitches(d.tabSwitches || 0);
    if (d.sequential) {
      setCurrent(0);
    } else {
      const firstOpen = d.questions.findIndex(q => !(d.answers || {})[String(q.index)]);
      setCurrent(firstOpen === -1 ? 0 : firstOpen);
    }
    setNow(Date.now());
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, []);

  // ---------- Start / resume ----------

  const start = useCallback(async () => {
    setPhase('loading');
    setLoadError(null);
    try {
      const d = await api<PlayerState | Finished>(`/api/quizzes/${quizId}/attempts`, { method: 'POST' });
      if (isFinished(d)) {
        goToResult(d.attemptId, 'Time ran out while you were away, so your answers were submitted.');
        return;
      }
      load(d);
      setPhase('playing');
    } catch (e) {
      setLoadError(e);
      setPhase('error');
    }
  }, [quizId, goToResult, load]);

  // Start (or resume) exactly once per quiz. Re-running it on re-renders would
  // re-request the attempt and jump back to the first unanswered question.
  const startRef = useRef(start);
  startRef.current = start;
  useEffect(() => {
    startRef.current();
  }, [quizId]);

  // ---------- Autosave ----------

  const flush = useCallback(async () => {
    if (!attemptId) return;
    const batch = dirtyRef.current;
    if (!Object.keys(batch).length) return;
    dirtyRef.current = {};
    setSaveState('saving');
    try {
      await api(`/api/attempts/${attemptId}`, { method: 'PATCH', body: { answers: batch } });
      setSaveState(Object.keys(dirtyRef.current).length ? 'saving' : 'saved');
    } catch (e) {
      dirtyRef.current = { ...batch, ...dirtyRef.current };
      const status = e instanceof ApiError ? e.status : 0;
      if (status === 0 || status === 429 || status >= 500) {
        setSaveState('retrying');
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(flush, RETRY_DELAY_MS);
      } else {
        // e.g. time is up: the final submit carries the answers
        setSaveState('stopped');
      }
    }
  }, [attemptId]);

  const choose = useCallback(
    (questionIndex: number, option: string) => {
      const key = String(questionIndex);
      setAnswers(a => ({ ...a, [key]: option }));
      dirtyRef.current[key] = option;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(flush, AUTOSAVE_DELAY_MS);
    },
    [flush]
  );

  useEffect(
    () => () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    },
    []
  );

  // ---------- Submit ----------

  const submit = useCallback(
    async ({ auto = false }: { auto?: boolean } = {}) => {
      if (!attemptId) return;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      setConfirmOpen(false);
      setPhase('submitting');
      try {
        await api(`/api/attempts/${attemptId}/submit`, { method: 'POST', body: { answers } });
        goToResult(attemptId, auto ? "Time's up. Your answers were submitted." : undefined);
      } catch (e) {
        setPhase('playing');
        if (auto) autoSubmittedRef.current = false;
        else Alert.alert("Couldn't submit", e instanceof Error ? e.message : 'Try again.');
      }
    },
    [attemptId, answers, goToResult]
  );

  // ---------- Per-question mode: lock in and move on ----------

  const advance = useCallback(
    async ({ auto = false }: { auto?: boolean } = {}) => {
      if (!attemptId || !data || advancingRef.current) return;
      advancingRef.current = true;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      dirtyRef.current = {};
      const q = data.questions[0];
      try {
        const d = await api<PlayerState | Finished>(`/api/attempts/${attemptId}/advance`, {
          method: 'POST',
          body: { position: data.position ?? 0, answer: answers[String(q.index)] ?? null },
        });
        if (isFinished(d)) {
          goToResult(d.attemptId);
          return;
        }
        if (auto) AccessibilityInfo.announceForAccessibility("Time's up for that question. Moving on.");
        load(d);
      } catch (e) {
        // Auto-advance retries on the next tick; only speak up for a tap
        if (!auto) Alert.alert("Couldn't move on", e instanceof Error ? e.message : 'Try again.');
      } finally {
        advancingRef.current = false;
      }
    },
    [attemptId, data, answers, goToResult, load]
  );

  // ---------- Timers ----------

  const serverNow = now + offsetRef.current;
  const deadlineMs = data?.deadline ? new Date(data.deadline).getTime() : null;
  const remaining = deadlineMs !== null ? Math.max(0, (deadlineMs - serverNow) / 1000) : null;
  const showOverall = !sequential || (data?.quiz.timeLimitMinutes ?? 0) > 0;
  const questionSeconds = data?.rules.questionTimeSeconds ?? 0;
  const questionRemaining =
    sequential && data?.positionStartedAt
      ? Math.max(0, questionSeconds - (serverNow - new Date(data.positionStartedAt).getTime()) / 1000)
      : null;

  useEffect(() => {
    if (phase !== 'playing' || (deadlineMs === null && !sequential)) return;
    const timer = setInterval(() => setNow(Date.now()), sequential ? 250 : 1000);
    return () => clearInterval(timer);
  }, [phase, deadlineMs, sequential]);

  useEffect(() => {
    if (phase !== 'playing' || remaining === null) return;
    if (showOverall) {
      if (remaining <= 300 && remaining > 60 && !warnedRef.current.five) {
        warnedRef.current.five = true;
        AccessibilityInfo.announceForAccessibility('5 minutes left.');
      }
      if (remaining <= 60 && remaining > 0 && !warnedRef.current.one) {
        warnedRef.current.one = true;
        AccessibilityInfo.announceForAccessibility('1 minute left. Your answers will be submitted automatically when time runs out.');
      }
    }
    if (remaining <= 0 && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      submit({ auto: true });
    }
  }, [remaining, phase, showOverall, submit]);

  // The question's own clock ran out: move on with whatever was picked
  useEffect(() => {
    if (phase === 'playing' && questionRemaining !== null && questionRemaining <= 0) advance({ auto: true });
  }, [questionRemaining, phase, advance]);

  // ---------- Leaving the app ----------

  useEffect(() => {
    if (phase !== 'playing' || policy === 'off' || !attemptId) return;
    let away = false;
    const onChange = async (next: AppStateStatus) => {
      if (next === 'active') {
        away = false;
        return;
      }
      if (next !== 'background' || away) return;
      away = true;
      try {
        const r = await api<LeaveResult>(`/api/attempts/${attemptId}/events`, { method: 'POST', body: { type: 'leave' } });
        setTabSwitches(r.tabSwitches);
        if (r.submitted) {
          goToResult(r.attemptId, 'You left the app too many times, so your test was submitted.');
          return;
        }
        setLeftWarning(r);
      } catch {
        // Offline: the server count is what matters
      }
    };
    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, [phase, policy, attemptId, goToResult]);

  // Hardware back / gestures: confirm before leaving a running attempt
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', e => {
      if (allowLeaveRef.current || phase === 'loading' || phase === 'error' || phase === 'done') return;
      e.preventDefault();
      Alert.alert('Leave the test?', 'Your answers are saved and the timer keeps running.', [
        { text: 'Stay', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: () => {
            allowLeaveRef.current = true;
            navigation.dispatch(e.data.action);
          },
        },
      ]);
    });
    return unsubscribe;
  }, [navigation, phase]);

  // ---------- Navigation helpers ----------

  const go = useCallback(
    (i: number) => {
      setCurrent(Math.max(0, Math.min(questions.length - 1, i)));
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    },
    [questions.length]
  );

  const toggleFlag = (qi: number) =>
    setFlags(f => {
      const next = new Set(f);
      if (next.has(qi)) next.delete(qi);
      else next.add(qi);
      return next;
    });

  // ---------- Render ----------

  if (phase === 'loading' && !data) return <Loading label="Starting your attempt" />;
  if (phase === 'error') {
    return (
      <SafeAreaView style={styles.safe}>
        <ErrorView error={loadError} onRetry={start} />
        <Button title="Back" variant="ghost" onPress={() => navigation.goBack()} style={{ margin: space.lg }} />
      </SafeAreaView>
    );
  }
  if (!data) return null;

  const q = questions[sequential ? 0 : current];
  if (!q) return <Loading />;
  const selected = answers[String(q.index)];
  const position = sequential ? data.position ?? 0 : current;
  const isLast = position === total - 1;
  const busy = phase === 'submitting' || phase === 'done';
  const unanswered = questions.map((x, i) => (!answers[String(x.index)] ? i : -1)).filter(i => i >= 0);
  const flagged = questions.map((x, i) => (flags.has(x.index) ? i : -1)).filter(i => i >= 0);
  const lowTime = showOverall && remaining !== null && remaining <= 60;
  const unseen = sequential ? total - (position + 1) : 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Top bar: title, overall timer, exit */}
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Exit test" hitSlop={8} style={styles.iconButton}>
          <Icon name="close" size={22} color={colors.ink2} />
        </Pressable>
        <Text variant="smallStrong" numberOfLines={1} style={{ flex: 1 }}>
          {data.quiz.title}
        </Text>
        {showOverall && remaining !== null ? (
          <View
            style={styles.timer}
            testID="player-timer"
            accessibilityRole="timer"
            accessibilityLabel={`${Math.ceil(remaining / 60)} minutes left`}
          >
            <Icon name="clock" size={16} color={lowTime ? colors.pen : colors.muted} />
            <Text style={[styles.timerText, lowTime && { color: colors.pen }]}>{clock(remaining)}</Text>
          </View>
        ) : sequential ? (
          <Text variant="small">Timed per question</Text>
        ) : null}
      </View>
      <View style={{ paddingHorizontal: space.lg, paddingBottom: space.sm }}>
        <Text variant="small" style={{ marginBottom: 4 }}>
          {answeredCount} of {total} answered
        </Text>
        <Meter value={total ? (answeredCount / total) * 100 : 0} label="Questions answered" />
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {policy !== 'off' ? (
          <View style={styles.stayNote} accessibilityRole="text">
            <Text variant="label">Stay in the app</Text>
            <Text variant="small" style={{ color: colors.ink2, marginTop: 2 }}>
              {leaveRuleText(data.rules)}
            </Text>
            {tabSwitches > 0 ? (
              <Text variant="smallStrong" style={{ color: colors.pen, marginTop: 4 }}>
                Left {tabSwitches} {tabSwitches === 1 ? 'time' : 'times'} so far
              </Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.card} testID="player-question">
          <View style={styles.qHeader}>
            <Text variant="smallStrong" accessibilityRole="header">
              Question {position + 1} of {total}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Text variant="small">
                {q.points} {q.points === 1 ? 'point' : 'points'}
              </Text>
              {!sequential ? (
                <Pressable
                  onPress={() => toggleFlag(q.index)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: flags.has(q.index) }}
                  accessibilityLabel={flags.has(q.index) ? 'Flagged for review' : 'Flag for review'}
                  style={[styles.flagBtn, flags.has(q.index) && { backgroundColor: colors.warnSoft, borderColor: '#a86a1066' }]}
                >
                  <Icon name="flag" size={14} color={flags.has(q.index) ? colors.warn : colors.ink2} />
                  <Text variant="smallStrong" style={flags.has(q.index) ? { color: colors.warn } : undefined}>
                    {flags.has(q.index) ? 'Flagged' : 'Flag'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          {questionRemaining !== null ? (
            <View style={{ marginTop: space.md }} testID="question-timer">
              <View style={styles.qTimerRow}>
                <Text variant="smallStrong">Time for this question</Text>
                <Text
                  accessibilityRole="timer"
                  accessibilityLabel={`${Math.ceil(questionRemaining)} seconds left for this question`}
                  style={[styles.timerText, questionRemaining <= 5 && { color: colors.pen }]}
                >
                  {clock(questionRemaining)}
                </Text>
              </View>
              <Meter
                value={questionSeconds ? (questionRemaining / questionSeconds) * 100 : 0}
                tone={questionRemaining <= 5 ? 'fail' : 'ink'}
                height={8}
                label="Time left for this question"
              />
            </View>
          ) : null}

          <Text style={styles.question}>{q.question}</Text>

          <View accessibilityRole="radiogroup" style={{ gap: space.sm, marginTop: space.lg }}>
            {q.options.map((opt, i) => {
              const checked = opt === selected;
              return (
                <Pressable
                  key={`${q.index}-${i}`}
                  testID={`option-${i}`}
                  onPress={() => choose(q.index, opt)}
                  disabled={busy}
                  accessibilityRole="radio"
                  accessibilityState={{ checked, disabled: busy }}
                  accessibilityLabel={`${letterFor(i)}. ${opt}`}
                  style={({ pressed }) => [
                    styles.option,
                    checked && { borderColor: colors.ink, backgroundColor: colors.brandSoft },
                    pressed && !checked && { backgroundColor: colors.paper },
                  ]}
                >
                  <Bubble letter={letterFor(i)} state={checked ? 'filled' : 'empty'} />
                  <Text style={{ flex: 1, fontSize: 16, lineHeight: 22 }}>{opt}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.navRow}>
            {sequential ? (
              <>
                <Text variant="small" style={{ flex: 1 }}>
                  You can't come back to this question.
                </Text>
                <Button
                  title={isLast ? 'Submit answers' : 'Next question'}
                  onPress={() => advance()}
                  disabled={busy}
                  testID={isLast ? 'button-submit' : 'button-next'}
                />
              </>
            ) : (
              <>
                <Button title="Previous" variant="secondary" icon="chevronLeft" onPress={() => go(current - 1)} disabled={current === 0 || busy} />
                {isLast ? (
                  <Button title="Review and submit" onPress={() => setConfirmOpen(true)} disabled={busy} testID="button-submit" />
                ) : (
                  <Button title="Next question" onPress={() => go(current + 1)} disabled={busy} testID="button-next" />
                )}
              </>
            )}
          </View>
        </View>

        {/* Navigator / progress */}
        <View style={[styles.card, { marginTop: space.lg }]}>
          <Text variant="label">Questions</Text>
          <View style={styles.grid}>
            {Array.from({ length: total }, (_, i) => {
              const x = sequential ? null : questions[i];
              const answered = sequential ? i < position : !!(x && answers[String(x.index)]);
              const isCurrent = i === position;
              const isFlagged = !!x && flags.has(x.index);
              const cell = (
                <View
                  style={[
                    styles.cell,
                    answered && { backgroundColor: colors.ink, borderColor: colors.ink },
                    isCurrent && { borderColor: colors.brand, borderWidth: 2 },
                  ]}
                >
                  <Text style={[styles.cellText, answered && { color: colors.white }]}>{i + 1}</Text>
                  {isFlagged ? <View style={styles.flagDot} /> : null}
                </View>
              );
              return sequential ? (
                <View key={i} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  {cell}
                </View>
              ) : (
                <Pressable
                  key={i}
                  onPress={() => go(i)}
                  accessibilityRole="button"
                  accessibilityLabel={`Question ${i + 1}${answered ? ', answered' : ', not answered'}${isFlagged ? ', flagged' : ''}`}
                  hitSlop={4}
                >
                  {cell}
                </Pressable>
              );
            })}
          </View>
          {sequential ? (
            <Text variant="small" style={{ marginTop: space.sm }}>
              Questions come one at a time with their own timer. You can't go back.
            </Text>
          ) : null}
          <Button
            title={busy ? 'Submitting' : sequential ? 'Finish now' : 'Submit answers'}
            variant={sequential ? 'secondary' : 'primary'}
            onPress={() => setConfirmOpen(true)}
            disabled={busy}
            loading={busy}
            style={{ marginTop: space.lg }}
          />
          <Text variant="small" style={{ textAlign: 'center', marginTop: space.sm }} accessibilityLiveRegion="polite">
            {SAVE_TEXT[saveState]}
          </Text>
        </View>
      </ScrollView>

      {/* Confirm submit */}
      <Sheet visible={confirmOpen} onClose={() => setConfirmOpen(false)} title="Submit your answers?">
        <Text style={{ color: colors.ink2 }}>You can't change them after you submit.</Text>
        <Text style={{ marginTop: space.md }}>
          You've answered <Text variant="bodyStrong">{answeredCount}</Text> of <Text variant="bodyStrong">{total}</Text> questions.
        </Text>
        {sequential && unseen > 0 ? (
          <Text variant="smallStrong" style={{ color: colors.pen, marginTop: space.sm }}>
            The {unseen} questions you haven't seen yet will score zero.
          </Text>
        ) : null}
        {!sequential && unanswered.length > 0 ? (
          <JumpList
            label={`${unanswered.length} not answered. Unanswered questions score zero.`}
            tone={colors.pen}
            indexes={unanswered}
            onJump={i => {
              setConfirmOpen(false);
              go(i);
            }}
          />
        ) : null}
        {!sequential && flagged.length > 0 ? (
          <JumpList
            label={`${flagged.length} flagged for review`}
            tone={colors.warn}
            indexes={flagged}
            onJump={i => {
              setConfirmOpen(false);
              go(i);
            }}
          />
        ) : null}
        {showOverall && remaining !== null ? (
          <Text variant="small" style={{ marginTop: space.md }}>
            Time left: {clock(remaining)}
          </Text>
        ) : null}
        <View style={styles.sheetActions}>
          <Button title="Keep working" variant="secondary" onPress={() => setConfirmOpen(false)} style={{ flex: 1 }} />
          <Button title="Submit answers" onPress={() => submit()} loading={busy} style={{ flex: 1 }} testID="button-confirm-submit" />
        </View>
      </Sheet>

      {/* Came back after leaving the app */}
      <Sheet visible={!!leftWarning} onClose={() => setLeftWarning(null)} title="You left the test">
        {leftWarning ? <Text accessibilityLiveRegion="assertive">{leftWarningText(leftWarning)}</Text> : null}
        <Button title="Back to the test" onPress={() => setLeftWarning(null)} style={{ marginTop: space.lg }} />
      </Sheet>
    </SafeAreaView>
  );
}

const SAVE_TEXT: Record<SaveState, string> = {
  idle: 'Answers save automatically',
  saving: 'Saving',
  saved: 'All answers saved',
  retrying: "Can't reach the server. Retrying, keep going.",
  stopped: 'Autosave paused. Submit to record your answers.',
};

function leaveRuleText(rules: PlayerState['rules']): string {
  switch (rules.tabSwitchPolicy) {
    case 'penalize':
      return `Leaving the app takes ${rules.tabSwitchPenalty}% off your score each time.`;
    case 'auto_submit':
      return `Leaving the app ${rules.tabSwitchLimit} ${rules.tabSwitchLimit === 1 ? 'time submits' : 'times submits'} your test automatically.`;
    default:
      return 'Leaving the app is recorded and shown with your result.';
  }
}

function leftWarningText(r: LeaveResult): string {
  const times = `${r.tabSwitches} ${r.tabSwitches === 1 ? 'time' : 'times'}`;
  if (r.policy === 'penalize') return `That's ${times} so far. ${r.penalty}% is taken off your score for each one.`;
  if (r.policy === 'auto_submit') {
    const left = r.limit - r.tabSwitches;
    return `That's ${times} so far. ${left === 1 ? 'One more and' : `${left} more and`} your test is submitted automatically.`;
  }
  return `That's ${times} so far. It's recorded and shown with your result.`;
}

function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={styles.sheet} accessibilityViewIsModal>
          <Text variant="heading" accessibilityRole="header" style={{ marginBottom: space.sm }}>
            {title}
          </Text>
          {children}
        </View>
      </View>
    </Modal>
  );
}

function JumpList({ label, tone, indexes, onJump }: { label: string; tone: string; indexes: number[]; onJump: (i: number) => void }) {
  return (
    <View style={{ marginTop: space.md }}>
      <Text variant="smallStrong" style={{ color: tone }}>
        {label}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.sm }}>
        {indexes.map(i => (
          <Pressable key={i} onPress={() => onJump(i)} accessibilityRole="button" accessibilityLabel={`Go to question ${i + 1}`} style={styles.jump}>
            <Text variant="smallStrong">{i + 1}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.sm, paddingVertical: space.xs },
  iconButton: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.sm },
  timerText: { fontFamily: fonts.display, fontSize: 20, color: colors.ink, fontVariant: ['tabular-nums'] },
  body: { padding: space.lg, paddingBottom: space.xxl },
  stayNote: { backgroundColor: colors.warnSoft, borderColor: '#a86a1040', borderWidth: 1, borderRadius: radius.panel, padding: space.md, marginBottom: space.lg },
  card: { backgroundColor: colors.card, borderRadius: radius.panel, borderWidth: 1, borderColor: colors.line, padding: space.lg },
  qHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  flagBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36, paddingHorizontal: space.sm, borderRadius: radius.control, borderWidth: 1, borderColor: colors.line },
  qTimerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  question: { fontFamily: fonts.body, fontSize: 19, lineHeight: 27, color: colors.ink, marginTop: space.lg },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 56,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, marginTop: space.xl, paddingTop: space.lg, borderTopWidth: 1, borderTopColor: colors.line },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: space.md },
  cell: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: '#3a476766', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  cellText: { fontFamily: fonts.bodySemibold, fontSize: 13, color: colors.ink2 },
  flagDot: { position: 'absolute', top: -1, right: -1, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.warn, borderWidth: 2, borderColor: colors.card },
  backdrop: { flex: 1, backgroundColor: '#16223f66', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: space.xl, paddingBottom: space.xxl },
  sheetActions: { flexDirection: 'row', gap: space.md, marginTop: space.xl },
  jump: { minWidth: TOUCH, height: TOUCH, borderRadius: TOUCH / 2, borderWidth: 1, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm },
});
