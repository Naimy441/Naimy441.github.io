"use client";

import type { ReactNode } from "react";
import { Dialog } from "radix-ui";
import { Drawer } from "vaul";
import { X } from "lucide-react";
import { useMediaQuery } from "@/hooks/use-media-query";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  /** Stays in view under the scrolling content */
  footer?: ReactNode;
}

const closeClass =
  "press flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground";

/** A bottom sheet you can drag on a phone, a dialog on a computer. */
export function Sheet({ open, onOpenChange, title, subtitle, children, footer }: Props) {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  const head = (T: typeof Dialog.Title, C: typeof Dialog.Close) => (
    <div className="flex shrink-0 items-start justify-between gap-4 px-6 pt-2 pb-4 md:pt-6">
      <div className="min-w-0 pt-1">
        <T className="text-[26px] leading-[1.1] font-medium tracking-[-0.03em] text-balance">
          {title}
        </T>
        {subtitle && <div className="mt-1.5 text-[15px] text-muted-foreground">{subtitle}</div>}
      </div>
      <C aria-label="Close" className={closeClass}>
        <X className="size-5" aria-hidden />
      </C>
    </div>
  );
  const foot = footer && (
    <div className="shrink-0 border-t bg-popover px-6 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] md:pb-4">
      {footer}
    </div>
  );
  const body = "min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-8";

  if (isDesktop) {
    return (
      <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#050a1a]/35 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed top-1/2 left-1/2 z-50 flex max-h-[min(780px,88dvh)] w-[calc(100%-3rem)] max-w-[520px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[28px] bg-popover text-popover-foreground shadow-2xl ring-1 ring-border outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:duration-300 data-[state=open]:ease-[var(--settle)] data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
          >
            {head(Dialog.Title, Dialog.Close)}
            <div className={body}>{children}</div>
            {foot}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    );
  }

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-[#050a1a]/35" />
        <Drawer.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-[28px] bg-popover text-popover-foreground outline-none"
        >
          <div className="mx-auto mt-2.5 mb-2 h-[5px] w-9 shrink-0 rounded-full bg-muted-foreground/30" />
          {head(Drawer.Title, Drawer.Close)}
          <div className={body}>{children}</div>
          {foot}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
