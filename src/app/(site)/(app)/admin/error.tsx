"use client";

import { LoadError } from "@/components/load-error";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <LoadError operation="Loading the admin page" error={error} reset={reset} />;
}
