"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { inkTo, PEN_LENGTH } from "@/lib/pen";
import { navLinks } from "./nav-links";

/** The finished D from the header's animation */
const LOGO = inkTo(PEN_LENGTH);

const more = [
  {
    href: "https://github.com/Naimy441/Naimy441.github.io/raw/main/docs/outputs/halal_menus.pdf",
    label: "Menus PDF",
  },
  {
    href: "https://github.com/Naimy441/Naimy441.github.io/raw/main/docs/outputs/muslim_calendar.pdf",
    label: "Events PDF",
  },
  { href: "https://github.com/Naimy441/Naimy441.github.io", label: "GitHub" },
];

export function SiteFooter() {
  const pathname = usePathname();
  // The map fills the screen, like a map app
  if (pathname === "/food/map") return null;

  return (
    <footer className="mt-24 border-t pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-10">
      <div className="wrap flex flex-col gap-8 pt-10 md:flex-row md:items-start md:justify-between">
        <div>
          <Link
            href="/"
            className="press inline-flex items-center gap-3 text-[22px] font-semibold tracking-[-0.035em]"
          >
            <svg viewBox="-8 -8 48 48" className="size-10" aria-hidden>
              <circle cx="16" cy="16" r="24" className="fill-duke" />
              <path d={LOGO} fill="#fff" />
            </svg>
            DukeIslam.org
          </Link>
          <p className="mt-3 text-[15px] text-muted-foreground">
            Made for Muslims at Duke. Not an official university website.
          </p>
          {/* A page cached in December may be opened in January */}
          <p className="mt-1 text-[15px] text-muted-foreground" suppressHydrationWarning>
            © {new Date().getFullYear()} DukeIslam.org. All rights reserved.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6 text-[15px] text-muted-foreground md:max-w-md md:justify-end">
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className="py-2 hover:text-foreground">
              {l.label}
            </Link>
          ))}
          {more.map((l) => (
            <a
              key={l.href}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 hover:text-foreground"
            >
              {l.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
