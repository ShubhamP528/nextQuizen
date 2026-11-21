import { handler } from "@/lib/api";
import { requireOrg } from "@/lib/context";
import { regenerateJoinCode } from "@/lib/services/orgs";

export const POST = handler(async () => {
  const ctx = await requireOrg("members:manage");
  return { joinCode: await regenerateJoinCode(ctx) };
});
