import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OrDivider, PlaceholderNote, ProviderButtons, safeNext, SignUpForm } from "@/features/auth";
import { WaitlistForm } from "@/features/households/waitlist-form";
import { Notice } from "@/components/feedback";
import { signInProviders, type ProviderOption } from "@/server/auth/providers";
import { currentUser } from "@/server/auth/session";
import { Skeleton } from "@/components/skeleton";
import { districtLabel, isLaunchDistrict } from "@/lib/districts";
import { districtOf, normalisePostcode } from "@/lib/postcode";
import { isServiceId, serviceById, type ServiceId } from "@/lib/services";
import { parseSlotsParam, slotKey } from "@/lib/slots";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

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
  // A household booking a pro it found while signed out comes back to that profile, with the windows it searched.
  const next = typeof sp.next === "string" && sp.next.startsWith("/pros/") ? safeNext(sp.next, "") : "";
  const slots = parseSlotsParam(sp.slots).map(slotKey).join(",");
  // Someone already signed in has no account to make: a household goes on to what it came for.
  const user = await currentUser();
  if (user) redirect(user.role === "household" ? next || (service ? `/find?service=${service}` : "/home") : "/home");

  const typed = typeof sp.postcode === "string" ? sp.postcode.slice(0, 10) : undefined;
  const postcode = typed ? normalisePostcode(typed) : null;
  const district = postcode ? districtOf(postcode) : null;
  const back = next || (service ? `/find?service=${service}` : "/find");
  const providers = signInProviders();
  return (
    <div className="flex flex-col gap-6">
      {sp.sso === "noaccount" ? (
        <Notice tone="warn" title="There is no account for that address yet.">
          Pick household or pro below and continue the same way again, or fill in the form.
        </Notice>
      ) : null}
      {role !== "cleaner" && postcode && district ? <Coverage postcode={postcode} district={district} service={service} booking={Boolean(next)} /> : null}
      {providers.length ? <ProviderSignUp providers={providers} role={role} next={role === "household" ? back : undefined} slots={slots || undefined} /> : null}
      <SignUpForm
        initialRole={role}
        service={service}
        initialPostcode={postcode ?? typed}
        signInHref={role === "cleaner" ? "/sign-in" : `/sign-in?next=${encodeURIComponent(back)}`}
        next={next || undefined}
        slots={slots || undefined}
      />
    </div>
  );
}

/** The postcode check from the landing page, answered again here: it is what the household came to find out. */
function Coverage({ postcode, district, service, booking }: { postcode: string; district: string; service?: ServiceId; booking: boolean }) {
  if (isLaunchDistrict(district)) {
    return (
      <Notice tone="ok" title={`${districtLabel(district)} is covered.`}>
        {booking
          ? "Create your account and you come straight back to the profile to pick the slot and book."
          : `Create your account, then tick when the work could happen. The ${service ? serviceById(service).pros : "pros"} free then are on the next page.`}
      </Notice>
    );
  }
  return (
    <Notice tone="warn" title={`${district} is not covered yet.`}>
      <div className="flex flex-col gap-3">
        <p>We add districts as pros join them. Leave your email and we tell you the day {district} opens.</p>
        <WaitlistForm postcode={postcode} />
      </div>
    </Notice>
  );
}

/** The role is chosen by which button is pressed, because the provider's page cannot ask it. A known address signs in whichever is used. */
function ProviderSignUp({ providers, role, next, slots }: { providers: ProviderOption[]; role?: "household" | "cleaner"; next?: string; slots?: string }) {
  return (
    <div className="flex flex-col gap-3">
      {role !== "cleaner" ? <ProviderButtons providers={providers} role="household" next={next} slots={slots} suffix={role ? "" : ", I need help at home"} /> : null}
      {role !== "household" ? <ProviderButtons providers={providers} role="cleaner" suffix={role ? "" : ", I am a pro"} /> : null}
      <PlaceholderNote providers={providers} />
      <OrDivider />
    </div>
  );
}
