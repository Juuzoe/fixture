// When each visit of an arrangement falls, when its card hold is placed and captured, and what a cancellation costs.
// Pure: no database, no framework, no Stripe. Every rule the payment round and the cancel buttons follow is here,
// with the clock passed in, so the tests can stand on any day of the year, either side of the clocks changing.
import type { Day, Frequency, Window } from "./slots.ts";

export const VISIT_RULES = {
  /** A card hold lasts seven days. Placing it six days before the window opens leaves a day to capture after it closes. */
  holdLeadDays: 6,
  /** A hold that would lapse before the visit ends is replaced this long before it lapses. */
  holdRenewHours: 12,
  /** Visits are planned this far ahead, so both sides can see the next few. */
  horizonDays: 28,
  /** The first visit is at least this long after the pro accepts, so the two sides can agree the details. */
  firstVisitNoticeHours: 24,
  /** A household cancelling closer than this to the window pays half the visit price, all of it to the pro. */
  lateCancelHours: 24,
  lateCancelShare: 0.5,
  /** When each window opens, London time, and how long it is. */
  windowStartHour: { am: 8, pm: 12, eve: 16 } satisfies Record<Window, number>,
  windowHours: 4,
  /** Days between visits. A one-off visit has none. */
  intervalDays: { weekly: 7, fortnightly: 14, monthly: 28, once: null } satisfies Record<Frequency, number | null>,
} as const;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const TZ = "Europe/London";

const wallClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** Minutes London is ahead of UTC at an instant: 0 in winter, 60 in summer. */
function londonOffsetMinutes(utcMs: number): number {
  const parts = Object.fromEntries(wallClock.formatToParts(new Date(utcMs)).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
  return Math.round((asUtc - utcMs) / 60_000);
}

/** The instant a London wall-clock hour falls on a London calendar date ("2026-10-27", 8). */
export function londonTime(date: string, hour: number): Date {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const guess = Date.UTC(y, m - 1, d, hour);
  let at = guess - londonOffsetMinutes(guess) * 60_000;
  // Near a change of clocks the first guess can read the other side's offset; the second read settles it.
  at = guess - londonOffsetMinutes(at) * 60_000;
  return new Date(at);
}

/** The London calendar date of an instant, as YYYY-MM-DD. */
export function londonDate(at: Date): string {
  const parts = Object.fromEntries(wallClock.formatToParts(at).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 1 is Monday, 7 is Sunday, as in slots.ts. */
export function weekdayOf(date: string): Day {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return (w === 0 ? 7 : w) as Day;
}

export type VisitTimes = { startsAt: string; endsAt: string };

/** The window on that date. A visit longer than the window runs on past its end. */
export function visitTimes(date: string, window: Window, hours: number): VisitTimes {
  const start = londonTime(date, VISIT_RULES.windowStartHour[window]);
  const span = Math.max(VISIT_RULES.windowHours, hours);
  return { startsAt: start.toISOString(), endsAt: new Date(start.getTime() + span * HOUR).toISOString() };
}

/** The first date on the slot's weekday whose window opens at least the notice period after the pro accepted. */
export function firstVisitDate(day: Day, window: Window, acceptedAt: Date): string {
  const earliest = acceptedAt.getTime() + VISIT_RULES.firstVisitNoticeHours * HOUR;
  let date = londonDate(new Date(earliest));
  for (let i = 0; i < 8; i++, date = addDays(date, 1)) {
    if (weekdayOf(date) === day && londonTime(date, VISIT_RULES.windowStartHour[window]).getTime() >= earliest) return date;
  }
  throw new Error("No date found in the next eight days");
}

export type PlanInput = {
  day: Day;
  window: Window;
  frequency: Frequency;
  acceptedAt: Date;
  /** The latest date already planned for this arrangement, or null before the first. */
  lastPlanned: string | null;
  now: Date;
};

/**
 * The dates still to plan, in order: from the first visit (or the one after the last planned) up to the horizon,
 * on the arrangement's rhythm. Dates whose window has already opened are skipped, never planned in the past.
 */
export function datesToPlan({ day, window, frequency, acceptedAt, lastPlanned, now }: PlanInput): string[] {
  const interval = VISIT_RULES.intervalDays[frequency];
  const opens = (d: string) => londonTime(d, VISIT_RULES.windowStartHour[window]).getTime();
  if (interval === null) {
    if (lastPlanned) return [];
    const only = firstVisitDate(day, window, acceptedAt);
    return opens(only) > now.getTime() ? [only] : [];
  }
  const until = addDays(londonDate(now), VISIT_RULES.horizonDays);
  let next = lastPlanned ? addDays(lastPlanned, interval) : firstVisitDate(day, window, acceptedAt);
  while (opens(next) <= now.getTime()) next = addDays(next, interval);
  const out: string[] = [];
  for (; next <= until; next = addDays(next, interval)) out.push(next);
  return out;
}

/** True once a visit is close enough to hold, and until its window opens. */
export function holdIsDue(startsAt: string, now: Date): boolean {
  const lead = new Date(startsAt).getTime() - now.getTime();
  return lead > 0 && lead <= VISIT_RULES.holdLeadDays * DAY;
}

/** A hold that would lapse before the visit ends is replaced once it is close to lapsing. */
export function holdNeedsRenewing(holdExpiresAt: string | null, endsAt: string, now: Date): boolean {
  if (!holdExpiresAt) return false;
  const expires = new Date(holdExpiresAt).getTime();
  return expires < new Date(endsAt).getTime() && now.getTime() >= expires - VISIT_RULES.holdRenewHours * HOUR;
}

export type HoldProblem = "no_card" | "pro_payouts" | "declined" | "authentication" | "expired";

/**
 * Whether the payment round tries an unconfirmed visit's hold again. Missing a card or payouts costs nothing to
 * re-check, and a lapsed hold is simply replaced. A declined card is tried once a day, and a card whose bank wants the
 * household present is left for them to confirm on the page; either is tried at once if the household saves a new card.
 */
export function shouldRetryHold(problem: HoldProblem | null, attemptedAt: string | null, cardSavedAt: string | null, now: Date): boolean {
  if (problem === null || problem === "no_card" || problem === "pro_payouts" || problem === "expired") return true;
  if (!attemptedAt) return true;
  if (cardSavedAt && cardSavedAt > attemptedAt) return true;
  return problem === "declined" && now.getTime() - new Date(attemptedAt).getTime() >= DAY;
}

/** A visit is captured once its window has closed. */
export function captureIsDue(endsAt: string, now: Date): boolean {
  return now.getTime() >= new Date(endsAt).getTime();
}

export function isLateCancellation(startsAt: string, now: Date): boolean {
  return new Date(startsAt).getTime() - now.getTime() < VISIT_RULES.lateCancelHours * HOUR;
}

export type Canceller = "household" | "pro" | "fixture";

export type CancellationCharge = {
  /** Taken from the hold; the rest of it is released. */
  capturePence: number;
  /** Of that, what Fixture keeps. Always zero: a late cancellation goes to the pro in full. */
  feePence: number;
  late: boolean;
};

/**
 * What cancelling costs the household. Under the late-cancellation window, a household pays half the visit price,
 * all of it to the pro. A pro cancelling, or Fixture, costs the household nothing. With no hold there is nothing to take.
 */
export function cancellationCharge(by: Canceller, pricePence: number, startsAt: string, now: Date, held: boolean): CancellationCharge {
  const late = by === "household" && isLateCancellation(startsAt, now);
  if (!late || !held) return { capturePence: 0, feePence: 0, late };
  return { capturePence: Math.round(pricePence * VISIT_RULES.lateCancelShare), feePence: 0, late };
}

const dayMonth = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });

/** "Tue 27 Oct, mornings, 8 to 12" */
export function visitLabel(startsAt: string, window: Window): string {
  const w = { am: "mornings, 8 to 12", pm: "afternoons, 12 to 4", eve: "evenings, 4 to 8" }[window];
  return `${dayMonth.format(new Date(startsAt))}, ${w}`;
}
