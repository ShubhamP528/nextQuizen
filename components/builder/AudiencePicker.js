"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge, Input, Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { cn } from "@/lib/format";

export function visibilityOptions({ org, terms }) {
  if (!org) {
    return [
      { value: "public", label: "Public library", hint: "Listed in Explore. Anyone signed in can take it." },
      { value: "link", label: "Anyone with the link", hint: "Not listed. Share the link with the people you choose." },
      { value: "private", label: "Only me", hint: "Hidden from everyone else. Good for drafts and practice." },
    ];
  }
  return [
    { value: "org", label: `Everyone in ${org.name}`, hint: `Every ${terms.member.toLowerCase()} sees it on their dashboard.` },
    {
      value: "assigned",
      label: `Specific ${terms.groups.toLowerCase()} or people`,
      hint: `Only the ${terms.groups.toLowerCase()} and people you pick below.`,
    },
    { value: "link", label: "Anyone with the link", hint: "Not listed anywhere. Works for people outside your organization too." },
    { value: "public", label: "Public library", hint: "Listed in Explore for anyone signed in." },
    { value: "private", label: "Only me", hint: "Only you and your organization's admins can open it." },
  ];
}

function CheckRow({ checked, onChange, title, detail }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 hover:bg-paper">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--color-brand)]" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{title}</span>
        {detail && <span className="block truncate text-xs text-muted">{detail}</span>}
      </span>
    </label>
  );
}

const toggle = (list, id, on) => (on ? [...new Set([...list, id])] : list.filter((x) => x !== id));

export default function AudiencePicker({
  org,
  terms,
  canAssign,
  visibility,
  onVisibility,
  assignedGroups,
  assignedUsers,
  onGroups,
  onUsers,
  error,
}) {
  const options = visibilityOptions({ org, terms });
  const needsLists = canAssign && visibility === "assigned";

  const [groups, setGroups] = useState(null);
  const [members, setMembers] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!needsLists || groups) return;
    let cancelled = false;
    Promise.all([api("/api/groups"), api("/api/members")])
      .then(([g, m]) => {
        if (cancelled) return;
        setGroups(g.groups);
        setMembers(m.members);
      })
      .catch((e) => !cancelled && setLoadError(e.message));
    return () => {
      cancelled = true;
    };
  }, [needsLists, groups]);

  const filtered = useMemo(() => {
    if (!members) return [];
    const q = search.trim().toLowerCase();
    const list = q
      ? members.filter(
          (m) => m.name.toLowerCase().includes(q) || m.email.includes(q) || m.externalId?.toLowerCase().includes(q)
        )
      : members;
    return list.slice(0, 60);
  }, [members, search]);

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="sr-only">Who can take it</legend>
        <div className="space-y-2">
          {options.map((o) => {
            const active = visibility === o.value;
            return (
              <label
                key={o.value}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-[var(--radius-control)] border px-3 py-2.5 transition-colors",
                  active ? "border-ink bg-paper" : "border-line hover:border-line-strong"
                )}
              >
                <input
                  type="radio"
                  name="visibility"
                  value={o.value}
                  checked={active}
                  disabled={o.value === "assigned" && !canAssign}
                  onChange={() => onVisibility(o.value)}
                  className="mt-1 size-4 accent-[var(--color-ink)]"
                />
                <span>
                  <span className="block text-sm font-semibold">{o.label}</span>
                  <span className="block text-[13px] text-muted">
                    {o.value === "assigned" && !canAssign ? "Switch to this organization to pick people." : o.hint}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {needsLists && (
        <div className="space-y-4 rounded-[var(--radius-control)] border border-line p-3">
          {loadError ? (
            <p className="text-sm text-pen">{loadError}</p>
          ) : !groups ? (
            <p className="flex items-center gap-2 text-sm text-muted">
              <Spinner className="size-4" /> Loading {terms.groups.toLowerCase()} and people
            </p>
          ) : (
            <>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <h4 className="text-sm font-semibold">{terms.groups}</h4>
                  {assignedGroups.length > 0 && <Badge tone="brand">{assignedGroups.length} selected</Badge>}
                </div>
                {groups.length ? (
                  <div className="max-h-48 overflow-y-auto">
                    {groups.map((g) => (
                      <CheckRow
                        key={g.id}
                        checked={assignedGroups.includes(g.id)}
                        onChange={(on) => onGroups(toggle(assignedGroups, g.id, on))}
                        title={g.name}
                        detail={`${g.memberCount} ${g.memberCount === 1 ? "person" : "people"}`}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-[13px] text-muted">
                    No {terms.groups.toLowerCase()} yet. Create them on the {terms.groups} page, or pick people below.
                  </p>
                )}
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <h4 className="text-sm font-semibold">People</h4>
                  {assignedUsers.length > 0 && <Badge tone="brand">{assignedUsers.length} selected</Badge>}
                </div>
                <Input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, email or ID"
                  aria-label="Search people"
                  className="mb-1 h-9 text-sm"
                />
                <div className="max-h-56 overflow-y-auto">
                  {filtered.map((m) => (
                    <CheckRow
                      key={m.userId}
                      checked={assignedUsers.includes(m.userId)}
                      onChange={(on) => onUsers(toggle(assignedUsers, m.userId, on))}
                      title={m.name}
                      detail={m.externalId ? `${m.email}, ID ${m.externalId}` : m.email}
                    />
                  ))}
                  {filtered.length === 0 && <p className="px-2 py-1.5 text-[13px] text-muted">Nobody matches that search.</p>}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {error && (
        <p className="text-[13px] font-medium text-pen" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
