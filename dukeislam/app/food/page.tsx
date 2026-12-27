import type { Metadata } from "next";
import { getHalalMenu } from "@/lib/menus";
import { getNutritionMap } from "@/lib/nutrition";
import { FoodExplorer } from "@/components/food/food-explorer";
import { getSpots } from "@/lib/spots";

export const metadata: Metadata = {
  title: "Duke Halal Dining & Campus Menus",
  description:
    "Duke Islam campus guide to halal food at Duke University: daily halal menus, Brodhead Center food stalls, live hours, and nutrition facts.",
  alternates: { canonical: "https://dukeislam.org/food" },
  keywords: [
    "Duke Islam halal",
    "Duke halal food",
    "Duke campus dining",
    "Brodhead Center halal",
    "Duke University halal",
  ],
};

export default async function FoodPage() {
  const menu = await getHalalMenu();

  const keys = menu.restaurants.flatMap((r) =>
    r.categories.flatMap((c) =>
      c.items.map((i) => i.nutritionKey).filter((k): k is string => k !== null)
    )
  );
  const nutrition = getNutritionMap([...new Set(keys)]);

  const { spots, quiet } = getSpots(menu);

  return (
    <div className="wrap pt-28 md:pt-36">
      <h1 className="title-page">Halal food today</h1>
      <p className="mt-4 max-w-xl text-[17px] text-muted-foreground md:text-[19px]">
        Every halal dish on Duke’s menus today. Places that are open now come first.
      </p>
      <FoodExplorer spots={spots} quiet={quiet} nutrition={nutrition} />
    </div>
  );
}
