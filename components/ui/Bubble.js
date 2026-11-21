import { cn } from "@/lib/format";

/**
 * The answer-sheet bubble — the product's signature element.
 * state: "empty" | "filled" | "correct" | "wrong" | "missed"
 */
export default function Bubble({ letter, state = "empty", size = "md", className }) {
  const dims = { sm: "size-6 text-[11px]", md: "size-8 text-[13px]", lg: "size-10 text-sm" }[size];
  const styles = {
    empty: "border-ink-2/50 text-ink-2 bg-card",
    filled: "border-ink bg-ink text-white",
    correct: "border-pass bg-pass text-white",
    wrong: "border-pen bg-pen text-white",
    missed: "border-pass border-dashed text-pass bg-pass-soft",
  }[state];
  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full border-[1.5px] font-display font-semibold transition-colors",
        dims,
        styles,
        className
      )}
    >
      <span className={cn(state === "filled" && "animate-fill")}>{letter}</span>
    </span>
  );
}

export const letterFor = (i) => String.fromCharCode(65 + i);
