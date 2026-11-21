import { handler } from "@/lib/api";
import { requireOrg } from "@/lib/context";
import { leaveOrganization } from "@/lib/services/orgs";

export const POST = handler(async () => {
  const ctx = await requireOrg();
  await leaveOrganization(ctx);
  return { ok: true };
});
