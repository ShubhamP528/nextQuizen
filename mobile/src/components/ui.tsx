import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text as RNText,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors, fonts, radius, space, type as t, TOUCH } from '../theme';
import { initials } from '../lib/format';
import Icon, { type IconName } from './Icon';

// ---------- Text ----------

type Variant = keyof typeof t;
export function Text({ variant = 'body', style, ...props }: TextProps & { variant?: Variant }) {
  return <RNText {...props} style={[t[variant] as TextStyle, style]} maxFontSizeMultiplier={1.6} />;
}

// ---------- Screen ----------

/**
 * Standard page: safe area, paper background, scrolling content and
 * pull-to-refresh when `onRefresh` is given.
 */
export function Screen({
  children,
  scroll = true,
  onRefresh,
  refreshing = false,
  edges = ['top'],
  contentStyle,
  testID,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  return (
    <SafeAreaView style={styles.screen} edges={edges} testID={testID}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, contentStyle]}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} colors={[colors.brand]} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, { flex: 1 }, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={{ marginBottom: space.xl }}>
      <Text variant="hero" accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text style={{ marginTop: space.xs, color: colors.ink2 }}>{subtitle}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children, action }: { children: string; action?: React.ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text variant="heading" accessibilityRole="header">
        {children}
      </Text>
      {action}
    </View>
  );
}

// ---------- Button ----------

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'ink';
export function Button({
  title,
  variant = 'primary',
  loading = false,
  disabled,
  icon,
  style,
  size = 'md',
  ...props
}: PressableProps & { title: string; variant?: ButtonVariant; loading?: boolean; icon?: IconName; size?: 'md' | 'lg' | 'sm'; style?: StyleProp<ViewStyle> }) {
  const v = buttonVariants[variant];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: loading }}
      disabled={off}
      style={({ pressed }) => [
        styles.button,
        size === 'lg' && { minHeight: 52, paddingHorizontal: space.xl },
        size === 'sm' && { minHeight: 36, paddingHorizontal: space.md },
        { backgroundColor: pressed ? v.pressed : v.bg, borderColor: v.border },
        off && { opacity: 0.5 },
        style,
      ]}
      {...props}
    >
      {loading ? <ActivityIndicator size="small" color={v.fg} /> : icon ? <Icon name={icon} size={18} color={v.fg} /> : null}
      <RNText style={[styles.buttonText, size === 'sm' && { fontSize: 13 }, { color: v.fg }]} maxFontSizeMultiplier={1.4}>
        {title}
      </RNText>
    </Pressable>
  );
}

const buttonVariants: Record<ButtonVariant, { bg: string; pressed: string; fg: string; border: string }> = {
  primary: { bg: colors.brand, pressed: colors.brandStrong, fg: colors.white, border: colors.brand },
  secondary: { bg: colors.card, pressed: colors.paper, fg: colors.ink, border: colors.lineStrong },
  ghost: { bg: 'transparent', pressed: '#16223f0d', fg: colors.ink2, border: 'transparent' },
  danger: { bg: colors.pen, pressed: '#a92a3d', fg: colors.white, border: colors.pen },
  ink: { bg: colors.ink, pressed: colors.ink2, fg: colors.white, border: colors.ink },
};

// ---------- Surfaces ----------

export function Card({ children, style, onPress, testID, accessibilityLabel }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; testID?: string; accessibilityLabel?: string }) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.paper, borderColor: colors.lineStrong }, style]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View style={[styles.card, style]} testID={testID}>
      {children}
    </View>
  );
}

type Tone = 'neutral' | 'brand' | 'pass' | 'fail' | 'warn' | 'ink';
const TONES: Record<Tone, { bg: string; fg: string; border: string }> = {
  neutral: { bg: colors.paper, fg: colors.ink2, border: colors.line },
  brand: { bg: colors.brandSoft, fg: colors.brandStrong, border: '#2346d833' },
  pass: { bg: colors.passSoft, fg: colors.pass, border: '#0f7d5633' },
  fail: { bg: colors.penSoft, fg: colors.pen, border: '#c9354a33' },
  warn: { bg: colors.warnSoft, fg: colors.warn, border: '#a86a1040' },
  ink: { bg: colors.ink, fg: colors.white, border: colors.ink },
};

export function Badge({ children, tone = 'neutral', icon }: { children: React.ReactNode; tone?: Tone; icon?: IconName }) {
  const c = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.border }]}>
      {icon ? <Icon name={icon} size={12} color={c.fg} strokeWidth={2.4} /> : null}
      <RNText style={[styles.badgeText, { color: c.fg }]} maxFontSizeMultiplier={1.4}>
        {children}
      </RNText>
    </View>
  );
}

export function ResultBadge({ passed }: { passed: boolean | null | undefined }) {
  if (passed === null || passed === undefined) return null;
  return <Badge tone={passed ? 'pass' : 'fail'}>{passed ? 'Passed' : 'Not passed'}</Badge>;
}

/** Marks an attempt where the person left the test (switched app). */
export function FlagBadge({ tabSwitches, penalty = 0 }: { tabSwitches: number; penalty?: number }) {
  if (!tabSwitches) return null;
  return (
    <Badge tone="fail" icon="flag">
      {`Left ${tabSwitches}×${penalty ? `, −${penalty}%` : ''}`}
    </Badge>
  );
}

export function StatTile({ label, value, detail, tone }: { label: string; value: string | number; detail?: string; tone?: 'pass' | 'fail' }) {
  return (
    <View style={styles.statTile}>
      <Text variant="small">{label}</Text>
      <Text variant="number" style={[{ marginTop: 2 }, tone === 'pass' && { color: colors.pass }, tone === 'fail' && { color: colors.pen }]}>
        {value}
      </Text>
      {detail ? <Text variant="small" style={{ marginTop: 2 }}>{detail}</Text> : null}
    </View>
  );
}

export function Meter({ value, tone = 'brand', height = 6, label }: { value: number; tone?: 'brand' | 'pass' | 'fail' | 'ink'; height?: number; label?: string }) {
  const v = Math.max(0, Math.min(100, value || 0));
  const color = { brand: colors.brand, pass: colors.pass, fail: colors.pen, ink: colors.ink }[tone];
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v) }}
      style={{ height, borderRadius: height, backgroundColor: colors.line, overflow: 'hidden' }}
    >
      <View style={{ width: `${v}%`, height: '100%', backgroundColor: color, borderRadius: height }} />
    </View>
  );
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const palette = ['#2346d8', '#0f7d56', '#a86a10', '#c9354a', '#6d3fc4', '#0c7a8a', '#3a4767'];
  const hash = [...(name || '')].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: palette[hash % palette.length], alignItems: 'center', justifyContent: 'center' }}
    >
      <RNText style={{ color: colors.white, fontFamily: fonts.bodySemibold, fontSize: size * 0.38 }}>{initials(name)}</RNText>
    </View>
  );
}

// ---------- Answer-sheet bubble (the signature element) ----------

export type BubbleState = 'empty' | 'filled' | 'correct' | 'wrong' | 'missed';
export function Bubble({ letter, state = 'empty', size = 32 }: { letter: string; state?: BubbleState; size?: number }) {
  const s = {
    empty: { bg: colors.card, border: '#3a476780', fg: colors.ink2, dashed: false },
    filled: { bg: colors.ink, border: colors.ink, fg: colors.white, dashed: false },
    correct: { bg: colors.pass, border: colors.pass, fg: colors.white, dashed: false },
    wrong: { bg: colors.pen, border: colors.pen, fg: colors.white, dashed: false },
    missed: { bg: colors.passSoft, border: colors.pass, fg: colors.pass, dashed: true },
  }[state];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
        borderStyle: s.dashed ? 'dashed' : 'solid',
        borderColor: s.border,
        backgroundColor: s.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <RNText style={{ fontFamily: fonts.displaySemibold, fontSize: size * 0.4, color: s.fg }}>{letter}</RNText>
    </View>
  );
}

// ---------- Forms ----------

export function Field({ label, error, hint, style, ...props }: TextInputProps & { label: string; error?: string; hint?: string }) {
  const [focused, setFocused] = React.useState(false);
  return (
    <View style={{ marginBottom: space.lg }}>
      <Text variant="label" style={{ marginBottom: 6 }}>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#66728fb3"
        onFocus={e => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={e => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        style={[styles.input, focused && { borderColor: colors.brand }, error ? { borderColor: colors.pen } : null, style]}
        {...props}
      />
      {error ? (
        <Text variant="small" style={{ color: colors.pen, marginTop: 4, fontFamily: fonts.bodyMedium }} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="small" style={{ marginTop: 4 }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.formError} accessibilityLiveRegion="assertive" accessibilityRole="alert">
      <Text style={{ color: colors.pen, fontFamily: fonts.bodyMedium }}>{message}</Text>
    </View>
  );
}

// ---------- States ----------

export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <View style={styles.empty}>
      <Text variant="heading" style={{ textAlign: 'center' }}>
        {title}
      </Text>
      {children ? <Text style={{ textAlign: 'center', color: colors.ink2, marginTop: space.xs }}>{children}</Text> : null}
      {action ? <View style={{ marginTop: space.lg }}>{action}</View> : null}
    </View>
  );
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <View style={styles.center} accessibilityLabel={label} accessibilityRole="progressbar">
      <ActivityIndicator size="large" color={colors.brand} />
    </View>
  );
}

export function ErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof Error ? error.message : 'Something went wrong.';
  return (
    <View style={styles.center}>
      <Text variant="heading" style={{ textAlign: 'center' }}>
        Couldn't load this
      </Text>
      <Text style={{ textAlign: 'center', color: colors.ink2, marginTop: space.xs }}>{message}</Text>
      {onRetry ? <Button title="Try again" variant="secondary" onPress={onRetry} style={{ marginTop: space.lg }} /> : null}
    </View>
  );
}

/** Pressable list row with a chevron. */
export function Row({ title, subtitle, right, onPress, testID }: { title: string; subtitle?: string; right?: React.ReactNode; onPress?: () => void; testID?: string }) {
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [styles.row, pressed && onPress && { backgroundColor: colors.paper }]}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="bodyStrong" numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="small" numberOfLines={2} style={{ marginTop: 2 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {onPress ? <Icon name="chevronRight" size={18} color={colors.muted} /> : null}
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: space.lg, paddingBottom: space.xxl },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md, marginTop: space.xl },
  button: {
    minHeight: TOUCH,
    paddingHorizontal: space.lg,
    borderRadius: radius.control,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  buttonText: { fontFamily: fonts.bodySemibold, fontSize: 15 },
  card: { backgroundColor: colors.card, borderRadius: radius.panel, borderWidth: 1, borderColor: colors.line, padding: space.lg },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontFamily: fonts.bodySemibold, fontSize: 12 },
  statTile: { flex: 1, minWidth: '45%', backgroundColor: colors.card, borderRadius: radius.panel, borderWidth: 1, borderColor: colors.line, padding: space.lg },
  input: {
    minHeight: TOUCH,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.control,
    backgroundColor: colors.card,
    paddingHorizontal: space.md,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.ink,
  },
  formError: { backgroundColor: colors.penSoft, borderColor: '#c9354a40', borderWidth: 1, borderRadius: radius.control, padding: space.md, marginBottom: space.lg },
  empty: { backgroundColor: colors.card, borderRadius: radius.panel, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.lineStrong, padding: space.xl, alignItems: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, paddingHorizontal: space.lg, minHeight: 56 },
});
