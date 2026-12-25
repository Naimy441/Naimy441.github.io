"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, ChevronRight, MapPin, Search, SearchX, UtensilsCrossed, X } from "lucide-react";
import { OpenBadge } from "@/components/open-badge";
import { cn, slugify } from "@/lib/utils";
import { isOpenNow } from "@/lib/hours";
import { useMounted } from "@/hooks/use-mounted";
import type { HalalMenu, MenuItem, NutritionInfo, Restaurant } from "@/lib/types";
import { ItemDetail } from "./item-detail";

const noopSubscribe = () => () => {};

interface Props {
  menu: HalalMenu;
  nutrition: Record<string, NutritionInfo>;
}

export function FoodExplorer({ menu, nutrition }: Props) {
  // The home page search and "Open now" link land here as ?q= and ?open=1.
  const search = useSyncExternalStore(noopSubscribe, () => window.location.search, () => "");
  const params = new URLSearchParams(search);
  const [queryState, setQuery] = useState<string | null>(null);
  const query = queryState ?? params.get("q") ?? "";
  const [activeRestaurant, setActiveRestaurant] = useState<string | null>(null);
  const [openState, setOpenOnly] = useState<boolean | null>(null);
  const openOnly = openState ?? params.get("open") === "1";
  const [selected, setSelected] = useState<{ item: MenuItem; restaurant: string } | null>(null);
  const mounted = useMounted();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = menu.restaurants
      .filter((r) => (activeRestaurant ? r.name === activeRestaurant : true))
      .filter((r) => (openOnly ? isOpenNow(r.openRanges) === true : true))
      .map((r) => {
        if (!q) return r;
        const categories = r.categories
          .map((c) => ({
            ...c,
            items: c.items.filter(
              (i) =>
                i.name.toLowerCase().includes(q) ||
                c.name.toLowerCase().includes(q) ||
                r.name.toLowerCase().includes(q)
            ),
          }))
          .filter((c) => c.items.length > 0);
        return { ...r, categories, itemCount: categories.reduce((n, c) => n + c.items.length, 0) };
      })
      .filter((r) => r.itemCount > 0);

    if (!mounted) return rows;
    return [...rows].sort((a, b) => {
      const aOpen = isOpenNow(a.openRanges) === true ? 0 : 1;
      const bOpen = isOpenNow(b.openRanges) === true ? 0 : 1;
      return aOpen - bOpen;
    });
  }, [menu.restaurants, query, activeRestaurant, openOnly, mounted]);

  const visibleItems = filtered.reduce((n, r) => n + r.itemCount, 0);
  const filtering = query.trim().length > 0 || activeRestaurant !== null || openOnly;

  if (menu.restaurants.length === 0) {
    return (
      <div className="panel px-6 py-16 text-center">
        <UtensilsCrossed className="mx-auto size-7 text-quiet" aria-hidden />
        <p className="display mt-4 text-[26px]">No halal menus posted yet</p>
        <p className="mx-auto mt-2 max-w-sm text-[15px] text-quiet">
          Today&apos;s halal dishes show up here after the next refresh. Over breaks and holidays the dining
          halls are often quiet.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/food/map" className="pill pill-soft text-[14px]">
            <MapPin className="size-4" aria-hidden />
            Halal spots on the map
          </Link>
          <a
            href="https://github.com/Naimy441/Naimy441.github.io/raw/main/docs/outputs/halal_menus.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="pill pill-soft text-[14px]"
          >
            Last menu PDF
            <ArrowUpRight className="size-4" aria-hidden />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="sticky top-[var(--header-h)] z-20 -mx-4 px-4 pb-3 pt-1 sm:mx-0 sm:px-0">
        <div className="absolute inset-0 bg-background" aria-hidden />
        <div className="absolute inset-x-0 top-full h-4 bg-gradient-to-b from-background to-transparent" aria-hidden />
        <div className="relative space-y-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-quiet" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes or spots"
              className="glass h-12 w-full rounded-full pl-11 pr-12 text-[16px] outline-none placeholder:text-quiet focus-visible:shadow-[var(--shadow-float),0_0_0_2px_var(--ink)] [&::-webkit-search-cancel-button]:hidden"
              aria-label="Search halal food"
              enterKeyHint="search"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-quiet hover:bg-muted hover:text-ink"
                aria-label="Clear search"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <div
            className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
            role="group"
            aria-label="Filter spots"
          >
            <FilterChip active={openOnly} onClick={() => setOpenOnly(!openOnly)} tone="open">
              <span className={cn("size-1.5 rounded-full", openOnly ? "bg-white" : "bg-open")} />
              Open now
            </FilterChip>
            <FilterChip active={activeRestaurant === null} onClick={() => setActiveRestaurant(null)}>
              All spots
            </FilterChip>
            {menu.restaurants.map((r) => (
              <FilterChip
                key={r.name}
                active={activeRestaurant === r.name}
                onClick={() => setActiveRestaurant((cur) => (cur === r.name ? null : r.name))}
              >
                {r.name}
              </FilterChip>
            ))}
          </div>
        </div>
      </div>

      <p className="mb-3 mt-1 text-[13px] text-quiet tabular-nums" aria-live="polite">
        {visibleItems} {visibleItems === 1 ? "dish" : "dishes"}
        {` · ${filtered.length} ${filtered.length === 1 ? "spot" : "spots"}`}
        {filtering && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveRestaurant(null);
              setOpenOnly(false);
            }}
            className="ml-2 font-medium text-brand"
          >
            Clear filters
          </button>
        )}
      </p>

      {filtered.length === 0 ? (
        <div className="panel px-6 py-14 text-center">
          <SearchX className="mx-auto size-7 text-quiet" aria-hidden />
          <p className="display mt-4 text-[26px]">Nothing matched</p>
          <p className="mt-2 text-[15px] text-quiet">Try a different search, or clear the filters.</p>
        </div>
      ) : (
        <div className="gap-6 md:columns-2">
          {filtered.map((r) => (
            <RestaurantCard
              key={r.name}
              restaurant={r}
              nutrition={nutrition}
              forceOpen={query.trim().length > 0}
              onSelect={(item) => setSelected({ item, restaurant: r.name })}
            />
          ))}
        </div>
      )}

      <ItemDetail
        open={selected !== null}
        onOpenChange={(open) => !open && setSelected(null)}
        info={selected?.item.nutritionKey ? nutrition[selected.item.nutritionKey] ?? null : null}
        itemName={selected?.item.name ?? ""}
        restaurant={selected?.restaurant ?? ""}
      />
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
  tone,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  tone?: "open";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-medium transition-[background-color,color,transform] duration-200 active:scale-95",
        active
          ? tone === "open"
            ? "bg-open text-white dark:text-[#08080f]"
            : "bg-button text-button-ink"
          : "glass text-quiet hover:text-ink"
      )}
    >
      {children}
    </button>
  );
}

function RestaurantCard({
  restaurant,
  nutrition,
  forceOpen,
  onSelect,
}: {
  restaurant: Restaurant;
  nutrition: Record<string, NutritionInfo>;
  forceOpen: boolean;
  onSelect: (item: MenuItem) => void;
}) {
  const mounted = useMounted();
  // Until someone taps, open spots show their dishes and closed ones fold away,
  // so the first screen is what you can actually eat right now.
  const [toggled, setToggled] = useState<boolean | null>(null);
  const openNow = mounted ? isOpenNow(restaurant.openRanges) : null;
  const expanded = toggled ?? openNow !== false;
  const showItems = forceOpen || expanded;
  const id = slugify(restaurant.name);

  return (
    <article id={id} className="panel mb-4 break-inside-avoid overflow-hidden md:mb-6">
      <button
        type="button"
        onClick={() => setToggled(!expanded)}
        className="tap-row flex w-full items-start gap-3 px-5 py-5 text-left sm:px-6"
        aria-expanded={showItems}
        aria-controls={`${id}-menu`}
      >
        <span className="min-w-0 flex-1">
          <h2 className="text-[19px] font-semibold leading-tight text-heading">{restaurant.name}</h2>
          <span className="mt-1 block text-[13px] text-quiet">
            {restaurant.hours ? `${restaurant.hours} · ` : ""}
            {restaurant.itemCount} {restaurant.itemCount === 1 ? "dish" : "dishes"}
          </span>
        </span>
        <OpenBadge ranges={restaurant.openRanges} className="mt-0.5" />
        <ChevronDown
          className={cn(
            "mt-1.5 size-4 shrink-0 text-quiet transition-transform duration-300 ease-out-soft",
            showItems && "rotate-180"
          )}
          aria-hidden
        />
      </button>
      {showItems && (
        <div id={`${id}-menu`} className="space-y-4 px-5 pb-5 sm:px-6">
          {restaurant.categories.map((category) => (
            <div key={category.name}>
              <p className="mb-1 text-[12px] font-medium uppercase tracking-[0.06em] text-quiet">
                {category.name}
              </p>
              <ul className="divide-y divide-line border-y border-line">
                {category.items.map((item, i) => {
                  const info = item.nutritionKey ? nutrition[item.nutritionKey] : null;
                  return (
                    <li key={`${item.name}-${i}`}>
                      <button
                        type="button"
                        onClick={() => onSelect(item)}
                        className="tap-row -mx-2 flex min-h-12 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-left text-[15px]"
                      >
                        <span>{item.name}</span>
                        <span className="flex shrink-0 items-center gap-1.5 text-[13px] text-quiet tabular-nums">
                          {info?.calories && <span>{info.calories} cal</span>}
                          <ChevronRight className="size-4" aria-hidden />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
