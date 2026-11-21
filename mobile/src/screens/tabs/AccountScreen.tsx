import React, { useState } from 'react';
import { Alert, Linking, Pressable, View } from 'react-native';
import { useAuth, useSession } from '../../auth/AuthProvider';
import { useOrganizations, useSwitchOrg } from '../../api/hooks';
import { api, ApiError } from '../../api/client';
import { Avatar, Button, Card, ErrorView, Loading, Row, Screen, SectionTitle, Text } from '../../components/ui';
import Icon from '../../components/Icon';
import { colors, space, TOUCH } from '../../theme';
import { roleLabel } from '../../lib/format';
import { WEB_URL } from '../../config';
import { version as APP_VERSION } from '../../../package.json';
import type { TabScreenProps } from '../../navigation/types';

export default function AccountScreen({ navigation }: TabScreenProps<'Account'>) {
  const ctx = useSession();
  const { signOut, refreshContext } = useAuth();
  const orgs = useOrganizations();
  const switchOrg = useSwitchOrg();
  const [switching, setSwitching] = useState<string | null>(null);
  const t = ctx.terms;

  const isStaff = ctx.role === 'owner' || ctx.role === 'admin' || ctx.role === 'instructor';
  const isAdmin = ctx.role === 'owner' || ctx.role === 'admin';

  const choose = async (orgId: string | null) => {
    if ((ctx.org?.id ?? null) === orgId) return;
    setSwitching(orgId ?? 'personal');
    try {
      await switchOrg.mutateAsync(orgId);
      await refreshContext();
      navigation.navigate('Home');
    } catch (e) {
      Alert.alert("Couldn't switch", (e as Error).message);
    } finally {
      setSwitching(null);
    }
  };

  const confirmSignOut = () =>
    Alert.alert('Sign out?', 'You can sign back in any time.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ]);

  const confirmSignOutEverywhere = () =>
    Alert.alert('Sign out of all devices?', 'Every phone and browser signed in to your account, including this one, will need to sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out everywhere',
        style: 'destructive',
        onPress: async () => {
          try {
            await api('/api/me/sessions', { method: 'DELETE' });
          } catch (e) {
            // A 401 already signs this device out; anything else is worth saying
            if (!(e instanceof ApiError && e.status === 401)) Alert.alert("Couldn't sign out everywhere", (e as Error).message);
          }
          await signOut();
        },
      },
    ]);

  const open = (path: string) => Linking.openURL(`${WEB_URL}${path}`);

  return (
    <Screen onRefresh={orgs.refetch} refreshing={orgs.isRefetching} testID="screen-account">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, marginBottom: space.lg }}>
        <Avatar name={ctx.user.name} size={56} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="title" accessibilityRole="header" numberOfLines={1}>
            {ctx.user.name}
          </Text>
          <Text variant="small" numberOfLines={1}>
            {ctx.user.email}
          </Text>
        </View>
      </View>

      <SectionTitle>Organizations</SectionTitle>
      {orgs.isLoading ? (
        <Loading />
      ) : orgs.error ? (
        <ErrorView error={orgs.error} onRetry={orgs.refetch} />
      ) : (
        <Card style={{ padding: 0 }}>
          {(orgs.data ?? []).map((o, i) => (
            <OrgRow
              key={o.id}
              first={i === 0}
              title={o.name}
              subtitle={roleLabel(o.role, termsForType(o.type))}
              active={ctx.org?.id === o.id}
              busy={switching === o.id}
              onPress={() => choose(o.id)}
              testID={`org-${o.id}`}
            />
          ))}
          <OrgRow
            first={!orgs.data?.length}
            title="Personal space"
            subtitle="Just you"
            active={!ctx.org}
            busy={switching === 'personal'}
            onPress={() => choose(null)}
            testID="org-personal"
          />
        </Card>
      )}
      <Button
        title="Join an organization"
        variant="secondary"
        icon="plus"
        onPress={() => navigation.navigate('JoinOrg')}
        style={{ marginTop: space.md }}
        testID="button-join-org"
      />

      {ctx.org && isStaff ? (
        <>
          <SectionTitle>Manage on the website</SectionTitle>
          <Card style={{ padding: 0 }}>
            <WebRow first title={`Create a ${t.assessment.toLowerCase()}`} onPress={() => open('/assessments/new')} />
            {isAdmin ? (
              <>
                <WebRow title={`${t.members} and staff`} onPress={() => open('/people')} />
                <WebRow title={t.groups} onPress={() => open('/groups')} />
                <WebRow title="Organization settings" onPress={() => open('/settings')} />
              </>
            ) : null}
          </Card>
        </>
      ) : null}

      <SectionTitle>Signing in</SectionTitle>
      <Card style={{ padding: 0 }}>
        <WebRow first title="Change password" onPress={() => open('/account')} />
      </Card>
      <Button title="Sign out" variant="secondary" icon="logout" onPress={confirmSignOut} style={{ marginTop: space.lg }} testID="button-sign-out" />
      <Button title="Sign out of all devices" variant="ghost" onPress={confirmSignOutEverywhere} style={{ marginTop: space.sm }} testID="button-sign-out-all" />

      <Text variant="small" style={{ textAlign: 'center', marginTop: space.xl }}>
        Quizen {APP_VERSION}
      </Text>
    </Screen>
  );
}

function OrgRow({ title, subtitle, active, busy, onPress, first, testID }: { title: string; subtitle: string; active: boolean; busy: boolean; onPress: () => void; first?: boolean; testID?: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ checked: active, busy }}
      accessibilityLabel={`${title}, ${subtitle}`}
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md, minHeight: TOUCH + 12 },
        !first && { borderTopWidth: 1, borderTopColor: colors.line },
        pressed && { backgroundColor: colors.paper },
      ]}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="small">{busy ? 'Switching' : subtitle}</Text>
      </View>
      {active ? <Icon name="check" color={colors.brand} size={20} strokeWidth={2.4} /> : null}
    </Pressable>
  );
}

function WebRow({ title, onPress, first }: { title: string; onPress: () => void; first?: boolean }) {
  return (
    <View style={!first ? { borderTopWidth: 1, borderTopColor: colors.line } : undefined}>
      <Row title={title} subtitle="Opens in your browser" onPress={onPress} right={<Icon name="link" size={16} color={colors.muted} />} />
    </View>
  );
}

/** Role wording for an organization type (mirrors lib/terminology.js on the web). */
function termsForType(type: string) {
  switch (type) {
    case 'school':
      return { admin: 'Administrator', instructor: 'Teacher', member: 'Student' };
    case 'college':
      return { admin: 'Administrator', instructor: 'Faculty', member: 'Student' };
    case 'company':
      return { admin: 'HR admin', instructor: 'Assessor', member: 'Employee' };
    default:
      return { admin: 'Admin', instructor: 'Instructor', member: 'Member' };
  }
}
