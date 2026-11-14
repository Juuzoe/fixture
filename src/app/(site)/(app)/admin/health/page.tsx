import type { Metadata } from "next";
import { EmptyState, Notice } from "@/components/feedback";
import { Status } from "@/components/status";
import { Dash, Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { readSetupFacts, whereLabel } from "@/features/admin/health";
import { formatDateTime, relativeTime } from "@/lib/dates";
import { ERROR_KEEP_DAYS } from "@/lib/server-errors";
import { setupChecks, setupLeft, type SetupState } from "@/lib/setup-checks";
import { requireAdmin } from "@/server/auth/session";
import { listServerErrors } from "@/server/errors";

export const metadata: Metadata = { title: "Site health" };

function StateOf({ state }: { state: SetupState }) {
  if (state === "done") return <Status kind="confirmed" word="Done" />;
  if (state === "todo") return <Status kind="unconfirmed" word="Needs you" />;
  return <Status kind="scheduled" word="Your choice" />;
}

/**
 * What this server still needs before real households use it, and every error it has caught. The first half is the part
 * of a pre-launch check the server can answer about itself; the second is the error log, kept here because the site
 * sends nothing to an outside monitoring service.
 */
export default async function AdminHealth() {
  await requireAdmin("/admin/health");
  const checks = setupChecks(readSetupFacts());
  const left = setupLeft(checks);
  const errors = listServerErrors(100);
  const now = new Date();

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">Site health</h1>
        <p className="measure text-text-2">How this server is set up, and the errors it has caught. Nothing on this page names a person.</p>
      </header>

      <section className="flex flex-col gap-3" aria-labelledby="setup-heading">
        <h2 id="setup-heading" className="text-xl">
          Set-up
        </h2>
        {left ? (
          <Notice tone="warn" title={left === 1 ? "One thing to do before real households use this server." : `${left} things to do before real households use this server.`}>
            Run each command from your own machine. A command that ends in a name with no value asks for the secret and does not show it. A setting whose name starts NEXT_PUBLIC_, and SEARCH_INDEXING, are read when the site is built, so release after changing one.
          </Notice>
        ) : (
          <Notice tone="ok" title="Nothing left to set up.">
            What only a person can test is in deploy/README.md: a real card from sign-up to refund, and an email arriving in a real inbox.
          </Notice>
        )}
        <Table status="ready" loading={null} empty={null} error={null} caption="Set-up checks for this server">
          <THead>
            <tr>
              <Th>Setting</Th>
              <Th>State</Th>
              <Th>What it means</Th>
            </tr>
          </THead>
          <TBody>
            {checks.map((c) => (
              <Tr key={c.id}>
                <Td className="font-bold">{c.label}</Td>
                <Td>
                  <StateOf state={c.state} />
                </Td>
                <Td>
                  <span className="measure block text-text-2">{c.detail}</span>
                  {c.command ? <code className="mt-2 block w-fit max-w-full overflow-x-auto rounded border border-border bg-surface-2 px-3 py-2 text-xs">{c.command}</code> : null}
                </Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="errors-heading">
        <h2 id="errors-heading" className="text-xl">
          Errors on the server
        </h2>
        <p className="measure text-text-2">
          An error caught while answering a page, a form or Stripe, or in the ten-minute job, is listed once, with how many times it has happened. The reference is the one the error page shows, so a person who writes in can be matched to a row. A row goes {ERROR_KEEP_DAYS} days after the error was last seen.
        </p>
        <Table
          status={errors.length ? "ready" : "empty"}
          loading={null}
          error={null}
          caption="Errors the server caught, latest first"
          empty={<EmptyState title={`No errors in the last ${ERROR_KEEP_DAYS} days.`}>The server log has the full trace of each one when there is one: journalctl -u fixture on the server.</EmptyState>}
        >
          <THead>
            <tr>
              <Th>Last seen</Th>
              <Th>Where</Th>
              <Th>What it said</Th>
              <Th numeric>Times</Th>
              <Th>Reference</Th>
            </tr>
          </THead>
          <TBody>
            {errors.map((e) => (
              <Tr key={e.id}>
                <Td>
                  <span className="block">{relativeTime(e.last_at, now)}</span>
                  <span className="block text-xs text-muted tnum">{formatDateTime(e.last_at)}</span>
                </Td>
                <Td>{whereLabel(e.source, e.route)}</Td>
                <Td className="font-mono text-xs">{e.message}</Td>
                <Td numeric>{e.count}</Td>
                <Td className="font-mono text-xs">{e.digest || <Dash />}</Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </section>
    </div>
  );
}
