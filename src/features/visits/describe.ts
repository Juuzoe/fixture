// What a visit row says to each side: where its money stands, in plain words, and what they can do about it.
import type { StatusKind } from "@/components/status";
import { formatPence } from "@/lib/money";
import { isLateCancellation, VISIT_RULES, visitLabel } from "@/lib/visits";
import type { Visit } from "./queries";

export type Viewer = "household" | "pro" | "admin";

export type VisitView = {
  id: string;
  when: string;
  kind: StatusKind;
  /** Set on a cover visit: who covers it, and for the pro covering it, where to go and who to ring. */
  cover: string | null;
  line: string;
  cancel: { consequence: string; confirmLabel: string } | null;
  confirmHold: boolean;
  findCover: boolean;
};

const KIND: Record<Visit["status"], StatusKind> = { scheduled: "scheduled", confirmed: "confirmed", unconfirmed: "unconfirmed", completed: "paid", cancelled: "cancelled" };

const shortDate = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", day: "numeric", month: "short" });

function first(name: string): string {
  return name.split(" ")[0] ?? name;
}

function householdLine(v: Visit, holdFrom: string): string {
  const price = formatPence(v.price_pence);
  const pro = first(v.cleaner_name);
  switch (v.status) {
    case "scheduled":
      return `${price} is held on your card from ${holdFrom} and charged after the visit.`;
    case "confirmed":
      return `${price} held on your card, charged after the visit.`;
    case "unconfirmed":
      return {
        no_card: `Not confirmed: there is no card to hold ${price} on. Save one on Your home.`,
        pro_payouts: `Not confirmed yet: ${pro} is still setting up how Fixture pays them. Nothing is held on your card.`,
        declined: `Your card declined the ${price} hold. Save another card on Your home, or Fixture tries again tomorrow.`,
        authentication: `Your bank wants you to confirm the ${price} hold before the visit is confirmed.`,
        expired: "The hold lapsed. Fixture places it again in the next few minutes.",
      }[v.problem ?? "no_card"];
    case "completed":
      return `Paid ${formatPence(v.captured_pence)}: ${formatPence(v.captured_pence - v.fee_captured_pence)} to ${pro}, ${formatPence(v.fee_captured_pence)} to Fixture.`;
    case "cancelled":
      if (v.cancelled_by === "household" && v.captured_pence > 0)
        return `You cancelled under 24 hours before: ${formatPence(v.captured_pence)} charged, all of it to ${pro}. The rest of the hold was released.`;
      if (v.cancelled_by === "household") return "You cancelled. Nothing was charged.";
      if (v.cancelled_by === "pro") return v.covered_by ? `${pro} cancelled and someone else covers it. Nothing was charged for this one.` : `${pro} cancelled. Nothing was charged, and Fixture is finding cover.`;
      return v.problem ? "It was never confirmed, so it did not go ahead. Nothing was charged." : "Cancelled by Fixture. Nothing was charged.";
  }
}

function proLine(v: Visit, holdFrom: string): string {
  const share = formatPence(v.pro_share_pence);
  const household = first(v.household_name);
  switch (v.status) {
    case "scheduled":
      return `${share} to you. Held on ${household}'s card from ${holdFrom}.`;
    case "confirmed":
      return `Confirmed: ${share} to you after the visit.`;
    case "unconfirmed":
      return v.problem === "pro_payouts"
        ? `Not confirmed: set up payouts on Your profile so ${household}'s card can be held.`
        : `Not confirmed: ${household}'s card has not taken the hold yet. Go only once this says Confirmed.`;
    case "completed":
      return `Paid: ${formatPence(v.captured_pence - v.fee_captured_pence)} to you.`;
    case "cancelled":
      if (v.cancelled_by === "household" && v.captured_pence > 0) return `${household} cancelled under 24 hours before: ${formatPence(v.captured_pence)} to you.`;
      if (v.cancelled_by === "household") return `${household} cancelled in time. Nothing to pay.`;
      if (v.cancelled_by === "pro") return `You cancelled. ${household} was not charged.`;
      return v.problem ? "It was never confirmed, so it did not go ahead." : "Cancelled by Fixture.";
  }
}

function adminLine(v: Visit): string {
  const base = `${formatPence(v.price_pence)}: ${formatPence(v.pro_share_pence)} to the pro, ${formatPence(v.fee_pence)} fee.`;
  switch (v.status) {
    case "scheduled":
      return `${base} No hold yet.`;
    case "confirmed":
      return `${base} Held on ${v.payment_intent_id}.`;
    case "unconfirmed":
      return `${base} Not held: ${v.problem ?? "unknown"}${v.problem_detail ? `, ${v.problem_detail}` : ""}.`;
    case "completed":
      return `${base} Captured ${formatPence(v.captured_pence)}, Fixture kept ${formatPence(v.fee_captured_pence)}.`;
    case "cancelled":
      return `${base} Cancelled by ${v.cancelled_by}${v.cancelled_late ? ", late" : ""}; captured ${formatPence(v.captured_pence)}, Fixture kept ${formatPence(v.fee_captured_pence)}.`;
  }
}

function cancelFor(v: Visit, viewer: Viewer, now: Date): VisitView["cancel"] {
  const open = v.status === "scheduled" || v.status === "confirmed" || v.status === "unconfirmed";
  if (!open || new Date(v.starts_at).getTime() <= now.getTime()) return null;
  const held = v.status === "confirmed";
  if (viewer === "household") {
    if (held && isLateCancellation(v.starts_at, now)) {
      const half = formatPence(Math.round(v.price_pence * VISIT_RULES.lateCancelShare));
      return {
        consequence: `It is under 24 hours before the window opens, so half the price, ${half}, is charged, and all of it goes to ${first(v.cleaner_name)}. Fixture takes nothing. The rest of the hold is released.`,
        confirmLabel: `Cancel and pay ${half}`,
      };
    }
    return { consequence: held ? "It is more than 24 hours away: the hold is released and nothing is charged." : "Nothing is held for this visit, so nothing is charged.", confirmLabel: "Cancel visit" };
  }
  if (viewer === "pro") return { consequence: `${first(v.household_name)} is not charged, and any hold on their card is released. Fixture looks for someone to cover it.`, confirmLabel: "Cancel visit" };
  return { consequence: "Fixture cancels it: the household is not charged and any hold is released.", confirmLabel: "Cancel visit" };
}

export function describeVisit(v: Visit, viewer: Viewer, now: Date): VisitView {
  const holdFrom = shortDate.format(new Date(new Date(v.starts_at).getTime() - VISIT_RULES.holdLeadDays * 86_400_000));
  const future = new Date(v.starts_at).getTime() > now.getTime();
  return {
    id: v.id,
    when: visitLabel(v.starts_at, v.window),
    kind: KIND[v.status],
    cover: !v.cover_for
      ? null
      : viewer === "pro"
        ? `Cover for another pro: ${v.household_name}, ${[v.household_address_line, v.household_postcode].filter(Boolean).join(", ")}${v.household_phone ? `, ${v.household_phone}` : ""}`
        : `Covered by ${v.cleaner_name}`,
    line: viewer === "household" ? householdLine(v, holdFrom) : viewer === "pro" ? proLine(v, holdFrom) : adminLine(v),
    cancel: cancelFor(v, viewer, now),
    confirmHold: viewer === "household" && v.status === "unconfirmed" && v.problem === "authentication" && Boolean(v.payment_intent_id) && future,
    findCover: viewer === "admin" && v.status === "cancelled" && v.cancelled_by === "pro" && !v.covered_by && future,
  };
}
