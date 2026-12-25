import Link from "next/link";
import { BrandLink } from "./brand";

const explore = [
  { href: "/", label: "Today" },
  { href: "/food", label: "Halal food" },
  { href: "/food/map", label: "Dining map" },
  { href: "/events", label: "Events" },
];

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
  return (
    <footer className="mt-16 pb-[calc(var(--nav-h)+8px)] md:mt-24 md:pb-0">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 border-t border-line py-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-4">
            <BrandLink />
            <p className="max-w-xs text-[15px] text-quiet">
              Prayer times, halal food and Muslim Life events at Duke, in one place.
            </p>
          </div>
          <FooterList title="Explore" items={explore} />
          <FooterList title="More" items={more} external />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-8 text-[13px] text-quiet">
          <span>© {new Date().getFullYear()} DukeIslam</span>
          <span>Not an official university website.</span>
        </div>
      </div>
    </footer>
  );
}

function FooterList({
  title,
  items,
  external = false,
}: {
  title: string;
  items: { href: string; label: string }[];
  external?: boolean;
}) {
  return (
    <div className="space-y-3">
      <p className="eyebrow">{title}</p>
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item.href}>
            {external ? (
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center text-[15px] transition-colors hover:text-brand"
              >
                {item.label}
              </a>
            ) : (
              <Link href={item.href} className="inline-flex min-h-9 items-center text-[15px] transition-colors hover:text-brand">
                {item.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
