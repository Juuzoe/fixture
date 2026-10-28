import "server-only";
import { lockedQuote } from "@/lib/pricing";
import { serviceById } from "@/lib/services";
import type { Canceller } from "@/lib/visits";
import { findUserById } from "@/server/auth/users";
import { declinedEmail, endedEmail, newRequestEmail, withdrawnEmail } from "@/server/mail/notices";
import { sendEmail } from "@/server/mail/send";
import { bookingConfirmation } from "@/server/mail/templates";
import type { Introduction } from "./queries";

// One email per step of a request, each with the introduction as its ref so it goes out once.
// A failure here is logged and never undoes the step: the request, the answer or the ending stands.

async function quietly(what: string, fn: () => Promise<unknown>): Promise<void> {
  try {
    await fn();
  } catch (e) {
    console.error(`[mail] ${what} failed:`, e);
  }
}

function emailOf(userId: string): string | undefined {
  return findUserById(userId)?.email;
}

/** The pro hears of a request as it arrives, with what they would be paid. */
export function emailNewRequest(intro: Introduction): Promise<void> {
  return quietly("new request", async () => {
    const to = emailOf(intro.cleaner_id);
    if (!to) return;
    const email = newRequestEmail({
      introductionId: intro.id,
      householdName: intro.household_name,
      proName: intro.cleaner_name,
      serviceName: serviceById(intro.service).name,
      day: intro.day,
      window: intro.window,
      hours: intro.hours,
      frequency: intro.frequency,
      district: intro.household_district,
      proSharePence: lockedQuote(intro.rate_pence, intro.fee_pence, intro.fee_visit_pence, intro.hours).proSharePence,
      note: intro.household_note,
      byFixture: intro.created_by === "admin",
    });
    await sendEmail(to, email, "request-new", intro.id);
  });
}

/** The household's durable confirmation, sent once when the pro accepts: it must have it before the first visit. */
export function emailBookingConfirmation(intro: Introduction): Promise<void> {
  return quietly("booking confirmation", async () => {
    const to = emailOf(intro.household_id);
    if (!to) return;
    const quote = lockedQuote(intro.rate_pence, intro.fee_pence, intro.fee_visit_pence, intro.hours);
    const email = bookingConfirmation({
      householdName: intro.household_name,
      proName: intro.cleaner_name,
      proPhone: intro.cleaner_phone,
      serviceName: serviceById(intro.service).name,
      day: intro.day,
      window: intro.window,
      hours: intro.hours,
      frequency: intro.frequency,
      address: [intro.household_address_line, intro.household_postcode].filter(Boolean).join(", "),
      proSharePence: quote.proSharePence,
      feePence: quote.feePence,
      totalPence: quote.totalPence,
      reference: intro.id,
    });
    await sendEmail(to, email, "booking-confirmation", intro.id);
  });
}

export function emailDeclined(intro: Introduction, note: string): Promise<void> {
  return quietly("declined", async () => {
    const to = emailOf(intro.household_id);
    if (!to) return;
    const s = serviceById(intro.service);
    await sendEmail(to, declinedEmail({ introductionId: intro.id, householdName: intro.household_name, proName: intro.cleaner_name, serviceName: s.name, serviceId: s.id, note }), "request-declined", intro.id);
  });
}

export function emailWithdrawn(intro: Introduction): Promise<void> {
  return quietly("withdrawn", async () => {
    const to = emailOf(intro.cleaner_id);
    if (!to) return;
    await sendEmail(to, withdrawnEmail({ proName: intro.cleaner_name, householdName: intro.household_name, serviceName: serviceById(intro.service).name, day: intro.day, window: intro.window }), "request-withdrawn", intro.id);
  });
}

/** Each side that did not end it; both when Fixture did. */
export function emailEnded(intro: Introduction, endedBy: Canceller): Promise<void> {
  return quietly("ended", async () => {
    const s = serviceById(intro.service);
    const sides = [
      { to: "household" as const, userId: intro.household_id, name: intro.household_name, other: intro.cleaner_name },
      { to: "pro" as const, userId: intro.cleaner_id, name: intro.cleaner_name, other: intro.household_name },
    ];
    for (const side of sides) {
      if (side.to === endedBy) continue;
      const address = emailOf(side.userId);
      if (!address) continue;
      const email = endedEmail({ introductionId: intro.id, toName: side.name, to: side.to, otherName: side.other, serviceName: s.name, endedBy, serviceId: s.id });
      await sendEmail(address, email, "introduction-ended", `${intro.id}:${side.to}`);
    }
  });
}
