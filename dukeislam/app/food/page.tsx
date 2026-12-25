import type { Metadata } from "next";
import { getHalalMenu } from "@/lib/menus";
import { getNutritionMap } from "@/lib/nutrition";
import { FoodExplorer } from "@/components/food/food-explorer";
import { PageHeader } from "@/components/page-header";
import { FoodViewSwitcher } from "@/components/food/view-switcher";
import { SampleNotice } from "@/components/sample-notice";

export const metadata: Metadata = {
  title: "Duke Halal Dining & Campus Menus",
  description:
    "Duke Islam campus guide to halal food at Duke University: daily halal menus, Brodhead Center food stalls, live hours, and nutrition facts.",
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

  const spots = menu.restaurants.length;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <PageHeader
        eyebrow="Updated three times a day"
        title="Halal food"
        description={
          spots > 0
            ? "Open spots come first. Tap a dish for nutrition facts."
            : "What's being served on campus today. Tap a dish for nutrition facts."
        }
        actions={<FoodViewSwitcher />}
      />
      {menu.sample && <SampleNotice className="-mt-2 mb-4">Local preview: showing {menu.sample}</SampleNotice>}
      <FoodExplorer menu={menu} nutrition={nutrition} />
    </div>
  );
}
