import { body, created, handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { orgCreateSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { createOrganization, listMyOrganizations } from "@/lib/services/orgs";

export const GET = handler(async () => {
  const ctx = await requireUser();
  return { organizations: await listMyOrganizations(ctx.user.id) };
});

export const POST = handler(async (req) => {
  const ctx = await requireUser();
  rateLimit(`org-create:${ctx.user.id}`, { limit: 5, windowMs: 60 * 60 * 1000 });
  const org = await createOrganization(ctx, await body(req, orgCreateSchema));
  return created({ organization: { id: String(org._id), name: org.name, type: org.type } });
});
