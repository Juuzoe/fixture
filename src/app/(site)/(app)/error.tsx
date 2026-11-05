"use client";

import { LoadError } from "@/components/load-error";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <LoadError operation="Loading this page" error={error} reset={reset} />;
}
