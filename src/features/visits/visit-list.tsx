import Link from "next/link";
import { LinkButton } from "@/components/button";
import { Status } from "@/components/status";
import type { CardFormConfig } from "@/features/payments/card-field";
import { visitLabel } from "@/lib/visits";
import { CancelVisitButton } from "./cancel-visit-button";
import { AnswerMoveButtons, MoveVisitButton, ReportNoShowButton, SkipVisitButton, WithdrawMoveButton } from "./change-visit-buttons";
import { ConfirmHoldButton } from "./confirm-hold-button";
import { describeVisit, type MoneyFacts, type Viewer } from "./describe";
import { moveOptionsFor } from "./moves";
import type { Visit } from "./queries";

/** One introduction's visits, or one pro's: each with where its money stands and what this side can do. */
export function VisitList({
  visits,
  viewer,
  now,
  cardConfig,
  facts,
  nameHousehold = false,
}: {
  visits: Visit[];
  viewer: Viewer;
  now: Date;
  cardConfig: CardFormConfig;
  /** Whether this side has a card or payouts, so a line never says a hold is coming that cannot be placed. */
  facts?: MoneyFacts;
  /** On a pro's list of several households' visits: each row says whose it is and opens that arrangement. */
  nameHousehold?: boolean;
}) {
  return (
    <ul className="flex flex-col divide-y divide-border rounded border border-border">
      {visits.map((visit) => {
        const v = describeVisit(visit, viewer, now, facts);
        // A pro covering someone else's visit cannot open the arrangement; their row already has the name and address.
        const whose = nameHousehold && viewer === "pro" && visit.cleaner_id === visit.intro_cleaner_id;
        const pro = visit.cleaner_name.split(" ")[0] ?? visit.cleaner_name;
        return (
          <li key={v.id} data-visit-id={v.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold">{v.when}</span>
                {whose ? (
                  <Link href={`/introductions/${visit.introduction_id}`}>
                    {visit.household_name.split(" ")[0]}, {visit.household_district}
                  </Link>
                ) : null}
                <Status kind={v.kind} />
                {v.change ? <Status kind={v.change} /> : null}
              </div>
              {v.cover ? <span className="text-xs text-text-2">{v.cover}</span> : null}
              {v.moveLine ? <p className="measure tnum text-text">{v.moveLine}</p> : null}
              <p className="measure tnum text-text-2">
                {v.line}
                {v.remedy ? (
                  <>
                    {" "}
                    <Link href={v.remedy.href}>{v.remedy.label}</Link>
                  </>
                ) : null}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {v.confirmHold ? <ConfirmHoldButton visitId={v.id} config={cardConfig} /> : null}
              {v.findCover ? (
                <LinkButton href={`/admin/visits/${v.id}`} size="sm">
                  Find cover
                </LinkButton>
              ) : null}
              {v.answerMove ? <AnswerMoveButtons visitId={v.id} moveId={v.answerMove.moveId} to={v.answerMove.to} /> : null}
              {v.withdrawMove ? <WithdrawMoveButton visitId={v.id} when={v.when} proName={pro} /> : null}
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
              {v.cancel ? <CancelVisitButton visitId={v.id} when={v.when} label={v.cancel.label} consequence={v.cancel.consequence} confirmLabel={v.cancel.confirmLabel} chargePence={v.cancel.chargePence} /> : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
