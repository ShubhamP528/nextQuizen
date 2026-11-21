import { useId } from "react";
import { cn } from "@/lib/format";

const control =
  "rounded-[var(--radius-control)] border border-line-strong bg-card px-3 text-[15px] text-ink placeholder:text-muted/70 " +
  "transition-colors focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand/15 disabled:bg-paper disabled:text-muted " +
  "aria-[invalid=true]:border-pen aria-[invalid=true]:focus:ring-pen/15";

/**
 * Label + control + hint/error, wired up for screen readers.
 * Usage: <Field label="Email" error={errors.email}>{(p) => <Input {...p} />}</Field>
 */
export function Field({ label, hint, error, children, className, optional }) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={id} className="flex items-baseline justify-between text-sm font-semibold text-ink">
          {label}
          {optional && <span className="text-xs font-normal text-muted">Optional</span>}
        </label>
      )}
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {error ? (
        <p id={`${id}-error`} className="text-[13px] font-medium text-pen">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...props }) {
  return <input className={cn(control, widthOf(className), "h-10", className)} {...props} />;
}

export function Textarea({ className, rows = 3, ...props }) {
  return <textarea rows={rows} className={cn(control, widthOf(className), "py-2 leading-relaxed resize-y", className)} {...props} />;
}

export function Select({ className, children, ...props }) {
  return (
    <select
      className={cn(
        control,
        widthOf(className),
        "h-10 appearance-none bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='%2366728f'%3E%3Cpath d='M5.5 7.5 10 12l4.5-4.5'/%3E%3C/svg%3E\")] bg-[length:18px] bg-[right_10px_center] bg-no-repeat pr-9",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

/** Accessible on/off switch backed by a checkbox. */
export function Switch({ checked, onChange, label, description, disabled }) {
  const id = useId();
  return (
    <label htmlFor={id} className={cn("flex items-start justify-between gap-4 py-1", disabled ? "opacity-60" : "cursor-pointer")}>
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {description && <span className="block text-[13px] text-muted">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          id={id}
          type="checkbox"
          role="switch"
          className="peer sr-only"
          checked={!!checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="h-6 w-10 rounded-full bg-line-strong transition-colors peer-checked:bg-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand" />
        <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
      </span>
    </label>
  );
}

/**
 * Controls fill their container unless the caller sets a width (e.g. "w-40").
 * Applying both made `w-full` win, which squashed fixed-width controls in table cells.
 */
function widthOf(className = "") {
  return /(^|\s)w-/.test(className) ? "" : "w-full";
}
