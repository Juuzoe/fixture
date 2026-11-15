import Link from "next/link";
import { LinkButton } from "@/components/button";
import { currentUser } from "@/server/auth/session";
import { AccountMenu } from "./account-menu";

const HOME = { household: { href: "/home", label: "Your home" }, cleaner: { href: "/home", label: "Your week" }, admin: { href: "/admin", label: "Admin" } } as const;

/** The public header's right-hand end: sign in and sign up, or, for an account, the way back in and the name menu. */
export async function HeaderAccount() {
  const user = await currentUser();
  if (!user) return <SignedOutButtons />;
  return (
    <div className="flex items-center gap-2">
      {/* max-md:hidden, not "hidden md:inline-flex": the button's own inline-flex wins over a plain hidden, and on a
          phone the header then ran 37px wider than the screen. */}
      <LinkButton href={HOME[user.role].href} variant="outline" className="max-md:hidden">
        {HOME[user.role].label}
      </LinkButton>
      <AccountMenu user={user} />
    </div>
  );
}

/** Also the header's first paint: a prerendered page cannot know who is signed in until the request. */
export function SignedOutButtons() {
  return (
    <div className="hidden items-center gap-2 md:flex">
      <LinkButton href="/sign-in" variant="outline">
        Sign in
      </LinkButton>
      <LinkButton href="/sign-up?role=household">Sign up</LinkButton>
    </div>
  );
}

/** The phone menu's last lines: only for someone signed out, since an account has its name menu beside it. */
export async function MobileAuthLinks() {
  const user = await currentUser();
  if (user) return null;
  return <MobileSignedOutLinks />;
}

export function MobileSignedOutLinks() {
  return (
    <>
      <Link href="/sign-in" className="flex min-h-11 items-center rounded px-3 py-2 text-text no-underline hover:bg-surface-2">
        Sign in
      </Link>
      {/* shrink-0: the menu scrolls on a short phone, and a button with a fixed height was squeezed instead. */}
      <LinkButton href="/sign-up?role=household" size="sm" className="mt-1 shrink-0">
        Sign up
      </LinkButton>
    </>
  );
}
