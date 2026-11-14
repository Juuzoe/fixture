import { getCleanerProfile } from "@/features/cleaners/queries";
import { getProPayouts } from "@/features/payments/queries";
import { photoUrl } from "@/lib/photos";
import { londonDate } from "@/lib/visits";
import type { SessionUser } from "@/server/auth/session";
import { AccountMenuClient, type AccountLink } from "./account-menu-client";

const STATUS = { pending: "Being vetted", approved: "Approved, visible to households", paused: "Paused", rejected: "Not approved" } as const;

/** What each kind of account reaches from its name: its own details first, then help and the public site. */
export function AccountMenu({ user }: { user: SessionUser }) {
  if (user.role === "admin") {
    return (
      <AccountMenuClient
        name={user.name}
        email={user.email}
        status="Admin"
        groups={[
          [
            { href: "/admin", label: "Admin", hint: "Content, audience and the vetting queue" },
            { href: "/admin/pros", label: "Pros to vet" },
          ],
          [{ href: "/", label: "Fixture’s main site" }],
        ]}
      />
    );
  }

  if (user.role === "household") {
    const links: AccountLink[][] = [
      [
        { href: "/account", label: "Your details", hint: "Postcode, windows and what your pro sees" },
        { href: "/account#card", label: "Payment card" },
        { href: "/introductions", label: "Your introductions" },
      ],
      [
        { href: "/", label: "Fixture’s main site" },
        { href: "/pricing", label: "Prices" },
        { href: "/blog", label: "Guides" },
      ],
    ];
    return <AccountMenuClient name={user.name} email={user.email} groups={links} />;
  }

  const profile = getCleanerProfile(user.id);
  const approved = profile?.status === "approved";
  const payouts = getProPayouts(user.id);
  const away = profile?.away_until && profile.away_until >= londonDate(new Date()) ? profile.away_until : null;
  const own: AccountLink[] = [
    { href: "/account", label: "Your profile", hint: "Services, rates, districts and hours" },
    { href: "/account#photo", label: profile?.photo_version ? "Change your photo" : "Add your photo" },
  ];
  if (approved) {
    own.push({ href: `/pros/${user.id}`, label: "See your profile as households do" });
    own.push({ href: "/account#break", label: away ? "Your break" : "Take a break", hint: away ? "No new requests until it ends" : "Stop new requests for a while" });
  }
  if (approved || payouts.status !== "none") own.push({ href: "/account#payouts", label: "Payouts" });
  own.push({ href: "/account#invite", label: "Invite a pro you trust" });
  return (
    <AccountMenuClient
      name={user.name}
      email={user.email}
      status={profile ? (away ? "On a break" : STATUS[profile.status]) : undefined}
      photo={photoUrl(user.id, profile?.photo_version)}
      groups={[
        own,
        [
          { href: "/for-pros", label: "How Fixture works for pros" },
          { href: "/", label: "Fixture’s main site" },
        ],
      ]}
    />
  );
}
