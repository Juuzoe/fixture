// Pure. No database, no framework. The ranking a household sees on /find and the admin sees on the board.
import { areaOf } from "../../lib/postcode.ts";
import { rateFor, type ServiceId, type ServiceOffer } from "../../lib/services.ts";
import { slotKey, type Frequency, type Slot } from "../../lib/slots.ts";

export type MatchCleaner = {
  id: string;
  name: string;
  headline: string;
  services: ServiceOffer[];
  home_district: string;
  districts: string[];
  availability: Slot[];
  years_experience: number;
  status: "pending" | "approved" | "paused" | "rejected";
  /** Cover visits taken for other pros in the last few weeks (visits/queries.ts, COVER_BOOST_DAYS). */
  recentCovers?: number;
  /** The photo's version (lib/photos.ts), when the pro has one. */
  photo_version?: number | null;
};

export type MatchQuery = {
  service: ServiceId;
  district: string;
  slots: Slot[];
  hours: number;
  frequency: Frequency;
  /** The most the household will pay the pro per hour, in pence. Undefined means no limit. */
  maxRatePence?: number;
};

export type MatchParts = { coverage: number; availability: number; rate: number; experience: number; cover: number };

export type Match = {
  cleaner: MatchCleaner;
  /** The pro's rate for the service asked for, in pence per hour. */
  ratePence: number;
  /** 0 to 100 */
  score: number;
  parts: MatchParts;
  /** Human reasons, in the order they matter: "Lives in B15", "Free Tuesday mornings". */
  reasons: string[];
  /** The requested slots this cleaner is free for, exactly. */
  exactSlots: Slot[];
  /** Requested days where the cleaner is free in a different window. */
  sameDaySlots: Slot[];
  /** True when the cleaner does not list the district but works in the same postcode area. */
  nearby: boolean;
};

export type MatchOptions = {
  /** Admin board: also show cleaners who are free the same day in another window, or who are nearby. */
  relaxed?: boolean;
};

// A pro's review score (src/features/reviews) is deliberately not a part of the score here. Whether it should move
// a pro up or down the list is an open decision for the owner: DESIGN.md, Open, and PRODUCT.md, Reviews, as built.

/** A pro who took a cover visit when another pro cancelled ranks higher for a while: reliability households can see. */
export const COVER_BOOST = 10;

const MAX_RAW = 30 + 50 + 10 + 15 + COVER_BOOST;

export function rankCleaners(query: MatchQuery, cleaners: MatchCleaner[], opts: MatchOptions = {}): Match[] {
  const out: Match[] = [];
  for (const c of cleaners) {
    const m = scoreOne(query, c, opts);
    if (m) out.push(m);
  }
  return out.sort(
    (a, b) => b.score - a.score || a.ratePence - b.ratePence || a.cleaner.name.localeCompare(b.cleaner.name),
  );
}

export function scoreOne(query: MatchQuery, c: MatchCleaner, opts: MatchOptions = {}): Match | null {
  if (c.status !== "approved") return null;
  const ratePence = rateFor(c.services, query.service);
  if (ratePence === undefined) return null;
  if (query.maxRatePence !== undefined && ratePence > query.maxRatePence) return null;

  const district = query.district.toUpperCase();
  const reasons: string[] = [];
  let coverage = 0;
  let nearby = false;
  if (c.home_district === district) {
    coverage = 30;
    reasons.push(`Lives in ${district}`);
  } else if (c.districts.includes(district)) {
    coverage = 20;
    reasons.push(`Covers ${district}`);
  } else if (opts.relaxed && c.districts.some((d) => areaOf(d) === areaOf(district))) {
    coverage = 5;
    nearby = true;
    reasons.push(`Works nearby, does not list ${district}`);
  } else {
    return null;
  }

  const have = new Set(c.availability.map(slotKey));
  const exactSlots = query.slots.filter((s) => have.has(slotKey(s)));
  const sameDaySlots = query.slots.filter(
    (s) => !have.has(slotKey(s)) && c.availability.some((a) => a.day === s.day),
  );
  let availability = 0;
  if (exactSlots.length > 0) {
    availability = Math.min(50, 40 + (exactSlots.length - 1) * 5);
    reasons.push(exactSlots.length === 1 ? `Free ${slotPhrase(exactSlots[0])}` : `Free for ${exactSlots.length} of your slots`);
  } else if (sameDaySlots.length > 0 && opts.relaxed) {
    availability = 15;
    reasons.push(`Free ${dayName(sameDaySlots[0].day)}, a different window`);
  } else if (query.slots.length === 0) {
    availability = 20;
    reasons.push("No slot asked for yet");
  } else {
    return null;
  }

  const rate = 10;
  const experience = c.years_experience >= 3 ? 15 : c.years_experience >= 1 ? 8 : 3;
  if (c.years_experience >= 3) reasons.push(`${c.years_experience} years' experience`);
  const cover = (c.recentCovers ?? 0) > 0 ? COVER_BOOST : 0;
  if (cover) reasons.push("Covered for another pro recently");

  const raw = coverage + availability + rate + experience + cover;
  return {
    cleaner: c,
    ratePence,
    score: Math.round((raw / MAX_RAW) * 100),
    parts: { coverage, availability, rate, experience, cover },
    reasons,
    exactSlots,
    sameDaySlots,
    nearby,
  };
}

function dayName(day: number): string {
  return ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][day] ?? "";
}

function slotPhrase(s: Slot): string {
  const w = s.window === "am" ? "mornings" : s.window === "pm" ? "afternoons" : "evenings";
  return `${dayName(s.day)} ${w}`;
}
