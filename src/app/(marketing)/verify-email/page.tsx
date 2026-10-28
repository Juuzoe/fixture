import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ConfirmEmailForm } from "@/features/auth";
import { Notice } from "@/components/feedback";
import { Skeleton } from "@/components/skeleton";
import { isVerifyTokenValid } from "@/server/auth/verify";

export const metadata: Metadata = { title: "Confirm your email", robots: { index: false } };

export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  return (
    <main id="main" className="gutter mx-auto w-full max-w-md py-16">
      <h1 className="text-3xl">Confirm your email</h1>
      <div className="mt-8">
        <Suspense fallback={<Skeleton shape="form" rows={1} />}>
          <Body searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Body({ searchParams }: Pick<PageProps<"/verify-email">, "searchParams">) {
  const sp = await searchParams;
  if (sp.done) {
    return (
      <div className="flex flex-col gap-5">
        <Notice tone="ok" title="Email confirmed.">
          Booking confirmations and visit notices will reach you there.
        </Notice>
        <Link href="/home">Go to your home page</Link>
      </div>
    );
  }
  const token = typeof sp.token === "string" ? sp.token : "";
  if (!token || !isVerifyTokenValid(token)) {
    return (
      <div className="flex flex-col gap-5">
        <Notice tone="warn" title="This link has expired or was already used.">
          Links work once, for 24 hours. Sign in and send a new one from your home page.
        </Notice>
        <Link href="/sign-in?next=%2Fhome">Sign in</Link>
      </div>
    );
  }
  return <ConfirmEmailForm token={token} />;
}
