import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { saveAnswersSchema } from "@/lib/validation";
import { getAttemptReview, saveAnswers } from "@/lib/services/attempts";

export const GET = handler(async (req, { id }) => {
  const ctx = await requireUser();
  return getAttemptReview(ctx, id);
});

/** Autosave answers while the attempt is in progress. */
export const PATCH = handler(async (req, { id }) => {
  const ctx = await requireUser();
  const { answers } = await body(req, saveAnswersSchema);
  return saveAnswers(ctx, id, answers);
});
