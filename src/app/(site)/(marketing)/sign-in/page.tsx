import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { currentUser } from "@/server/auth/session";
import { GoogleButton, OrDivider, SignInForm } from "@/features/auth";
import { googleEnabled } from "@/server/auth/google";
import { safeNext } from "@/features/auth/schema";
import { Notice } from "@/components/feedback";
import { Skeleton } from "@/components/skeleton";

export const metadata: Metadata = { title: "Sign in" };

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
  return (
    <div className="flex flex-col gap-6">
      {sp.reset ? <Notice tone="ok" title="Password changed.">Sign in with the new one.</Notice> : null}
      {googleNotice(sp.google)}
      {googleEnabled() ? (
        <>
          <GoogleButton next={next} label="Continue with Google" />
          <OrDivider />
        </>
      ) : null}
      <SignInForm next={next} />
    </div>
  );
}

function googleNotice(code: string | string[] | undefined) {
  const titles: Record<string, string> = {
    failed: "Google sign-in did not complete.",
    cancelled: "Google sign-in was cancelled.",
    busy: "Too many attempts.",
    admin: "Admins sign in with a password.",
  };
  const title = typeof code === "string" ? titles[code] : undefined;
  if (!title) return null;
  return (
    <Notice tone="warn" title={title}>
      {code === "busy" ? "Wait a few minutes and try again." : "Try again, or use your email and password."}
    </Notice>
  );
}
