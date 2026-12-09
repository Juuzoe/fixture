"use server";

import { DEMO_SAVES_NOTHING } from "@/lib/demo";
import { isResettingDemo } from "@/server/env";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAuth } from "@/server/auth/session";
import { allow } from "@/server/rate-limit";
import { isServiceId, rateFor, serviceById, type Service, type ServiceId } from "@/lib/services";
import { FrequencySchema, HoursSchema, slotKey, type Frequency, type Slot } from "@/lib/slots";
import { getHouseholdProfile, isHouseholdReady } from "@/features/households/queries";
import { readMarket } from "@/features/cleaners/market";
import { awayUntil, getPublicCleaner } from "@/features/cleaners/queries";
import { formatDate } from "@/lib/dates";
import { londonDate } from "@/lib/visits";
import { quoteFee } from "@/lib/pricing";
import { getHouseholdBilling } from "@/features/payments/queries";
import { readCardForm, saveCard } from "@/features/payments/service";
import { startVisits } from "@/features/visits/engine";
import { firstName } from "@/lib/names";
import { emailBookingConfirmation, emailDeclined, emailNewRequest, emailWithdrawn } from "./emails";
import { endArrangement } from "./end";
import { countAsksBetween, countRegularsByCleaner, createIntroduction, findOpenBetween, getIntroduction, setIntroductionStatus } from "./queries";

/** How many requests one household may send one pro in ASK_WINDOW_DAYS, whatever came of them. */
const ASKS_PER_PRO = 3;
const ASK_WINDOW_DAYS = 7;

export type AskState = { error?: string; fieldErrors?: Partial<Record<string, string>>; values?: Record<string, string> };
export type RespondState = { error?: string; values?: Record<string, string> };

const SlotKey = z.string().regex(/^[1-7](am|pm|eve)$/, "Pick a slot");

function parseSlotKey(k: string): Slot {
  const m = k.match(/^([1-7])(am|pm|eve)$/)!;
  return { day: Number(m[1]) as Slot["day"], window: m[2] as Slot["window"] };
}

/** Fixture's fee for this booking, worked out now and locked on the introduction. */
function lockFee(cleanerId: string, ratePence: number, serviceId: ServiceId, district: string, hours: number, frequency: Frequency) {
  const q = quoteFee({
    ratePence,
    hours,
    frequency,
    market: readMarket().signal(serviceId, district),
    proRegulars: countRegularsByCleaner().get(cleanerId) ?? 0,
  });
  return { feePerHourPence: q.feePerHourPence, feeVisitPence: q.feePence };
}

const ServiceSchema = z.string().refine(isServiceId, "Pick a service").transform((v) => v as ServiceId);

/** A visit shape the service allows: hours inside its band, a rhythm it offers. */
function shapeError(s: Service, hours: number, frequency: Frequency): Partial<Record<string, string>> | null {
  if (hours < s.hours.min || hours > s.hours.max) return { hours: `${s.name} visits are ${s.hours.min} to ${s.hours.max} hours` };
  if (!s.frequencies.includes(frequency)) return { frequency: `${s.name} is not booked that way` };
  return null;
}

const AskSchema = z.object({
  cleanerId: z.string().min(1),
  service: ServiceSchema,
  slot: SlotKey,
  hours: z.coerce.number().pipe(HoursSchema),
  frequency: FrequencySchema,
  note: z.string().trim().max(400, "400 characters at most").default(""),
});

export async function askForIntroduction(_prev: AskState, formData: FormData): Promise<AskState> {
  if (isResettingDemo) return { error: DEMO_SAVES_NOTHING };
  const user = await requireAuth("household");
  const raw = {
    cleanerId: String(formData.get("cleanerId") ?? ""),
    service: String(formData.get("service") ?? ""),
    slot: String(formData.get("slot") ?? ""),
    hours: String(formData.get("hours") ?? ""),
    frequency: String(formData.get("frequency") ?? ""),
    note: String(formData.get("note") ?? ""),
  };
  const parsed = AskSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<string, string>> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { fieldErrors, values: raw };
  }
  // Each request emails a pro, and so does withdrawing it: asking and withdrawing in a loop would fill a pro's inbox.
  // This hourly count is per account and kept in memory; the weekly count per pro, below, is the one that holds.
  if (!allow("intro-ask", user.id, 10, 60 * 60 * 1000)) return { error: "That is a lot of requests in an hour. Try again later.", values: raw };
  const profile = getHouseholdProfile(user.id);
  if (!isHouseholdReady(profile)) return { error: "Tell us your postcode and a slot first, on Your details.", values: raw };
  const service = serviceById(parsed.data.service);
  const shape = shapeError(service, parsed.data.hours, parsed.data.frequency);
  if (shape) return { fieldErrors: shape, values: raw };
  const cleaner = getPublicCleaner(parsed.data.cleanerId);
  if (!cleaner) return { error: "This pro is not taking introductions right now.", values: raw };
  // A few requests a week to the same pro is all any household needs. Counted from the introductions themselves, so a
  // restart does not reset it, and per pro, because the emails land in that pro's inbox. Withdrawn ones count too.
  if (countAsksBetween(user.id, cleaner.user_id, new Date(Date.now() - ASK_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString()) >= ASKS_PER_PRO) {
    return { error: `You have asked ${firstName(cleaner.name)} ${ASKS_PER_PRO} times this week. Ask someone else, or try again in a few days.`, values: raw };
  }
  const away = awayUntil(cleaner, londonDate(new Date()));
  if (away) return { error: `${firstName(cleaner.name)} is on a break until ${formatDate(away)}. Ask again after that, or ask someone else.`, values: raw };
  const ratePence = rateFor(cleaner.services, service.id);
  if (ratePence === undefined) return { error: `${cleaner.name} does not do ${service.name.toLowerCase()}.`, values: raw };
  if (!cleaner.districts.includes(profile.district) && cleaner.home_district !== profile.district) {
    return { error: `${cleaner.name} does not cover ${profile.district}.`, values: raw };
  }
  const slot = parseSlotKey(parsed.data.slot);
  if (!cleaner.availability.some((a) => slotKey(a) === slotKey(slot))) {
    return { fieldErrors: { slot: `${cleaner.name} is not free then. Pick one of the windows marked free.` }, values: raw };
  }
  const open = findOpenBetween(user.id, cleaner.user_id, service.id);
  if (open) redirect(`/introductions/${open.id}?already=1`);
  // The card is saved and authenticated with the booking; each visit is held on it later, without the household present.
  if (!getHouseholdBilling(user.id).card) {
    const saved = await saveCard(user, readCardForm(formData));
    if (!saved.ok) return { fieldErrors: { card: saved.message }, values: raw };
  }
  const id = createIntroduction({
    householdId: user.id,
    cleanerId: cleaner.user_id,
    service: service.id,
    day: slot.day,
    window: slot.window,
    hours: parsed.data.hours,
    frequency: parsed.data.frequency,
    ratePence,
    ...lockFee(cleaner.user_id, ratePence, service.id, profile.district, parsed.data.hours, parsed.data.frequency),
    note: parsed.data.note,
    createdBy: "household",
  });
  updateTag("market");
  const created = getIntroduction(id);
  if (created) await emailNewRequest(created);
  redirect(`/introductions/${id}?sent=1`);
}

export async function respondToIntroduction(_prev: RespondState, formData: FormData): Promise<RespondState> {
  const user = await requireAuth("cleaner");
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 400);
  const intro = getIntroduction(id);
  if (!intro || intro.cleaner_id !== user.id) return { error: "That request is not yours to answer." };
  if (intro.status !== "requested") return { error: "This request has already been answered." };
  if (decision !== "accept" && decision !== "decline") return { error: "Choose accept or decline." };
  // Taking work is for approved pros only, as asking and cover are. A request made before the admin paused or turned
  // down this pro can still be declined, never accepted: accepting shows the household's address and phone.
  if (decision === "accept" && !getPublicCleaner(user.id)) {
    return { error: "Your profile is not approved right now, so you cannot take new work. You can still decline." };
  }
  setIntroductionStatus(id, decision === "accept" ? "accepted" : "declined", note);
  if (decision === "accept") {
    // Plans the visits and holds the first if it is already inside the hold window. A Stripe outage here leaves
    // the holds to the next payment round; the acceptance stands.
    await startVisits(id).catch((e) => console.error(`[payments] planning visits for ${id} failed:`, e));
    await emailBookingConfirmation(intro);
  } else {
    await emailDeclined(intro, note);
  }
  redirect(`/introductions/${id}?${decision === "accept" ? "accepted" : "declined"}=1`);
}

export async function withdrawIntroduction(formData: FormData): Promise<void> {
  const user = await requireAuth("household", "admin");
  const id = String(formData.get("id") ?? "");
  const intro = getIntroduction(id);
  if (!intro) throw new Error("No such introduction");
  if (user.role === "household" && intro.household_id !== user.id) throw new Error("Not yours");
  if (intro.status !== "requested") redirect(`/introductions/${id}?stale=1`);
  setIntroductionStatus(id, "withdrawn");
  await emailWithdrawn(intro);
  redirect(`/introductions/${id}?withdrawn=1`);
}

export async function endIntroduction(formData: FormData): Promise<void> {
  const user = await requireAuth("household", "cleaner", "admin");
  const id = String(formData.get("id") ?? "");
  const intro = getIntroduction(id);
  if (!intro) throw new Error("No such introduction");
  const party = user.role === "admin" || intro.household_id === user.id || intro.cleaner_id === user.id;
  if (!party) throw new Error("Not yours");
  if (intro.status !== "accepted") redirect(`/introductions/${id}?stale=1`);
  await endArrangement(intro, user.role === "admin" ? "fixture" : user.role === "household" ? "household" : "pro");
  redirect(user.role === "admin" ? `/admin/introductions?ended=${id}` : `/introductions/${id}?ended=1`);
}

const BoardSchema = z.object({
  householdId: z.string().min(1),
  cleanerId: z.string().min(1),
  service: ServiceSchema,
  slot: SlotKey,
  hours: z.coerce.number().pipe(HoursSchema),
  frequency: FrequencySchema,
});

/** The admin introduces on a household's behalf from the board. The cleaner still has to accept. */
export async function introduceFromBoard(formData: FormData): Promise<void> {
  await requireAuth("admin");
  const parsed = BoardSchema.safeParse({
    householdId: formData.get("householdId"),
    cleanerId: formData.get("cleanerId"),
    service: formData.get("service"),
    slot: formData.get("slot"),
    hours: formData.get("hours"),
    frequency: formData.get("frequency"),
  });
  if (!parsed.success) throw new Error("Board form was incomplete");
  const { householdId, cleanerId } = parsed.data;
  const cleaner = getPublicCleaner(cleanerId);
  const household = getHouseholdProfile(householdId);
  if (!cleaner || !household) throw new Error("Household or pro missing");
  const service = serviceById(parsed.data.service);
  if (shapeError(service, parsed.data.hours, parsed.data.frequency)) throw new Error("That visit shape does not fit the service");
  const ratePence = rateFor(cleaner.services, service.id);
  if (ratePence === undefined) throw new Error("This pro does not offer that service");
  if (!cleaner.districts.includes(household.district) && cleaner.home_district !== household.district) {
    throw new Error(`${cleaner.name} does not cover ${household.district}`);
  }
  const slot = parseSlotKey(parsed.data.slot);
  if (!cleaner.availability.some((a) => slotKey(a) === slotKey(slot))) {
    throw new Error(`${cleaner.name} is not free in that slot`);
  }
  const open = findOpenBetween(householdId, cleanerId, service.id);
  if (open) redirect(`/admin/match/${householdId}?already=${open.id}`);
  const id = createIntroduction({
    householdId,
    cleanerId,
    service: service.id,
    day: slot.day,
    window: slot.window,
    hours: parsed.data.hours,
    frequency: parsed.data.frequency,
    ratePence,
    ...lockFee(cleanerId, ratePence, service.id, household.district, parsed.data.hours, parsed.data.frequency),
    note: "",
    createdBy: "admin",
  });
  updateTag("market");
  const created = getIntroduction(id);
  if (created) await emailNewRequest(created);
  redirect(`/admin/match/${householdId}?introduced=${id}`);
}
