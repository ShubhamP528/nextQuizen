import { z } from "zod";
import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { switchOrganization } from "@/lib/services/orgs";

export const POST = handler(async (req) => {
  const ctx = await requireUser();
  const { orgId } = await body(req, z.object({ orgId: z.string().nullable() }));
  await switchOrganization(ctx, orgId);
  return { ok: true };
});
