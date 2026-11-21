import { handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { startAttempt } from "@/lib/services/attempts";

/** Starts (or resumes) an attempt and returns the questions without answers. */
export const POST = handler(async (req, { id }) => {
  const ctx = await requireUser();
  return startAttempt(ctx, id);
});
