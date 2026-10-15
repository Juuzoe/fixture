# Birmingham home services: market gap research

Research date: 10 October 2026
Scope: platforms for finding and booking cleaners, home services (handymen, gardeners) and removal firms in Birmingham and the West Midlands (Solihull, Sutton Coldfield, Wolverhampton, Coventry, Dudley, Walsall, West Bromwich), and what a SaaS or platform could do to fill the gap.

Method: 23 sources fetched, 104 claims extracted, the 25 most important checked by three independent verifiers each. 11 held up, 14 were rejected. Raw output is in `raw-results.json`.

---

## Summary

- Birmingham has 423,500 households and 1.14m people. The seven-borough West Midlands metro area has about 2.9m people.
- The large players don't serve independent domestic cleaners on fair terms. TaskRabbit is odd jobs, Fantastic Services is a franchise brand, and Checkatrade locks trades into 12-month auto-renewing contracts.
- Most cleaning revenue comes from repeat bookings, which is also where clients and cleaners leave the platform.
- The most promising opening (my inference, not verified) is software for independent providers, sold monthly with no lead fees, plus an optional local booking layer that charges per new regular client rather than per clean.
- Market sizing is weak. Only national figures held up.

---

## 1. Market size

| Figure | Value | Confidence | Source |
|---|---|---|---|
| Birmingham households (Census 2021) | 423,500 (up ~3% from 410,700 in 2011) | High | [Birmingham City Council census brief](https://www.birmingham.gov.uk/download/downloads/id/26348/first_results_for_2021_census.pdf) |
| Birmingham residents (Census 2021) | 1,144,900 (up 6.7% since 2011) | High | same |
| West Midlands region (whole ONS region) | 2,429,500 households, 5,950,800 people | High | same |
| West Midlands metro area (7 boroughs) | ~2.9m people | Medium | verifier estimate |
| UK cleaning services market | £19.5bn (2026), falling 2.7% a year since 2021, mostly commercial | Medium | [IBISWorld](https://www.ibisworld.com/united-kingdom/industry/cleaning-services/200310/) |
| UK removals market | ~£1.4bn (2025–26) | Medium | [IBISWorld](https://www.ibisworld.com/united-kingdom/market-size/removal-services/3200) |
| Birmingham removals market | ~£20–25m a year (metro area ~£60m) | Low | my calculation: UK figure × Birmingham's share of households |
| Birmingham home cleaning market | Not established | — | national survey figures were rejected |

Notes:
- The "West Midlands" census figures cover the whole region, including Staffordshire, Shropshire, Herefordshire, Worcestershire and Warwickshire. Using them for "Birmingham and surrounding areas" overstates the market.
- Every 1% of Birmingham households that buys a service is about 4,235 households.
- The £19.5bn cleaning figure is mostly offices, hotels and contract cleaning (largest operators Rentokil Initial and Mitie). It says nothing about home cleaning.
- A home cleaning estimate has to be built bottom-up: households × share paying a cleaner × visits per year × hours × hourly rate. Each input is currently a guess and should be replaced with local data.

---

## 2. Competitors

| Player | What it is | What was verified |
|---|---|---|
| TaskRabbit (owned by IKEA since 2017) | Odd jobs, furniture assembly | Launched in Birmingham in March 2018; Birmingham page still live ([Campaign](https://www.campaignlive.co.uk/article/ikeas-taskrabbit-launch-birmingham-bristol-manchester/1457535)) |
| Fantastic Services | Branded franchise network | 530+ franchisees worldwide; customers book "Fantastic" jobs, not independent providers ([Elite Franchise](https://elitefranchisemagazine.co.uk/opportunities/fantastic-services)) |
| Checkatrade | Trade directory | Contract terms confirmed (see section 3) |
| Helpling, Bark, MyBuilder, Rated People, AnyVan, Yell, Facebook groups, Nextdoor | — | Nothing about their Birmingham presence or terms held up |
| Jobber, ZenMaid and other cleaning business software | Software for providers | Not covered: the comparison page failed to load |

The last row matters most for the recommendation below. Existing cleaning business software is the main competition for a SaaS product, and it wasn't researched.

---

## 3. Provider pain points

### Checkatrade lock-in (high confidence)

Confirmed from Checkatrade's own Master Service Terms (updated 4 October 2025):
- Memberships last 12 months and renew automatically.
- You can only cancel by phone, and only in the 35 days before renewal.
- Cancelling the direct debit doesn't end the contract. You still owe the rest of the term.
- No right to leave mid-term, apart from a 2-business-day cooling-off period.
- Fees can go up on renewal with 30 days' notice.
- Trustpilot's business plans are also 12-month commitments, billed upfront.

Sources: [Whito: Checkatrade cost](https://whito.co.uk/tools/checkatrade-cost-uk/), [Whito: directory costs](https://whito.co.uk/trades/research/uk-trade-directory-costs/)

### Directory costs (medium confidence)

- Checkatrade advertises from £30 + VAT a month, but that plan includes no leads and doesn't show you in trade or location searches.
- Active members report paying £100–300 a month in total once lead fees are included. This comes from a blog summarising member reports; 2 of 3 checkers accepted it.
- Another source (Trade2base, June 2026) gives £120–200+ a month plus £5–30 per lead for urban trades, and £50–80 a month for rural or low-competition trades.

### Repeat bookings and leakage (medium confidence)

- In January 2017 Helpling told TechCrunch that 85% of its business was repeat bookings ([TechCrunch](https://techcrunch.com/?p=1439348)). Its co-founder said 80% in 2015. Handy reported a similar share.
- The figure is self-reported and old.
- Repeat clients are also the ones who swap numbers with their cleaner and stop paying the platform. Homejoy (US) shut down partly because it couldn't keep discount-driven one-off customers.
- A high repeat share didn't make Helpling profitable. It pulled out of several countries in 2015.
- Practical consequence: taking a cut of every repeat clean is fragile.

---

## 4. Regulation

### HMRC digital platform reporting (high confidence)

- Since 1 January 2024, platforms that arrange services (including cleaning, handyman and removals) must report their sellers' income to HMRC. First reports were due January 2025.
- No small-seller exemption for services. The €2,000 / 30-sales threshold applies only to goods.
- Excluded: sites that only list or advertise, only redirect users elsewhere, or only process payments.

Source: [GOV.UK reporting rules for digital platforms](https://www.gov.uk/government/publications/reporting-rules-for-digital-platforms/reporting-rules-for-digital-platforms)

What this means: a pure software tool or listing directory may fall outside the rules. A marketplace that arranges bookings is inside them. A hybrid that adds payments and matching needs checking against the exclusions.

### Employment status (high confidence)

- The three categories (employee, worker, self-employed) still apply to gig and freelance platforms.
- "Single worker status" was left out of the Employment Rights Act. Its consultation, due by end of 2025, had not started as of October 2026.
- Platforms that set prices, assign jobs or control how work is done carry more risk that providers are legally "workers" than tools providers use to run their own business.

Source: [Osborne Clarke employment status tracker](https://www.osborneclarke.com/employment-law-reforms-horizon/employment-status)

---

## 5. Recommendation (my inference, not verified)

**Build software for the providers first, then add a booking site on top.**

### Core product: monthly subscription for independent providers

Target: independent cleaners, gardeners, handymen and small removal firms in Birmingham.

- Scheduling for repeat jobs
- Client list
- Invoices
- Card and direct-debit payments
- Reviews the provider keeps
- Storage for insurance and DBS (criminal record check) documents
- No lead fees, cancel online any time, priced well under £100 a month

### Optional add-on: local booking site

- Charges once for each new regular client won, not a cut of every clean.
- If a client goes off-platform, you still keep the subscription.

### Rollout

1. Repeat home cleaning in Birmingham, Solihull and Sutton Coldfield.
2. Then end-of-tenancy cleaning.
3. Then removals and handyman jobs.

### Why this shape

1. You still earn when clients leave the platform, because providers pay for the tool wherever their clients came from.
2. "Monthly, cancel anytime, no lead fees" is a clear contrast with Checkatrade's 12-month phone-only lock-in.
3. Software providers use to run their own business is less likely to fall under the HMRC reporting rules than a marketplace that arranges bookings.
4. It also carries less employment-status risk than a platform that sets prices and assigns jobs.
5. The incumbents are either odd jobs (TaskRabbit) or franchise-branded (Fantastic Services). No verified dominant tool serves independent repeat cleaners.

---

## 6. What the research couldn't establish

- **Existing cleaning business software** (Jobber, ZenMaid and similar) wasn't covered. These are the main rivals for the software idea.
- **Customer pain points** (trust, pricing, availability) weren't confirmed. The AXA "cowboys" survey and the "ripped off" statistic were both rejected.
- **Lead prices** for Bark and MyBuilder, and the share of leads that turn into jobs, were rejected, possibly because the sources were out of date.
- **No verified data** on Bark, MyBuilder, Rated People, AnyVan, Helpling's current UK status, Facebook groups or Nextdoor in Birmingham.
- **Share of households paying a cleaner** wasn't confirmed. The Molly Maid / YouGov figures (17% of households, £8bn+ market) were rejected.
- **Not checked at all:** insurance, DBS check norms, IR35. IR35 probably matters little for sole traders paid by private households, but this wasn't checked.

### Age of the data

- Census: March 2021
- Helpling repeat-booking figure: 2017
- TaskRabbit launch: 2018
- Checkatrade terms: changed in 2025–26 and may change again
- Employment status: current as of October 2026

---

## 7. Open questions and next steps

1. What share of Birmingham and metro-area households pay for home cleaning, how often, and at what hourly rate?
2. Where do Birmingham's independent cleaners and handymen get clients today (Facebook groups, Nextdoor, word of mouth, Bark, Checkatrade, Helpling)? What do they pay for each regular client won? Would they pay a monthly software fee instead?
3. For a hybrid with both payments and matching, where exactly is the line between an excluded tool and a platform covered by HMRC's reporting rules, and what seller checks would that require?

**Suggested first step:** interview 15–20 Birmingham cleaners, which Facebook groups make easy to find. Ask where their clients come from, what they pay for leads, and whether they'd pay a monthly fee for software. Then run a paid pilot before building a marketplace.

---

## Appendix A: claims that were rejected

| Claim | Vote | Source |
|---|---|---|
| Platforms must collect and verify each seller's name, address, tax ID and bank details | 0–3 | GOV.UK |
| Bark charges £1.80 + VAT per credit, leads cost 4–30 credits, each lead shared with up to 5 pros | 0–3 | Whito |
| Checkatrade profiles and reviews disappear when a trade stops paying | 1–2 | Whito |
| Helpling expanded into window cleaning, furniture assembly and painting in 2017 with a UK launch planned | 0–3 | TechCrunch |
| Fantastic Services head office handles marketing, SEO, customer service and accounting for franchisees | 1–2 | Elite Franchise |
| 60% of UK consumers say "cowboys" or "rogue traders" is a fair description of tradespeople (AXA) | 0–3 | PHPI Online |
| 20% of UK consumers fear being "ripped off" when getting work done on their home | 0–3 | PHPI Online |
| Share of UK households paying a cleaner rose from ~10% (2018) to 17% (Molly Maid / YouGov) | 0–3 | Molly Maid |
| UK household cleaning market worth over £8bn, up from £3bn in 2018 | 0–3 | Molly Maid |
| "Single worker status" would create a two-tier worker / self-employed system | 1–2 | Osborne Clarke |
| Checkatrade costs £400–900 a year | 0–3 | Trade2base |
| MyBuilder charges £3–20 per lead | 0–3 | Trade2base |
| Pay-per-lead trades convert only 1 in 8 to 1 in 12 leads into jobs | 0–3 | Trade2base |
| Checkatrade Growth plan from £59 a month | 0–3 | Whito |

"Rejected" means the checkers couldn't confirm the claim from the evidence available. It doesn't necessarily mean the claim is false; some may be out of date.

---

## Appendix B: sources

| Source | Type | Angle |
|---|---|---|
| [Birmingham City Council census brief](https://www.birmingham.gov.uk/download/downloads/id/26348/first_results_for_2021_census.pdf) | Primary | Market size |
| [GOV.UK platform reporting rules](https://www.gov.uk/government/publications/reporting-rules-for-digital-platforms/reporting-rules-for-digital-platforms) | Primary | Regulation |
| [IBISWorld: UK cleaning services](https://www.ibisworld.com/united-kingdom/industry/cleaning-services/200310/) | Secondary | Market size |
| [IBISWorld: UK removal services](https://www.ibisworld.com/united-kingdom/market-size/removal-services/3200) | Secondary | Market size |
| [Osborne Clarke: employment status](https://www.osborneclarke.com/employment-law-reforms-horizon/employment-status) | Secondary | Regulation |
| [TechCrunch: Helpling](https://techcrunch.com/?p=1439348) | Secondary | Competitors |
| [Campaign: TaskRabbit Birmingham launch](https://www.campaignlive.co.uk/article/ikeas-taskrabbit-launch-birmingham-bristol-manchester/1457535) | Secondary | Competitors |
| [Elite Franchise: Fantastic Services](https://elitefranchisemagazine.co.uk/opportunities/fantastic-services) | Secondary | Competitors |
| [PHPI Online](https://phpionline.co.uk/?p=4127) | Secondary | Customer pain points |
| [Molly Maid franchise](https://www.mollymaid.co.uk/franchise/?p=1393) | Secondary | Market size |
| [Whito: UK trade directory costs](https://whito.co.uk/trades/research/uk-trade-directory-costs/) | Blog | Competitors |
| [Whito: Checkatrade cost](https://whito.co.uk/tools/checkatrade-cost-uk/) | Blog | Provider pain points |
| [Whito: cleaning industry trust](https://whito.co.uk/for/cleaning-companies/cleaning-industry-trust-claims-undercharging/) | Blog | Customer pain points |
| [Trade2base: Checkatrade vs MyBuilder vs Rated People](https://www.trade2base.com/blog/checkatrade-vs-mybuilder-vs-rated-people-uk) | Blog | Provider pain points |
| [Elec Training](https://elec.training/?p=19402) | Blog | Customer pain points |
| [Burke Bros: rogue removers](https://burkebros.co.uk/how-to-spot-a-rogue-remover-at-fifty-paces/) | Blog | Customer pain points |
| [OpenView: SaaS-enabled marketplaces](https://openviewpartners.com/blog/overview-growing-saas-enabled-marketplace-ecosystem) | Blog | Business model |
| [Trustpilot: Bark reviews](https://uk.trustpilot.com/review/bark.com?page=8) | Forum | Provider pain points |
| [Trustpilot: Helpling reviews](https://uk.trustpilot.com/review/helpling.co.uk?page=7) | Forum | Provider pain points |
| [UK Business Forums: Bark](https://www.ukbusinessforums.co.uk/threads/experience-with-bark-com.373033/post-3034182) | Forum | Provider pain points |
| [UK Business Forums: Rated People](https://www.ukbusinessforums.co.uk/threads/rated-people.135962/page-3) | Forum | Provider pain points |
| [Trustpilot: AnyVan reviews](https://uk.trustpilot.com/review/anyvan.com?page=5) | Failed to load | Customer pain points |
| [G2: Jobber vs ZenMaid](https://g2.com/compare/jobber-vs-zenmaid-software) | Failed to load | Business model |
