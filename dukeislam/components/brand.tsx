import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** The DukeIslam mark: the script D on Duke Navy, with the wordmark beside it. */
export function BrandLink({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="DukeIslam, home"
      className={cn("group inline-flex items-center gap-2.5 rounded-full", className)}
    >
      <Image
        src="/icon-96.png"
        alt=""
        width={36}
        height={36}
        priority
        className="size-9 rounded-full shadow-[0_0_0_1px_#ffffff1f] transition-transform duration-500 ease-out-soft group-hover:-rotate-6"
      />
      <span className="text-[17px] font-semibold tracking-[-0.01em] text-heading">
        Duke<span className="serif ml-px text-[19px] font-medium italic text-royal dark:text-brand">Islam</span>
      </span>
    </Link>
  );
}
