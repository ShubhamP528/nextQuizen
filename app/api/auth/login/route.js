import { body, handler } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { authenticate } from "@/lib/services/auth";
import { startSession } from "@/lib/session";

export const POST = handler(async (req) => {
  const data = await body(req, loginSchema);
  // Limit per IP and per account to slow down password guessing
  rateLimit(`login-ip:${clientIp(req)}`, { limit: 30, windowMs: 15 * 60 * 1000 });
  rateLimit(`login-email:${data.email}`, { limit: 10, windowMs: 15 * 60 * 1000 });
  const user = await authenticate(data);
  const session = await startSession(user);
  return { user: { id: String(user._id), name: user.name, email: user.email }, ...session };
});
