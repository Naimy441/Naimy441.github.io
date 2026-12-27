import { CampusFigure } from "@/components/home/campus-figure";
import { ComingUp } from "@/components/home/coming-up";
import { EatNow } from "@/components/home/eat-now";
import { FoodNow } from "@/components/home/food-now";
import { PrayerStrip } from "@/components/home/prayer-strip";
import { getEventsPayload } from "@/lib/events";
import { getHalalMenu } from "@/lib/menus";
import { getUpcomingPrayerDays } from "@/lib/prayer";
import { isJumuah, seriesKey } from "@/lib/series";
import { getSpots } from "@/lib/spots";

export default async function Home() {
  const [menu, { upcoming }, days] = await Promise.all([
    getHalalMenu(),
    getEventsPayload(),
    getUpcomingPrayerDays(),
  ]);
  const { spots } = getSpots(menu);

  // One of each: weekly gatherings would otherwise fill the whole list
  const seen = new Set<string>();
  const next = upcoming.filter((e) => {
    const isNew = !seen.has(seriesKey(e));
    seen.add(seriesKey(e));
    return isNew;
  });

  return (
    <>
      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-6 pt-24 md:pt-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,600px)] lg:grid-rows-[1fr_auto] lg:gap-x-16">
        <FoodNow spots={spots} />
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <CampusFigure />
        </div>
        {days.length > 0 && (
          <PrayerStrip days={days} jumuah={upcoming.filter(isJumuah).slice(0, 6)} />
        )}
      </div>

      <div className="wrap mt-14 md:mt-24">
        <EatNow spots={spots} />
      </div>

      <div className="wrap mt-20 md:mt-28">
        <ComingUp events={next.slice(0, 6)} />
      </div>
    </>
  );
}
