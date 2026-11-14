"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { LinkButton } from "@/components/button";
import { ServiceIcon } from "@/components/service-icon";
import { Tick } from "@/components/tick";
import { cn } from "@/lib/cn";
import type { FromPrice } from "@/features/cleaners/from-prices";
import { formatPence } from "@/lib/money";
import { SERVICES, type ServiceId } from "@/lib/services";
import { frequencyChoice, hoursLabel } from "@/lib/slots";

/** One icon tab per trade; each tab's panel says what is included, typical jobs and the price it starts at. */
export function ServicePanel({ from }: { from: Partial<Record<ServiceId, FromPrice>> }) {
  const [active, setActive] = useState(0);
  const base = useId();
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  function onKey(e: KeyboardEvent<HTMLButtonElement>) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? SERVICES.length - 1 : (active + step + SERVICES.length) % SERVICES.length;
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <div role="tablist" aria-label="Services" className="flex min-w-max gap-1 border-b border-border">
          {SERVICES.map((x, i) => (
            <button
              key={x.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${x.id}`}
              aria-selected={i === active}
              aria-controls={`${base}-panel-${x.id}`}
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={onKey}
              className={cn(
                "flex w-28 flex-col items-center gap-2 border-b-2 px-2 pb-4 pt-2 text-center transition-colors dur-fast",
                i === active ? "border-accent font-bold text-text" : "border-transparent text-text-2 hover:border-border-strong hover:text-text",
              )}
            >
              <ServiceIcon id={x.id} size={32} />
              <span className="text-xs">{x.short}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Every service's panel is in the page, the unopened ones hidden: with only the open one drawn, six of the
          seven services' names, descriptions and prices were not in the page at all for a search engine to read. */}
      {SERVICES.map((s, n) => (
      <div key={s.id} role="tabpanel" id={`${base}-panel-${s.id}`} aria-labelledby={`${base}-tab-${s.id}`} hidden={n !== active} className="grid gap-8 rounded bg-surface-2 p-6 md:grid-cols-[1.2fr_1fr] md:p-8">
        <div className="flex flex-col gap-4">
          <h3 className="text-2xl">{s.name}</h3>
          <p className="text-text-2">{s.blurb}</p>
          <ul className="flex flex-col gap-2">
            {s.includes.map((i) => (
              <li key={i} className="flex items-start gap-2">
                <Tick size={18} className="mt-0.5 shrink-0 text-accent-ink" />
                {i}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <LinkButton href={`/find?service=${s.id}`}>See {s.pros} near you</LinkButton>
            <Link href={`/services/${s.id}`}>About {s.name.toLowerCase()}</Link>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <div className="rounded bg-surface p-5 tnum">
            {from[s.id] ? (
              <>
                <p className="text-xs text-text-2">From</p>
                <p className="text-3xl font-bold leading-tight">
                  {formatPence(from[s.id]!.pricePerHourPence)} <span className="text-base font-normal text-text-2">an hour, all in</span>
                </p>
                <p className="text-xs text-text-2">
                  A typical visit is {hoursLabel(s.hours.default)}: from {formatPence(from[s.id]!.totalPence)}. The lowest price bookable today, fee included. Booked as{" "}
                  {s.frequencies.map((f) => frequencyChoice(f).toLowerCase()).join(", ")}.
                </p>
              </>
            ) : (
              <>
                <p className="text-xl font-bold">Pros joining now</p>
                <p className="text-xs text-text-2">No pro is approved for this service yet, so there is no price to show. Most charge {formatPence(s.rate.min)} to {formatPence(s.rate.max)} an hour before Fixture’s fee.</p>
              </>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-xs font-bold text-text-2">Often asked for</p>
            <ul className="flex flex-wrap gap-2">
              {s.examples.map((e) => (
                <li key={e} className="chip rounded-full border border-border-strong bg-surface px-3 py-2 text-xs font-bold">
                  {e}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      ))}
    </div>
  );
}
