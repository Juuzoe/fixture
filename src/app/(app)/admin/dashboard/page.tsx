import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/feedback";
import { StatTile } from "@/components/stat-tile";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { byService, documentAlerts, funnel30, headline, introductionsByWeek, money, recentSignups } from "@/features/admin/dashboard";
import { getFromPrices } from "@/features/cleaners/from-prices";
import { readMarket } from "@/features/cleaners/market";
import { listApprovedCleaners } from "@/features/cleaners";
import { countWaitlistByDistrict } from "@/features/households";
import { listPosts } from "@/features/blog/queries";
import { cn } from "@/lib/cn";
import { formatDateTime, relativeTime } from "@/lib/dates";
import { LAUNCH_DISTRICTS } from "@/lib/districts";
import { formatPence } from "@/lib/money";
import { FEE_RULES, marketMultiplier } from "@/lib/pricing";
import { SERVICES } from "@/lib/services";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Dashboard" };

const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 100)}%`);

/** The diverging demand scale: cool when pros are plentiful, warm when they are busy, grey when balanced. */
function heatClass(multiplier: number): string {
  if (multiplier <= 0.92) return "bg-heat-cool-2";
  if (multiplier < 1) return "bg-heat-cool-1";
  if (multiplier === 1) return "bg-heat-mid";
  if (multiplier <= 1.1) return "bg-heat-warm-1";
  return "bg-heat-warm-2";
}

const HEAT_LEGEND = [
  { cls: "bg-heat-cool-2", label: `Plenty of pros, fee ×${FEE_RULES.market.min.toFixed(2)}` },
  { cls: "bg-heat-cool-1", label: "Some slack" },
  { cls: "bg-heat-mid", label: "Balanced, ×1.00" },
  { cls: "bg-heat-warm-1", label: "Getting busy" },
  { cls: "bg-heat-warm-2", label: `Stretched, up to ×${FEE_RULES.market.max.toFixed(2)}` },
];

export default async function AdminDashboard() {
  await requireUser("/admin/dashboard");
  const h = headline();
  const m = money();
  const steps = funnel30();
  const weeks = introductionsByWeek();
  const services = byService();
  const alerts = documentAlerts();
  const signups = recentSignups();
  const waitlist = countWaitlistByDistrict();
  const posts = listPosts();
  const pros = listApprovedCleaners();
  const market = readMarket(pros);
  const from = await getFromPrices();
  const prosByService = new Map(SERVICES.map((s) => [s.id, pros.filter((p) => p.services.some((o) => o.id === s.id)).length]));
  const gaps = market.cells.filter((c) => c.supply === 0 && c.demand > 0);
  const top = Math.max(1, steps[0]?.value ?? 1);
  const weekMax = Math.max(1, ...weeks.map((w) => w.asked));
  const published = posts.filter((p) => p.status === "published").length;

  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">Dashboard</h1>
        <p className="text-text-2">The numbers that decide what to do next. Money is booked, not collected, until card payments are live.</p>
      </header>

      <section aria-labelledby="headline" className="flex flex-col gap-3">
        <h2 id="headline" className="sr-only">Headline numbers</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatTile label="Households" value={String(h.households)} sub={`${h.householdsNew30} joined in 30 days`} href="/admin/clients" />
          <StatTile label="Approved pros" value={String(h.prosApproved)} sub={h.prosToVet ? `${h.prosToVet} waiting to be vetted` : "None waiting to be vetted"} tone={h.prosToVet ? "warn" : undefined} href="/admin/pros?status=pending" />
          <StatTile label="Running arrangements" value={String(h.active)} sub={`${pct(h.stillRunning)} of all ever accepted`} href="/admin/introductions?status=accepted" />
          <StatTile label="Requests waiting" value={String(h.waiting)} sub={h.waitingOver48h ? `${h.waitingOver48h} over two days` : "None over two days"} tone={h.waitingOver48h ? "warn" : undefined} href="/admin/introductions?status=requested" />
          <StatTile label="Fee a month, recurring" value={formatPence(m.recurringFeePerMonth)} sub="From running weekly, fortnightly and monthly work" />
          <StatTile label="Pros earn a month" value={formatPence(m.recurringProPerMonth)} sub="Their share of the same arrangements" />
          <StatTile label="One-off work, 30 days" value={formatPence(m.oneOffFee30)} sub={`Fee, on ${formatPence(m.oneOffPro30 + m.oneOffFee30)} booked`} />
          <StatTile label="Average fee an hour" value={m.averageFeePerHour === null ? "—" : formatPence(m.averageFeePerHour)} sub={`Accept rate ${pct(h.acceptRate)}, last 90 days`} />
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="funnel" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="funnel" className="text-xl">New households, last 30 days</h2>
            <p className="text-xs text-text-2">How far the households who joined got. Each bar is a share of everyone who signed up.</p>
          </div>
          <ol className="flex flex-col gap-3">
            {steps.map((s) => (
              <li key={s.label} className="grid grid-cols-[8rem_1fr_4.5rem] items-center gap-3 text-xs" title={`${s.label}: ${s.value} of ${steps[0]?.value ?? 0}`}>
                <span className="text-text-2">{s.label}</span>
                <span className="h-6 rounded bg-surface-3">
                  <span className="block h-full rounded bg-text" style={{ width: `${(s.value / top) * 100}%` }} />
                </span>
                <span className="text-right font-bold tnum">
                  {s.value} <span className="font-normal text-text-2">{steps[0]?.value ? `${Math.round((s.value / top) * 100)}%` : ""}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="weeks" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="weeks" className="text-xl">Introductions each week</h2>
            <ul className="flex gap-4 text-xs text-text-2" aria-label="Legend">
              <li className="flex items-center gap-2">
                <span aria-hidden className="size-3 rounded bg-text" /> Accepted
              </li>
              <li className="flex items-center gap-2">
                <span aria-hidden className="size-3 rounded bg-heat-mid" /> Asked, not accepted
              </li>
            </ul>
          </div>
          <ol className="flex h-44 items-end gap-2 border-b border-border-strong">
            {weeks.map((w) => (
              <li
                key={w.weekStart}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                title={`Week of ${new Date(w.weekStart).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}: ${w.asked} asked, ${w.accepted} accepted`}
              >
                <span className="text-xs font-bold tnum">{w.asked || ""}</span>
                <span className="flex w-full max-w-10 flex-col gap-0.5" style={{ height: `${(w.asked / weekMax) * 75}%` }}>
                  <span className="w-full flex-1 rounded-t bg-heat-mid" style={{ flexGrow: Math.max(0, w.asked - w.accepted) }} />
                  <span className="w-full bg-text" style={{ flexGrow: w.accepted, minHeight: w.accepted ? "2px" : 0 }} />
                </span>
              </li>
            ))}
          </ol>
          <ol className="flex gap-2 text-center text-xs text-text-2" aria-hidden>
            {weeks.map((w) => (
              <li key={w.weekStart} className="flex-1">
                {new Date(w.weekStart).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section aria-labelledby="services" className="flex flex-col gap-3">
        <h2 id="services" className="text-xl">By service</h2>
        <Table status="ready" loading={null} empty={null} error={null} caption="Supply, demand and prices by service">
          <THead>
            <tr>
              <Th>Service</Th>
              <Th numeric>Approved pros</Th>
              <Th numeric>Running</Th>
              <Th numeric>Requests, 30 days</Th>
              <Th numeric>Accept rate</Th>
              <Th numeric>From, an hour</Th>
            </tr>
          </THead>
          <TBody>
            {services.map((s) => (
              <Tr key={s.id} highlight={(prosByService.get(s.id) ?? 0) < 3}>
                <Td>{s.name}</Td>
                <Td numeric>{prosByService.get(s.id) ?? 0}</Td>
                <Td numeric>{s.active}</Td>
                <Td numeric>{s.requests30}</Td>
                <Td numeric>{pct(s.acceptRate)}</Td>
                <Td numeric>{from[s.id] ? formatPence(from[s.id]!.pricePerHourPence) : "—"}</Td>
              </Tr>
            ))}
          </TBody>
        </Table>
        <p className="text-xs text-muted">Highlighted: fewer than three approved pros, the line PRODUCT.md sets for opening a district.</p>
      </section>

      <section aria-labelledby="heat" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="heat" className="text-xl">Demand by district</h2>
          <p className="text-xs text-text-2">
            Each cell: requests in the last {FEE_RULES.marketWindowDays} days over approved pros covering it, coloured by the fee’s demand factor. Warm cells are where to recruit; cool cells have pros waiting for work.
          </p>
          <ul className="flex flex-wrap gap-3 pt-1 text-xs text-text-2" aria-label="Legend">
            {HEAT_LEGEND.map((l) => (
              <li key={l.label} className="flex items-center gap-2">
                <span aria-hidden className={cn("size-4 rounded", l.cls)} />
                {l.label}
              </li>
            ))}
          </ul>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-3xl border-separate border-spacing-0.5 text-xs tnum">
            <caption className="sr-only">Requests over pros by district and service</caption>
            <thead>
              <tr>
                <th scope="col" className="px-2 py-1 text-left font-bold text-text-2">
                  District
                </th>
                {SERVICES.map((s) => (
                  <th key={s.id} scope="col" className="w-24 px-2 py-1 text-center font-bold text-text-2">
                    {s.short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {LAUNCH_DISTRICTS.map((d) => (
                <tr key={d.code}>
                  <th scope="row" className="whitespace-nowrap px-2 py-1 text-left font-normal">
                    <span className="font-mono font-bold">{d.code}</span> <span className="text-text-2">{d.name.split(",")[0]}</span>
                  </th>
                  {SERVICES.map((s) => {
                    const sig = market.signal(s.id, d.code);
                    if (!sig.demand && !sig.supply) {
                      return (
                        <td key={s.id} className="rounded px-2 py-1 text-center text-muted">
                          —
                        </td>
                      );
                    }
                    const mult = marketMultiplier(sig);
                    return (
                      <td key={s.id} className={cn("rounded px-2 py-1 text-center text-text", heatClass(mult))} title={`${d.code}, ${s.name}: ${sig.demand} requests, ${sig.supply} pros, fee ×${mult.toFixed(2)}`}>
                        {sig.demand} / {sig.supply}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="recruit" className="flex flex-col gap-3">
          <h2 id="recruit" className="text-xl">Where to recruit</h2>
          {gaps.length || waitlist.length ? (
            <ul className="flex flex-col divide-y divide-border rounded border border-border">
              {gaps.slice(0, 8).map((g) => (
                <li key={`${g.service}:${g.district}`} className="flex justify-between gap-3 px-4 py-2">
                  <span>
                    <span className="font-mono font-bold">{g.district}</span> {SERVICES.find((s) => s.id === g.service)?.name.toLowerCase()}
                  </span>
                  <span className="text-xs text-text-2 tnum">
                    {g.demand} {g.demand === 1 ? "request" : "requests"}, no pros
                  </span>
                </li>
              ))}
              {waitlist.slice(0, 6).map((w) => (
                <li key={w.district} className="flex justify-between gap-3 px-4 py-2">
                  <span>
                    <span className="font-mono font-bold">{w.district}</span> not covered yet
                  </span>
                  <span className="text-xs text-text-2 tnum">{w.n} on the waitlist</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-text-2">No requests are going unanswered for want of a pro.</p>
          )}
        </section>

        <section aria-labelledby="docs" className="flex flex-col gap-3">
          <h2 id="docs" className="text-xl">Documents to renew</h2>
          {alerts.length ? (
            <ul className="flex flex-col divide-y divide-border rounded border border-border">
              {alerts.slice(0, 10).map((a) => (
                <li key={`${a.id}:${a.problem}`} className="flex justify-between gap-3 px-4 py-2">
                  <Link href={`/admin/pros/${a.id}`}>{a.name}</Link>
                  <span className="text-xs font-bold text-warn">
                    {a.problem}
                    {a.due ? `, ${a.due}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Notice tone="ok" title="All current.">No approved pro has insurance running out in 30 days or a DBS over a year old.</Notice>
          )}
        </section>
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="signups" className="flex flex-col gap-3">
          <h2 id="signups" className="text-xl">Latest sign-ups</h2>
          <ul className="flex flex-col divide-y divide-border rounded border border-border">
            {signups.map((u) => (
              <li key={u.id} className="flex justify-between gap-3 px-4 py-2">
                <Link href={u.role === "cleaner" ? `/admin/pros/${u.id}` : `/admin/clients/${u.id}`}>{u.name}</Link>
                <span className="text-xs text-text-2" title={formatDateTime(u.created_at)}>
                  {u.role === "cleaner" ? "Pro" : "Household"}, {relativeTime(u.created_at)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="blog" className="flex flex-col gap-3">
          <h2 id="blog" className="text-xl">Blog</h2>
          <p className="text-text-2">
            {published} published, {posts.length - published} in draft. <Link href="/admin/blog">Write or edit a post</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
