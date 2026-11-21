import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import mongoose from "mongoose";
import connectDB from "./db";
import { readSessionCookie } from "./session";
import { forbidden, notFound, unauthorized } from "./errors";
import { can } from "./permissions";
import { termsFor } from "./terminology";
import User from "@/models/User";
import Organization from "@/models/Organization";
import Membership from "@/models/Membership";

/**
 * Resolves the signed-in user, their active organization and role for
 * this request. Cached per request so layouts and pages share one lookup.
 *
 * Returns null when nobody is signed in (or the session was revoked).
 */
export const getContext = cache(async () => {
  // Connect up front: public pages call services even when nobody is signed in
  await connectDB();
  const session = await readSessionCookie();
  if (!session || !mongoose.isValidObjectId(session.userId)) return null;

  const user = await User.findById(session.userId).select("name email sessionVersion activeOrg").lean();
  if (!user || (user.sessionVersion ?? 0) !== session.sessionVersion) return null;

  let org = null;
  let membership = null;
  if (user.activeOrg) {
    // Independent lookups: run them together to save a database round trip on every page
    [membership, org] = await Promise.all([
      Membership.findOne({ user: user._id, org: user.activeOrg }).select("role").lean(),
      Organization.findById(user.activeOrg).select("name type slug").lean(),
    ]);
    if (!membership) org = null;
  }

  return {
    user: { id: String(user._id), name: user.name, email: user.email },
    org: org
      ? { id: String(org._id), name: org.name, type: org.type, slug: org.slug }
      : null,
    role: membership?.role ?? null,
    terms: termsFor(org?.type),
  };
});

export async function requireUser() {
  const ctx = await getContext();
  if (!ctx) throw unauthorized();
  return ctx;
}

/** Requires an active organization, optionally with a permission. */
export async function requireOrg(permission) {
  const ctx = await requireUser();
  if (!ctx.org) throw forbidden("Join or create an organization first");
  if (permission && !can(ctx.role, permission)) throw forbidden();
  return ctx;
}

/**
 * Page-level guards: redirect instead of throwing, for use in Server Components.
 */
export async function pageUser() {
  const ctx = await getContext();
  // Clears a stale cookie first, otherwise middleware would bounce /login back here
  if (!ctx) redirect("/api/auth/session-expired");
  return ctx;
}

export async function pageOrg(permission) {
  const ctx = await pageUser();
  if (!ctx.org) redirect("/onboarding");
  if (permission && !can(ctx.role, permission)) redirect("/dashboard");
  return ctx;
}

export const ctxCan =(ctx, permission) => !!ctx?.role && can(ctx.role, permission);

export function assertId(id, what = "Item") {
  if (!mongoose.isValidObjectId(id)) throw notFound(`${what} not found`);
}
