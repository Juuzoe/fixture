import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, NoMatches, Notice } from "@/components/feedback";
import { Status, statusWord } from "@/components/status";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { listAllIntroductions, type IntroductionStatus } from "@/features/introductions";
import { daysSince, formatDateTime, relativeTime } from "@/lib/dates";
import { formatPence } from "@/lib/money";
import { serviceById } from "@/lib/services";
import { slotShort } from "@/lib/slots";
import { requireAdmin } from "@/server/auth/session";

export const metadata: Metadata = { title: "Introductions" };

const STATUSES: IntroductionStatus[] = ["requested", "accepted", "declined", "withdrawn", "ended"];

export default async function AdminIntroductions({ searchParams }: PageProps<"/admin/introductions">) {
  await requireAdmin("/admin/introductions");
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as IntroductionStatus) ? (sp.status as IntroductionStatus) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total, totalUnfiltered } = listAllIntroductions({ status, page });
  const pages = Math.max(1, Math.ceil(total / 25));
  const href = (s?: IntroductionStatus, n = 1) => {
    const p = new URLSearchParams();
    if (s) p.set("status", s);
    if (n > 1) p.set("page", String(n));
    const q = p.toString();
    return `/admin/introductions${q ? `?${q}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">Introductions</h1>
        <p className="text-text-2 tnum">
          {total} of {totalUnfiltered}
        </p>
      </header>
      {sp.ended ? <Notice tone="info" title="Ended.">Both sides have been told.</Notice> : null}

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        <Link href={href()} aria-current={!status ? "page" : undefined} className={`rounded border px-3 py-1 no-underline hover:no-underline ${!status ? "border-text bg-accent-tint font-bold text-text" : "border-border-strong text-text hover:bg-surface-2"}`}>
          All
        </Link>
        {STATUSES.map((s) => (
          <Link key={s} href={href(s)} aria-current={status === s ? "page" : undefined} className={`rounded border px-3 py-1 no-underline hover:no-underline ${status === s ? "border-text bg-accent-tint font-bold text-text" : "border-border-strong text-text hover:bg-surface-2"}`}>
            {statusWord(s)}
          </Link>
        ))}
      </nav>

      <Table
        status={rows.length ? "ready" : "empty"}
        loading={null}
        error={null}
        caption="All introductions"
        empty={totalUnfiltered ? <NoMatches what="introductions" filters={status ? [`Status: ${statusWord(status)}`] : []} total={totalUnfiltered} clearHref="/admin/introductions" /> : <EmptyState title="No introductions yet.">They appear when a household asks a pro, or when you introduce from a board.</EmptyState>}
      >
        <THead>
          <tr>
            <Th>Household</Th>
            <Th>Pro</Th>
            <Th>Service</Th>
            <Th>Slot</Th>
            <Th numeric>Hours</Th>
            <Th numeric>Rate</Th>
            <Th>Status</Th>
            <Th>By</Th>
            <Th numeric>Age</Th>
            <Th>Sent</Th>
          </tr>
        </THead>
        <TBody>
          {rows.map((i) => (
            <Tr key={i.id} highlight={i.status === "requested" && daysSince(i.created_at) >= 2}>
              <Td>
                <Link href={`/admin/clients/${i.household_id}`}>{i.household_name}</Link>
                <span className="block font-mono text-xs text-muted">{i.household_district}</span>
              </Td>
              <Td>
                <Link href={`/admin/pros/${i.cleaner_id}`}>{i.cleaner_name}</Link>
              </Td>
              <Td>{serviceById(i.service).short}</Td>
              <Td>{slotShort({ day: i.day, window: i.window })}</Td>
              <Td numeric>{i.hours}</Td>
              <Td numeric>{formatPence(i.rate_pence)}</Td>
              <Td>
                <Link href={`/introductions/${i.id}`} className="no-underline">
                  <Status kind={i.status} />
                </Link>
              </Td>
              <Td className="text-xs text-text-2">{i.created_by === "admin" ? "Fixture" : "Household"}</Td>
              <Td numeric>{daysSince(i.created_at)}d</Td>
              <Td>
                <span title={formatDateTime(i.created_at)}>{relativeTime(i.created_at)}</span>
              </Td>
            </Tr>
          ))}
        </TBody>
      </Table>

      {pages > 1 ? (
        <nav aria-label="Pages" className="flex items-center gap-3 tnum">
          {page > 1 ? <Link href={href(status, page - 1)}>Previous</Link> : null}
          <span className="text-text-2">
            Page {page} of {pages}
          </span>
          {page < pages ? <Link href={href(status, page + 1)}>Next</Link> : null}
        </nav>
      ) : null}
    </div>
  );
}
