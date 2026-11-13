import type { Metadata } from "next";
import Link from "next/link";
import { Button, LinkButton } from "@/components/button";
import { EmptyState, NoMatches } from "@/components/feedback";
import { Field, Input } from "@/components/field";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { AdminSearchShortcuts } from "@/features/admin/shortcuts";
import { listHouseholds } from "@/features/households";
import { formatDateTime, relativeTime } from "@/lib/dates";
import { slotShort } from "@/lib/slots";
import { requireAdmin } from "@/server/auth/session";

export const metadata: Metadata = { title: "Households" };

export default async function AdminClients({ searchParams }: PageProps<"/admin/clients">) {
  await requireAdmin("/admin/clients");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const district = typeof sp.district === "string" ? sp.district.toUpperCase() : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total, totalUnfiltered } = listHouseholds({ q: q || undefined, district: district || undefined, page });
  const pages = Math.max(1, Math.ceil(total / 25));
  const pageHref = (n: number) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (district) p.set("district", district);
    p.set("page", String(n));
    return `/admin/clients?${p}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <AdminSearchShortcuts />
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">Households</h1>
        <p className="text-text-2 tnum">
          {total} of {totalUnfiltered}
        </p>
      </header>

      <form method="get" action="/admin/clients" className="flex flex-wrap items-end gap-4">
        <Field label="Search" className="w-64">
          {(a) => <Input {...a} name="q" type="search" defaultValue={q} placeholder="Name, email, postcode" data-search />}
        </Field>
        <Field label="District" className="w-32">
          {(a) => <Input {...a} name="district" defaultValue={district} className="font-mono uppercase" placeholder="B15" />}
        </Field>
        <Button type="submit" variant="secondary">
          Filter
        </Button>
      </form>

      <Table
        status={rows.length ? "ready" : "empty"}
        loading={null}
        error={null}
        caption="Households"
        empty={
          totalUnfiltered ? (
            <NoMatches what="households" filters={[q ? `Search: ${q}` : "", district ? `District: ${district}` : ""].filter(Boolean)} total={totalUnfiltered} clearHref="/admin/clients" />
          ) : (
            <EmptyState title="No households yet.">They appear here when someone creates a household account on the front page.</EmptyState>
          )
        }
      >
        <THead>
          <tr>
            <Th>Household</Th>
            <Th>Postcode</Th>
            <Th>Visit</Th>
            <Th>Slots</Th>
            <Th numeric>Waiting</Th>
            <Th numeric>Active</Th>
            <Th>Joined</Th>
            <Th>
              <span className="sr-only">Action</span>
            </Th>
          </tr>
        </THead>
        <TBody>
          {rows.map((h) => (
            <Tr key={h.id}>
              <Td>
                <Link href={`/admin/clients/${h.id}`} className="font-bold">
                  {h.name}
                </Link>
                <span className="block text-xs text-muted">{h.email}</span>
              </Td>
              <Td className="font-mono">{h.postcode || "—"}</Td>
              <Td className="tnum">
                {h.hours}h {h.frequency === "weekly" ? "weekly" : "fortnightly"}
              </Td>
              <Td>{h.slots.length ? h.slots.map(slotShort).join(", ") : "—"}</Td>
              <Td numeric>{h.open_introductions}</Td>
              <Td numeric>{h.active_introductions}</Td>
              <Td>
                <span title={formatDateTime(h.created_at)}>{relativeTime(h.created_at)}</span>
              </Td>
              <Td>
                <LinkButton href={`/admin/match/${h.id}`} size="sm" variant="secondary">
                  Match
                </LinkButton>
              </Td>
            </Tr>
          ))}
        </TBody>
      </Table>

      {pages > 1 ? (
        <nav aria-label="Pages" className="flex items-center gap-3 tnum">
          {page > 1 ? <Link href={pageHref(page - 1)}>Previous</Link> : null}
          <span className="text-text-2">
            Page {page} of {pages}
          </span>
          {page < pages ? <Link href={pageHref(page + 1)}>Next</Link> : null}
        </nav>
      ) : null}
    </div>
  );
}
