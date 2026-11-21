/**
 * Daily submissions as a column chart in plain SVG (no chart library needed).
 * Server-renderable; native <title> elements give hover tooltips.
 */
export default function ActivityChart({ data }) {
  const max = Math.max(1, ...data.map((d) => d.attempts));
  const total = data.reduce((s, d) => s + d.attempts, 0);
  const W = 560;
  const H = 160;
  const gap = 6;
  const bw = (W - gap * (data.length - 1)) / data.length;
  const label = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H + 22}`} className="h-auto w-full" role="img" aria-label={`${total} submissions in the last 14 days`}>
        <line x1="0" x2={W} y1={H} y2={H} stroke="var(--color-line-strong)" />
        {data.map((d, i) => {
          const h = d.attempts ? Math.max(4, (d.attempts / max) * (H - 18)) : 0;
          const x = i * (bw + gap);
          return (
            <g key={d.date}>
              <title>{`${label(d.date)}: ${d.attempts} submission${d.attempts === 1 ? "" : "s"}`}</title>
              <rect x={x} y={0} width={bw} height={H} fill="transparent" />
              {h > 0 && <rect x={x} y={H - h} width={bw} height={h} rx="3" fill="var(--color-brand)" />}
              {d.attempts > 0 && d.attempts === max && (
                <text x={x + bw / 2} y={H - h - 6} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-ink)">
                  {d.attempts}
                </text>
              )}
              {(i === 0 || i === data.length - 1 || i === Math.floor(data.length / 2)) && (
                <text x={x + bw / 2} y={H + 16} textAnchor="middle" fontSize="11" fill="var(--color-muted)">
                  {label(d.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {total === 0 && <figcaption className="mt-2 text-sm text-muted">No submissions in the last two weeks.</figcaption>}
    </figure>
  );
}
