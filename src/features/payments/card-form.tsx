"use client";

import { useActionState, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/button";
import { InlineError } from "@/components/feedback";
import { saveCardOnAccount, type CardState } from "./actions";
import { useCardField, type CardFormConfig } from "./card-field";

/** Saves a card, or replaces the saved one, from Your details. Visits the old card could not hold are tried again. */
export function CardForm({ config, replacing }: { config: CardFormConfig; replacing: boolean }) {
  const [state, action, pending] = useActionState<CardState, FormData>(saveCardOnAccount, {});
  const [cardError, setCardError] = useState<string | undefined>();
  const [preparing, startPreparing] = useTransition();
  const card = useCardField(config, cardError);

  // Submitted by hand, so a card sent back with an error stays picked; with Stripe, confirmed in the browser first.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const prepare = card.prepare;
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
    <form action={action} onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      {state.error ? <InlineError what="The card was not saved." why={state.error} /> : null}
      {card.field}
      <div>
        <Button type="submit" loading={pending || preparing}>
          {replacing ? "Use this card instead" : "Save card"}
        </Button>
      </div>
    </form>
  );
}
