# Quizen Mobile

React Native (CLI, TypeScript) app for Quizen. Learners take assigned tests, practise with the public library and review their results. Teachers and assessors see their tests and a read-only results overview. Building tests and managing people stay on the website.

## Features

- Sign in, sign up (with an optional join code), password reset, and joining or switching organizations
- **Home:** progress for learners, and organization numbers with a 14-day activity chart for staff
- **Tests:** assigned work grouped as to do, done and missed; staff see their tests with results
- **Explore:** the public library with search, subjects and paging
- **Test player:** the same rules as the web, enforced by the server:
  - overall time limit with auto-submit, and autosave
  - per-question timer mode, where only the current question is sent
  - leaving the app counts as a "tab switch" (flag, deduct marks or auto-submit)
  - the back gesture and Android back button are guarded during a test
- **Results:** score, pass or fail, flags, and the answer review with explanations
- **Leaderboards** and a **results overview** for quiz managers
- Wording that adapts to the organization (Test/Exam/Assessment, Class/Team, ...)

## Architecture

```
App.tsx                 providers: safe area, React Query, auth, navigation
src/
  api/client.ts         fetch wrapper: Bearer token, X-Client: mobile, typed errors
  api/hooks.ts          React Query hooks and query keys
  api/types.ts          API response types
  auth/AuthProvider.tsx session in the iOS Keychain / Android Keystore
  navigation/           auth stack, bottom tabs, typed routes
  screens/              auth/, tabs/, quiz/ (start, player, result, leaderboard, analytics)
  components/           design system matching the web (answer-sheet bubble, cards, badges...)
  theme.ts              colours, fonts and spacing, mirroring app/globals.css
```

**Authentication.** The website uses an httpOnly cookie, and the app uses a token. Sign-in requests send `X-Client: mobile`, so the server returns a signed session token instead of setting a cookie. The token is stored with `react-native-keychain` and sent as `Authorization: Bearer …`. The server applies the same checks to both, including revocation through "sign out of all devices" or a password change.

**API URL** ([src/config.ts](src/config.ts)): debug builds use `http://10.0.2.2:3000` (the Android emulator's address for your computer), and release builds use the production site.

## Running it

Requirements: Node 22+, JDK 17 and the Android SDK (Android Studio). iOS also needs macOS with Xcode and CocoaPods.

```bash
cd mobile
npm install

# Start a local API with a throwaway database (from the repo root):
#   E2E_PORT=3000 node e2e/run.mjs --serve
# or the normal dev server (uses your .env.local database):
#   npm run dev

npx react-native start          # Metro bundler
npx react-native run-android    # build, install and launch on an emulator or device
```

## Tests

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests (API client, formatting) |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint (React Native config) |
| `npm run test:mobile` *(repo root)* | Renders the whole app with Testing Library against a real API and in-memory MongoDB: a learner signs up, takes a quiz from Explore and gets 100%; the author then sees the attempt in the results overview |
| `node scripts/smoke.mjs <apk>` | Drives the installed app on an emulator and saves screenshots to `smoke-screens/` |

## Release build

`android/app/build.gradle` signs release builds with the debug key, as the template does. Before publishing to Google Play, create an upload keystore, configure `signingConfigs.release`, then run:

```bash
cd android && ./gradlew bundleRelease   # app/build/outputs/bundle/release/app-release.aab
```

Release builds call the production API, which must already be running the server version with token sign-in and the mobile endpoints (`/api/dashboard`, `/api/attempts`, `/api/quizzes/:id/summary|leaderboard|analytics`).

## Fonts

Public Sans and Bricolage Grotesque (SIL Open Font License) are in `assets/fonts` and linked with `npx react-native-asset`.
