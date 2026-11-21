import { body, handler } from "@/lib/api";
import { requireOrg } from "@/lib/context";
import { orgUpdateSchema } from "@/lib/validation";
import { updateOrganization } from "@/lib/services/orgs";

export const PATCH = handler(async (req) => {
  const ctx = await requireOrg("org:settings");
  const org = await updateOrganization(ctx, await body(req, orgUpdateSchema));
  return {
    organization: {
      id: String(org._id),
      name: org.name,
      type: org.type,
      joinEnabled: org.joinEnabled,
      allowedDomains: org.allowedDomains,
    },
  };
});
