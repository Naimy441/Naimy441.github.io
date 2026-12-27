"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Footprints,
  MapPin,
  Building,
} from "lucide-react";
import { SpotIcon, StatusText } from "@/components/food/bits";
import { DishSheet, type Dish } from "@/components/food/dish-sheet";
import { DishRow } from "@/components/food/food-explorer";
import { Chip, SearchField } from "@/components/shell/search-field";
import { spotStatus, type SpotStatus } from "@/lib/hours";
import { etDateKey, etDayHeading, etTime } from "@/lib/dates";
import { shortBuilding } from "@/lib/map-view";
import { prayerPlaceFor, venueLinks, type MapLinks, type PrayerPlace } from "@/lib/places";
import type { EnrichedDiningVenue, MuslimEvent, NutritionInfo } from "@/lib/types";
import { cn } from "@/lib/utils";

export const venueStatus = (v: EnrichedDiningVenue, now: number | null): SpotStatus | null =>
  now === null || !v.liveRestaurant ? null : spotStatus(v.liveRestaurant.openRanges, now);

export interface MapFilters {
  query: string;
  halal: boolean;
  open: boolean;
}

export function MapSearch({
  filters,
  onChange,
  onFocus,
}: {
  filters: MapFilters;
  onChange: (f: MapFilters) => void;
  onFocus?: () => void;
}) {
  return (
    <>
      <SearchField
        value={filters.query}
        onChange={(query) => onChange({ ...filters, query })}
        label="Search places, dishes, buildings"
        onFocus={onFocus}
      />
      <div className="mt-2.5 flex gap-2">
        <Chip
          active={filters.halal}
          onClick={() => onChange({ ...filters, halal: !filters.halal })}
        >
          Serves halal
        </Chip>
        <Chip active={filters.open} onClick={() => onChange({ ...filters, open: !filters.open })}>
          Open now
        </Chip>
      </div>
    </>
  );
}

export function DirectionButtons({ links }: { links: MapLinks }) {
  return (
    <div className="mt-5 flex gap-2.5">
      <a
        href={links.walk}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-main btn-small flex-1 px-3"
      >
        <Footprints className="size-[18px]" aria-hidden />
        Walk there
      </a>
      <a
        href={links.page}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-quiet btn-small flex-1 px-3"
      >
        Google Maps
        <ArrowUpRight className="size-4" aria-hidden />
      </a>
    </div>
  );
}

const PrayerIcon = ({ size, logo }: { size: number; logo?: string }) =>
  logo ? (
    <span
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-[28%] bg-white ring-1 ring-border"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo} alt="" className="size-[88%]" />
    </span>
  ) : (
    <span
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-[28%] bg-primary text-primary-foreground"
    >
      <Building style={{ width: size * 0.46, height: size * 0.46 }} aria-hidden />
    </span>
  );

export function PrayerList({
  places,
  onPick,
}: {
  places: PrayerPlace[];
  onPick: (id: string) => void;
}) {
  return (
    <section>
      <h2 className="mt-1 mb-1 text-[15px] text-muted-foreground">Places to pray</h2>
      <ul>
        {places.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onPick(p.id)}
              className="-mx-2.5 flex w-[calc(100%+1.25rem)] items-center gap-3.5 rounded-[18px] px-2.5 py-2.5 text-left transition-colors hover:bg-accent/70 active:bg-accent"
            >
              <PrayerIcon size={46} logo={p.logo} />
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block truncate text-[17px] font-medium tracking-[-0.012em]">
                  {p.name}
                </span>
                <span className="block truncate text-[15px] text-muted-foreground">{p.where}</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground/60" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PrayerDetail({
  place,
  events,
  now,
  onBack,
  food,
  onPick,
}: {
  place: PrayerPlace;
  /** Places to eat in the same building */
  food: EnrichedDiningVenue[];
  onPick: (v: EnrichedDiningVenue) => void;
  events: MuslimEvent[];
  now: number | null;
  onBack: () => void;
}) {
  const next = events.find(
    (e) => prayerPlaceFor(e.location)?.id === place.id && now !== null && Date.parse(e.end) > now,
  );
  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="press -ml-2.5 flex h-11 items-center gap-1 rounded-full pr-3.5 pl-1.5 text-[15px] font-medium text-primary hover:bg-accent"
      >
        <ChevronLeft className="size-5" aria-hidden />
        All places
      </button>
      <div className="mt-2 flex items-center gap-4">
        <PrayerIcon size={60} logo={place.logo} />
        <div className="min-w-0">
          <h2 className="text-[26px] leading-[1.1] font-medium tracking-[-0.035em]">
            {place.name}
          </h2>
          <p className="mt-1 text-[15px] text-muted-foreground">{place.where}</p>
        </div>
      </div>
      <DirectionButtons links={place.links} />
      {next && (
        <div className="mt-6 border-t pt-4">
          <h3 className="text-[15px] text-muted-foreground">Jumu’ah</h3>
          <p className="mt-0.5 text-[19px] font-medium tracking-[-0.02em]">
            {now !== null && etDateKey(now) === etDateKey(next.start)
              ? "Today"
              : etDayHeading(next.start)}
            , {etTime(next.start)}
          </p>
        </div>
      )}
      {food.length > 0 && (
        <div className="mt-6 border-t pt-4">
          <h3 className="mb-1 text-[15px] text-muted-foreground">Food in this building</h3>
          <ul>
            {food.map((v) => (
              <VenueRow key={v.id} venue={v} now={now} showBuilding={false} onPick={onPick} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function VenueRow({
  venue: v,
  now,
  showBuilding,
  onPick,
}: {
  venue: EnrichedDiningVenue;
  now: number | null;
  showBuilding: boolean;
  onPick: (v: EnrichedDiningVenue) => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onPick(v)}
        className="-mx-2.5 flex w-[calc(100%+1.25rem)] items-center gap-3.5 rounded-[18px] px-2.5 py-2.5 text-left transition-colors hover:bg-accent/70 active:bg-accent"
      >
        <SpotIcon src={v.iconUrl} size={46} />
        <span className="min-w-0 flex-1 leading-snug">
          <span className="block truncate text-[17px] font-medium tracking-[-0.012em]">
            {v.name}
          </span>
          <span className="block truncate text-[15px] text-muted-foreground">
            {v.liveRestaurant ? (
              <StatusText status={venueStatus(v, now)} />
            ) : v.isHalalCertified ? (
              (v.halalShort ?? "No halal menu today")
            ) : (
              "Nothing marked halal"
            )}
            {showBuilding && <span>, {shortBuilding(v.building)}</span>}
          </span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground/60" aria-hidden />
      </button>
    </li>
  );
}

export function VenueList({
  venues,
  building,
  heading,
  now,
  onPick,
  onClearBuilding,
  onReset,
}: {
  venues: EnrichedDiningVenue[];
  building: string | null;
  /** Names the list when prayer spaces are listed above it */
  heading?: boolean;
  now: number | null;
  onPick: (v: EnrichedDiningVenue) => void;
  onClearBuilding: () => void;
  onReset: () => void;
}) {
  const known = (v: EnrichedDiningVenue) => v.isHalalCertified || Boolean(v.liveRestaurant);
  const halal = venues.filter(known);
  const others = venues.filter((v) => !known(v));
  const row = (v: EnrichedDiningVenue) => (
    <VenueRow key={v.id} venue={v} now={now} showBuilding={!building} onPick={onPick} />
  );

  return (
    <div>
      {heading && halal.length > 0 && (
        <h2 className="mt-5 mb-1 text-[15px] text-muted-foreground">Halal food</h2>
      )}
      {building && (
        <button
          type="button"
          onClick={onClearBuilding}
          className="press -ml-2.5 flex h-11 items-center gap-1 rounded-full pr-3.5 pl-1.5 text-[17px] font-medium hover:bg-accent"
        >
          <ChevronLeft className="size-5" aria-hidden />
          {building}
        </button>
      )}
      {venues.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-[17px] font-medium">No spots match</p>
          <button type="button" onClick={onReset} className="btn btn-quiet btn-small mt-4">
            Show everything
          </button>
        </div>
      ) : (
        <>
          <ul>{halal.map(row)}</ul>
          {others.length > 0 && (
            <>
              <h2 className="mt-6 mb-1 text-[15px] text-muted-foreground">Other places to eat</h2>
              <ul>{others.map(row)}</ul>
            </>
          )}
        </>
      )}
    </div>
  );
}

export function VenueDetail({
  venue,
  now,
  nutrition,
  onBack,
}: {
  venue: EnrichedDiningVenue;
  now: number | null;
  nutrition: Record<string, NutritionInfo>;
  onBack: () => void;
}) {
  const [dish, setDish] = useState<Dish | null>(null);
  const restaurant = venue.liveRestaurant;
  const status = venueStatus(venue, now);

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="press -ml-2.5 flex h-11 items-center gap-1 rounded-full pr-3.5 pl-1.5 text-[15px] font-medium text-primary hover:bg-accent"
      >
        <ChevronLeft className="size-5" aria-hidden />
        Back
      </button>

      <div className="mt-2 flex items-center gap-4">
        <SpotIcon src={venue.iconUrl} size={60} />
        <div className="min-w-0">
          <h2 className="text-[26px] leading-[1.1] font-medium tracking-[-0.035em]">
            {venue.name}
          </h2>
          <p className="mt-1 text-[15px] text-muted-foreground">{venue.cuisine}</p>
        </div>
      </div>

      <p className="mt-4 flex items-start gap-2 text-[15px] leading-snug">
        <MapPin className="mt-px size-[18px] shrink-0 text-muted-foreground" aria-hidden />
        <span>
          {shortBuilding(venue.building)}
          {venue.floor && <span className="text-muted-foreground">, {venue.floor}</span>}
          {status && (
            <span className="block">
              <StatusText status={status} />
            </span>
          )}
        </span>
      </p>

      <DirectionButtons links={venueLinks(venue.id)} />

      {(venue.isHalalCertified ? venue.halalNotes : !restaurant) && (
        <p
          className={cn(
            "mt-5 rounded-[18px] px-4 py-3.5 text-[15px] leading-relaxed",
            venue.isHalalCertified ? "bg-open/10" : "bg-muted text-muted-foreground",
          )}
        >
          {venue.halalNotes ??
            "Meat here isn’t certified halal. There may be vegetarian and seafood options."}
        </p>
      )}

      {restaurant ? (
        <div className="mt-6">
          <h3 className="text-[19px] font-medium tracking-[-0.02em]">Halal food today</h3>
          {restaurant.categories.map((c) => (
            <div key={c.name} className="mt-3">
              <p className="text-[15px] text-muted-foreground">
                {c.name.replace(/\s*\(.*\)$/, "")}
              </p>
              <ul className="divide-y">
                {c.items.map((item, i) => {
                  const info = item.nutritionKey ? (nutrition[item.nutritionKey] ?? null) : null;
                  return (
                    <li key={`${item.name}-${i}`}>
                      <DishRow
                        name={item.name}
                        restaurant={restaurant.name}
                        info={info}
                        compact
                        onOpen={() => setDish({ name: item.name, spot: restaurant, info })}
                      />
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        venue.isHalalCertified &&
        !venue.halalShort && (
          <p className="mt-5 text-[15px] leading-relaxed text-muted-foreground">
            No halal menu is posted here today. Ask at the counter before you order.
          </p>
        )
      )}

      <DishSheet dish={dish} onClose={() => setDish(null)} showMap={false} />
    </div>
  );
}
