import { body, handler } from "@/lib/api";
import { requireOrg } from "@/lib/context";
import { groupUpdateSchema } from "@/lib/validation";
import { deleteGroup, updateGroup } from "@/lib/services/orgs";

export const PATCH = handler(async (req, { id }) => {
  const ctx = await requireOrg("groups:manage");
  await updateGroup(ctx, id, await body(req, groupUpdateSchema));
  return { ok: true };
});

export const DELETE = handler(async (req, { id }) => {
  const ctx = await requireOrg("groups:manage");
  await deleteGroup(ctx, id);
  return { ok: true };
});
