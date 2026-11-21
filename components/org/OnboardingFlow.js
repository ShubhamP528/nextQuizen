"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, Field, Input } from "@/components/ui";
import { api } from "@/lib/client";
import { useToast } from "@/context/ToastContext";
import { ORG_TYPES, roleLabel } from "@/lib/terminology";
import { cn } from "@/lib/format";

export default function OnboardingFlow({ organizations, activeOrgId, initialCode }) {
  const router = useRouter();
  const toast = useToast();

  const go = () => {
    router.push("/dashboard");
    router.refresh();
  };

  const switchTo = async (orgId) => {
    try {
      await api("/api/orgs/switch", { method: "POST", body: { orgId } });
      go();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div className="space-y-6">
      {organizations.length > 0 && (
        <Card pad={false}>
          <ul className="divide-y divide-line">
            {organizations.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 sm:px-6">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-ink font-display font-bold text-white">
                  {o.name[0]?.toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{o.name}</span>
                  <span className="block text-sm text-muted">{roleLabel(o.role, o.type)}</span>
                </span>
                {activeOrgId === o.id ? (
                  <Badge tone="brand">Current</Badge>
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => switchTo(o.id)}>
                    Switch
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <CreateOrg onDone={go} />
        <div className="space-y-6">
          <JoinOrg onDone={go} initialCode={initialCode} />
          <Card>
            <h2 className="text-lg font-semibold">Work on your own</h2>
            <p className="mt-1 text-sm text-ink-2">
              Build quizzes, share them by link and practise with the public library. You can join an organization later.
            </p>
            <Button variant="ghost" className="mt-3 -ml-3" onClick={() => (activeOrgId ? switchTo(null) : go())}>
              Continue in my personal space
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}

function CreateOrg({ onDone }) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [type, setType] = useState("school");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await api("/api/orgs", { method: "POST", body: { name, type } });
      toast.success(`${name.trim()} is ready`);
      onDone();
    } catch (err) {
      setErrors(err.fields || {});
      if (!err.fields?.name) toast.error(err.message);
      setBusy(false);
    }
  };

  return (
    <Card as="form" onSubmit={submit}>
      <h2 className="text-lg font-semibold">Set up my organization</h2>
      <p className="mt-1 text-sm text-ink-2">You become the owner and can invite staff and learners straight away.</p>

      <fieldset className="mt-5">
        <legend className="mb-2 text-sm font-semibold">What kind of organization is it?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {ORG_TYPES.map((t) => (
            <label
              key={t.value}
              className={cn(
                "flex cursor-pointer gap-3 rounded-[var(--radius-control)] border p-3 transition-colors",
                type === t.value ? "border-ink bg-paper" : "border-line-strong hover:border-ink-2"
              )}
            >
              <input
                type="radio"
                name="org-type"
                value={t.value}
                checked={type === t.value}
                onChange={() => setType(t.value)}
                className="mt-1 size-4 accent-[var(--color-ink)]"
              />
              <span>
                <span className="block text-sm font-semibold">{t.label}</span>
                <span className="block text-[13px] text-muted">{t.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label="Name" error={errors.name} className="mt-5">
        {(p) => (
          <Input {...p} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Greenfield Public School" maxLength={120} required />
        )}
      </Field>

      <Button type="submit" className="mt-5" loading={busy} disabled={name.trim().length < 2}>
        Create organization
      </Button>
    </Card>
  );
}

function JoinOrg({ onDone, initialCode }) {
  const toast = useToast();
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { organization } = await api("/api/orgs/join", { method: "POST", body: { code } });
      toast.success(`You joined ${organization.name}`);
      onDone();
    } catch (err) {
      setError(err.fields?.code || err.message);
      setBusy(false);
    }
  };

  return (
    <Card as="form" onSubmit={submit}>
      <h2 className="text-lg font-semibold">Join with a code</h2>
      <p className="mt-1 text-sm text-ink-2">Your teacher, faculty or HR team can give you an 8-character code.</p>
      <Field label="Join code" error={error} className="mt-4">
        {(p) => (
          <Input
            {...p}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            placeholder="ABCD2345"
            maxLength={16}
            autoComplete="off"
            className="font-display text-lg tracking-[0.2em] tabular"
          />
        )}
      </Field>
      <Button type="submit" variant="secondary" className="mt-4" loading={busy} disabled={code.length < 4}>
        Join
      </Button>
    </Card>
  );
}
