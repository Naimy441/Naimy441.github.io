// Draws the campus map's data from OpenStreetMap: buildings, paths, roads, lawns and woods.
//   node scripts/build-campus-map.mjs [saved-overpass-response.json]
// Campus changes slowly, so run it by hand when something new gets built.
// Data © OpenStreetMap contributors, ODbL. The map credits them.
import { readFile, writeFile, mkdir } from "node:fs/promises";

const BBOX = "35.990,-78.953,36.014,-78.906";
const QUERY = `[out:json][timeout:60][bbox:${BBOX}];
(way[building];relation[building];way[highway];way[landuse];relation[landuse];way[leisure];relation[leisure];
way[natural];relation[natural];way[amenity=parking];relation[amenity=parking];way[waterway];);
out geom;`;

const saved = process.argv[2];
const osm = saved
  ? JSON.parse(await readFile(saved, "utf8"))
  : await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "User-Agent": "campus-map-builder" },
      body: new URLSearchParams({ data: QUERY }),
    }).then((r) => {
      if (!r.ok) throw new Error(`Overpass answered ${r.status}`);
      return r.json();
    });

/** Buildings the site talks about, by OpenStreetMap id. `id` is what the app looks up. */
const KNOWN = {
  626679795: "brodhead",
  626679803: "bryan",
  391474817: "perkins",
  36884302: "sanford",
  40017631: "twinnies",
  44073313: "divinity",
  44506333: "law",
  312110790: "freeman",
  27435275: "east-union",
  337107590: "few-gg",
  57443597: "mcclendon",
  626679838: "chapel",
  36884459: "wilson",
  1157040430: "wilkinson",
  44164287: "gardens",
  30424777: "nasher",
  311900265: "swift-300",
};

/** Landmarks worth a name. Matches building names; quads average their houses. */
const LABELS = [
  [/^Duke Chapel$/, "Duke Chapel", 1],
  [/^Cameron Indoor Stadium$/, "Cameron Indoor", 1],
  [/^Wilson Recreation Center$/, "Wilson Gym", 1],
  [/^Lilly Library$/, "Lilly Library", 1],
  [/^Allen Building$/, "Allen Building", 2],
  [/^Duke University School of Law$/, "Duke Law", 2],
  [/^Baldwin Auditorium$/, "Baldwin Auditorium", 1],
  [/^Bostock Library$/, "Bostock Library", 2],
  [/^Craven +House/, "Craven Quad", 2],
  [/^Kilgo House/, "Kilgo Quad", 2],
  [/^Crowell/, "Crowell Quad", 2, (at) => at[1] < 36.003],
  [/^House HH$/, "Few Quad", 2],
  [/^Wannamaker/, "Wannamaker Quad", 2],
  [/^Edens Quad/, "Edens Quad", 2],
  [/^Keohane 4[AB]/, "Keohane Quad", 2],
];

const r = (n) => Math.round(n * 1e6) / 1e6;
const line = (g) => g.filter(Boolean).map((p) => [r(p.lon), r(p.lat)]);
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

/** Joins a relation's loose ways into closed rings. */
function rings(members, role) {
  const open = members
    .filter((m) => m.type === "way" && m.geometry && (m.role || "outer") === role)
    .map((m) => line(m.geometry));
  const done = [];
  while (open.length) {
    let ring = open.shift();
    while (!same(ring[0], ring.at(-1))) {
      const i = open.findIndex((w) => same(w[0], ring.at(-1)) || same(w.at(-1), ring.at(-1)));
      if (i === -1) break;
      const [next] = open.splice(i, 1);
      if (!same(next[0], ring.at(-1))) next.reverse();
      ring = ring.concat(next.slice(1));
    }
    if (ring.length > 3 && same(ring[0], ring.at(-1))) done.push(ring);
  }
  return done;
}

function polygon(e) {
  if (e.type === "way") {
    const ring = line(e.geometry ?? []);
    return ring.length > 3 && same(ring[0], ring.at(-1))
      ? { type: "Polygon", coordinates: [ring] }
      : null;
  }
  const outer = rings(e.members, "outer");
  const inner = rings(e.members, "inner");
  if (!outer.length) return null;
  if (outer.length === 1) return { type: "Polygon", coordinates: [outer[0], ...inner] };
  return { type: "MultiPolygon", coordinates: outer.map((o) => [o]) };
}

const middle = (g) => {
  const pts = (g.type === "Polygon" ? g.coordinates[0] : g.coordinates[0][0]).slice(1);
  let [a, x, y] = [0, 0, 0];
  const [ox, oy] = pts[0];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const c = (p[0] - ox) * (q[1] - oy) - (q[0] - ox) * (p[1] - oy);
    a += c;
    x += (p[0] - ox + q[0] - ox) * c;
    y += (p[1] - oy + q[1] - oy) * c;
  });
  return [r(ox + x / (3 * a)), r(oy + y / (3 * a))];
};

const ROAD = {
  motorway: "major",
  motorway_link: "major",
  trunk: "major",
  primary: "major",
  secondary: "major",
  secondary_link: "major",
  tertiary: "road",
  tertiary_link: "road",
  residential: "road",
  unclassified: "road",
  service: "lane",
  footway: "path",
  path: "path",
  pedestrian: "path",
  cycleway: "path",
  steps: "steps",
};

/** Around these, small houses and sidewalks are left out: they only add weight. */
const CAMPUS = [
  [-78.95, 35.993, -78.931, 36.01],
  [-78.9255, 35.998, -78.92, 36.003],
  [-78.92, 36.003, -78.909, 36.0105],
];
const onCampus = ([lng, lat]) =>
  CAMPUS.some(([w, s, e, n]) => lng > w && lng < e && lat > s && lat < n);
/** Rough size in square meters, from the bounding box */
const size = (g) => {
  const pts = g.coordinates.flat(g.type === "Polygon" ? 1 : 2);
  const span = (i) => Math.max(...pts.map((p) => p[i])) - Math.min(...pts.map((p) => p[i]));
  return span(0) * 90_000 * span(1) * 111_000;
};

const features = [];
const labelled = LABELS.map(() => []);
const add = (k, geometry, more = {}) =>
  geometry && features.push({ type: "Feature", properties: { k, ...more }, geometry });

for (const e of osm.elements) {
  const t = e.tags ?? {};
  if (t.building && t.building !== "no") {
    if (t.building === "shed" || t.building === "roof") continue;
    const g = polygon(e);
    if (!g) continue;
    const at = middle(g);
    if (!onCampus(at) && size(g) < 600) continue;
    add("building", g, KNOWN[e.id] ? { id: KNOWN[e.id], at } : {});
    LABELS.forEach(([re, , , ok], i) => {
      if (re.test(t.name ?? "") && (!ok || ok(at))) labelled[i].push(at);
    });
  } else if (t.highway) {
    const k = ROAD[t.highway];
    if (!k || e.type !== "way" || t.tunnel === "yes") continue;
    if (t.footway === "crossing" || t.service === "parking_aisle" || t.service === "driveway")
      continue;
    if (["path", "steps", "lane"].includes(k) && !e.geometry.some((p) => onCampus([p.lon, p.lat])))
      continue;
    if (t.area === "yes") add("plaza", polygon(e));
    else add(k, { type: "LineString", coordinates: line(e.geometry) });
  } else if (t.natural === "water") add("water", polygon(e));
  else if (t.natural === "wood" || t.landuse === "forest") add("wood", polygon(e));
  else if (t.leisure === "pitch" || t.leisure === "track") add("pitch", polygon(e));
  else if (
    ["park", "garden", "recreation_ground", "stadium", "golf_course"].includes(t.leisure) ||
    ["grass", "recreation_ground", "cemetery", "meadow"].includes(t.landuse)
  )
    add("grass", polygon(e));
  else if (t.amenity === "parking" && !t.building) add("parking", polygon(e));
  else if (t.waterway === "stream" && t.tunnel !== "culvert")
    add("stream", { type: "LineString", coordinates: line(e.geometry) });
}

LABELS.forEach(([re, name, rank], i) => {
  const at = labelled[i];
  if (!at.length) return console.warn(`No building matches ${re}`);
  const mean = (n) => r(at.reduce((s, p) => s + p[n], 0) / at.length);
  add("label", { type: "Point", coordinates: [mean(0), mean(1)] }, { name, rank });
});
for (const id of Object.values(KNOWN))
  if (!features.some((f) => f.properties.id === id)) console.warn(`Missing building: ${id}`);

await mkdir("public/map", { recursive: true });
const out = JSON.stringify({ type: "FeatureCollection", features });
await writeFile("public/map/campus.json", out);

// The card on Today is a still of West Campus: a plain picture, plus the
// outlines of the buildings the app lights up on top of it.
// It is turned like the map, with the Chapel up (WEST_BEARING in lib/map-view.ts).
const CARD = { width: 640, height: 440, margin: 46 };
const TURN = (-60 * Math.PI) / 180;
const squeeze = Math.cos((36 * Math.PI) / 180);
const turned = ([lng, lat]) => {
  const [e, n] = [(lng + 78.94) * squeeze, lat - 36];
  return [e * Math.cos(TURN) - n * Math.sin(TURN), -(e * Math.sin(TURN) + n * Math.cos(TURN))];
};
const framed = features
  .filter((f) =>
    ["chapel", "perkins", "bryan", "brodhead", "few-gg", "mcclendon"].includes(f.properties.id),
  )
  .flatMap((f) => f.geometry.coordinates.flat(f.geometry.type === "Polygon" ? 1 : 2).map(turned));
const ends = [0, 1].map((i) => [
  Math.min(...framed.map((p) => p[i])),
  Math.max(...framed.map((p) => p[i])),
]);
const scale = Math.min(
  (CARD.width - 2 * CARD.margin) / (ends[0][1] - ends[0][0]),
  (CARD.height - 2 * CARD.margin) / (ends[1][1] - ends[1][0]),
);
const px = (at) =>
  turned(at).map(
    (v, i) => (i ? CARD.height : CARD.width) / 2 + (v - (ends[i][0] + ends[i][1]) / 2) * scale,
  );
const M = 40;
const inFrame = (pts) =>
  pts.some(([x, y]) => x > -M && x < CARD.width + M && y > -M && y < CARD.height + M);
const trace = (coords, close) => {
  const pts = coords.map(px);
  return inFrame(pts)
    ? `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}${close ? "Z" : ""}`
    : "";
};
const shape = (g) =>
  g.type === "LineString"
    ? trace(g.coordinates)
    : (g.type === "Polygon" ? g.coordinates : g.coordinates.flat())
        .map((c) => trace(c, true))
        .join("");
const all = (...kinds) =>
  features
    .filter((f) => kinds.includes(f.properties.k))
    .map((f) => shape(f.geometry))
    .join("");
const stroke = (d, w, o) =>
  `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d, o) => `<path d="${d}" fill="#fff" fill-opacity="${o}" fill-rule="evenodd"/>`;
await writeFile(
  "public/map/west-campus.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD.width} ${CARD.height}">` +
    fill(all("wood", "grass", "pitch"), 0.045) +
    stroke(all("path", "steps"), 1.2, 0.13) +
    stroke(all("lane"), 3, 0.09) +
    stroke(all("major", "road"), 7, 0.13) +
    fill(all("building"), 0.24) +
    fill(shape(features.find((f) => f.properties.id === "chapel").geometry), 0.4) +
    "</svg>",
);
const known = {};
for (const { properties: p, geometry } of features)
  if (p.id)
    known[p.id] = { at: p.at, card: px(p.at).map((n) => Math.round(n)), d: shape(geometry) };
await writeFile("data/campus-places.json", JSON.stringify(known, null, 1) + "\n");

const count = {};
for (const f of features) count[f.properties.k] = (count[f.properties.k] ?? 0) + 1;
console.log(count, `${Math.round(out.length / 1024)} KB`);
