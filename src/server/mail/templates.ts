// Pure text builders, no "server-only", so node:test can import them.
import { BRAND, OPERATOR } from "../../lib/brand.ts";
import { formatPence } from "../../lib/money.ts";
import { frequencyLabel, hoursLabel, slotLabel, type Day, type Frequency, type Window } from "../../lib/slots.ts";
import { VISIT_RULES } from "../../lib/visits.ts";

export type Email = { subject: string; text: string };

/** One line of an email, however it was built: any line break inside it comes from something a person typed. */
function flat(line: string): string {
  // Carriage return, line feed, vertical tab, form feed, next line, line and paragraph separators.
  const BREAKS = new Set([0x0a, 0x0b, 0x0c, 0x0d, 0x85, 0x2028, 0x2029]);
  return Array.from(line, (ch) => (BREAKS.has(ch.codePointAt(0) ?? 0) ? " " : ch)).join("");
}

/**
 * An email's text from its lines. Each line stays one line: a name or an address someone typed with line breaks in it
 * cannot add a paragraph that reads as Fixture's own. The subject is flattened the same way.
 */
export function compose(subject: string, lines: ReadonlyArray<string | null>): Email {
  return { subject: flat(subject), text: lines.filter((l): l is string => l !== null).map(flat).join("\n") };
}

/** Emails greet by first name, as the notices do: a full name reads as a mail merge. */
export function first(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export type BookingFacts = {
  householdName: string;
  proName: string;
  proPhone: string;
  serviceName: string;
  day: Day;
  window: Window;
  hours: number;
  frequency: Frequency;
  address: string;
  proSharePence: number;
  feePence: number;
  totalPence: number;
  reference: string;
};

/** What a household must be told in durable form before the first visit: who, what, when, the price, the right to cancel. */
export function bookingConfirmation(b: BookingFacts): Email {
  const regular = b.frequency !== "once";
  const lines: Array<string | null> = [
    `Hello ${first(b.householdName)},`,
    "",
    `${b.proName} has accepted your request. This email is your booking confirmation. Keep it.`,
    "",
    `Service:   ${b.serviceName}`,
    `Pro:       ${b.proName}, a self-employed pro. They, not Fixture, provide the service.${b.proPhone ? ` Phone ${b.proPhone}.` : ""}`,
    `When:      ${slotLabel({ day: b.day, window: b.window })}, ${frequencyLabel(b.frequency)}`,
    `Length:    ${hoursLabel(b.hours)} a visit`,
    b.address ? `Address:   ${b.address}` : null,
    "",
    `Price for one visit: ${formatPence(b.totalPence)}`,
    `  the pro's share:   ${formatPence(b.proSharePence)}`,
    `  Fixture's fee:     ${formatPence(b.feePence)}`,
    regular ? "The same price applies to every visit in this arrangement." : null,
    "",
    "How you pay",
    `Each visit's price is held on your card from ${VISIT_RULES.holdLeadDays} days before it and charged after it. Fixture takes the payment as the pro's agent and passes on their share.`,
    "",
    "Cancelling a visit",
    `Free until ${VISIT_RULES.lateCancelHours} hours before the window opens. Later than that, half the visit price is charged, all of it to the pro. If the pro cancels, you are not charged and Fixture looks for cover at the same price.`,
    "",
    "Your right to cancel",
    "You can cancel this booking within 14 days of today without giving a reason, by replying to this email, ending the introduction in your account, or sending the form below. If you agree a first visit that falls inside the 14 days, you ask for the service to start in that time and you pay for what has been done up to the moment you cancel.",
    regular ? "After that you can end a regular arrangement at any time from your account; it stops from the next visit." : null,
    "",
    "Visits are planned for the window above. Agree the exact time inside it with the pro, by text or call.",
    "",
    `Reference: ${b.reference}`,
    `${BRAND.name} is run by ${OPERATOR.form}.`,
    `${BRAND.name}, ${BRAND.url}`,
    `Questions: ${BRAND.supportEmail}`,
    "",
    "Model cancellation form (complete and return it only if you wish to cancel)",
    `To: ${BRAND.name}, ${BRAND.supportEmail}`,
    `I give notice that I cancel my contract for the following service: ${b.serviceName} with ${b.proName}, reference ${b.reference}.`,
    "Ordered on: ...",
    "Name: ...",
    "Address: ...",
    "Signature (only if sent on paper): ...",
    "Date: ...",
  ];
  return compose(`Booking confirmed: ${b.serviceName} with ${b.proName}`, lines);
}

/** To the person running Fixture: an account has asked to be deleted, from Your data on its account page. */
export function deletionRequestEmail(account: { id: string; name: string; email: string; role: string }): Email {
  return compose(`Deletion request: ${account.name}`, [
    `${account.name} (${account.email}, ${account.role === "cleaner" ? "pro" : account.role}, account ${account.id}) has asked for their account to be deleted.`,
    "",
    "The privacy notice gives one month. Before deleting: end any open introduction, see that no visit is booked and no hold or payout is outstanding, then remove the account and tell them it is done. The record of visits already paid for stays for six years.",
    "",
    `${BRAND.name}, ${BRAND.url}`,
  ]);
}

/** To the account, so it has the date it asked. */
export function deletionAskedEmail(name: string): Email {
  return compose(`We have your request to delete your ${BRAND.name} account`, [
    `Hello ${first(name)},`,
    "",
    `You asked us to delete your ${BRAND.name} account. We do it within one month and email you when it is done.`,
    "",
    "Any visit still booked is cancelled or paid first. The record of visits already paid for is kept for six years, as tax law requires. Everything else goes.",
    "",
    `If you did not ask for this, reply to this email or write to ${BRAND.supportEmail} and we leave the account as it is.`,
    "",
    `${BRAND.name}, ${BRAND.url}`,
  ]);
}

export function passwordResetEmail(name: string, link: string, ttlMinutes: number): Email {
  return compose(`Reset your ${BRAND.name} password`, [
    `Hello ${first(name)},`,
    "",
    `Someone asked to reset the password for your ${BRAND.name} account. To choose a new one, open this link within ${ttlMinutes} minutes. It works once.`,
    "",
    link,
    "",
    "If that was not you, ignore this email: your password stays as it is.",
    "",
    `${BRAND.name}, ${BRAND.url}`,
  ]);
}

export function confirmEmailEmail(name: string, link: string, ttlHours: number): Email {
  return compose(`Confirm your email for ${BRAND.name}`, [
    `Hello ${first(name)},`,
    "",
    `To confirm this is your email, open this link within ${ttlHours} hours. Booking confirmations and visit notices come here, so it matters that it is right.`,
    "",
    link,
    "",
    `If you did not make a ${BRAND.name} account, ignore this email.`,
    "",
    `${BRAND.name}, ${BRAND.url}`,
  ]);
}
