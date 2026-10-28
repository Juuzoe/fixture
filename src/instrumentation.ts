/** Starts the payment round and the email retries once per server process. Not during `next build`, which also loads this file. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { startBackgroundJobs } = await import("./server/jobs");
  startBackgroundJobs();
}
