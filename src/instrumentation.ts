/** Starts the payment round once per server process. Not during `next build`, which also loads this file. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { startPaymentRounds } = await import("./server/jobs");
  startPaymentRounds();
}
