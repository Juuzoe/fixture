import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { LinkButton } from "@/components/button";
import { Forbidden, Notice } from "@/components/feedback";
import { PriceSplit } from "@/components/price";
import { Stamp } from "@/components/stamp";
import { Status } from "@/components/status";
import { Tick } from "@/components/tick";
import { getPublicCleaner } from "@/features/cleaners";
import { getHouseholdProfile, isHouseholdReady } from "@/features/households";
import { AskForm, findOpenBetween } from "@/features/introductions";
import { districtLabel } from "@/lib/districts";
import { sortDistricts } from "@/lib/postcode";
import { DAYS, WINDOWS, type Frequency } from "@/lib/slots";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Cleaner" };

export default async function CleanerPage({ params, searchParams }: PageProps<"/cleaners/[id]">) {
  const user = await requireUser(`/cleaners/${(await params).id}`);
  if (user.role === "cleaner") return <Forbidden requiredRole="household" />;
  const { id } = await params;
  const cleaner = getPublicCleaner(id);
  if (!cleaner) notFound();

  const sp = await searchParams;
  const profile = user.role === "household" ? getHouseholdProfile(user.id) : null;
  const hours = Number(sp.hours) || profile?.hours || 2.5;
  const frequency: Frequency = sp.frequency === "fortnightly" ? "fortnightly" : sp.frequency === "weekly" ? "weekly" : (profile?.frequency ?? "weekly");
  const open = user.role === "household" ? findOpenBetween(user.id, cleaner.user_id) : null;
  const first = cleaner.name.split(" ")[0];
  const coversYou = profile ? cleaner.districts.includes(profile.district) || cleaner.home_district === profile.district : false;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <article className="flex flex-col gap-8">
        <header className="flex items-start gap-4">
          <Avatar name={cleaner.name} size="lg" />
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl">{cleaner.name}</h1>
              <Stamp>Vetted in person</Stamp>
            </div>
            <p className="text-lg text-text-2">{cleaner.headline}</p>
            <p className="text-text-2">
              Lives in {districtLabel(cleaner.home_district)}. {cleaner.years_experience} {cleaner.years_experience === 1 ? "year" : "years"} cleaning homes.
            </p>
          </div>
        </header>

        {cleaner.bio ? <p className="measure whitespace-pre-line text-text">{cleaner.bio}</p> : null}

        <section className="flex flex-col gap-2">
          <h2 className="text-xl">Vetted</h2>
          <ul className="flex flex-wrap gap-2">
            <li className="inline-flex items-center gap-2 rounded border border-border px-3 py-1">
              <Tick size={16} className="text-ok" /> ID checked in person
            </li>
            <li className="inline-flex items-center gap-2 rounded border border-border px-3 py-1">
              Basic DBS <Status kind={cleaner.dbs_status} />
            </li>
            <li className="inline-flex items-center gap-2 rounded border border-border px-3 py-1">
              Liability insurance <Status kind={cleaner.insurance_status} />
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-xl">Districts</h2>
          <ul className="flex flex-wrap gap-2">
            {sortDistricts(cleaner.districts).map((d) => (
              <li key={d} className={`rounded px-3 py-1 font-mono ${profile?.district === d ? "bg-accent-tint text-accent-ink" : "bg-surface-2"}`}>
                {districtLabel(d)}
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-xl">Free for a regular slot</h2>
          <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
            {DAYS.map((d) => {
              const w = WINDOWS.filter((x) => cleaner.availability.some((a) => a.day === d.n && a.window === x.id));
              if (!w.length) return null;
              return (
                <div key={d.n} className="contents">
                  <dt className="font-bold">{d.long}</dt>
                  <dd className="text-text-2">{w.map((x) => `${x.label.toLowerCase()}, ${x.clock}`).join("; ")}</dd>
                </div>
              );
            })}
          </dl>
        </section>
      </article>

      <aside className="flex h-fit flex-col gap-6 rounded border border-border bg-surface p-6 lg:sticky lg:top-24">
        {user.role === "admin" || open || !isHouseholdReady(profile) || !coversYou ? <PriceSplit ratePence={cleaner.rate_pence} hours={hours} frequency={frequency} /> : null}
        {user.role === "admin" ? (
          <p className="text-text-2">
            Admin view. <Link href={`/admin/cleaners/${cleaner.user_id}`}>Open the vetting page</Link>.
          </p>
        ) : open ? (
          <Notice tone="info" title={open.status === "accepted" ? `${first} is already your cleaner.` : `You have already asked ${first}.`}>
            <Link href={`/introductions/${open.id}`}>Open that introduction</Link>
          </Notice>
        ) : !isHouseholdReady(profile) ? (
          <Notice tone="warn" title="Set your slots first.">
            <Link href={`/account?next=/cleaners/${cleaner.user_id}`}>Two minutes on Your home</Link>, then you can ask {first}.
          </Notice>
        ) : !coversYou ? (
          <Notice tone="warn" title={`${first} does not cover ${profile.district}.`}>
            <LinkButton href="/find" variant="secondary" size="sm">
              Back to cleaners who do
            </LinkButton>
          </Notice>
        ) : (
          <AskForm
            cleanerId={cleaner.user_id}
            cleanerName={first}
            ratePence={cleaner.rate_pence}
            householdSlots={profile.slots}
            cleanerAvailability={cleaner.availability}
            defaultHours={hours}
            defaultFrequency={frequency}
          />
        )}
      </aside>
    </div>
  );
}
