import "server-only";
import { BRAND } from "@/lib/brand";
import { formatPence } from "@/lib/money";
import { serviceById } from "@/lib/services";
import { frequencyLabel, hoursLabel, slotLabel } from "@/lib/slots";
import { sendMail } from "@/server/mail";
import { findUserById } from "@/server/auth/users";
import type { Introduction } from "./queries";

/** Tells both sides that the pro accepted, with the slot and the price that was locked when it was asked for. */
export async function sendBookingConfirmation(intro: Introduction): Promise<void> {
  const household = findUserById(intro.household_id);
  const pro = findUserById(intro.cleaner_id);
  const service = serviceById(intro.service).name;
  const when = `${slotLabel({ day: intro.day, window: intro.window })}, ${frequencyLabel(intro.frequency).toLowerCase()}`;
  const link = `${BRAND.url}/introductions/${intro.id}`;
  const rate = formatPence(intro.rate_pence);
  const fee = formatPence(intro.fee_pence);
  const visit = formatPence(Math.round(intro.rate_pence * intro.hours) + intro.fee_visit_pence);
  const price = `${hoursLabel(intro.hours)} at ${rate} an hour plus a ${fee} an hour fee (${formatPence(intro.fee_visit_pence)} for the visit): ${visit} a visit.`;

  if (household) {
    await sendMail({
      to: household.email,
      subject: `${intro.cleaner_name} has said yes`,
      text: [
        `Hello ${household.name.split(" ")[0]},`,
        "",
        `${intro.cleaner_name} has accepted your request for ${service.toLowerCase()}.`,
        "",
        `When: ${when}`,
        `Price: ${price}`,
        "",
        `Their phone number and the details are here: ${link}`,
        "",
        BRAND.name,
      ].join("\n"),
    });
  }
  if (pro) {
    await sendMail({
      to: pro.email,
      subject: `Confirmed: ${service.toLowerCase()} for ${intro.household_name}`,
      text: [
        `Hello ${pro.name.split(" ")[0]},`,
        "",
        `You have accepted ${intro.household_name} for ${service.toLowerCase()}.`,
        "",
        `When: ${when}`,
        `Your rate: ${rate} an hour, ${formatPence(Math.round(intro.rate_pence * intro.hours))} for the visit. The ${BRAND.name} fee is added on top and paid by the household.`,
        "",
        `Address and notes: ${link}`,
        "",
        BRAND.name,
      ].join("\n"),
    });
  }
}
