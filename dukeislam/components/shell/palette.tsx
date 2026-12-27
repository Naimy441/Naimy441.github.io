"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { CalendarDays, CornerDownLeft, Search, Store, UtensilsCrossed, X } from "lucide-react";
import type { SearchIndex } from "@/lib/search";
import { cn } from "@/lib/utils";
import { navLinks } from "../nav-links";

let isOpen = false;
const listeners = new Set<() => void>();
const setOpen = (v: boolean) => {
  isOpen = v;
  listeners.forEach((l) => l());
};
export const openPalette = () => setOpen(true);

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

interface Result {
  id: string;
  group: string;
  title: string;
  detail?: string;
  href: string;
  icon: typeof Search;
}

export function Palette() {
  const open = useSyncExternalStore(
    subscribe,
    () => isOpen,
    () => false
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest?.(
        "input, textarea, select, [contenteditable]"
      );
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(!isOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#050a1a]/35 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-3 top-[max(12px,env(safe-area-inset-top))] z-50 mx-auto flex max-h-[min(620px,calc(100dvh-24px))] max-w-2xl flex-col overflow-hidden rounded-[28px] bg-popover text-popover-foreground shadow-2xl ring-1 ring-border outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-4 md:top-[12vh]"
        >
          <Dialog.Title className="sr-only">Search DukeIslam</Dialog.Title>
          <PaletteBody />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Matches when every word is somewhere in the text. */
const matches = (text: string, words: string[]) => {
  const t = text.toLowerCase();
  return words.every((w) => t.includes(w));
};

function PaletteBody() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [failed, setFailed] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/search")
      .then((r) => (r.ok ? (r.json() as Promise<SearchIndex>) : Promise.reject(new Error())))
      .then((data) => live && setIndex(data))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const results = useMemo((): Result[] => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const pages: Result[] = navLinks
      .filter((l) => matches(l.label, words))
      .map((l) => ({
        id: l.href,
        group: "Go to",
        title: l.label,
        href: l.href,
        icon: l.icon,
      }));
    if (!index) return pages;

    const spots: Result[] = index.spots
      .filter((s) => matches(`${s.name} ${s.building ?? ""}`, words))
      .map((s) => ({
        id: `spot-${s.slug}`,
        group: words.length ? "Places" : "Serving halal today",
        title: s.name,
        detail: [s.building, `${s.count} halal ${s.count === 1 ? "dish" : "dishes"}`]
          .filter(Boolean)
          .join(", "),
        href: `/food?spot=${s.slug}`,
        icon: Store,
      }));
    if (words.length === 0) return [...pages, ...spots.slice(0, 5)];

    const dishes: Result[] = index.dishes
      .filter((d) => matches(`${d.name} ${d.spot}`, words))
      .slice(0, 12)
      .map((d) => ({
        id: `dish-${d.slug}-${d.name}`,
        group: "On the menu today",
        title: d.name,
        detail: d.calories ? `${d.spot}, ${d.calories} cal` : d.spot,
        href: `/food?spot=${d.slug}&dish=${encodeURIComponent(d.name)}`,
        icon: UtensilsCrossed,
      }));
    const events: Result[] = index.events
      .filter((e) => matches(`${e.title} ${e.location} ${e.when}`, words))
      .slice(0, 6)
      .map((e) => ({
        id: `event-${e.id}`,
        group: "Events",
        title: e.title,
        detail: e.when,
        href: `/events?event=${encodeURIComponent(e.id)}`,
        icon: CalendarDays,
      }));
    return [...dishes, ...spots.slice(0, 5), ...events, ...pages];
  }, [index, query]);

  const go = (r: Result) => {
    setOpen(false);
    router.push(r.href);
  };

  const move = (next: number) => {
    const clamped = (next + results.length) % Math.max(results.length, 1);
    setActive(clamped);
    listRef.current
      ?.querySelector(`[data-index="${clamped}"]`)
      ?.scrollIntoView({ block: "nearest" });
  };

  return (
    <>
      <div className="flex items-center gap-3 border-b px-5">
        <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <input
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              move(active + 1);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              move(active - 1);
            } else if (e.key === "Enter" && results[active]) {
              e.preventDefault();
              go(results[active]);
            }
          }}
          role="combobox"
          aria-expanded
          aria-controls="palette-results"
          aria-activedescendant={results[active] ? `palette-${active}` : undefined}
          aria-label="Search dishes, places and events"
          placeholder="Search dishes, places and events"
          enterKeyHint="go"
          autoComplete="off"
          className="h-16 min-w-0 flex-1 bg-transparent text-lg tracking-tight outline-none placeholder:text-muted-foreground"
        />
        <Dialog.Close
          aria-label="Close search"
          className="press -mr-2 flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <X className="size-5" aria-hidden />
        </Dialog.Close>
      </div>

      <div
        ref={listRef}
        id="palette-results"
        role="listbox"
        aria-label="Results"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2"
      >
        {results.map((r, i) => (
          <div key={r.id} role="presentation">
            {r.group !== results[i - 1]?.group && (
              <p className="px-3 pt-3 pb-1.5 text-[13px] font-medium text-muted-foreground">
                {r.group}
              </p>
            )}
            <button
              type="button"
              role="option"
              id={`palette-${i}`}
              data-index={i}
              aria-selected={i === active}
              tabIndex={-1}
              onPointerMove={() => setActive(i)}
              onClick={() => go(r)}
              className={cn(
                "flex min-h-14 w-full items-center gap-3.5 rounded-2xl px-3 py-2 text-left",
                i === active && "bg-accent"
              )}
            >
              <r.icon className="size-[18px] shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{r.title}</span>
                {r.detail && (
                  <span className="block truncate text-[13px] text-muted-foreground">
                    {r.detail}
                  </span>
                )}
              </span>
              {i === active && (
                <CornerDownLeft
                  className="hidden size-4 shrink-0 text-muted-foreground md:block"
                  aria-hidden
                />
              )}
            </button>
          </div>
        ))}
        {results.length === 0 && (
          <p className="px-6 py-14 text-center text-[15px] text-muted-foreground">
            {failed
              ? "Search couldn’t load. Check your connection and try again."
              : index
                ? `Nothing on today’s menu or calendar matches “${query}”.`
                : "Loading today’s menu…"}
          </p>
        )}
      </div>
    </>
  );
}
