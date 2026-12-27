import { venueBuilding, type BuildingId } from "./places";
import type { EnrichedDiningVenue } from "./types";

export interface BuildingGroup {
  id: BuildingId;
  name: string;
  venues: EnrichedDiningVenue[];
}

export const shortBuilding = (name: string) => name.replace(/\s*\(.*\)$/, "");

export function groupByBuilding(venues: EnrichedDiningVenue[]): BuildingGroup[] {
  const map = new Map<BuildingId, EnrichedDiningVenue[]>();
  for (const v of venues) {
    const id = venueBuilding(v);
    map.set(id, [...(map.get(id) ?? []), v]);
  }
  return [...map.entries()].map(([id, list]) => ({
    id,
    name: shortBuilding(list[0].building),
    venues: list,
  }));
}

/** Degrees from north that point up. West Campus faces the Chapel, East faces Baldwin. */
export const WEST_BEARING = -60;
export const EAST_BEARING = 0;
export const bearingAt = (lng: number) => (lng > -78.925 ? EAST_BEARING : WEST_BEARING);

export interface Inset {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** The closest look, turned to `bearing`, that keeps every point clear of the panels. */
export function frame(
  points: [number, number][],
  bearing: number,
  inset: Inset,
  box: { width: number; height: number },
): { center: [number, number]; zoom: number; bearing: number } {
  const MARGIN = 70;
  const [lng0, lat0] = points[0];
  const [mx, my] = [111_320 * Math.cos((lat0 * Math.PI) / 180), 111_320];
  const [sin, cos] = [Math.sin((bearing * Math.PI) / 180), Math.cos((bearing * Math.PI) / 180)];
  const flat = points.map(([lng, lat]) => {
    const [e, n] = [(lng - lng0) * mx, (lat - lat0) * my];
    return [e * cos - n * sin, e * sin + n * cos];
  });
  const [xs, ys] = [flat.map((p) => p[0]), flat.map((p) => p[1])];
  const [x, y] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const metersPerPixel = Math.max(
    (Math.max(...xs) - Math.min(...xs) + MARGIN) /
      Math.max(80, box.width - inset.left - inset.right),
    (Math.max(...ys) - Math.min(...ys) + MARGIN) /
      Math.max(80, box.height - inset.top - inset.bottom),
  );
  return {
    center: [lng0 + (x * cos + y * sin) / mx, lat0 + (y * cos - x * sin) / my],
    zoom: Math.log2((78_271.5 * Math.cos((lat0 * Math.PI) / 180)) / metersPerPixel),
    bearing,
  };
}
