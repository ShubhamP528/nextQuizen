import { cn, initials } from "@/lib/format";

/** A white panel. Use `pad={false}` for tables that run edge to edge. */
export function Card({ className, pad = true, as: Tag = "section", children, ...props }) {
  return (
    <Tag className={cn("rounded-[var(--radius-panel)] border border-line bg-card", pad && "p-5 sm:p-6", className)} {...props}>
      {children}
    </Tag>
  );
}

export function CardHeader({ title, description, action, className }) {
  return (
    <div className={cn("mb-4 flex flex-wrap items-start justify-between gap-3", className)}>
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

const TONES = {
  neutral: "bg-paper text-ink-2 border-line",
  brand: "bg-brand-soft text-brand-strong border-brand/20",
  pass: "bg-pass-soft text-pass border-pass/20",
  fail: "bg-pen-soft text-pen border-pen/20",
  warn: "bg-warn-soft text-warn border-warn/25",
  ink: "bg-ink text-white border-ink",
};

export function Badge({ tone = "neutral", className, children }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold", TONES[tone], className)}>
      {children}
    </span>
  );
}

export function PageHeader({ title, description, actions, back }) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back}
        <h1 className="text-[28px] font-bold sm:text-[32px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function StatTile({ label, value, detail, tone }) {
  return (
    <div className="rounded-[var(--radius-panel)] border border-line bg-card p-4 sm:p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className={cn("mt-1 font-display text-3xl font-semibold tabular", tone === "pass" && "text-pass", tone === "fail" && "text-pen")}>
        {value}
      </p>
      {detail && <p className="mt-1 text-[13px] text-muted">{detail}</p>}
    </div>
  );
}

export function EmptyState({ title, children, action, className }) {
  return (
    <div className={cn("ruled rounded-[var(--radius-panel)] border border-dashed border-line-strong bg-card px-6 py-12 text-center", className)}>
      <h3 className="text-lg font-semibold">{title}</h3>
      {children && <div className="mx-auto mt-1.5 max-w-md text-sm text-ink-2">{children}</div>}
      {action && <div className="mt-5 flex justify-center gap-2">{action}</div>}
    </div>
  );
}

const AVATAR_COLORS = ["#2346d8", "#0f7d56", "#a86a10", "#c9354a", "#6d3fc4", "#0c7a8a", "#3a4767"];

export function Avatar({ name, size = 32 }) {
  const hash = [...(name || "")].reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.38, background: AVATAR_COLORS[hash % AVATAR_COLORS.length] }}
    >
      {initials(name)}
    </span>
  );
}

/** Pass/fail chip. */
export function ResultBadge({ passed }) {
  if (passed === null || passed === undefined) return null;
  return <Badge tone={passed ? "pass" : "fail"}>{passed ? "Passed" : "Not passed"}</Badge>;
}

/** Thin horizontal meter, e.g. a score or completion rate. */
export function Meter({ value, tone = "brand", className, label }) {
  const v = Math.max(0, Math.min(100, value || 0));
  const color = { brand: "bg-brand", pass: "bg-pass", fail: "bg-pen", warn: "bg-warn", ink: "bg-ink" }[tone];
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-line", className)} role="meter" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={cn("h-full rounded-full", color)} style={{ width: `${v}%` }} />
    </div>
  );
}

export const tableClasses = {
  // `relative` keeps absolutely positioned children (e.g. screen-reader labels) inside the
  // scroll box; without it they escape it and widen the whole page on phones
  wrap: "relative overflow-x-auto",
  table: "w-full min-w-[640px] text-left text-sm",
  th: "border-b border-line px-4 py-2.5 text-[13px] font-semibold text-muted",
  td: "border-b border-line/70 px-4 py-3 align-middle",
  row: "hover:bg-paper/70",
};
