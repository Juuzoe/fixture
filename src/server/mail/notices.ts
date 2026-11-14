// The notices that keep both sides told as a request and its visits move: pure text builders, no "server-only",
// so node:test can import them. The booking confirmation and the account emails are in templates.ts.
import { BRAND } from "../../lib/brand.ts";
import { formatPence } from "../../lib/money.ts";
import { frequencyLabel, hoursLabel, slotLabel, type Day, type Frequency, type Window } from "../../lib/slots.ts";
import type { Canceller, HoldProblem } from "../../lib/visits.ts";
import type { Email } from "./templates.ts";

/** A note someone typed, on one line: line breaks in it would let it read as a paragraph of the email itself. */
function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function first(name: string): string {
  return name.split(" ")[0] || name;
}

function link(path: string): string {
  return `${BRAND.url}${path}`;
}

function email(subject: string, lines: Array<string | null>): Email {
  const body = [...lines, "", `${BRAND.name}, ${BRAND.url}`, `Questions: ${BRAND.supportEmail}`];
  return { subject, text: body.filter((l) => l !== null).join("\n") };
}

export type RequestFacts = {
  introductionId: string;
  householdName: string;
  proName: string;
  serviceName: string;
  day: Day;
  window: Window;
  hours: number;
  frequency: Frequency;
  district: string;
  proSharePence: number;
  note: string;
  /** The admin asked on the household's behalf, from the board. */
  byFixture: boolean;
};

/** To the pro, as a request arrives: everything they need to say yes or no without opening the site. */
export function newRequestEmail(r: RequestFacts): Email {
  const slot = slotLabel({ day: r.day, window: r.window });
  const who = r.byFixture ? `Fixture has asked you, for ${first(r.householdName)},` : `${first(r.householdName)} has asked you`;
  return email(`New request: ${r.serviceName}, ${r.district}, ${slot}`, [
    `Hello ${first(r.proName)},`,
    "",
    `${who} for ${r.serviceName.toLowerCase()} in ${r.district}: ${slot}, ${frequencyLabel(r.frequency)}, ${hoursLabel(r.hours)} a visit.`,
    `You get ${formatPence(r.proSharePence)} a visit, at the rate you set. Fixture's fee is added to the household's price, not taken from yours.`,
    r.note ? "" : null,
    r.note ? `Their note: "${oneLine(r.note)}"` : null,
    "",
    "Accept or decline within two days:",
    link(`/introductions/${r.introductionId}`),
    "",
    "Declining costs nothing. Once you accept, you each see the other's phone number.",
  ]);
}

/** To the household, when the pro says no. */
export function declinedEmail(d: { introductionId: string; householdName: string; proName: string; serviceName: string; serviceId: string; note: string }): Email {
  return email(`${first(d.proName)} cannot take your request`, [
    `Hello ${first(d.householdName)},`,
    "",
    `${d.proName} has declined your request for ${d.serviceName.toLowerCase()}. Nothing was charged.`,
    d.note ? `They wrote: "${oneLine(d.note)}"` : null,
    "",
    "Other pros near you do the same work:",
    link(`/find?service=${d.serviceId}`),
  ]);
}

/** To the pro, when the household takes back a request before it was answered. */
export function withdrawnEmail(w: { proName: string; householdName: string; serviceName: string; day: Day; window: Window }): Email {
  return email(`Request withdrawn: ${w.serviceName}`, [
    `Hello ${first(w.proName)},`,
    "",
    `${first(w.householdName)} no longer needs the ${w.serviceName.toLowerCase()} they asked you for, ${slotLabel({ day: w.day, window: w.window })}. There is nothing for you to do.`,
  ]);
}

/** To each side who did not end it. Ending cancels the visits still to come, each under the usual rules. */
export function endedEmail(e: { introductionId: string; toName: string; to: "household" | "pro"; otherName: string; serviceName: string; endedBy: Canceller; serviceId: string }): Email {
  const who = e.endedBy === "fixture" ? "Fixture" : first(e.otherName);
  return email(`Arrangement ended: ${e.serviceName} with ${first(e.otherName)}`, [
    `Hello ${first(e.toName)},`,
    "",
    `${who} has ended the arrangement for ${e.serviceName.toLowerCase()}. The visits still to come are cancelled, and what each one cost, if anything, is on the introduction:`,
    link(`/introductions/${e.introductionId}`),
    e.to === "household" && e.endedBy !== "household" ? "" : null,
    e.to === "household" && e.endedBy !== "household" ? `To find someone else: ${link(`/find?service=${e.serviceId}`)}` : null,
  ]);
}

export type VisitFacts = {
  introductionId: string;
  /** "Tue 3 Nov, mornings, 8 to 12", as visitLabel writes it. */
  when: string;
  serviceName: string;
  hours: number;
  householdName: string;
  householdPhone: string;
  address: string;
  proName: string;
  proPhone: string;
  pricePence: number;
  proSharePence: number;
  capturedPence: number;
};

/** To the side that did not cancel, or to both when Fixture did. */
export function visitCancelledEmail(v: VisitFacts, by: Canceller, to: "household" | "pro"): Email {
  const name = to === "household" ? v.householdName : v.proName;
  const subject = `Visit cancelled: ${v.when}`;
  const hello = [`Hello ${first(name)},`, ""];
  if (to === "household") {
    if (by === "pro") {
      return email(subject, [
        ...hello,
        `${v.proName} has cancelled your visit, ${v.when}. You are not charged for it, and any hold on your card is released.`,
        "Fixture is looking for another vetted pro to come at the same price, and will email you if one can. If nobody can, the visit does not go ahead and nothing is charged.",
      ]);
    }
    return email(subject, [...hello, `Fixture has cancelled your visit with ${v.proName}, ${v.when}. Nothing was charged, and any hold on your card is released.`]);
  }
  if (by === "household" && v.capturedPence > 0) {
    return email(subject, [
      ...hello,
      `${first(v.householdName)} cancelled the visit for ${v.when} under 24 hours before it. Half the price, ${formatPence(v.capturedPence)}, was charged and all of it is paid to you.`,
    ]);
  }
  if (by === "household") return email(subject, [...hello, `${first(v.householdName)} cancelled the visit for ${v.when} in good time. Do not go; nothing is paid for it.`]);
  return email(subject, [...hello, `Fixture has cancelled the visit at ${first(v.householdName)}'s, ${v.when}. Do not go. ${first(v.householdName)} is not charged.`]);
}

/** To the pro, when the household skips one visit in good time. The arrangement carries on. */
export function visitSkippedEmail(v: VisitFacts, covering = false): Email {
  return email(`Visit skipped: ${v.when}`, [
    `Hello ${first(v.proName)},`,
    "",
    `${first(v.householdName)} has skipped the visit for ${v.when}, more than 24 hours before it. Do not go; nothing is paid for it.`,
    // A pro covering one visit has no later ones with this household, and cannot open the arrangement's page.
    covering ? "Your other visits are on your home page:" : "Only this visit is off. The ones after it carry on as planned:",
    link(covering ? "/home" : `/introductions/${v.introductionId}`),
  ]);
}

export type MoveFacts = {
  /** The window asked for, as visitLabel writes it. `when` on the visit is the window it is in now. */
  to: string;
  /** "Mon 26 Oct, 20:00": after this the request lapses and the visit stays put. */
  answerBy: string;
  note: string;
};

/** To the pro, when a household asks to move one visit. Nothing moves until they say yes. */
export function moveAskedEmail(v: VisitFacts, m: MoveFacts): Email {
  return email(`${first(v.householdName)} asks to move a visit to ${m.to}`, [
    `Hello ${first(v.proName)},`,
    "",
    `${first(v.householdName)} asks to move one visit: from ${v.when} to ${m.to}. Only this visit; the rest of the arrangement stays as it is.`,
    `You are paid the same for it, ${formatPence(v.proSharePence)}.`,
    m.note ? "" : null,
    m.note ? `Their note: "${oneLine(m.note)}"` : null,
    "",
    `Say yes or no by ${m.answerBy}:`,
    link(`/introductions/${v.introductionId}`),
    "",
    `Until you say yes the visit stays at ${v.when}, and it stays there if you do not answer in time.`,
  ]);
}

/** To the household, once the pro has answered a move, or has run out of time to. `v.when` is where the visit now is. */
export function moveAnsweredEmail(v: VisitFacts, outcome: "accepted" | "declined" | "lapsed", m: { from: string; to: string }): Email {
  const hello = [`Hello ${first(v.householdName)},`, ""];
  const pro = first(v.proName);
  if (outcome === "accepted") {
    return email(`Moved: ${pro} comes ${m.to}`, [
      ...hello,
      `${v.proName} has agreed to move your visit from ${m.from} to ${m.to}.`,
      `The price is the same, ${formatPence(v.pricePence)}: held on your card up to six days before, charged after the visit.`,
      "",
      link(`/introductions/${v.introductionId}`),
    ]);
  }
  const why = outcome === "declined" ? `${v.proName} cannot do ${m.to}` : `${v.proName} did not answer in time`;
  return email(`Not moved: your visit stays ${m.from}`, [
    ...hello,
    `${why}, so your visit stays where it was: ${m.from}.`,
    "You can ask for another window, or skip the visit at no cost up to 24 hours before it:",
    link(`/introductions/${v.introductionId}`),
  ]);
}

/** To the pro, when the household takes a move back before it was answered. */
export function moveWithdrawnEmail(v: VisitFacts, to: string): Email {
  return email(`No longer moving: ${v.when}`, [
    `Hello ${first(v.proName)},`,
    "",
    `${first(v.householdName)} no longer asks to move the visit to ${to}. It stays at ${v.when}, and there is nothing for you to do.`,
  ]);
}

export type NoShowFacts = {
  /** released: the hold was let go, nothing is charged. captured: the visit was already paid when it was reported. */
  money: "released" | "captured";
  note: string;
};

/** To the pro, when a household says nobody came. It is the household's account, and the pro is asked for theirs. */
export function noShowProEmail(v: VisitFacts, n: NoShowFacts, covering = false): Email {
  return email(`Reported as missed: ${v.when}`, [
    `Hello ${first(v.proName)},`,
    "",
    `${first(v.householdName)} has told Fixture that nobody came for the visit, ${v.when}.`,
    n.money === "released"
      ? `The hold on their card has been released, so nothing is paid for this visit.`
      : `The visit had already been paid, ${formatPence(v.proSharePence)} of it to you. Fixture decides whether to refund it once it has heard from you both.`,
    n.note ? "" : null,
    n.note ? `They wrote: "${oneLine(n.note)}"` : null,
    "",
    `If you did go, or something stopped you, tell Fixture today: ${BRAND.supportEmail}`,
    // The arrangement's page opens only for its own pro; one who covered the visit sees it on their home page.
    link(covering ? "/home" : `/introductions/${v.introductionId}`),
  ]);
}

/** To the admin: who, when, where the money stands, and the page that deals with it. */
export function noShowAdminEmail(v: VisitFacts, n: NoShowFacts & { visitId: string; paymentIntentId: string | null }): Email {
  return email(`No-show reported: ${v.householdName}, ${v.when}`, [
    `${v.householdName}${v.householdPhone ? ` (${v.householdPhone})` : ""} says nobody came for ${v.serviceName.toLowerCase()} with ${v.proName}${v.proPhone ? ` (${v.proPhone})` : ""}, ${v.when}.`,
    n.money === "released"
      ? `The ${formatPence(v.pricePence)} hold was released. Nothing was charged.`
      : `The visit was already captured: ${formatPence(v.capturedPence)}${n.paymentIntentId ? `, payment ${n.paymentIntentId}` : ""}. Nothing was refunded; a refund is made in the Stripe dashboard.`,
    n.note ? `The household wrote: "${oneLine(n.note)}"` : null,
    "",
    "The household has been shown the pros free in that slot. The visit is on the board until you clear it:",
    link(`/admin/visits/${n.visitId}`),
  ]);
}

/** To the household, when the hold for a visit did not go through and they are the one who can fix it. */
export function holdProblemEmail(v: VisitFacts, problem: Extract<HoldProblem, "declined" | "authentication" | "no_card">): Email {
  const price = formatPence(v.pricePence);
  const hello = [`Hello ${first(v.householdName)},`, ""];
  const notYet = `Until it is, the visit is not confirmed and ${first(v.proName)} is told not to come.`;
  switch (problem) {
    case "declined":
      return email(`Your card declined the hold for ${v.when}`, [
        ...hello,
        `Your card declined the ${price} hold for your visit with ${v.proName}, ${v.when}. ${notYet}`,
        "",
        "Save another card on Your home, or Fixture tries this one again tomorrow:",
        link("/account#card"),
      ]);
    case "authentication":
      return email(`Confirm the hold for ${v.when} with your bank`, [
        ...hello,
        `Your bank wants you to confirm the ${price} hold for your visit with ${v.proName}, ${v.when}. ${notYet}`,
        "",
        "Confirm it here:",
        link(`/introductions/${v.introductionId}`),
      ]);
    case "no_card":
      return email(`Save a card for your visit, ${v.when}`, [
        ...hello,
        `There is no card on your account to hold ${price} for your visit with ${v.proName}, ${v.when}. ${notYet}`,
        "",
        "Save one on Your home:",
        link("/account#card"),
      ]);
  }
}

/** To the pro, when a visit cannot be held because their payouts are not set up. */
export function payoutsNeededEmail(v: VisitFacts): Email {
  return email(`Set up payouts so ${first(v.householdName)}'s visit can be confirmed`, [
    `Hello ${first(v.proName)},`,
    "",
    `${first(v.householdName)}'s visit, ${v.when}, cannot be held on their card until Fixture can pay you. Set up payouts with Stripe on Your profile; it takes a few minutes:`,
    link("/account#payouts"),
    "",
    "Until then the visit is not confirmed. Do not go unless it says Confirmed.",
  ]);
}

/** To the household, when another pro takes over a visit their pro cancelled. `v` is the cover visit. */
export function coverFoundEmail(v: VisitFacts, cancelledProName: string): Email {
  return email(`${first(v.proName)} will cover your visit, ${v.when}`, [
    `Hello ${first(v.householdName)},`,
    "",
    `${first(cancelledProName)} cannot come, so ${v.proName}, another vetted pro, will do your visit, ${v.when}, at the same price, ${formatPence(v.pricePence)}.${v.proPhone ? ` Their number: ${v.proPhone}.` : ""}`,
    "The visit is held on your card like any other and charged after it.",
    "",
    link(`/introductions/${v.introductionId}`),
  ]);
}

/**
 * To the household, once per arrangement, as its second visit is paid for: would it review the pro. No reward and no
 * reminder (the CAP Code on incentivised reviews), and it says who will read the review, which depends on whether
 * reviews are shown yet (`shown`, REVIEWS_PUBLIC).
 */
export function reviewAskEmail(r: { introductionId: string; householdName: string; proName: string; serviceName: string; shown: boolean }): Email {
  const pro = first(r.proName);
  return email(`How have your visits with ${pro} been?`, [
    `Hello ${first(r.householdName)},`,
    "",
    // "Paid for", not "done": a visit the household later reports as a no-show is still one it paid for.
    `Two of your ${r.serviceName.toLowerCase()} visits with ${pro} have now been paid for through ${BRAND.name}. Tell us how they went: a score from 1 to 5, and a few words if you have them.`,
    link(`/introductions/${r.introductionId}#review`),
    "",
    r.shown
      ? `Your review shows on ${pro}'s profile with your first name and initial, whatever the score. You can change it at any time.`
      : `We read every review. They are not shown on profiles yet; when they are, yours shows on ${pro}'s profile with your first name and initial, whatever the score. You can change it at any time.`,
    `Only a household with a paid visit can review ${pro}, which is why yours counts.`,
    "",
    `There is no reward for reviewing, and this is the only time we ask about ${pro}.`,
  ]);
}

/** To the pro covering: where to go, who to ring, what they are paid. */
export function coverVisitEmail(v: VisitFacts): Email {
  return email(`Cover visit: ${v.serviceName}, ${v.when}`, [
    `Hello ${first(v.proName)},`,
    "",
    `Fixture has given you a visit another pro had to cancel: ${v.serviceName.toLowerCase()}, ${v.when}, ${hoursLabel(v.hours)}.`,
    `Household: ${v.householdName}${v.householdPhone ? `, ${v.householdPhone}` : ""}`,
    v.address ? `Address: ${v.address}` : null,
    `You get ${formatPence(v.proSharePence)}.`,
    "",
    "Go once it says Confirmed on your home page:",
    link("/home"),
  ]);
}
