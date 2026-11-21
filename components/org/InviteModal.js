"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Select, Textarea } from "@/components/ui";
import Modal from "@/components/ui/Modal";
import { api } from "@/lib/client";
import { useToast } from "@/context/ToastContext";
import { cn, plural } from "@/lib/format";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function InviteModal({ open, onClose, roles, roleName, groups, terms }) {
  const router = useRouter();
  const toast = useToast();
  const [raw, setRaw] = useState("");
  const [role, setRole] = useState("member");
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const { valid, invalid } = useMemo(() => {
    const parts = raw.split(/[\s,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
    const unique = [...new Set(parts)];
    return { valid: unique.filter((e) => EMAIL_RE.test(e)), invalid: unique.filter((e) => !EMAIL_RE.test(e)) };
  }, [raw]);

  const close = () => {
    setRaw("");
    setPicked([]);
    setResult(null);
    setError("");
    setRole("member");
    onClose();
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await api("/api/invites", { method: "POST", body: { emails: valid, role, groups: picked } });
      setResult(res);
      if (res.invited.length) toast.success(`Sent ${plural(res.invited.length, "invite")}`);
      router.refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  if (result) {
    return (
      <Modal open={open} onClose={close} title="Invites sent" footer={<Button onClick={close}>Done</Button>}>
        <p className="text-sm text-ink-2">
          {result.invited.length
            ? `${plural(result.invited.length, "person", "people")} will get an email with a link to join. Links work for 14 days.`
            : "No new invites were sent."}
        </p>
        {result.skipped.length > 0 && (
          <div className="mt-4">
            <h3 className="mb-2 text-sm font-semibold">Not sent ({result.skipped.length})</h3>
            <ul className="max-h-48 divide-y divide-line overflow-y-auto rounded-[var(--radius-control)] border border-line text-sm">
              {result.skipped.map((s) => (
                <li key={s.email} className="flex justify-between gap-3 px-3 py-2">
                  <span className="truncate">{s.email}</span>
                  <span className="shrink-0 text-muted">{s.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Invite people"
      description="Paste one or many email addresses. Separate them with commas, spaces or new lines."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy} disabled={!valid.length || valid.length > 200}>
            {valid.length ? `Send ${plural(valid.length, "invite")}` : "Send invites"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <Field
          label="Email addresses"
          error={error || (valid.length > 200 ? "Invite up to 200 people at a time" : "")}
          hint={
            raw.trim()
              ? `${plural(valid.length, "valid address", "valid addresses")}${invalid.length ? `, ${invalid.length} not recognised` : ""}`
              : "Tip: copy a column of emails straight from a spreadsheet."
          }
        >
          {(p) => <Textarea {...p} rows={5} value={raw} onChange={(e) => setRaw(e.target.value)} placeholder={"asha@school.edu\nrahul@school.edu"} />}
        </Field>

        {invalid.length > 0 && (
          <p className="text-[13px] text-pen">
            These will be skipped: {invalid.slice(0, 5).join(", ")}
            {invalid.length > 5 ? ` and ${invalid.length - 5} more` : ""}
          </p>
        )}

        <Field label="Role">
          {(p) => (
            <Select {...p} value={role} onChange={(e) => setRole(e.target.value)}>
              {roles.map((r) => (
                <option key={r} value={r}>
                  {roleName(r)}
                </option>
              ))}
            </Select>
          )}
        </Field>

        {groups.length > 0 && (
          <fieldset>
            <legend className="mb-2 flex w-full items-baseline justify-between text-sm font-semibold">
              Add to {terms.groups.toLowerCase()}
              <span className="text-xs font-normal text-muted">Optional</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {groups.map((g) => {
                const on = picked.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(g.id)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-sm font-medium transition-colors",
                      on ? "border-ink bg-ink text-white" : "border-line-strong text-ink-2 hover:border-ink-2"
                    )}
                  >
                    {g.name}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
      </div>
    </Modal>
  );
}
