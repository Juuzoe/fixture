import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@/components/button";
import { Forbidden, Notice } from "@/components/feedback";
import { finishTestOnboarding } from "@/features/payments/actions";
import { getProPayouts } from "@/features/payments/queries";
import { requireUser } from "@/server/auth/session";
import { paymentsMode } from "@/server/payments";

export const metadata: Metadata = { title: "Payouts, test onboarding" };

/**
 * Where Stripe's hosted onboarding would be, when payments run on the offline test double. It exists only then:
 * with a Stripe key set, the pro goes to Stripe itself.
 */
export default async function TestOnboardingPage({ searchParams }: PageProps<"/account/payouts/test-onboarding">) {
  const user = await requireUser("/account");
  if (user.role !== "cleaner") return <Forbidden requiredRole="cleaner" />;
  if (paymentsMode() !== "test-double") notFound();
  const { account } = await searchParams;
  const payouts = getProPayouts(user.id);
  if (!payouts.accountId || payouts.accountId !== account) notFound();

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-xs tracking-label text-text-2">Payouts</p>
        <h1 className="text-3xl">Stripe onboarding, test stand-in</h1>
      </header>
      <Notice tone="info" title="Payments are in offline test mode.">
        With a Stripe test key set, this step is Stripe&apos;s own form, where a pro gives their name, date of birth, address and bank details. Here nothing is collected and no money moves.
      </Notice>
      <p className="font-mono text-xs text-text-2">{payouts.accountId}</p>
      <form action={finishTestOnboarding} className="flex flex-wrap gap-3">
        <input type="hidden" name="account" value={payouts.accountId} />
        <Button type="submit" name="finish" value="1">
          Finish onboarding
        </Button>
        <Button type="submit" name="finish" value="0" variant="secondary">
          Leave without finishing
        </Button>
      </form>
    </div>
  );
}
