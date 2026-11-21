"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, Input, Select, tableClasses } from "@/components/ui";
import Modal from "@/components/ui/Modal";
import Icon from "@/components/shell/icons";
import { api } from "@/lib/client";
import { useToast } from "@/context/ToastContext";
import { assignableRoles } from "@/lib/permissions";
import { roleLabel } from "@/lib/terminology";
import { formatDate, timeAgo } from "@/lib/format";
import InviteModal from "./InviteModal";
import JoinCodeCard from "./JoinCodeCard";

export default function PeopleManager({ me, orgType, terms, canManage, members, groups, invites, joinCode }) {
  const router = useRouter();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);

  const roles = assignableRoles(me.role);
  const label = (r) => roleLabel(r, orgType);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter(
      (m) =>
        (!role || m.role === role) &&
        (!q || m.name.toLowerCase().includes(q) || m.email.includes(q) || m.externalId.toLowerCase().includes(q))
    );
  }, [members, search, role]);

  // Owners/self are never editable; admins can't touch other admins
  const editable = (m) => canManage && m.userId !== me.id && m.role !== "owner" && (me.role === "owner" || m.role !== "admin");

  const update = async (m, patch, success) => {
    try {
      await api(`/api/members/${m.id}`, { method: "PATCH", body: patch });
      if (success) toast.success(success);
      router.refresh();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api(`/api/members/${removing.id}`, { method: "DELETE" });
      toast.success(`${removing.name} was removed from the organization`);
      setRemoving(null);
      router.refresh();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (invite) => {
    try {
      await api(`/api/invites/${invite.id}`, { method: "DELETE" });
      toast.success(`Invite to ${invite.email} revoked`);
      router.refresh();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div className="space-y-6">
      {canManage && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <JoinCodeCard joinCode={joinCode} terms={terms} />
          <Card>
            <CardHeader
              title="Invite by email"
              description={`Each person gets a personal link. Pick their role and ${terms.groups.toLowerCase()} up front.`}
              action={
                <Button onClick={() => setInviteOpen(true)}>
                  <Icon name="mail" className="size-4" /> Invite people
                </Button>
              }
              className="mb-0"
            />
            {invites.length > 0 && (
              <div className="mt-5">
                <h3 className="mb-2 text-sm font-semibold text-ink-2">Waiting to accept ({invites.length})</h3>
                <ul className="max-h-56 divide-y divide-line overflow-y-auto rounded-[var(--radius-control)] border border-line">
                  {invites.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{i.email}</span>
                        <span className="block text-xs text-muted">
                          {label(i.role)}, expires {formatDate(i.expiresAt)}
                        </span>
                      </span>
                      <Button size="sm" variant="danger-ghost" onClick={() => revoke(i)}>
                        Revoke
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>
      )}

      <Card pad={false}>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <Input
              type="search"
              aria-label="Search people"
              placeholder="Search by name, email or ID"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select aria-label="Filter by role" value={role} onChange={(e) => setRole(e.target.value)} className="sm:w-48">
            <option value="">All roles</option>
            {["owner", "admin", "instructor", "member"].map((r) => (
              <option key={r} value={r}>
                {label(r)}
              </option>
            ))}
          </Select>
          <p className="text-sm text-muted sm:w-28 sm:text-right tabular">
            {filtered.length} of {members.length}
          </p>
        </div>

        {filtered.length > 0 && (
          // Phones: one card per person instead of a sideways-scrolling table
          <ul className="divide-y divide-line border-t border-line sm:hidden">
            {filtered.map((m) => {
              const canEdit = editable(m);
              return (
                <li key={m.id} className="space-y-3 px-4 py-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={m.name} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">
                        {m.name}
                        {m.userId === me.id && <span className="font-normal text-muted"> (you)</span>}
                      </p>
                      <p className="truncate text-[13px] text-muted">{m.email}</p>
                      <p className="mt-0.5 text-[12px] text-muted">
                        Joined {formatDate(m.joinedAt)}, {m.lastLoginAt ? `last signed in ${timeAgo(m.lastLoginAt)}` : "never signed in"}
                      </p>
                    </div>
                    {canManage && canEdit && (
                      <Button size="icon" variant="danger-ghost" onClick={() => setRemoving(m)} aria-label={`Remove ${m.name}`} title="Remove">
                        <Icon name="trash" className="size-4" />
                      </Button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pl-12">
                    {canEdit ? (
                      <Select
                        aria-label={`Role for ${m.name}`}
                        value={m.role}
                        onChange={(e) => update(m, { role: e.target.value }, `${m.name} is now ${label(e.target.value).toLowerCase()}`)}
                        className="h-9 w-40 text-sm"
                      >
                        {[...new Set([m.role, ...roles])].map((r) => (
                          <option key={r} value={r} disabled={!roles.includes(r)}>
                            {label(r)}
                          </option>
                        ))}
                      </Select>
                    ) : (
                      <Badge tone={m.role === "owner" ? "ink" : m.role === "member" ? "neutral" : "brand"}>{label(m.role)}</Badge>
                    )}
                    {m.groups.map((g) => (
                      <Badge key={g.id}>{g.name}</Badge>
                    ))}
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-2 pl-12 text-[13px] text-muted">
                      <span className="shrink-0">ID</span>
                      <ExternalIdInput member={m} onSave={(externalId) => update(m, { externalId }, "ID saved")} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {filtered.length ? (
          <div className={`${tableClasses.wrap} hidden sm:block`}>
            <table className={tableClasses.table}>
              <thead>
                <tr>
                  <th className={tableClasses.th}>Name</th>
                  <th className={tableClasses.th}>ID</th>
                  <th className={tableClasses.th}>Role</th>
                  <th className={tableClasses.th}>{terms.groups}</th>
                  <th className={tableClasses.th}>Joined</th>
                  <th className={tableClasses.th}>Last sign-in</th>
                  {canManage && <th className={tableClasses.th}><span className="sr-only">Actions</span></th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => {
                  const canEdit = editable(m);
                  return (
                    <tr key={m.id} className={tableClasses.row}>
                      <td className={tableClasses.td}>
                        <div className="flex items-center gap-3">
                          <Avatar name={m.name} size={32} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold">
                              {m.name}
                              {m.userId === me.id && <span className="font-normal text-muted"> (you)</span>}
                            </p>
                            <p className="truncate text-[13px] text-muted">{m.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className={tableClasses.td}>
                        {canManage ? (
                          <ExternalIdInput member={m} onSave={(externalId) => update(m, { externalId }, "ID saved")} />
                        ) : (
                          <span className="text-ink-2">{m.externalId || "—"}</span>
                        )}
                      </td>
                      <td className={tableClasses.td}>
                        {canEdit ? (
                          <Select
                            aria-label={`Role for ${m.name}`}
                            value={m.role}
                            onChange={(e) => update(m, { role: e.target.value }, `${m.name} is now ${label(e.target.value).toLowerCase()}`)}
                            className="h-8 w-40 text-sm"
                          >
                            {[...new Set([m.role, ...roles])].map((r) => (
                              <option key={r} value={r} disabled={!roles.includes(r)}>
                                {label(r)}
                              </option>
                            ))}
                          </Select>
                        ) : (
                          <Badge tone={m.role === "owner" ? "ink" : m.role === "member" ? "neutral" : "brand"}>{label(m.role)}</Badge>
                        )}
                      </td>
                      <td className={tableClasses.td}>
                        {m.groups.length ? (
                          <div className="flex max-w-56 flex-wrap gap-1">
                            {m.groups.map((g) => (
                              <Badge key={g.id}>{g.name}</Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className={`${tableClasses.td} whitespace-nowrap text-ink-2`}>{formatDate(m.joinedAt)}</td>
                      <td className={`${tableClasses.td} whitespace-nowrap text-ink-2`}>{m.lastLoginAt ? timeAgo(m.lastLoginAt) : "Never"}</td>
                      {canManage && (
                        <td className={`${tableClasses.td} text-right`}>
                          {canEdit && (
                            <Button size="icon" variant="danger-ghost" onClick={() => setRemoving(m)} aria-label={`Remove ${m.name}`} title="Remove">
                              <Icon name="trash" className="size-4" />
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-5">
            <EmptyState title={members.length ? "No one matches" : "No one here yet"}>
              {members.length ? "Try a different name, email or role." : "Invite people by email or share the join code."}
            </EmptyState>
          </div>
        )}
      </Card>

      {canManage && (
        <InviteModal open={inviteOpen} onClose={() => setInviteOpen(false)} roles={roles} roleName={label} groups={groups} terms={terms} />
      )}

      <Modal
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={`Remove ${removing?.name}?`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRemoving(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={busy} onClick={remove}>
              Remove
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-2">
          They lose access to this organization and its {terms.assessments.toLowerCase()} straight away. Their past results stay in your reports.
        </p>
      </Modal>
    </div>
  );
}

function ExternalIdInput({ member, onSave }) {
  const [value, setValue] = useState(member.externalId);
  const commit = () => {
    const v = value.trim();
    if (v !== member.externalId) onSave(v);
  };
  return (
    <Input
      aria-label={`ID for ${member.name}`}
      value={value}
      placeholder="Add ID"
      maxLength={60}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className="h-8 w-32 border-transparent bg-transparent px-2 text-sm hover:border-line-strong focus:bg-card"
    />
  );
}
