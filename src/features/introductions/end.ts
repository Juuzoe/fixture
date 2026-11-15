import "server-only";
import type { Canceller } from "@/lib/visits";
import { stopVisits } from "@/features/visits/engine";
import { emailEnded } from "./emails";
import { setIntroductionStatus, type Introduction } from "./queries";

/**
 * Ends an accepted arrangement, whoever ends it. Marked ended first, so no payment round plans or holds another visit
 * meanwhile; then every visit still to come is cancelled by `by`, under the same rules as cancelling one, and both
 * sides are emailed.
 */
export async function endArrangement(intro: Introduction, by: Canceller): Promise<void> {
  setIntroductionStatus(intro.id, "ended");
  await stopVisits(intro.id, by);
  await emailEnded(intro, by);
}
