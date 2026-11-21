import { Badge } from "@/components/ui";

/** Marks an attempt where the person left the test page (tab, app or window switch). */
export default function FlagBadge({ tabSwitches, penalty = 0, compact = false }) {
  if (!tabSwitches) return null;
  const times = `${tabSwitches} ${tabSwitches === 1 ? "time" : "times"}`;
  const label = compact ? `Left ${tabSwitches}×` : `Left the test ${times}`;
  return (
    <Badge tone="fail">
      <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M5 21V4m0 0h11l-2 4 2 4H5" />
      </svg>
      <span title={penalty ? `${penalty}% deducted` : `Left the test ${times}`}>
        {label}
        {penalty ? `, −${penalty}%` : ""}
      </span>
    </Badge>
  );
}
