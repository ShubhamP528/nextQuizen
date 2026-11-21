import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { advanceSchema } from "@/lib/validation";
import { advanceAttempt } from "@/lib/services/attempts";

/** Per-question timer: lock in the current answer and get the next question. */
export const POST = handler(async (req, { id }) => {
  const ctx = await requireUser();
  return advanceAttempt(ctx, id, await body(req, advanceSchema));
});
