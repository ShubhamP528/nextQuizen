import { pageUser } from "@/lib/context";
import { listMyOrganizations } from "@/lib/services/orgs";
import { PageHeader } from "@/components/ui";
import OnboardingFlow from "@/components/org/OnboardingFlow";

export const metadata = { title: "Set up your workspace" };

export default async function OnboardingPage({ searchParams }) {
  const ctx = await pageUser();
  const sp = await searchParams;
  const organizations = await listMyOrganizations(ctx.user.id);

  return (
    <>
      <PageHeader
        title={organizations.length ? "Your organizations" : `Welcome, ${ctx.user.name.split(" ")[0]}`}
        description="Set up a space for your school, college or company, join one with a code, or keep working on your own."
      />
      <OnboardingFlow
        organizations={organizations}
        activeOrgId={ctx.org?.id || null}
        initialCode={typeof sp?.code === "string" ? sp.code : ""}
      />
    </>
  );
}
