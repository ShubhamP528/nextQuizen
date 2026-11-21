import { body, handler } from "@/lib/api";
import { resetPasswordSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { resetPassword } from "@/lib/services/auth";

export const POST = handler(async (req) => {
  rateLimit(`reset:${clientIp(req)}`, { limit: 10, windowMs: 15 * 60 * 1000 });
  await resetPassword(await body(req, resetPasswordSchema));
  return { message: "Password updated. Sign in with your new password." };
});
