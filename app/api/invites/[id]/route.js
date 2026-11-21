import { handler } from "@/lib/api";
import { requireOrg } from "@/lib/context";
import { revokeInvite } from "@/lib/services/orgs";

export const DELETE = handler(async (req, { id }) => {
  const ctx = await requireOrg("members:manage");
  await revokeInvite(ctx, id);
  return { ok: true };
});
