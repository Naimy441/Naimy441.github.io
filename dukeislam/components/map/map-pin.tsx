"use client";

import { useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Marker, type Map as MapLibre } from "maplibre-gl";
import { Building, Utensils } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Pin {
  key: string;
  kind: "food" | "prayer";
  at: [number, number];
  name: string;
  /** "8 halal spots", "Prayer space" */
  detail: string;
  /** A picture for the badge, in place of the icon */
  logo?: string;
  /** Nothing halal that we know of */
  quiet?: boolean;
  active: boolean;
  nameAbove?: boolean;
  onClick: () => void;
}

/** A pin drawn by React inside a MapLibre marker. */
export function MapPin({ map, pin }: { map: MapLibre; pin: Pin }) {
  const el = useMemo(() => document.createElement("div"), []);
  const [lng, lat] = pin.at;
  const above = pin.nameAbove;

  useEffect(() => {
    // Centers the badge on the building, with the words above or below
    const marker = new Marker({
      element: el,
      anchor: above ? "bottom" : "top",
      offset: [0, above ? 21 : -21],
    })
      .setLngLat([lng, lat])
      .addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, el, lng, lat, above]);

  const Icon = pin.kind === "food" ? Utensils : Building;
  return createPortal(
    <button
      type="button"
      aria-pressed={pin.active}
      onClick={(e) => {
        e.stopPropagation();
        pin.onClick();
      }}
      className={cn(
        "map-pin",
        `is-${pin.kind}`,
        pin.active && "is-active",
        pin.quiet && "is-quiet",
        above && "is-above",
        pin.logo && "has-logo",
      )}
    >
      <span className="map-pin-badge">
        {pin.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pin.logo} alt="" className="size-[34px]" />
        ) : (
          <Icon className="size-5" strokeWidth={2.2} aria-hidden />
        )}
      </span>
      <span className="map-pin-name">{pin.name}</span>
      {pin.detail && <span className="map-pin-detail">{pin.detail}</span>}
    </button>,
    el,
  );
}
