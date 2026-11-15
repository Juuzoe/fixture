const TZ = "Europe/London";

const long = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
const withTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TZ,
});
const longMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: TZ });
const rtf = new Intl.RelativeTimeFormat("en-GB", { numeric: "auto" });

export function formatDate(iso: string): string {
  return long.format(new Date(iso));
}

/** "13 November 2026", for guides and the legal pages. A bare day ("2026-11-13") reads as that day. */
export function formatLongDate(iso: string): string {
  return longMonth.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return withTime.format(new Date(iso));
}

/** "3 days ago", "yesterday", "in 2 hours". Pair it with the absolute value in a title attribute. */
export function relativeTime(iso: string, now: Date = new Date()): string {
  const diffMs = new Date(iso).getTime() - now.getTime();
  const abs = Math.abs(diffMs);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (abs < minute) return "just now";
  if (abs < hour) return rtf.format(Math.round(diffMs / minute), "minute");
  if (abs < day) return rtf.format(Math.round(diffMs / hour), "hour");
  if (abs < 30 * day) return rtf.format(Math.round(diffMs / day), "day");
  return formatDate(iso);
}

export function daysSince(iso: string, now: Date = new Date()): number {
  return Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000);
}
