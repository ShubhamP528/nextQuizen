import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

export type AuthStackParams = {
  SignIn: undefined;
  SignUp: { code?: string } | undefined;
  ForgotPassword: undefined;
};

export type TabParams = {
  Home: undefined;
  Tests: undefined;
  Explore: undefined;
  Results: undefined;
  Account: undefined;
};

export type AppStackParams = {
  Tabs: NavigatorScreenParams<TabParams>;
  QuizStart: { id: string };
  Player: { id: string };
  Result: { attemptId: string };
  Leaderboard: { id: string };
  Analytics: { id: string };
  JoinOrg: { code?: string } | undefined;
};

export type AuthScreenProps<T extends keyof AuthStackParams> = NativeStackScreenProps<AuthStackParams, T>;
export type AppScreenProps<T extends keyof AppStackParams> = NativeStackScreenProps<AppStackParams, T>;
export type TabScreenProps<T extends keyof TabParams> = CompositeScreenProps<
  BottomTabScreenProps<TabParams, T>,
  NativeStackScreenProps<AppStackParams>
>;

declare global {
  // Lets useNavigation() know every route without passing generics everywhere
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    interface RootParamList extends AppStackParams {}
  }
}
