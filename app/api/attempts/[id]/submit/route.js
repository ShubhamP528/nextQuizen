import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { saveAnswersSchema } from "@/lib/validation";
import { submitAttempt } from "@/lib/services/attempts";

export const POST = handler(async (req, { id }) => {
  const ctx = await requireUser();
  const { answers } = await body(req, saveAnswersSchema);
  return submitAttempt(ctx, id, answers);
});
