import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton } from "@/components/button";
import { EmptyState } from "@/components/feedback";
import { Status } from "@/components/status";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { countCleanersByStatus, listPendingCleaners } from "@/features/cleaners";
import { countWaitlistByDistrict, listHouseholds } from "@/features/households";
import { countIntroductionsByStatus, listWaitingLongerThan } from "@/features/introductions";
import { daysSince, formatDateTime, relativeTime } from "@/lib/dates";
import { slotShort } from "@/lib/slots";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Board" };

export default async function AdminBoard() {
  await requireUser("/admin");
  const cleaners = countCleanersByStatus();
  const intros = countIntroductionsByStatus();
  const pending = listPendingCleaners(10);
  const stale = listWaitingLongerThan(48, 10);
  const unmatched = listHouseholds({ pageSize: 10 }).rows.filter((h) => h.open_introductions === 0 && h.active_introductions === 0 && h.slots.length > 0);
  const waitlist = countWaitlistByDistrict();
  const nothing = pending.length === 0 && stale.length === 0 && unmatched.length === 0;

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">Board</h1>
        <p className="text-text-2 tnum">
          {cleaners.approved} approved cleaners, {cleaners.pending} to vet. {intros.accepted} active slots, {intros.requested} requests waiting.
        </p>
      </header>

      {nothing ? (
        <EmptyState title="Nothing waiting.">Every profile is decided, every request has an answer, and every household with slots has someone. Check the waitlist below for where to recruit next.</EmptyState>
      ) : null}

      {pending.length ? (
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl">To vet</h2>
            <Link href="/admin/cleaners?status=pending">All pending</Link>
          </div>
          <Table status="ready" loading={null} empty={null} error={null} caption="Cleaners waiting to be vetted">
            <THead>
              <tr>
                <Th>Cleaner</Th>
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
                    <Link href={`/admin/cleaners/${c.user_id}`} className="font-bold">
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
                    <LinkButton href={`/admin/cleaners/${c.user_id}`} size="sm" variant="secondary">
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
                <Th>Cleaner</Th>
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
                    <Link href={`/admin/cleaners/${i.cleaner_id}`}>{i.cleaner_name}</Link>
                  </Td>
                  <Td>{slotShort({ day: i.day, window: i.window })}</Td>
                  <Td numeric>{daysSince(i.created_at)}</Td>
                  <Td>
                    <LinkButton href={`/admin/match/${i.household_id}`} size="sm" variant="secondary">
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
                    <LinkButton href={`/admin/match/${h.id}`} size="sm">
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
