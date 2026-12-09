import type { Instrumentation } from "next";

/** Starts the payment round and the email retries once per server process. Not during `next build`, which also loads this file. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  // The read-only demo (DATABASE_TEMPLATE) takes no payments and keeps nothing, so it runs no jobs.
  if (process.env.DATABASE_TEMPLATE) return;
  const { startBackgroundJobs } = await import("./server/jobs");
  startBackgroundJobs();
}

/**
 * Every error the server catches while answering a page, a route or an action is kept for /admin/health, so the owner
 * reads about a crash there and not from the person it happened to. A page that was not found and a redirect are not
 * errors and do not come here.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, _request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  if (process.env.DATABASE_TEMPLATE) return console.error(err);
  const [{ recordServerError }, { routePattern }] = await Promise.all([import("./server/errors"), import("./lib/server-errors")]);
  recordServerError(err, { source: context.routeType, route: routePattern(context.routePath) });
};
