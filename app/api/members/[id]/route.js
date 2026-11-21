import { body, handler } from "@/lib/api";
import { requireOrg } from "@/lib/context";
import { memberUpdateSchema } from "@/lib/validation";
import { removeMember, updateMember } from "@/lib/services/orgs";

export const PATCH = handler(async (req, { id }) => {
  const ctx = await requireOrg("members:manage");
  await updateMember(ctx, id, await body(req, memberUpdateSchema));
  return { ok: true };
});

export const DELETE = handler(async (req, { id }) => {
  const ctx = await requireOrg("members:manage");
  await removeMember(ctx, id);
  return { ok: true };
});
