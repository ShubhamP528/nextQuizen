import { handler } from "@/lib/api";
import { getContext } from "@/lib/context";
import { forbidden } from "@/lib/errors";
import { getLeaderboard } from "@/lib/services/attempts";
import { getQuizOrThrow, resolveAccess } from "@/lib/services/quizzes";

export const GET = handler(async (req, { id }) => {
  const ctx = await getContext();
  const quiz = await getQuizOrThrow(id);
  const { canSee, canManage } = await resolveAccess(quiz, ctx);
  if (!canSee || (!quiz.settings.showLeaderboard && !canManage)) throw forbidden("This leaderboard isn't available");
  return { quiz: { id: String(quiz._id), title: quiz.title }, entries: await getLeaderboard(id), me: ctx?.user.id ?? null };
});
