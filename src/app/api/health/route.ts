import config from "@payload-config";
import { connection } from "next/server";
import { getPayload } from "payload";
import { one } from "@/server/db/connection";
import { env } from "@/server/env";
import { retryableWhere } from "@/server/mail/policy";

/**
 * An email the retry job should still be sending, written this long ago, is stuck. Each email is tried when it is
 * written and then on every ten-minute job (src/server/jobs.ts) until MAX_ATTEMPTS (policy.ts) stops it, so one the
 * provider keeps refusing drops out after about forty minutes. Past an hour, the queue itself is not moving.
 */
const OUTBOX_STUCK_AFTER_MINUTES = 60;

const NO_STORE = { "cache-control": "no-store" };

/** The app's own database: the migrations it has run. */
function checkApp(): { ok: boolean; migrations?: number } {
  try {
    const row = one<{ n: number }>("SELECT COUNT(*) AS n FROM schema_migrations");
    return { ok: true, migrations: Number(row?.n ?? 0) };
  } catch (e) {
    // The reason goes to the log, not to whoever asked: it can name the database's path.
    console.error("[health] database check failed:", e);
    return { ok: false };
  }
}

/** Payload's database, which serves the blog and the admin: one count, which answers only once its tables are there. */
async function checkCms(): Promise<{ ok: boolean }> {
  try {
    const payload = await getPayload({ config });
    await payload.count({ collection: "admins", overrideAccess: true });
    return { ok: true };
  } catch (e) {
    console.error("[health] CMS database check failed:", e);
    return { ok: false };
  }
}

/**
 * Emails still worth sending that are older than OUTBOX_STUCK_AFTER_MINUTES. With no RESEND_API_KEY every email waits
 * in the outbox by design (Site health lists the missing key), so the queue is counted but does not fail the check.
 * Whether a key is set stays off this public answer, as /admin/health keeps it for the admin.
 */
function checkOutbox(now: Date): { ok: boolean; stuck?: number } {
  try {
    const worth = retryableWhere(now);
    const before = new Date(now.getTime() - OUTBOX_STUCK_AFTER_MINUTES * 60_000).toISOString();
    const row = one<{ n: number }>(`SELECT COUNT(*) AS n FROM email_outbox WHERE ${worth.sql} AND created_at < ?`, ...worth.params, before);
    const stuck = Number(row?.n ?? 0);
    return { ok: !env.RESEND_API_KEY || stuck === 0, stuck };
  } catch (e) {
    console.error("[health] email outbox check failed:", e);
    return { ok: false };
  }
}

/** What the release script and uptime monitors poll. 200 only when every check passes, 503 otherwise. */
export async function GET() {
  await connection();
  const { migrations, ...app } = checkApp();
  const cms = await checkCms();
  const outbox = checkOutbox(new Date());
  const ok = app.ok && cms.ok && outbox.ok;
  return Response.json({ ok, migrations, database: app, cms, outbox }, { status: ok ? 200 : 503, headers: NO_STORE });
}
