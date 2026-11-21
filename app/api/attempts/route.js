import { handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { listMyAttempts } from "@/lib/services/attempts";

/** Your submitted attempts, newest first. */
export const GET = handler(async () => {
  const ctx = await requireUser();
  return { attempts: await listMyAttempts(ctx, { limit: 100 }) };
});
