"use client";

import { Suspense, useEffect, useEffectEvent } from "react";
import { useSearchParams } from "next/navigation";

/**
 * Hands the page's query string to a callback, now and whenever it changes.
 * Kept in its own boundary so the page around it still renders on the server.
 */
export function OnSearchParams({ onChange }: { onChange: (params: URLSearchParams) => void }) {
  return (
    <Suspense fallback={null}>
      <Reader onChange={onChange} />
    </Suspense>
  );
}

function Reader({ onChange }: { onChange: (params: URLSearchParams) => void }) {
  const params = useSearchParams();
  const report = useEffectEvent(onChange);
  useEffect(() => {
    report(new URLSearchParams(params.toString()));
  }, [params]);
  return null;
}
