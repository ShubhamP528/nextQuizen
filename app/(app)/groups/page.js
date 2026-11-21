import { pageOrg, ctxCan } from "@/lib/context";
import { listGroups, listMembers } from "@/lib/services/orgs";
import { PageHeader } from "@/components/ui";
import GroupsManager from "@/components/org/GroupsManager";

export const metadata = { title: "Groups" };

export default async function GroupsPage() {
  const ctx = await pageOrg("members:view");
  const t = ctx.terms;
  const canManage = ctxCan(ctx, "groups:manage");

  const [groups, members] = await Promise.all([listGroups(ctx.org.id), listMembers(ctx.org.id)]);

  return (
    <>
      <PageHeader
        title={t.groups}
        description={`Put people into ${t.groups.toLowerCase()} so you can assign a ${t.assessment.toLowerCase()} to everyone in one go.`}
      />
      <GroupsManager
        terms={t}
        canManage={canManage}
        groups={groups}
        members={members.map((m) => ({ userId: m.userId, name: m.name, email: m.email, role: m.role, externalId: m.externalId }))}
      />
    </>
  );
}
