import { z } from "zod";
import { body, handler } from "@/lib/api";
import { emailSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { requestPasswordReset } from "@/lib/services/auth";
import { ApiError } from "@/lib/errors";

// Same response whether or not the account exists, so emails can't be enumerated
const MESSAGE = "If an account exists for that email, we've sent a link to reset the password.";

export const POST = handler(async (req) => {
  rateLimit(`forgot:${clientIp(req)}`, { limit: 5, windowMs: 15 * 60 * 1000 });
  const { email } = await body(req, z.object({ email: emailSchema }));
  try {
    await requestPasswordReset(email);
  } catch (e) {
    console.error("[auth] reset email failed", e);
    throw new ApiError(503, "We couldn't send the email right now. Try again in a few minutes.");
  }
  return { message: MESSAGE };
});
