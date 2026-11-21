import { pageUser } from "@/lib/context";
import { listMyOrganizations } from "@/lib/services/orgs";
import { PageHeader } from "@/components/ui";
import AccountSettings from "@/components/account/AccountSettings";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const ctx = await pageUser();
  const organizations = await listMyOrganizations(ctx.user.id);

  return (
    <>
      <PageHeader title="Account" description="Your profile, password and the organizations you belong to." />
      <AccountSettings user={ctx.user} organizations={organizations} activeOrgId={ctx.org?.id || null} />
    </>
  );
}
