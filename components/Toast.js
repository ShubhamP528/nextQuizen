"use client";

import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/format";

const TONE = {
  success: { bar: "bg-pass", icon: "M5 12.5l4.5 4.5L19 7.5", label: "Success" },
  error: { bar: "bg-pen", icon: "M12 8v5m0 3.5v.5M12 3l9.5 17h-19L12 3z", label: "Error" },
  warning: { bar: "bg-warn", icon: "M12 8v5m0 3.5v.5M12 3l9.5 17h-19L12 3z", label: "Warning" },
  info: { bar: "bg-brand", icon: "M12 11v6m0-9.5V8M12 21a9 9 0 110-18 9 9 0 010 18z", label: "Notice" },
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5">
      {toasts.map((t) => {
        const tone = TONE[t.type] || TONE.info;
        return (
          <div
            key={t.id}
            role={t.type === "error" ? "alert" : "status"}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-[var(--radius-panel)] bg-ink py-3 pl-0 pr-3 text-sm text-white shadow-[var(--shadow-lift)] motion-safe:animate-[fill-bubble_180ms_ease-out]"
          >
            <span className={cn("w-1 self-stretch", tone.bar)} aria-hidden />
            <svg viewBox="0 0 24 24" className="mt-0.5 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-label={tone.label}>
              <path d={tone.icon} />
            </svg>
            <p className="flex-1 leading-snug">{t.message}</p>
            <button onClick={() => removeToast(t.id)} className="-mr-1 rounded p-1 text-white/60 hover:text-white" aria-label="Dismiss">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        );
      })}
    </div>
  );
}
