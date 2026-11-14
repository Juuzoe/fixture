import "server-only";
import { getCleanerProfile } from "@/features/cleaners/queries";
import { isTaken, londonDate, moveOptions, weekdayOf, weekOf, visitTimes, type MoveOption } from "@/lib/visits";
import { listBusy, listOtherArrangements, type Visit } from "./queries";

/** What the pro already has on around a visit's week: their other visits still on, and their other arrangements. */
function proCalendar(v: Visit) {
  const week = weekOf(londonDate(new Date(v.starts_at)));
  // A day either side of the week in UTC covers every London window in it, either side of a change of clocks.
  const from = visitTimes(week[0]!, "am", 4).startsAt;
  const to = visitTimes(week[6]!, "eve", 8).endsAt;
  return {
    busy: listBusy(v.cleaner_id, v.id, from, to),
    others: listOtherArrangements(v.cleaner_id, v.introduction_id).map((o) => ({ day: o.day, window: o.window, frequency: o.frequency, lastPlanned: o.last_planned ? londonDate(new Date(o.last_planned)) : null })),
  };
}

/**
 * The windows a household can ask to move a visit to: the same week, the windows its pro lists as free on their
 * profile, at least a day's notice, and nothing of the pro's already in them (another visit, or another household's
 * regular slot). An offer, not a booking: the pro still says yes or no.
 */
export function moveOptionsFor(v: Visit, now: Date): MoveOption[] {
  const pro = getCleanerProfile(v.cleaner_id);
  if (!pro) return [];
  const { busy, others } = proCalendar(v);
  return moveOptions({ startsAt: v.starts_at, hours: v.hours, availability: pro.availability, now }).filter((o) => !isTaken(o, busy, others));
}

/** Whether the pro has since taken other work in the window a move asks for: checked again as they accept. */
export function moveNowClashes(v: Visit, to: { startsAt: string; endsAt: string; window: MoveOption["window"] }): boolean {
  const { busy, others } = proCalendar(v);
  const date = londonDate(new Date(to.startsAt));
  return isTaken({ date, day: weekdayOf(date), window: to.window, startsAt: to.startsAt, endsAt: to.endsAt }, busy, others);
}
