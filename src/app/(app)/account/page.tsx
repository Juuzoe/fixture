import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/feedback";
import { Status } from "@/components/status";
import { CleanerForm, getCleanerProfile, getTaxDetails, TaxForm } from "@/features/cleaners";
import { getHouseholdProfile, HouseholdForm } from "@/features/households";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Your details" };

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const user = await requireUser("/account");
  const sp = await searchParams;
  const welcome = Boolean(sp.welcome);
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : undefined;

  if (user.role === "admin") {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl">Admin account</h1>
        <p className="text-text-2">
          Signed in as {user.email}. The admin has no profile; everything you need is on the <Link href="/admin">board</Link>.
        </p>
      </div>
    );
  }

  if (user.role === "cleaner") {
    const profile = getCleanerProfile(user.id);
    if (!profile) return null;
    return (
      <div className="flex flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl">Your profile</h1>
          <div className="flex items-center gap-3 text-text-2">
            <Status kind={profile.status === "pending" ? "vetting" : profile.status} />
            {profile.status_reason ? <span>{profile.status_reason}</span> : null}
          </div>
        </header>
        {welcome ? (
          <Notice tone="info" title={`Welcome, ${user.name.split(" ")[0]}.`}>
            Fill this in once. We vet it in person, then households in your districts can ask you for a regular slot. You set your rate; Fixture adds its fee on top and never takes from your side.
          </Notice>
        ) : null}
        <CleanerForm profile={profile} />
        <TaxForm saved={getTaxDetails(user.id)} />
      </div>
    );
  }

  const profile = getHouseholdProfile(user.id);
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl">Your home</h1>
        <p className="text-text-2">What pros see on a request, and what we match on.</p>
      </header>
      {welcome ? (
        <Notice tone="info" title={`Welcome, ${user.name.split(" ")[0]}.`}>
          Tick the windows the work could happen in and save. Then Find a pro shows only people who cover {profile?.district || "your district"} and are free then.
        </Notice>
      ) : null}
      <HouseholdForm profile={profile} next={next ?? (welcome ? "/find" : undefined)} />
    </div>
  );
}
