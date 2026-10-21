import type { Metadata } from "next";
import { Suspense } from "react";
import { SignUpForm } from "@/features/auth";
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
  return <SignUpForm initialRole={role} service={service} initialPostcode={postcode} />;
}
