"use client";

import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/format";

/**
 * Accessible modal built on the native <dialog> element
 * (focus trapping, Esc to close and inert background for free).
 */
export default function Modal({ open, onClose, title, description, children, footer, size = "md" }) {
  const ref = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      // Gives the dialog its accessible name and description for screen readers
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose?.()}
      className={cn(
        "m-auto w-[calc(100%-2rem)] rounded-[var(--radius-panel)] border border-line bg-card p-0 text-ink shadow-[var(--shadow-lift)] backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]",
        { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl" }[size]
      )}
    >
      {open && (
        <div className="flex max-h-[85dvh] flex-col">
          <div className="border-b border-line px-5 py-4 sm:px-6">
            <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
            {description && <p id={descId} className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
          {footer && <div className="flex justify-end gap-2 border-t border-line bg-paper/60 px-5 py-3 sm:px-6">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
