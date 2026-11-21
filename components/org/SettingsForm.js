"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardHeader, Field, Input, Select, Switch } from "@/components/ui";
import Modal from "@/components/ui/Modal";
import Icon from "@/components/shell/icons";
import { api } from "@/lib/client";
import { useToast } from "@/context/ToastContext";
import { ORG_TYPES, termsFor } from "@/lib/terminology";

const DOMAIN_RE = /^[a-z0-9.-]+\.[a-z]{2,}$/;

export default function SettingsForm({ org, isOwner }) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState(org);
  const [domainDraft, setDomainDraft] = useState("");
  const [domainError, setDomainError] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [leaveBusy, setLeaveBusy] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const dirty = JSON.stringify(form) !== JSON.stringify(org);
  const t = termsFor(form.type);

  const addDomain = () => {
    const d = domainDraft.trim().toLowerCase().replace(/^@/, "");
    if (!d) return;
    if (!DOMAIN_RE.test(d)) return setDomainError("Enter a domain like example.edu");
    if (form.allowedDomains.includes(d)) return setDomainError("That domain is already on the list");
    if (form.allowedDomains.length >= 20) return setDomainError("You can add up to 20 domains");
    set("allowedDomains", [...form.allowedDomains, d]);
    setDomainDraft("");
    setDomainError("");
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await api("/api/orgs/current", { method: "PATCH", body: form });
      toast.success("Settings saved");
      router.refresh();
    } catch (err) {
      setErrors(err.fields || {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const leave = async () => {
    setLeaveBusy(true);
    try {
      await api("/api/orgs/current/leave", { method: "POST" });
      toast.success(`You left ${org.name}`);
      router.push("/dashboard");
      router.refresh();
    } catch (e) {
      toast.error(e.message);
      setLeaveBusy(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <form onSubmit={save} className="space-y-6">
        <Card>
          <CardHeader title="General" />
          <div className="space-y-5">
            <Field label="Organization name" error={errors.name}>
              {(p) => <Input {...p} value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={120} required />}
            </Field>
            <Field
              label="Type"
              error={errors.type}
              hint={`Changes the wording people see, for example ${t.groups.toLowerCase()}, ${t.members.toLowerCase()} and ${t.assessments.toLowerCase()}.`}
            >
              {(p) => (
                <Select {...p} value={form.type} onChange={(e) => set("type", e.target.value)}>
                  {ORG_TYPES.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
        </Card>

        <Card>
          <CardHeader title="Joining" description="Control who can add themselves to this organization." />
          <div className="space-y-5">
            <Switch
              checked={form.joinEnabled}
              onChange={(v) => set("joinEnabled", v)}
              label="Allow joining with the join code"
              description={`Anyone with the code can join as a ${t.member.toLowerCase()}. Email invites keep working either way.`}
            />

            <div>
              <Field
                label="Allowed email domains"
                optional
                error={domainError || errors.allowedDomains}
                hint="Only people with these email addresses can join with the code. Leave empty to allow any email."
              >
                {(p) => (
                  <div className="flex gap-2">
                    <Input
                      {...p}
                      value={domainDraft}
                      placeholder="example.edu"
                      onChange={(e) => {
                        setDomainDraft(e.target.value);
                        setDomainError("");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                          e.preventDefault();
                          addDomain();
                        }
                      }}
                    />
                    <Button variant="secondary" onClick={addDomain} disabled={!domainDraft.trim()}>
                      Add
                    </Button>
                  </div>
                )}
              </Field>
              {form.allowedDomains.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Allowed domains">
                  {form.allowedDomains.map((d) => (
                    <li key={d} className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-paper py-0.5 pr-1 pl-3 text-sm font-medium">
                      @{d}
                      <button
                        type="button"
                        onClick={() => set("allowedDomains", form.allowedDomains.filter((x) => x !== d))}
                        className="rounded-full p-1 text-muted hover:bg-line hover:text-ink"
                        aria-label={`Remove ${d}`}
                      >
                        <Icon name="close" className="size-3.5" strokeWidth={2.4} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>

        <div className="flex items-center justify-end gap-3">
          {dirty && <span className="text-sm text-muted">You have unsaved changes</span>}
          <Button variant="secondary" onClick={() => setForm(org)} disabled={!dirty || busy}>
            Discard
          </Button>
          <Button type="submit" loading={busy} disabled={!dirty}>
            Save settings
          </Button>
        </div>
      </form>

      <Card className="border-pen/30">
        <CardHeader title="Leave organization" />
        {isOwner ? (
          <p className="text-sm text-ink-2">
            You own this organization, so you can't leave it. Make another person an admin to help run it day to day.
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-lg text-sm text-ink-2">You'll lose access to its {t.assessments.toLowerCase()} and reports. An admin can invite you back.</p>
            <Button variant="danger-ghost" onClick={() => setLeaving(true)}>
              Leave {org.name}
            </Button>
          </div>
        )}
      </Card>

      <Modal
        open={leaving}
        onClose={() => setLeaving(false)}
        title={`Leave ${org.name}?`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setLeaving(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={leaveBusy} onClick={leave}>
              Leave
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-2">You'll be moved to your personal space. Your past results stay with the organization.</p>
      </Modal>
    </div>
  );
}
