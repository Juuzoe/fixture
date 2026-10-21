import { FEE_PENCE_PER_HOUR } from "@/lib/brand";
import { cn } from "@/lib/cn";
import { cleanerSharePence, feePence, formatPence, pricePerHourPence, visitPricePence } from "@/lib/money";
import { frequencyLabel, hoursLabel, type Frequency } from "@/lib/slots";

/** The split, published. Every price in the app shows the pro’s share beside it. */
export function PriceSplit({
  ratePence,
  hours,
  frequency,
  who = "your pro",
  size = "md",
  animate = false,
  className,
}: {
  ratePence: number;
  hours?: number;
  frequency?: Frequency;
  /** Who the share goes to, in the sentence: "your cleaner", "Agnieszka". */
  who?: string;
  size?: "md" | "lg";
  /** The one landing-page moment: the bar grows once on load. */
  animate?: boolean;
  className?: string;
}) {
  const price = pricePerHourPence(ratePence);
  const sharePct = Math.round((ratePence / price) * 100);
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <p className={cn("font-display font-bold leading-none tnum", size === "lg" ? "text-4xl" : "text-2xl")}>
        {formatPence(price)} <span className={cn("font-sans font-normal text-text-2", size === "lg" ? "text-lg" : "text-base")}>an hour</span>
      </p>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-3" aria-hidden>
        <div
          className={cn("h-full origin-left bg-accent", animate && "split-grow")}
          style={{ width: `${sharePct}%` }}
        />
      </div>
      <p className="tnum text-text-2">
        <strong className="text-text">{formatPence(ratePence)}</strong> to {who}, <strong className="text-text">{formatPence(FEE_PENCE_PER_HOUR)}</strong> to Fixture
      </p>
      {hours && frequency ? (
        <p className="tnum text-text-2">
          {hoursLabel(hours)} {frequencyLabel(frequency)}: <strong className="text-text">{formatPence(visitPricePence(ratePence, hours))}</strong> a visit, of which{" "}
          {formatPence(cleanerSharePence(ratePence, hours))} to {who} and {formatPence(feePence(hours))} to Fixture.
        </p>
      ) : null}
    </div>
  );
}

/** Compact line for tiles and tables: "£18.50 an hour, £14.50 to the pro". */
export function PriceLine({ ratePence, className }: { ratePence: number; className?: string }) {
  return (
    <span className={cn("tnum", className)}>
      <strong>{formatPence(pricePerHourPence(ratePence))}</strong>
      <span className="text-text-2"> an hour, {formatPence(ratePence)} to the pro</span>
    </span>
  );
}
