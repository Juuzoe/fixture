"use client";

import { useState } from "react";
import { Select } from "@/components/field";
import { Tick } from "@/components/tick";
import { cn } from "@/lib/cn";
import { formatPence } from "@/lib/money";
import { quoteFee } from "@/lib/pricing";
import { rateOptions, SERVICES, type ServiceId, type ServiceOffer } from "@/lib/services";

/** One row per service: tick it, set its rate, and see what the household pays beside what you keep. */
export function ServicesPicker({ offers, values, error }: { offers: ServiceOffer[]; values?: Record<string, string>; error?: string }) {
  const fromValues = values?.services !== undefined;
  const initial = new Map<ServiceId, number>();
  for (const s of SERVICES) {
    const saved = offers.find((o) => o.id === s.id);
    const ticked = fromValues ? values!.services!.split(",").includes(s.id) : Boolean(saved);
    if (ticked) initial.set(s.id, Number(values?.[`rate_${s.id}`]) || saved?.rate_pence || s.rate.default);
  }
  const [picked, setPicked] = useState(initial);
  const [rates, setRates] = useState<Record<string, number>>(() => Object.fromEntries(SERVICES.map((s) => [s.id, initial.get(s.id) ?? s.rate.default])));

  function toggle(id: ServiceId, on: boolean) {
    const next = new Map(picked);
    if (on) next.set(id, rates[id]!);
    else next.delete(id);
    setPicked(next);
  }

  return (
    <fieldset className="flex flex-col gap-3" aria-describedby={error ? "services-error" : undefined}>
      <legend className="sr-only">Services you offer</legend>
      {SERVICES.map((s) => {
        const on = picked.has(s.id);
        const rate = rates[s.id]!;
        return (
          <div key={s.id} className={cn("flex flex-col gap-3 rounded border p-4 sm:flex-row sm:items-center sm:justify-between", on ? "border-text bg-surface" : "border-border bg-surface")}>
            <label className="flex min-w-0 cursor-pointer items-start gap-3">
              <input type="checkbox" name="services" value={s.id} checked={on} onChange={(e) => toggle(s.id, e.target.checked)} className="peer sr-only" />
              <span
                aria-hidden
                className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded border border-border-control bg-surface peer-checked:border-text peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus"
              >
                {on ? <Tick size={16} /> : null}
              </span>
              <span className="flex flex-col">
                <span className="font-bold">{s.name}</span>
                <span className="text-xs text-text-2">
                  Most pros charge {formatPence(s.rate.min)} to {formatPence(s.rate.max)} an hour; you set your own. {s.blurb}
                </span>
              </span>
            </label>
            {on ? (
              <div className="flex shrink-0 items-center gap-3 tnum">
                <label className="sr-only" htmlFor={`rate_${s.id}`}>
                  Your rate for {s.name.toLowerCase()}
                </label>
                <Select
                  id={`rate_${s.id}`}
                  name={`rate_${s.id}`}
                  value={String(rate)}
                  onChange={(e) => setRates({ ...rates, [s.id]: Number(e.target.value) })}
                  className="w-32"
                >
                  {rateOptions(s).map((p) => (
                    <option key={p} value={p}>
                      {formatPence(p)}
                    </option>
                  ))}
                </Select>
                <p className="w-40 text-xs text-text-2" aria-live="polite">
                  Households pay about{" "}
                  <strong className="text-text">
                    {formatPence(quoteFee({ ratePence: rate, hours: s.hours.default, frequency: s.defaultFrequency, market: { demand: 0, supply: 0 }, proRegulars: 1 }).pricePerHourPence)}
                  </strong>
                  . {formatPence(rate)} is yours.
                </p>
              </div>
            ) : null}
          </div>
        );
      })}
      {error ? (
        <p id="services-error" role="alert" className="text-xs font-bold text-danger">
          {error}
        </p>
      ) : null}
      <p className="text-xs text-muted">
        Fixture’s fee goes on top of your rate, worked out in public on the pricing page; it never comes out of what you charge. Your regulars stay yours: if a household leaves Fixture with you, nothing is owed.
      </p>
    </fieldset>
  );
}
