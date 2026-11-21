"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/format";

/**
 * Underlined tab row. Items: [{ label, href, count? }] for link tabs,
 * or [{ label, value }] with `value`/`onChange` for local state tabs.
 */
export default function Tabs({ items, value, onChange, className }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const current = pathname + (search.toString() ? `?${search}` : "");

  return (
    <div role="tablist" className={cn("flex gap-1 overflow-x-auto border-b border-line", className)}>
      {items.map((item) => {
        const active = item.href ? current === item.href || (item.match && item.match(pathname, search)) : value === item.value;
        const cls = cn(
          "-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors",
          active ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
        );
        const count = item.count !== undefined && (
          <span className={cn("rounded-full px-1.5 text-xs tabular", active ? "bg-ink text-white" : "bg-line text-ink-2")}>{item.count}</span>
        );
        return item.href ? (
          <Link key={item.href} href={item.href} role="tab" aria-selected={active} className={cls}>
            {item.label}
            {count}
          </Link>
        ) : (
          <button key={item.value} type="button" role="tab" aria-selected={active} className={cls} onClick={() => onChange(item.value)}>
            {item.label}
            {count}
          </button>
        );
      })}
    </div>
  );
}
