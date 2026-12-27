import { ImageResponse } from "next/og";
import { LOGO_PATH, LOGO_VIEW } from "@/components/logo-mark";

export const alt = "DukeIslam: prayer times, halal food and Muslim events at Duke";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The Today page's sky: the sun's path, with a stop for each prayer. */
export default function Image() {
  const horizon = 300;
  const y = (x: number) => 330 - 230 * Math.cos(((x - 800) / 460) * (Math.PI / 2) * 1.05);
  const path = Array.from({ length: 121 }, (_, i) => {
    const x = i * 10;
    return `${i ? "L" : "M"}${x} ${y(x).toFixed(1)}`;
  }).join("");

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#d3e2fb" }}>
        <svg width="1200" height="630" style={{ position: "absolute", left: 0, top: 0 }}>
          <path d={path} fill="none" stroke="#7f9bd3" strokeWidth="3" />
          <circle cx="930" cy={y(930)} r="44" fill="#f5a524" />
          <rect x="0" y={horizon} width="1200" height={630 - horizon} fill="#f4f6fa" />
        </svg>
        <div
          style={{
            position: "absolute",
            left: 72,
            top: 64,
            display: "flex",
            alignItems: "center",
            gap: 18,
            fontSize: 36,
            color: "#0b1738",
          }}
        >
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: 25,
              background: "#012169",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="68" height="68" viewBox={LOGO_VIEW} fill="#fff">
              <path d={LOGO_PATH} fillRule="evenodd" />
            </svg>
          </div>
          dukeislam.org
        </div>
        <div
          style={{
            position: "absolute",
            left: 72,
            top: 344,
            display: "flex",
            flexDirection: "column",
            fontSize: 82,
            lineHeight: 1.04,
            letterSpacing: "-0.045em",
            color: "#0b1738",
          }}
        >
          <span>Pray, eat and gather</span>
          <span>at Duke</span>
        </div>
        <div
          style={{
            position: "absolute",
            left: 72,
            top: 540,
            display: "flex",
            fontSize: 32,
            letterSpacing: "-0.02em",
            color: "#42527a",
          }}
        >
          Halal food, prayer times and Muslim events
        </div>
      </div>
    ),
    size
  );
}
