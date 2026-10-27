import { redirect } from "next/navigation";
import { syncPayouts } from "@/features/payments/service";
import { currentUser } from "@/server/auth/session";

/** Where Stripe's onboarding sends a pro back to: read their account from Stripe, then show them where it stands. */
export async function GET() {
  const user = await currentUser();
  if (!user || user.role !== "cleaner") redirect("/sign-in?next=%2Faccount");
  await syncPayouts(user.id);
  redirect("/account?payouts=returned");
}
