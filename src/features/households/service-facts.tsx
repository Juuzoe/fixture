// What a service includes and what it costs, as the landing page's service tabs and each service's own page show it.
// No hooks, so the client tabs and the server page both render it.
import type { ReactNode } from "react";
import { Tick } from "@/components/tick";
import { cn } from "@/lib/cn";
import type { FromPrice } from "@/features/cleaners/from-prices";
import { formatPence } from "@/lib/money";
import type { Service } from "@/lib/services";
import { hoursLabel } from "@/lib/slots";

export function IncludesList({ service }: { service: Service }) {
  return (
    <ul className="flex flex-col gap-2">
      {service.includes.map((i) => (
        <li key={i} className="flex items-start gap-2">
          <Tick size={18} className="mt-0.5 shrink-0 text-accent-ink" />
          {i}
        </li>
      ))}
    </ul>
  );
}

/** The "From" price for an hour and a typical visit, or `none` while no approved pro offers the service. */
export function FromPriceBox({ service, from, none, className }: { service: Service; from: FromPrice | undefined; none: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded p-5 tnum", className)}>
      {from ? (
        <>
          <p className="text-xs text-text-2">From</p>
          <p className="text-3xl font-bold leading-tight">
            {formatPence(from.pricePerHourPence)} <span className="text-base font-normal text-text-2">an hour, all in</span>
          </p>
          <p className="pt-1 text-xs text-text-2">
            A typical visit is {hoursLabel(service.hours.default)}: from {formatPence(from.totalPence)}, fee included.
          </p>
        </>
      ) : (
        <>
          <p className="text-xl font-bold">Pros joining now</p>
          <p className="pt-1 text-xs text-text-2">{none}</p>
        </>
      )}
    </div>
  );
}
