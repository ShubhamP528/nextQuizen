import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { generateSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { generateQuiz } from "@/lib/services/ai";

export const maxDuration = 60;

export const POST = handler(async (req) => {
  const ctx = await requireUser();
  // AI calls cost money: cap them per user
  rateLimit(`ai:${ctx.user.id}`, { limit: 20, windowMs: 60 * 60 * 1000 });
  return { quiz: await generateQuiz(await body(req, generateSchema)) };
});
