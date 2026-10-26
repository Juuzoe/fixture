// Pure text builders, no "server-only", so node:test can import them.
import { BRAND } from "../../lib/brand.ts";
import { formatPence } from "../../lib/money.ts";
import { frequencyLabel, hoursLabel, slotLabel, type Day, type Frequency, type Window } from "../../lib/slots.ts";

export type Email = { subject: string; text: string };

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
    `Hello ${b.householdName},`,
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
    "Your right to cancel",
    "You can cancel this booking within 14 days of today without giving a reason, by replying to this email or ending the introduction in your account. If you agree a first visit that falls inside the 14 days, you ask for the service to start in that time and you pay for what has been done up to the moment you cancel.",
    regular ? "After that you can end a regular arrangement at any time from your account; it stops from the next visit." : null,
    "",
    "Agree the first visit's exact day and time with the pro directly, by text or call.",
    "",
    `Reference: ${b.reference}`,
    `${BRAND.name}, ${BRAND.url}`,
    `Questions: ${BRAND.supportEmail}`,
  ];
  return {
    subject: `Booking confirmed: ${b.serviceName} with ${b.proName}`,
    text: lines.filter((l) => l !== null).join("\n"),
  };
}

export function passwordResetEmail(name: string, link: string, ttlMinutes: number): Email {
  return {
    subject: `Reset your ${BRAND.name} password`,
    text: [
      `Hello ${name},`,
      "",
      `Someone asked to reset the password for your ${BRAND.name} account. To choose a new one, open this link within ${ttlMinutes} minutes. It works once.`,
      "",
      link,
      "",
      "If that was not you, ignore this email: your password stays as it is.",
      "",
      `${BRAND.name}, ${BRAND.url}`,
    ].join("\n"),
  };
}
