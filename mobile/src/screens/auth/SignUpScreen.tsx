import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { ApiError } from '../../api/client';
import { Button, Field, FormError, Screen, Text } from '../../components/ui';
import Logo from '../../components/Logo';
import { colors, space } from '../../theme';
import type { AuthScreenProps } from '../../navigation/types';

export default function SignUpScreen({ navigation, route }: AuthScreenProps<'SignUp'>) {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState((route.params?.code ?? '').toUpperCase());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const submit = async () => {
    setBusy(true);
    setError(null);
    setFields({});
    try {
      const { joinError } = await signUp({
        name: name.trim(),
        email: email.trim(),
        password,
        joinCode: code.trim() || undefined,
      });
      if (joinError) {
        Alert.alert("Your account is ready, but we couldn't join you", `${joinError} You can try again from Account.`);
      }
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
      <Screen edges={['top', 'bottom']} contentStyle={{ paddingTop: space.xxl }} testID="screen-sign-up">
        <Logo />
        <Text variant="hero" accessibilityRole="header" style={{ marginTop: space.xxl }}>
          Create your account
        </Text>
        <Text style={{ color: colors.ink2, marginTop: space.xs, marginBottom: space.xl }}>
          Free for students, teachers and teams.
        </Text>

        <FormError message={error} />
        <Field
          label="Full name"
          value={name}
          onChangeText={setName}
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          error={fields.name}
          testID="input-name"
        />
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
          autoComplete="new-password"
          textContentType="newPassword"
          hint="At least 8 characters."
          error={fields.password}
          testID="input-password"
        />
        <Field
          label="Join code (optional)"
          value={code}
          onChangeText={v => setCode(v.toUpperCase())}
          autoCapitalize="characters"
          autoCorrect={false}
          hint="From your teacher or HR team. You can also add it later."
          error={fields.joinCode}
          returnKeyType="go"
          onSubmitEditing={submit}
          testID="input-code"
        />
        <Button title="Create account" size="lg" loading={busy} onPress={submit} testID="button-sign-up" />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: space.xl, flexWrap: 'wrap' }}>
          <Text style={{ color: colors.ink2 }}>Already have an account?</Text>
          <Pressable onPress={() => navigation.navigate('SignIn')} accessibilityRole="link" hitSlop={10} testID="link-sign-in">
            <Text variant="bodyStrong" style={{ color: colors.brand }}>
              Sign in
            </Text>
          </Pressable>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
