import type { Metadata } from "next";
import { serviceById } from "@/lib/services";
import Link from "next/link";
import { Button } from "@/components/button";
import { EmptyState, NoMatches } from "@/components/feedback";
import { Field, Input, Select } from "@/components/field";
import { Status, statusWord } from "@/components/status";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { listCleaners, type CleanerSort, type CleanerStatus } from "@/features/cleaners";
import { formatDateTime, relativeTime } from "@/lib/dates";
import { formatPence } from "@/lib/money";
import { requireAdmin } from "@/server/auth/session";
import { AdminSearchShortcuts } from "@/features/admin/shortcuts";

export const metadata: Metadata = { title: "Pros" };

const STATUSES: CleanerStatus[] = ["pending", "approved", "paused", "rejected"];

export default async function AdminPros({ searchParams }: PageProps<"/admin/pros">) {
  await requireAdmin("/admin/pros");
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as CleanerStatus) ? (sp.status as CleanerStatus) : undefined;
  const district = typeof sp.district === "string" ? sp.district.toUpperCase() : "";
  const q = typeof sp.q === "string" ? sp.q : "";
  const sort = (["name", "rate", "status", "joined"] as CleanerSort[]).includes(sp.sort as CleanerSort) ? (sp.sort as CleanerSort) : "joined";
  const dir = sp.dir === "asc" ? "asc" : "desc";
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total, totalUnfiltered } = listCleaners({ status, district: district || undefined, q: q || undefined, sort, dir, page });
  const pages = Math.max(1, Math.ceil(total / 25));

  const base = new URLSearchParams();
  if (status) base.set("status", status);
  if (district) base.set("district", district);
  if (q) base.set("q", q);
  const sortHref = (field: CleanerSort) => {
    const p = new URLSearchParams(base);
    p.set("sort", field);
    p.set("dir", sort === field && dir === "desc" ? "asc" : "desc");
    return `/admin/pros?${p}`;
  };
  const pageHref = (n: number) => {
    const p = new URLSearchParams(base);
    p.set("sort", sort);
    p.set("dir", dir);
    p.set("page", String(n));
    return `/admin/pros?${p}`;
  };
  const statusLabel = (s: CleanerStatus) => statusWord(s === "pending" ? "vetting" : s);
  const filters = [status ? `Status: ${statusLabel(status)}` : "", district ? `District: ${district}` : "", q ? `Search: ${q}` : ""].filter(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <AdminSearchShortcuts />
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">Pros</h1>
        <p className="text-text-2 tnum">
          {total} of {totalUnfiltered}
        </p>
      </header>

      <form method="get" action="/admin/pros" className="flex flex-wrap items-end gap-4">
        <Field label="Search" className="w-64">
          {(a) => <Input {...a} name="q" type="search" defaultValue={q} placeholder="Name, email, headline" data-search />}
        </Field>
        <Field label="Status" className="w-40">
          {(a) => (
            <Select {...a} name="status" defaultValue={status ?? ""}>
              <option value="">Any</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s)}
                </option>
              ))}
            </Select>
          )}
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
        caption="Pros"
        empty={
          totalUnfiltered ? (
            <NoMatches what="cleaners" filters={filters} total={totalUnfiltered} clearHref="/admin/pros" />
          ) : (
            <EmptyState title="No pros have signed up yet.">They appear here the moment they create an account, with pending status until you vet them.</EmptyState>
          )
        }
      >
        <THead>
          <tr>
            <Th sortHref={sortHref("name")} dir={sort === "name" ? dir : undefined}>
              Pro
            </Th>
            <Th>Services</Th>
            <Th>District</Th>
            <Th>Covers</Th>
            <Th numeric sortHref={sortHref("rate")} dir={sort === "rate" ? dir : undefined}>
              From
            </Th>
            <Th>DBS</Th>
            <Th>Insurance</Th>
            <Th sortHref={sortHref("status")} dir={sort === "status" ? dir : undefined}>
              Status
            </Th>
            <Th sortHref={sortHref("joined")} dir={sort === "joined" ? dir : undefined}>
              Joined
            </Th>
          </tr>
        </THead>
        <TBody>
          {rows.map((c) => (
            <Tr key={c.user_id}>
              <Td>
                <Link href={`/admin/pros/${c.user_id}`} className="font-bold">
                  {c.name}
                </Link>
                <span className="block max-w-xs truncate text-xs text-muted" title={c.headline}>
                  {c.headline || "No headline yet"}
                </span>
              </Td>
              <Td className="text-xs text-text-2">{c.services.map((o) => serviceById(o.id).short).join(", ") || "—"}</Td>
              <Td className="font-mono">{c.home_district || "—"}</Td>
              <Td className="tnum">{c.districts.length}</Td>
              <Td numeric>{formatPence(c.rate_pence)}</Td>
              <Td>
                <Status kind={c.dbs_status} />
              </Td>
              <Td>
                <Status kind={c.insurance_status} />
              </Td>
              <Td>
                <Status kind={c.status === "pending" ? "vetting" : c.status} />
              </Td>
              <Td>
                <span title={formatDateTime(c.created_at)}>{relativeTime(c.created_at)}</span>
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
