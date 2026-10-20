import type { Metadata } from "next";
import Link from "next/link";
import { ToConfirm } from "@/components/to-confirm";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = { title: "Terms", description: `The terms for households and cleaners using ${BRAND.name}, in plain words.` };

const UPDATED = "15 October 2026";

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
          {BRAND.name} is run by <ToConfirm>legal name and trading address</ToConfirm> (&ldquo;we&rdquo;). We operate the website and app at {BRAND.url} (the &ldquo;service&rdquo;). The service introduces people who want a regular home clean (&ldquo;households&rdquo;) to self-employed cleaners (&ldquo;cleaners&rdquo;), and collects payment for cleans as the cleaner’s agent.
        </p>
        <p>The cleaning contract is between the household and the cleaner. We are not a party to it. We act as a disclosed agent for the cleaner in taking payment and we are an employment agency for the purposes of the Employment Agencies Act 1973 and the Conduct of Employment Agencies and Employment Businesses Regulations 2003.</p>
        <p>By creating an account you agree to these terms. You must be 18 or over.</p>
      </Section>

      <Section n={2} title="The price and the split" summary={<>Cleaners set their own hourly rate inside a band. We add a fixed £4.00 an hour. You see both numbers before you ask anyone.</>}>
        <p>Each cleaner sets their own hourly rate between £13.50 and £16.50. The household pays that rate plus {BRAND.name}'s fee of £4.00 per hour. The fee is the same whatever the cleaner charges and is shown on every price in the service.</p>
        <p>The price for an introduction is fixed when the cleaner accepts it. A cleaner may change their rate for future introductions at any time; an accepted slot keeps the rate it was accepted at unless both sides agree otherwise.</p>
        <p>{BRAND.name} never charges cleaners. There are no lead fees, subscriptions or commissions taken from the cleaner’s rate.</p>
      </Section>

      <Section n={3} title="Paying for cleans" summary={<>During the pilot we send a card payment link after each clean. Pay it within three days. We pass the cleaner’s share on by bank transfer.</>}>
        <p>After each completed clean we send the household a payment link for that visit, showing the cleaner’s share and our fee. Payment is due within three days of the link being sent. <ToConfirm>payment provider and whether payment is taken before or after the clean once card payments are built in.</ToConfirm></p>
        <p>We hold the cleaner’s share on their behalf as their agent and pay it to them within <ToConfirm>how many</ToConfirm> working days of receiving it. VAT, where applicable, is charged on our fee only. <ToConfirm>the VAT position of the fee and of the agency structure, with an accountant.</ToConfirm></p>
        <p>If a household does not pay for a completed clean, we may pause their account and recover the amount owed. The cleaner is paid for completed work regardless of whether the household has paid us, provided the clean was arranged through the service. <ToConfirm>whether the owner wants to carry this risk during the pilot.</ToConfirm></p>
      </Section>

      <Section n={4} title="Introductions, cancelling and ending" summary={<>Ask a cleaner, they accept or decline within two days. Either side can end a slot at any time. No notice period, no fee.</>}>
        <p>A household asks a named cleaner for a named slot. The cleaner may accept or decline for any reason and is not penalised for declining. An introduction becomes a regular arrangement when accepted.</p>
        <p>Either side may end an accepted arrangement at any time through the service. Ending takes effect from the next visit. There is no notice period and no cancellation fee. A household who cancels a single visit with less than 24 hours' notice may be asked to pay for that visit. <ToConfirm>whether to apply a late-cancellation charge in the pilot.</ToConfirm></p>
        <p>If a cleaner is unable to attend, we try to arrange cover from another vetted cleaner. We do not guarantee cover.</p>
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
      </Section>

      <section className="flex flex-col gap-2 text-text-2">
        <h2 className="text-xl">Contact</h2>
        <p>{BRAND.name}, <ToConfirm>trading address</ToConfirm>, Birmingham. {BRAND.supportEmail}.</p>
      </section>
    </main>
  );
}
