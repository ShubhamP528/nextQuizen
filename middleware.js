import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE = "qz_session";

// Pages that need a signed-in user
// (/take/[id] stays public so shared and indexed quiz links show a preview first)
const PROTECTED = ["/dashboard", "/assessments", "/results", "/people", "/groups", "/settings", "/account", "/onboarding"];
// Pages a signed-in user doesn't need to see
const AUTH_PAGES = ["/login", "/register"];

const matches = (pathname, list) => list.some((p) => pathname === p || pathname.startsWith(p + "/"));

async function isSignedIn(req) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token || !process.env.JWT_SECRET) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(process.env.JWT_SECRET), { algorithms: ["HS256"] });
    return true;
  } catch {
    return false;
  }
}

export async function middleware(req) {
  const { pathname, search } = req.nextUrl;

  // CSRF defence in depth: cookie-authenticated writes must come from our own origin
  if (pathname.startsWith("/api/") && !["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const origin = req.headers.get("origin");
    if (origin && origin !== req.nextUrl.origin) {
      return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 });
    }
    return NextResponse.next();
  }

  // The session is fully re-validated (incl. revocation) in the page; this is a fast gate
  const signedIn = await isSignedIn(req);

  if (matches(pathname, PROTECTED) && !signedIn) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (matches(pathname, AUTH_PAGES) && signedIn && !req.nextUrl.searchParams.has("next")) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico|json|txt|xml)$).*)"],
};
