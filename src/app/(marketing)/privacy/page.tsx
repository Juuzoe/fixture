import type { Metadata } from "next";
import Link from "next/link";
import { ToConfirm } from "@/components/to-confirm";
import { BRAND, OPERATOR } from "@/lib/brand";

export const metadata: Metadata = { title: "Privacy", description: `What ${BRAND.name} collects, why, who sees it and how long it is kept.`, alternates: { canonical: "/privacy" } };

const UPDATED = "15 October 2026";

/** Drafted to the legal-privacy skill’s structure from what this codebase actually does: one session cookie, no analytics, no third-party scripts, self-hosted fonts. */
export default function PrivacyPage() {
  return (
    <main id="main" className="gutter mx-auto flex w-full max-w-3xl flex-col gap-10 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl">Privacy notice</h1>
        <p className="text-text-2">Last updated {UPDATED}.</p>
        <p className="rounded border border-warn/30 bg-warn-tint px-4 py-3 text-xs text-text-2">
          Draft for the pilot. Written from what the service actually does today, to be reviewed by a solicitor. Highlighted items are facts the owner must confirm before launch.
        </p>
      </header>

      <section className="flex flex-col gap-3 text-text-2">
        <h2 className="text-xl">1. Who is responsible</h2>
        <p>
          {BRAND.name}, run by {OPERATOR.form} (<ToConfirm>the owner’s full name and address</ToConfirm>), is the data controller for the personal data described here. Contact: {BRAND.supportEmail}. <ToConfirm>ICO data protection fee paid and registration number.</ToConfirm>
        </p>
      </section>

      <section className="flex flex-col gap-3 text-text-2">
        <h2 className="text-xl">2. What we collect</h2>
        <h3 className="text-lg text-text">Everyone with an account</h3>
        <p>Name, email address, a password (stored only as a one-way hash), and a mobile number if you give one. The date you joined and when you last changed your details.</p>
        <h3 className="text-lg text-text">Households</h3>
        <p>Postcode, the first line of your address if you give it, how many bedrooms and bathrooms, how many hours and how often you want a clean, the windows you could do, and any notes you write for a cleaner (for example about pets or parking). Every introduction you ask for, and what was said in it.</p>
        <h3 className="text-lg text-text">Cleaners</h3>
        <p>A headline and a description you write, years of experience, your hourly rate, the district you live in, the districts you cover, the windows you are free, and whether you hold a Basic DBS certificate and public liability insurance, with their dates. We do not store copies of the documents; we look at them in person. Every request you receive and your answers.</p>
        <p>
          Because the service arranges paid work and takes payment on your behalf, the UK&rsquo;s reporting rules for digital platforms require us to collect your full name, home address, date of birth and National Insurance number, and to report the payments made to you through the service to HMRC by 31 January each year. <ToConfirm>collected at vetting during the pilot; add the fields to the profile before the first reporting deadline.</ToConfirm>
        </p>
        <h3 className="text-lg text-text">Waitlist</h3>
        <p>If you leave your postcode and email because we do not cover your district yet, we keep those two things until we do, or for 12 months, whichever is first.</p>
        <h3 className="text-lg text-text">Automatically</h3>
        <p>One cookie, named fixture_session, that keeps you signed in. It is strictly necessary for the service to work and holds a random token, nothing about you. The web server keeps standard access logs (your IP address, the page requested, the time, your browser) for 30 days for security. <ToConfirm>log retention on the server.</ToConfirm> We use no analytics, no advertising scripts, no social media embeds and no tracking pixels. Fonts are served from our own server, so no font provider sees your visit.</p>
      </section>

      <section className="flex flex-col gap-3 text-text-2">
        <h2 className="text-xl">3. Why, and on what basis</h2>
        <table className="w-full border-collapse text-text">
          <thead>
            <tr className="border-b border-border text-left text-xs tracking-label text-text-2">
              <th className="py-2 pr-4">What we do</th>
              <th className="py-2">Lawful basis (UK GDPR)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            <tr>
              <td className="py-2 pr-4">Run your account and match households with cleaners</td>
              <td className="py-2">Contract: it is the service you asked for</td>
            </tr>
            <tr>
              <td className="py-2 pr-4">Share a phone number and address between a household and a cleaner once an introduction is accepted</td>
              <td className="py-2">Contract</td>
            </tr>
            <tr>
              <td className="py-2 pr-4">Vet cleaners and keep records of what was checked</td>
              <td className="py-2">Legal obligation (Conduct Regulations 2003) and legitimate interest in household safety</td>
            </tr>
            <tr>
              <td className="py-2 pr-4">Collect cleaners&rsquo; tax identifiers and report payments to HMRC</td>
              <td className="py-2">Legal obligation (Platform Operators (Due Diligence and Reporting) Regulations 2023)</td>
            </tr>
            <tr>
              <td className="py-2 pr-4">Take payment and keep payment records</td>
              <td className="py-2">Contract, and legal obligation for tax records</td>
            </tr>
            <tr>
              <td className="py-2 pr-4">Email you about your own introductions and account</td>
              <td className="py-2">Contract. We send no marketing email.</td>
            </tr>
            <tr>
              <td className="py-2 pr-4">Keep server logs</td>
              <td className="py-2">Legitimate interest in security</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="flex flex-col gap-3 text-text-2">
        <h2 className="text-xl">4. Who sees it</h2>
        <p>Anyone looking for help on the site, with or without an account, sees a pro&rsquo;s first name and the initial of their surname, headline, description, districts, free windows, rate and whether they hold the documents; a signed-in household also sees the full name. Those pages are kept out of search engines. A cleaner sees a household&rsquo;s name, district, home details and notes when asked for an introduction, and the postcode, address line and phone number only once they accept. The person running {BRAND.name} sees everything in order to vet, match and handle payments.</p>
        <p>We share data with: HMRC, as required by law; our payment provider, Stripe, which holds and charges cards and pays pros out; and our hosting provider, on whose server the service runs <ToConfirm>Contabo, server location</ToConfirm>. We do not sell personal data and we do not share it with advertisers. Data stays in the UK or the EEA. <ToConfirm>confirm server region; if outside the UK/EEA, add the transfer safeguard.</ToConfirm></p>
      </section>

      <section className="flex flex-col gap-3 text-text-2">
        <h2 className="text-xl">5. How long we keep it</h2>
        <table className="w-full border-collapse text-text">
          <thead>
            <tr className="border-b border-border text-left text-xs tracking-label text-text-2">
              <th className="py-2 pr-4">Data</th>
              <th className="py-2">Kept for</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            <tr>
              <td className="py-2 pr-4">Account and profile</td>
              <td className="py-2">While the account is open, then 12 months</td>
            </tr>
            <tr>
              <td className="py-2 pr-4">Introductions and payment records</td>
              <td className="py-2">6 years after the year they relate to (tax law and platform reporting)</td>
            </tr>
            <tr>
              <td className="py-2 pr-4">Vetting records (what was seen, when)</td>
              <td className="py-2">12 months after the cleaner leaves (Conduct Regulations)</td>
            </tr>
            <tr>
              <td className="py-2 pr-4">Waitlist</td>
              <td className="py-2">Until the district opens, or 12 months</td>
            </tr>
            <tr>
              <td className="py-2 pr-4">Server logs</td>
              <td className="py-2">30 days <ToConfirm>on the server</ToConfirm></td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="flex flex-col gap-3 text-text-2">
        <h2 className="text-xl">6. Your rights</h2>
        <p>You can ask for a copy of your data, have it corrected, have it deleted (except what we must keep by law), object to or restrict how we use it, and take it elsewhere in a readable format. Email {BRAND.supportEmail} and we answer within one month. You can complain to the Information Commissioner at ico.org.uk, though we would rather you told us first.</p>
        <p>The service is for adults in the UK. We do not knowingly collect data about anyone under 18.</p>
      </section>

      <section className="flex flex-col gap-3 text-text-2">
        <h2 className="text-xl">7. Security</h2>
        <p>The site is served over HTTPS only. Passwords are hashed with scrypt and never stored or seen in clear. Sessions are random tokens stored hashed, in an HTTP-only cookie. The database lives on one server with nightly backups kept for 14 days. <ToConfirm>off-site backup copy configured.</ToConfirm></p>
      </section>

      <section className="flex flex-col gap-3 text-text-2">
        <h2 className="text-xl">8. Cookies</h2>
        <p>One strictly necessary cookie, fixture_session, set when you sign in and removed when you sign out or after 30 days. No consent banner is needed for a strictly necessary cookie under the Privacy and Electronic Communications Regulations, and we set no others. If that ever changes, this page changes first.</p>
      </section>

      <section className="flex flex-col gap-3 text-text-2">
        <h2 className="text-xl">9. Changes</h2>
        <p>
          We update this page when our practices change and show the date at the top. Material changes are also emailed to account holders. The <Link href="/terms">terms</Link> cover everything else.
        </p>
      </section>
    </main>
  );
}
