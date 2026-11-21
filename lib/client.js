"use client";

/** Error thrown by `api()` carrying the server's message and per-field errors. */
export class RequestError extends Error {
  constructor(message, status, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

/**
 * JSON fetch helper for client components. The session lives in an
 * httpOnly cookie, so there is no token to attach.
 */
export async function api(url, { method = "GET", body, signal } = {}) {
  let res;
  try {
    res = await fetch(url, {
      method,
      signal,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
    });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new RequestError("Can't reach the server. Check your connection and try again.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new RequestError(data.error || "Something went wrong. Try again.", res.status, data.fields || {});
  }
  return data;
}

/** Only allow same-origin relative redirects (prevents open redirects). */
export function safeNext(url, fallback = "/dashboard") {
  if (typeof url !== "string") return fallback;
  if (!url.startsWith("/") || url.startsWith("//") || url.startsWith("/\\")) return fallback;
  return url;
}
