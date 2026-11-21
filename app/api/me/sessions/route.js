import { handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { signOutEverywhere } from "@/lib/services/auth";
import { clearSessionCookie } from "@/lib/session";

export const DELETE = handler(async () => {
  const ctx = await requireUser();
  await signOutEverywhere(ctx.user.id);
  await clearSessionCookie();
  return { ok: true };
});
