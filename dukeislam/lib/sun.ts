/** Center of West Campus, by Duke Chapel. */
export const DUKE = { lat: 36.0014, lng: -78.9382 };

const rad = Math.PI / 180;

/** Sun's altitude above the horizon in degrees at Duke (negative = below). */
export function sunAltitude(ms: number, lat = DUKE.lat, lng = DUKE.lng): number {
  const d = ms / 86_400_000 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * d) * rad;
  const q = 280.459 + 0.98564736 * d;
  const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const e = (23.439 - 3.6e-7 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
  const dec = Math.asin(Math.sin(e) * Math.sin(l));
  const hour = (((18.697374558 + 24.06570982441908 * d) % 24) * 15 + lng) * rad - ra;
  const p = lat * rad;
  return (
    Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(hour)) / rad
  );
}

export type SkyPhase = "night" | "golden" | "day";

export function skyPhase(altitude: number): SkyPhase {
  if (altitude < -6) return "night";
  if (altitude < 7) return "golden";
  return "day";
}

/** Great-circle bearing to the Kaaba, degrees clockwise from true north. */
export function qiblaBearing(lat = DUKE.lat, lng = DUKE.lng): number {
  const kLat = 21.4225 * rad;
  const dLng = (39.8262 - lng) * rad;
  const p = lat * rad;
  const y = Math.sin(dLng);
  const x = Math.cos(p) * Math.tan(kLat) - Math.sin(p) * Math.cos(dLng);
  return (Math.atan2(y, x) / rad + 360) % 360;
}

/** Great-circle distance to the Kaaba. */
export function milesToMakkah(lat: number, lng: number): number {
  const kLat = 21.4225 * rad;
  const p = lat * rad;
  const h =
    Math.sin((kLat - p) / 2) ** 2 +
    Math.cos(p) * Math.cos(kLat) * Math.sin(((39.8262 - lng) * rad) / 2) ** 2;
  return 2 * 3958.8 * Math.asin(Math.sqrt(h));
}
