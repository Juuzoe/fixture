"use client";

import { loadStripe } from "@stripe/stripe-js/pure";
import { useActionState, useRef, useState, useTransition } from "react";
import { Button } from "@/components/button";
import type { CardFormConfig } from "@/features/payments/card-field";
import { confirmHoldAction, holdConfirmation, type VisitActionState } from "./actions";

/**
 * A hold the household's bank stopped until they confirm it. With Stripe, the bank's check opens on the page
 * (3D Secure); the server then reads the hold back. On the test double, the server plays the bank.
 */
export function ConfirmHoldButton({ visitId, config }: { visitId: string; config: CardFormConfig }) {
  const [state, action, pending] = useActionState<VisitActionState, FormData>(confirmHoldAction, {});
  const [problem, setProblem] = useState<string | null>(null);
  const [checking, startChecking] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  function confirmWithBank() {
    if (config.mode !== "stripe") return form.current?.requestSubmit();
    startChecking(async () => {
      const hold = await holdConfirmation(visitId);
      if ("error" in hold) return setProblem(hold.error);
      const stripe = await loadStripe(config.publishableKey);
      if (!stripe) return setProblem("Stripe did not load. Check the connection and try again.");
      const result = await stripe.confirmCardPayment(hold.clientSecret, { payment_method: hold.paymentMethodId });
      if (result.error) return setProblem(result.error.message ?? "The bank did not confirm the hold.");
      setProblem(null);
      form.current?.requestSubmit();
    });
  }

  return (
    <form ref={form} action={action} className="flex flex-col items-start gap-1">
      <input type="hidden" name="visitId" value={visitId} />
      <Button size="sm" onClick={confirmWithBank} loading={pending || checking}>
        Confirm with your bank
      </Button>
      {problem || state.error ? (
        <p role="alert" className="text-xs font-bold text-danger">
          {problem ?? state.error}
        </p>
      ) : null}
    </form>
  );
}
