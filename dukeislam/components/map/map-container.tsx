"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { Map as MapLibre, Marker, setWorkerUrl } from "maplibre-gl";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { OnSearchParams } from "@/components/shell/search-params";
import { Segmented } from "@/components/shell/segmented";
import { toast } from "@/components/shell/toaster";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useNowMinute } from "@/hooks/use-now";
import { isServing, STATUS_ORDER } from "@/lib/hours";
import { campusStyle, type Lit } from "@/lib/map-style";
import { bearingAt, EAST_BEARING, frame, groupByBuilding, WEST_BEARING } from "@/lib/map-view";
import { buildingAt, PRAYER_PLACES, venueBuilding, type BuildingId } from "@/lib/places";
import { buzz } from "@/lib/prefs";
import type { EnrichedDiningVenue, MuslimEvent, NutritionInfo } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  MapSearch,
  PrayerDetail,
  PrayerList,
  VenueDetail,
  VenueList,
  venueStatus,
  type MapFilters,
} from "./map-panel";
import { MapPin, type Pin } from "./map-pin";
import { MapCredit, MapSheet, type SheetStop } from "./map-sheet";

// A copy of node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs. Copy it again
// whenever maplibre-gl is upgraded: the two must be the same version.
setWorkerUrl("/maplibre-gl-worker.mjs");

type Box = [[number, number], [number, number]];
type Campus = "west" | "east";
/** What each side of campus frames when you jump to it */
const CAMPUS: Record<Campus, { points: [number, number][]; bearing: number }> = {
  west: {
    points: (["chapel", "perkins", "bryan", "brodhead", "few-gg", "mcclendon"] as const).map(
      buildingAt,
    ),
    bearing: WEST_BEARING,
  },
  east: {
    points: [
      [-78.9172, 36.0048],
      [-78.9112, 36.0092],
    ],
    bearing: EAST_BEARING,
  },
};
const BOUNDS: Box = [
  [-78.9525, 35.9905],
  [-78.9065, 36.0135],
];

const DEFAULTS: MapFilters = { query: "", halal: false, open: false };

const hasHalal = (v: EnrichedDiningVenue) => v.isHalalCertified || Boolean(v.liveRestaurant);

interface Props {
  venues: EnrichedDiningVenue[];
  nutrition: Record<string, NutritionInfo>;
  jumuah: MuslimEvent[];
}

const isDark = () => document.documentElement.classList.contains("dark");

export function MapContainer({ venues, nutrition, jumuah }: Props) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const now = useNowMinute();
  const boxRef = useRef<HTMLDivElement>(null);
  const youRef = useRef<Marker | null>(null);
  /** Where to look, kept for a map that is still being made when a link opens a place */
  const aimRef = useRef<{ center: [number, number]; zoom: number } | null>(null);

  const [filters, setFilters] = useState<MapFilters>(DEFAULTS);
  const [venueId, setVenueId] = useState<string | null>(null);
  const [buildingId, setBuildingId] = useState<BuildingId | null>(null);
  const [stop, setStop] = useState<SheetStop>("peek");
  const [prayerId, setPrayerId] = useState<string | null>(null);
  const [campus, setCampus] = useState<Campus>("west");
  const [map, setMap] = useState<MapLibre | null>(null);
  const [locating, setLocating] = useState(false);

  const venue = venues.find((v) => v.id === venueId) ?? null;
  const prayer = PRAYER_PLACES.find((p) => p.id === prayerId) ?? null;
  const prayerPlaces = useMemo(() => {
    const words = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
    return PRAYER_PLACES.filter((p) =>
      words.every((w) => `${p.name} ${p.where} pray prayer jumuah`.toLowerCase().includes(w)),
    );
  }, [filters.query]);

  const filtered = useMemo(() => {
    const words = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
    return venues
      .filter((v) => {
        if (filters.halal && !hasHalal(v)) return false;
        const status = venueStatus(v, now);
        if (filters.open && !(status && isServing(status))) return false;
        const text = [
          v.name,
          v.cuisine,
          v.building,
          ...(v.liveRestaurant?.categories.flatMap((c) => c.items.map((i) => i.name)) ?? []),
        ]
          .join(" ")
          .toLowerCase();
        return words.every((w) => text.includes(w));
      })
      .sort((a, b) => {
        const rank = (v: EnrichedDiningVenue) => {
          const s = venueStatus(v, now);
          return s ? STATUS_ORDER[s.state] : v.isHalalCertified ? 4 : 5;
        };
        return rank(a) - rank(b);
      });
  }, [venues, filters, now]);

  const groups = useMemo(() => groupByBuilding(filtered), [filtered]);
  const building = groups.find((g) => g.id === buildingId) ?? null;
  const listed = building
    ? building.venues.toSorted((a, b) => filtered.indexOf(a) - filtered.indexOf(b))
    : filtered;

  /** Room taken by the panel, or by the header and sheet on a phone */
  const inset = useCallback(
    (sheet: "peek" | "half") =>
      isDesktop
        ? { left: 430, top: 96, right: 40, bottom: 40 }
        : {
            left: 24,
            top: 128,
            right: 24,
            bottom: sheet === "half" ? Math.round(window.innerHeight * 0.6) : 270,
          },
    [isDesktop],
  );

  const flyTo = useCallback(
    (center: [number, number], zoom = isDesktop ? 17.4 : 16.8) => {
      setCampus(center[0] > -78.925 ? "east" : "west");
      aimRef.current = { center, zoom };
      map?.flyTo({
        center,
        zoom,
        bearing: bearingAt(center[0]),
        padding: inset("half"),
        duration: 800,
      });
    },
    [map, inset, isDesktop],
  );

  const select = useCallback(
    (next: { venue?: string; building?: BuildingId; prayer?: string }, at: [number, number]) => {
      setVenueId(next.venue ?? null);
      setBuildingId(next.building ?? null);
      setPrayerId(next.prayer ?? null);
      setStop("half");
      buzz();
      flyTo(at);
    },
    [flyTo],
  );

  const openVenue = useCallback(
    (v: EnrichedDiningVenue) => {
      const id = venueBuilding(v);
      const shared = venues.filter((x) => venueBuilding(x) === id).length > 1;
      select({ venue: v.id, building: shared ? id : undefined }, buildingAt(id));
    },
    [select, venues],
  );

  const openPrayer = useCallback(
    (id: string) => {
      const p = PRAYER_PLACES.find((x) => x.id === id);
      if (p) select({ prayer: id }, buildingAt(p.building));
    },
    [select],
  );

  const openBuilding = (id: BuildingId) => {
    const p = PRAYER_PLACES.find((x) => x.building === id);
    if (p) return openPrayer(p.id);
    const g = groups.find((x) => x.id === id);
    if (g?.venues.length === 1) openVenue(g.venues[0]);
    else if (g) select({ building: id }, buildingAt(id));
  };

  const lit = useMemo((): Lit => {
    const buildings = (ok: (v: EnrichedDiningVenue) => boolean) => [
      ...new Set(venues.filter(ok).map(venueBuilding)),
    ];
    return {
      halal: buildings(hasHalal),
      prayer: PRAYER_PLACES.map((p) => p.building),
    };
  }, [venues]);

  const lookAt = (to: Campus) => ({
    ...frame(CAMPUS[to].points, CAMPUS[to].bearing, inset("peek"), {
      width: boxRef.current?.clientWidth ?? 0,
      height: boxRef.current?.clientHeight ?? 0,
    }),
    padding: inset("peek"),
  });
  const firstStyle = useEffectEvent(() => campusStyle(isDark(), lit));
  const takeAim = useEffectEvent((m: MapLibre) => {
    const aim = aimRef.current;
    m.jumpTo(
      aim ? { ...aim, bearing: bearingAt(aim.center[0]), padding: inset("half") } : lookAt("west"),
    );
  });
  const onBuildingClick = useEffectEvent((id: BuildingId) => openBuilding(id));

  useEffect(() => {
    if (!boxRef.current) return;
    const m = new MapLibre({
      container: boxRef.current,
      style: firstStyle(),
      minZoom: 13.5,
      maxZoom: 19.5,
      maxBounds: BOUNDS,
      // Locked facing the Chapel, which is how people picture West Campus
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: false,
    });
    m.touchZoomRotate.disableRotation();
    m.keyboard.disableRotation();
    takeAim(m);
    setMap(m);

    m.on("click", "building", (e) => {
      const id = e.features?.[0]?.properties?.id;
      if (id) onBuildingClick(id as BuildingId);
    });
    m.on("mousemove", "building", (e) => {
      m.getCanvas().style.cursor = e.features?.[0]?.properties?.id ? "pointer" : "";
    });
    m.on("mouseleave", "building", () => (m.getCanvas().style.cursor = ""));

    return () => {
      m.remove();
      setMap(null);
      youRef.current = null;
    };
  }, []);

  // Repaints when the site's theme changes, or a new menu lands
  useEffect(() => {
    if (!map) return;
    let dark = isDark();
    const paint = () => map.setStyle(campusStyle(dark, lit));
    map.once("load", paint);
    const watch = new MutationObserver(() => {
      if (isDark() === dark) return;
      dark = isDark();
      paint();
    });
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      map.off("load", paint);
      watch.disconnect();
    };
  }, [map, lit]);

  const shownPrayer = filters.open ? [] : prayerPlaces;
  const pins: Pin[] = [
    ...groups
      // One pin a building: where people pray and eat, the prayer pin speaks for both
      .filter((g) => !shownPrayer.some((p) => p.building === g.id))
      .map((g): Pin => {
        const halal = g.venues.filter(hasHalal);
        const serving = g.venues.filter((v) => v.liveRestaurant);
        const open = serving.filter((v) => {
          const s = venueStatus(v, now);
          return s !== null && isServing(s);
        }).length;
        const only = g.venues.length === 1 ? g.venues[0] : null;
        return {
          key: g.id,
          kind: "food",
          at: buildingAt(g.id),
          name: only ? only.name : g.name,
          detail:
            halal.length === 0
              ? ""
              : only
                ? serving.length === 0
                  ? (only.halalShort ?? "Halal options")
                  : open
                    ? "Open now"
                    : "Closed now"
                : open
                  ? `${open} halal open`
                  : halal.length === 1
                    ? halal[0].name
                    : `${halal.length} halal places`,
          quiet: halal.length === 0,
          active: g.id === buildingId || g.venues.some((v) => v.id === venueId),
          onClick: () => openBuilding(g.id),
        };
      }),
    ...shownPrayer.map((p): Pin => ({
      key: p.id,
      kind: "prayer",
      at: buildingAt(p.building),
      name: p.name,
      nameAbove: p.nameAbove,
      logo: p.logo,
      detail: [
        "Prayer",
        ...venues.filter((v) => venueBuilding(v) === p.building && hasHalal(v)).map((v) => v.name),
      ]
        .join(", ")
        .replace(/^Prayer$/, "Prayer space"),
      active: p.id === prayerId,
      onClick: () => openPrayer(p.id),
    })),
  ];

  const goTo = (to: Campus) => {
    setVenueId(null);
    setBuildingId(null);
    setPrayerId(null);
    setStop("peek");
    setCampus(to);
    buzz();
    map?.flyTo({ ...lookAt(to), duration: 900 });
  };

  const locate = () => {
    if (!navigator.geolocation) {
      toast("This browser can’t share your location.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        if (!map) return;
        const at: [number, number] = [coords.longitude, coords.latitude];
        const onMap =
          at[0] > BOUNDS[0][0] &&
          at[0] < BOUNDS[1][0] &&
          at[1] > BOUNDS[0][1] &&
          at[1] < BOUNDS[1][1];
        if (!onMap) {
          toast("You’re off campus right now.");
          return;
        }
        if (!youRef.current) {
          const el = document.createElement("div");
          el.className = "map-you";
          youRef.current = new Marker({ element: el }).setLngLat(at).addTo(map);
        } else youRef.current.setLngLat(at);
        flyTo(at, 17.2);
      },
      () => {
        setLocating(false);
        toast("Location is off. Turn it on for this site to see where you are.");
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const back = () => {
    setVenueId(null);
    setPrayerId(null);
    if (!buildingId) setStop("half");
  };

  const search = (
    <MapSearch
      filters={filters}
      onChange={(f) => {
        setFilters(f);
        setVenueId(null);
        setBuildingId(null);
        setPrayerId(null);
        if (f.query) setStop("full");
      }}
      onFocus={() => setStop("full")}
    />
  );
  const content = prayer ? (
    <PrayerDetail
      key={prayer.id}
      place={prayer}
      events={jumuah}
      now={now}
      onBack={back}
      food={venues.filter((v) => venueBuilding(v) === prayer.building)}
      onPick={openVenue}
    />
  ) : venue ? (
    <VenueDetail key={venue.id} venue={venue} now={now} nutrition={nutrition} onBack={back} />
  ) : (
    <>
      {!building && shownPrayer.length > 0 && (
        <PrayerList places={shownPrayer} onPick={openPrayer} />
      )}
      <VenueList
        heading={!building && shownPrayer.length > 0}
        venues={listed}
        building={building?.name ?? null}
        now={now}
        onPick={openVenue}
        onClearBuilding={() => setBuildingId(null)}
        onReset={() => {
          setFilters(DEFAULTS);
          setBuildingId(null);
        }}
      />
    </>
  );
  const viewKey = `${venueId ?? ""}/${buildingId ?? ""}/${prayerId ?? ""}`;
  const round =
    "press glass pointer-events-auto flex size-12 items-center justify-center rounded-full text-foreground";

  return (
    <div className="absolute inset-0">
      <OnSearchParams
        onChange={(params) => {
          const place = params.get("place");
          if (place) return openPrayer(place);
          const v = venues.find((x) => x.id === params.get("venue"));
          if (!v) return;
          openVenue(v);
        }}
      />
      <div ref={boxRef} className="size-full bg-[#eef1f7] dark:bg-[#0c1222]" />
      {map && pins.map((pin) => <MapPin key={pin.key} map={map} pin={pin} />)}

      <Segmented
        label="Campus"
        options={[
          { value: "west", label: "West" },
          { value: "east", label: "East" },
        ]}
        value={campus}
        onChange={goTo}
        className="glass absolute top-[72px] left-5 z-20 w-44 md:top-[84px] md:left-[428px]"
      />

      {isDesktop && (
        <section
          aria-label="Places"
          className="absolute top-[84px] bottom-5 left-5 z-20 flex w-[388px] flex-col overflow-hidden rounded-[28px] bg-background shadow-(--lift) ring-1 ring-border"
        >
          <div className="shrink-0 px-5 pt-5 pb-3">{search}</div>
          <div
            key={viewKey}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5"
          >
            {content}
          </div>
        </section>
      )}

      <div className="pointer-events-none absolute top-[76px] right-4 z-20 flex flex-col items-end gap-2.5 md:top-auto md:right-5 md:bottom-7">
        <button
          type="button"
          onClick={locate}
          disabled={locating}
          aria-label="Show where I am"
          className={round}
        >
          <LocateFixed className={cn("size-5", locating && "animate-pulse")} aria-hidden />
        </button>
        <div className="glass pointer-events-auto hidden flex-col rounded-full md:flex">
          <button
            type="button"
            onClick={() => map?.zoomIn()}
            aria-label="Zoom in"
            className="press flex size-12 items-center justify-center"
          >
            <Plus className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => map?.zoomOut()}
            aria-label="Zoom out"
            className="press flex size-12 items-center justify-center"
          >
            <Minus className="size-5" aria-hidden />
          </button>
        </div>
      </div>

      {isDesktop && <MapCredit className="right-5 bottom-1.5" />}
      {!isDesktop && (
        <MapSheet stop={stop} onStop={setStop} head={search} resetKey={viewKey}>
          {content}
        </MapSheet>
      )}
    </div>
  );
}
