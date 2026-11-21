import Link from "next/link";
import { cn } from "@/lib/format";

/** Wordmark: a pencil-filled answer bubble next to the name. */
export default function Logo({ href = "/", inverted = false, className }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 font-display text-xl font-bold tracking-tight", inverted ? "text-white" : "text-ink", className)}>
      <svg viewBox="0 0 28 28" className="size-7" aria-hidden>
        <circle cx="14" cy="14" r="12" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="14" cy="14" r="7.5" fill={inverted ? "#ffe45c" : "#2346d8"} />
      </svg>
      Quizen
    </Link>
  );
}
