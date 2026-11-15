import type { Metadata } from "next";
import Link from "next/link";
import { Button, LinkButton } from "@/components/button";
import { EmptyState, Notice } from "@/components/feedback";
import { Status } from "@/components/status";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { countCleanersByStatus, listPendingCleaners } from "@/features/cleaners";
import { countWaitlistByDistrict, listHouseholds } from "@/features/households";
import { countIntroductionsByStatus, listWaitingLongerThan } from "@/features/introductions";
import { daysSince, formatDateTime, relativeTime } from "@/lib/dates";
import { slotShort } from "@/lib/slots";
import { describeVisit, listNeedingFixture, runPaymentRoundNow } from "@/features/visits";
import { requireAdmin } from "@/server/auth/session";
import { countServerErrorsToday } from "@/server/errors";

export const metadata: Metadata = { title: "Board" };

export default async function AdminBoard({ searchParams }: PageProps<"/admin/board">) {
  await requireAdmin("/admin/board");
  const sp = await searchParams;
  const now = new Date();
  const visits = listNeedingFixture(now);
  const cleaners = countCleanersByStatus();
  const intros = countIntroductionsByStatus();
  const pending = listPendingCleaners(10);
  const stale = listWaitingLongerThan(48, 10);
  const unmatched = listHouseholds({ pageSize: 10 }).rows.filter((h) => h.open_introductions === 0 && h.active_introductions === 0 && h.slots.length > 0);
  const waitlist = countWaitlistByDistrict();
  const nothing = pending.length === 0 && stale.length === 0 && unmatched.length === 0 && visits.length === 0;
  const n = (k: string) => Number(sp[k] ?? 0);
  const errorsToday = countServerErrorsToday(now);

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">Board</h1>
        <p className="text-text-2 tnum">
          {cleaners.approved} approved pros, {cleaners.pending} to vet. {intros.accepted} active slots, {intros.requested} requests waiting.
        </p>
      </header>

      {sp.round ? (
        <Notice tone={n("failed") ? "warn" : "ok"} title="Payment round done.">
          <span className="tnum">
            {n("captured")} captured, {n("held")} held, {n("unconfirmed")} not confirmed, {n("planned")} visits planned, {n("renewed")} holds renewed, {n("lapsed")} closed unheld
            {n("failed") ? `, ${n("failed")} failed: the server log has each one` : ""}.
          </span>
        </Notice>
      ) : null}

      {errorsToday ? (
        <Notice tone="warn" title={errorsToday === 1 ? "The server caught an error in the last day." : `The server caught ${errorsToday} kinds of error in the last day.`}>
          <Link href="/admin/health">Site health</Link> lists each one, with where it happened and how many times.
        </Notice>
      ) : null}

      <form action={runPaymentRoundNow} className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="secondary" size="sm">
          Run the payment round now
        </Button>
        <span className="text-xs text-muted">It runs by itself every ten minutes: plans visits, holds cards six days ahead, takes payment after each visit.</span>
      </form>

      {visits.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Visits that need you</h2>
          <p className="measure text-text-2">Visits a household reported as missed, holds that failed inside the six-day window, and visits a pro cancelled that nobody covers yet.</p>
          <Table status="ready" loading={null} empty={null} error={null} caption="Visits that need the admin">
            <THead>
              <tr>
                <Th>Visit</Th>
                <Th>Household</Th>
                <Th>Pro</Th>
                <Th>What is wrong</Th>
                <Th>
                  <span className="sr-only">Action</span>
                </Th>
              </tr>
            </THead>
            <TBody>
              {visits.map((v) => {
                const view = describeVisit(v, "admin", now);
                return (
                  <Tr key={v.id}>
                    <Td>{view.when}</Td>
                    <Td>
                      <Link href={`/admin/clients/${v.household_id}`}>{v.household_name}</Link>
                    </Td>
                    <Td>
                      <Link href={`/admin/pros/${v.cleaner_id}`}>{v.cleaner_name}</Link>
                    </Td>
                    <Td className="text-xs text-text-2">
                      {v.no_show_reported_at ? (
                        <span className="flex flex-col items-start gap-1">
                          <Status kind="no-show" />
                          {v.no_show_money === "captured" ? "Already charged: refund it in Stripe" : "Hold released; nothing charged"}
                        </span>
                      ) : v.status === "cancelled" ? (
                        "Pro cancelled; no cover yet"
                      ) : (
                        `Not confirmed: ${v.problem?.replace("_", " ") ?? "no hold"}`
                      )}
                    </Td>
                    <Td>
                      {/* Named with its row: read out of the table, ten links that all say "Open" say nothing. */}
                      <LinkButton
                        href={`/admin/visits/${v.id}`}
                        size="sm"
                        variant={view.findCover || v.no_show_reported_at ? "primary" : "secondary"}
                        aria-label={`${view.findCover ? "Find cover" : v.no_show_reported_at ? "Deal with it" : "Open"}: ${v.household_name}, ${view.when}`}
                      >
                        {view.findCover ? "Find cover" : v.no_show_reported_at ? "Deal with it" : "Open"}
                      </LinkButton>
                    </Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
        </section>
      ) : null}

      {nothing ? (
        <EmptyState title="Nothing waiting.">Every profile is decided, every request has an answer, and every household with slots has someone. Check the waitlist below for where to recruit next.</EmptyState>
      ) : null}

      {pending.length ? (
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl">To vet</h2>
            <Link href="/admin/pros?status=pending">All pending</Link>
          </div>
          <Table status="ready" loading={null} empty={null} error={null} caption="Pros waiting to be vetted">
            <THead>
              <tr>
                <Th>Pro</Th>
                <Th>District</Th>
                <Th>DBS</Th>
                <Th>Insurance</Th>
                <Th>Waiting</Th>
                <Th>
                  <span className="sr-only">Action</span>
                </Th>
              </tr>
            </THead>
            <TBody>
              {pending.map((c) => (
                <Tr key={c.user_id}>
                  <Td>
                    <Link href={`/admin/pros/${c.user_id}`} className="font-bold">
                      {c.name}
                    </Link>
                    <span className="block text-xs text-muted">{c.headline || "No headline yet"}</span>
                  </Td>
                  <Td className="font-mono">{c.home_district || "—"}</Td>
                  <Td>
                    <Status kind={c.dbs_status} />
                  </Td>
                  <Td>
                    <Status kind={c.insurance_status} />
                  </Td>
                  <Td>
                    <span title={formatDateTime(c.updated_at)}>{relativeTime(c.updated_at)}</span>
                  </Td>
                  <Td>
                    <LinkButton href={`/admin/pros/${c.user_id}`} size="sm" variant="secondary" aria-label={`Vet ${c.name}`}>
                      Vet
                    </LinkButton>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        </section>
      ) : null}

      {stale.length ? (
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl">Requests unanswered for two days or more</h2>
            <Link href="/admin/introductions?status=requested">All waiting</Link>
          </div>
          <Table status="ready" loading={null} empty={null} error={null} caption="Unanswered requests">
            <THead>
              <tr>
                <Th>Household</Th>
                <Th>Pro</Th>
                <Th>Slot</Th>
                <Th numeric>Days</Th>
                <Th>
                  <span className="sr-only">Action</span>
                </Th>
              </tr>
            </THead>
            <TBody>
              {stale.map((i) => (
                <Tr key={i.id}>
                  <Td>
                    <Link href={`/admin/clients/${i.household_id}`}>{i.household_name}</Link>
                  </Td>
                  <Td>
                    <Link href={`/admin/pros/${i.cleaner_id}`}>{i.cleaner_name}</Link>
                  </Td>
                  <Td>{slotShort({ day: i.day, window: i.window })}</Td>
                  <Td numeric>{daysSince(i.created_at)}</Td>
                  <Td>
                    <LinkButton href={`/admin/match/${i.household_id}`} size="sm" variant="secondary" aria-label={`Rematch ${i.household_name}`}>
                      Rematch
                    </LinkButton>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        </section>
      ) : null}

      {unmatched.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Households with slots and nobody yet</h2>
          <Table status="ready" loading={null} empty={null} error={null} caption="Households without an introduction">
            <THead>
              <tr>
                <Th>Household</Th>
                <Th>District</Th>
                <Th>Slots</Th>
                <Th>Joined</Th>
                <Th>
                  <span className="sr-only">Action</span>
                </Th>
              </tr>
            </THead>
            <TBody>
              {unmatched.map((h) => (
                <Tr key={h.id}>
                  <Td>
                    <Link href={`/admin/clients/${h.id}`} className="font-bold">
                      {h.name}
                    </Link>
                  </Td>
                  <Td className="font-mono">{h.district}</Td>
                  <Td>{h.slots.map(slotShort).join(", ")}</Td>
                  <Td>
                    <span title={formatDateTime(h.created_at)}>{relativeTime(h.created_at)}</span>
                  </Td>
                  <Td>
                    <LinkButton href={`/admin/match/${h.id}`} size="sm" aria-label={`Match ${h.name}`}>
                      Match
                    </LinkButton>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        </section>
      ) : null}

      {waitlist.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Where to recruit next</h2>
          <p className="text-text-2">Households who left their email because nobody covered their district.</p>
          <ul className="flex flex-wrap gap-2">
            {waitlist.map((w) => (
              <li key={w.district} className="rounded border border-border bg-surface px-3 py-1 tnum">
                <span className="font-mono font-bold">{w.district}</span> <span className="text-text-2">{w.n} waiting</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
