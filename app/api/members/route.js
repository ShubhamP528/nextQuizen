import { handler } from "@/lib/api";
import { requireOrg } from "@/lib/context";
import { listMembers } from "@/lib/services/orgs";

export const GET = handler(async (req) => {
  const ctx = await requireOrg("members:view");
  const sp = req.nextUrl.searchParams;
  return {
    members: await listMembers(ctx.org.id, {
      search: sp.get("q") || "",
      role: sp.get("role") || undefined,
    }),
  };
});
