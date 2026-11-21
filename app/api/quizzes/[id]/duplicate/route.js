import { created, handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { duplicateQuiz } from "@/lib/services/quizzes";

export const POST = handler(async (req, { id }) => {
  const ctx = await requireUser();
  const copy = await duplicateQuiz(ctx, id);
  return created({ quiz: { id: String(copy._id) } });
});
