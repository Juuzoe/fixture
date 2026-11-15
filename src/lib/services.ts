// The trades Fixture launches with. Each has its own rate band and the visit shapes that make sense for it.
// Gas, notifiable electrical work and rubbish removal are left out on purpose: each needs a registration
// (Gas Safe, a competent person scheme, a waste carrier licence) the pilot cannot check yet.
import { RATE_LIMITS, RATE_STEP_PENCE } from "./brand.ts";
import type { Frequency } from "./slots.ts";

export type ServiceId = "cleaning" | "deep-clean" | "ironing" | "handyman" | "assembly" | "gardening" | "windows";

export type Service = {
  id: ServiceId;
  /** "Regular cleaning" */
  name: string;
  /** The tab and chip label: "Cleaning" */
  short: string;
  /** What to call one person who does it, and several: "cleaner", "cleaners" */
  pro: string;
  pros: string;
  blurb: string;
  includes: string[];
  /** Typical jobs, shown as chips under the tab. */
  examples: string[];
  /** What most pros charge: shown as guidance and used as the default. Pros may set any rate. */
  rate: { min: number; max: number; default: number };
  hours: { min: number; max: number; default: number };
  frequencies: Frequency[];
  defaultFrequency: Frequency;
};

export const SERVICES: readonly Service[] = [
  {
    id: "cleaning",
    name: "Regular cleaning",
    short: "Cleaning",
    pro: "cleaner",
    pros: "cleaners",
    blurb: "The same cleaner in the same slot, every week or every two weeks.",
    includes: ["Kitchen and bathrooms", "Dusting and hoovering", "Floors mopped", "Beds changed if the linen is out"],
    examples: ["Weekly clean", "Fortnightly clean", "Inside the fridge", "Inside the oven"],
    rate: { min: 1350, max: 1650, default: 1450 },
    hours: { min: 2, max: 6, default: 2.5 },
    frequencies: ["weekly", "fortnightly"],
    defaultFrequency: "weekly",
  },
  {
    id: "deep-clean",
    name: "Deep and end-of-tenancy cleans",
    short: "Deep cleans",
    pro: "cleaner",
    pros: "cleaners",
    blurb: "One long visit that gets to the places a weekly clean does not.",
    includes: ["Inside cupboards, oven and fridge", "Limescale and grout", "Skirting boards and doors", "Ready for a check-out inspection"],
    examples: ["End of tenancy", "Moving in", "Spring clean", "After building work"],
    rate: { min: 1500, max: 1900, default: 1650 },
    hours: { min: 3, max: 8, default: 5 },
    frequencies: ["once"],
    defaultFrequency: "once",
  },
  {
    id: "ironing",
    name: "Ironing",
    short: "Ironing",
    pro: "ironing pro",
    pros: "ironing pros",
    blurb: "A basket done in your home, folded or hung the way you like.",
    includes: ["Shirts, bedding and everyday clothes", "Folded or on hangers", "Done in your home, with your iron"],
    examples: ["Weekly basket", "Shirts only", "Bedding and towels"],
    rate: { min: 1350, max: 1650, default: 1450 },
    hours: { min: 1, max: 4, default: 2 },
    frequencies: ["weekly", "fortnightly", "once"],
    defaultFrequency: "weekly",
  },
  {
    id: "handyman",
    name: "Handyman jobs",
    short: "Handyman",
    pro: "handyman",
    pros: "handymen",
    blurb: "The small jobs that have been on the list for months, done in one visit.",
    includes: ["Shelves, curtain poles and pictures", "Doors that stick, loose handles", "Sealant and small repairs", "No gas and no electrical work"],
    examples: ["Put up shelves", "Hang curtains", "Fix a sticking door", "Reseal a bath"],
    rate: { min: 2000, max: 3000, default: 2400 },
    hours: { min: 1, max: 8, default: 2 },
    frequencies: ["once"],
    defaultFrequency: "once",
  },
  {
    id: "assembly",
    name: "Flat-pack assembly",
    short: "Assembly",
    pro: "flat-pack fitter",
    pros: "flat-pack fitters",
    blurb: "Wardrobes, beds and desks built, fixed to the wall and the cardboard flattened.",
    includes: ["Wardrobes, beds, desks and cots", "Tall furniture fixed to the wall", "Packaging flattened and left tidy"],
    examples: ["Wardrobe", "Bed frame", "Desk", "Chest of drawers"],
    rate: { min: 1800, max: 2600, default: 2000 },
    hours: { min: 1, max: 6, default: 2 },
    frequencies: ["once"],
    defaultFrequency: "once",
  },
  {
    id: "gardening",
    name: "Gardening",
    short: "Garden",
    pro: "gardener",
    pros: "gardeners",
    blurb: "A regular tidy or a one-off clear-up, by someone who knows a weed from a seedling.",
    includes: ["Mowing and edging", "Weeding and borders", "Hedges trimmed from the ground", "Green waste bagged for your brown bin"],
    examples: ["Regular tidy", "Lawn mowing", "Hedge trim", "Autumn clear-up"],
    rate: { min: 1500, max: 2200, default: 1700 },
    hours: { min: 2, max: 6, default: 3 },
    frequencies: ["weekly", "fortnightly", "monthly", "once"],
    defaultFrequency: "fortnightly",
  },
  {
    id: "windows",
    name: "Window cleaning",
    short: "Windows",
    pro: "window cleaner",
    pros: "window cleaners",
    blurb: "Ground-floor windows inside and out, upstairs from the inside or with a water-fed pole.",
    includes: ["Ground floor, inside and out", "Upstairs from inside or with a pole", "Frames and sills wiped"],
    examples: ["Every four weeks", "Inside and out", "Conservatory roof from the ground"],
    rate: { min: 1500, max: 2000, default: 1600 },
    hours: { min: 1, max: 3, default: 1.5 },
    frequencies: ["monthly", "fortnightly", "once"],
    defaultFrequency: "monthly",
  },
];

export const SERVICE_IDS = SERVICES.map((s) => s.id) as ServiceId[];

export function isServiceId(v: unknown): v is ServiceId {
  return typeof v === "string" && (SERVICE_IDS as string[]).includes(v);
}

export function serviceById(id: ServiceId): Service {
  return SERVICES.find((s) => s.id === id)!;
}

/** Unknown or missing values fall back to regular cleaning, the service every old link meant. */
export function parseServiceParam(v: unknown): Service {
  return isServiceId(v) ? serviceById(v) : SERVICES[0]!;
}

/** What a pro offers: which services, at what rate each. */
export type ServiceOffer = { id: ServiceId; rate_pence: number };

/**
 * One offer per service, the first as rateFor reads it. A row saved before services were capped may hold copies, and
 * every page that counts pros (the market supply, the From prices, "also does") would count each copy as another pro.
 */
export function parseOffersJson(json: string): ServiceOffer[] {
  try {
    const raw: unknown = JSON.parse(json);
    if (!Array.isArray(raw)) return [];
    const out: ServiceOffer[] = [];
    for (const r of raw) {
      if (r && typeof r === "object" && isServiceId((r as ServiceOffer).id) && Number.isInteger((r as ServiceOffer).rate_pence)) {
        if (out.some((o) => o.id === (r as ServiceOffer).id)) continue;
        out.push({ id: (r as ServiceOffer).id, rate_pence: (r as ServiceOffer).rate_pence });
        if (out.length === SERVICE_IDS.length) break;
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function rateFor(offers: ServiceOffer[], id: ServiceId): number | undefined {
  return offers.find((o) => o.id === id)?.rate_pence;
}

/** Every rate a pro may pick for a service, in 50p steps: well either side of the usual range, which is only guidance. */
export function rateOptions(s: Service): number[] {
  const lo = Math.max(RATE_LIMITS.min, s.rate.min - 350);
  const hi = Math.min(RATE_LIMITS.max, s.rate.max + 1000);
  const out: number[] = [];
  for (let p = lo; p <= hi; p += RATE_STEP_PENCE) out.push(p);
  return out;
}

/** True when a rate sits inside what most pros charge for the service. */
export function isUsualRate(s: Service, ratePence: number): boolean {
  return ratePence >= s.rate.min && ratePence <= s.rate.max;
}

const HOUR_STEPS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8];

export function hoursOptions(s: Service): number[] {
  return HOUR_STEPS.filter((h) => h >= s.hours.min && h <= s.hours.max);
}

/** "Cleaners", "Handymen": the plural with a capital, for headings. */
export function prosTitle(s: Service): string {
  return s.pros.charAt(0).toUpperCase() + s.pros.slice(1);
}
