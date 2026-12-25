import Link from "next/link";
import { cn } from "@/lib/utils";

/** An eight-pointed star: two squares, one turned 45°, drawn as a single line. */
export function StarMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none">
      <defs>
        <linearGradient id="star-ink" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#39eedf" />
          <stop offset=".35" stopColor="#5ba0fe" />
          <stop offset=".7" stopColor="#bd7fff" />
          <stop offset="1" stopColor="#f874b6" />
        </linearGradient>
      </defs>
      <path
        d="M16 3.5l3.7 3.4h5.4v5.4l3.4 3.7-3.4 3.7v5.4h-5.4L16 28.5l-3.7-3.4H6.9v-5.4L3.5 16l3.4-3.7V6.9h5.4z"
        stroke="url(#star-ink)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="3.2" fill="url(#star-ink)" />
    </svg>
  );
}

export function BrandLink({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="Duke Islam, home"
      className={cn("group inline-flex items-center gap-2.5 rounded-full", className)}
    >
      <span className="flex size-9 items-center justify-center rounded-full bg-[#0e1016] shadow-[inset_0_0_0_1px_#ffffff1f] transition-transform duration-500 ease-out-soft group-hover:rotate-45">
        <StarMark className="size-6" />
      </span>
      <span className="text-[16px] font-medium tracking-[-0.02em]">Duke Islam</span>
    </Link>
  );
}
