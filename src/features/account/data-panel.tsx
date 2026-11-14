"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { IconDownload } from "@/components/icons";
import { requestAccountDeletion, type DeletionState } from "./actions";

/** Your data: take a copy, or ask for the account to go. Both rights are in the privacy notice; here they are buttons. */
export function DataPanel() {
  const [state, action, pending] = useActionState<DeletionState, FormData>(requestAccountDeletion, {});
  return (
    <section id="your-data" aria-labelledby="your-data-heading" className="flex scroll-mt-24 flex-col gap-4 rounded border border-border p-6">
      <div className="flex flex-col gap-1">
        <h2 id="your-data-heading" className="text-xl">
          Your data
        </h2>
        <p className="measure text-text-2">
          Download everything we hold about your account as one file: your details, every request and visit, any review you wrote, and a list of the emails we sent you. It opens in any text editor.
        </p>
      </div>
      <div>
        {/* A plain link with download: the file comes from a GET that changes nothing. */}
        <a
          href="/api/account/export"
          download
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-3 px-6 font-bold text-text no-underline transition-colors dur-fast hover:bg-border hover:no-underline"
        >
          <IconDownload size={18} aria-hidden />
          Download your data
        </a>
      </div>
      <div className="flex flex-col gap-3 border-t border-border pt-4">
        <p className="measure text-text-2">
          To close the account, ask here. We delete it within a month, once any visit still booked has been cancelled or paid. The record of visits already paid for is kept for six years, as tax law requires.
        </p>
        <form action={action}>
          <Button type="submit" variant="outline" loading={pending}>
            Ask us to delete your account
          </Button>
        </form>
        {state.error ? (
          <p role="alert" className="text-xs font-bold text-danger">
            {state.error}
          </p>
        ) : null}
        {state.done ? (
          <p role="status" className="text-xs font-bold text-ok">
            {state.done}
          </p>
        ) : null}
      </div>
    </section>
  );
}
