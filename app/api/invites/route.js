import { body, handler } from "@/lib/api";
import { requireOrg } from "@/lib/context";
import { inviteSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { createInvites, listPendingInvites } from "@/lib/services/orgs";

export const GET = handler(async () => {
  const ctx = await requireOrg("members:manage");
  return { invites: await listPendingInvites(ctx.org.id) };
});

export const POST = handler(async (req) => {
  const ctx = await requireOrg("members:manage");
  rateLimit(`invite:${ctx.org.id}`, { limit: 20, windowMs: 60 * 60 * 1000 });
  return createInvites(ctx, await body(req, inviteSchema));
});
