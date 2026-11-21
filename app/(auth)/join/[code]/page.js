import connectDB from "@/lib/db";
import { getContext } from "@/lib/context";
import Organization from "@/models/Organization";
import { termsFor } from "@/lib/terminology";
import { Button } from "@/components/ui";
import { JoinButton } from "@/components/marketing/AuthForms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Join an organization", robots: { index: false } };

export default async function JoinPage({ params }) {
  const { code: raw } = await params;
  const code = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16);
  await connectDB();
  const [org, ctx] = await Promise.all([
    code ? Organization.findOne({ joinCode: code, joinEnabled: true }).select("name type").lean() : null,
    getContext(),
  ]);

  if (!org) {
    return (
      <>
        <h1 className="text-[30px] font-bold">That join code doesn&apos;t work</h1>
        <p className="mt-2 mb-7 text-ink-2">
          The code <strong className="font-semibold text-ink">{code || "(empty)"}</strong> doesn&apos;t match an organization
          that&apos;s accepting new members. Check it with whoever shared it.
        </p>
        <Button href={ctx ? "/onboarding" : "/register"} variant="secondary" className="w-full">
          {ctx ? "Enter a different code" : "Create an account"}
        </Button>
      </>
    );
  }

  const t = termsFor(org.type);
  const self = `/join/${code}`;

  return (
    <>
      <p className="text-sm text-muted">Join code {code}</p>
      <h1 className="mt-1 text-[30px] font-bold">Join {org.name}</h1>
      <p className="mt-2 mb-7 text-ink-2">
        You&apos;ll join as a {t.member.toLowerCase()} and see the {t.assessments.toLowerCase()} assigned to you.
      </p>
      {ctx ? (
        <JoinButton endpoint="/api/orgs/join" body={{ code }} label={`Join ${org.name}`} />
      ) : (
        <div className="space-y-3">
          <Button href={`/register?code=${code}`} size="lg" className="w-full">Create account and join</Button>
          <Button href={`/login?next=${encodeURIComponent(self)}`} size="lg" variant="secondary" className="w-full">
            I already have an account
          </Button>
        </div>
      )}
    </>
  );
}
