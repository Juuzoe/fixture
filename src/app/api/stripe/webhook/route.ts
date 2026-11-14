import { handleStripeEvent } from "@/features/visits/engine";
import { recordServerError } from "@/server/errors";
import { verifyWebhook } from "@/server/payments";

/**
 * Stripe's events about holds, captures, saved cards and pros' accounts. The signature is checked against the raw body
 * before anything is read from it. A 400 tells Stripe the request was not for us; a 500 makes it try again later.
 */
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "Missing Stripe-Signature" }, { status: 400 });
  const payload = await request.text();
  let event;
  try {
    event = await verifyWebhook(payload, signature);
  } catch (e) {
    console.error("[stripe] webhook signature check failed:", (e as Error).message);
    return Response.json({ error: "Signature check failed" }, { status: 400 });
  }
  try {
    const outcome = await handleStripeEvent(event);
    return Response.json({ received: true, outcome });
  } catch (e) {
    console.error(`[stripe] ${event.type} ${event.id} failed:`, e);
    // Caught here, so Next never sees it: kept for /admin/health by hand.
    recordServerError(e, { source: "route", route: `/api/stripe/webhook: ${event.type}` });
    return Response.json({ error: "Handling failed; Stripe will retry" }, { status: 500 });
  }
}
