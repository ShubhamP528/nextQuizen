import { Platform } from 'react-native';

/**
 * Where the API lives.
 * - Release builds always talk to production.
 * - Debug builds talk to the Next.js dev server on this machine
 *   (the Android emulator reaches the host as 10.0.2.2).
 * Override either with the QUIZEN_API_URL global, set in tests.
 */
const PRODUCTION_URL = 'https://next-quizen.vercel.app';
const DEV_URL = Platform.select({ android: 'http://10.0.2.2:3000', default: 'http://localhost:3000' });

declare const global: { QUIZEN_API_URL?: string };

export const API_URL: string = global.QUIZEN_API_URL ?? (__DEV__ ? DEV_URL : PRODUCTION_URL);
export const WEB_URL = PRODUCTION_URL;
