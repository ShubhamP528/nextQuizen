import { handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { getQuizAnalytics } from "@/lib/services/analytics";

/** Results overview for people who manage the quiz (403 for everyone else). */
export const GET = handler(async (req, { id }) => {
  const ctx = await requireUser();
  return getQuizAnalytics(ctx, id);
});
