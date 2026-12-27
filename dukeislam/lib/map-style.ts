import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from "maplibre-gl";

/** Gold is halal food, blue is prayer. Everything else stays quiet. */
const LIGHT = {
  ground: "#eef1f7",
  wood: "#dbe7dc",
  grass: "#e3ecdf",
  pitch: "#d6e4d4",
  water: "#c9dcf6",
  parking: "#e6eaf2",
  road: "#ffffff",
  edge: "#dce2ed",
  path: "#ffffff",
  building: "#d2d9e7",
  chapel: "#a3b0cd",
  outline: "#bfc8da",
  food: "#f2a51e",
  prayer: "#012169",
  text: "#4a5676",
  halo: "#eef1f7",
};
const DARK: typeof LIGHT = {
  ground: "#0c1222",
  wood: "#0f1f24",
  grass: "#111f27",
  pitch: "#15272c",
  water: "#12294f",
  parking: "#111930",
  road: "#222d49",
  edge: "#0c1222",
  path: "#1d2740",
  building: "#28345a",
  chapel: "#5568a6",
  outline: "#364470",
  food: "#ffb938",
  prayer: "#b4c6ff",
  text: "#a9b5d6",
  halo: "#0c1222",
};

const width = (...stops: number[]): ExpressionSpecification =>
  ["interpolate", ["exponential", 1.7], ["zoom"], ...stops] as unknown as ExpressionSpecification;

export interface Lit {
  /** Buildings with halal food */
  halal: string[];
  prayer: string[];
}

export function campusStyle(dark: boolean, lit: Lit): StyleSpecification {
  const c = dark ? DARK : LIGHT;
  const kind = (...k: string[]): ExpressionSpecification => ["in", ["get", "k"], ["literal", k]];
  const among = (ids: string[]): ExpressionSpecification => [
    "in",
    ["coalesce", ["get", "id"], ""],
    ["literal", ids],
  ];
  const area = (id: string, color: string): LayerSpecification => ({
    id,
    type: "fill",
    source: "campus",
    filter: kind(id),
    paint: { "fill-color": color },
  });
  const line = (
    id: string,
    kinds: string[],
    color: string,
    w: ExpressionSpecification,
    minzoom = 0,
  ): LayerSpecification => ({
    id,
    type: "line",
    source: "campus",
    minzoom,
    filter: kind(...kinds),
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": color, "line-width": w },
  });

  const label = (rank: number, minzoom: number): LayerSpecification => ({
    id: `label-${rank}`,
    type: "symbol",
    source: "campus",
    minzoom,
    filter: ["all", kind("label"), ["==", ["get", "rank"], rank]],
    layout: {
      "text-field": ["get", "name"],
      // No glyph server: the first name sets the weight, the second is the font we already load
      "text-font": ["Geist Medium", "Geist"],
      "text-size": 13,
      "text-max-width": 7,
      "text-padding": 6,
    },
    paint: { "text-color": c.text, "text-halo-color": c.halo, "text-halo-width": 1.6 },
  });

  return {
    version: 8,
    sources: { campus: { type: "geojson", data: "/map/campus.json" } },
    layers: [
      { id: "ground", type: "background", paint: { "background-color": c.ground } },
      area("grass", c.grass),
      area("wood", c.wood),
      area("pitch", c.pitch),
      area("water", c.water),
      line("stream", ["stream"], c.water, width(14, 0.6, 18, 4)),
      area("parking", c.parking),
      line("path", ["path", "steps"], c.path, width(15, 0.5, 17, 2, 19, 7), 15),
      area("plaza", c.path),
      line("lane", ["lane"], c.road, width(14, 0.6, 17, 5, 19, 18)),
      line("road-edge", ["major", "road"], c.edge, width(13, 2, 15, 5, 17, 14, 19, 48)),
      line("road", ["road"], c.road, width(13, 1, 15, 3, 17, 10, 19, 38)),
      line("major", ["major"], c.road, width(13, 1.6, 15, 4, 17, 12, 19, 44)),
      {
        id: "building",
        type: "fill",
        source: "campus",
        filter: kind("building"),
        paint: {
          "fill-color": [
            "case",
            among(lit.prayer),
            c.prayer,
            among(lit.halal),
            c.food,
            among(["chapel"]),
            c.chapel,
            c.building,
          ],
        },
      },
      {
        id: "building-edge",
        type: "line",
        source: "campus",
        minzoom: 15.5,
        filter: ["all", kind("building"), ["!", among([...lit.prayer, ...lit.halal])]],
        paint: { "line-color": c.outline, "line-width": 0.75 },
      },
      label(1, 15),
      label(2, 16.2),
    ],
  };
}
