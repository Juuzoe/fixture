import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/button";
import { EmptyState, Notice } from "@/components/feedback";
import { Status } from "@/components/status";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { listApprovedCleaners, rankCleaners, toMatchCleaner } from "@/features/cleaners";
import { getProPayouts } from "@/features/payments/queries";
import { clearNoShowAction, countRecentCovers, describeVisit, getVisit, VisitList } from "@/features/visits";
import { AssignCoverForm } from "@/features/visits/assign-cover-form";
import { formatPence } from "@/lib/money";
import { serviceById } from "@/lib/services";
import { londonDate, momentLabel, weekdayOf } from "@/lib/visits";
import { requireAdmin } from "@/server/auth/session";
import { cardFormConfig } from "@/server/payments";

export const metadata: Metadata = { title: "Visit" };

/** One visit for the admin: where its money stands; when its pro cancelled, who could cover it; when a household said nobody came, what to do. */
export default async function AdminVisitPage({ params, searchParams }: PageProps<"/admin/visits/[id]">) {
  const { id } = await params;
  await requireAdmin(`/admin/visits/${id}`);
  const v = getVisit(id);
  if (!v) notFound();
  const sp = await searchParams;
  const now = new Date();
  const view = describeVisit(v, "admin", now);
  const service = serviceById(v.service);
  const covered = v.cover_for ? getVisit(v.cover_for) : null;

  // Cover candidates: approved pros for the service, free that day, nearest first; never the one who cancelled.
  const covers = countRecentCovers(now);
  const candidates = view.findCover
    ? rankCleaners(
        { service: v.service, district: v.household_district, slots: [{ day: weekdayOf(londonDate(new Date(v.starts_at))), window: v.window }], hours: v.hours, frequency: "once" },
        listApprovedCleaners()
          .filter((p) => p.user_id !== v.cleaner_id)
          .map((p) => toMatchCleaner(p, covers)),
        { relaxed: true },
      )
    : [];

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <p className="text-xs tracking-label text-text-2">
          <Link href={`/introductions/${v.introduction_id}`}>
            {v.household_name}, {service.name.toLowerCase()}
          </Link>
        </p>
        <h1 className="text-3xl">{view.when}</h1>
        <p className="text-text-2">
          {v.cleaner_name}, {v.household_district}. {v.hours} hours.
        </p>
      </header>

      {sp.covering ? <Notice tone="ok" title="Cover given.">The household&apos;s card is held for it as for any visit; it is confirmed once the hold succeeds.</Notice> : null}
      {sp.cancelled ? <Notice tone="info" title="Visit cancelled.">{view.line}</Notice> : null}
      {covered ? (
        <Notice tone="info" title={`This visit covers one ${covered.cleaner_name} cancelled.`}>
          <Link href={`/admin/visits/${covered.id}`}>Open the cancelled visit</Link>
        </Notice>
      ) : null}

      {sp.cleared ? <Notice tone="ok" title="Marked as dealt with.">It is off the board. The report stays on this visit.</Notice> : null}

      <VisitList visits={[v]} viewer="admin" now={now} cardConfig={cardFormConfig()} />

      {v.no_show_reported_at ? (
        <section className="flex flex-col gap-3" aria-labelledby="no-show-heading">
          <h2 id="no-show-heading" className="text-xl">
            Reported as missed
          </h2>
          <p className="measure text-text-2">
            {v.household_name} said nobody came, {momentLabel(new Date(v.no_show_reported_at))}. {v.cleaner_name} was emailed and asked for their side.
            {v.household_phone ? ` Household: ${v.household_phone}.` : ""}
            {v.cleaner_phone ? ` Pro: ${v.cleaner_phone}.` : ""}
          </p>
          {v.no_show_note ? (
            <p className="measure whitespace-pre-line rounded border border-border bg-surface-2 px-4 py-3">
              <span className="block text-xs font-bold text-text-2">The household wrote</span>
              {v.no_show_note}
            </p>
          ) : null}
          {v.no_show_money === "captured" ? (
            <Notice tone="warn" title={`Already charged: ${formatPence(v.captured_pence)}.`}>
              Nothing is refunded from here. If nobody came, refund the payment in the Stripe dashboard{v.payment_intent_id ? <>: <span className="font-mono">{v.payment_intent_id}</span></> : null}, then mark this as dealt with.
            </Notice>
          ) : (
            <Notice tone="info" title="The hold was released. Nothing was charged.">
              The household was shown the next pros free in that slot. To introduce one yourself, <Link href={`/admin/match/${v.household_id}`}>match this household</Link>.
            </Notice>
          )}
          {v.no_show_resolved_at ? (
            <p className="text-text-2">Dealt with, {momentLabel(new Date(v.no_show_resolved_at))}.</p>
          ) : (
            <form action={clearNoShowAction} className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="visitId" value={v.id} />
              <Button type="submit" variant="secondary">
                Mark as dealt with
              </Button>
              <span className="text-xs text-muted">Takes it off the board. Do it once you have spoken to both sides and, where it was charged, refunded it.</span>
            </form>
          )}
        </section>
      ) : null}

      {view.findCover ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Who could cover</h2>
          <p className="measure text-text-2">
            The cover pro gets the same {formatPence(v.pro_share_pence)} the household agreed, whatever their own rate. Ring them first; giving it to them here holds the household&apos;s card for it.
          </p>
          <Table
            status={candidates.length ? "ready" : "empty"}
            loading={null}
            error={null}
            caption="Pros who could cover this visit"
            empty={<EmptyState title={`No approved ${service.pro} is free near ${v.household_district} that day.`}>Try the waitlist districts on the board, or call the household to move the visit.</EmptyState>}
          >
            <THead>
              <tr>
                <Th numeric>Score</Th>
                <Th>Pro</Th>
                <Th>Why</Th>
                <Th>Payouts</Th>
                <Th>
                  <span className="sr-only">Action</span>
                </Th>
              </tr>
            </THead>
            <TBody>
              {candidates.map((m) => (
                <Tr key={m.cleaner.id}>
                  <Td numeric>
                    <strong>{m.score}</strong>
                  </Td>
                  <Td>
                    <Link href={`/admin/pros/${m.cleaner.id}`} className="font-bold">
                      {m.cleaner.name}
                    </Link>
                  </Td>
                  <Td className="text-xs text-text-2">{m.reasons.join(". ")}</Td>
                  <Td>
                    <Status kind={getProPayouts(m.cleaner.id).status === "enabled" ? "payouts-on" : "payouts-off"} />
                  </Td>
                  <Td>
                    <AssignCoverForm visitId={v.id} cleanerId={m.cleaner.id} name={m.cleaner.name} />
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        </section>
      ) : null}
    </div>
  );
}
