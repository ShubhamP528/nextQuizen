/**
 * Social share card (1200×630) rendered by next/og. Inline styles only:
 * ImageResponse supports a subset of CSS (flexbox, no grid, no classes).
 */
export const OG_SIZE = { width: 1200, height: 630 };

export default function ShareCard({ eyebrow, title, footer }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#16223f", color: "#fff", padding: "64px 72px", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div style={{ width: 52, height: 52, borderRadius: 999, border: "4px solid #fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 30, height: 30, borderRadius: 999, background: "#ffe45c" }} />
        </div>
        <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>Quizen</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {eyebrow && <div style={{ fontSize: 30, color: "#aab4cf" }}>{eyebrow}</div>}
        <div style={{ fontSize: title.length > 60 ? 58 : 72, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2, maxWidth: 1000 }}>{title}</div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {["A", "B", "C", "D"].map((l, i) => (
          <div key={l} style={{ width: 46, height: 46, borderRadius: 999, border: "3px solid #fff", background: i === 1 ? "#fff" : "transparent", color: i === 1 ? "#16223f" : "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 700 }}>
            {l}
          </div>
        ))}
        <div style={{ marginLeft: 18, fontSize: 26, color: "#aab4cf" }}>{footer}</div>
      </div>
    </div>
  );
}
