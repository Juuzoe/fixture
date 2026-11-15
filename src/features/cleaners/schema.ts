import { z } from "zod";
// Relative, with extensions, so node:test can load this file (schema.test.ts).
import { RATE_LIMITS, RATE_STEP_PENCE } from "../../lib/brand.ts";
import { formatPence } from "../../lib/money.ts";
import { isServiceId, serviceById, SERVICE_IDS, type ServiceId } from "../../lib/services.ts";
import { SlotSchema } from "../../lib/slots.ts";
import { isDistrict } from "../../lib/postcode.ts";

/** One service a pro offers, at the pro's own rate. The bounds only catch typing mistakes. */
export const OfferSchema = z
  .object({ id: z.string().refine(isServiceId).transform((v) => v as ServiceId), rate_pence: z.coerce.number().int() })
  .superRefine((o, ctx) => {
    const s = serviceById(o.id);
    if (o.rate_pence < RATE_LIMITS.min || o.rate_pence > RATE_LIMITS.max) {
      ctx.addIssue({ code: "custom", message: `${s.name}: rates between ${formatPence(RATE_LIMITS.min)} and ${formatPence(RATE_LIMITS.max)} an hour` });
    } else if (o.rate_pence % RATE_STEP_PENCE !== 0) {
      ctx.addIssue({ code: "custom", message: "Rates go up in 50p steps" });
    }
  });

/**
 * The services ticked on the profile form, each with its rate select (rate_<service>), read once per service. A request
 * can repeat a field as often as its size allows; the form has one tile per service, so copies are dropped here, before
 * any lookup, and the list can never grow past the seven services.
 */
export function offersFromForm(form: FormData): { id: ServiceId; rate_pence: string }[] {
  const ids = new Set(form.getAll("services").map(String));
  return SERVICE_IDS.filter((id) => ids.has(id)).map((id) => ({ id, rate_pence: String(form.get(`rate_${id}`) ?? "") }));
}

const DistrictCode = z.string().trim().toUpperCase().refine(isDistrict, "Districts look like B15 or WS9");

/** A date as the date picker sends it, and one that exists: 2026-02-30 and free text are refused. */
export function isCalendarDate(s: string): boolean {
  if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

const DocumentDate = z.string().trim().refine(isCalendarDate, "Pick the date, or type it as 2026-11-15").optional();

export const CleanerProfileSchema = z.object({
  headline: z.string().trim().min(10, "A line households will read first, 10 characters or more").max(80, "80 characters at most"),
  bio: z.string().trim().max(600, "600 characters at most").default(""),
  years_experience: z.coerce.number().int().min(0).max(40),
  services: z
    .array(OfferSchema)
    .min(1, "Tick at least one service you offer")
    .max(SERVICE_IDS.length, "Each service once")
    .refine((offers) => new Set(offers.map((o) => o.id)).size === offers.length, "Each service once"),
  home_district: z.string().trim().min(1, "Choose the district you live in").pipe(DistrictCode),
  districts: z.array(DistrictCode).min(1, "Tick at least one district").max(25, "25 districts at most"),
  availability: z.array(SlotSchema).min(1, "Tick at least one window you are free"),
  dbs_status: z.enum(["none", "applied", "held"]),
  dbs_issued_on: DocumentDate,
  insurance_status: z.enum(["none", "held"]),
  insurance_expires_on: DocumentDate,
});

export type CleanerProfileInput = z.infer<typeof CleanerProfileSchema>;

/** What the pro says about the two documents the admin sees in person before approving. */
export type DocumentFacts = { dbs_status: string; dbs_issued_on: string | null; insurance_status: string; insurance_expires_on: string | null };

/**
 * Whether a save changes what the admin last saw: either document's status or date. A decision rests on these, so a
 * pro who changes them after one goes back to the admin's queue (src/features/cleaners/actions.ts).
 */
export function documentsChanged(before: DocumentFacts, after: DocumentFacts): boolean {
  return (
    before.dbs_status !== after.dbs_status ||
    before.insurance_status !== after.insurance_status ||
    (before.dbs_issued_on ?? null) !== (after.dbs_issued_on ?? null) ||
    (before.insurance_expires_on ?? null) !== (after.insurance_expires_on ?? null)
  );
}

export const DecisionSchema = z.object({
  cleanerId: z.string().min(1),
  decision: z.enum(["approved", "paused", "rejected", "pending"]),
  reason: z.string().trim().max(300).default(""),
});
