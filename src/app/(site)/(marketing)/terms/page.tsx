import type { Metadata } from "next";
import Link from "next/link";
import { ToConfirm } from "@/components/to-confirm";
import { formatLongDate } from "@/lib/dates";
import { LEGAL_UPDATED, pageMeta } from "@/lib/seo";
import { BRAND, OPERATOR } from "@/lib/brand";

export const metadata: Metadata = pageMeta({ title: "Terms", description: `The terms for households and cleaners using ${BRAND.name}, in plain words.`, path: "/terms" });

const UPDATED = formatLongDate(LEGAL_UPDATED.terms);

function Summary({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded border border-border bg-accent-tint px-4 py-3 text-text">
      <strong>In plain words: </strong>
      {children}
    </p>
  );
}

function Section({ n, title, summary, children }: { n: number; title: string; summary: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl">
        {n}. {title}
      </h2>
      <Summary>{summary}</Summary>
      <div className="flex flex-col gap-3 text-text-2">{children}</div>
    </section>
  );
}

/** Drafted to the legal-terms skill’s structure, adapted to a UK consumer service. Every highlighted ToConfirm is a fact only the owner can confirm. */
export default function TermsPage() {
  return (
    <main id="main" className="gutter mx-auto flex w-full max-w-3xl flex-col gap-10 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl">Terms</h1>
        <p className="text-text-2">Last updated {UPDATED}. These apply to households and cleaners using {BRAND.name}.</p>
        <p className="rounded border border-warn/30 bg-warn-tint px-4 py-3 text-xs text-text-2">
          Draft for the pilot. Written to be reviewed by a solicitor before {BRAND.name} takes money. Highlighted items are facts the owner must confirm before launch.
        </p>
      </header>

      <Section n={1} title="Who we are and what this is" summary={<>{BRAND.name} introduces households to self-employed cleaners and takes payment on the cleaner’s behalf. The cleaner does the cleaning. We do not employ them and we do not clean.</>}>
        <p>
          {BRAND.name} is run by {OPERATOR.form} (&ldquo;we&rdquo;). <ToConfirm>the owner’s full name and a trading address, which the law requires a sole trader to show.</ToConfirm> We operate the website and app at {BRAND.url} (the &ldquo;service&rdquo;). The service introduces people who want a regular home clean (&ldquo;households&rdquo;) to self-employed cleaners (&ldquo;cleaners&rdquo;), and collects payment for cleans as the cleaner’s agent.
        </p>
        <p>The cleaning contract is between the household and the cleaner. We are not a party to it. We act as a disclosed agent for the cleaner in taking payment and we are an employment agency for the purposes of the Employment Agencies Act 1973 and the Conduct of Employment Agencies and Employment Businesses Regulations 2003.</p>
        <p>By creating an account you agree to these terms. You must be 18 or over.</p>
      </Section>

      <Section n={2} title="The price and the split" summary={<>Pros set their own rate. We add a fee worked out by a public formula. You see both numbers before you ask anyone, and the price is locked when you ask.</>}>
        <p>Each pro sets their own hourly rate for each service they offer. We show the range most pros charge as guidance; it is not a rule. The household pays the pro’s rate plus {BRAND.name}’s fee.</p>
        <p>
          The fee is worked out for each booking by the formula published on the <Link href="/pricing">pricing page</Link>, from the job (service, hours and how often), the pro’s rate and how established they are, and how busy the district is for that service. It never depends on who the household is. It has a published floor, cap and minimum per visit, and every price in the service shows it beside the pro’s share.
        </p>
        <p>The price is locked when the household asks for the introduction and stays the same for that arrangement unless both sides agree to change it. A pro may change their rate for future introductions at any time.</p>
        <p>{BRAND.name} never charges pros. There are no lead fees, subscriptions or commissions taken from the pro’s rate.</p>
      </Section>

      <Section n={3} title="Paying for work" summary={<>Your card is checked and held for each visit before it happens, and charged after. A cancelled visit is released. Pros are paid out after each visit.</>}>
        <p>
          When a household books, its card is saved with our payment provider, Stripe, and authenticated. Before each visit, up to seven days ahead, we place a hold on the card for that visit’s price. The visit is only confirmed once the hold succeeds. After the visit, the hold is taken as payment. If the visit does not happen and nothing is owed, the hold is released and no money leaves the account.
        </p>
        <p>We collect the pro’s share on their behalf as their agent and Stripe pays it out to them after each visit. VAT, where applicable, is charged on our fee only. <ToConfirm>the VAT position of the fee and of the agency structure, with an accountant.</ToConfirm></p>
      </Section>

      <Section
        n={4}
        title="Introductions, skipping, moving, cancelling and ending"
        summary={<>Ask a pro, they accept or decline within two days. Skip a visit free with a day’s notice, or ask to move it. Cancel later than that and the pro keeps half. If a pro cancels, you pay nothing and we look for cover. If nobody comes, tell us within a day.</>}
      >
        <p>A household asks a named pro for a named service and slot. The pro may accept or decline for any reason and is not penalised for declining. An introduction becomes an arrangement when accepted.</p>
        <p>Either side may end an accepted arrangement at any time through the service. Ending takes effect from the next visit. There is no notice period and no fee for ending.</p>
        <p>
          A household that cancels a single visit with less than 24 hours’ notice pays half of that visit’s price, all of which goes to the pro for the time they kept free. {BRAND.name} takes no fee on it. Cancelling with 24 hours’ notice or more costs nothing.
        </p>
        <p>
          A household may skip a single visit through the service up to 24 hours before its window opens. Any hold for that visit is released, nothing is charged, and the arrangement and its later visits carry on. Inside 24 hours a visit can no longer be skipped: the late-cancellation charge above applies, and the service shows the amount before you confirm.
        </p>
        <p>
          A household may ask through the service to move a single visit to another window in the same week in which its pro is free. The visit moves only if the pro accepts. If they decline, or have not answered 12 hours before the earlier of the two windows, the visit stays where it was. A moved visit keeps its price.
        </p>
        <p>
          If a pro cancels a visit, the household is not charged for it. We then look for another vetted pro to cover it as soon as we can, and pros who take on cover visits are shown higher in households’ lists for a while. We do our best to find cover but cannot guarantee it.
        </p>
        <p>
          If nobody comes, the household can say so through the service from the moment the visit’s window opens until 24 hours after it closes. If the visit has not yet been charged, the hold is released and nothing is charged. If it has already been charged, the service does not refund it automatically: we look into it with the pro and refund it ourselves where the visit did not take place. We tell the pro about the report, and we show the household other vetted pros who are free in that slot. After those 24 hours, email {BRAND.supportEmail}.
        </p>
      </Section>

      <Section n={5} title="Cleaners: what you agree to" summary={<>You are self-employed. You choose your rate, your districts, your windows and each job. You keep your regulars. You keep your documents current.</>}>
        <p>Cleaners confirm that they are self-employed, responsible for their own tax and National Insurance, free to work for anyone else, and free to send a suitably vetted substitute from the {BRAND.name} pool with the household’s agreement. {BRAND.name} does not set your hours, your rate or how you clean.</p>
        <p>Before being listed you show us, in person, photo ID and right to work, a Basic DBS certificate issued within the last 12 months, and public liability insurance of at least £1,000,000. You tell us if any of these lapse. We may pause your listing until they are current.</p>
        <p>Households you were introduced to through the service remain your clients if either of you leaves the service. Nothing is owed to {BRAND.name} for a relationship that continues off the service.</p>
        <p>Under the UK’s reporting rules for digital platforms we must collect your name, address, date of birth and National Insurance number and report the amounts paid to you through the service to HMRC each January. See the <Link href="/privacy">privacy notice</Link>.</p>
      </Section>

      <Section n={6} title="Households: what you agree to" summary={<>Give accurate details, be in or arrange access, treat your cleaner properly, and pay for cleans done.</>}>
        <p>You confirm the details you give about your home are accurate, that you will provide safe access and a safe working environment, and that you will pay for completed cleans. You will not ask a cleaner to do work outside a normal domestic clean (for example, heavy lifting, working at height or handling hazardous materials).</p>
        <p>The cleaner’s phone number is shared with you only once they accept. Use it for arranging cleans and nothing else.</p>
      </Section>

      <Section n={7} title="Damage, loss and what we are responsible for" summary={<>The cleaner’s insurance covers damage they cause. We are responsible for running the service properly, not for the cleaning itself.</>}>
        <p>Cleaners carry their own public liability insurance, and a claim for damage or loss caused during a clean is made against that insurance. Tell us and the cleaner within 48 hours of the visit.</p>
        <p>We are responsible for carrying out the checks we say we carry out, for handling payments correctly, and for the service working as described. We are not responsible for the quality of a clean, for a cleaner failing to attend, or for anything agreed between a household and a cleaner outside the service. Nothing in these terms limits liability for death, personal injury caused by negligence, fraud, or anything else that cannot be limited under English law. Your statutory rights as a consumer are not affected.</p>
      </Section>

      <Section n={8} title="Accounts and ending them" summary={<>Keep your password to yourself. Close your account by emailing us. We may close accounts for abuse, non-payment or missing documents.</>}>
        <p>You are responsible for what happens under your account. Close it by emailing {BRAND.supportEmail}; we delete personal data as set out in the privacy notice. We may suspend or close an account for abusive behaviour, non-payment, false information, or, for cleaners, lapsed documents. We tell you why.</p>
      </Section>

      <Section n={9} title="Changes, law and complaints" summary={<>We give 30 days' notice of changes that affect you. English law applies. Complain to us first; we answer within 14 days.</>}>
        <p>We may change these terms with 30 days' notice by email and a notice in the service. If you do not agree, you may close your account before they take effect. These terms are governed by the law of England and Wales and the courts of England and Wales have jurisdiction, without affecting a consumer’s right to bring a claim in their home courts.</p>
        <p>Complaints go to {BRAND.supportEmail}. We acknowledge within two working days and answer within 14 days. Consumers may also use the EU/UK alternative dispute resolution routes available to them.</p>
        <p>If a profile, a photo or a review on {BRAND.name} uses your work without your permission, says something untrue about you, or should not be there for another reason, write to the same address and say which page. We handle it as a complaint and remove what should not be there.</p>
      </Section>

      <section className="flex flex-col gap-2 text-text-2">
        <h2 className="text-xl">Contact</h2>
        <p>{BRAND.name}, run by {OPERATOR.tradingName}, <ToConfirm>owner’s name and trading address</ToConfirm>, Birmingham. {BRAND.supportEmail}.</p>
      </section>
    </main>
  );
}
