"use client";

import { skyPhase, sunAltitude } from "./sun";
import { createStored } from "./store";

export type ThemeMode = "auto" | "light" | "dark" | "sun";

const MODES: ThemeMode[] = ["auto", "light", "dark", "sun"];

const mode = createStored<ThemeMode>("di-theme", "auto", (v): v is ThemeMode =>
  MODES.includes(v as ThemeMode)
);

export const useThemeMode = mode.use;

export function applyTheme(now = Date.now()) {
  const root = document.documentElement;
  const altitude = sunAltitude(now);
  const m = mode.get();
  const dark =
    m === "dark" ||
    (m === "auto" && matchMedia("(prefers-color-scheme: dark)").matches) ||
    (m === "sun" && altitude < -0.833);
  root.classList.toggle("dark", dark);
  root.dataset.sky = skyPhase(altitude);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", dark ? "#070b18" : "#f4f6fa");
}

export function setThemeMode(next: ThemeMode) {
  mode.set(next);
  applyTheme();
}
