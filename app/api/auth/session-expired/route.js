import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

/**
 * Pages send people here when their cookie is validly signed but the session was
 * revoked (password change, "sign out everywhere", deleted account). Clearing the
 * cookie stops middleware and pages from bouncing them back and forth.
 */
export function GET(req) {
  const res = NextResponse.redirect(new URL("/login", req.url));
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
