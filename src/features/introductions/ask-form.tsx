"use client";

import Link from "next/link";
import { useActionState, useRef, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/button";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { InlineError } from "@/components/feedback";
import { ChoiceTile, Field, Select, Textarea } from "@/components/field";
import { PriceSplit } from "@/components/price";
import { quoteFee, type MarketSignal } from "@/lib/pricing";
import { hoursOptions, serviceById, type ServiceId } from "@/lib/services";
import { frequencyChoice, hoursLabel, slotKey, slotLabel, type Frequency, type Slot } from "@/lib/slots";
import { useCardField, type CardFormConfig } from "@/features/payments/card-field";
import { askForIntroduction, type AskState } from "./actions";

/** The household picks the slot before anything else; windows the pro is not free for are marked, not hidden. */
export function AskForm({
  cleanerId,
  cleanerName,
  serviceId,
  ratePence,
  market,
  proRegulars,
  householdSlots,
  cleanerAvailability,
  defaultHours,
  defaultFrequency,
  savedCard,
  cardConfig,
}: {
  cleanerId: string;
  cleanerName: string;
  serviceId: ServiceId;
  ratePence: number;
  /** The fee's market and profile inputs, so the price updates as hours and rhythm change, exactly as the server will lock it. */
  market: MarketSignal;
  proRegulars: number;
  householdSlots: Slot[];
  cleanerAvailability: Slot[];
  defaultHours: number;
  defaultFrequency: Frequency;
  /** "Visa ending 4242" when the household already has a card; otherwise the card is saved with this request. */
  savedCard: string | null;
  cardConfig: CardFormConfig;
}) {
  const [state, action, pending] = useActionState<AskState, FormData>(askForIntroduction, {});
  const [cardError, setCardError] = useState<string | undefined>();
  const [preparing, startPreparing] = useTransition();
  const card = useCardField(cardConfig, cardError ?? state.fieldErrors?.card);
  const service = serviceById(serviceId);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(state.fieldErrors, formRef, state.error);
  const free = new Set(cleanerAvailability.map(slotKey));
  const options = householdSlots.map((s) => ({ s, key: slotKey(s), free: free.has(slotKey(s)) }));
  const firstFree = options.find((o) => o.free)?.key ?? "";
  const [hours, setHours] = useState<number>(Number(state.values?.hours) || defaultHours);
  const [frequency, setFrequency] = useState<Frequency>((state.values?.frequency as Frequency) || defaultFrequency);

  // Submitted by hand rather than through the form's action, so a request sent back with an error keeps what was
  // chosen: React's automatic reset would put the hours select back to its first option. With Stripe, the card is
  // confirmed in the browser first; the server then reads it back and sends the request.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const prepare = savedCard ? null : card.prepare;
    startPreparing(async () => {
      if (prepare) {
        const problem = await prepare(formData);
        setCardError(problem ?? undefined);
        if (problem) return;
      }
      action(formData);
    });
  }

  return (
    <form ref={formRef} action={action} onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="cleanerId" value={cleanerId} />
      <input type="hidden" name="service" value={service.id} />
      <p className="text-xs font-bold text-text-2">{service.name}</p>
      {state.error ? <InlineError what={state.error} /> : null}

      <fieldset className="flex flex-col gap-2">
        <legend className="font-bold">Which slot?</legend>
        <p className="text-xs text-muted">The windows you could do. Greyed ones are when {cleanerName} is not free.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((o) => (
            <ChoiceTile
              key={o.key}
              type="radio"
              name="slot"
              value={o.key}
              label={slotLabel(o.s)}
              detail={o.free ? "Free" : `${cleanerName} is not free then`}
              defaultChecked={(state.values?.slot ?? firstFree) === o.key}
              disabled={!o.free}
            />
          ))}
        </div>
        {state.fieldErrors?.slot ? <p role="alert" className="text-xs font-bold text-danger">{state.fieldErrors.slot}</p> : null}
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Hours per visit" error={state.fieldErrors?.hours}>
          {(a) => (
            <Select {...a} name="hours" value={String(hours)} onChange={(e) => setHours(Number(e.target.value))} className="w-40">
              {hoursOptions(service).map((h) => (
                <option key={h} value={h}>
                  {hoursLabel(h)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {service.frequencies.length > 1 ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="font-bold">How often</legend>
            <div className="grid grid-cols-2 gap-2">
              {service.frequencies.map((f) => (
                <ChoiceTile key={f} type="radio" name="frequency" value={f} label={frequencyChoice(f)} checked={frequency === f} onChange={() => setFrequency(f)} />
              ))}
            </div>
            {state.fieldErrors?.frequency ? <p role="alert" className="text-xs font-bold text-danger">{state.fieldErrors.frequency}</p> : null}
          </fieldset>
        ) : (
          <input type="hidden" name="frequency" value={service.frequencies[0]} />
        )}
      </div>

      <PriceSplit quote={quoteFee({ ratePence, hours, frequency, market, proRegulars })} frequency={frequency} who={cleanerName} />

      <Field
        label="A note for them"
        hint={
          <>
            Pets, parking, what matters most to you. They see this with the request.
            {/* A phone has no Ctrl key. */}
            <span className="[@media(hover:none)]:hidden"> Ctrl+Enter sends.</span>
          </>
        }
        optional
        error={state.fieldErrors?.note}
      >
        {(a) => (
          <Textarea
            {...a}
            name="note"
            maxLength={400}
            rows={3}
            defaultValue={state.values?.note ?? ""}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
            }}
          />
        )}
      </Field>

      {savedCard ? (
        <div className="flex flex-col gap-1">
          <p className="font-bold">Your card</p>
          <p className="text-text-2">
            {savedCard}. <Link href="/account#card">Change it on Your details</Link>.
          </p>
        </div>
      ) : (
        card.field
      )}

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" loading={pending || preparing}>
          Book with obligation to pay
        </Button>
        <span className="text-xs text-muted">
          {cleanerName} answers within two days. Each visit is held on your card up to six days before and charged after it; nothing is taken before the work is done.
          {frequency === "once" ? null : ` Visits repeat at this rhythm until you or ${cleanerName} end the introduction, which you can do on its page at any time.`}
        </span>
      </div>
    </form>
  );
}
