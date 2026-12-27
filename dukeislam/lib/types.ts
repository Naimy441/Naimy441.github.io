export interface MenuItem {
  name: string;
  category: string;
  /** Key into the nutrition dataset, present when nutrition facts are available */
  nutritionKey: string | null;
}

export interface MenuCategory {
  name: string;
  items: MenuItem[];
}

export interface Restaurant {
  name: string;
  hours: string;
  /** Open ranges in minutes-from-midnight ET, e.g. [[420, 900]]. Null when unparseable. */
  openRanges: [number, number][] | null;
  categories: MenuCategory[];
  itemCount: number;
}

export interface HalalMenu {
  restaurants: Restaurant[];
  totalItems: number;
}

export interface NutritionInfo {
  item: string;
  restaurant: string;
  category: string;
  servingSize: string | null;
  calories: string | number | null;
  facts: Record<
    string,
    { amount: number | null; unit: string | null; daily_value_percent: number | null }
  >;
  secondary: Record<
    string,
    { amount: number | null; unit: string | null; daily_value_percent: number | null }
  >;
  ingredients: string | null;
}

export interface MuslimEvent {
  id: string;
  title: string;
  description: string;
  /** Empty when the group only shows it to signed-in members */
  location: string;
  locationHidden: boolean;
  /** Campus group that posted it, e.g. "Center for Muslim Life" */
  host: string | null;
  rsvpUrl: string | null;
  /** ISO 8601 UTC timestamps */
  start: string;
  end: string;
  /** Nobody has given an end time; `end` is only a guess for calendars */
  openEnded?: boolean;
}

export interface DiningVenue {
  id: string;
  name: string;
  menuName?: string;
  building: string;
  buildingId: number;
  campus: "West" | "East" | "Central";
  floor?: string;
  coordinates: [number, number]; // [lat, lng]
  /** Known to have something halal, going by Duke's menus or by having no meat at all */
  isHalalCertified: boolean;
  halalNotes?: string;
  /** A few words for lists, where Duke's daily menu can't speak for the place */
  halalShort?: string;
  cuisine: string;
  mobileOrderId?: number | null;
  iconUrl?: string;
}

export interface EnrichedDiningVenue extends DiningVenue {
  liveRestaurant?: Restaurant;
}

/** A restaurant on today's halal menu, joined to where it is on campus. */
export interface Spot extends Restaurant {
  /** URL-safe id */
  slug: string;
  venueId: string | null;
  building: string | null;
  floor: string | null;
  campus: DiningVenue["campus"] | null;
  iconUrl: string | null;
}

/** A halal spot with no menu posted today. */
export interface QuietSpot {
  venueId: string;
  name: string;
  building: string;
  note: string | null;
  iconUrl: string | null;
}
