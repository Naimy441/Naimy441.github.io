import Link from "next/link";
import { ArrowUpRight, CalendarDays, ChevronRight, MapPin, UtensilsCrossed } from "lucide-react";
import { PrayerTimes } from "@/components/home/prayer-times";
import { FoodToday } from "@/components/home/food-today";
import { DateLeaf, EventSummary, eventAnchor } from "@/components/event-row";
import { getHalalMenu } from "@/lib/menus";
import { getEventsPayload } from "@/lib/events";
import { getTodayPrayers } from "@/lib/prayer";
import { buildPrayerEntries } from "@/lib/prayer-entries";
import { formatDateKey } from "@/lib/dates";

const MENUS_PDF =
  "https://github.com/Naimy441/Naimy441.github.io/raw/main/docs/outputs/halal_menus.pdf";

export default async function Home() {
  const [menu, { upcoming }, today] = await Promise.all([
    getHalalMenu(),
    getEventsPayload(),
    getTodayPrayers(),
  ]);

  const nextEvents = upcoming.slice(0, 3);
  const spots = menu.restaurants.length;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <h1 className="sr-only">Duke Islam: prayer times, halal food and Muslim Life events at Duke University</h1>

      <div className="rise pt-2 md:pt-6">
        {today ? (
          <PrayerTimes
            dateLabel={formatDateKey(today.date)}
            hijri={today.hijri}
            prayers={buildPrayerEntries(today)}
          />
        ) : (
          <section id="prayer" className="panel p-6 sm:p-8">
            <h2 className="text-[15px] font-medium">Prayer times</h2>
            <p className="mt-2 text-[15px] text-quiet">
              Today&apos;s times couldn&apos;t load just now. Try again in a minute.
            </p>
          </section>
        )}
      </div>

      {/* Quick routes, sized for thumbs. */}
      <nav aria-label="Shortcuts" className="rise rise-1 no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0 md:hidden">
        <Link href="/food" className="pill pill-ink h-12 px-5">
          <UtensilsCrossed className="size-4" aria-hidden />
          Halal menu
        </Link>
        <Link href="/food/map" className="pill pill-soft h-12 px-5">
          <MapPin className="size-4" aria-hidden />
          Dining map
        </Link>
        <Link href="/events" className="pill pill-soft h-12 px-5">
          <CalendarDays className="size-4" aria-hidden />
          Events
        </Link>
      </nav>

      <div className="mt-4 grid grid-cols-1 items-start gap-4 md:mt-6 md:grid-cols-2 md:gap-6">
        <section aria-labelledby="food-heading" className="panel rise rise-2 px-5 pb-2 pt-5 sm:px-8 sm:pt-7">
          <SectionHead
            id="food-heading"
            title="Halal food today"
            meta={spots > 0 ? `${menu.totalItems} dishes · ${spots} ${spots === 1 ? "spot" : "spots"}` : undefined}
            href="/food"
            linkLabel="Full menu"
          />
          {spots > 0 ? (
            <FoodToday restaurants={menu.restaurants} />
          ) : (
            <EmptyNote>
              <p>
                No halal menus are posted for today yet. Dining halls often post late on weekends and
                stay quiet over breaks.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/food/map" className="pill pill-soft text-[14px]">
                  <MapPin className="size-4" aria-hidden />
                  See halal spots on the map
                </Link>
                <a href={MENUS_PDF} target="_blank" rel="noopener noreferrer" className="pill pill-soft text-[14px]">
                  Last menu PDF
                  <ArrowUpRight className="size-4" aria-hidden />
                </a>
              </div>
            </EmptyNote>
          )}
        </section>

        <section aria-labelledby="events-heading" className="panel rise rise-3 px-5 pb-2 pt-5 sm:px-8 sm:pt-7">
          <SectionHead
            id="events-heading"
            title="Coming up"
            meta={upcoming.length > 0 ? `${upcoming.length} upcoming` : undefined}
            href="/events"
            linkLabel="Calendar"
          />
          {nextEvents.length > 0 ? (
            <ul className="divide-y divide-line">
              {nextEvents.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/events#${eventAnchor(e.id)}`}
                    className="tap-row -mx-5 flex items-center gap-4 px-5 py-3.5 sm:-mx-8 sm:px-8"
                  >
                    <DateLeaf iso={e.start} />
                    <EventSummary event={e} />
                    <ChevronRight className="size-4 shrink-0 text-quiet" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyNote>
              <p>No upcoming events are posted yet. New ones from DukeGroups land here on their own.</p>
            </EmptyNote>
          )}
        </section>
      </div>
    </div>
  );
}

function SectionHead({
  id,
  title,
  meta,
  href,
  linkLabel,
}: {
  id: string;
  title: string;
  meta?: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="mb-2 flex items-start justify-between gap-3">
      <div>
        <h2 id={id} className="text-[24px] font-medium tracking-[-0.03em] sm:text-[28px]">
          {title}
        </h2>
        {meta && <p className="mt-0.5 text-[14px] text-quiet tabular-nums">{meta}</p>}
      </div>
      <Link href={href} className="pill -mr-3 -mt-1 shrink-0 px-3 text-[14px] text-brand">
        {linkLabel}
        <ChevronRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return <div className="pb-6 pt-2 text-[15px] text-quiet">{children}</div>;
}
