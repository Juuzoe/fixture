import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/skeleton";
import { InlineError } from "@/components/feedback";
import { ResetForm } from "@/features/auth/reset-forms";
import { userForResetToken } from "@/server/auth/resets";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <main id="main" className="gutter mx-auto w-full max-w-md py-16">
      <h1 className="text-3xl">Choose a new password</h1>
      <div className="mt-8">
        <Suspense fallback={<Skeleton shape="form" rows={2} />}>
          <Body searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Body({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";
  if (!token || !userForResetToken(token)) {
    return <InlineError what="This link has expired or was already used." why="Links work once, for an hour." action={<Link href="/forgot-password">Ask for a new link</Link>} />;
  }
  return <ResetForm token={token} />;
}
