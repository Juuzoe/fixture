import { z } from "zod";
import { HoursSchema, RegularFrequencySchema, SlotSchema } from "@/lib/slots";

export const HouseholdProfileSchema = z.object({
  postcode: z.string().trim().min(5, "Enter your full postcode"),
  address_line: z.string().trim().max(120).default(""),
  bedrooms: z.coerce.number().int().min(0).max(7),
  bathrooms: z.coerce.number().int().min(1).max(5),
  hours: z.coerce.number().pipe(HoursSchema),
  frequency: RegularFrequencySchema,
  slots: z.array(SlotSchema).min(1, "Pick at least one slot you could do").max(6, "Six slots at most; cleaners plan around a fixed day"),
  notes: z.string().trim().max(500, "500 characters at most").default(""),
});

export type HouseholdProfileInput = z.infer<typeof HouseholdProfileSchema>;

export const WaitlistSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter an email we can reach you on"),
  postcode: z.string().trim().min(5, "Enter your postcode"),
});
