"use client";

import { useEffect } from "react";

export default function PageError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="wrap flex min-h-[72dvh] flex-col justify-center pt-28 pb-10">
      <h1 className="text-[clamp(2.5rem,8vw,4.5rem)] leading-[1.02] font-medium tracking-[-0.045em]">
        This page didn&apos;t load
      </h1>
      <p className="mt-5 max-w-md text-[17px] text-muted-foreground">
        Something broke on our side. Trying again usually fixes it.
      </p>
      <div className="mt-8">
        <button type="button" onClick={() => unstable_retry()} className="btn btn-main">
          Try again
        </button>
      </div>
    </div>
  );
}
