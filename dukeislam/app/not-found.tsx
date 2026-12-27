import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="wrap flex min-h-[72dvh] flex-col justify-center pt-28 pb-10">
      <h1 className="text-[clamp(2.5rem,8vw,4.5rem)] leading-[1.02] font-medium tracking-[-0.045em]">
        This page isn&apos;t here
      </h1>
      <p className="mt-5 max-w-md text-[17px] text-muted-foreground">
        The link may be old. The home page has open halal places, prayer times and upcoming events.
      </p>
      <div className="mt-8 flex flex-wrap gap-2.5">
        <Link href="/" className="btn btn-main">
          Go to Today
        </Link>
        <Link href="/food" className="btn btn-quiet">
          Find halal food
        </Link>
      </div>
    </div>
  );
}
