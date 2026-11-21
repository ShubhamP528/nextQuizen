import { API_URL } from '../config';

/** Error with the server's message, HTTP status and per-field messages. */
export class ApiError extends Error {
  status: number;
  fields: Record<string, string>;
  constructor(message: string, status: number, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

/** Set by the auth provider: the token to send, and what to do when the server says it's no longer valid. */
export function configureAuth(token: string | null, handler?: () => void) {
  authToken = token;
  if (handler) onUnauthorized = handler;
}

type Options = { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown; signal?: AbortSignal };

/**
 * JSON request to the Quizen API. Sends `X-Client: mobile` so sign-in endpoints
 * return a token instead of setting a browser cookie.
 */
export async function api<T>(path: string, { method = 'GET', body, signal }: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', 'X-Client': 'mobile' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ApiError("Can't reach Quizen. Check your internet connection and try again.", 0);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // A revoked or expired session: sign out locally so the user can sign in again
    if (res.status === 401 && authToken) onUnauthorized?.();
    throw new ApiError(data.error || 'Something went wrong. Try again.', res.status, data.fields || {});
  }
  return data as T;
}
