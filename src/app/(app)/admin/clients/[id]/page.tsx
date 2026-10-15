import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LinkButton } from "@/components/button";
import { Status } from "@/components/status";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { getHouseholdWithUser } from "@/features/households";
import { listForHousehold } from "@/features/introductions";
import { formatDate, formatDateTime, relativeTime } from "@/lib/dates";
import { districtLabel } from "@/lib/districts";
import { frequencyLabel, hoursLabel, slotLabel, slotShort } from "@/lib/slots";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Household" };

export default async function AdminClient({ params }: PageProps<"/admin/clients/[id]">) {
  const { id } = await params;
  await requireUser(`/admin/clients/${id}`);
  const h = getHouseholdWithUser(id);
  if (!h) notFound();
  const intros = listForHousehold(id);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <p className="text-xs tracking-label text-text-2">
          <Link href="/admin/clients">Households</Link>
        </p>
        <h1 className="text-3xl">{h.name}</h1>
        <p className="text-text-2">
          {h.postcode ? `${h.postcode}, ${districtLabel(h.district)}. ` : ""}
          {hoursLabel(h.hours)} {frequencyLabel(h.frequency)}.
        </p>
      </header>

      <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-[auto_1fr]">
        <dt className="font-bold">Email</dt>
        <dd className="font-mono">{h.email}</dd>
        <dt className="font-bold">Phone</dt>
        <dd className="font-mono">{h.phone || "—"}</dd>
        <dt className="font-bold">Joined</dt>
        <dd>{formatDate(h.created_at)}</dd>
        <dt className="font-bold">Address</dt>
        <dd>{h.address_line || "—"}</dd>
        <dt className="font-bold">Home</dt>
        <dd>
          {h.bedrooms === 0 ? "Studio" : `${h.bedrooms} bed`}, {h.bathrooms} bath
        </dd>
        <dt className="font-bold">Slots</dt>
        <dd>{h.slots.length ? h.slots.map(slotLabel).join("; ") : "none set"}</dd>
        {h.notes ? (
          <>
            <dt className="font-bold">Notes</dt>
            <dd className="whitespace-pre-line">{h.notes}</dd>
          </>
        ) : null}
      </dl>

      <div>
        <LinkButton href={`/admin/match/${h.user_id}`}>Match this household</LinkButton>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl">Introductions</h2>
        <Table status={intros.length ? "ready" : "empty"} loading={null} error={null} caption="This household’s introductions" empty={<p className="text-text-2">None yet.</p>}>
          <THead>
            <tr>
              <Th>Cleaner</Th>
              <Th>Slot</Th>
              <Th>Status</Th>
              <Th>Sent</Th>
            </tr>
          </THead>
          <TBody>
            {intros.map((i) => (
              <Tr key={i.id}>
                <Td>
                  <Link href={`/admin/cleaners/${i.cleaner_id}`}>{i.cleaner_name}</Link>
                </Td>
                <Td>{slotShort({ day: i.day, window: i.window })}</Td>
                <Td>
                  <Status kind={i.status} />
                </Td>
                <Td>
                  <span title={formatDateTime(i.created_at)}>{relativeTime(i.created_at)}</span>
                </Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </section>
    </div>
  );
}
