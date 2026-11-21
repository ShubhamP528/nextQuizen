"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Button, Card, EmptyState, Field, Input, Textarea } from "@/components/ui";
import Modal from "@/components/ui/Modal";
import Icon from "@/components/shell/icons";
import { api } from "@/lib/client";
import { useToast } from "@/context/ToastContext";
import { plural } from "@/lib/format";

export default function GroupsManager({ terms, canManage, groups, members }) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState(null); // null | "new" | group
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const t = terms;
  const noun = t.group.toLowerCase();

  const byId = useMemo(() => new Map(members.map((m) => [m.userId, m])), [members]);

  const remove = async () => {
    setBusy(true);
    try {
      await api(`/api/groups/${deleting.id}`, { method: "DELETE" });
      toast.success(`${deleting.name} deleted`);
      setDeleting(null);
      router.refresh();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {canManage && groups.length > 0 && (
        <div className="mb-4 flex justify-end">
          <Button onClick={() => setEditing("new")}>
            <Icon name="plus" className="size-4" /> New {noun}
          </Button>
        </div>
      )}

      {groups.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => {
            const preview = g.memberIds.map((id) => byId.get(id)).filter(Boolean).slice(0, 5);
            return (
              <Card key={g.id} className="flex flex-col">
                <h2 className="text-lg font-semibold">{g.name}</h2>
                {g.description && <p className="mt-1 text-sm text-ink-2">{g.description}</p>}
                <div className="mt-4 flex items-center gap-3">
                  {preview.length > 0 && (
                    <div className="flex -space-x-2">
                      {preview.map((m) => (
                        <span key={m.userId} className="rounded-full ring-2 ring-card" title={m.name}>
                          <Avatar name={m.name} size={28} />
                        </span>
                      ))}
                    </div>
                  )}
                  <span className="text-sm text-muted">{plural(g.memberCount, "person", "people")}</span>
                </div>
                {canManage && (
                  <div className="mt-auto flex gap-1 pt-4">
                    <Button size="sm" variant="secondary" onClick={() => setEditing(g)}>
                      <Icon name="edit" className="size-4" /> Edit
                    </Button>
                    <Button size="sm" variant="danger-ghost" onClick={() => setDeleting(g)}>
                      Delete
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title={`No ${t.groups.toLowerCase()} yet`}
          action={canManage && <Button onClick={() => setEditing("new")}>Create a {noun}</Button>}
        >
          A {noun} is a set of people you test together, such as{" "}
          {t.group === "Team" ? "Sales or Customer Support" : t.group === "Batch" ? "B.Tech 2025 or MBA Section A" : "Class 8-B or the Science club"}.
          Assign a {t.assessment.toLowerCase()} to a {noun} and everyone in it sees it on their dashboard.
        </EmptyState>
      )}

      {canManage && editing && (
        <GroupEditor
          key={editing === "new" ? "new" : editing.id}
          group={editing === "new" ? null : editing}
          members={members}
          terms={t}
          onClose={() => setEditing(null)}
        />
      )}

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={busy} onClick={remove}>
              Delete {noun}
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-2">
          People stay in the organization and keep their results. {t.assessments} assigned only to this {noun} will no longer reach them.
        </p>
      </Modal>
    </>
  );
}

function GroupEditor({ group, members, terms, onClose }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(group?.name || "");
  const [description, setDescription] = useState(group?.description || "");
  const [selected, setSelected] = useState(() => new Set(group?.memberIds || []));
  const [search, setSearch] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const noun = terms.group.toLowerCase();

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter(
      (m) => !q || m.name.toLowerCase().includes(q) || m.email.includes(q) || m.externalId?.toLowerCase().includes(q)
    );
  }, [members, search]);

  const allVisibleSelected = visible.length > 0 && visible.every((m) => selected.has(m.userId));

  const toggle = (id) =>
    setSelected((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const toggleAll = () =>
    setSelected((s) => {
      const n = new Set(s);
      visible.forEach((m) => (allVisibleSelected ? n.delete(m.userId) : n.add(m.userId)));
      return n;
    });

  const save = async () => {
    setBusy(true);
    setErrors({});
    const body = { name, description, members: [...selected] };
    try {
      if (group) await api(`/api/groups/${group.id}`, { method: "PATCH", body });
      else await api("/api/groups", { method: "POST", body });
      toast.success(group ? `${name.trim()} saved` : `${name.trim()} created`);
      onClose();
      router.refresh();
    } catch (e) {
      setErrors(e.fields || {});
      if (!e.fields?.name) toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={group ? `Edit ${group.name}` : `New ${noun}`}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy} disabled={!name.trim()}>
            {group ? "Save changes" : `Create ${noun}`}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <Field label="Name" error={errors.name}>
          {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={terms.group === "Team" ? "e.g. Customer Support" : "e.g. Class 8-B"} />}
        </Field>
        <Field label="Description" optional error={errors.description}>
          {(p) => <Textarea {...p} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} />}
        </Field>

        <fieldset>
          <legend className="mb-2 flex w-full items-baseline justify-between text-sm font-semibold">
            People
            <span className="text-xs font-normal text-muted tabular">{selected.size} selected</span>
          </legend>
          <div className="flex gap-2">
            <Input type="search" aria-label="Search people" placeholder="Search by name, email or ID" value={search} onChange={(e) => setSearch(e.target.value)} />
            <Button variant="secondary" onClick={toggleAll} disabled={!visible.length}>
              {allVisibleSelected ? "Clear" : "Select all"}
            </Button>
          </div>
          <ul className="mt-2 max-h-72 divide-y divide-line overflow-y-auto rounded-[var(--radius-control)] border border-line">
            {visible.map((m) => (
              <li key={m.userId}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-paper">
                  <input type="checkbox" checked={selected.has(m.userId)} onChange={() => toggle(m.userId)} className="size-4 accent-[var(--color-brand)]" />
                  <Avatar name={m.name} size={26} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{m.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {m.email}
                      {m.externalId ? `, ${m.externalId}` : ""}
                    </span>
                  </span>
                </label>
              </li>
            ))}
            {!visible.length && <li className="px-3 py-6 text-center text-sm text-muted">No one matches that search.</li>}
          </ul>
        </fieldset>
      </div>
    </Modal>
  );
}
