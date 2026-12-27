import { CalendarDays, House, Map, SunMoon, UtensilsCrossed, type LucideIcon } from "lucide-react";

export interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const navLinks: NavLink[] = [
  { href: "/", label: "Home", icon: House },
  { href: "/food", label: "Food", icon: UtensilsCrossed },
  { href: "/food/map", label: "Map", icon: Map },
  { href: "/prayers", label: "Prayer", icon: SunMoon },
  { href: "/events", label: "Events", icon: CalendarDays },
];

export const isActiveLink = (href: string, pathname: string) => pathname === href;
