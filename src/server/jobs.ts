import "server-only";
import { runPaymentRound } from "@/features/visits/engine";
import { recordServerError } from "@/server/errors";
import { flushOutbox } from "@/server/mail/send";
import { applyRetentionHourly } from "@/server/retention";

/** Often enough that a visit is captured within minutes of its window closing; holds are placed days ahead anyway. */
const EVERY_MS = 10 * 60_000;
const FIRST_AFTER_MS = 30_000;

const g = globalThis as unknown as { __fixturePaymentTimer?: ReturnType<typeof setInterval> };

async function tick(): Promise<void> {
  try {
    const s = await runPaymentRound();
    if (s.planned || s.held || s.unconfirmed || s.captured || s.renewed || s.lapsed || s.failed) console.log("[payments] round", JSON.stringify(s));
  } catch (e) {
    console.error("[payments] round failed:", e);
    recordServerError(e, { source: "job", route: "payment round" });
  }
  // After the round, so the emails it wrote go out on this tick if the provider refused them the first time.
  try {
    const m = await flushOutbox();
    if (m.sent || m.failed) console.log("[mail] retried", JSON.stringify(m));
  } catch (e) {
    console.error("[mail] retry failed:", e);
    recordServerError(e, { source: "job", route: "email retries" });
  }
  retain();
}

/** What the privacy notice says is deleted, deleted. Its own try: a failure here must not stop payments or email. */
function retain(): void {
  try {
    const r = applyRetentionHourly();
    if (r && (r.events || r.waitlist || r.links || r.emails || r.errors)) console.log("[retention] removed", JSON.stringify(r));
  } catch (e) {
    console.error("[retention] failed:", e);
    recordServerError(e, { source: "job", route: "retention" });
  }
}

/** One timer per process: a dev-server reload re-runs instrumentation, and the timer must not double. */
export function startBackgroundJobs(): void {
  if (g.__fixturePaymentTimer) return;
  g.__fixturePaymentTimer = setInterval(tick, EVERY_MS);
  g.__fixturePaymentTimer.unref();
  setTimeout(tick, FIRST_AFTER_MS).unref();
}
