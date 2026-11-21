import Link from "next/link";
import { Logo } from "@/components/ui";
import Icon from "@/components/shell/icons";
import { getContext } from "@/lib/context";

/** Focus layout for taking a quiz: no sidebar, nothing to wander off to. */
export default async function TakeLayout({ children }) {
  const ctx = await getContext();
  const exitHref = ctx ? "/dashboard" : "/explore";

  return (
    <div className="min-h-dvh bg-paper">
      <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo href={exitHref} />
          <Link
            href={exitHref}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-control)] px-3 py-1.5 text-sm font-semibold text-ink-2 hover:bg-ink/5 hover:text-ink"
          >
            <Icon name="close" className="size-4" />
            Exit
          </Link>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
