import { pageOrg, ctxCan } from "@/lib/context";
import { getOrganization, listGroups, listMembers, listPendingInvites } from "@/lib/services/orgs";
import { PageHeader } from "@/components/ui";
import PeopleManager from "@/components/org/PeopleManager";

export const metadata = { title: "People" };

const iso = (d) => (d ? new Date(d).toISOString() : null);

export default async function PeoplePage() {
  const ctx = await pageOrg("members:view");
  const canManage = ctxCan(ctx, "members:manage");
  const t = ctx.terms;

  const [members, groups, invites, org] = await Promise.all([
    listMembers(ctx.org.id),
    listGroups(ctx.org.id),
    canManage ? listPendingInvites(ctx.org.id) : [],
    canManage ? getOrganization(ctx.org.id) : null,
  ]);

  return (
    <>
      <PageHeader
        title={t.members === "Members" ? "People" : `${t.members} & staff`}
        description={
          canManage
            ? `Everyone in ${ctx.org.name}. Invite people by email or share the join code.`
            : `Everyone in ${ctx.org.name}.`
        }
      />
      <PeopleManager
        me={{ id: ctx.user.id, role: ctx.role }}
        orgType={ctx.org.type}
        terms={t}
        canManage={canManage}
        members={members.map((m) => ({ ...m, joinedAt: iso(m.joinedAt), lastLoginAt: iso(m.lastLoginAt) }))}
        groups={groups.map((g) => ({ id: g.id, name: g.name }))}
        invites={invites.map((i) => ({ ...i, expiresAt: iso(i.expiresAt), createdAt: iso(i.createdAt) }))}
        joinCode={org ? { code: org.joinCode, enabled: org.joinEnabled } : null}
      />
    </>
  );
}
