import { body, created, handler } from "@/lib/api";
import { requireOrg } from "@/lib/context";
import { groupSchema } from "@/lib/validation";
import { createGroup, listGroups } from "@/lib/services/orgs";

export const GET = handler(async () => {
  const ctx = await requireOrg("members:view");
  return { groups: await listGroups(ctx.org.id) };
});

export const POST = handler(async (req) => {
  const ctx = await requireOrg("groups:manage");
  const group = await createGroup(ctx, await body(req, groupSchema));
  return created({ group: { id: String(group._id), name: group.name } });
});
