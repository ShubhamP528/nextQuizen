import { z } from "zod";
import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { acceptInvite } from "@/lib/services/orgs";

export const POST = handler(async (req) => {
  const ctx = await requireUser();
  const { token } = await body(
    req,
    z.object({ token: z.string().regex(/^[a-f0-9]{64}$/, "Invalid invite link") })
  );
  await acceptInvite(ctx, token);
  return { ok: true };
});
