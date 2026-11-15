import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Bone } from "@/components/skeleton";
import { Status } from "@/components/status";
import { formatDateTime, relativeTime } from "@/lib/dates";
import { formatPence } from "@/lib/money";
import { lockedQuote } from "@/lib/pricing";
import { serviceById } from "@/lib/services";
import { frequencyLabel, hoursLabel, slotLabel } from "@/lib/slots";
import type { Introduction } from "./queries";

/** One introduction as a card: who, what and when, the price a visit, and where it stands. Home's list, and Introductions on a phone. */
export function IntroductionCard({ intro, who }: { intro: Introduction; who: string }) {
  return (
    <Link href={`/introductions/${intro.id}`} className="flex flex-col gap-3 rounded border border-border bg-surface p-4 text-text no-underline hover:border-border-strong hover:no-underline sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <Avatar name={who} />
        <div className="flex min-w-0 flex-col">
          <span className="font-bold">{who}</span>
          <span className="text-text-2">
            {serviceById(intro.service).name}, {slotLabel({ day: intro.day, window: intro.window })}. {hoursLabel(intro.hours)}, {frequencyLabel(intro.frequency)}, <span className="tnum">{formatPence(lockedQuote(intro.rate_pence, intro.fee_pence, intro.fee_visit_pence, intro.hours).totalPence)}</span> a visit.
          </span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted" title={formatDateTime(intro.created_at)}>
          {relativeTime(intro.created_at)}
        </span>
        <Status kind={intro.status} />
      </div>
    </Link>
  );
}

/** The card while its list loads. */
export function IntroductionCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 items-center gap-3">
        <Bone shape="circle" className="size-12 shrink-0" />
        <div className="flex flex-1 flex-col gap-2">
          <Bone className="h-4 w-36" />
          <Bone className="h-4 w-full max-w-md" />
        </div>
      </div>
      <Bone shape="pill" className="h-6 w-24" />
    </div>
  );
}
