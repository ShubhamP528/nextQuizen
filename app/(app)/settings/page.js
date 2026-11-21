import { pageOrg } from "@/lib/context";
import { getOrganization } from "@/lib/services/orgs";
import { PageHeader } from "@/components/ui";
import SettingsForm from "@/components/org/SettingsForm";

export const metadata = { title: "Organization settings" };

export default async function SettingsPage() {
  const ctx = await pageOrg("org:settings");
  const org = await getOrganization(ctx.org.id);

  return (
    <>
      <PageHeader title="Settings" description={`How ${org.name} works on Quizen.`} />
      <SettingsForm
        isOwner={ctx.role === "owner"}
        org={{
          name: org.name,
          type: org.type,
          joinEnabled: org.joinEnabled,
          allowedDomains: org.allowedDomains || [],
        }}
      />
    </>
  );
}
