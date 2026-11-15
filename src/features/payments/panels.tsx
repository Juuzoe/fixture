import { SubmitButton } from "@/components/button";
import { Status } from "@/components/status";
import { formatDate } from "@/lib/dates";
import { CardForm } from "./card-form";
import type { CardFormConfig } from "./card-field";
import { openPayoutsDashboard, startPayouts } from "./actions";
import { cardLabel, type ProPayouts, type SavedCard } from "./queries";

/** The household's card on Your details: what is saved, and a form to save or replace it. */
export function CardPanel({ card, config }: { card: SavedCard | null; config: CardFormConfig }) {
  return (
    <section id="card" className="flex flex-col gap-4 rounded border border-border bg-surface p-6" aria-labelledby="card-heading">
      <div className="flex flex-col gap-1">
        <h2 id="card-heading" className="text-xl">
          Payment card
        </h2>
        <p className="measure text-text-2">
          {card ? (
            <>
              <strong className="text-text">{cardLabel(card)}</strong>, saved {formatDate(card.savedAt)}.
            </>
          ) : (
            "No card saved yet. A visit is confirmed once its price is held on a card."
          )}
        </p>
        {/* What saving a card agrees to, said beside the button that agrees to it: the amount is each visit's own price, shown on the visit. */}
        <p className="measure text-xs text-muted">
          Each visit is held on your card up to six days before and charged after it. Skipping 24 hours or more ahead is free; closer than that, half the price goes to your pro.
        </p>
      </div>
      <CardForm config={config} replacing={Boolean(card)} />
    </section>
  );
}

const PAYOUTS_COPY: Record<ProPayouts["status"], { title: string; body: string; button: string | null }> = {
  none: {
    title: "Set up payouts before your first visit.",
    body: "Households' cards are charged after each visit and your share goes to your bank through Stripe, Fixture's payment provider. Stripe asks for your name, date of birth, address and bank details. Visits are only confirmed once you have done this.",
    button: "Set up payouts with Stripe",
  },
  onboarding: { title: "Stripe still needs a few details.", body: "Finish where you left off. Visits are only confirmed once Stripe can pay you.", button: "Continue with Stripe" },
  restricted: { title: "Stripe needs more from you before it can pay you.", body: "This is usually a document or a check on your bank details. Visits stay unconfirmed until it is done.", button: "Update your details with Stripe" },
  enabled: { title: "Stripe pays your share after each visit.", body: "Neither Fixture's fee nor Stripe's costs come out of your share.", button: null },
};

/** The pro's payouts on Your profile: Stripe Connect Express onboarding, and their Stripe dashboard once it is done. */
export function PayoutsPanel({ payouts, hasDashboard }: { payouts: ProPayouts; hasDashboard: boolean }) {
  const copy = PAYOUTS_COPY[payouts.status];
  return (
    <section id="payouts" className="flex flex-col gap-3 rounded border border-border bg-surface p-6" aria-labelledby="payouts-heading">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="payouts-heading" className="text-xl">
          Payouts
        </h2>
        <Status kind={payouts.status === "enabled" ? "payouts-on" : "payouts-off"} />
      </div>
      <p className="font-bold">{copy.title}</p>
      <p className="measure text-text-2">{copy.body}</p>
      <div className="flex flex-wrap gap-3">
        {copy.button ? (
          <form action={startPayouts}>
            <SubmitButton>{copy.button}</SubmitButton>
          </form>
        ) : null}
        {payouts.status === "enabled" && hasDashboard ? (
          <form action={openPayoutsDashboard}>
            <SubmitButton variant="secondary">See your payouts on Stripe</SubmitButton>
          </form>
        ) : null}
      </div>
    </section>
  );
}
