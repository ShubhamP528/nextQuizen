import { z } from "zod";
import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { rateLimit } from "@/lib/rate-limit";
import { recordLeave } from "@/lib/services/attempts";

/** The test page reports that the person left it (tab, app or window switch). */
export const POST = handler(async (req, { id }) => {
  const ctx = await requireUser();
  rateLimit(`attempt-events:${ctx.user.id}`, { limit: 120, windowMs: 60 * 60 * 1000 });
  await body(req, z.object({ type: z.literal("leave") }));
  return recordLeave(ctx, id);
});
