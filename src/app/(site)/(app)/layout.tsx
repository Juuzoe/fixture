import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/skeleton";
import { OfflineBanner } from "@/components/offline-banner";
import { Logo } from "@/components/logo";
import { AccountMenu } from "@/features/auth/account-menu";
import { NavLinks, type NavItem } from "@/features/auth/app-nav";
import { currentUser } from "@/server/auth/session";

/** Nothing in the signed-in area, Find a pro or a profile is for a search engine, whether or not the site is open to them. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

const NAV: Record<"household" | "cleaner" | "admin", NavItem[]> = {
  household: [
    { href: "/home", label: "Home" },
    { href: "/find", label: "Find a pro" },
    { href: "/introductions", label: "Introductions" },
    { href: "/account", label: "Your details" },
  ],
  cleaner: [
    { href: "/home", label: "Home" },
    { href: "/introductions", label: "Requests" },
  ],
  admin: [
    { href: "/admin", label: "Admin home" },
    { href: "/admin/board", label: "Board" },
    { href: "/admin/dashboard", label: "Numbers" },
    { href: "/admin/pros", label: "Pros" },
    { href: "/admin/clients", label: "Households" },
    { href: "/admin/introductions", label: "Introductions" },
    { href: "/admin/emails", label: "Emails" },
    { href: "/admin/health", label: "Site health" },
  ],
};

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

/**
 * Reads the session once. Signed-out visitors still get the frame: Find a pro and the profiles are open to them, and
 * every other page sends them to sign in with its own return path.
 */
async function Shell({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <>
      <header className="gutter sticky top-0 z-sticky border-b border-border bg-bg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            {/* The logo is the way back to the main site, for every account: its own pages are in the nav and the name menu. */}
            <Logo href="/" capHeight={20} />
            {user ? <NavLinks items={NAV[user.role]} className="hidden md:flex" /> : null}
          </div>
          {user ? (
            <AccountMenu user={user} />
          ) : (
            <Link href="/sign-in" className="inline-flex min-h-11 items-center px-2 no-underline hover:underline">
              Sign in
            </Link>
          )}
        </div>
        {user ? (
          <div className="mx-auto max-w-6xl overflow-x-auto md:hidden">
            <NavLinks items={NAV[user.role]} />
          </div>
        ) : null}
      </header>
      <OfflineBanner />
      <main id="main" className="gutter mx-auto w-full max-w-6xl flex-1 py-8">
        {children}
      </main>
    </>
  );
}

function ShellFallback() {
  return (
    <>
      <header className="gutter sticky top-0 z-sticky border-b border-border bg-bg">
        <div className="mx-auto flex h-16 max-w-6xl items-center">
          <Logo capHeight={20} />
        </div>
      </header>
      <main id="main" className="gutter mx-auto w-full max-w-6xl flex-1 py-8">
        <Skeleton shape="shell" />
      </main>
    </>
  );
}
