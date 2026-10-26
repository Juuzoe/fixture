import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/features/auth";
import { safeNext } from "@/features/auth/schema";
import { Notice } from "@/components/feedback";
import { Skeleton } from "@/components/skeleton";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <main id="main" className="gutter mx-auto w-full max-w-md py-16">
      <h1 className="text-3xl">Sign in</h1>
      <p className="mt-2 text-text-2">Households, cleaners and the admin all sign in here.</p>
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
  return (
    <div className="flex flex-col gap-6">
      {sp.reset ? <Notice tone="ok" title="Password changed.">Sign in with the new one.</Notice> : null}
      <SignInForm next={next} />
    </div>
  );
}
