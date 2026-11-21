import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { api, ApiError } from '../../api/client';
import { Button, Card, Field, FormError, Screen, Text } from '../../components/ui';
import { colors, space } from '../../theme';
import type { AuthScreenProps } from '../../navigation/types';

export default function ForgotPasswordScreen({ navigation }: AuthScreenProps<'ForgotPassword'>) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const submit = async () => {
    setBusy(true);
    setError(null);
    setFields({});
    try {
      await api('/api/auth/forgot-password', { method: 'POST', body: { email: email.trim() } });
      setSent(true);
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
      <Screen edges={['bottom']} testID="screen-forgot-password">
        {sent ? (
          <Card>
            <Text variant="heading" accessibilityRole="header">
              Check your email
            </Text>
            <Text style={{ color: colors.ink2, marginTop: space.sm }}>
              If an account exists for {email.trim()}, we've sent a link to reset the password. The link works for one hour.
            </Text>
            <Button title="Back to sign in" variant="secondary" onPress={() => navigation.navigate('SignIn')} style={{ marginTop: space.lg }} />
          </Card>
        ) : (
          <>
            <Text style={{ color: colors.ink2, marginBottom: space.xl }}>
              Enter the email you signed up with and we'll send you a link to choose a new password.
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
              returnKeyType="send"
              onSubmitEditing={submit}
              error={fields.email}
              testID="input-email"
            />
            <Button title="Send reset link" size="lg" loading={busy} onPress={submit} testID="button-send-reset" />
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
