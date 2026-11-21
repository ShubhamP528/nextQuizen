import connectDB from "@/lib/db";
import { getContext } from "@/lib/context";
import { previewInvite } from "@/lib/services/orgs";
import { roleLabel, termsFor } from "@/lib/terminology";
import { Button } from "@/components/ui";
import { JoinButton } from "@/components/marketing/AuthForms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Accept invite", robots: { index: false } };

export default async function InvitePage({ params }) {
  const { token } = await params;
  await connectDB();
  const [invite, ctx] = await Promise.all([previewInvite(token), getContext()]);

  if (!invite || invite.accepted || invite.expired) {
    const title = !invite ? "This invite link doesn't work" : invite.accepted ? "This invite has already been used" : "This invite has expired";
    return (
      <>
        <h1 className="text-[30px] font-bold">{title}</h1>
        <p className="mt-2 mb-7 text-ink-2">
          {invite?.accepted
            ? "If it was you, sign in to find the organization in your workspace list."
            : "Ask the person who invited you to send a new one. Invites last 14 days."}
        </p>
        <Button href={ctx ? "/dashboard" : "/login"} variant="secondary" className="w-full">
          {ctx ? "Go to dashboard" : "Sign in"}
        </Button>
      </>
    );
  }

  const role = roleLabel(invite.role, invite.orgType).toLowerCase();
  const orgNoun = termsFor(invite.orgType).orgNoun.toLowerCase();
  const self = `/invite/${token}`;

  return (
    <>
      <p className="text-sm text-muted">You&apos;ve been invited to join</p>
      <h1 className="mt-1 text-[30px] font-bold">{invite.orgName}</h1>
      <p className="mt-2 mb-7 text-ink-2">
        You&apos;ll join this {orgNoun} as {/^[aeiou]/.test(role) ? "an" : "a"} {role}. The invite was sent to{" "}
        <strong className="font-semibold text-ink">{invite.email}</strong>.
      </p>

      {ctx ? (
        ctx.user.email === invite.email ? (
          <JoinButton endpoint="/api/invites/accept" body={{ token }} label={`Join ${invite.orgName}`} />
        ) : (
          <div className="space-y-4">
            <p className="rounded-[var(--radius-control)] border border-warn/25 bg-warn-soft px-3 py-2 text-sm text-warn">
              You&apos;re signed in as {ctx.user.email}. Sign out, then sign in or create an account with {invite.email} to accept.
            </p>
            <Button href="/dashboard" variant="secondary" className="w-full">Go to dashboard</Button>
          </div>
        )
      ) : (
        <div className="space-y-3">
          <Button href={`/register?invite=${token}`} size="lg" className="w-full">Create account and join</Button>
          <Button href={`/login?next=${encodeURIComponent(self)}`} size="lg" variant="secondary" className="w-full">
            I already have an account
          </Button>
        </div>
      )}
    </>
  );
}
