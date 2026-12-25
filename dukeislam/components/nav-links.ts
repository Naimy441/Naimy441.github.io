import { CalendarDays, Home, MapPin, UtensilsCrossed, type LucideIcon } from "lucide-react";

export interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const navLinks: NavLink[] = [
  { href: "/", label: "Today", icon: Home },
  { href: "/food", label: "Food", icon: UtensilsCrossed },
  { href: "/food/map", label: "Map", icon: MapPin },
  { href: "/events", label: "Events", icon: CalendarDays },
];

export function isNavActive(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/food") return pathname === "/food";
  return pathname.startsWith(href);
}
