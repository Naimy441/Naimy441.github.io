import type { Metadata } from "next";
import { getHalalMenu } from "@/lib/menus";
import { getEventsPayload } from "@/lib/events";
import { isJumuah } from "@/lib/series";
import { getNutritionMap } from "@/lib/nutrition";
import { enrichVenues, campusVenuesData } from "@/lib/map-data";
import { CampusDiningMap } from "@/components/map/campus-dining-map";

export const metadata: Metadata = {
  title: "Duke Halal Food & Prayer Map",
  description:
    "Where to eat halal and pray at Duke, on one campus map. Places to eat in Brodhead Center, Bryan Center and East Campus, plus the Center for Muslim Life and McClendon Tower with walking directions.",
  alternates: { canonical: "https://dukeislam.org/food/map" },
  keywords: [
    "Duke Islam map",
    "Duke halal map",
    "Duke campus dining map",
    "Brodhead Center halal map",
    "Duke University halal",
  ],
};

export default async function CampusMapPage() {
  const [menu, { upcoming }] = await Promise.all([getHalalMenu(), getEventsPayload()]);

  const keys = menu.restaurants.flatMap((r) =>
    r.categories.flatMap((c) =>
      c.items.map((i) => i.nutritionKey).filter((k): k is string => k !== null)
    )
  );
  const nutrition = getNutritionMap([...new Set(keys)]);
  const enrichedVenues = enrichVenues(campusVenuesData, menu);

  return (
    <div className="fixed inset-0">
      <h1 className="sr-only">Halal food and prayer spaces on Duke’s campus</h1>
      <CampusDiningMap venues={enrichedVenues} nutrition={nutrition} jumuah={upcoming.filter(isJumuah)} />
    </div>
  );
}
