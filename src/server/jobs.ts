import "server-only";
import { runPaymentRound } from "@/features/visits/engine";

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
  }
}

/** One timer per process: a dev-server reload re-runs instrumentation, and the timer must not double. */
export function startPaymentRounds(): void {
  if (g.__fixturePaymentTimer) return;
  g.__fixturePaymentTimer = setInterval(tick, EVERY_MS);
  g.__fixturePaymentTimer.unref();
  setTimeout(tick, FIRST_AFTER_MS).unref();
}
