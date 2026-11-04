import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/button";
import { IconLogout } from "@/components/icons";
import { Skeleton } from "@/components/skeleton";
import { OfflineBanner } from "@/components/offline-banner";
import { Logo } from "@/components/logo";
import { signOut } from "@/features/auth/actions";
import { NavLinks, type NavItem } from "@/features/auth/app-nav";
import { currentUser } from "@/server/auth/session";

const NAV: Record<"household" | "cleaner" | "admin", NavItem[]> = {
  household: [
    { href: "/home", label: "Home" },
    { href: "/find", label: "Find a pro" },
    { href: "/introductions", label: "Introductions" },
    { href: "/account", label: "Your home" },
  ],
  cleaner: [
    { href: "/home", label: "Home" },
    { href: "/introductions", label: "Requests" },
    { href: "/account", label: "Your profile" },
  ],
  admin: [
    { href: "/admin", label: "Board" },
    { href: "/admin/dashboard", label: "Dashboard" },
    { href: "/admin/pros", label: "Pros" },
    { href: "/admin/clients", label: "Households" },
    { href: "/admin/introductions", label: "Introductions" },
    { href: "/admin/blog", label: "Blog" },
    { href: "/admin/emails", label: "Emails" },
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
      <header className="gutter sticky top-0 z-sticky border-b border-border bg-bg/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Logo href={!user ? "/" : user.role === "admin" ? "/admin" : "/home"} capHeight={20} />
            {user ? <NavLinks items={NAV[user.role]} className="hidden md:flex" /> : null}
          </div>
          {user ? (
            <div className="flex items-center gap-3">
              <span className="hidden text-text-2 sm:inline">{user.name}</span>
              <form action={signOut}>
                <Button type="submit" variant="ghost" size="sm" icon={<IconLogout size={16} />}>
                  Sign out
                </Button>
              </form>
            </div>
          ) : (
            <Link href="/sign-in">Sign in</Link>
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
      <header className="gutter sticky top-0 z-sticky border-b border-border bg-bg/95">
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
