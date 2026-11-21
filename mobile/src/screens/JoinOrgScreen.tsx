import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useAuth } from '../auth/AuthProvider';
import { useJoinOrg } from '../api/hooks';
import { ApiError } from '../api/client';
import { Button, Field, FormError, Screen, Text } from '../components/ui';
import { colors, space } from '../theme';
import type { AppScreenProps } from '../navigation/types';

export default function JoinOrgScreen({ navigation, route }: AppScreenProps<'JoinOrg'>) {
  const { refreshContext } = useAuth();
  const join = useJoinOrg();
  const [code, setCode] = useState((route.params?.code ?? '').toUpperCase());
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();

  const submit = async () => {
    setError(null);
    setFieldError(undefined);
    try {
      const res = await join.mutateAsync(code.trim());
      await refreshContext();
      navigation.navigate('Tabs', { screen: 'Home' });
      Alert.alert(`You've joined ${res.organization.name}`, 'Tests assigned to you will show on your home screen.');
    } catch (e) {
      const err = e as ApiError;
      if (err.fields?.code) setFieldError(err.fields.code);
      else setError(err.message);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['bottom']} testID="screen-join-org">
        <Text style={{ color: colors.ink2, marginBottom: space.xl }}>
          Enter the code your teacher, college or HR team shared with you. It's 8 letters and numbers.
        </Text>
        <FormError message={error} />
        <Field
          label="Join code"
          value={code}
          onChangeText={v => setCode(v.toUpperCase().replace(/\s/g, ''))}
          autoCapitalize="characters"
          autoCorrect={false}
          autoFocus
          maxLength={16}
          placeholder="ABCD2345"
          returnKeyType="go"
          onSubmitEditing={submit}
          error={fieldError}
          testID="input-code"
          style={{ fontSize: 20, letterSpacing: 3 }}
        />
        <Button title="Join" size="lg" loading={join.isPending} disabled={code.trim().length < 4} onPress={submit} testID="button-join" />
      </Screen>
    </KeyboardAvoidingView>
  );
}
