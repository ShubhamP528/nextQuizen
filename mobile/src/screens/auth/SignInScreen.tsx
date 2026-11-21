import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { ApiError } from '../../api/client';
import { Button, Field, FormError, Screen, Text } from '../../components/ui';
import Logo from '../../components/Logo';
import { colors, space } from '../../theme';
import type { AuthScreenProps } from '../../navigation/types';

export default function SignInScreen({ navigation }: AuthScreenProps<'SignIn'>) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const submit = async () => {
    setBusy(true);
    setError(null);
    setFields({});
    try {
      await signIn(email.trim(), password);
    } catch (e) {
      const err = e as ApiError;
      setFields(err.fields || {});
      setError(Object.keys(err.fields || {}).length ? null : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['top', 'bottom']} contentStyle={{ paddingTop: space.xxl }} testID="screen-sign-in">
        <Logo />
        <Text variant="hero" accessibilityRole="header" style={{ marginTop: space.xxl }}>
          Sign in
        </Text>
        <Text style={{ color: colors.ink2, marginTop: space.xs, marginBottom: space.xl }}>
          Take your assigned tests and see your results.
        </Text>

        <FormError message={error} />
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="next"
          error={fields.email}
          testID="input-email"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
          error={fields.password}
          testID="input-password"
        />
        <Button title="Sign in" size="lg" loading={busy} onPress={submit} testID="button-sign-in" />

        <Pressable onPress={() => navigation.navigate('ForgotPassword')} style={{ paddingVertical: space.md, marginTop: space.sm }} accessibilityRole="link">
          <Text variant="smallStrong" style={{ color: colors.brand }}>
            Forgot your password?
          </Text>
        </Pressable>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: space.lg, flexWrap: 'wrap' }}>
          <Text style={{ color: colors.ink2 }}>New to Quizen?</Text>
          <Pressable onPress={() => navigation.navigate('SignUp')} accessibilityRole="link" hitSlop={10} testID="link-sign-up">
            <Text variant="bodyStrong" style={{ color: colors.brand }}>
              Create an account
            </Text>
          </Pressable>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
