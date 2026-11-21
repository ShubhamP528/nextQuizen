import Link from "next/link";
import { cn } from "@/lib/format";
import Spinner from "./Spinner";

const VARIANTS = {
  primary:
    "bg-brand text-white hover:bg-brand-strong active:bg-brand-strong shadow-[inset_0_-2px_0_rgb(0_0_0/0.18)]",
  secondary:
    "bg-card text-ink border border-line-strong hover:border-ink-2 hover:bg-paper",
  ghost: "text-ink-2 hover:bg-ink/5 hover:text-ink",
  danger: "bg-pen text-white hover:bg-[#a92a3d] shadow-[inset_0_-2px_0_rgb(0_0_0/0.18)]",
  "danger-ghost": "text-pen hover:bg-pen-soft",
  ink: "bg-ink text-white hover:bg-ink-2",
};

const SIZES = {
  sm: "h-8 px-3 text-[13px] gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-base gap-2.5",
  icon: "h-9 w-9 justify-center",
};

/**
 * One button for the whole app. Pass `href` to render a link that looks like a button.
 */
export default function Button({
  variant = "primary",
  size = "md",
  href,
  loading = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}) {
  const classes = cn(
    "inline-flex items-center justify-center whitespace-nowrap rounded-[var(--radius-control)] font-semibold transition-colors duration-150 select-none",
    "disabled:opacity-50 disabled:pointer-events-none aria-disabled:opacity-50 aria-disabled:pointer-events-none",
    VARIANTS[variant],
    SIZES[size],
    className
  );

  if (href) {
    return (
      <Link href={href} className={classes} aria-disabled={disabled || undefined} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}
