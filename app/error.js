"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui";

export default function ErrorPage({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70dvh] items-center px-4 sm:px-10">
      <div className="max-w-md">
        <h1 className="text-[30px] font-bold">This page didn&apos;t load</h1>
        <p className="mt-2 text-ink-2">
          Something failed on our side. Your saved answers and results are safe. Try again, and if it keeps happening,
          come back in a few minutes.
        </p>
        {error?.digest && <p className="mt-2 text-xs text-muted tabular">Reference: {error.digest}</p>}
        <div className="mt-7 flex flex-wrap gap-3">
          <Button onClick={() => reset()}>Try again</Button>
          <Button href="/dashboard" variant="secondary">Go to dashboard</Button>
        </div>
      </div>
    </div>
  );
}
