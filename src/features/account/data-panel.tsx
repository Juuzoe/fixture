"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { IconDownload } from "@/components/icons";
import { requestAccountDeletion, type DeletionState } from "./actions";

/** Your data: take a copy, or ask for the account to go. Both rights are in the privacy notice; here they are buttons. */
export function DataPanel() {
  const [state, action, pending] = useActionState<DeletionState, FormData>(requestAccountDeletion, {});
  const [asking, setAsking] = useState(false);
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
        <div>
          <Button variant="outline" onClick={() => setAsking(true)}>
            Ask us to delete your account
          </Button>
        </div>
        {/* One press used to send the request. It is not small, so it asks once more and says how to take it back. */}
        <Dialog open={asking} onClose={() => setAsking(false)} title="Ask us to delete your account?">
          {state.done || state.error ? (
            <>
              {/* The answer, where the request was made. The same line stays on the page once this is closed. */}
              <p role={state.error ? "alert" : "status"} className={state.error ? "font-bold text-danger" : "font-bold text-ok"}>
                {state.error ?? state.done}
              </p>
              <div>
                <Button variant="secondary" onClick={() => setAsking(false)} autoFocus>
                  Close
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-text-2">
                We are told now, and you get an email saying so. The account is deleted within a month, by a person, once any visit still booked has been cancelled or paid. To change your mind before then, reply to that email.
              </p>
              <form action={action} className="flex flex-wrap gap-3">
                <Button type="submit" variant="danger" loading={pending}>
                  Send the request
                </Button>
                <Button variant="secondary" onClick={() => setAsking(false)} autoFocus>
                  Keep my account
                </Button>
              </form>
            </>
          )}
        </Dialog>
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
