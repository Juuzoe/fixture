import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LinkButton } from "@/components/button";
import { EmptyState, NoMatches } from "@/components/feedback";
import { Status } from "@/components/status";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { listForCleaner, listForHousehold, type Introduction } from "@/features/introductions";
import { formatDateTime, relativeTime } from "@/lib/dates";
import { serviceById } from "@/lib/services";
import { formatPence, pricePerHourPence } from "@/lib/money";
import { slotShort } from "@/lib/slots";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Introductions" };

const FILTERS = [
  { key: "", label: "All" },
  { key: "requested", label: "Waiting" },
  { key: "accepted", label: "Accepted" },
  { key: "closed", label: "Closed" },
] as const;

export default async function IntroductionsPage({ searchParams }: PageProps<"/introductions">) {
  const user = await requireUser("/introductions");
  if (user.role === "admin") redirect("/admin/introductions");
  const sp = await searchParams;
  const filter = typeof sp.status === "string" ? sp.status : "";
  const all = user.role === "household" ? listForHousehold(user.id) : listForCleaner(user.id);
  const rows = all.filter((i) =>
    filter === "" ? true : filter === "closed" ? ["declined", "withdrawn", "ended"].includes(i.status) : i.status === filter,
  );
  const isCleaner = user.role === "cleaner";

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">{isCleaner ? "Requests" : "Introductions"}</h1>
        <p className="text-text-2">{isCleaner ? "Every request a household has sent you, newest first." : "Everyone you have asked, and how it went."}</p>
      </header>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key ? `/introductions?status=${f.key}` : "/introductions"}
            aria-current={filter === f.key ? "page" : undefined}
            className={`rounded border px-3 py-1 no-underline hover:no-underline ${filter === f.key ? "border-text bg-accent-tint font-bold text-text" : "border-border-strong text-text hover:bg-surface-2"}`}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      <Table
        status={rows.length ? "ready" : "empty"}
        loading={null}
        error={null}
        caption={isCleaner ? "Requests" : "Introductions"}
        empty={
          all.length ? (
            <NoMatches what={isCleaner ? "requests" : "introductions"} filters={[`Status: ${FILTERS.find((f) => f.key === filter)?.label ?? filter}`]} total={all.length} clearHref="/introductions" />
          ) : isCleaner ? (
            <EmptyState title="No requests yet.">Households see you once your profile is approved and your districts and availability are set.</EmptyState>
          ) : (
            <EmptyState title="You have not asked anyone yet." action={<LinkButton href="/find">Find a pro</LinkButton>}>
              Pick a slot and see who is free.
            </EmptyState>
          )
        }
      >
        <THead>
          <tr>
            <Th>{isCleaner ? "Household" : "Pro"}</Th>
            <Th>Service</Th>
            <Th>Slot</Th>
            <Th numeric>Hours</Th>
            <Th numeric>{isCleaner ? "To you" : "An hour"}</Th>
            <Th>Status</Th>
            <Th>Sent</Th>
          </tr>
        </THead>
        <TBody>
          {rows.map((i) => (
            <Row key={i.id} intro={i} isCleaner={isCleaner} />
          ))}
        </TBody>
      </Table>
    </div>
  );
}

function Row({ intro, isCleaner }: { intro: Introduction; isCleaner: boolean }) {
  return (
    <Tr highlight={intro.status === "requested" && isCleaner}>
      <Td>
        <Link href={`/introductions/${intro.id}`} className="font-bold">
          {isCleaner ? intro.household_name : intro.cleaner_name}
        </Link>
        <span className="block text-xs text-muted">{isCleaner ? intro.household_district : intro.cleaner_headline}</span>
      </Td>
      <Td>{serviceById(intro.service).short}</Td>
      <Td>{slotShort({ day: intro.day, window: intro.window })}</Td>
      <Td numeric>{intro.hours}</Td>
      <Td numeric>{formatPence(isCleaner ? intro.rate_pence : pricePerHourPence(intro.rate_pence))}</Td>
      <Td>
        <Status kind={intro.status} />
      </Td>
      <Td>
        <span title={formatDateTime(intro.created_at)}>{relativeTime(intro.created_at)}</span>
      </Td>
    </Tr>
  );
}
