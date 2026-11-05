import { DefaultTemplate } from "@payloadcms/next/templates";
import { Gutter } from "@payloadcms/ui";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { balance, households, pros, searches, sources, visits, type Row } from "@/features/analytics/reports";
import { formatPence } from "@/lib/money";
import { DAYS, WINDOWS } from "@/lib/slots";

const RANGES = [7, 30, 90] as const;

function Bars({ rows, total, empty }: { rows: Row[]; total?: number; empty: string }) {
  if (!rows.length) return <p className="fx-muted">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.n));
  const sum = total ?? rows.reduce((a, r) => a + r.n, 0);
  return (
    <table className="fx-table">
      <tbody>
        {rows.map((r) => (
          <tr key={r.key}>
            <td>{r.key}</td>
            <td className="num">{r.n}</td>
            <td className="num fx-muted">{sum ? Math.round((r.n / sum) * 100) : 0}%</td>
            <td style={{ width: "40%" }}>
              <span className="fx-bar" style={{ width: `${(r.n / max) * 100}%` }} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Stat({ n, label, href }: { n: number | string; label: string; href?: string }) {
  const body = (
    <>
      <span className="fx-stat">{n}</span>
      <span className="fx-label">{label}</span>
    </>
  );
  return <div className="fx-card">{href ? <Link href={href}>{body}</Link> : body}</div>;
}

/** Heat of households' free windows: where demand sits in the week, so pros can be told which windows to keep free. */
function Windows({ grid }: { grid: number[][] }) {
  const max = Math.max(1, ...grid.flat());
  return (
    <table className="fx-heat">
      <thead>
        <tr>
          <th />
          {DAYS.map((d) => (
            <th key={d.n} scope="col">
              {d.short}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {WINDOWS.map((w, wi) => (
          <tr key={w.id}>
            <th scope="row">{w.label}</th>
            {DAYS.map((d) => {
              const n = grid[d.n - 1]?.[wi] ?? 0;
              return (
                <td key={d.n} title={`${d.long} ${w.label.toLowerCase()}: ${n}`} style={{ background: `color-mix(in oklch, var(--theme-success-500) ${Math.round((n / max) * 85)}%, var(--theme-elevation-50))` }}>
                  {n}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Who Fixture is for. Accounts cover everyone (what they told us and what they set up); visits and searches cover only
 * browsers that allowed analytics, so those numbers are a sample, labelled as such.
 */
export function AudienceView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, locale, visibleEntities } = initPageResult;
  if (!req.user) redirect("/sign-in?next=/admin/audience");
  const days = RANGES.find((d) => String(d) === String(searchParams?.days)) ?? 30;
  const v = visits(days);
  const src = sources(days);
  const s = searches(days);
  const h = households();
  const p = pros();
  const b = balance().slice(0, 20);

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      searchParams={searchParams}
      user={req.user}
      visibleEntities={visibleEntities}
    >
      <Gutter>
        <div className="fx-view">
          <header className="fx-section">
            <h1>Audience</h1>
            <p className="fx-lede">
              Who comes to Fixture and who signs up, households and pros side by side. Visits and searches count only browsers that allowed analytics; accounts count everyone.
            </p>
            <nav className="fx-links" aria-label="Period">
              {RANGES.map((d) => (
                <Link key={d} href={`/admin/audience?days=${d}`} aria-current={d === days ? "page" : undefined} style={d === days ? { fontWeight: 600 } : undefined}>
                  Last {d} days
                </Link>
              ))}
            </nav>
          </header>

          <section className="fx-section">
            <h2>Visits, last {days} days</h2>
            <div className="fx-grid">
              <Stat n={v.visitors} label="Visitors who allowed analytics" />
              <Stat n={v.pageViews} label="Pages they opened" />
              <Stat n={v.searchers} label="Searched Find a pro" />
              <Stat n={v.converted} label="Went on to make an account" />
            </div>
          </section>

          <div className="fx-columns">
            <section className="fx-section">
              <h2>Where visits come from</h2>
              {src.length ? (
                <table className="fx-table">
                  <thead>
                    <tr>
                      <th>Source</th>
                      <th className="num">Visitors</th>
                      <th className="num">Households</th>
                      <th className="num">Pros</th>
                    </tr>
                  </thead>
                  <tbody>
                    {src.map((r) => (
                      <tr key={`${r.source}/${r.medium}`}>
                        <td>
                          {r.source}
                          {r.medium ? <span className="fx-muted"> · {r.medium}</span> : null}
                        </td>
                        <td className="num">{r.visitors}</td>
                        <td className="num">{r.households}</td>
                        <td className="num">{r.pros}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="fx-muted">No visits recorded yet. They appear once visitors allow analytics in the cookie question.</p>
              )}
              <p className="fx-muted">Tag links you share with utm_source, utm_medium and utm_campaign to see them here by name. Pros&rsquo; invite links show as pro-invite.</p>
            </section>
            <section className="fx-section">
              <h2>Devices</h2>
              <Bars rows={v.devices} empty="No visits recorded yet." />
              <h2>Most opened pages</h2>
              {v.pages.length ? (
                <table className="fx-table">
                  <tbody>
                    {v.pages.map((pg) => (
                      <tr key={pg.path}>
                        <td>{pg.path}</td>
                        <td className="num">{pg.views === 1 ? "1 view" : `${pg.views} views`}</td>
                        <td className="num fx-muted">{pg.visitors === 1 ? "1 visitor" : `${pg.visitors} visitors`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="fx-muted">No visits recorded yet.</p>
              )}
            </section>
          </div>

          <div className="fx-columns">
            <section className="fx-section">
              <h2>Districts searched</h2>
              {s.districts.length ? (
                <table className="fx-table">
                  <thead>
                    <tr>
                      <th>District</th>
                      <th className="num">Visitors</th>
                      <th className="num">Searches</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.districts.map((r) => (
                      <tr key={r.district}>
                        <td>{r.district}</td>
                        <td className="num">{r.visitors}</td>
                        <td className="num">{r.searches}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="fx-muted">No searches recorded yet.</p>
              )}
            </section>
            <section className="fx-section">
              <h2>Services searched</h2>
              <Bars rows={s.services} empty="No searches recorded yet." />
            </section>
          </div>

          <section className="fx-section">
            <h2>Households</h2>
            <div className="fx-grid">
              <Stat n={h.total} label="Households" href="/admin/clients" />
              <Stat n={h.new30} label="New in 30 days" />
              <Stat n={h.asked} label="Have asked a pro" />
              <Stat n={h.withCard} label="Have saved a card" />
            </div>
          </section>
          <div className="fx-columns">
            <section className="fx-section">
              <h2>How households heard of Fixture</h2>
              <Bars rows={h.heardFrom} empty="No households yet." />
              {h.firstSource.length ? (
                <>
                  <h2>First visit, where analytics was allowed</h2>
                  <Bars rows={h.firstSource} empty="" />
                </>
              ) : null}
            </section>
            <section className="fx-section">
              <h2>Where households are</h2>
              <Bars rows={h.districts.slice(0, 15)} empty="No households yet." />
            </section>
          </div>
          <div className="fx-columns">
            <section className="fx-section">
              <h2>When households want someone</h2>
              <Windows grid={h.windows} />
              <p className="fx-muted">Households with each window ticked. Tell pros which ones to keep free.</p>
            </section>
            <section className="fx-section">
              <h2>What households ask for</h2>
              <Bars rows={h.services} empty="No requests yet." />
              <h2>How often, and how long</h2>
              <Bars rows={[...h.frequency, ...h.hours.slice(0, 5)]} empty="No households yet." />
            </section>
          </div>

          <section className="fx-section">
            <h2>Pros</h2>
            <div className="fx-grid">
              <Stat n={p.total} label="Pros signed up" href="/admin/pros" />
              <Stat n={p.new30} label="New in 30 days" />
              <Stat n={p.documentsReady} label="Hold DBS and insurance" />
              <Stat n={p.withPhoto} label="Have a photo" />
            </div>
          </section>
          <div className="fx-columns">
            <section className="fx-section">
              <h2>How pros heard of Fixture</h2>
              <Bars rows={p.heardFrom} empty="No pros yet." />
              {p.firstSource.length ? (
                <>
                  <h2>First visit, where analytics was allowed</h2>
                  <Bars rows={p.firstSource} empty="" />
                </>
              ) : null}
              <h2>Experience</h2>
              <Bars rows={p.experience} empty="No pros yet." />
            </section>
            <section className="fx-section">
              <h2>Services and rates</h2>
              <table className="fx-table">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th className="num">Pros</th>
                    <th className="num">Middle rate, an hour</th>
                  </tr>
                </thead>
                <tbody>
                  {p.services.map((r) => (
                    <tr key={r.id}>
                      <td>{r.name}</td>
                      <td className="num">{r.pros}</td>
                      <td className="num">{r.medianRate ? formatPence(r.medianRate) : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <h2>Where pros live</h2>
              <Bars rows={p.homeDistricts.slice(0, 12)} empty="No pros yet." />
              <h2>Vetting</h2>
              <Bars rows={p.status} empty="No pros yet." />
            </section>
          </div>

          <section className="fx-section">
            <h2>Supply and demand by district</h2>
            <p className="fx-lede">Households living there, visitors who searched it in 30 days, the waitlist, and approved pros who cover it. A district with demand and few pros is where to recruit next.</p>
            {b.length ? (
              <table className="fx-table">
                <thead>
                  <tr>
                    <th>District</th>
                    <th className="num">Households</th>
                    <th className="num">Searched (30 days)</th>
                    <th className="num">Waitlist</th>
                    <th className="num">Pros covering</th>
                  </tr>
                </thead>
                <tbody>
                  {b.map((r) => (
                    <tr key={r.district}>
                      <td>{r.district}</td>
                      <td className="num">{r.households}</td>
                      <td className="num">{r.searchers30}</td>
                      <td className="num">{r.waitlist}</td>
                      <td className="num" style={r.pros === 0 && r.households + r.searchers30 + r.waitlist > 0 ? { color: "var(--theme-error-500)", fontWeight: 600 } : undefined}>
                        {r.pros}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="fx-muted">No households, searches or pros yet.</p>
            )}
          </section>
        </div>
      </Gutter>
    </DefaultTemplate>
  );
}
