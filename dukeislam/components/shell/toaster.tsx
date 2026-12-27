"use client";

import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";

interface Toast {
  id: number;
  text: string;
  action?: string;
  onAction?: () => void;
}

let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function dismiss() {
  clearTimeout(timer);
  current = null;
  emit();
}

/** One short message at a time, above the tab bar. */
export function toast(text: string, opts: Pick<Toast, "action" | "onAction"> = {}) {
  clearTimeout(timer);
  current = { id: nextId++, text, ...opts };
  timer = setTimeout(dismiss, opts.action ? 5000 : 3200);
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function Toaster() {
  const t = useSyncExternalStore(
    subscribe,
    () => current,
    () => null
  );
  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print pointer-events-none fixed inset-x-0 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-[70] flex justify-center px-5 md:bottom-8"
    >
      <AnimatePresence mode="popLayout">
        {t && (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 460, damping: 32 }}
            className="pointer-events-auto flex max-w-md items-center gap-4 rounded-full bg-foreground py-3 pr-5 pl-5 text-[15px] leading-snug text-background shadow-xl"
          >
            <span>{t.text}</span>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.onAction?.();
                  dismiss();
                }}
                className="press -my-1 shrink-0 rounded-full py-1 font-semibold underline-offset-4 hover:underline"
              >
                {t.action}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
