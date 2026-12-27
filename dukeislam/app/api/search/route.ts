import { etDayHeading, etTime } from "@/lib/dates";
import { getEventsPayload } from "@/lib/events";
import { getHalalMenu } from "@/lib/menus";
import { getNutrition } from "@/lib/nutrition";
import { getSpots } from "@/lib/spots";
import type { SearchIndex } from "@/lib/search";

export const dynamic = "force-static";
export const revalidate = 1800;

/** Everything the search palette looks through. */
export async function GET() {
  const [menu, { upcoming }] = await Promise.all([getHalalMenu(), getEventsPayload()]);
  const { spots } = getSpots(menu);

  const seen = new Set<string>();
  const dishes: SearchIndex["dishes"] = [];
  for (const s of spots) {
    for (const item of s.categories.flatMap((c) => c.items)) {
      const key = `${s.slug}/${item.name}`;
      if (seen.has(key)) continue;
      seen.add(key);
      dishes.push({
        name: item.name,
        spot: s.name,
        slug: s.slug,
        calories: item.nutritionKey ? (getNutrition(item.nutritionKey)?.calories ?? null) : null,
      });
    }
  }

  const index: SearchIndex = {
    dishes,
    spots: spots.map((s) => ({
      name: s.name,
      slug: s.slug,
      building: s.building,
      count: s.itemCount,
    })),
    events: upcoming.map((e) => ({
      id: e.id,
      title: e.title,
      when: `${etDayHeading(e.start)}, ${etTime(e.start)}`,
      location: e.location,
    })),
  };
  return Response.json(index);
}
