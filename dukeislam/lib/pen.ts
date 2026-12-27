/**
 * The header's D as one continuous pen line, in a 32 by 32 box. It comes in from
 * the right at mid height, curls up and over the top, rounds the bowl, crosses
 * itself in a small loop at the foot, and ends at the top of the stem.
 */
const LINE: [number, number][] = [
  [14, 16],
  [9.2, 15.4],
  [5.4, 12.4],
  [6.4, 7.8],
  [12, 4.2],
  [19, 3.6],
  [25.6, 7.4],
  [28.2, 14.8],
  [25.6, 22.4],
  [19, 26.4],
  [11.5, 25],
  [5.6, 22.8],
  [1.8, 25.6],
  [5.4, 29.4],
  [10.8, 26],
  [13.6, 18],
  [16.4, 9.4],
];

export interface PenPoint {
  x: number;
  y: number;
  /** Which way the pen is heading */
  angle: number;
  /** Half the width of the ink here */
  half: number;
}

/** Where along the line the ink starts, and how far apart the samples are */
const INK_START = 5;
const STEP = 0.5;

/** Averages each point with its neighbors, which takes the corners off the spline. */
function soften(line: [number, number][]): [number, number][] {
  const REACH = 5;
  return line.map((_, i) => {
    const reach = Math.min(REACH, i, line.length - 1 - i);
    const near = line.slice(i - reach, i + reach + 1);
    return [
      near.reduce((sum, p) => sum + p[0], 0) / near.length,
      near.reduce((sum, p) => sum + p[1], 0) / near.length,
    ];
  });
}

function trace(): PenPoint[] {
  const at = (i: number) => LINE[Math.min(Math.max(i, 0), LINE.length - 1)];
  const fine: [number, number][] = [];
  for (let i = 0; i < LINE.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 40; k++) {
      const t = k / 40;
      const spline = (n: 0 | 1) =>
        0.5 *
        (2 * b[n] +
          (c[n] - a[n]) * t +
          (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
          (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
      fine.push([spline(0), spline(1)]);
    }
  }
  fine.push(at(LINE.length - 1));

  // Evenly spaced, so everything on the line moves at one speed
  const even: [number, number][] = [fine[0]];
  let left = STEP;
  for (let i = 1; i < fine.length; i++) {
    let [x, y] = fine[i - 1];
    const [tx, ty] = fine[i];
    let gap = Math.hypot(tx - x, ty - y);
    while (gap >= left) {
      x += ((tx - x) * left) / gap;
      y += ((ty - y) * left) / gap;
      gap -= left;
      left = STEP;
      even.push([x, y]);
    }
    left -= gap;
  }

  const smooth = soften(even);
  const total = (even.length - 1) * STEP;
  return smooth.map(([x, y], i) => {
    const [px, py] = smooth[Math.max(i - 1, 0)];
    const [nx, ny] = smooth[Math.min(i + 1, even.length - 1)];
    const angle = Math.atan2(ny - py, nx - px);
    // Like a broad nib: thick going up and down, thin going across, tapered at both ends
    const nib = 1 + 1.25 * Math.sin(angle - 0.25) ** 2;
    const s = i * STEP;
    const taper = Math.min(1, 0.3 + (s - INK_START) / 14, 0.5 + (total - s) / 9);
    return { x, y, angle, half: nib * Math.max(taper, 0) };
  });
}

export const PEN = trace();
export const PEN_LENGTH = (PEN.length - 1) * STEP;

export const penAt = (s: number): PenPoint =>
  PEN[Math.min(Math.max(Math.round(s / STEP), 0), PEN.length - 1)];

/** The ink laid down once the pen has gone `s` along the line, as an SVG path. */
export function inkTo(s: number): string {
  if (s <= INK_START) return "";
  const from = INK_START / STEP;
  const pts = PEN.slice(from, Math.min(PEN.length, Math.floor(s / STEP) + 1));
  if (pts.length < 2) return "";
  const side = (p: PenPoint, dir: 1 | -1) =>
    `${(p.x - Math.sin(p.angle) * p.half * dir).toFixed(2)} ${(p.y + Math.cos(p.angle) * p.half * dir).toFixed(2)}`;
  const cap = (p: PenPoint, dir: 1 | -1) =>
    `A${p.half.toFixed(2)} ${p.half.toFixed(2)} 0 0 0 ${side(p, dir)}`;
  const last = pts[pts.length - 1];
  return (
    `M${pts.map((p) => side(p, 1)).join("L")}` +
    cap(last, -1) +
    `L${pts
      .map((p) => side(p, -1))
      .reverse()
      .join("L")}` +
    `${cap(pts[0], 1)}Z`
  );
}
