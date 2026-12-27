import rawVenues from "@/data/campus-dining-venues.json";
import type {
  DiningVenue,
  EnrichedDiningVenue,
  HalalMenu,
  Restaurant,
} from "./types";

export const campusVenuesData = rawVenues as unknown as DiningVenue[];

export function normalizeVenueKey(name: string): string {
  return name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[+&]/g, "and")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Pairs venues with their own menu for today. Names must match exactly: a loose
 * match once gave every "... Cafe" the halal menu of the one called "Cafe".
 */
export function enrichVenues(
  venues: DiningVenue[],
  halalMenu: HalalMenu
): EnrichedDiningVenue[] {
  const restaurantMap = new Map<string, Restaurant>();

  for (const r of halalMenu.restaurants) {
    restaurantMap.set(normalizeVenueKey(r.name), r);
  }

  return venues.map((v) => {
    // Find matching restaurant by menuName, name, or id
    const candidateKeys = [
      v.menuName ? normalizeVenueKey(v.menuName) : null,
      normalizeVenueKey(v.name),
      normalizeVenueKey(v.id),
    ].filter((k): k is string => k !== null);

    let match: Restaurant | undefined;
    for (const key of candidateKeys) {
      if (restaurantMap.has(key)) {
        match = restaurantMap.get(key);
        break;
      }
    }

    return { ...v, liveRestaurant: match };
  });
}
