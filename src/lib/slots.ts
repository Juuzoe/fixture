import { z } from "zod";

export const DAYS = [
  { n: 1, short: "Mon", long: "Monday" },
  { n: 2, short: "Tue", long: "Tuesday" },
  { n: 3, short: "Wed", long: "Wednesday" },
  { n: 4, short: "Thu", long: "Thursday" },
  { n: 5, short: "Fri", long: "Friday" },
  { n: 6, short: "Sat", long: "Saturday" },
  { n: 7, short: "Sun", long: "Sunday" },
] as const;

export const WINDOWS = [
  { id: "am", label: "Mornings", clock: "8 to 12" },
  { id: "pm", label: "Afternoons", clock: "12 to 4" },
  { id: "eve", label: "Evenings", clock: "4 to 8" },
] as const;

export type Window = (typeof WINDOWS)[number]["id"];
export type Day = (typeof DAYS)[number]["n"];
export type Slot = { day: Day; window: Window };
export type Frequency = "once" | "weekly" | "fortnightly" | "monthly";
/** What a household keeps on its profile as its usual cleaning rhythm. */
export type RegularFrequency = "weekly" | "fortnightly";

export const WindowSchema = z.enum(["am", "pm", "eve"]);
export const DaySchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6), z.literal(7)]);
export const SlotSchema = z.object({ day: DaySchema, window: WindowSchema });
export const FrequencySchema = z.enum(["once", "weekly", "fortnightly", "monthly"]);
export const RegularFrequencySchema = z.enum(["weekly", "fortnightly"]);
/** Any visit length a service allows; each service narrows it with its own hours band. */
export const HoursSchema = z.number().min(1).max(8).refine((h) => Math.round(h * 2) === h * 2, "Hours go up in halves");

/** Regular cleaning's visit lengths, for the household's usual slot. */
export const HOURS_OPTIONS = [2, 2.5, 3, 3.5, 4, 5, 6] as const;

export function slotKey(s: Slot): string {
  return `${s.day}${s.window}`;
}

/** "Tuesday mornings, 8 to 12" */
export function slotLabel(s: Slot): string {
  const d = DAYS.find((x) => x.n === s.day)!;
  const w = WINDOWS.find((x) => x.id === s.window)!;
  return `${d.long} ${w.label.toLowerCase()}, ${w.clock}`;
}

/** "Tue am" for tight tables. */
export function slotShort(s: Slot): string {
  const d = DAYS.find((x) => x.n === s.day)!;
  return `${d.short} ${s.window}`;
}

export function windowLabel(w: Window): string {
  const x = WINDOWS.find((y) => y.id === w)!;
  return `${x.label.toLowerCase()}, ${x.clock}`;
}

export function dayLong(day: Day): string {
  return DAYS.find((x) => x.n === day)!.long;
}

/** URL form: "2am,4pm". Unknown tokens are dropped; duplicates collapsed. */
export function parseSlotsParam(value: string | string[] | undefined): Slot[] {
  const raw = Array.isArray(value) ? value.join(",") : (value ?? "");
  const seen = new Set<string>();
  const out: Slot[] = [];
  for (const tok of raw.split(",")) {
    const m = tok.trim().match(/^([1-7])(am|pm|eve)$/);
    if (!m) continue;
    const s = { day: Number(m[1]) as Day, window: m[2] as Window };
    const k = slotKey(s);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(s);
  }
  return out;
}

export function slotsToParam(slots: Slot[]): string {
  return slots.map(slotKey).join(",");
}

export function parseSlotsJson(json: string): Slot[] {
  try {
    const parsed = z.array(SlotSchema).safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function frequencyLabel(f: Frequency): string {
  return { once: "one visit", weekly: "every week", fortnightly: "every two weeks", monthly: "every four weeks" }[f];
}

/** Tile and button labels: "Every week", "Just once". */
export function frequencyChoice(f: Frequency): string {
  return { once: "Just once", weekly: "Every week", fortnightly: "Every two weeks", monthly: "Every four weeks" }[f];
}

export function isRegular(f: Frequency): boolean {
  return f !== "once";
}

export function hoursLabel(h: number): string {
  return `${h} ${h === 1 ? "hour" : "hours"}`;
}
