"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/button";

/**
 * A pro's own link to the page for pros. Visits that come through it are counted as "pro-invite" (with analytics
 * allowed), so the admin can see how many pros come from other pros.
 */
export function InviteCard({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  // Only known in the browser: the server renders without the Share button, and the browser adds it.
  const canShare = useSyncExternalStore(
    () => () => {},
    () => "share" in navigator,
    () => false,
  );
  return (
    <section id="invite" aria-labelledby="invite-heading" className="flex scroll-mt-24 flex-col gap-4 rounded border border-border p-6">
      <div className="flex flex-col gap-1">
        <h2 id="invite-heading" className="text-xl">
          Invite a pro you trust
        </h2>
        <p className="measure text-text-2">Know someone careful and reliable? Send them your link. We vet them in person like we vetted you, and more pros near you means cover when you are away.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <code className="max-w-full truncate rounded border border-border bg-surface-2 px-3 py-2 text-xs">{link}</code>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "Copied" : "Copy link"}
        </Button>
        {canShare ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => navigator.share({ title: "Join Fixture as a pro", url: link }).catch(() => {})}>
            Share
          </Button>
        ) : null}
      </div>
      <p role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </p>
    </section>
  );
}
