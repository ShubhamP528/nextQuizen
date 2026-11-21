/**
 * Score distribution in 10 bands with a pass-mark marker.
 * Bands that fall below the pass mark are drawn in red-pen; the rest in exam blue.
 * Plain server-rendered SVG; <title> elements give hover tooltips.
 */
export default function DistributionChart({ bands, passingScore }) {
  const max = Math.max(1, ...bands.map((b) => b.count));
  const total = bands.reduce((s, b) => s + b.count, 0);
  // Wide viewBox so text renders near its real size on a full-width card
  const W = 900;
  const H = 200;
  // Reserved strip above the bars for the pass-mark label, so it never collides with count labels
  const top = 40;
  const gap = 6;
  const bw = (W - gap * (bands.length - 1)) / bands.length;
  const passX = (Math.min(100, Math.max(0, passingScore)) / 100) * W;

  return (
    <figure>
      <svg
        viewBox={`0 0 ${W} ${H + 24}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Score distribution of ${total} people. Pass mark ${passingScore}%.`}
      >
        <line x1="0" x2={W} y1={H} y2={H} stroke="var(--color-line-strong)" />
        {bands.map((b, i) => {
          const h = b.count ? Math.max(4, (b.count / max) * (H - top - 6)) : 0;
          const x = i * (bw + gap);
          const below = b.to < passingScore;
          return (
            <g key={b.from}>
              <title>{`${b.from}–${b.to}%: ${b.count} ${b.count === 1 ? "person" : "people"}`}</title>
              <rect x={x} y={0} width={bw} height={H} fill="transparent" />
              {h > 0 && <rect x={x} y={H - h} width={bw} height={h} rx="3" fill={below ? "var(--color-pen)" : "var(--color-brand)"} />}
              {b.count > 0 && (
                <text x={x + bw / 2} y={H - h - 5} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-ink)">
                  {b.count}
                </text>
              )}
              <text x={x + bw / 2} y={H + 16} textAnchor="middle" fontSize="11" fill="var(--color-muted)">
                {b.from}
              </text>
            </g>
          );
        })}
        <line x1={passX} x2={passX} y1={20} y2={H} stroke="var(--color-ink)" strokeWidth="1.5" strokeDasharray="4 3" />
        <text
          x={Math.min(W - 4, Math.max(4, passX + 6))}
          y={14}
          textAnchor={passX > W - 90 ? "end" : "start"}
          fontSize="12"
          fontWeight="600"
          fill="var(--color-ink)"
        >
          Pass mark {passingScore}%
        </text>
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-pen" aria-hidden /> Below the pass mark
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-brand" aria-hidden /> At or above it
        </span>
        <span>Best attempt per person, score in percent.</span>
      </figcaption>
    </figure>
  );
}
