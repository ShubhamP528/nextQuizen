import Link from "next/link";
import { Button, Logo } from "@/components/ui";
import { readSessionCookie } from "@/lib/session";

export default async function MarketingLayout({ children }) {
  // Signature check only, no database query: this layout wraps every public page
  const ctx = await readSessionCookie().catch(() => null);

  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
            <Link href="/explore" className="rounded-md px-3 py-2 text-sm font-semibold text-ink-2 hover:text-ink">
              Explore
            </Link>
            {ctx ? (
              <Button href="/dashboard" size="sm">Go to dashboard</Button>
            ) : (
              <>
                <Link href="/login" className="rounded-md px-3 py-2 text-sm font-semibold text-ink-2 hover:text-ink">
                  Sign in
                </Link>
                <Button href="/register" size="sm">Get started</Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">{children}</main>

      <footer className="border-t border-line bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:px-6">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-3 text-sm text-muted">
              Online tests for schools, colleges and companies. Timed, graded on the server, and easy to review.
            </p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-12 gap-y-2 text-sm">
            <Link href="/for/schools" className="text-ink-2 hover:text-ink">For schools</Link>
            <Link href="/explore" className="text-ink-2 hover:text-ink">Public library</Link>
            <Link href="/for/colleges" className="text-ink-2 hover:text-ink">For colleges</Link>
            <Link href="/register" className="text-ink-2 hover:text-ink">Create an account</Link>
            <Link href="/for/companies" className="text-ink-2 hover:text-ink">For companies</Link>
            <Link href="/login" className="text-ink-2 hover:text-ink">Sign in</Link>
          </nav>
        </div>
        <div className="border-t border-line">
          <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-muted sm:px-6">
            © {new Date().getFullYear()} Quizen
          </p>
        </div>
      </footer>
    </div>
  );
}
