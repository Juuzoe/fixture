import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ResetForm } from "@/features/auth";
import { Notice } from "@/components/feedback";
import { Skeleton } from "@/components/skeleton";
import { isResetTokenValid } from "@/server/auth/reset";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <main id="main" className="gutter mx-auto w-full max-w-md py-16">
      <h1 className="text-3xl">Choose a new password</h1>
      <div className="mt-8">
        <Suspense fallback={<Skeleton shape="form" rows={1} />}>
          <Body searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Body({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";
  // The link's expiry is checked against the clock, so this is a render for one request, never a prerender.
  await connection();
  if (!token || !isResetTokenValid(token)) {
    return (
      <div className="flex flex-col gap-5">
        <Notice tone="warn" title="This link has expired or was already used.">
          Links work once, for an hour.
        </Notice>
        <Link href="/forgot-password">Ask for a new link</Link>
      </div>
    );
  }
  return <ResetForm token={token} />;
}
