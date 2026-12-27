import { campusVenuesData, enrichVenues, normalizeVenueKey } from "./map-data";
import { normalizeKey } from "./nutrition";
import type { HalalMenu, QuietSpot, Spot } from "./types";

export function slugify(name: string): string {
  return normalizeKey(name).replace(/ /g, "-");
}

const shortBuilding = (name: string) => name.replace(/\s*\(.*\)$/, "");

/** Today's menu joined to campus locations, plus the halal spots with nothing posted. */
export function getSpots(menu: HalalMenu): { spots: Spot[]; quiet: QuietSpot[] } {
  const venues = enrichVenues(campusVenuesData, menu);
  const spots = menu.restaurants.map((r): Spot => {
    const key = normalizeVenueKey(r.name);
    const venue =
      venues.find((v) => normalizeVenueKey(v.menuName ?? v.name) === key) ??
      venues.find((v) => v.liveRestaurant === r);
    return {
      ...r,
      slug: slugify(r.name),
      venueId: venue?.id ?? null,
      building: venue ? shortBuilding(venue.building) : null,
      floor: venue?.floor ?? null,
      campus: venue?.campus ?? null,
      iconUrl: venue?.iconUrl ?? null,
    };
  });
  const quiet = venues
    .filter((v) => v.isHalalCertified && !v.liveRestaurant)
    .map((v) => ({
      venueId: v.id,
      name: v.name,
      building: shortBuilding(v.building),
      note: v.halalShort ?? null,
      iconUrl: v.iconUrl ?? null,
    }));
  return { spots, quiet };
}
