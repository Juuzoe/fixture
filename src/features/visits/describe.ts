// What a visit row says to each side: where its money stands, in plain words, and what they can do about it.
import type { StatusKind } from "@/components/status";
import { BRAND } from "@/lib/brand";
import { formatPence } from "@/lib/money";
import { canChangeFreely, isLateCancellation, momentLabel, moveAnswerBy, noShowWindow, VISIT_RULES, visitLabel } from "@/lib/visits";
import type { Visit } from "./queries";

export type Viewer = "household" | "pro" | "admin";

/**
 * What the page knows about the money behind the visits it lists, for the side reading them. Left out, a line says
 * what it said before: that the price is held from a date.
 */
export type MoneyFacts = {
  /** The household has a card saved. */
  hasCard?: boolean;
  /** Stripe can pay the pro. */
  payoutsOn?: boolean;
};

export type VisitView = {
  id: string;
  when: string;
  kind: StatusKind;
  /** A second chip beside the status while the visit is still on: a move waiting for the pro, or one agreed. */
  change: StatusKind | null;
  /** Set on a cover visit: who covers it, and for the pro covering it, where to go and who to ring. */
  cover: string | null;
  /** What a move means for this side, above the money line: where to, by when, and that the pay is the same. */
  moveLine: string | null;
  line: string;
  /** Where this side puts right what the line says is missing: a card, or payouts. */
  remedy: { href: string; label: string } | null;
  /** `chargePence` is what the confirm says cancelling costs this side; the server refuses to take more than that. */
  cancel: { label: string; consequence: string; confirmLabel: string; chargePence: number } | null;
  /** The household can skip it: 24 hours or more before the window. */
  skip: { consequence: string } | null;
  /** The household can ask to move it. The list works out which windows to offer. */
  canMove: boolean;
  /** A move is waiting: the household can take it back, the pro can answer it. */
  withdrawMove: boolean;
  /** `moveId` is the request this page shows: the answer is refused if the household has replaced it since. */
  answerMove: { to: string; moveId: string } | null;
  /** The household can say nobody came: from the window opening until a day after it closes. */
  noShow: { consequence: string } | null;
  confirmHold: boolean;
  findCover: boolean;
};

const KIND: Record<Visit["status"], StatusKind> = { scheduled: "scheduled", confirmed: "confirmed", unconfirmed: "unconfirmed", completed: "paid", cancelled: "cancelled" };

const shortDate = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", day: "numeric", month: "short" });

function first(name: string): string {
  return name.split(" ")[0] ?? name;
}

function isOpen(v: Visit): boolean {
  return v.status === "scheduled" || v.status === "confirmed" || v.status === "unconfirmed";
}

/** The move still waiting for the pro, while there is time left to answer it. */
function pendingMove(v: Visit, now: Date): { to: string; answerBy: string } | null {
  if (!v.move_id || !v.move_to_starts_at || !v.move_to_window || !isOpen(v)) return null;
  const by = moveAnswerBy(v.starts_at, v.move_to_starts_at);
  if (now.getTime() > by.getTime()) return null;
  return { to: visitLabel(v.move_to_starts_at, v.move_to_window), answerBy: momentLabel(by) };
}

function householdLine(v: Visit, holdFrom: string, facts: MoneyFacts): string {
  const price = formatPence(v.price_pence);
  const pro = first(v.cleaner_name);
  if (v.no_show_reported_at) {
    return v.no_show_money === "captured"
      ? `You reported that nobody came. This visit had already been charged, ${formatPence(v.captured_pence)}: Fixture checks with ${pro} and refunds it by hand if nobody came.`
      : `You reported that nobody came. The hold was released and nothing was charged. ${pro} and Fixture have been told.`;
  }
  if (v.skipped_at) return "You skipped this visit. Nothing was charged, and the visits after it carry on.";
  switch (v.status) {
    case "scheduled":
      // With no card there is nothing to hold it on, and the line must not say there will be.
      if (facts.hasCard === false) return `No card is saved, so ${price} cannot be held from ${holdFrom}. Save one on Your details and it will be.`;
      return `${price} is held on your card from ${holdFrom} and charged after the visit.`;
    case "confirmed":
      return `${price} held on your card, charged after the visit.`;
    case "unconfirmed":
      return {
        no_card: `Not confirmed: there is no card to hold ${price} on. Save one on Your details.`,
        pro_payouts: `Not confirmed yet: ${pro} is still setting up how Fixture pays them. Nothing is held on your card.`,
        declined: `Your card declined the ${price} hold. Save another card on Your details, or Fixture tries again tomorrow.`,
        authentication: `Your bank wants you to confirm the ${price} hold before the visit is confirmed.`,
        expired: "The hold lapsed. Fixture places it again in the next few minutes.",
      }[v.problem ?? "no_card"];
    case "completed":
      return `Paid ${formatPence(v.captured_pence)}: ${formatPence(v.captured_pence - v.fee_captured_pence)} to ${pro}, ${formatPence(v.fee_captured_pence)} to Fixture.`;
    case "cancelled":
      if (v.cancelled_by === "household" && v.captured_pence > 0)
        return `You cancelled under 24 hours before: ${formatPence(v.captured_pence)} charged, all of it to ${pro}. The rest of the hold was released.`;
      if (v.cancelled_by === "household") return "You cancelled. Nothing was charged.";
      if (v.cancelled_by === "pro" && v.covered_by) return `${pro} cancelled and someone else covers it. Nothing was charged for this one.`;
      // The household skipped or cancelled the cover visit itself: nobody is being looked for.
      if (v.cancelled_by === "pro" && v.cover_called_off) return `${pro} cancelled, and you called off the cover visit. Nothing was charged.`;
      if (v.cancelled_by === "pro") return `${pro} cancelled. Nothing was charged, and Fixture is finding cover.`;
      return v.problem ? "It was never confirmed, so it did not go ahead. Nothing was charged." : "Cancelled by Fixture. Nothing was charged.";
  }
}

function proLine(v: Visit, holdFrom: string, facts: MoneyFacts): string {
  const share = formatPence(v.pro_share_pence);
  const household = first(v.household_name);
  if (v.no_show_reported_at) {
    const reply = `If you did go, tell Fixture: ${BRAND.supportEmail}.`;
    return v.no_show_money === "captured"
      ? `${household} reported that nobody came, after this visit was paid: ${formatPence(v.captured_pence - v.fee_captured_pence)} to you. Fixture checks with you both before refunding anything. ${reply}`
      : `${household} reported that nobody came. The hold was released, so nothing is paid for this visit. ${reply}`;
  }
  if (v.skipped_at) return `${household} skipped this visit in good time, so do not go. Nothing is paid for it; your other visits are unchanged.`;
  switch (v.status) {
    case "scheduled":
      if (facts.payoutsOn === false) return `${share} to you. ${household}'s card can only be held once payouts are set up on Your profile.`;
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
  if (v.no_show_reported_at) {
    const money =
      v.no_show_money === "captured"
        ? `already captured ${formatPence(v.captured_pence)}, Fixture kept ${formatPence(v.fee_captured_pence)}; a refund is made in the Stripe dashboard${v.payment_intent_id ? `, payment ${v.payment_intent_id}` : ""}`
        : "hold released, nothing captured";
    return `${base} No-show reported ${momentLabel(new Date(v.no_show_reported_at))}: ${money}.${v.no_show_resolved_at ? " Dealt with." : ""}`;
  }
  if (v.skipped_at) return `${base} Skipped by the household in time; nothing captured.`;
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

/** A move asked or agreed, in this side's words. A move never changes the price, and each side is told so. */
function moveLineFor(v: Visit, viewer: Viewer, now: Date): string | null {
  if (!isOpen(v)) return null;
  const pro = first(v.cleaner_name);
  const household = first(v.household_name);
  const pending = pendingMove(v, now);
  if (pending) {
    if (viewer === "household") return `You asked ${pro} to move this to ${pending.to}. It stays here until they say yes; they have until ${pending.answerBy}.`;
    if (viewer === "pro") return `${household} asks to move this to ${pending.to}. Your pay stays ${formatPence(v.pro_share_pence)}. Answer by ${pending.answerBy}, or it stays where it is.`;
    return `Move asked: to ${pending.to}. The pro answers by ${pending.answerBy}, or it stays where it is.`;
  }
  if (!v.moved_from) return null;
  const from = visitLabel(v.moved_from, v.intro_window);
  if (viewer === "household") return `Moved from ${from}, as ${pro} agreed. The price is the same.`;
  if (viewer === "pro") return `Moved from ${from} at ${household}'s request. Your pay is the same, ${formatPence(v.pro_share_pence)}.`;
  return `Moved from ${from} at the household's request.`;
}

function cancelFor(v: Visit, viewer: Viewer, now: Date): VisitView["cancel"] {
  if (!isOpen(v) || new Date(v.starts_at).getTime() <= now.getTime()) return null;
  const held = v.status === "confirmed";
  if (viewer === "household") {
    // With a day or more to go a household skips instead: the same release, said as what it is.
    if (canChangeFreely(v.starts_at, now)) return null;
    if (held && isLateCancellation(v.starts_at, now)) {
      const halfPence = Math.round(v.price_pence * VISIT_RULES.lateCancelShare);
      const half = formatPence(halfPence);
      return {
        chargePence: halfPence,
        // The price is on the button itself, before it is pressed.
        label: `Cancel visit and pay ${half}`,
        consequence: `It is under 24 hours before the window opens, so half the price, ${half}, is charged, and all of it goes to ${first(v.cleaner_name)}. Fixture takes nothing. The rest of the hold is released.`,
        confirmLabel: `Cancel and pay ${half}`,
      };
    }
    return { label: "Cancel visit", consequence: "It is under 24 hours before the window opens, but nothing is held for this visit, so nothing is charged.", confirmLabel: "Cancel visit", chargePence: 0 };
  }
  if (viewer === "pro") return { label: "Cancel visit", consequence: `${first(v.household_name)} is not charged, and any hold on their card is released. Fixture looks for someone to cover it.`, confirmLabel: "Cancel visit", chargePence: 0 };
  return { label: "Cancel visit", consequence: "Fixture cancels it: the household is not charged and any hold is released.", confirmLabel: "Cancel visit", chargePence: 0 };
}

function skipFor(v: Visit, viewer: Viewer, now: Date): VisitView["skip"] {
  if (viewer !== "household" || !isOpen(v) || !canChangeFreely(v.starts_at, now)) return null;
  const pro = first(v.cleaner_name);
  const money = v.status === "confirmed" ? `It is more than 24 hours away, so the ${formatPence(v.price_pence)} hold on your card is released and nothing is charged.` : "Nothing is held for this visit yet, so nothing is charged.";
  return { consequence: `${money} ${pro} is told not to come. Only this visit is off: the ones after it carry on.` };
}

function noShowFor(v: Visit, viewer: Viewer, now: Date): VisitView["noShow"] {
  if (viewer !== "household" || v.no_show_reported_at || noShowWindow(v.starts_at, v.ends_at, now) !== "open") return null;
  const pro = first(v.cleaner_name);
  if (v.status === "confirmed") {
    return { consequence: `The ${formatPence(v.price_pence)} hold on your card is released and nothing is charged. ${pro} and Fixture are told, and you see who else is free in this slot.` };
  }
  if (v.status === "completed") {
    return {
      consequence: `This visit was charged, ${formatPence(v.captured_pence)}, when its window closed. Reporting it does not refund it by itself: Fixture is told, checks with ${pro}, and refunds it by hand if nobody came. You see who else is free in this slot.`,
    };
  }
  return null;
}

/** The page that fixes what stops a visit being held, for the side that can fix it. */
function remedyFor(v: Visit, viewer: Viewer, facts: MoneyFacts): VisitView["remedy"] {
  if (!isOpen(v)) return null;
  if (viewer === "household") {
    const needsCard = (v.status === "scheduled" && facts.hasCard === false) || (v.status === "unconfirmed" && (!v.problem || v.problem === "no_card" || v.problem === "declined"));
    return needsCard ? { href: "/account#card", label: "Open Your details" } : null;
  }
  if (viewer === "pro") {
    const needsPayouts = (v.status === "scheduled" && facts.payoutsOn === false) || (v.status === "unconfirmed" && v.problem === "pro_payouts");
    return needsPayouts ? { href: "/account#payouts", label: "Open Your profile" } : null;
  }
  return null;
}

export function describeVisit(v: Visit, viewer: Viewer, now: Date, facts: MoneyFacts = {}): VisitView {
  const holdFrom = shortDate.format(new Date(new Date(v.starts_at).getTime() - VISIT_RULES.holdLeadDays * 86_400_000));
  const future = new Date(v.starts_at).getTime() > now.getTime();
  const pending = pendingMove(v, now);
  const skip = skipFor(v, viewer, now);
  return {
    id: v.id,
    when: visitLabel(v.starts_at, v.window),
    kind: v.no_show_reported_at ? "no-show" : v.skipped_at ? "skipped" : KIND[v.status],
    change: !isOpen(v) ? null : pending ? "move-asked" : v.moved_from ? "moved" : null,
    cover: !v.cover_for
      ? null
      : viewer === "pro"
        ? `Cover for another pro: ${v.household_name}, ${[v.household_address_line, v.household_postcode].filter(Boolean).join(", ")}${v.household_phone ? `, ${v.household_phone}` : ""}`
        : `Covered by ${v.cleaner_name}`,
    moveLine: moveLineFor(v, viewer, now),
    line: viewer === "household" ? householdLine(v, holdFrom, facts) : viewer === "pro" ? proLine(v, holdFrom, facts) : adminLine(v),
    remedy: remedyFor(v, viewer, facts),
    cancel: cancelFor(v, viewer, now),
    skip,
    // A visit someone covers was arranged by Fixture by hand, and one with a request waiting has had its ask.
    canMove: Boolean(skip) && !v.cover_for && !v.move_id,
    withdrawMove: viewer === "household" && Boolean(pending),
    answerMove: viewer === "pro" && pending && v.move_id ? { to: pending.to, moveId: v.move_id } : null,
    noShow: noShowFor(v, viewer, now),
    confirmHold: viewer === "household" && v.status === "unconfirmed" && v.problem === "authentication" && Boolean(v.payment_intent_id) && future,
    // A cover visit its pro cancelled is not offered itself: the visit it covered is uncovered again and offered instead.
    findCover: viewer === "admin" && v.status === "cancelled" && v.cancelled_by === "pro" && !v.cover_for && v.intro_status === "accepted" && !v.no_show_reported_at && !v.covered_by && !v.cover_called_off && future,
  };
}
