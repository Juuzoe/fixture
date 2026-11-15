import { redirect } from "next/navigation";
import { onboardingUrl, payoutsLinkAllowed } from "@/features/payments/service";
import { currentUser } from "@/server/auth/session";

/** Stripe sends a pro here when an onboarding link has expired or was used already: make a fresh one. */
export async function GET() {
  const user = await currentUser();
  if (!user || user.role !== "cleaner") redirect("/sign-in?next=%2Faccount");
  if (!payoutsLinkAllowed(user.id)) redirect("/account?payouts=wait");
  redirect(await onboardingUrl(user));
}
