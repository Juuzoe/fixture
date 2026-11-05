import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/button";
import { signOut } from "@/features/auth";
import { currentUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Sign out", robots: { index: false, follow: false } };

/** Where the admin's own Log out lands: signing out is a button press, never a link, so no page can do it for you. */
export default function SignOutPage() {
  return (
    <main id="main" className="gutter mx-auto flex w-full max-w-md flex-1 flex-col gap-6 py-16">
      <Suspense fallback={null}>
        <SignOutForm />
      </Suspense>
    </main>
  );
}

async function SignOutForm() {
  const user = await currentUser();
  if (!user) redirect("/");
  return (
    <>
      <h1 className="text-3xl">Sign out of Fixture?</h1>
      <p className="text-text-2">Signed in as {user.email}.</p>
      <form action={signOut}>
        <Button type="submit">Sign out</Button>
      </form>
    </>
  );
}
