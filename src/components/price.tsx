import Link from "next/link";
import { cn } from "@/lib/cn";
import { formatPence } from "@/lib/money";
import { FEE_RULES, type FeeQuote } from "@/lib/pricing";
import { frequencyLabel, hoursLabel, type Frequency } from "@/lib/slots";

/** The split, published. Every price shows what the pro keeps beside what Fixture adds, and how the fee was worked out. */
export function PriceSplit({
  quote,
  frequency,
  who = "your pro",
  size = "md",
  animate = false,
  className,
}: {
  quote: FeeQuote;
  /** When given, the visit sentence follows the hourly split. */
  frequency?: Frequency;
  /** Who the share goes to, in the sentence: "your cleaner", "Agnieszka". */
  who?: string;
  size?: "md" | "lg";
  /** The one landing-page moment: the bar grows once on load. */
  animate?: boolean;
  className?: string;
}) {
  const sharePct = Math.round((quote.ratePence / quote.pricePerHourPence) * 100);
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <p className={cn("font-display font-bold leading-none tnum", size === "lg" ? "text-4xl" : "text-2xl")}>
        {formatPence(quote.pricePerHourPence)} <span className={cn("font-sans font-normal text-text-2", size === "lg" ? "text-lg" : "text-base")}>an hour, all in</span>
      </p>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-3" aria-hidden>
        <div className={cn("h-full origin-left bg-accent", animate && "split-grow")} style={{ width: `${sharePct}%` }} />
      </div>
      <p className="tnum text-text-2">
        <strong className="text-text">{formatPence(quote.ratePence)}</strong> to {who}, <strong className="text-text">{formatPence(quote.feePerHourPence)}</strong> to Fixture.{" "}
        <Link href="/pricing" className="text-xs">
          How the fee is worked out
        </Link>
      </p>
      {frequency ? (
        <p className="tnum text-text-2">
          {hoursLabel(quote.hours)}, {frequencyLabel(frequency)}: <strong className="text-text">{formatPence(quote.totalPence)}</strong> a visit, of which {formatPence(quote.proSharePence)} to {who} and{" "}
          {formatPence(quote.feePence)} to Fixture{quote.limitedBy === "minimum" ? `, its ${formatPence(FEE_RULES.minPerVisitPence)} minimum a visit` : ""}.
        </p>
      ) : null}
      {frequency && frequency !== "once" ? (
        <p className="text-xs text-text-2">This price is locked for the arrangement: it stays the same for as long as it runs, unless you both agree a change.</p>
      ) : null}
    </div>
  );
}

/** Compact line for tables: "£18.25 an hour, £14.50 to the pro". */
export function PriceLine({ quote, className }: { quote: FeeQuote; className?: string }) {
  return (
    <span className={cn("tnum", className)}>
      <strong>{formatPence(quote.pricePerHourPence)}</strong>
      <span className="text-text-2"> an hour, {formatPence(quote.ratePence)} to the pro</span>
    </span>
  );
}
