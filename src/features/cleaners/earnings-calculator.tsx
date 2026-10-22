"use client";

import { useId, useState } from "react";
import { Select } from "@/components/field";
import { formatPence } from "@/lib/money";
import { quoteFee } from "@/lib/pricing";
import { rateOptions, SERVICES, serviceById, type ServiceId } from "@/lib/services";

const HOURS_A_WEEK = [5, 10, 15, 20, 25, 30, 35, 40];

/** Your own numbers in, what you keep out. Nothing here is a promise of work; it is arithmetic on your rate. */
export function EarningsCalculator() {
  const [serviceId, setServiceId] = useState<ServiceId>("cleaning");
  const service = serviceById(serviceId);
  const [rate, setRate] = useState(service.rate.default);
  const [hours, setHours] = useState(15);
  const ids = { service: useId(), rate: useId(), hours: useId() };
  const weekly = rate * hours;

  return (
    <div className="flex flex-col gap-5 rounded bg-surface p-6 text-text">
      <h2 className="text-xl">What you would keep</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={ids.service} className="text-xs font-bold">
            Service
          </label>
          <Select
            id={ids.service}
            value={serviceId}
            onChange={(e) => {
              const next = serviceById(e.target.value as ServiceId);
              setServiceId(next.id);
              setRate(next.rate.default);
            }}
          >
            {SERVICES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.short}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={ids.rate} className="text-xs font-bold">
            Your rate an hour
          </label>
          <Select id={ids.rate} value={String(rate)} onChange={(e) => setRate(Number(e.target.value))}>
            {rateOptions(service).map((p) => (
              <option key={p} value={p}>
                {formatPence(p)}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={ids.hours} className="text-xs font-bold">
            Hours a week
          </label>
          <Select id={ids.hours} value={String(hours)} onChange={(e) => setHours(Number(e.target.value))}>
            {HOURS_A_WEEK.map((h) => (
              <option key={h} value={h}>
                {h} hours
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div className="rounded bg-accent-tint p-4 tnum" aria-live="polite">
        <p className="text-3xl font-bold leading-tight text-accent-ink">{formatPence(weekly)} a week</p>
        <p className="text-text-2">
          About {formatPence(weekly * 48)} over 48 working weeks, before your own tax and costs. Households typically pay about {formatPence(quoteFee({ ratePence: rate, hours: service.hours.default, frequency: service.defaultFrequency, market: { demand: 0, supply: 0 }, proRegulars: 1 }).pricePerHourPence)} an hour: Fixture’s fee goes on top and never comes out of your rate.
        </p>
      </div>
      <p className="text-xs text-muted">Your rate, your hours. We cannot promise how much work comes in a given district; the calculator only does the arithmetic.</p>
    </div>
  );
}
