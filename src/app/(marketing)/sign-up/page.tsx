import type { Metadata } from "next";
import { Suspense } from "react";
import { GoogleButton, OrDivider, SignUpForm } from "@/features/auth";
import { Notice } from "@/components/feedback";
import { googleEnabled } from "@/server/auth/google";
import { Skeleton } from "@/components/skeleton";
import { isServiceId } from "@/lib/services";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <main id="main" className="gutter mx-auto w-full max-w-md py-16">
      <h1 className="text-3xl">Create an account</h1>
      <p className="mt-2 text-text-2">Takes a minute. No card, no contract, for households or pros.</p>
      <div className="mt-8">
        <Suspense fallback={<Skeleton shape="form" rows={5} />}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/sign-up">, "searchParams">) {
  const sp = await searchParams;
  const role = sp.role === "cleaner" ? "cleaner" : sp.role === "household" ? "household" : undefined;
  const service = isServiceId(sp.service) ? sp.service : undefined;
  const postcode = typeof sp.postcode === "string" ? sp.postcode.slice(0, 10) : undefined;
  return (
    <div className="flex flex-col gap-6">
      {sp.google === "noaccount" ? (
        <Notice tone="warn" title="There is no account for that Google address yet.">
          Pick household or pro below and continue with Google again, or fill in the form.
        </Notice>
      ) : null}
      {googleEnabled() ? <GoogleSignUp role={role} /> : null}
      <SignUpForm initialRole={role} service={service} initialPostcode={postcode} />
    </div>
  );
}

/** The role is chosen by which button is pressed, because Google's page cannot ask it. A known address signs in whichever is used. */
function GoogleSignUp({ role }: { role?: "household" | "cleaner" }) {
  return (
    <div className="flex flex-col gap-3">
      {role !== "cleaner" ? <GoogleButton role="household" label="Continue with Google, I need help at home" /> : null}
      {role !== "household" ? <GoogleButton role="cleaner" label="Continue with Google, I am a pro" /> : null}
      <OrDivider />
    </div>
  );
}
