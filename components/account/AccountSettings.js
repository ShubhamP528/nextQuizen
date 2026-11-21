"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Badge, Button, Card, CardHeader, Field, Input } from "@/components/ui";
import Modal from "@/components/ui/Modal";
import { api } from "@/lib/client";
import { useToast } from "@/context/ToastContext";
import { roleLabel } from "@/lib/terminology";

export default function AccountSettings({ user, organizations, activeOrgId }) {
  return (
    <div className="grid max-w-5xl gap-6 lg:grid-cols-[1.3fr_1fr]">
      <div className="space-y-6">
        <ProfileCard user={user} />
        <PasswordCard />
      </div>
      <div className="space-y-6">
        <OrganizationsCard organizations={organizations} activeOrgId={activeOrgId} />
        <SessionsCard />
      </div>
    </div>
  );
}

function ProfileCard({ user }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/me", { method: "PATCH", body: { name } });
      toast.success("Profile saved");
      router.refresh();
    } catch (err) {
      setError(err.fields?.name || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card as="form" onSubmit={save}>
      <CardHeader title="Profile" />
      <div className="mb-5 flex items-center gap-4">
        <Avatar name={name || user.name} size={52} />
        <p className="text-sm text-muted">Your name appears on results, leaderboards and reports.</p>
      </div>
      <div className="space-y-5">
        <Field label="Full name" error={error}>
          {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" required />}
        </Field>
        <Field label="Email" hint="Your email is your sign-in and can't be changed here.">
          {(p) => <Input {...p} value={user.email} readOnly disabled />}
        </Field>
      </div>
      <Button type="submit" className="mt-5" loading={busy} disabled={!name.trim() || name.trim() === user.name}>
        Save profile
      </Button>
    </Card>
  );
}

function PasswordCard() {
  const toast = useToast();
  const empty = { currentPassword: "", newPassword: "", confirm: "" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirm) {
      setErrors({ confirm: "The two new passwords don't match" });
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      const res = await api("/api/me/password", {
        method: "POST",
        body: { currentPassword: form.currentPassword, newPassword: form.newPassword },
      });
      toast.success(res.message);
      setForm(empty);
    } catch (err) {
      setErrors(err.fields && Object.keys(err.fields).length ? err.fields : { currentPassword: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card as="form" onSubmit={save}>
      <CardHeader title="Password" description="Changing it signs you out on your other devices." />
      <div className="space-y-5">
        <Field label="Current password" error={errors.currentPassword}>
          {(p) => <Input {...p} type="password" value={form.currentPassword} onChange={set("currentPassword")} autoComplete="current-password" required />}
        </Field>
        <Field label="New password" error={errors.newPassword} hint="At least 8 characters.">
          {(p) => <Input {...p} type="password" value={form.newPassword} onChange={set("newPassword")} autoComplete="new-password" minLength={8} required />}
        </Field>
        <Field label="Confirm new password" error={errors.confirm}>
          {(p) => <Input {...p} type="password" value={form.confirm} onChange={set("confirm")} autoComplete="new-password" required />}
        </Field>
      </div>
      <Button type="submit" className="mt-5" loading={busy} disabled={!form.currentPassword || form.newPassword.length < 8 || !form.confirm}>
        Change password
      </Button>
    </Card>
  );
}

function OrganizationsCard({ organizations, activeOrgId }) {
  return (
    <Card>
      <CardHeader title="Organizations" action={<Button size="sm" variant="secondary" href="/onboarding">Create or join</Button>} />
      {organizations.length ? (
        <ul className="divide-y divide-line">
          {organizations.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block truncate font-medium">{o.name}</span>
                <span className="block text-[13px] text-muted">{roleLabel(o.role, o.type)}</span>
              </span>
              {o.id === activeOrgId && <Badge tone="brand">Current</Badge>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">You're not in any organization yet. Join your school, college or company with a code or an invite.</p>
      )}
    </Card>
  );
}

function SessionsCard() {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const signOutAll = async () => {
    setBusy(true);
    try {
      await api("/api/me/sessions", { method: "DELETE" });
      router.push("/login");
      router.refresh();
    } catch (e) {
      toast.error(e.message);
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader title="Sessions" description="Lost a phone or used a shared computer? Sign out everywhere, including here." />
      <Button variant="danger-ghost" className="-ml-3" onClick={() => setOpen(true)}>
        Sign out of all devices
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Sign out of all devices?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={busy} onClick={signOutAll}>
              Sign out everywhere
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-2">Every browser and device signed in to your account, including this one, will need to sign in again.</p>
      </Modal>
    </Card>
  );
}
