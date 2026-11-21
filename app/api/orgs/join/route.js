import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { joinSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { joinByCode } from "@/lib/services/orgs";

export const POST = handler(async (req) => {
  const ctx = await requireUser();
  // Join codes are short, so stop people guessing them
  rateLimit(`join:${ctx.user.id}`, { limit: 10, windowMs: 15 * 60 * 1000 });
  const { code } = await body(req, joinSchema);
  const org = await joinByCode(ctx, code);
  return { organization: { id: String(org._id), name: org.name } };
});
