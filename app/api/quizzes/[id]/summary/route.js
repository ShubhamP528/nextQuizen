import { handler } from "@/lib/api";
import { getContext } from "@/lib/context";
import { getStartInfo } from "@/lib/services/attempts";
import { publicQuizShape } from "@/lib/services/quizzes";

/** The quiz's start screen: details, rules, attempts left and whether you can start. No answers. */
export const GET = handler(async (req, { id }) => {
  const ctx = await getContext();
  const info = await getStartInfo(ctx, id);
  return {
    quiz: publicQuizShape(info.quiz),
    canTake: info.access.canTake,
    canManage: info.access.canManage,
    blockedReason: info.access.blockedReason,
    attemptsUsed: info.attemptsUsed,
    attemptsLeft: info.attemptsLeft,
    hasInProgress: info.hasInProgress,
    bestScore: info.bestScore,
  };
});
