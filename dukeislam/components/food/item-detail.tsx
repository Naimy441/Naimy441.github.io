"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { NutritionInfo } from "@/lib/types";
import { NutritionLabel } from "./nutrition-label";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  info: NutritionInfo | null;
  itemName: string;
  restaurant: string;
}

export function ItemDetail({ open, onOpenChange, info, itemName, restaurant }: Props) {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  const body = info ? (
    <NutritionLabel info={info} />
  ) : (
    <p className="rounded-2xl bg-muted px-4 py-6 text-center text-[15px] text-quiet">
      Nutrition facts aren&apos;t on file for this item yet. It&apos;s still on
      today&apos;s halal menu.
    </p>
  );

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="max-h-[85vh] max-w-md gap-0 overflow-hidden rounded-[28px] bg-surface p-0"
        >
          <DialogHeader className="border-b border-line px-7 py-5 text-left">
            <DialogTitle className="text-[22px] font-medium tracking-[-0.025em]">{itemName}</DialogTitle>
            <DialogDescription className="text-[14px]">{restaurant} · Halal</DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[calc(85vh-5.5rem)]">
            <div className="p-7">{body}</div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        className="max-h-[92dvh] bg-surface"
      >
        <DrawerHeader className="border-b border-line pb-4 text-left">
          <DrawerTitle className="text-[22px] font-medium tracking-[-0.025em]">{itemName}</DrawerTitle>
          <DrawerDescription className="text-[14px]">{restaurant} · Halal</DrawerDescription>
        </DrawerHeader>
        <div className="overflow-y-auto p-4 pb-[max(2rem,env(safe-area-inset-bottom))]">{body}</div>
      </DrawerContent>
    </Drawer>
  );
}
