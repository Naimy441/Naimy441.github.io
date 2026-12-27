"use client";

import { useEffect } from "react";

const LOCAL = ["localhost", "127.0.0.1", "[::1]"];

/** Keeps the last pages you saw available without a connection. Live site only. */
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production" && !LOCAL.includes(location.hostname)) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
