import { LinkButton } from "@/components/button";
import { Status } from "@/components/status";
import type { CardFormConfig } from "@/features/payments/card-field";
import { visitLabel } from "@/lib/visits";
import { CancelVisitButton } from "./cancel-visit-button";
import { AnswerMoveButtons, MoveVisitButton, ReportNoShowButton, SkipVisitButton, WithdrawMoveButton } from "./change-visit-buttons";
import { ConfirmHoldButton } from "./confirm-hold-button";
import { describeVisit, type Viewer } from "./describe";
import { moveOptionsFor } from "./moves";
import type { Visit } from "./queries";

/** One introduction's visits, or one pro's: each with where its money stands and what this side can do. */
export function VisitList({ visits, viewer, now, cardConfig }: { visits: Visit[]; viewer: Viewer; now: Date; cardConfig: CardFormConfig }) {
  return (
    <ul className="flex flex-col divide-y divide-border rounded border border-border">
      {visits.map((visit) => {
        const v = describeVisit(visit, viewer, now);
        const pro = visit.cleaner_name.split(" ")[0] ?? visit.cleaner_name;
        return (
          <li key={v.id} data-visit-id={v.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold">{v.when}</span>
                <Status kind={v.kind} />
                {v.change ? <Status kind={v.change} /> : null}
              </div>
              {v.cover ? <span className="text-xs text-text-2">{v.cover}</span> : null}
              {v.moveLine ? <p className="measure tnum text-text">{v.moveLine}</p> : null}
              <p className="measure tnum text-text-2">{v.line}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {v.confirmHold ? <ConfirmHoldButton visitId={v.id} config={cardConfig} /> : null}
              {v.findCover ? (
                <LinkButton href={`/admin/visits/${v.id}`} size="sm">
                  Find cover
                </LinkButton>
              ) : null}
              {v.answerMove ? <AnswerMoveButtons visitId={v.id} to={v.answerMove.to} /> : null}
              {v.withdrawMove ? <WithdrawMoveButton visitId={v.id} /> : null}
              {v.canMove ? (
                <MoveVisitButton
                  visitId={v.id}
                  when={v.when}
                  proName={pro}
                  proPhone={visit.cleaner_phone}
                  choices={moveOptionsFor(visit, now).map((o) => ({ startsAt: o.startsAt, label: visitLabel(o.startsAt, o.window) }))}
                />
              ) : null}
              {v.skip ? <SkipVisitButton visitId={v.id} when={v.when} consequence={v.skip.consequence} /> : null}
              {v.noShow ? <ReportNoShowButton visitId={v.id} when={v.when} consequence={v.noShow.consequence} /> : null}
              {v.cancel ? <CancelVisitButton visitId={v.id} when={v.when} label={v.cancel.label} consequence={v.cancel.consequence} confirmLabel={v.cancel.confirmLabel} /> : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
