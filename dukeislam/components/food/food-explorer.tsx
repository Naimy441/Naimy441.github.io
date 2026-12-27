"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownWideNarrow, ChevronRight, Heart, Map, MapPin } from "lucide-react";
import { Chip, SearchField } from "@/components/shell/search-field";
import { OnSearchParams } from "@/components/shell/search-params";
import { useNowMinute } from "@/hooks/use-now";
import {
  easternMinutes,
  isServing,
  mergeRanges,
  spotStatus,
  STATUS_ORDER,
  type HourRange,
  type SpotStatus,
} from "@/lib/hours";
import { buzz, dishKey, useSaved } from "@/lib/prefs";
import type { MenuItem, NutritionInfo, QuietSpot, Spot } from "@/lib/types";
import { cn } from "@/lib/utils";
import { calories, protein, SaveButton, SpotIcon, StatusText } from "./bits";
import { DishSheet, type Dish } from "./dish-sheet";

type Sort = "spot" | "protein" | "light";

interface Props {
  spots: Spot[];
  quiet: QuietSpot[];
  nutrition: Record<string, NutritionInfo>;
}

interface Row {
  spot: Spot;
  status: SpotStatus | null;
}

export function FoodExplorer({ spots, quiet, nutrition }: Props) {
  const now = useNowMinute();
  const saved = useSaved();
  const [query, setQuery] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("spot");
  const [dish, setDish] = useState<Dish | null>(null);

  const infoOf = (item: MenuItem) =>
    item.nutritionKey ? (nutrition[item.nutritionKey] ?? null) : null;
  const openDish = (spot: Spot, item: MenuItem) =>
    setDish({ name: item.name, spot, info: infoOf(item) });

  // Every spot, soonest to eat at first
  const ordered = useMemo((): Row[] => {
    const rows = spots.map((spot) => ({
      spot,
      status: now === null ? null : spotStatus(spot.openRanges, now),
    }));
    return rows.sort((a, b) =>
      a.status && b.status
        ? STATUS_ORDER[a.status.state] - STATUS_ORDER[b.status.state] ||
          b.spot.itemCount - a.spot.itemCount
        : b.spot.itemCount - a.spot.itemCount
    );
  }, [spots, now]);

  const q = query.trim().toLowerCase();
  const visible = useMemo(() => {
    const words = q.split(/\s+/).filter(Boolean);
    return ordered
      .filter((r) => !openOnly || (r.status && isServing(r.status)))
      .map((r) => ({
        ...r,
        spot: {
          ...r.spot,
          categories: r.spot.categories
            .map((c) => ({
              ...c,
              items: c.items.filter((i) => {
                if (savedOnly && !saved.includes(dishKey(r.spot.name, i.name))) return false;
                const text = `${i.name} ${c.name} ${r.spot.name} ${r.spot.building ?? ""}`;
                return words.every((w) => text.toLowerCase().includes(w));
              }),
            }))
            .filter((c) => c.items.length > 0),
        },
      }))
      .filter((r) => r.spot.categories.length > 0);
  }, [ordered, q, openOnly, savedOnly, saved]);

  const ranked = useMemo(() => {
    if (sort === "spot") return [];
    const seen = new Set<string>();
    return visible
      .flatMap((r) =>
        r.spot.categories.flatMap((c) => c.items.map((item) => ({ ...r, item })))
      )
      .filter(({ spot, item }) => {
        const key = dishKey(spot.name, item.name);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((r) => {
        const info = r.item.nutritionKey ? nutrition[r.item.nutritionKey] : null;
        return { ...r, info, value: sort === "protein" ? protein(info) : calories(info) };
      })
      .sort((a, b) => {
        if (a.value === null || b.value === null) return Number(a.value === null) - Number(b.value === null);
        return sort === "protein" ? b.value - a.value : a.value - b.value;
      });
  }, [visible, sort, nutrition]);

  const jump = (slug: string) => {
    document.getElementById(`spot-${slug}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const onParams = (params: URLSearchParams) => {
    if (params.get("saved")) setSavedOnly(true);
    const spot = spots.find((s) => s.slug === params.get("spot"));
    if (!spot) return;
    setSort("spot");
    setQuery("");
    setOpenOnly(false);
    setSavedOnly(false);
    const name = params.get("dish");
    const item = name && spot.categories.flatMap((c) => c.items).find((i) => i.name === name);
    if (item) openDish(spot, item);
    // After the list has settled into today's order
    setTimeout(
      () => document.getElementById(`spot-${spot.slug}`)?.scrollIntoView({ block: "start" }),
      80
    );
  };

  const filtering = q !== "" || openOnly || savedOnly;
  const clear = () => {
    setQuery("");
    setOpenOnly(false);
    setSavedOnly(false);
  };

  if (spots.length === 0) {
    return (
      <>
        <p className="mt-8 max-w-lg text-[19px] leading-relaxed text-muted-foreground">
          No halal menu is posted yet today. Duke Dining’s menus are checked a few times a day, and
          dishes show up here as soon as they do.
        </p>
        <Quiet spots={quiet} title="Places that usually serve halal food" />
      </>
    );
  }

  return (
    <div className="mt-8 grid grid-cols-[minmax(0,1fr)] md:mt-12 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-16">
      <OnSearchParams onChange={onParams} />
      {/* Solid behind the header, so dishes don't show between it and the filters */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-10 h-[calc(max(12px,env(safe-area-inset-top))+58px)] bg-background md:h-[78px]" />

      <aside className="hidden lg:block">
        <div className="sticky top-24">
          <SpotNav rows={ordered} onPick={(slug) => {
            clear();
            setSort("spot");
            requestAnimationFrame(() => jump(slug));
          }} />
        </div>
      </aside>

      <div>
        <div className="sticky top-[calc(max(12px,env(safe-area-inset-top))+56px)] z-20 -mx-5 bg-background px-5 py-2.5 md:top-[76px] lg:-mx-3 lg:px-3">
          <SearchField value={query} onChange={setQuery} label="Search halal dishes" />
          <div className="no-bar -mx-5 mt-2.5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0">
            <Chip
              active={openOnly}
              onClick={() => {
                setOpenOnly((v) => !v);
                buzz();
              }}
            >
              Open now
            </Chip>
            <Chip
              active={savedOnly}
              onClick={() => {
                setSavedOnly((v) => !v);
                buzz();
              }}
            >
              <Heart className="size-4" fill={savedOnly ? "currentColor" : "none"} aria-hidden />
              Saved
            </Chip>
            <label className="press relative flex h-11 shrink-0 items-center gap-2 rounded-full bg-secondary px-4 text-[15px] font-medium hover:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-ring">
              <ArrowDownWideNarrow className="size-4" aria-hidden />
              {sort === "spot" ? "By place" : sort === "protein" ? "Most protein" : "Fewest calories"}
              <select
                aria-label="Sort dishes"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as Sort);
                  buzz();
                }}
                className="absolute inset-0 cursor-pointer opacity-0"
              >
                <option value="spot">By place</option>
                <option value="protein">Most protein</option>
                <option value="light">Fewest calories</option>
              </select>
            </label>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-[22px] font-medium tracking-[-0.03em]">
              {savedOnly && saved.length === 0
                ? "Nothing saved yet"
                : savedOnly
                  ? "None of your saved dishes are on today"
                  : q
                    ? `No halal dishes match “${query.trim()}”`
                    : "No halal places are open right now"}
            </p>
            <p className="mx-auto mt-2 max-w-sm text-[17px] text-muted-foreground">
              {savedOnly && saved.length === 0
                ? "Tap the heart on a dish and we’ll flag it on days it’s served."
                : "Try the full menu for today."}
            </p>
            <button type="button" onClick={clear} className="btn btn-quiet mt-6">
              Show everything
            </button>
          </div>
        ) : sort === "spot" ? (
          <div className="mt-6 space-y-16">
            {visible.map(({ spot, status }) => (
              <section
                key={spot.slug}
                id={`spot-${spot.slug}`}
                aria-labelledby={`h-${spot.slug}`}
                className="scroll-mt-[190px] md:scroll-mt-[210px]"
              >
                <SpotHeader spot={spot} status={status} now={now} />
                {spot.categories.map((c) => (
                  <div key={c.name} className="mt-6">
                    <h3 className="text-[15px] text-muted-foreground">
                      {c.name.replace(/\s*\(.*\)$/, "")}
                    </h3>
                    <ul className="mt-1 divide-y">
                      {c.items.map((item, i) => (
                        <li key={`${item.name}-${i}`}>
                          <DishRow
                            name={item.name}
                            restaurant={spot.name}
                            info={infoOf(item)}
                            onOpen={() => openDish(spot, item)}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            ))}
          </div>
        ) : (
          <ol className="mt-4 divide-y">
            {ranked.map(({ spot, status, item, info }) => (
              <li key={dishKey(spot.name, item.name)}>
                <DishRow
                  name={item.name}
                  restaurant={spot.name}
                  info={info}
                  lead={sort}
                  detail={
                    <>
                      {spot.name}
                      {status && (
                        <>
                          , <StatusText status={status} />
                        </>
                      )}
                    </>
                  }
                  onOpen={() => openDish(spot, item)}
                />
              </li>
            ))}
          </ol>
        )}

        {!filtering && sort === "spot" && quiet.length > 0 && (
          <Quiet spots={quiet} title="More places with halal food" />
        )}
      </div>

      <DishSheet dish={dish} onClose={() => setDish(null)} />
    </div>
  );
}

/** Desktop index of today's spots; the one you're reading is marked. */
function SpotNav({ rows, onPick }: { rows: Row[]; onPick: (slug: string) => void }) {
  const [active, setActive] = useState<string | null>(null);
  const slugs = rows.map((r) => r.spot.slug).join(" ");
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const onScroll = () => {
      let current: string | null = null;
      for (const slug of slugs.split(" ")) {
        const el = document.getElementById(`spot-${slug}`);
        if (el && el.getBoundingClientRect().top < 260) current = slug;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [slugs]);

  return (
    <nav aria-label="Places">
      <ul ref={listRef} className="no-bar -ml-3 max-h-[calc(100dvh-8rem)] overflow-y-auto pb-6">
        {rows.map(({ spot, status }) => (
          <li key={spot.slug}>
            <button
              type="button"
              onClick={() => onPick(spot.slug)}
              aria-current={active === spot.slug ? "true" : undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-[18px] px-3 py-2 text-left transition-colors hover:bg-accent/70",
                active === spot.slug && "bg-accent"
              )}
            >
              <SpotIcon src={spot.iconUrl} size={38} />
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[15px] font-medium">{spot.name}</span>
                <StatusText status={status} className="text-[13px]" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function SpotHeader({ spot, status, now }: Row & { now: number | null }) {
  return (
    <header>
      <div className="flex items-center gap-4">
        <SpotIcon src={spot.iconUrl} size={60} />
        <div className="min-w-0 flex-1">
          <h2
            id={`h-${spot.slug}`}
            className="text-[26px] leading-tight font-medium tracking-[-0.035em] md:text-[30px]"
          >
            {spot.name}
          </h2>
          <p className="mt-0.5 flex flex-wrap gap-x-3 text-[15px] text-muted-foreground">
            <StatusText status={status} />
            {spot.building && (
              <span className="flex items-center gap-1.5">
                <MapPin className="size-4" aria-hidden />
                {spot.building}
              </span>
            )}
          </p>
        </div>
        {spot.venueId && (
          <Link
            href={`/food/map?venue=${spot.venueId}`}
            aria-label={`${spot.name} on the map`}
            className="press flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary hover:bg-accent"
          >
            <Map className="size-5" aria-hidden />
          </Link>
        )}
      </div>
      {spot.openRanges && spot.openRanges.length > 0 && (
        <HoursBar ranges={spot.openRanges} now={now} text={spot.hours} />
      )}
    </header>
  );
}

const DAY_START = 6 * 60;
const DAY_END = 24 * 60;

/** The spot's opening hours laid along the day, 6 AM to midnight. */
function HoursBar({
  ranges,
  now,
  text,
}: {
  ranges: HourRange[];
  now: number | null;
  text: string;
}) {
  const pos = (m: number) =>
    ((Math.min(Math.max(m, DAY_START), DAY_END) - DAY_START) / (DAY_END - DAY_START)) * 100;
  const minute = now === null ? null : easternMinutes(now);
  const label = [...text.matchAll(/[^,]+?(?:am|pm|midnight|noon)\s*-\s*[^,]*?(?:am|pm|midnight|noon)/gi)]
    .map((m) => m[0].trim())
    .join(", ");
  return (
    <div className="mt-4">
      <div className="relative h-2 rounded-full bg-secondary" aria-hidden>
        {mergeRanges(ranges).map(([a, b]) => (
          <span
            key={a}
            className="absolute inset-y-0 rounded-full bg-primary/45"
            style={{ left: `${pos(a)}%`, width: `${pos(b) - pos(a)}%` }}
          />
        ))}
        {minute !== null && minute >= DAY_START && (
          <span
            className="absolute top-1/2 h-5 w-[3px] -translate-1/2 rounded-full bg-foreground ring-3 ring-background"
            style={{ left: `${pos(minute)}%` }}
          />
        )}
      </div>
      <p className="mt-2 text-[13px] text-muted-foreground">{label || text}</p>
    </div>
  );
}

export function DishRow({
  name,
  restaurant,
  info,
  detail,
  lead,
  compact,
  onOpen,
}: {
  name: string;
  restaurant: string;
  info: NutritionInfo | null;
  detail?: React.ReactNode;
  lead?: Sort;
  /** Facts go under the name even on wide screens */
  compact?: boolean;
  onOpen: () => void;
}) {
  const cal = calories(info);
  const pro = protein(info);
  const facts = [
    cal !== null && { key: "light", text: `${cal} cal` },
    pro !== null && { key: "protein", text: `${pro} g protein` },
  ].filter((f) => f !== false);
  if (lead === "protein") facts.reverse();

  return (
    <div className="group -mx-3 flex items-center rounded-[18px] transition-colors hover:bg-accent/60">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-[60px] min-w-0 flex-1 items-center gap-4 py-2.5 pl-3 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] leading-snug font-medium tracking-[-0.012em]">
            {name}
          </span>
          {detail && <span className="block text-[15px] text-muted-foreground">{detail}</span>}
          {facts.length > 0 && (
            <span
              className={cn("block text-[15px] text-muted-foreground", !compact && "sm:hidden")}
            >
              {facts.map((f) => f.text).join(", ")}
            </span>
          )}
        </span>
        {!compact && facts.length > 0 && (
          <span className="hidden shrink-0 gap-5 text-right text-[15px] text-muted-foreground tabular-nums sm:flex">
            {facts.map((f, i) => (
              <span key={f.key} className={cn(lead && i === 0 && "font-medium text-foreground")}>
                {f.text}
              </span>
            ))}
          </span>
        )}
      </button>
      <SaveButton restaurant={restaurant} dish={name} />
    </div>
  );
}

function Quiet({ spots, title }: { spots: QuietSpot[]; title: string }) {
  return (
    <section className="mt-20" aria-labelledby="quiet-title">
      <h2 id="quiet-title" className="text-[22px] font-medium tracking-[-0.03em]">
        {title}
      </h2>
      <p className="mt-1.5 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
        No menu is posted for these today. Ask at the counter before you order.
      </p>
      <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-x-10 sm:grid-cols-2">
        {spots.map((s) => (
          <li key={s.venueId} className="border-b">
            <Link
              href={`/food/map?venue=${s.venueId}`}
              className="-mx-3 flex min-h-16 items-center gap-3.5 rounded-[18px] px-3 transition-colors hover:bg-accent/60"
            >
              <SpotIcon src={s.iconUrl} size={40} />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-[17px] font-medium tracking-tight">
                  {s.name}
                </span>
                <span className="block truncate text-[15px] text-muted-foreground">
                  {s.note ? `${s.note}, ${s.building}` : s.building}
                </span>
              </span>
              <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
