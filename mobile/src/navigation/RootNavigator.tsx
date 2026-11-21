import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../auth/AuthProvider';
import { colors, fonts } from '../theme';
import Icon, { type IconName } from '../components/Icon';
import { Loading } from '../components/ui';
import type { AppStackParams, AuthStackParams, TabParams } from './types';

import SignInScreen from '../screens/auth/SignInScreen';
import SignUpScreen from '../screens/auth/SignUpScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import HomeScreen from '../screens/tabs/HomeScreen';
import TestsScreen from '../screens/tabs/TestsScreen';
import ExploreScreen from '../screens/tabs/ExploreScreen';
import ResultsScreen from '../screens/tabs/ResultsScreen';
import AccountScreen from '../screens/tabs/AccountScreen';
import QuizStartScreen from '../screens/quiz/QuizStartScreen';
import PlayerScreen from '../screens/quiz/PlayerScreen';
import ResultScreen from '../screens/quiz/ResultScreen';
import LeaderboardScreen from '../screens/quiz/LeaderboardScreen';
import AnalyticsScreen from '../screens/quiz/AnalyticsScreen';
import JoinOrgScreen from '../screens/JoinOrgScreen';

const AuthStack = createNativeStackNavigator<AuthStackParams>();
const AppStack = createNativeStackNavigator<AppStackParams>();
const Tab = createBottomTabNavigator<TabParams>();

const stackOptions = {
  headerTintColor: colors.ink,
  headerStyle: { backgroundColor: colors.paper },
  headerShadowVisible: false,
  headerTitleStyle: { fontFamily: fonts.bodySemibold, fontSize: 16 },
  contentStyle: { backgroundColor: colors.paper },
  headerBackButtonDisplayMode: 'minimal' as const,
};

const TAB_ICONS: Record<keyof TabParams, IconName> = {
  Home: 'home',
  Tests: 'tests',
  Explore: 'explore',
  Results: 'results',
  Account: 'account',
};

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line },
        tabBarLabelStyle: { fontFamily: fonts.bodySemibold, fontSize: 11 },
        tabBarIcon: ({ color }) => <Icon name={TAB_ICONS[route.name]} color={color} size={22} />,
        tabBarButtonTestID: `tab-${route.name}`,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Tests" component={TestsScreen} />
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen name="Results" component={ResultsScreen} />
      <Tab.Screen name="Account" component={AccountScreen} />
    </Tab.Navigator>
  );
}

/** Signed-out users see the auth stack; signed-in users see tabs plus full-screen quiz flows. */
export default function RootNavigator() {
  const { status } = useAuth();

  if (status === 'loading') return <Loading label="Starting Quizen" />;

  if (status === 'signedOut') {
    return (
      <AuthStack.Navigator screenOptions={{ ...stackOptions, headerShown: false }}>
        <AuthStack.Screen name="SignIn" component={SignInScreen} />
        <AuthStack.Screen name="SignUp" component={SignUpScreen} />
        <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ headerShown: true, title: 'Reset password' }} />
      </AuthStack.Navigator>
    );
  }

  return (
    <AppStack.Navigator screenOptions={stackOptions}>
      <AppStack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
      <AppStack.Screen name="QuizStart" component={QuizStartScreen} options={{ title: '' }} />
      {/* The player owns the whole screen and blocks the back gesture while an attempt runs */}
      <AppStack.Screen name="Player" component={PlayerScreen} options={{ headerShown: false, gestureEnabled: false }} />
      <AppStack.Screen name="Result" component={ResultScreen} options={{ title: 'Result' }} />
      <AppStack.Screen name="Leaderboard" component={LeaderboardScreen} options={{ title: 'Leaderboard' }} />
      <AppStack.Screen name="Analytics" component={AnalyticsScreen} options={{ title: 'Results overview' }} />
      <AppStack.Screen name="JoinOrg" component={JoinOrgScreen} options={{ title: 'Join an organization', presentation: 'modal' }} />
    </AppStack.Navigator>
  );
}
