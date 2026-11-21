import "server-only";
import { cookies, headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { env } from "./env";

export const SESSION_COOKIE = "qz_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days

const key = () => new TextEncoder().encode(env.jwtSecret);

/**
 * Session tokens only carry identity + a version number. Roles and org
 * membership are always read from the database, so revoking access or
 * changing a role takes effect immediately.
 */
export async function signSession({ userId, sessionVersion = 0 }) {
  return new SignJWT({ v: sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key());
}

export async function verifySession(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return { userId: payload.sub, sessionVersion: payload.v ?? 0 };
  } catch {
    return null;
  }
}

export async function setSessionCookie(user) {
  const token = await signSession({
    userId: user._id,
    sessionVersion: user.sessionVersion ?? 0,
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function readSessionCookie() {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

/**
 * The session for this request: the mobile app sends `Authorization: Bearer <token>`,
 * the website sends the httpOnly cookie. Same token format and checks for both.
 */
export async function readSession() {
  const auth = (await headers()).get("authorization") || "";
  const [scheme, token] = auth.split(" ");
  if (scheme === "Bearer" && token) return verifySession(token);
  return readSessionCookie();
}

/** True when the request comes from the mobile app (it asks for a token instead of a cookie). */
export async function isMobileClient() {
  return (await headers()).get("x-client") === "mobile";
}

/**
 * Signs the user in for this client: the mobile app gets a token in the response
 * body (stored in the device's secure storage); the website gets the httpOnly cookie
 * and never sees a token in JavaScript.
 */
export async function startSession(user) {
  if (await isMobileClient()) {
    return { token: await signSession({ userId: user._id, sessionVersion: user.sessionVersion ?? 0 }) };
  }
  await setSessionCookie(user);
  return {};
}
