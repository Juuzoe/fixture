import { z } from "zod";
import { RATE_MAX_PENCE, RATE_MIN_PENCE, RATE_STEP_PENCE } from "@/lib/brand";
import { SlotSchema } from "@/lib/slots";
import { isDistrict } from "@/lib/postcode";

const DistrictCode = z.string().trim().toUpperCase().refine(isDistrict, "Districts look like B15 or WS9");

export const CleanerProfileSchema = z.object({
  headline: z.string().trim().min(10, "A line households will read first, 10 characters or more").max(80, "80 characters at most"),
  bio: z.string().trim().max(600, "600 characters at most").default(""),
  years_experience: z.coerce.number().int().min(0).max(40),
  rate_pence: z.coerce
    .number()
    .int()
    .min(RATE_MIN_PENCE, `The band starts at £${(RATE_MIN_PENCE / 100).toFixed(2)}`)
    .max(RATE_MAX_PENCE, `The band ends at £${(RATE_MAX_PENCE / 100).toFixed(2)}`)
    .refine((p) => p % RATE_STEP_PENCE === 0, "Rates go up in 50p steps"),
  home_district: DistrictCode,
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
