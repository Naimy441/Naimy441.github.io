import Link from "next/link";
import { ArrowUpRight, ChevronRight, MapPin, Search } from "lucide-react";
import { PrayerTimes } from "@/components/home/prayer-times";
import { FoodToday } from "@/components/home/food-today";
import { DateLeaf, EventSummary, eventAnchor } from "@/components/event-row";
import { SampleNotice } from "@/components/sample-notice";
import { getHalalMenu } from "@/lib/menus";
import { getEventsPayload } from "@/lib/events";
import { buildPrayerEntries, getTodayPrayers } from "@/lib/prayer";
import { etDateKey, etDayHeading, etTime, formatDateKey } from "@/lib/dates";

const MENUS_PDF =
  "https://github.com/Naimy441/Naimy441.github.io/raw/main/docs/outputs/halal_menus.pdf";

export default async function Home() {
  const [menu, events, today] = await Promise.all([
    getHalalMenu(),
    getEventsPayload(),
    getTodayPrayers(),
  ]);

  const { upcoming } = events;
  const nextEvents = upcoming.slice(0, 3);
  const spots = menu.restaurants.length;
  const nextJummah = upcoming.find((e) => /jum/i.test(e.title));
  const jummah = nextJummah
    ? {
        when: `${etDayHeading(nextJummah.start)} · ${etTime(nextJummah.start)}`,
        location: nextJummah.location.replace(/, Durham, NC 27708, United States$/, ""),
        href: `/events#${eventAnchor(nextJummah.id)}`,
      }
    : null;
  const todayLabel = formatDateKey(etDateKey(events.asOf));

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="grid grid-cols-1 gap-x-8 gap-y-6 pt-3 md:pt-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Halal food leads: it's what most visits are for. */}
        <section aria-labelledby="food-heading" className="rise min-w-0">
          <p className="eyebrow">{todayLabel}</p>
          <h1 id="food-heading" className="display mt-1.5 text-[42px] sm:text-[56px] md:text-[68px]">
            Halal food today
          </h1>
          <p className="mt-2 text-[16px] text-quiet md:text-[18px]">
            {spots > 0
              ? `${menu.totalItems} halal dishes at ${spots} campus ${spots === 1 ? "spot" : "spots"}.`
              : "Every halal option on Duke's campus, as soon as it's posted."}
          </p>
          {menu.sample && (
            <SampleNotice className="mt-3">Local preview: showing {menu.sample}</SampleNotice>
          )}

          <form action="/food" method="get" role="search" className="relative mt-5">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-quiet" aria-hidden />
            <input
              type="search"
              name="q"
              placeholder="Search halal dishes, like chicken tikka"
              aria-label="Search halal dishes"
              enterKeyHint="search"
              className="glass h-12 w-full rounded-full pl-11 pr-4 text-[16px] outline-none placeholder:text-quiet focus-visible:shadow-[var(--shadow-float),0_0_0_2px_var(--royal)] [&::-webkit-search-cancel-button]:hidden"
            />
          </form>

          <nav aria-label="Food shortcuts" className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <Link href="/food?open=1" className="pill pill-ink h-10 px-4 text-[14px]">
              <span className="size-1.5 rounded-full bg-[#339898]" aria-hidden />
              Open now
            </Link>
            <Link href="/food/map" className="pill pill-soft h-10 px-4 text-[14px]">
              <MapPin className="size-4" aria-hidden />
              Dining map
            </Link>
            <Link href="/food" className="pill pill-soft h-10 px-4 text-[14px]">
              Full menu
            </Link>
            <a href={MENUS_PDF} target="_blank" rel="noopener noreferrer" className="pill pill-soft h-10 px-4 text-[14px]">
              PDF
              <ArrowUpRight className="size-4" aria-hidden />
            </a>
          </nav>

          <div className="mt-5">
            {spots > 0 ? (
              <FoodToday restaurants={menu.restaurants} />
            ) : (
              <div className="panel rounded-[22px] px-5 py-6 text-[15px] text-quiet sm:px-6">
                <p className="font-semibold text-heading">No halal menus posted for today yet</p>
                <p className="mt-1">
                  Dining halls often post late on weekends and stay quiet over breaks. The map still shows
                  every spot that serves halal food.
                </p>
              </div>
            )}
          </div>
        </section>

        <aside className="rise rise-1 space-y-4 lg:sticky lg:top-[calc(var(--header-h)+12px)] lg:self-start lg:pt-[86px]">
          {today ? (
            <PrayerTimes
              dateLabel={formatDateKey(today.date)}
              hijri={today.hijri}
              prayers={buildPrayerEntries(today)}
              jummah={jummah}
            />
          ) : (
            <section id="prayer" className="panel p-5">
              <h2 className="display text-[26px]">Prayer times</h2>
              <p className="mt-1 text-[15px] text-quiet">
                Today&apos;s times couldn&apos;t load just now. Try again in a minute.
              </p>
            </section>
          )}

          <section aria-labelledby="events-heading" className="panel overflow-hidden">
            <div className="flex items-baseline justify-between gap-3 px-5 pt-5 sm:px-6">
              <h2 id="events-heading" className="display text-[26px]">
                Coming up
              </h2>
              <Link href="/events" className="pill -mr-3 min-h-10 px-3 text-[14px] font-semibold text-royal dark:text-brand">
                All events
                <ChevronRight className="size-4" aria-hidden />
              </Link>
            </div>
            {events.sample && <SampleNotice className="mx-5 mt-2 sm:mx-6">Local preview: past events</SampleNotice>}
            {nextEvents.length > 0 ? (
              <ul className="mt-2 divide-y divide-line border-t border-line">
                {nextEvents.map((e) => (
                  <li key={e.id}>
                    <Link href={`/events#${eventAnchor(e.id)}`} className="tap-row flex items-center gap-3.5 px-5 py-3.5 sm:px-6">
                      <DateLeaf iso={e.start} />
                      <EventSummary event={e} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 pb-5 pt-2 text-[15px] text-quiet sm:px-6">
                No upcoming events are posted yet. New ones from DukeGroups land here on their own.
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
