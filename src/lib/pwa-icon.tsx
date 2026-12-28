import { ImageResponse } from "next/og";

// Opaque app icon: two fanned playing cards and a gold coin on the wine-red table.
// `inset` shrinks the artwork (maskable icons keep it inside the central 80%).
export function pwaIcon(px: number, inset = 1): ImageResponse {
  const h = px * inset * 0.62;
  const w = h / 1.4;
  const card = (rotate: number, dx: number, label: string, color: string) => (
    <div
      style={{
        position: "absolute",
        width: w,
        height: h,
        left: px / 2 - w / 2 + dx,
        top: px / 2 - h / 2 - px * inset * 0.03,
        display: "flex",
        background: "#ffffff",
        borderRadius: w * 0.1,
        transform: `rotate(${rotate}deg)`,
        boxShadow: `0 ${px * 0.01}px ${px * 0.03}px rgba(0,0,0,0.4)`,
      }}
    >
      <div style={{ position: "absolute", left: w * 0.1, top: h * 0.04, fontSize: h * 0.24, fontWeight: 700, color, display: "flex" }}>{label}</div>
    </div>
  );
  const coin = px * inset * 0.26;
  return new ImageResponse(
    (
      <div style={{ width: px, height: px, display: "flex", position: "relative", background: "#5a1a2a" }}>
        {card(-12, -px * inset * 0.1, "A", "#141414")}
        {card(10, px * inset * 0.1, "K", "#c8102e")}
        <div
          style={{
            position: "absolute",
            width: coin,
            height: coin,
            left: px / 2 - coin / 2,
            top: px / 2 + px * inset * 0.17,
            borderRadius: coin,
            background: "#f2c14e",
            border: `${Math.max(2, coin * 0.08)}px solid #b8860b`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: coin * 0.55,
            fontWeight: 800,
            color: "#5a1a2a",
          }}
        >
          D
        </div>
      </div>
    ),
    { width: px, height: px },
  );
}
