import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { changePasswordSchema } from "@/lib/validation";
import { changePassword } from "@/lib/services/auth";
import { startSession } from "@/lib/session";

export const POST = handler(async (req) => {
  const ctx = await requireUser();
  const user = await changePassword(ctx.user.id, await body(req, changePasswordSchema));
  // Keep this device signed in (other devices are signed out by the version bump)
  const session = await startSession(user);
  return { message: "Password changed. Other devices have been signed out.", ...session };
});
