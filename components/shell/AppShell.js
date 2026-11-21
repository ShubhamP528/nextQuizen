"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar, Logo } from "@/components/ui";
import Icon from "./icons";
import { api } from "@/lib/client";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/format";
import { roleLabel } from "@/lib/terminology";

/**
 * Sidebar layout for signed-in pages. `ctx` comes from the server
 * (user, org, role, terms, nav) so nothing here decides permissions.
 */
export default function AppShell({ ctx, nav, organizations, children }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const sidebar = (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="flex h-16 items-center px-5">
        <Logo href="/dashboard" inverted />
      </div>

      <OrgSwitcher ctx={ctx} organizations={organizations} />

      <nav className="mt-2 flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Main">
        {nav.map((item) =>
          item.section ? (
            <p key={item.section} className="px-3 pt-5 pb-1.5 text-xs font-semibold text-white/45">
              {item.section}
            </p>
          ) : (
            <NavLink key={item.href} item={item} active={pathname === item.href || pathname.startsWith(item.href + "/")} />
          )
        )}
      </nav>

      <UserMenu ctx={ctx} />
    </div>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh lg:block">{sidebar}</aside>

      {/* Mobile top bar + drawer */}
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-card px-4 lg:hidden">
        <Logo href="/dashboard" />
        <button onClick={() => setOpen(true)} className="rounded-md p-2 text-ink" aria-label="Open menu" aria-expanded={open}>
          <Icon name="menu" />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} aria-label="Close menu" />
          <div className="absolute inset-y-0 left-0 w-[min(300px,85vw)] shadow-xl">
            {sidebar}
            <button onClick={() => setOpen(false)} className="absolute top-4 right-3 rounded-md p-2 text-white/70 hover:text-white" aria-label="Close menu">
              <Icon name="close" />
            </button>
          </div>
        </div>
      )}

      <main id="main" className="min-w-0 px-4 py-6 sm:px-8 sm:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}

function NavLink({ item, active }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex items-center gap-3 rounded-md px-3 py-2 text-[14px] font-medium transition-colors",
        active ? "bg-white text-ink" : "text-white/75 hover:bg-white/8 hover:text-white"
      )}
    >
      <Icon name={item.icon} className={cn("size-[18px]", active ? "text-brand" : "text-white/55 group-hover:text-white/80")} />
      <span className="flex-1">{item.label}</span>
      <PendingDot />
    </Link>
  );
}

/** Shows on the clicked link while its page loads, so a slow network never feels like a dead click. */
function PendingDot() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={cn(
        "size-1.5 rounded-full bg-mark transition-opacity duration-150",
        pending ? "animate-pulse opacity-100" : "opacity-0"
      )}
    />
  );
}

function useClickAway(open, setOpen) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);
  return ref;
}

function OrgSwitcher({ ctx, organizations }) {
  const [open, setOpen] = useState(false);
  const ref = useClickAway(open, setOpen);
  const router = useRouter();
  const toast = useToast();

  const switchTo = async (orgId) => {
    setOpen(false);
    try {
      await api("/api/orgs/switch", { method: "POST", body: { orgId } });
      router.push("/dashboard");
      router.refresh();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div ref={ref} className="relative px-3">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex w-full items-center gap-3 rounded-md border border-white/12 bg-white/5 px-3 py-2.5 text-left hover:bg-white/10"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-mark font-display text-sm font-bold text-ink">
          {(ctx.org?.name || ctx.user.name)[0]?.toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{ctx.org?.name || "Personal space"}</span>
          <span className="block truncate text-xs text-white/55">
            {ctx.org ? roleLabel(ctx.role, ctx.org.type) : "Just you"}
          </span>
        </span>
        <Icon name="chevron" className="size-4 text-white/60" />
      </button>

      {open && (
        <div role="menu" className="absolute inset-x-3 top-full z-20 mt-1.5 overflow-hidden rounded-md border border-line bg-card py-1 text-ink shadow-[var(--shadow-lift)]">
          {organizations.map((o) => (
            <button key={o.id} role="menuitem" onClick={() => switchTo(o.id)} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-paper">
              <span className="min-w-0">
                <span className="block truncate font-medium">{o.name}</span>
                <span className="block text-xs text-muted">{roleLabel(o.role, o.type)}</span>
              </span>
              {ctx.org?.id === o.id && <Icon name="check" className="size-4 text-brand" />}
            </button>
          ))}
          <button role="menuitem" onClick={() => switchTo(null)} className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-paper">
            <span className="font-medium">Personal space</span>
            {!ctx.org && <Icon name="check" className="size-4 text-brand" />}
          </button>
          <div className="my-1 border-t border-line" />
          <Link role="menuitem" href="/onboarding" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-brand hover:bg-paper">
            <Icon name="plus" className="size-4" /> Create or join an organization
          </Link>
        </div>
      )}
    </div>
  );
}

function UserMenu({ ctx }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const signOut = async () => {
    setBusy(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  };

  return (
    <div className="flex items-center gap-3 border-t border-white/10 px-4 py-4">
      <Avatar name={ctx.user.name} size={34} />
      <Link href="/account" className="min-w-0 flex-1 hover:underline">
        <span className="block truncate text-sm font-semibold">{ctx.user.name}</span>
        <span className="block truncate text-xs text-white/55">{ctx.user.email}</span>
      </Link>
      <button onClick={signOut} disabled={busy} className="rounded-md p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Sign out" title="Sign out">
        <Icon name="logout" className="size-[18px]" />
      </button>
    </div>
  );
}
