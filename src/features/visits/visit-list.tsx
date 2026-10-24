import { LinkButton } from "@/components/button";
import { Status } from "@/components/status";
import type { CardFormConfig } from "@/features/payments/card-field";
import { CancelVisitButton } from "./cancel-visit-button";
import { ConfirmHoldButton } from "./confirm-hold-button";
import { describeVisit, type Viewer } from "./describe";
import type { Visit } from "./queries";

/** One introduction's visits, or one pro's: each with where its money stands and what this side can do. */
export function VisitList({ visits, viewer, now, cardConfig }: { visits: Visit[]; viewer: Viewer; now: Date; cardConfig: CardFormConfig }) {
  return (
    <ul className="flex flex-col divide-y divide-border rounded border border-border">
      {visits.map((visit) => {
        const v = describeVisit(visit, viewer, now);
        return (
          <li key={v.id} data-visit-id={v.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold">{v.when}</span>
                <Status kind={v.kind} />
              </div>
              {v.cover ? <span className="text-xs text-text-2">{v.cover}</span> : null}
              <p className="measure tnum text-text-2">{v.line}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {v.confirmHold ? <ConfirmHoldButton visitId={v.id} config={cardConfig} /> : null}
              {v.findCover ? (
                <LinkButton href={`/admin/visits/${v.id}`} size="sm">
                  Find cover
                </LinkButton>
              ) : null}
              {v.cancel ? <CancelVisitButton visitId={v.id} when={v.when} consequence={v.cancel.consequence} confirmLabel={v.cancel.confirmLabel} /> : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
