import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ConfirmEmailForm } from "@/features/auth";
import { Notice } from "@/components/feedback";
import { Skeleton } from "@/components/skeleton";
import { LinkButton } from "@/components/button";
import { currentUser } from "@/server/auth/session";
import { verifyTokenOwner } from "@/server/auth/verify";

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
  // Read first: it makes this a render for one request, which the link's expiry check against the clock needs.
  const user = await currentUser();
  const owner = token ? verifyTokenOwner(token) : null;
  if (!owner) {
    return (
      <div className="flex flex-col gap-5">
        <Notice tone="warn" title="This link has expired or was already used.">
          Links work once, for 24 hours. Sign in and send a new one from your home page.
        </Notice>
        <Link href="/sign-in?next=%2Fhome">Sign in</Link>
      </div>
    );
  }
  // The link confirms an address for the account it was sent for, and only from inside that account.
  if (!user) {
    return (
      <div className="flex flex-col gap-5">
        <Notice tone="info" title="Sign in to confirm.">
          The link is good. Sign in to the account it was sent for and you come straight back here. If you did not make an account, ignore the email: nothing happens without this step.
        </Notice>
        <LinkButton href={`/sign-in?next=${encodeURIComponent(`/verify-email?token=${token}`)}`}>Sign in</LinkButton>
      </div>
    );
  }
  if (user.id !== owner) {
    return (
      <div className="flex flex-col gap-5">
        <Notice tone="warn" title="This link is for another account.">
          You are signed in as {user.email}. Sign out, then sign in with the address the link was sent to.
        </Notice>
        <Link href="/sign-out">Sign out</Link>
      </div>
    );
  }
  return <ConfirmEmailForm token={token} />;
}
