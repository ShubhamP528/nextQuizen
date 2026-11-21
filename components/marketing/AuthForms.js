"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, Field, Input } from "@/components/ui";
import { api, safeNext } from "@/lib/client";
import { useToast } from "@/context/ToastContext";

/** Shared form state: values, per-field errors, a top-level error and a busy flag. */
function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const bind = (name) => ({
    name,
    value: values[name],
    onChange: (e) => {
      setValues((v) => ({ ...v, [name]: e.target.value }));
      if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
    },
  });

  const run = async (fn) => {
    setBusy(true);
    setFormError("");
    setErrors({});
    try {
      await fn();
    } catch (e) {
      setErrors(e.fields || {});
      setFormError(e.message);
      setBusy(false);
    }
  };

  return { values, errors, formError, busy, bind, run, setBusy };
}

function FormError({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-[var(--radius-control)] border border-pen/25 bg-pen-soft px-3 py-2 text-sm font-medium text-pen">
      {message}
    </p>
  );
}

export function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = safeNext(sp.get("next"));
  const f = useForm({ email: "", password: "" });

  const onSubmit = (e) => {
    e.preventDefault();
    f.run(async () => {
      await api("/api/auth/login", { method: "POST", body: f.values });
      router.replace(next);
      router.refresh();
    });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={f.formError} />
      <Field label="Email" error={f.errors.email}>
        {(p) => <Input {...p} {...f.bind("email")} type="email" autoComplete="email" required autoFocus />}
      </Field>
      <Field label="Password" error={f.errors.password}>
        {(p) => <Input {...p} {...f.bind("password")} type="password" autoComplete="current-password" required />}
      </Field>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm font-semibold text-brand hover:underline">
          Forgot your password?
        </Link>
      </div>
      <Button type="submit" size="lg" className="w-full" loading={f.busy}>
        Sign in
      </Button>
      <p className="text-center text-sm text-ink-2">
        New here?{" "}
        <Link href={`/register${sp.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-brand hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const toast = useToast();
  const sp = useSearchParams();
  const inviteToken = sp.get("invite") || undefined;
  const joinCode = sp.get("code") || undefined;
  const next = sp.get("next");
  const f = useForm({ name: "", email: "", password: "" });

  const onSubmit = (e) => {
    e.preventDefault();
    f.run(async () => {
      const data = await api("/api/auth/register", {
        method: "POST",
        body: { ...f.values, inviteToken, joinCode },
      });
      const joined = (inviteToken || joinCode) && !data.joinError;
      if (data.joinError) toast.error(`Your account is ready, but we couldn't add you to the organization: ${data.joinError}`);
      router.replace(joined ? "/dashboard" : next ? safeNext(next) : "/onboarding");
      router.refresh();
    });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {(inviteToken || joinCode) && (
        <p className="rounded-[var(--radius-control)] border border-brand/20 bg-brand-soft px-3 py-2 text-sm text-brand-strong">
          {inviteToken
            ? "Create your account with the email the invite was sent to, and you'll join automatically."
            : `You'll join the organization with code ${joinCode.toUpperCase()} once your account is ready.`}
        </p>
      )}
      <FormError message={f.formError} />
      <Field label="Full name" error={f.errors.name}>
        {(p) => <Input {...p} {...f.bind("name")} autoComplete="name" required autoFocus />}
      </Field>
      <Field label="Email" error={f.errors.email} hint="Use your school or work email if you have one.">
        {(p) => <Input {...p} {...f.bind("email")} type="email" autoComplete="email" required />}
      </Field>
      <Field label="Password" error={f.errors.password} hint="At least 8 characters.">
        {(p) => <Input {...p} {...f.bind("password")} type="password" autoComplete="new-password" minLength={8} required />}
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={f.busy}>
        Create account
      </Button>
      <p className="text-center text-sm text-ink-2">
        Already have an account?{" "}
        <Link href={`/login${next ? `?next=${encodeURIComponent(safeNext(next))}` : ""}`} className="font-semibold text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const f = useForm({ email: "" });
  const [sent, setSent] = useState("");

  const onSubmit = (e) => {
    e.preventDefault();
    f.run(async () => {
      const data = await api("/api/auth/forgot-password", { method: "POST", body: f.values });
      setSent(data.message);
      f.setBusy(false);
    });
  };

  if (sent) {
    return (
      <div className="space-y-4">
        <p role="status" className="rounded-[var(--radius-control)] border border-pass/25 bg-pass-soft px-3 py-3 text-sm text-pass">
          {sent}
        </p>
        <p className="text-sm text-ink-2">The link works for one hour. Check your spam folder if it hasn&apos;t arrived in a few minutes.</p>
        <Button href="/login" variant="secondary" className="w-full">Back to sign in</Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={f.formError} />
      <Field label="Email" error={f.errors.email}>
        {(p) => <Input {...p} {...f.bind("email")} type="email" autoComplete="email" required autoFocus />}
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={f.busy}>
        Send reset link
      </Button>
      <p className="text-center text-sm">
        <Link href="/login" className="font-semibold text-brand hover:underline">Back to sign in</Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const sp = useSearchParams();
  const token = sp.get("token") || "";
  const f = useForm({ password: "", confirm: "" });
  const [done, setDone] = useState(false);
  const [mismatch, setMismatch] = useState("");

  if (!/^[a-f0-9]{64}$/.test(token)) {
    return (
      <div className="space-y-4">
        <FormError message="This reset link is incomplete or broken. Request a new one." />
        <Button href="/forgot-password" className="w-full">Request a new link</Button>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-4">
        <p role="status" className="rounded-[var(--radius-control)] border border-pass/25 bg-pass-soft px-3 py-3 text-sm text-pass">
          Password updated. You&apos;ve been signed out on every device, so sign in again with your new password.
        </p>
        <Button href="/login" className="w-full">Sign in</Button>
      </div>
    );
  }

  const onSubmit = (e) => {
    e.preventDefault();
    if (f.values.password !== f.values.confirm) {
      setMismatch("The two passwords don't match");
      return;
    }
    setMismatch("");
    f.run(async () => {
      await api("/api/auth/reset-password", { method: "POST", body: { token, password: f.values.password } });
      setDone(true);
    });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={f.formError} />
      <Field label="New password" error={f.errors.password} hint="At least 8 characters.">
        {(p) => <Input {...p} {...f.bind("password")} type="password" autoComplete="new-password" required autoFocus />}
      </Field>
      <Field label="Type it again" error={mismatch}>
        {(p) => <Input {...p} {...f.bind("confirm")} type="password" autoComplete="new-password" required />}
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={f.busy}>
        Save new password
      </Button>
      {f.formError && (
        <p className="text-center text-sm">
          <Link href="/forgot-password" className="font-semibold text-brand hover:underline">Request a new link</Link>
        </p>
      )}
    </form>
  );
}

/** Button that POSTs to an endpoint and then goes to the dashboard (invite accept, join by code). */
export function JoinButton({ endpoint, body, label }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const onClick = async () => {
    setBusy(true);
    try {
      await api(endpoint, { method: "POST", body });
      router.push("/dashboard");
      router.refresh();
    } catch (e) {
      toast.error(e.message);
      setBusy(false);
    }
  };

  return (
    <Button size="lg" className="w-full" loading={busy} onClick={onClick}>
      {label}
    </Button>
  );
}
