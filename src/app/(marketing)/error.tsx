"use client";

import { LoadError } from "@/components/load-error";

export default function MarketingError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="gutter mx-auto w-full max-w-3xl py-16">
      <LoadError operation="Loading this page" error={error} reset={reset} />
    </main>
  );
}
