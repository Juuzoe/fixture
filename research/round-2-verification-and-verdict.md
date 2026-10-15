# Birmingham home services: round 2. Gap verification and verdict

Date: 11 October 2026
Builds on: `birmingham-home-services-market-gap.md` (10 Oct 2026)
Method: five parallel research passes (software competitors, Birmingham incumbents, demand and supply data, regulation, comparable company financials) plus direct checks of Housekeep's live quote tool. Every number below has a source. "Inference" marks my reasoning.

---

## 1. What round 1 got right and wrong

Right:
- Birmingham base: 423,456 households (Census 2021). Checkatrade 12-month lock-in. HMRC platform reporting applies to services with no de minimis. Recurring cleans dominate the economics.

Wrong or missing:
- It never checked the software competitors. They exist, they are cheap, and one is free.
- It never checked the demand side properly. Helpling left the UK on 10 March 2025. Housekeep now prices Birmingham at £39/hour. The real incumbents are 1990s-style introduction agencies.
- Its recommended add-on ("charge providers per new regular client") may be unlawful if the platform counts as an employment agency (Employment Agencies Act 1973 s.6 bars charging work-seekers for finding work).
- Its market sizing can now be replaced with ONS data.

---

## 2. Software for cleaners: the research's core product already exists at £0 to £28 a month

| Product | Cheapest tier | Free tier | Solo plan | Annual lock-in | Source |
|---|---|---|---|---|---|
| ServiceM8 | £25/mo | Yes: £0, 1 user, 30 jobs/mo | Yes | No | https://www.servicem8.com/uk/pricing |
| Maidily | $29/mo | Yes: 10 jobs/mo | Yes | No | https://www.maidily.com/pricing |
| ZenMaid | $19/mo (40 appts) | 14-day trial | Yes | No | https://get.zenmaid.com/pricing |
| Powered Now (UK) | £28/mo ex VAT | Trial | Yes | No | https://www.powerednow.com/pricing |
| YourTradebase (UK) | £29/mo | Limited free after trial | Yes | No | http://www.yourtradebase.com/pricing/ |
| Tradify | £34/user/mo (recurring jobs need £37 Pro) | Trial | Yes | No | https://www.tradifyhq.com/uk/pricing |
| Jobber | $29/mo annual, $49 monthly | Trial | Yes | Optional | https://getjobber.com/uk/pricing/ |
| Square Appointments | £0 single location | Yes | Yes | No | https://squareup.com/gb/en/appointments/pricing |

Free tools solo cleaners already use: Starling free invoicing, Zoho Invoice free (500 invoices/yr), GoCardless no monthly fee (1% + 20p capped £4), SumUp 1.69% no monthly fee, WhatsApp Business.

Willingness to pay:
- UK Admin Drain Report, March 2026 (n=167, 53% sole traders): 54% spend under £50 a month on all business software combined. https://www.electricaltimes.co.uk/uk-tradespeople-losing-ten-working-weeks-a-year-to-admin-they-could-automate-survey-finds/
- Search snippet (not fetched): 69% of sole traders use no digital tools ahead of Making Tax Digital. https://cfotech.co.uk/story/self-employed-brace-for-digital-tax-as-deadline-looms

What UK trades software actually earns:
- Powered Now Ltd: accumulated losses £6.28m, net assets £28k, loss of roughly £1.14m in FY June 2025 (inferred from retained earnings), 15 staff, after 14 years and "4,000+ UK tradespeople". https://find-and-update.company-information.service.gov.uk/company/07647786/filing-history
- Payaca Ltd: about £2.07m raised, roughly break-even FY Jan 2026, cumulative losses £2.04m. https://find-and-update.company-information.service.gov.uk/company/11173058/filing-history
- ZenMaid (US, bootstrapped): about $2.5m ARR, 14 staff, roughly $100/month ARPU, customers are maid services with staff, not solo cleaners. https://getlatka.com/companies/zenmaid
- Jobber: needed $176m of funding to reach 100,000 customers. https://betakit.com/jobber-closes-100-million-usd-series-d-amid-strong-demand-for-home-services/

Addressable base for a Birmingham cleaner-software product:
- Self-employed cleaners and domestics, West Midlands region: 7,000 (ONS APS Apr 2025 to Mar 2026, SOC2020 9223). Birmingham plus Solihull population share: about 1,600. Many clean commercial premises. https://www.nomisweb.co.uk/api/v01/dataset/NM_218_1.data.csv?geography=2092957697,TYPE480&time=latest&soc2020_full=391&c_sex=0&etype=0,1,2&jtype=0&ftpt=0&measures=20100
- Inference: 10% of 1,600 at £20/month is £3,200 MRR. Even 10% of all 7,000 in the region is £14,000 MRR. That is not a business.

---

## 3. Who actually serves Birmingham households today

| Player | Model | Birmingham | Client £/hr | Cleaner £/hr | Notes | Source |
|---|---|---|---|---|---|---|
| Helpling | Managed marketplace | Dead | historic £15 | about a third of fee | "ceased all operations in the United Kingdom" 10 Mar 2025; Trustpilot 2.6 | https://www.helpling.co.uk/ |
| Housekeep | Managed marketplace | Yes, B postcodes priced at £39.00 (see section 4) | £39.00 + £2.50 fee | £12.50 to £14.50 (job ads) | Solihull and Sutton show only default pricing | https://housekeep.com/signup/quote?postcode=B15%202TT |
| eMop | Managed marketplace | Yes, incl. Sutton Coldfield | from £16 regular, £18 one-off | not stated | Trustpilot 4.0, 15% one-star, Oct 2026 complaint: same-day cancellation, no cleaner available | https://emop.co.uk/birmingham ; https://uk.trustpilot.com/review/emop.co.uk |
| TaskRabbit | Odd jobs | Yes | avg £27, £80/visit | Tasker sets | One-off oriented | https://www.taskrabbit.co.uk/cost-guides/house-cleaning |
| Fantastic Services | Franchise + central booking | Yes | £23 regular, £18 with £89/yr club | franchisee pays 10% + £500/mo marketing + £200/mo SEO | | https://www.fantasticservices.com/cost-guides/cleaning/regular-cleaning/ |
| Maid2Clean | Introduction agency franchise | B1-B21, B42-43 only; Solihull/Sutton via job ads | from £16.95 weekly, £18.40 fortnightly | £12.50 to £16, paid in cash by client | two months' notice; Trustpilot 4.6 (7,978) but "workers dropping out unexpectedly" | https://www.maid2clean.co.uk/birmingham/ |
| Diamond Home Support | Introduction agency franchise | "no office in the Birmingham area"; Solihull only | from £18.50 | £13.50 | | https://diamondhomesupport.com/solihull/ |
| Time For You | Introduction agency franchise | Birmingham branch unverifiable (site 403) | not published; 3 months paid upfront | about £14 | Trustpilot 4.3 (892): "Cleaner showed up a handful of times over months" | https://uk.trustpilot.com/review/timeforyou.cleaning |
| Domestique | Agency, Walmley HQ | Sutton Coldfield and north-east only | from £18.95 | not stated | about page has placeholder text | https://domestique.co.uk/areas-we-cover/ |
| Molly Maid, Merry Maids, Bright & Beautiful | Employed-team franchises | Sutton Coldfield; B18 | quote only; Merry Maids "from £100" per clean | employed | Premium tier | https://www.mollymaid.co.uk/locations/sutton-coldfield/ |
| Bark | Lead-gen | Yes | £10 to £25 shown | cleaner pays £7 to £14 + VAT per lead, shared with about 5 pros | | https://whito.co.uk/trades/tools/bark-cost-uk/ |
| Rated People | Lead-gen | | | | Creditors' voluntary liquidation 16 Sep 2026; £31.8m cumulative losses; brand sold to Checkatrade | https://find-and-update.company-information.service.gov.uk/company/05540422/filing-history |

Dead marketplaces: Mopp (sold to Handy 2014), Hassle (sold to Helpling 2015 for EUR 32m mostly stock; Irish arm lost over EUR 1m), Handy UK (gone), Homejoy (closed 2015), Bidvine (dissolved 5 Dec 2024), Helpling UK (closed 2025).

---

## 4. Direct check: Housekeep's live quote tool, 11 October 2026

Entered postcodes into https://housekeep.com/signup/quote?postcode=... and read the "How does pricing work?" rate text.

| Postcode | Area | Rate shown |
|---|---|---|
| B15 2TT | Edgbaston | £39.00/hour (2h weekly = £78.00 + £2.50 service fee = £80.50) |
| B13 8JP | Moseley | £39.00/hour |
| B17 9NS | Harborne | £39.00/hour |
| B1 1BB | City centre | £39.00/hour |
| SW1A 1AA | London | £20.50 recurring / £23.00 one-off |
| M20 2RN | Manchester | £18.50 / £21.00 |
| B91 3GJ | Solihull | £20.50 / £23.00 |
| B72 1PA | Sutton Coldfield | £20.50 / £23.00 |
| TR1 1AA | Truro, Cornwall (control) | £20.50 / £23.00 |

Reading: Birmingham city has its own pricing zone at nearly double London. Solihull, Sutton Coldfield and an obviously unserved Cornish postcode all return the identical default, so Solihull and Sutton do not appear to have a priced zone. Inference: Housekeep's West Midlands presence is thin and priced to ration supply, not to compete with the £17 to £19 agencies. Not verified: whether a cleaner is actually available at the next step (that step requires an email address, which I did not enter).

Housekeep financials (Companies House 08744694, FY Oct 2025): about £1m equity raised ever, retained earnings up from -£293k (FY23) to +£265k (FY24) to +£432k (FY25), cash £2.06m, net assets £1.40m, 37 staff (down from 48). 2018 profile: 80% of revenue from weekly subscriptions, 10,000+ subscribers, NPS 70, "fairly high" cleaner turnover. https://find-and-update.company-information.service.gov.uk/company/08744694/filing-history ; https://www.europeancleaningjournal.com/magazine/articles/case-studies/disruptive-business-models

---

## 5. Demand and supply numbers that replace round 1's guesses

Share of households paying for domestic services:
- ONS Living Costs and Food Survey FYE2025: 5.0% of sample households (250 of 5,000) recorded spend on "domestic services incl. cleaners, gardeners, au pairs" in the two-week diary; mean £2.10/week across all households; about £42/week among those who record it. Top income decile £9.20/week vs £2.60 all households. https://www.ons.gov.uk/peoplepopulationandcommunity/personalandhouseholdfinances/expenditure/datasets/familyspendingworkbook1detailedexpenditureandtrends
- ONS regional (FYE2023 to 25 average): West Midlands £1.80/week vs UK £2.20, London £4.50. West Midlands spends 82% of the UK average and 40% of London. https://www.ons.gov.uk/peoplepopulationandcommunity/personalandhouseholdfinances/expenditure/datasets/familyspendingworkbook3expenditurebyregion
- Best-supported "pay a cleaner" figures: 9% (Crouch/Opinium 2016 via British Cleaning Council RR2025), 9% West Midlands (OnePoll for Molly Maid 2014). The 17% figure's primary page is dead and remains unverified.
- YouGov 30 Apr 2026 (n=5,173): 70% of GB adults would hire a regular cleaner if money were no object. https://yougov.com/en-gb/daily-results/20260430-a2470-2

Hourly rates, Birmingham, 2026:
- Employed cleaner average £13.47 (Indeed, 1,000 salaries, 3 Oct 2026). https://uk.indeed.com/career/cleaner/salaries/Birmingham
- National Living Wage £12.71 from 1 Apr 2026. https://www.gov.uk/government/news/national-living-wage-increases-to-1271-per-hour
- Independent self-employed: £14 to £16 (Maid2Clean cleaner receipts £12.50 to £16; Airtasker median £15).
- Agency client price: £16.95 to £19. Tech platforms: eMop £16, Fantastic £23, TaskRabbit £27, Housekeep £39.

Supply:
- Cleaners and domestics, West Midlands: 52,000 (44,800 employees, 7,000 self-employed). UK: 497,200 (21% self-employed). Nomis NM_218_1.
- Active companies with registered office in Birmingham: SIC 81210 general cleaning 624; SIC 81299 other cleaning 485. https://find-and-update.company-information.service.gov.uk/advanced-search/get-results?registeredOfficeAddress=Birmingham&status=active&sicCodes=81210
- Live cleaning job postings in Birmingham, 11 Oct 2026: Indeed 713, Reed 388, Totaljobs 111. Top employers are commercial (Mitie, OCS, ISS).

Demand signals:
- Search volumes (localpage.uk, Jan 2026, tool unattributed, indicative only): "cleaning services Birmingham" 4,700/mo; "Birmingham house cleaning" 4,300; "Birmingham domestic cleaner" 1,900; "domestic cleaner near me Birmingham" 1,800; "domestic cleaner Birmingham" 1,600; "house cleaner Birmingham" 1,500; "weekly domestic cleaning Birmingham" 700. https://localpage.uk/blog/mastering-local-visibility-the-strategic-role-of-seo-for-domestic-cleaners-in-birmingham
- Google Trends could not be fetched (HTTP 429).

Affluence (ONS small-area income FYE2023, net annual household income; Census 2021 households and owner-occupation):
- Birmingham: median £34,648, 423,456 households, 52.7% owned. 7th most deprived of 317 local authorities (IMD 2019).
- Solihull: median £41,136, 89,483 households, 72.2% owned. Dorridge £51,153, Knowle £49,678, central Solihull £52,732.
- Sutton Coldfield (8 wards): 40,368 households, 77.8% owned; MSOA incomes £43,185 to £53,086.
- South-west Birmingham core (Harborne, Edgbaston, Moseley, Bournville, Hall Green): about 45,600 households; Harborne £45,000 to £45,900, Edgbaston South £49,775.
- Affluent core total: about 175,400 households.
Data: https://www.ons.gov.uk/employmentandlabourmarket/peopleinwork/earningsandworkinghours/datasets/smallareaincomeestimatesformiddlelayersuperoutputareasenglandandwales

Bottom-up market size, recurring domestic cleaning, Birmingham + Solihull (512,939 households):

| Assumption | Low | Base | High |
|---|---|---|---|
| Penetration | 4.5% | 7% | 10% |
| Paying households | 23,100 | 35,900 | 51,300 |
| Hours per visit | 2.5 | 2.75 | 3 |
| Visits per year | 26 | 37.5 | 45 |
| Client £/hr | £15 | £17 | £19 |
| Spend per client per year | £975 | £1,753 | £2,565 |
| Market per year | £22m | £63m | £132m |

Top-down cross-check from ONS: 512,939 households x £2.10/week x 52 x 0.82 regional factor = about £46m/year (includes gardeners and au pairs). Defensible range: £45m to £65m a year. Base demand is about 71,000 cleaning hours a week, or roughly 3,500 cleaners at 20 hours a week.

---

## 6. Regulation: what each model actually triggers

Sources: HMRC manual IEIM900000 series; SI 2023/817; Employment Agencies Act 1973; Conduct Regulations 2003; gov.uk DBS pages; FCA PERG 15; HMRC VTAXPER36000.

| Issue | A: software sold to cleaners | B: managed marketplace (takes payment) | C: introduction agency (client pays cleaner) |
|---|---|---|---|
| HMRC platform reporting (DAC7) | Out of scope (IEIM901110: back-office tooling does not connect sellers to multiple users) | In scope. Collect name, address, DOB, NINO per cleaner; report by 31 Jan; notify HMRC as operator. Penalties up to £5,000 plus £600/day for late reports. No de minimis for services (IEIM901630) | Inference: in scope if you set the rate and know the hours (consideration "reasonably knowable", IEIM901720) |
| Employment Agencies Act 1973 / Conduct Regs 2003 | No | Yes: gov.uk says agencies dealing with self-employed workers are in scope. Identity checks before introduction (reg 19), no fees charged to work-seekers (s.6 / reg 26), records 12 months (reg 29). Fair Work Agency enforcing since 7 Apr 2026 | Yes, same duties |
| Worker-status risk (limb b) | None | Highest if you fix the price, penalise declines, deactivate on ratings (Uber v Aslam factors). Lowest if cleaner sets rate, no acceptance penalties, genuine substitution, free to work elsewhere (Deliveroo [2023] UKSC 43). Nearest case: O'Gorman v Storey, ET, 15 Sep 2026, cleaner found a worker where agency set rate, days and standards | Medium: agency-set rates and schedules mirror O'Gorman facts |
| Payment regulation | None (cleaner's own Stripe/GoCardless) | Must not hold funds. Use Stripe Connect or Mangopay as disclosed agent (PERG 15.5 Q33A) | None |
| VAT | Subscriptions are turnover | If principal, the full client payment is turnover and the £90k threshold hits within months, adding 20% to the client price. If disclosed agent (cleaner named as supplier, fee separately identified, VTAXPER36820), only the commission is turnover. Housekeep's terms: "Payment is collected by Housekeep acting as agent on behalf of the Service Provider" | Only agency fees are turnover |
| DBS | Basic only, £20 from 5 Oct 2026 | Basic only; platform can submit as a Responsible Organisation. Asking for enhanced is unlawful for domestic cleaning | Same |
| Insurance | Require proof | £1m public liability for a sole-trader cleaner from £5.75/month (Simply Business, 2026) | Same |

Important consequence for round 1's plan: a per-new-client fee charged to the cleaner is a fee to a work-seeker for finding work. If the platform is an employment agency, that is prohibited. Charge the household, never the cleaner. Get a solicitor to confirm.

---

## 7. The debate

### Option A: sell software to cleaners first (round 1's recommendation)

For: no platform regulation, no leakage risk, revenue survives off-platform relationships.
Against:
- The product exists at £0 (ServiceM8 free tier, Square free, Maidily free) to £28/month (Powered Now). A Birmingham-only software company has no moat because software is not local.
- 54% of UK tradespeople spend under £50/month on all software; solo cleaners run on WhatsApp and bank transfer.
- The addressable base is about 1,600 self-employed cleaners in Birmingham and Solihull. 10% at £20/month is £3,200 MRR.
- UK trades software loses money: Powered Now £6.3m accumulated losses after 14 years.
Verdict: reject as a revenue product. Keep it as a free tool that holds cleaners on the platform.

### Option B: managed recurring-cleaning marketplace (Housekeep model)

For:
- The only UK cleaning marketplace still standing is profitable on about £1m of equity, with £2.06m cash and 37 staff.
- Helpling's exit in March 2025 removed the only other national player.
- Housekeep prices Birmingham at £39/hour; eMop is at £16 with supply complaints; agencies are at £17 to £19 with no-shows, two-month notice and three months paid upfront. A reliable, cashless, no-contract service at about £18.50/hour sits in an empty slot.
- Leakage is smaller than feared when the platform handles payment and cover: an SSRN study of a home-cleaning platform found at most 1 in 83 matches disintermediated (abstract only, https://papers.ssrn.com/abstract=4244111). Handy ran at 80% repeat bookings with a 20% take.
Against:
- The graveyard: Mopp, Hassle, Handy UK, Homejoy, Bidvine, Helpling UK. Homejoy retained 25% of customers after one month and under 10% after six because 75% of bookings were discounted.
- Full regulatory load: DAC7 reporting, Conduct Regulations, worker-status exposure, agent-structured payments and VAT.
- Housekeep could cut its Birmingham price to £20.50 tomorrow. It has the cash.
- The prize is modest. West Midlands households spend 40% of what London households spend on domestic services. Housekeep's outcome after 12 years in London is a profitable small company, not a venture-scale one.
Verdict: this is the model that has a surviving, profitable UK example. It works at small scale if acquisition is not discount-led and the structure is disclosed-agent.

### Option C: digital introduction agency (Maid2Clean model)

For: proven for 25+ years, capital-light (franchise fees £5k to £15k), 90% repeat business claimed by Maid2Clean and Molly Maid, no payment handling.
Against:
- Margin is £2 to £5 per hour and the franchisor entities are tiny (Time For You net assets £46k, 5 staff; Diamond £34k, 3 staff).
- Still an employment agency under the Conduct Regulations, and inference says still inside DAC7 if you set the rate.
- The complaints (cleaners vanishing, long notice periods, cash on the day) are the product's weaknesses, and fixing them means taking payment and providing cover, which turns it into option B.
Verdict: the operating playbook is useful (local supply recruitment, replacement guarantee), but as a business it converges on option B once you fix its faults.

### Option D: lead-gen directory for cleaners

Rated People went into liquidation on 16 September 2026 with £31.8m of cumulative losses. MyBuilder makes 23% operating margin on £25m but owns a national trade-supply position built since 2004. Bark sells cleaning leads at £7 to £14 plus VAT shared with about five cleaners. Reject.

---

## 8. Verdict: what will work

Build a managed recurring-cleaning service for Birmingham's affluent core and Solihull, structured as a disclosed-agent marketplace, where the software is given to cleaners for free and the household pays for reliability.

Pricing, with the comparables:
- Client: £18.50/hour. (Maid2Clean £16.95 weekly, eMop from £16, Fantastic £23, TaskRabbit £27, Housekeep £39.)
- Cleaner: £14.50/hour, set by the cleaner from a band of £13.50 to £16.50. (Indeed employed average £13.47, NLW £12.71, Maid2Clean cleaners £12.50 to £16, Housekeep £12.50 to £14.50.)
- Platform fee: £4.00/hour, about 22%. (Handy 20%, Helpling recurring 21% to 25%.)

Unit economics per client (inference from the above):
- Weekly client, 2.75 hours: £50.88 per clean to the client, £39.88 to the cleaner, £11.00 gross to the platform, about £0.97 in card fees. About £480 a year net of card fees.
- Fortnightly client: about £240 a year.
- Blended at a 50/50 mix: about £360 a year per recurring client.
- Acquisition cost must stay under £100 per recurring client (three-month payback on a weekly client). Handy got half its customers from organic and referral; Homejoy died buying customers with discounts.

Scale and ceiling (inference):
- 100 recurring clients by month 6: about £36k a year gross margin. Needs 15 to 20 cleaners.
- 1,000 recurring clients by year 3: about £360k to £400k a year gross margin, about 140 cleaners at 15 hours a week, 3 to 4 support staff. That is 2.8% of the base-case paying households in Birmingham and Solihull and about 6% of the affluent core's paying households.
- Ceiling for Birmingham and Solihull: 10% share of the £63m base market is £6.3m of cleans a year, about £1.4m of platform revenue. The seven-borough metro roughly doubles that. This is a profitable company worth low millions, not a venture-scale outcome. Housekeep, in a market that spends 2.5x more per household, is the ceiling's proof.

Design rules that the regulation evidence forces:
1. Cleaner is the supplier and sets her rate from a band; you collect as disclosed agent. VAT only on the fee. Payments through Stripe Connect, never a bank account you control.
2. No acceptance-rate penalties, no ratings-driven deactivation, genuine substitution from the vetted pool, cleaners free to work for anyone. This is the Deliveroo side of the line, not the Uber side.
3. Never charge the cleaner anything. Not per lead, not per client, not a subscription. The household pays.
4. Onboarding captures name, address, date of birth and National Insurance number on day one, plus ID check, Basic DBS (£20, submitted by you as a Responsible Organisation) and proof of £1m public liability (£70 a year). Notify HMRC as a platform operator and report by 31 January each year.
5. Written terms with cleaners and households, records kept 12 months, as the Conduct Regulations require. A solicitor reviews the agent, VAT and status wording before launch.

What not to do:
- Do not sell software to cleaners. Give it away as the scheduling, pay and substitution tool that keeps them on-platform.
- Do not discount to acquire. Homejoy's 25% one-month retention is the result.
- Do not start with handyman or removals. TaskRabbit, Airtasker (295 tasks ever completed in Birmingham) and AnyVan own one-off jobs, and one-off work has no repeat economics.
- Do not be the principal in the transaction.

---

## 9. What to do next, in order

Phase 0, weeks 1 to 6, under £2,000. Decide whether to build at all.
1. Interview 20 Birmingham cleaners. Recruit from the DWP job ads Maid2Clean and Domestique run, the "Domestic cleaners Birmingham" Facebook pages, and Gumtree (175 "cleaner" ads live). Ask: hourly rate, hours wanted, where clients come from, why clients leave, why cleaners drop clients. This is the one thing round 1 recommended that still stands.
2. Demand test. One landing page at £18.50/hour promising vetted, cashless, cover when the cleaner is ill, no contract. £500 of Google Ads on the "domestic cleaner Birmingham" cluster (about 15,000 indicative searches a month). Measure cost per quote request and quote-to-first-clean. Kill if a recurring client costs over £100.
3. Concierge pilot. 15 to 25 households in B13, B15, B17, B28, B30, B90 to B93 and B73 to B75, 6 to 10 cleaners, matched by hand, run on WhatsApp and Stripe payment links. Track 4-week and 12-week retention, no-show rate, hours per client. Kill if 12-week retention is under 60%. Housekeep runs at 80% of revenue from weekly subscribers; the agencies claim 90% repeat.

Phase 1, months 2 to 6. Build only what the pilot proved.
4. Client booking and card capture, cleaner app (schedule, substitution, pay statements), Stripe Connect as disclosed agent, onboarding with the DAC7 fields, Basic DBS and insurance proof, solicitor-reviewed terms. Target 100 recurring clients by month 6.

Phase 2, months 6 to 36.
5. Densify postcode by postcode so cleaners travel less (Housekeep's own stated matching logic), then push into Solihull and Sutton Coldfield, where Housekeep shows no priced zone. 1,000 recurring clients by year 3.

Main risks to watch: Housekeep repricing Birmingham from £39 to £20.50; eMop fixing its supply; the single-worker-status consultation, still unpublished as of October 2026, landing in a way that reclassifies platform cleaners.

---

## 10. Still unverified

- Whether Housekeep actually has cleaners available in Birmingham at the next step of its quote flow.
- Housekeep's current take rate and turnover (filleted accounts).
- The 17% household penetration figure (primary source dead). Google search volumes (unattributed tool). Google Trends (blocked).
- Time For You's current Birmingham branch and fee split. Maid2Clean Solihull and Sutton prices.
- Whether a marketplace charging only households is definitely outside Employment Agencies Act s.6; whether a per-client fee to cleaners is definitely inside it. Solicitor needed.
- eMop's Birmingham cleaner count and employment model.
- Jobber's GBP price (vendor page renders USD).
