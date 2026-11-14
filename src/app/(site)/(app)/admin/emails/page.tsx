import type { Metadata } from "next";
import { Button } from "@/components/button";
import { EmptyState, Notice } from "@/components/feedback";
import { Status } from "@/components/status";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { sendWaitingEmailsNow } from "@/features/admin/email-actions";
import { formatDateTime, relativeTime } from "@/lib/dates";
import { requireAdmin } from "@/server/auth/session";
import { env } from "@/server/env";
import { countUnsent, listOutbox, type OutboxEntry } from "@/server/mail/outbox";
import { MAIL_KINDS, MAX_ATTEMPTS, SECRET_KINDS } from "@/server/mail/policy";

export const metadata: Metadata = { title: "Emails" };

function StatusOf({ e }: { e: OutboxEntry }) {
  if (e.status === "sent") return <Status kind="confirmed" word="Sent" />;
  if (e.status === "failed") return <Status kind="unconfirmed" word={e.attempts >= MAX_ATTEMPTS ? "Gave up" : "Not sent yet"} />;
  return <Status kind="scheduled" word="Waiting" />;
}

export default async function AdminEmails({ searchParams }: PageProps<"/admin/emails">) {
  await requireAdmin("/admin/emails");
  const sp = await searchParams;
  const emails = listOutbox(100);
  const unsent = countUnsent();
  const configured = Boolean(env.RESEND_API_KEY);
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">Emails</h1>
        <p className="measure text-text-2">
          Every email Fixture sends is written here first. One that does not go out is tried again every ten minutes, five times at most, while it is still worth sending: an hour for a password link, a day for an email confirmation, three days for anything else.
        </p>
      </header>

      {configured ? null : (
        <Notice tone="warn" title="No email provider on this server.">
          RESEND_API_KEY is not set, so emails are kept here and nobody receives them. Set it and the waiting ones still worth sending go out on the next round.
        </Notice>
      )}
      {sp.flushed ? (
        <Notice tone={sp.failed === "0" ? "ok" : "warn"} title="Tried the waiting emails.">
          {sp.sent} sent, {sp.failed} refused by the provider.
        </Notice>
      ) : null}

      <form action={sendWaitingEmailsNow} className="flex flex-wrap items-center gap-3">
        {!configured ? (
          <Button type="submit" variant="secondary" size="sm" disabled disabledReason="Set RESEND_API_KEY first: there is no provider to send through.">
            Send the waiting emails now
          </Button>
        ) : unsent.pending + unsent.failed === 0 ? (
          <Button type="submit" variant="secondary" size="sm" disabled disabledReason="Nothing is waiting.">
            Send the waiting emails now
          </Button>
        ) : (
          <Button type="submit" variant="secondary" size="sm">
            Send the waiting emails now
          </Button>
        )}
        <span className="text-xs text-muted tnum">
          Last seven days: {unsent.pending} waiting, {unsent.failed} refused.
        </span>
      </form>

      <Table
        status={emails.length ? "ready" : "empty"}
        loading={null}
        error={null}
        caption="Emails, newest first"
        empty={<EmptyState title="No emails yet.">The first is the confirmation link a new account gets at sign-up.</EmptyState>}
      >
        <THead>
          <tr>
            <Th>Sent to</Th>
            <Th>Email</Th>
            <Th>Status</Th>
            <Th>Written</Th>
          </tr>
        </THead>
        <TBody>
          {emails.map((e) => (
            <Tr key={e.id}>
              <Td className="font-mono text-xs">{e.to_email}</Td>
              <Td>
                <span className="block text-xs text-muted">{(MAIL_KINDS as Record<string, string>)[e.kind] ?? e.kind}</span>
                <details>
                  <summary className="cursor-pointer font-bold">{e.subject}</summary>
                  {SECRET_KINDS.has(e.kind) ? (
                    <p className="pt-2 text-xs text-muted">It holds a link that signs someone in, so it is not shown here.</p>
                  ) : (
                    <pre className="whitespace-pre-wrap pt-2 font-mono text-xs text-text-2">{e.body}</pre>
                  )}
                </details>
              </Td>
              <Td>
                <StatusOf e={e} />
                {e.error ? <span className="block text-xs text-muted">{e.error}</span> : null}
              </Td>
              <Td>
                <span title={formatDateTime(e.created_at)}>{relativeTime(e.created_at)}</span>
              </Td>
            </Tr>
          ))}
        </TBody>
      </Table>
    </div>
  );
}
