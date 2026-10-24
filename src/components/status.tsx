import type { ComponentType } from "react";
import { cn } from "@/lib/cn";
import { IconAlertTriangle, IconClock, IconPlayerPause, IconX } from "./icons";
import { Tick } from "./tick";

export type StatusKind =
  | "requested"
  | "vetting"
  | "approved"
  | "accepted"
  | "active"
  | "paused"
  | "declined"
  | "rejected"
  | "withdrawn"
  | "ended"
  | "held"
  | "applied"
  | "none"
  | "scheduled"
  | "confirmed"
  | "unconfirmed"
  | "paid"
  | "cancelled"
  | "payouts-on"
  | "payouts-off";

type Tone = "ok" | "warn" | "danger" | "muted";

const MAP: Record<StatusKind, { tone: Tone; word: string; Glyph: ComponentType<{ size?: number; className?: string }> }> = {
  requested: { tone: "warn", word: "Waiting", Glyph: IconClock },
  vetting: { tone: "warn", word: "Being vetted", Glyph: IconClock },
  approved: { tone: "ok", word: "Approved", Glyph: Tick },
  accepted: { tone: "ok", word: "Accepted", Glyph: Tick },
  active: { tone: "ok", word: "Active", Glyph: Tick },
  paused: { tone: "warn", word: "Paused", Glyph: IconPlayerPause },
  declined: { tone: "danger", word: "Declined", Glyph: IconX },
  rejected: { tone: "danger", word: "Not approved", Glyph: IconX },
  withdrawn: { tone: "muted", word: "Withdrawn", Glyph: IconX },
  ended: { tone: "muted", word: "Ended", Glyph: IconX },
  held: { tone: "ok", word: "Held", Glyph: Tick },
  applied: { tone: "warn", word: "Applied for", Glyph: IconClock },
  none: { tone: "muted", word: "Not held", Glyph: IconX },
  scheduled: { tone: "muted", word: "Coming up", Glyph: IconClock },
  confirmed: { tone: "ok", word: "Confirmed", Glyph: Tick },
  unconfirmed: { tone: "warn", word: "Not confirmed", Glyph: IconAlertTriangle },
  paid: { tone: "ok", word: "Paid", Glyph: Tick },
  cancelled: { tone: "muted", word: "Cancelled", Glyph: IconX },
  "payouts-on": { tone: "ok", word: "Payouts on", Glyph: Tick },
  "payouts-off": { tone: "warn", word: "Payouts not set up", Glyph: IconAlertTriangle },
};

const TONES: Record<Tone, string> = {
  ok: "bg-ok-tint text-ok",
  warn: "bg-warn-tint text-warn",
  danger: "bg-danger-tint text-danger",
  muted: "bg-surface-2 text-text-2",
};

/** Colour, glyph and word, always together. The caller passes the kind and cannot split the three. */
export function Status({ kind, className, word }: { kind: StatusKind; className?: string; word?: string }) {
  const { tone, Glyph } = MAP[kind];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-bold whitespace-nowrap", TONES[tone], className)}>
      <Glyph size={14} aria-hidden />
      {word ?? MAP[kind].word}
    </span>
  );
}

export function statusWord(kind: StatusKind): string {
  return MAP[kind].word;
}
