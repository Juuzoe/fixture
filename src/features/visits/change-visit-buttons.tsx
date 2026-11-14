"use client";

import { useActionState, useState } from "react";
import { Button, SubmitButton } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { InlineError } from "@/components/feedback";
import { ChoiceTile, Field, Textarea } from "@/components/field";
import { VISIT_RULES } from "@/lib/visits";
import { answerMoveAction, askMoveAction, clearNoShowAction, reportNoShowAction, skipVisitAction, withdrawMoveAction, type VisitActionState } from "./actions";
import { MOVE_NOTE_MAX, NO_SHOW_NOTE_MAX } from "./schema";

/** Skipping one visit costs nothing with a day's notice. The confirm says what happens to the hold and to the rest. */
export function SkipVisitButton({ visitId, when, consequence }: { visitId: string; when: string; consequence: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<VisitActionState, FormData>(skipVisitAction, {});
  return (
    <>
      <Button variant="outline" size="sm" className="max-md:min-h-11" aria-label={`Skip this visit, ${when}`} onClick={() => setOpen(true)}>
        Skip this visit
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Skip ${when}?`}>
        <p className="text-text-2">{consequence}</p>
        {state.error ? <InlineError what="The visit was not skipped." why={state.error} /> : null}
        <form action={action} className="flex flex-wrap gap-3">
          <input type="hidden" name="visitId" value={visitId} />
          <Button type="submit" loading={pending}>
            Skip this visit
          </Button>
          <Button variant="secondary" onClick={() => setOpen(false)} autoFocus>
            Keep it
          </Button>
        </form>
      </Dialog>
    </>
  );
}

export type MoveChoice = { startsAt: string; label: string };

/** Asking to move one visit: the windows its pro is free that week, and a line to them. Nothing moves until they say yes. */
export function MoveVisitButton({ visitId, when, proName, proPhone, choices }: { visitId: string; when: string; proName: string; proPhone: string; choices: MoveChoice[] }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<VisitActionState, FormData>(askMoveAction, {});
  return (
    <>
      <Button variant="outline" size="sm" className="max-md:min-h-11" aria-label={`Move, ${when}`} onClick={() => setOpen(true)}>
        Move
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Move ${when}?`}>
        {choices.length ? (
          <form action={action} className="flex flex-col gap-4" noValidate>
            <input type="hidden" name="visitId" value={visitId} />
            <p className="text-text-2">
              The price stays the same. {proName} says yes or no, and until they say yes the visit stays where it is.
            </p>
            {state.error ? <InlineError what="The request was not sent." why={state.error} /> : null}
            <fieldset className="flex flex-col gap-2">
              <legend className="font-bold">Which window?</legend>
              <p className="text-xs text-muted">The windows that week {proName} lists as free, with nothing else in them.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {choices.map((c, i) => (
                  <ChoiceTile key={c.startsAt} type="radio" name="to" value={c.startsAt} label={c.label} defaultChecked={i === 0} />
                ))}
              </div>
            </fieldset>
            <Field label={`A line to ${proName}`} optional>
              {(a) => <Textarea {...a} name="note" maxLength={MOVE_NOTE_MAX} rows={2} />}
            </Field>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" loading={pending}>
                Ask {proName} to move it
              </Button>
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Keep it
              </Button>
            </div>
          </form>
        ) : (
          <>
            <p className="text-text-2">
              {proName} has no other free window that week with a day&apos;s notice. Skip this visit instead, at no cost, or ring them{proPhone ? `: ${proPhone}` : ""}.
            </p>
            <div>
              <Button variant="secondary" onClick={() => setOpen(false)} autoFocus>
                Close
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </>
  );
}

/**
 * The household takes back a move its pro has not answered yet. Asked first: a visit can be asked to move only a few
 * times, the one taken back counts, and the pro is emailed about it.
 */
export function WithdrawMoveButton({ visitId, when, proName }: { visitId: string; when: string; proName: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<VisitActionState, FormData>(withdrawMoveAction, {});
  return (
    <>
      <Button variant="outline" size="sm" aria-label={`Take back the request, ${when}`} onClick={() => setOpen(true)}>
        Take back the request
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Take back the request to move ${when}?`}>
        <p className="text-text-2">
          The visit stays where it is, and {proName} is told. You can ask to move a visit {VISIT_RULES.maxMoveRequests} times in all, and this request was one of them.
        </p>
        {state.error ? <InlineError what="The request was not taken back." why={state.error} /> : null}
        <form action={action} className="flex flex-wrap gap-3">
          <input type="hidden" name="visitId" value={visitId} />
          <Button type="submit" loading={pending}>
            Take it back
          </Button>
          <Button variant="secondary" onClick={() => setOpen(false)} autoFocus>
            Leave it with {proName}
          </Button>
        </form>
      </Dialog>
    </>
  );
}

/**
 * The admin marks a reported no-show as dealt with. Asked first: it takes the visit off the board and nothing puts it
 * back, so a press by mistake would lose a report nobody has acted on.
 */
export function ClearNoShowButton({ visitId, charged }: { visitId: string; charged: string | null }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Mark as dealt with
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Mark this report as dealt with?">
        <p className="text-text-2">
          It comes off the board and nothing here puts it back. The report stays on the visit.{charged ? ` Refund ${charged} in Stripe first: nothing is refunded from here.` : ""}
        </p>
        <form action={clearNoShowAction} className="flex flex-wrap gap-3">
          <input type="hidden" name="visitId" value={visitId} />
          <SubmitButton>Take it off the board</SubmitButton>
          <Button variant="secondary" onClick={() => setOpen(false)} autoFocus>
            Not yet
          </Button>
        </form>
      </Dialog>
    </>
  );
}

/** The pro's yes or no to a move. The row above says where to, by when, and that the pay is the same. */
export function AnswerMoveButtons({ visitId, moveId, to }: { visitId: string; moveId: string; to: string }) {
  const [state, action, pending] = useActionState<VisitActionState, FormData>(answerMoveAction, {});
  return (
    <form action={action} className="flex flex-col items-start gap-1">
      <input type="hidden" name="visitId" value={visitId} />
      {/* The request these buttons were drawn for: a yes must not land on one the household asked for afterwards. */}
      <input type="hidden" name="moveId" value={moveId} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="decision" value="accept" size="sm" className="max-md:min-h-11" loading={pending} aria-label={`Accept the move to ${to}`}>
          Accept the move
        </Button>
        <Button type="submit" name="decision" value="decline" size="sm" variant="secondary" className="max-md:min-h-11" loading={pending} aria-label={`Decline the move to ${to}`}>
          Decline
        </Button>
      </div>
      {state.error ? (
        <p role="alert" className="text-xs font-bold text-danger">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

/** Saying nobody came. The confirm says what happens to the money before it is pressed, and takes a line on what happened. */
export function ReportNoShowButton({ visitId, when, consequence }: { visitId: string; when: string; consequence: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<VisitActionState, FormData>(reportNoShowAction, {});
  return (
    <>
      <Button variant="outline" size="sm" className="max-md:min-h-11" aria-label={`Nobody came, ${when}`} onClick={() => setOpen(true)}>
        Nobody came
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Nobody came on ${when}?`}>
        <form action={action} className="flex flex-col gap-4" noValidate>
          <input type="hidden" name="visitId" value={visitId} />
          <p className="text-text-2">{consequence}</p>
          {state.error ? <InlineError what="The report was not sent." why={state.error} /> : null}
          <Field label="What happened" hint="For Fixture and your pro: how long you waited, whether they rang." optional>
            {(a) => <Textarea {...a} name="note" maxLength={NO_SHOW_NOTE_MAX} rows={3} />}
          </Field>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="danger" loading={pending}>
              Report that nobody came
            </Button>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Go back
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
