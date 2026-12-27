"use client";

import { useEffect, useRef, useState } from "react";
import { DUKE, milesToMakkah, qiblaBearing } from "@/lib/sun";

/**
 * Compasses read magnetic north, about 9° west of true north in Durham.
 * That offset only holds nearby, so further away we use the raw reading.
 */
const DECLINATION = -9;
const NEAR_DURHAM_DEG = 3;

type OrientationEvent = DeviceOrientationEvent & {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
};
type OrientationCtor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

/** Shortest turn from a to b, -180 to 180. */
export const turn = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

export interface Place {
  bearing: number;
  miles: number;
  /** false when location was refused and we fell back to campus */
  exact: boolean;
  nearDurham: boolean;
}

const placeAt = (lat: number, lng: number, exact: boolean): Place => ({
  bearing: qiblaBearing(lat, lng),
  miles: milesToMakkah(lat, lng),
  exact,
  nearDurham:
    Math.abs(lat - DUKE.lat) < NEAR_DURHAM_DEG && Math.abs(lng - DUKE.lng) < NEAR_DURHAM_DEG,
});

const locate = () =>
  new Promise<Place>((resolve) => {
    const campus = () => resolve(placeAt(DUKE.lat, DUKE.lng, false));
    if (!navigator.geolocation) return campus();
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve(placeAt(coords.latitude, coords.longitude, true)),
      campus,
      { timeout: 10_000, maximumAge: 600_000 }
    );
  });

export function useQibla() {
  const [busy, setBusy] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [compass, setCompass] = useState<"waiting" | "on" | "none">("waiting");
  /** Counts past 360 instead of wrapping, so the dial never spins the long way round */
  const [heading, setHeading] = useState(0);
  const [shaky, setShaky] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    if (!place) return;
    const offset = place.nearDurham ? DECLINATION : 0;
    let got = false;
    const onMove = (e: OrientationEvent) => {
      const magnetic =
        e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null);
      if (magnetic === null) return;
      if (!got) {
        got = true;
        setCompass("on");
      }
      const accuracy = e.webkitCompassAccuracy;
      setShaky(accuracy !== undefined && (accuracy < 0 || accuracy > 25));
      // The reading is for the top of the phone, not the top of a rotated screen
      const step = turn(last.current, magnetic + offset + (screen.orientation?.angle ?? 0));
      if (Math.abs(step) < 0.4) return;
      last.current += step;
      setHeading(last.current);
    };
    const type =
      "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    window.addEventListener(type, onMove as EventListener);
    const id = setTimeout(() => !got && setCompass("none"), 2500);
    return () => {
      window.removeEventListener(type, onMove as EventListener);
      clearTimeout(id);
    };
  }, [place]);

  const start = async () => {
    setBusy(true);
    try {
      // iPhones only allow this question straight after a tap, so it goes first
      const ctor = window.DeviceOrientationEvent as OrientationCtor | undefined;
      await ctor?.requestPermission?.();
    } catch {
      // No compass: the dial still shows the bearing
    }
    setPlace(await locate());
    setBusy(false);
  };

  return { start, busy, place, compass, heading, shaky };
}
