import { redirect } from "next/navigation";
import AppShell from "@/components/shell/AppShell";
import { getContext } from "@/lib/context";
import { buildNav } from "@/lib/nav";
import { listMyOrganizations } from "@/lib/services/orgs";

export const dynamic = "force-dynamic";

// Signed-in pages are private: keep every one of them out of search results
export const metadata = { robots: { index: false, follow: false } };

export default async function AppLayout({ children }) {
  const ctx = await getContext();
  // Middleware only checks the token signature; this also catches revoked sessions
  if (!ctx) redirect("/api/auth/session-expired");

  const organizations = await listMyOrganizations(ctx.user.id);

  return (
    <AppShell ctx={ctx} nav={buildNav(ctx)} organizations={organizations}>
      {children}
    </AppShell>
  );
}
