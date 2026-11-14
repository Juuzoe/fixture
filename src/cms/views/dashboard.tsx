import { Gutter } from "@payloadcms/ui";
import Link from "next/link";
import type { AdminViewServerProps } from "payload";
import { headline, money } from "@/features/admin/dashboard";
import { sources, visits } from "@/features/analytics/reports";
import { listNeedingFixture } from "@/features/visits/queries";
import { readSetupFacts } from "@/features/admin/health";
import { formatPence } from "@/lib/money";
import { setupChecks, setupLeft } from "@/lib/setup-checks";
import { countServerErrorsToday } from "@/server/errors";
import { countUnsent } from "@/server/mail/outbox";

function Card({ n, label, href, alert }: { n: number | string; label: string; href: string; alert?: boolean }) {
  return (
    <div className={alert ? "fx-card fx-alert" : "fx-card"}>
      <Link href={href}>
        <span className="fx-stat">{n}</span>
        <span className="fx-label">{label}</span>
      </Link>
    </div>
  );
}

/**
 * The admin's front page: what needs doing today, the numbers that matter, who is arriving, and the content. Each card
 * opens the page where the thing is done.
 */
export async function Dashboard({ initPageResult }: AdminViewServerProps) {
  const { req } = initPageResult;
  const h = headline();
  const m = money();
  const v = visits(30);
  const top = sources(30)[0];
  const needing = listNeedingFixture(new Date()).length;
  const unsent = countUnsent();
  const emails = unsent.pending + unsent.failed;
  const errors = countServerErrorsToday();
  const setup = setupLeft(setupChecks(readSetupFacts()));
  const [published, drafts] = await Promise.all([
    req.payload.count({ collection: "posts", where: { _status: { equals: "published" } }, req }),
    req.payload.count({ collection: "posts", where: { _status: { equals: "draft" } }, req }),
  ]);
  const first = (req.user && "name" in req.user && typeof req.user.name === "string" ? req.user.name : "").split(" ")[0];

  return (
    <Gutter>
      <div className="fx-view">
        <header className="fx-section">
          <h1>{first ? `Hello, ${first}` : "Fixture admin"}</h1>
          <p className="fx-lede">What needs you first, then how Fixture is doing. Every card opens the page where it is done.</p>
        </header>

        <section className="fx-section">
          <h2>Needs you</h2>
          <div className="fx-grid">
            <Card n={h.prosToVet} label="Pros to vet" href="/admin/pros?status=pending" alert={h.prosToVet > 0} />
            <Card n={h.waitingOver48h} label="Requests unanswered for two days" href="/admin/board" alert={h.waitingOver48h > 0} />
            <Card n={needing} label="Visits with a payment or cover problem" href="/admin/board" alert={needing > 0} />
            <Card n={emails} label={unsent.failed ? `Emails not sent, ${unsent.failed} failed` : "Emails waiting to send"} href="/admin/emails" alert={emails > 0} />
            <Card n={errors} label="Kinds of server error in the last day" href="/admin/health" alert={errors > 0} />
            <Card n={setup} label="Set-up steps left on this server" href="/admin/health" alert={setup > 0} />
          </div>
        </section>

        <section className="fx-section">
          <h2>How Fixture is doing</h2>
          <div className="fx-grid">
            <Card n={h.households} label={`Households, ${h.householdsNew30} new in 30 days`} href="/admin/clients" />
            <Card n={h.prosApproved} label="Approved pros" href="/admin/pros?status=approved" />
            <Card n={h.active} label={`Running arrangements, ${h.waiting} requests waiting`} href="/admin/introductions" />
            <Card n={h.acceptRate === null ? "–" : `${Math.round(h.acceptRate * 100)}%`} label="Requests accepted, 90 days" href="/admin/dashboard" />
            <Card n={formatPence(m.recurringFeePerMonth)} label="Fixture’s fee a month, running arrangements" href="/admin/dashboard" />
            <Card n={h.waitlist} label="On the waitlist outside our districts" href="/admin/board" />
          </div>
        </section>

        <section className="fx-section">
          <h2>Who is arriving, last 30 days</h2>
          <div className="fx-grid">
            <Card n={v.visitors} label="Visitors who allowed analytics" href="/admin/audience" />
            <Card n={v.searchers} label="Searched Find a pro" href="/admin/audience" />
            <Card n={v.converted} label="Made an account" href="/admin/audience" />
            <Card n={top ? top.source : "–"} label="Biggest source of visits" href="/admin/audience" />
          </div>
        </section>

        <section className="fx-section">
          <h2>Content</h2>
          <div className="fx-grid">
            <Card n={published.totalDocs} label={`Guides live, ${drafts.totalDocs} in draft`} href="/admin/collections/posts" />
          </div>
          <nav className="fx-links" aria-label="Content">
            <Link href="/admin/collections/posts/create">Write a guide</Link>
            <Link href="/admin/collections/media">Pictures</Link>
            <Link href="/admin/globals/site-settings">Announcement bar</Link>
            <Link href="/blog">See the blog</Link>
          </nav>
        </section>
      </div>
    </Gutter>
  );
}
