"use client";

import type { Stripe, StripeElements } from "@stripe/stripe-js";
// The pure entry loads Stripe.js only when a card form asks for it, never on the test double.
import { loadStripe } from "@stripe/stripe-js/pure";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChoiceTile } from "@/components/field";
import { Skeleton } from "@/components/skeleton";
import { prepareCardSetup } from "./actions";
import { TEST_CARDS } from "./test-cards";

export type CardFormConfig = { mode: "stripe"; publishableKey: string } | { mode: "test-double" };

export type CardField = {
  field: ReactNode;
  /**
   * Stripe only, run before the form's action: confirms a SetupIntent in the browser (with 3D Secure if the bank asks)
   * and puts its id on the form data. Returns the problem to show, or null. Null on the double, which needs nothing.
   */
  prepare: ((formData: FormData) => Promise<string | null>) | null;
};

/**
 * The household's card, inside another form. With Stripe the card details go straight to Stripe's Payment Element and
 * never touch Fixture. On the test double it is a pick of Stripe's test cards, each with the behaviour Stripe gives it.
 */
export function useCardField(config: CardFormConfig, error?: string): CardField {
  const mount = useRef<HTMLDivElement>(null);
  const stripe = useRef<Stripe | null>(null);
  const elements = useRef<StripeElements | null>(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  // A SetupIntent already confirmed: when the form comes back for another fix, the card is not confirmed twice.
  const confirmed = useRef<string | null>(null);
  const publishableKey = config.mode === "stripe" ? config.publishableKey : null;

  useEffect(() => {
    if (!publishableKey || !mount.current) return;
    let cancelled = false;
    loadStripe(publishableKey)
      .then((s) => {
        if (cancelled || !s || !mount.current) return;
        stripe.current = s;
        elements.current = s.elements({ mode: "setup", currency: "gbp", allowedPaymentMethodTypes: ["card"], appearance: { theme: "stripe", variables: { borderRadius: "8px", fontSizeBase: "16px" } } });
        const payment = elements.current.create("payment", { layout: "tabs" });
        payment.on("ready", () => setReady(true));
        payment.mount(mount.current);
      })
      .catch(() => setLoadError("The card form could not load from Stripe. Check the connection and reload the page."));
    return () => {
      cancelled = true;
      elements.current?.getElement("payment")?.destroy();
    };
  }, [publishableKey]);

  if (config.mode === "test-double") {
    return {
      prepare: null,
      field: (
        <fieldset className="flex flex-col gap-2">
          <legend className="font-bold">Your card</legend>
          <p className="text-xs text-muted">Test mode, offline: no card is charged. Pick one of Stripe&apos;s test cards; each behaves as it would at Stripe.</p>
          <div className="grid gap-2">
            {TEST_CARDS.map((c) => (
              <ChoiceTile key={c.key} type="radio" name="testCard" value={c.key} label={<span className="font-mono">{c.number}</span>} detail={c.says} defaultChecked={c.key === "visa"} />
            ))}
          </div>
          {error ? (
            <p role="alert" className="text-xs font-bold text-danger">
              {error}
            </p>
          ) : null}
        </fieldset>
      ),
    };
  }

  return {
    prepare: async (formData) => {
      if (confirmed.current) {
        formData.set("setupIntentId", confirmed.current);
        return null;
      }
      if (!stripe.current || !elements.current) return loadError ?? "The card form is still loading.";
      const submitted = await elements.current.submit();
      if (submitted.error) return submitted.error.message ?? "Check the card details.";
      const setup = await prepareCardSetup();
      if ("error" in setup) return setup.error;
      const result = await stripe.current.confirmSetup({
        elements: elements.current,
        clientSecret: setup.clientSecret,
        redirect: "if_required",
        confirmParams: { return_url: window.location.href },
      });
      if (result.error) return result.error.message ?? "The card was not saved.";
      confirmed.current = result.setupIntent.id;
      formData.set("setupIntentId", result.setupIntent.id);
      return null;
    },
    field: (
      <div className="flex flex-col gap-2">
        <p className="font-bold">Your card</p>
        <p className="text-xs text-muted">
          {publishableKey?.startsWith("pk_test_") ? "Stripe test mode: use 4242 4242 4242 4242, any future date and any three digits. " : ""}
          Your card details go to Stripe, never to Fixture.
        </p>
        {!ready && !loadError ? <Skeleton shape="form" rows={2} /> : null}
        <div ref={mount} />
        {loadError || error ? (
          <p role="alert" className="text-xs font-bold text-danger">
            {loadError ?? error}
          </p>
        ) : null}
      </div>
    ),
  };
}
