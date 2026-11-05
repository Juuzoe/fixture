import { z } from "zod";
import { RATE_LIMITS, RATE_STEP_PENCE } from "@/lib/brand";
import { formatPence } from "@/lib/money";
import { isServiceId, serviceById, type ServiceId } from "@/lib/services";
import { SlotSchema } from "@/lib/slots";
import { isDistrict } from "@/lib/postcode";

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

const DistrictCode = z.string().trim().toUpperCase().refine(isDistrict, "Districts look like B15 or WS9");

export const CleanerProfileSchema = z.object({
  headline: z.string().trim().min(10, "A line households will read first, 10 characters or more").max(80, "80 characters at most"),
  bio: z.string().trim().max(600, "600 characters at most").default(""),
  years_experience: z.coerce.number().int().min(0).max(40),
  services: z.array(OfferSchema).min(1, "Tick at least one service you offer"),
  home_district: z.string().trim().min(1, "Choose the district you live in").pipe(DistrictCode),
  districts: z.array(DistrictCode).min(1, "Tick at least one district").max(25, "25 districts at most"),
  availability: z.array(SlotSchema).min(1, "Tick at least one window you are free"),
  dbs_status: z.enum(["none", "applied", "held"]),
  dbs_issued_on: z.string().trim().optional(),
  insurance_status: z.enum(["none", "held"]),
  insurance_expires_on: z.string().trim().optional(),
});

export type CleanerProfileInput = z.infer<typeof CleanerProfileSchema>;

export const DecisionSchema = z.object({
  cleanerId: z.string().min(1),
  decision: z.enum(["approved", "paused", "rejected", "pending"]),
  reason: z.string().trim().max(300).default(""),
});
