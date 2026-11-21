import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { profileSchema } from "@/lib/validation";
import User from "@/models/User";

export const GET = handler(async () => requireUser());

export const PATCH = handler(async (req) => {
  const ctx = await requireUser();
  const { name } = await body(req, profileSchema);
  await User.updateOne({ _id: ctx.user.id }, { name });
  return { ok: true };
});
