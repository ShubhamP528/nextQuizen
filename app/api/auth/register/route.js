import { body, created, handler } from "@/lib/api";
import { registerSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { registerUser } from "@/lib/services/auth";
import { acceptInvite, joinByCode } from "@/lib/services/orgs";
import { startSession } from "@/lib/session";

export const POST = handler(async (req) => {
  rateLimit(`register:${clientIp(req)}`, { limit: 10, windowMs: 60 * 60 * 1000 });
  const data = await body(req, registerSchema);
  const user = await registerUser(data);
  const session = await startSession(user);

  // Joining is best-effort: the account exists either way
  const ctx = { user: { id: String(user._id), name: user.name, email: user.email } };
  let joinError = null;
  try {
    if (data.inviteToken) await acceptInvite(ctx, data.inviteToken);
    else if (data.joinCode) await joinByCode(ctx, data.joinCode);
  } catch (e) {
    joinError = e.message;
  }
  return created({ user: ctx.user, joinError, ...session });
});
