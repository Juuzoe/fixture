import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { currentUser } from "@/server/auth/session";
import { OrDivider, PlaceholderNote, ProviderButtons, SignInForm } from "@/features/auth";
import { signInProviders } from "@/server/auth/providers";
import { safeNext } from "@/features/auth/schema";
import { Notice } from "@/components/feedback";
import { Skeleton } from "@/components/skeleton";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <main id="main" className="gutter mx-auto w-full max-w-md py-16">
      <h1 className="text-3xl">Sign in</h1>
      <p className="mt-2 text-text-2">Households, pros and the admin all sign in here.</p>
      <div className="mt-8">
        <Suspense fallback={<Skeleton shape="form" rows={2} />}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : undefined);
  // Already signed in: go where the link was heading. /home sends the admin on to the board.
  if (await currentUser()) redirect(next);
  const providers = signInProviders();
  return (
    <div className="flex flex-col gap-6">
      {sp.reset ? <Notice tone="ok" title="Password changed.">Sign in with the new one.</Notice> : null}
      {providerNotice(sp.sso)}
      {providers.length ? (
        <>
          <ProviderButtons providers={providers} next={next} />
          <PlaceholderNote providers={providers} />
          <OrDivider />
        </>
      ) : null}
      <SignInForm next={next} />
    </div>
  );
}

/** What came back from a provider sign-in (Google, Apple) that did not end signed in. */
function providerNotice(code: string | string[] | undefined) {
  const notices: Record<string, [title: string, body: string]> = {
    failed: ["That sign-in did not complete.", "Try again, or use your email and password."],
    cancelled: ["That sign-in was cancelled.", "Try again, or use your email and password."],
    busy: ["Too many attempts.", "Wait a few minutes and try again."],
    admin: ["Admins sign in with a password.", "Use your email and password."],
    unmatched: ["We could not sign you in that way.", "If you have an account here, use your password below, or reset it from the link under the form. If you are new, create an account first."],
  };
  const notice = typeof code === "string" ? notices[code] : undefined;
  if (!notice) return null;
  return (
    <Notice tone="warn" title={notice[0]}>
      {notice[1]}
    </Notice>
  );
}
