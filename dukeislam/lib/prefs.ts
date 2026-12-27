"use client";

import { toast } from "@/components/shell/toaster";
import type { AsrSchool } from "./prayer";
import { createStored } from "./store";

/* Saved dishes: "restaurant/dish", so a favorite is found again on any day's menu */

const isStringList = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string");

const saved = createStored<string[]>("di-saved", [], isStringList);

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export const dishKey = (restaurant: string, dish: string) => `${norm(restaurant)}/${norm(dish)}`;

export const useSaved = saved.use;

export function toggleSaved(restaurant: string, dish: string) {
  const key = dishKey(restaurant, dish);
  const list = saved.get();
  const has = list.includes(key);
  saved.set(has ? list.filter((k) => k !== key) : [...list, key]);
  buzz();
  if (has) toast("Removed from saved", { action: "Undo", onAction: () => saved.set(list) });
  else toast(`Saved. We'll flag ${dish} on days it's served.`);
}

/* Which Asr to show */

const asr = createStored<AsrSchool>(
  "di-asr",
  "standard",
  (v): v is AsrSchool => v === "standard" || v === "hanafi"
);
export const useAsrSchool = asr.use;
export const setAsrSchool = (v: AsrSchool) => {
  asr.set(v);
  buzz();
};

/** A light tap on phones that support it. */
export function buzz(ms = 8) {
  try {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    navigator.vibrate?.(ms);
  } catch {
    // Not supported
  }
}
