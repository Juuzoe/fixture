# US home-services marketplaces and cleaning-booking platforms: design teardown (state as of 20 Oct 2026)

Method note: the visual values below (hex colours, fonts, corner radii, sizes) were pulled on 20 Oct 2026 from the live HTML and CSS, and from computed styles in a real browser on each live page. Angi and Thumbtack block plain HTTP clients behind Cloudflare and AWS WAF, so their values come from the browser's computed styles. "Live page, inspected 2026-10-20" in a citation means the value comes from the page itself, not from a third-party write-up. Headlines and marketing copy are paraphrased. Only functional UI labels (button and field names) are quoted.

## 1. Status, ownership and relevance of each service as of Oct 2026

### Takeaway
Only four services in the list are still live, consumer-facing multi-category or cleaning booking products that a designer can study end to end: Thumbtack, TaskRabbit, Angi and Homeaglow. Handy no longer takes web bookings. Tidy and Porch have pivoted away from consumer home-services marketplaces. Frontdoor is a home-warranty holding company. Molly Maid, Merry Maids and MaidThis are franchise lead-generation sites, not marketplaces. Care.com is a subscription directory.

### Cited Findings
- **Handy is effectively folded into Angi.** A banner on handy.com says Handy now connects customers with pros through Angi and that new bookings can no longer be made on handy.com, only in the Handy app. The site's own booking copy repeats that web booking is gone — [handy.com live page, inspected 2026-10-20](https://www.handy.com/)
- ANGI Homeservices bought Handy in Oct 2018 for $165.5M, and Handy's co-founder Oisin Hanrahan later became Angi's CEO — [IBJ](https://www.ibj.com/articles/70878-angi-homeservices-buying-handy-in-effort-to-dominate-home-renovations); [TechCrunch](https://techcrunch.com/?p=2117501)
- The Handy consumer iOS app ("Handy.com", publisher Handybook, Inc.) was last updated 13 Oct 2025 (v10.49.0) and is rated 4.15 from 28,876 ratings. Handy's pro app is now branded "Angi Services for Pros" (publisher still Handybook, Inc.), rated 4.55 from 38,158 ratings and updated 14 Sep 2026 — [Apple iTunes Search API, queried 2026-10-20](https://itunes.apple.com/search?term=handy&entity=software&country=us)
- Angi still describes itself as "formerly Angie's List" in its page title. The 2021 rebrand from Angie's List to Angi came with a new domain, website, logo and app — [angi.com live page](https://www.angi.com/); [Marketing Dive](https://www.marketingdive.com/news/mobile-app-is-home-base-as-angies-list-rebrands-to-angi/597613/)
- Angi launched an Angi app inside ChatGPT on 4 Mar 2026. It takes a homeowner from a home-improvement question in ChatGPT to a connection with a pro — [Nasdaq / Angi press release](https://www.nasdaq.com/press-release/angi-launches-angi-app-chatgpt-2026-03-04)
- **Tidy has pivoted.** Its homepage title is now "TIDY – Your AI Property Manager". The navigation leads with property managers and Airbnb hosts, with "For Your Home" and "For Service Pros" as secondary paths. The iOS app "TIDY – Cleaning & Maintenance" is rated 3.72 from 1,107 ratings — [tidy.com live page](https://www.tidy.com/); [iTunes Search API](https://itunes.apple.com/search?term=tidy&entity=software&country=us)
- **Porch has pivoted to insurance.** Its homepage title reads "Porch | A new kind of home insurance". The navigation is Insurance, Warranty and Moving (book movers, internet/TV, home monitoring), plus a Porch Home App for moving and managing a home. There is no pro-search marketplace on the front door — [porch.com live page](https://porch.com/)
- **Frontdoor** (frontdoorhome.com) is a corporate investor-and-brands site. It reported Q2 2026 results, and its consumer brand American Home Shield sells home-warranty plans (Shield Silver, Gold and Platinum) with a "Request Service" path and a "Become a Pro" link. That is a warranty model, not a booking marketplace — [frontdoorhome.com](https://www.frontdoorhome.com/); [ahs.com](https://www.ahs.com/)
- Molly Maid is part of the Neighborly franchise system: its footer and "Neighborly Done Right Promise" say so, and each location is independently owned. Its conversion paths are a free-quote request, a "find my local" locator and a phone number — [mollymaid.com](https://www.mollymaid.com/)
- Merry Maids is a franchise site. Its conversion is "Free Quote", "Find your local Merry Maids" and a phone number, with a Mapbox geocoder used for location lookup — [merrymaids.com](https://merrymaids.com/)
- MaidThis is a remote-first cleaning franchise focused on residential and short-term-rental turnovers. 1851 Franchise lists it among its fastest-growing emerging franchises of 2026. Directory data on its unit count and fees conflicts between sources (about 42–43 units; $42.5k franchise fee vs. $56.3k investment) — [1851 Franchise](https://1851franchise.com/maidthis-fastest-growing-emerging-franchises-2731249); [Entrepreneur](https://uk.entrepreneur.com/franchises/directory/maidthis-cleaning/336063)
- Care.com remains a caregiver directory with a housekeeping vertical. Families can post jobs for free but need a paid Premium membership to contact caregivers. A 2025 review quotes $39 for one month, $57 for three months and $132 for twelve months — [MoneyPantry](https://moneypantry.com/care-com-review/); [Virginia Tech benefit notice 2026](https://news.vt.edu/notices/hokie-wellness/2026/care-membership.html)
- TaskRabbit runs a UK site: there is a "Switch to: UK" link in the US header and a UK support domain. It is a live competitor in Fixture's market — [taskrabbit.com live page](https://www.taskrabbit.com/); [TaskRabbit UK support](https://support.taskrabbit.co.uk/hc/articles/210861763)

### Inferences
- For a multi-service booking marketplace, the only US references worth adapting closely are Thumbtack, TaskRabbit and Angi. Homeaglow is the reference for a single-service, cleaning-only conversion page. Handy's past funnel was the classic cleaner-booking benchmark, but it can no longer be inspected on the web.
- Tidy's pivot to property managers and Porch's pivot to insurance suggest that pure consumer cleaning or handyman marketplaces were hard to sustain in the US. Both moved toward higher-value B2B or insurance revenue.

### Gaps
- I could not find a primary source dated 2025–2026 on any Angi brand or app redesign. A templated aggregator (subger.com) claims a 2024–25 marketplace redesign and fixed-price "Angi Services" bookings, but I treat that as unverified. Angi's own How-it-works page does confirm upfront pricing and instant booking (section 3).
- I did not verify Angi's corporate structure in 2025–2026, for example any spin-off from IAC.
- The MaidThis website returned 403 to automated fetches, and the Wayback Machine rate-limited, so its live design was not inspected.

## 2. Homepage structure, section by section

### Takeaway
Thumbtack and TaskRabbit have the cleanest multi-category homepages. Each runs a single search entry, then a category-tab strip with sub-service chips, then trust value props, then project or price cards, then SEO city links. Angi is similar but adds price anchors to every card. Homeaglow is a single-offer cleaning page built around a zip-code gate.

### Cited Findings

**Thumbtack (thumbtack.com)** — [live page, inspected 2026-10-20](https://www.thumbtack.com/)
- Header: transparent over the hero. Wordmark on the left. "Explore" dropdown, "Join as a pro", "Log in" (white pill) and "Sign up" (grey pill #f5f6f6 with blue #0175a3 text) on the right.
- Hero: a full-bleed architectural photo (a covered porch at dusk). A small caption tag on the photo names the project and its features, styled like an inspiration credit. The H1 is a two-line aspirational line about home, white, 48px. A one-line sub-headline says you can find local pros for repairs, upgrades and projects of any size.
- Search entry: one white bar holding a large free-text field (placeholder asks you to describe your project or problem in as much detail as you like), a zip field with a pin icon, and a dark-navy pill "Find a pro" with an arrow. Under it, a reassurance line says you get no calls or texts until you message a pro.
- Stats row under the search: 4.9 rating from 15M+ reviews, 300K+ local pros, 100M+ home projects.
- Category section: a heading about pros for every project in your area. Below it, a horizontal icon-tab strip of 14 trades (Cleaners, Handymen, Landscapers, Movers, Plumbers, Electrical pros, Painters, HVAC pros, Contractors, Pool & spa, Roofing, Windows & doors, Concrete & masonry, Exterminators). Each tab is about 90px tall. The selected tab shows photo tiles of its sub-services (Cleaners → House Cleaning, Carpet Cleaning, Junk Removal, Pressure Washing).
- "Why customers love Thumbtack": three value props. Faster hire because you describe the job in your own words. Only local, vetted pros are shown. A guarantee of up to $2,500 back if the job isn't done as agreed.
- "Explore more projects": tabs for Home Maintenance, Home Remodeling, Outdoor Upkeep and Essential Home Services, each with a one-line pitch and three project cards (e.g. House Cleaning, Interior Painting, Handyman).
- A scale/brand band about powering home projects everywhere.
- A resources block with three cards: Cost guides, Maintenance tips, Project guides.
- A coverage block saying every US county is covered, with 10 city links and a "Find your town" link.
- An app promo block for the one free app.
- Footer: tagline "Consider it done." Columns for company, Customers, Pros (sign up, community, iPhone and Android pro apps) and Support. A "Thumbtack Guarantee" badge.

**Thumbtack category landing page (e.g. /il/chicago/house-cleaning)** — [live page](https://www.thumbtack.com/il/chicago/house-cleaning/)
- Hero card on a light grey background. Headline counts the house cleaners in your area (e.g. 50). A zip field is pre-filled from geolocation. Full-width dark pill "Find a pro". A circular photo on the right.
- Breadcrumb, then an H1 of the form "House cleaners near Chicago, IL".
- A "Top pros for your project" list with a sort dropdown: Recommended, Highest rated, Most hires, Fastest response.
- A left filter rail that mirrors the request questionnaire: start time, frequency (just once, every week, every 2 weeks, once a month), bedrooms, cleaning type (standard, deep, move-out, post-construction, vacation rental), bathrooms, pets, and extras (interior windows, fridge, oven, laundry, baseboards).
- Above the results, a light-blue promo banner with three pro avatars and a "Get 3 quotes" pill (your top three matches).
- Pro card: avatar; business name; "Top Pro" badge with tooltip; a rating word plus score plus count (e.g. Excellent 4.9 (860)); a contextual badge ("Great value" or "In high demand", each with a one-line explanation); hires on Thumbtack; similar jobs done near you; a green "Online now" indicator; a one-line review snippet with "See more"; a dark pill "View profile".
- Between cards, a block of text states that every Thumbtack account owner must pass a criminal background check and that jobs are covered by the Thumbtack Guarantee.
- The page ends with an SEO FAQ (cost, how long cleaning takes, tipping, move-out cleaning and similar).

**TaskRabbit (taskrabbit.com)** — [live page, inspected 2026-10-20](https://www.taskrabbit.com/)
- First load opens an email-capture modal offering $10 off the first task. It has a split layout: a photo of a woman with a drill on the left, and on the right an email field and a green "Send me a discount" button.
- Header: centred logo, then Services, "Sign up / Log in", "Become a Tasker" (underlined) and a country switcher (UK). An "Assembly service provided by IKEA" badge sits top left.
- Hero: a two-line H1 about booking trusted help for home tasks, 55px, weight 800, dark green. Below it, a rounded search input with a green circular search button (placeholder asks what you need help with).
- An icon tab strip: Assembly, Mounting, Moving, Cleaning, Outdoor Help, Home Repairs, Painting, Trending. Under the active tab is a row of white pill chips with sub-tasks (e.g. General Furniture Assembly, IKEA Assembly, Crib Assembly, Bookshelf Assembly, Desk Assembly). Then a feature panel with a photo, a one-line category description and a "Now trending" note.
- A counter band: furniture assemblies 4.5M+, moving tasks 2M+, items mounted 1.7M+, home repairs 1.6M+, homes cleaned 890,000+.
- "Popular Projects": photo cards, each with a project name and "Projects starting at $X". Furniture Assembly $49, Mount Art or Shelves $65, Mount a TV $69, Help Moving $67, Home & Apartment Cleaning $49, Minor Plumbing Repairs $74, Electrical Help $69, Heavy Lifting $61.
- Reviews carousel: first name plus initial, a 2–4 sentence story naming the Tasker, and a category tag.
- Guarantee band: Taskprotect gives up to $1,000 in claims coverage. Two side props: Vetted Taskers (background checked before joining) and Dedicated Support (every day of the week).
- "How it works" in 3 numbered steps: choose a Tasker by price, skills and reviews; schedule as early as today; chat, pay, tip and review in one place.
- A "Get help Today" cloud of service links, then the footer.

**Angi (angi.com)** — [live page, inspected 2026-10-20 in a browser](https://www.angi.com/)
- Header: coral "Angi" wordmark on the left. Find Pros, Join as a Pro, Log In (white button, 4px radius) and Sign Up (coral filled). A secondary navigation bar: Interior, Exterior, Lawn & Garden, More, Articles & Advice.
- Hero: a full-bleed photo under a 32% black overlay, with a white bold 48px H1 about being the trusted way to find trusted pros. A pill search bar holds a "What can we help you with?" field and a Zip Code field. Under it, a row of 11 category chips: Handyperson, Landscaping, Plumbing, Electrical, Remodeling, Roofing, Painting, Cleaning, HVAC, Windows, Concrete.
- "Popular projects near you": eight photo cards (Decks & Porches, Home Cleaning, Roof Repair, Fence Repair, Appliance Repair, Pest Control, Gutter Services, Plumbing Services). Each shows a star rating, a review count (e.g. Home Cleaning 4.5 (314k+)) and a "from $" price (Home Cleaning from $85, Plumbing Services from $210). A footnote says the price is the national median for the minimum job size of Angi's pre-priced offering.
- An inline email-capture band offers free cost guides by email (coral "Sign me up").
- More project-card rows ("Popular home projects", "Keep your home in tip-top shape"), e.g. Handyperson for Small Projects from $158, One-time Cleaning Service from $102.
- "Popular cost guides": article cards with byline and date, titled like "How Much Does X Cost? [2026 Data]".
- Popular Categories, then a footer with an email and zip sign-up, links (Angi Key membership, Financing, Happiness guarantee, Investor relations) and app badges. The 404 page uses large mint-green decorative circles, a secondary brand motif.

**Homeaglow (homeaglow.com)** — [live page, inspected 2026-10-20](https://www.homeaglow.com/)
- A seasonal yellow promo bar at the top with illustrated pumpkins and leaves, offering a free fall cleaning.
- Header: a sparkle-mark plus lowercase "homeaglow" wordmark. "Become a cleaner", "Cleaning tips", "Help", and "Sign in" as a yellow pill.
- Hero: a large photo card with rounded corners (two cleaners in uniform in a living room). A white offer card overlaps it on the right. The card holds a 28px H1 offering the first cleaning free, two short paragraphs explaining the membership (unlimited cleanings at about 60% off; $19 for the first month, then $59/mo, on a 6-month membership), a zip-code field with a yellow "Go" pill, and a voucher-redeem link. "As seen in" press logos (TIME, NBC News and others) sit at the bottom of the photo.
- Below the hero, a "limited quantities" urgency line with a 10:00 countdown timer.
- Voucher tiers by hours, each with a struck-through "normally" price: 2h (normally $50, free), 3h (normally $75, free, flagged "Best deal"), 4h (normally $100, $19), 6h (normally $150, $59).
- A members' benefits list: about $25/hr average, background-checked cleaners available 7 days a week, free cancellation or rescheduling up to a cutoff, 24/7 support, the cleaner keeps 100% of their rate, cancel anytime (but cancelling within the first months means paying full price for the first clean).
- "Verified Customer Reviews": 4.8 from 4,849 ratings, a "100% verified" claim, and sort by location, highest, most recent or lowest. Review cards use an initials avatar, name, city and a relative time ("about 1 hour ago").
- A gift-voucher card on a cream background, then a "how to choose hours" chart mapping home size to hours (2h kitchen + 1 bath … 6h for 2+ bed/2+ bath), then How it works in 3 steps (join the membership, schedule online, relax), a "What's included" room-by-room list, an FAQ (hidden fees, background checks, why prices are low, keeping the same cleaner), service-area state and city links, the press logos again, and the footer.

**Handy (handy.com, now an archive page)** — [live page](https://www.handy.com/)
- A thin cyan top bar. Handwritten-style "handy" logo on the left; All Services, Blog, Become a Pro, Help, Log In.
- Hero: a light, airy interior photo. A star row with "7,723,634 Reviews" sits above a 42px light-weight (300) grey H1 about booking top-rated pros for every home need. Two CTAs side by side: "Book a Cleaner" (filled cyan) and "Book Furniture Assembly" (cyan outline).
- An icon category strip: Cleaning, Assembly, TV Mounting, Wall Hanging, Smart Home, See All.
- Three value props (vetted pros; next-day availability, book in 60 seconds; the Handy Happiness Guarantee), a testimonial, How it works in 3 steps (pick a time 7am–11pm; book instantly with electronic payment; your pro arrives), service cards, a review count, an app-only notice and retail partnerships.

**Care.com housekeeping (care.com/housekeeping)** — [live page](https://www.care.com/housekeeping)
- An SEO directory page: an H1 about finding trusted housekeeping near you, a "City, State" filter and a list of about 20 individual provider profile cards (first name plus last initial, "See profile", an "Assisted bio" tag on some). Then reviews from local parents, FAQs and articles. The header carries "Find care", "Find jobs", "Resources", "Log in" and "Join now".

**Molly Maid / Merry Maids (franchise sites)** — [mollymaid.com](https://www.mollymaid.com/); [merrymaids.com](https://merrymaids.com/)
- Molly Maid: a services H1, a friendly brand-promise section, a Neighborly Done Right Promise explainer, reviews, service cards, a "Find a Molly Maid near me" locator, why-choose-us, a long services list, a blog block, an FAQ and "Join Our Team" (apply locally, own a franchise). The phone number sits in the header.
- Merry Maids: an H1 about exceptional home cleaning, four value props (time-tested, we've got this, personalised clean, trusted team members), three service types (recurring, detailed, specialty), a "5-Star Promise", awards and a free-quote band. The phone number sits in the header.

### Inferences
- The shared multi-category homepage pattern in the US leaders runs: one search entry → category tab strip with sub-service chips or tiles → trust triad (vetted, guarantee, support) → project cards with a price anchor → reviews → how-it-works → SEO city and service link farm. Fixture could rebuild this almost one-to-one.
- Angi and TaskRabbit both put "from £X" price anchors on category cards. Thumbtack does not on its homepage, because it runs a quote model. Anchors suit Fixture's fixed-price recurring model.
- Homeaglow's hero (photo card plus overlapping offer card plus zip gate) is the most conversion-focused cleaning hero. Its countdown timer and "limited quantities" device are manipulative (see section 6).

### Gaps
- Angi's full homepage below the cost guides, and any how-it-works band on the homepage itself, could not be captured: the browser text output was truncated.
- Merry Maids' and Molly Maid's actual quote forms were not opened. Molly Maid's estimate page is client-rendered and returned only a shell.

## 3. Booking / request funnels, step by step

### Takeaway
Two funnel archetypes exist. One is request-and-match (Thumbtack, Angi quotes, Care.com): about 8 single-question steps, contact details late, and the pro responds or quotes. The other is instant booking (TaskRabbit, Angi pre-priced Services, Homeaglow, legacy Handy): an address or zip gate, task details, then a provider or slot, with payment authorised up front and charged after the job (TaskRabbit). For a fixed weekly slot, the instant-booking archetype fits Fixture.

### Cited Findings

**Thumbtack request flow (web, Oct 2026)** — [live category page, questionnaire opened from "Get 3 quotes"](https://www.thumbtack.com/il/chicago/house-cleaning/)
- Entry points: the homepage free-text plus zip search, a category page with zip plus "Find a pro", or "Get 3 quotes" / "View profile" on a pro card.
- The questionnaire opens as a centred white modal. At the top are three small pro avatars and a thin progress bar, which starts at 7%. There is one question per screen with full-width radio rows (16px text, 14px × 24px padding) and dark-navy pill buttons (Next, Back, Skip).
- House-cleaning steps in order:
  1. Bedrooms (1–6)
  2. Bathrooms (1–5)
  3. Cleaning type (standard, deep, move-out, post-construction, vacation rental), with a note on when deep cleaning applies
  4. Extras (optional multi-select: interior windows, fridge, oven, laundry, baseboards, interior cabinets, basement; can be skipped)
  5. Pets (yes/no)
  6. Frequency (just once, every week, every 2 weeks, once a month)
  7. Start time (not decided, within 48h, within a week, further out, specific dates), plus a checkbox to accept the pro's schedule
  8. A message to the pro, with a note that contact info isn't needed yet
- So the account or contact capture comes after about 8 project questions. Sign-up timing is late.
- Lead-gen economics on the pro side: pros buy credits and are charged when they choose a lead or are auto-matched to one. They pay even if the customer goes silent — [Housecall Pro explainer](https://www.housecallpro.com/resources/what-is-thumbtack-how-it-works/)
- 2024: Thumbtack relaunched as a single app for homeowners, its biggest update ever, with 30 new features (goals, step-by-step project guidance, maintenance plans) built on its Instant Book engine — [Business Wire, 2 Apr 2024](https://www.businesswire.com/news/home/20240402253139/en/One-App-for-Your-Home-Introducing-a-New-Thumbtack-for-a-New-Generation-of-Homeowners). Fast Company quoted the CEO calling the old product "a search box" and the new aim a property manager in your pocket — [Fast Company](https://www.fastcompany.com/91072715/thumbtack-wants-to-become-the-go-to-app-for-your-home-improvement)
- 2026: Thumbtack announced an AI-powered experience that replaces keyword search with a guided flow. The homeowner describes the problem (an aggregator says by text, photo or voice), the system scopes the project and curated pros are recommended. It was being tested nationwide with full rollout planned during 2026 — [Business Wire via Joplin Globe, 30 Apr 2026](https://www.joplinglobe.com/region/national_business/thumbtack-introduces-ai-powered-experience-to-reinvent-how-homeowners-care-for-their-homes/article_5bb9e5b8-e863-5572-a61f-5c951b2eebdd.html); [Thumbtack guide post](https://www.thumbtack.com/guide/content/a-first-look-at-our-new-ai-powered-experience). The live homepage's free-text "describe your project or problem" field is the web version of this — [thumbtack.com](https://www.thumbtack.com/)

**TaskRabbit booking flow**
- Steps:
  1. Pick a category or search, then enter the task address (some tasks take a start and an end address).
  2. Answer the task detail options. Cleaning requires a task size field.
  3. Browse and compare Taskers with date, time and price-range filters. Each profile shows skills, experience, hourly rate and category-specific reviews.
  4. Pick a day and time slot from the Tasker's calendar, up to 14 days ahead.
  5. Add details (supplies, parking, budget limits), review and tap "Confirm and chat".
  - [TaskRabbit Support: How do I hire a Tasker?](https://support.taskrabbit.com/hc/en-us/articles/210861763)
- Recurring cleaning can be booked as its own flow — [TaskRabbit Support: recurring cleaning](https://support.taskrabbit.com/hc/en-us/articles/360034967812-How-Do-I-Book-a-Recurring-Cleaning-Task)
- Payment timing: you pay through the platform only after the task is complete — [taskrabbit.com/services/cleaning](https://www.taskrabbit.com/services/cleaning). Hourly rates are shown up front. Taskers keep 100% of their rate plus tips, and client fees are added on top — [TaskRabbit Support](https://support.taskrabbit.com/hc/articles/210861763)
- Big Human's redesign of TaskRabbit's booking and post-booking web experience (undated, no metrics published):
  - Optional scoping questions the client can edit at any point
  - Tasker recommendations grouped by budget and experience
  - A new sitemap and navigation
  - A dashboard of pending, upcoming, cancelled and completed tasks
  - Task detail pages with estimated cost breakdowns, timelines and next steps
  - [Big Human case study](https://www.bighuman.com/work/taskrabbit)

**Angi flow**
- Angi runs two modes side by side: see a price and book instantly (upfront pricing and instant booking for plumbing, cleaning and similar), or request and compare quotes from rated pros — [Angi How it works](https://www.angi.com/how-it-works)
- Homepage project cards link to `/service-request/category/{id}` or `/service-request/task/{id}` URLs, i.e. a task-level request flow. Opening these URLs directly without session or zip context returned a 404 — [angi.com live page](https://www.angi.com/)

**Homeaglow flow**
- A zip gate in the hero ("see if we're near you" + Go). The offer is framed as a membership: the first 3-hour clean is free or a voucher, with a 6-month membership at $19 for the first month and $59/mo after. A home-size-to-hours chart helps you choose 2, 3, 4 or 6 hours. Then you schedule online — [homeaglow.com](https://www.homeaglow.com/)
- Third-party reviews describe the $19 as the first month of a membership that auto-renews (about $59–60/mo). Cancelling early can trigger the full non-member rate for the first clean (one writer cites $35/hr) or a cancellation fee (one Trustpilot reviewer cites $140). Reviewers also complain of a platform fee when requesting a new cleaner and of cleaner no-shows — [Organic Beauty Lover review](https://organicbeautylover.com/home/homeaglow-review/); [Trustpilot UK](https://uk.trustpilot.com/review/homeaglow.com?page=7)

**Handy (legacy)**
- The page claimed a 60-second online booking, next-day availability and 7am–11pm slots, with confirmation and electronic payment at booking. Web booking is now disabled — [handy.com](https://www.handy.com/)

**Care.com**
- Post a job by filling in a form with your preferred caregiver qualities; caregivers reply through Messages. Contacting caregivers requires Premium — [Virginia Tech notice](https://news.vt.edu/notices/hokie-wellness/2026/care-membership.html); [MoneyPantry](https://moneypantry.com/care-com-review/)

### Inferences
- **Fixture's funnel should follow the instant-booking archetype:** postcode → bedrooms, bathrooms and frequency (Thumbtack's single-question modal pattern, about 4–5 screens for cleaning) → a curated shortlist of 2–3 vetted cleaners with their weekly slot availability and a fixed price (TaskRabbit's Tasker cards plus Thumbtack's "top 3 matches" framing) → account creation → card authorised but charged after each visit (TaskRabbit).
- Thumbtack's eight steps are a good reference for question order. Ask scope questions first (bedrooms, bathrooms, type), then frequency, then timing, and defer contact details. That defers commitment and makes the progress bar feel short.
- For handyman and repair trades, where prices vary, the Thumbtack/Angi request-and-quote mode is the realistic fallback. Angi shows that both modes (instant-book fixed price vs. request quotes) can sit under one brand. Fixture needs exactly this split: cleaning is instant-book, trades are quote-on-request.

### Gaps
- The TaskRabbit web booking screens were not walked live: the booking deep links need an address and session, and I did not enter one. The steps above come from TaskRabbit's own help centre, not observation.
- Angi's step count and sign-up point in its 2026 flow could not be verified live.
- No public Mobbin or Page Flows annotated flow for Thumbtack, Angi or Homeaglow surfaced in search. Lazyweb lists 76 TaskRabbit app screens (dashboard, search, profile, booking, messaging), but most are behind sign-up — [Lazyweb](https://www.lazyweb.com/company/taskrabbit)

## 4. Visual systems (colour, type, radius, imagery, buttons)

### Takeaway
Thumbtack has the most mature, fully documented system: the public Thumbprint tokens, the custom "Rise" typeface, a navy-and-cyan palette, pill buttons, an 8px card radius and photography-led layouts. TaskRabbit runs a friendly deep-green system on Inter with pill chips. Angi uses coral on the National typeface with square-ish 4px buttons. Homeaglow uses near-black and yellow on Figtree with large radii.

### Cited Findings

**Thumbtack**
- Font: the base font is "Rise, Avenir, Helvetica, Arial, sans-serif" (custom typeface) and the monospace is Source Code Pro — [Thumbprint tokens](https://thumbprint.design/tokens/). Computed H1/H2 on the live homepage: 48px, weight 563 (a variable-font weight). Body text is 16px in #1f2022 — [thumbtack.com computed styles](https://www.thumbtack.com/)
- Type scale: Title 0 is 48px (64px responsive) at line-height 1.05; Title 1 36/48; Title 2 28/36; Title 3 22/24; Titles 4–8 run 20/18/16/14/12. Text 1–4 run 16/14/12/10 at line-height 1.4 — [Thumbprint tokens](https://thumbprint.design/tokens/)
- Colour ramps:
  - Blue 50 #f0faff, 100 #e0f4fe, 200 #b9ebfe, 300 #7cdcfd, 400 #36ccfa, 500 #0cb6eb, 600 #009fd9 (the classic Thumbtack blue), 700 #0175a3, 800 #066286, 900 #0b516f, 950 #07344a
  - Gray 50 #f5f6f6 to 950 #1f2022
  - Green 600 #16855b
  - Indigo, purple, red and yellow ramps also exist
  - [Thumbprint tokens](https://thumbprint.design/tokens/)
- Colours in live use (computed):
  - Primary CTA background is Blue-950 #07344a, with the label in Blue-300 #7cdcfd on category pages and a lighter cyan rgb(179,235,255) ≈ #b3ebff on the homepage hero
  - Links and "More" toggles are Blue-600 #009fd9
  - The "Sign up" text is Blue-700 #0175a3 on Gray-50
  - [live pages](https://www.thumbtack.com/il/chicago/house-cleaning/)
- Radius tokens: 0, 4, 6, 8, 12, 16, 24, and 9999 ("sides" = pill). Live buttons are 9999px pills, 40–42px tall, with 20px horizontal padding. Cards and promos use 8px — [Thumbprint tokens](https://thumbprint.design/tokens/); [live computed styles](https://www.thumbtack.com/il/chicago/house-cleaning/)
- Spacing scale 4/8/12/16/20/24/32/48/64/96/128/256. Shadows run from 100 (0 1px 3px rgba(0,0,0,.1)) to 400 (0 2px 10px rgba(0,0,0,.2)). Live pro cards use no shadow — [Thumbprint tokens](https://thumbprint.design/tokens/)
- Imagery: large editorial architectural photography (homepage hero, category tiles) and circular pro avatars. 37 images and 53 SVG icons were on the homepage at inspection — [thumbtack.com](https://www.thumbtack.com/)
- The design system is layered so teams can adopt only the tokens layer first, and brand tweaks roll out centrally across platforms — [Figma blog](https://www.figma.com/blog/how-thumbtack-structures-their-design-system/); [thumbprint.design](https://thumbprint.design/)

**TaskRabbit**
- Fonts: Inter (via next/font) is used for all UI and headings. The CSS also loads an "ivyPrestoHeadline" serif display face (IvyPresto Headline), which was not used on homepage headings at inspection — [taskrabbit.com CSS](https://www.taskrabbit.com/_next/static/css/e75d108dfe5527f9.css); [computed styles](https://www.taskrabbit.com/)
- Type: H1 55px/800 in dark green #2b4c32. H2 30px/700 in #0a2b14. Section H3 24px/600–700. Chips 16px/600 — [computed styles](https://www.taskrabbit.com/)
- Palette (frequency in homepage HTML):
  - Body ink #1a1e1d and secondary #595c5b
  - Primary brand green #0d7a5f (27 uses), dark green #055240 and #0a2b14
  - Mint surface #ecf7ef and neutral surface #f5f7f6
  - Borders #dadcdb and grey #8a8d8c
  - Link blue #066599, accent yellow #f3c44a, cream #fffce4
  - [taskrabbit.com HTML](https://www.taskrabbit.com/)
- Radius: chips and buttons are 1000px pills, with white fill, dark text and a thin border. Other radii are 4px, 8px and 16px — [taskrabbit.com HTML/computed](https://www.taskrabbit.com/)
- Big Human describes the identity as keeping the friendly light green, adding richer darker hues, a type ramp built for accessibility, display typefaces optimised for digital, and a component library (accordions, tooltips, banners, pop-ups, inputs, buttons) in light and dark modes — [Big Human](https://www.bighuman.com/work/taskrabbit)
- Imagery: warm lifestyle photography of Taskers at work (drill, assembly) plus line icons for category tabs — [taskrabbit.com](https://www.taskrabbit.com/)

**Angi**
- Font: "National, Helvetica Neue, Helvetica, Arial" for everything. H1 48px/700 white on the photo. Section H2 24px/700 in #282827 — [angi.com computed styles](https://www.angi.com/)
- Colours: primary coral CTA rgb(252,86,71) = #fc5647, used on "Sign Up", "Sign me up" and Search. Ink #282827. White surfaces. Mint-green decorative shapes appear on the 404 page — [angi.com computed styles](https://www.angi.com/). Third-party palette sites list #FF6153 coral and #A03027 brick-red, which do not match the live CSS value — [Design Pieces](https://www.designpieces.com/palette/angies-list-color-palette-hex-and-rgb)
- Radius: buttons 4px, inputs 4px, a 9999px pill search bar, and a search button with 0 8px 8px 0 corners on interior pages — [computed styles](https://www.angi.com/)
- Imagery: photo hero with a 32% black overlay and photographic project cards. 65 images on the homepage — [angi.com](https://www.angi.com/)

**Homeaglow**
- Font: Figtree (Google font, self-hosted via next/font) — [homeaglow.com CSS](https://www.homeaglow.com/)
- Colours:
  - Ink #1b1a1a
  - Primary CTA yellow #fed346 (rgb 254,211,70), with a deeper yellow #fdc330 and amber #eca409
  - Creams #fffee7, #fff4bd and #ffeea3 for the gift card
  - Warm greys #b4b0a7, #dddbd9, #f8f8f7 and #3f3d3a
  - Focus-ring blue #3b84e6, success green #118163, error #a2291e
  - [homeaglow.com HTML/CSS + computed](https://www.homeaglow.com/)
- Radius and sizes: CTAs are 9999px pills; the hero "Go" button is 58–60px tall. Inputs are 60px tall with an 8px radius. Cards use 16px, 24px and 12px radii. Headings are 24–28px at weight 600 (the H1 inside the offer card is 28px, so the hero is not type-led). Buttons are 16px/600 — [computed styles](https://www.homeaglow.com/)
- Imagery: real-looking photos of uniformed cleaners, a seasonal illustrated promo bar, and press logos — [homeaglow.com](https://www.homeaglow.com/)

**Handy (legacy)**
- Font: Circular (Lineto). H1 42px weight 300 in #434343. Primary cyan #00cded with a hover cyan #0bb8e3. Secondary green #8cc63f, coral #ff5c5c, amber #ffb600. Buttons have a 5px radius at 18px/400 — [handy.com CSS](https://cache.hbfiles.com/assets/home-c8749ad4d82cc1bd4217f313ad8a2fb838c6fb69a4a1d73e112d9203019ce149.css); [computed styles](https://www.handy.com/)

**Care.com**
- Fonts: Oceanic Grotesk (Medium/Regular), Oceanic Text, NaN Druid Sans. Colours: deep green #025747 (85 uses), #034135 and #377a69; mint #aee9d7 and #64a895; lime #d0f5a3 and #e4ffb8; ink #1e1e1e. Radii 4, 8, 12 and 20px — [care.com/housekeeping HTML](https://www.care.com/housekeeping)

**Molly Maid**
- Inter plus Open Sans, Tailwind-style utility CSS. Navy #071d49, brand blue #3a73b7, utility blue #1c64f2. Radius .5rem dominant (128 uses), 9999px pills (60 uses) — [mollymaid.com HTML](https://www.mollymaid.com/)

**Merry Maids**
- Alexandria plus Borax VF fonts. Green #78be21 and #5ba763, ink #101820, warm grey #4e4b48. 50px pill buttons — [merrymaids.com HTML](https://merrymaids.com/)

**Others**
- Porch: Sharp Sans, blue #2b73de, yellow #ffd451, ink #3d454d — [porch.com CSS](https://cdn.porch.com/v2/assets/main.8af5c091a671aeb8e5e8.css)
- Tidy (2026): Geist plus JetBrains Mono, teal #007e80 and #00a8aa, ink #0f1214 — [tidy.com CSS](https://www.tidy.com/)
- American Home Shield: Onest plus Caprasimo (display serif), blue #182af0, red #f31a1a, cream #f5efd7 — [ahs.com](https://www.ahs.com/)

### Inferences
- Thumbtack is the only US player whose system a designer can rebuild exactly from public documentation: full colour ramps, radius, spacing, shadow and type tokens. That makes it the most practical template to "closely adapt". A UK brand should not copy its navy/cyan pairing or the Rise font. The structure (token tiers, pill CTAs, 8px cards, shadowless list cards, 48/36/28/22 type ramp) transfers cleanly.
- Common ground across the leaders: a single saturated brand colour reserved for the primary CTA; near-black ink (#1a1e1d to #282827) rather than pure black; pill-shaped primary buttons (Thumbtack, TaskRabbit, Homeaglow); 16px body text; photography over illustration in heroes; line icons for category tabs.
- Angi's 4px rectangular buttons and its denser, ad- and content-heavy layout read as older than Thumbtack's and TaskRabbit's pill-and-whitespace systems.

### Gaps
- Exact token documentation for TaskRabbit, Angi and Homeaglow is not public. Their values above are measured from live CSS and computed styles, not from brand guidelines.
- An official Angi brand or press-kit colour specification was not found.

## 5. Multi-category organisation and the provider ("pro") side

### Takeaway
All three multi-category leaders use a two-level taxonomy on the homepage: about 7–14 trade tabs or chips, each opening 4–6 sub-services. Free-text search sits on top. Provider recruitment ranges from TaskRabbit's earnings calculator with a 6-step onboarding list to Angi's single "your service" field and Thumbtack's restricted pro landing.

### Cited Findings
- **Thumbtack taxonomy:**
  - Level 1 (homepage icon tabs, 14): Cleaners, Handymen, Landscapers, Movers, Plumbers, Electrical pros, Painters, HVAC pros, Contractors, Pool & spa, Roofing, Windows & doors, Concrete & masonry, Exterminators
  - Level 2: photo tiles (e.g. 4 under Cleaners)
  - Parallel "project" groupings: Home Maintenance, Home Remodeling, Outdoor Upkeep, Essential Home Services
  - Below that, location-specific category pages (state/city/service URLs), whose filter rails mirror each service's questionnaire
  - [thumbtack.com](https://www.thumbtack.com/); [category page](https://www.thumbtack.com/il/chicago/house-cleaning/)
- **TaskRabbit taxonomy:**
  - Level 1 (icon tabs, 8): Assembly, Mounting, Moving, Cleaning, Outdoor Help, Home Repairs, Painting, Trending
  - Level 2: pill chips (e.g. 6 under Assembly)
  - Service pages list sub-services, e.g. Cleaning includes deep, disinfecting, move-in, move-out, vacation rental, carpet, garage, one-time, car washing, laundry, pressure washing and spring cleaning
  - [taskrabbit.com](https://www.taskrabbit.com/); [taskrabbit.com/services/cleaning](https://www.taskrabbit.com/services/cleaning)
- **Angi taxonomy:** top navigation by area of the home (Interior, Exterior, Lawn & Garden, More), 11 hero chips (Handyperson … Concrete) and project cards by task. Angi says it has 500+ categories — [angi.com](https://www.angi.com/); [Angi How it works](https://www.angi.com/how-it-works)
- **TaskRabbit Tasker recruitment** — [taskrabbit.com/become-a-tasker, live](https://www.taskrabbit.com/become-a-tasker):
  - Hero earnings calculator: pick an area and a category to see an hourly figure (e.g. Help Moving in Albany at $46/hr), then "Get started"
  - IKEA partnership badge
  - Three props: be your own boss with 50+ categories; set your own rates and keep 100% plus tips; grow your business
  - Six numbered onboarding steps: sign up, then continue in the Tasker app; build a profile of services and area; verify identity and business eligibility; pay a $25 registration fee in applicable cities; set a weekly schedule and work area, opting in to same-day jobs; start getting jobs
  - A testimonial and an FAQ
- **Angi pro recruitment:** at signup.angi.com/pro, a single-field hero ("Your Service" with popular chips: Painting, Maid Service, Remodeling, Lawn Care, Handyman), a claim of over 1.5M opportunities on Angi last month, and a phone number in the header. It is pitched as leads, not jobs — [signup.angi.com/pro](https://signup.angi.com/pro)
- **Thumbtack pro side:** thumbtack.com/pro returned an access-restricted page to my browser. The model is pay-per-lead credits with optional subscription and Promote boosts — [thumbtack.com/pro](https://www.thumbtack.com/pro); [Housecall Pro](https://www.housecallpro.com/resources/what-is-thumbtack-how-it-works/). The pro app (Thumbtack for Professionals) is rated 4.42 from 65,254 ratings — [iTunes Search API](https://itunes.apple.com/search?term=thumbtack&entity=software&country=us)
- **Homeaglow cleaner side:** the "Become a cleaner" link sits in the main header, and the consumer page itself repeats that cleaners keep 100% of their rates, even on free cleanings. "Homeaglow for Cleaners" is rated 4.71 from 16,647 ratings, far more ratings than the consumer app (2,857) — [homeaglow.com](https://www.homeaglow.com/); [iTunes Search API](https://itunes.apple.com/search?term=homeaglow&entity=software&country=us)
- **Provider app sentiment:** Tasker by Taskrabbit 3.04 (4,402 ratings); Angi for Pros 3.94 (39,423); Angi Services for Pros (ex-Handy) 4.55 (38,158) — [iTunes Search API](https://itunes.apple.com/search?term=taskrabbit&entity=software&country=us)

### Inferences
- Fixture can launch multi-service with a TaskRabbit-sized level-1 set (about 6–8 tabs: Cleaning, Handyman, Assembly, Mounting, Plumbing, Electrical, Painting, Garden) rather than Thumbtack's 14. Each tab should open 4–6 sub-service chips, with free text above for the long tail.
- TaskRabbit's recruitment page is the best US template for Fixture's cleaner and handyman acquisition: an area plus trade earnings calculator, "keep 100%", a numbered checklist of onboarding steps including the verification step, and an upfront fee disclosure. Angi's and Thumbtack's lead-selling pro pitch does not fit a fixed-slot model.

### Gaps
- No vetting depth for Homeaglow beyond "background-checked" claims was found, and no detailed Thumbtack pro onboarding screens (the pro landing was restricted).
- I found no first-party earnings claim for Thumbtack or Angi pros beyond the Angi "opportunities" count.

## 6. Trust signals and pricing transparency

### Takeaway
Every leader stacks the same trust triad (background checks, a money-back or claim guarantee, verified reviews) and adds a price anchor. Guarantee caps differ: Thumbtack up to $2,500, TaskRabbit up to $1,000, and an unspecified "make it right" from Angi and Handy. Homeaglow is the cautionary case: high on-page trust devices, but hidden membership terms and urgency timers that produce complaints.

### Cited Findings
- **Thumbtack:**
  - A guarantee of up to $2,500 back if the job isn't done as agreed (terms apply)
  - All account owners must pass a criminal background check
  - Rating words plus counts on each card ("Excellent 4.9 (860)"), Top Pro badges, hire counts, "similar jobs near you", response-speed sort, and a reassurance that you get no calls or texts until you message a pro
  - [thumbtack.com](https://www.thumbtack.com/); [category page](https://www.thumbtack.com/il/chicago/house-cleaning/)
- **TaskRabbit:**
  - Taskprotect coverage up to $1,000 for claims
  - Taskers background checked before joining
  - Daily support
  - "Projects starting at $X" anchors on cards and upfront hourly rates
  - Pay after the task is complete
  - [taskrabbit.com](https://www.taskrabbit.com/); [cleaning page](https://www.taskrabbit.com/services/cleaning)
- **Angi:**
  - "Angi Approved" pro screening
  - Reviews verified as coming from real customers
  - Happiness Guarantee
  - Upfront pricing built from millions of past projects
  - On-call support
  - Star ratings with review counts and "from $" national-median prices on homepage cards, with a disclosure footnote
  - [Angi How it works](https://www.angi.com/how-it-works); [angi.com](https://www.angi.com/)
- **Homeaglow:**
  - 4.8 from 4,849 "100% verified" reviews
  - Press logos, background-checked cleaners, an FAQ answering "hidden fees?"
  - Alongside these: a 10:00 countdown timer and a "limited quantities" line on the offer
  - [homeaglow.com](https://www.homeaglow.com/)
  - Reviewers report auto-renewing membership charges, cancellation fees and no-shows; one reviewer cites a BBB "F" rating, unverified — [Trustpilot UK](https://uk.trustpilot.com/review/homeaglow.com?page=7); [Organic Beauty Lover](https://organicbeautylover.com/home/homeaglow-review/). A positive Homes & Gardens review is sponsored content created with Homeaglow — [Homes & Gardens](https://www.homesandgardens.com/solved/homeaglow-review)
- **Handy:** the Handy Happiness Guarantee (they'll work to make it right) and a 7.7M review count in the hero — [handy.com](https://www.handy.com/)
- **Franchises:** Molly Maid has the Neighborly Done Right Promise; Merry Maids has a 5-Star Promise and an FAQ on insurance and bonding — [mollymaid.com](https://www.mollymaid.com/); [merrymaids.com](https://merrymaids.com/)
- **Care.com:** the Care.com Background Check (formerly CareCheck) — [Virginia Tech notice](https://news.vt.edu/notices/hokie-wellness/2026/care-membership.html)

### Inferences
- For Fixture, the strongest pattern to adopt is Thumbtack's specific, capped guarantee stated in one line, plus TaskRabbit's "pay after the visit". Put both next to a per-visit price anchor ("weekly cleans from £X"), with Angi-style disclosure microcopy under the cards.
- Avoid Homeaglow's countdown timers, "limited quantities" claims and buried membership penalties. They are the main source of its complaints, and they are risky under UK consumer law (the CMA's position on fake urgency and drip pricing). Lean on its honest devices instead: the hours-by-home-size chart, verified-review sorting and the "cleaner keeps 100%" message.

### Gaps
- No independent study quantifying the conversion lift of any of these guarantees was found.

## 7. Mobile app vs web emphasis

### Takeaway
All four live leaders are app-centric, and Thumbtack is the strongest by far. Its consumer app is rated 4.89 from about 476k ratings, and its 2024–2026 strategy repositions the app as a home-management hub. TaskRabbit and Angi keep full web booking. Handy has gone app-only, and its app is stagnant. Homeaglow is primarily web-led: its consumer app is new and has few ratings.

### Cited Findings
- iOS ratings (US App Store, queried 20 Oct 2026):

  | App | Rating | Ratings count | Version | Last updated |
  |---|---|---|---|---|
  | Thumbtack: Home Service Pros | 4.89 | 475,941 | 530.0 | 19 Oct 2026 |
  | Taskrabbit – Handyman & more | 4.72 | 45,691 | 7.101.0 | 13 Oct 2026 |
  | Angi: Find Local Home Services | 4.54 | 116,388 | 26.29.0 | 13 Jul 2026 |
  | Care.com: Hire Caregivers | 4.40 | 42,874 | — | — |
  | Homeaglow | 4.74 | 2,857 | 1.2.0 | 16 Oct 2026 |
  | Handy.com | 4.15 | 28,876 | — | 13 Oct 2025 |
  | TIDY | 3.72 | 1,107 | — | — |

  - [iTunes Search API](https://itunes.apple.com/search?term=thumbtack&entity=software&country=us)
- Thumbtack's homepage closes with a "one app you need" block, and its 2024 relaunch framed the app as the home's operating hub — [thumbtack.com](https://www.thumbtack.com/); [Business Wire 2024](https://www.businesswire.com/news/home/20240402253139/en/One-App-for-Your-Home-Introducing-a-New-Thumbtack-for-a-New-Generation-of-Homeowners)
- Angi's 2021 rebrand made the mobile app "home base", and the CEO described it as a remote control for the home — [Marketing Dive](https://www.marketingdive.com/news/mobile-app-is-home-base-as-angies-list-rebrands-to-angi/597613/). In 2026 Angi also distributes through ChatGPT — [Nasdaq](https://www.nasdaq.com/press-release/angi-launches-angi-app-chatgpt-2026-03-04)
- TaskRabbit pushes new Taskers to the app to finish registration, but clients can book on web — [become-a-tasker](https://www.taskrabbit.com/become-a-tasker); [TaskRabbit support](https://support.taskrabbit.com/hc/en-us/articles/210861763)
- A 2022 UX critique of the TaskRabbit app cited poor app ratings at the time (1.5/5 on the platforms the author checked). The current App Store rating of 4.72 suggests that has since improved — [UX Breakdowns, Aug 2022](https://uxbreakdowns.substack.com/p/how-taskrabbit-could-make-their-mobile); [iTunes Search API](https://itunes.apple.com/search?term=taskrabbit&entity=software&country=us)

### Inferences
- Fixture can be web-first at launch, as TaskRabbit and Homeaglow both still convert first-time customers on the web. A recurring relationship (a weekly slot, rescheduling, chat with your cleaner, rating) is where an app earns its place, as Thumbtack's and Angi's app-hub repositioning shows.

### Gaps
- Google Play ratings and app-versus-web traffic splits were not retrieved.

## 8. What design critics, UX case studies and conversion studies say

### Takeaway
Public, rigorous design criticism of these services is thin. There are agency case studies (Big Human for TaskRabbit), design-system write-ups (Figma on Thumbtack's Thumbprint), one independent TaskRabbit app critique from 2022, and press coverage of Thumbtack's 2024 and 2026 redesigns. I found no Baymard, Built for Mars, Mobbin-annotated or Page Flows teardown specific to these services.

### Cited Findings
- Figma's write-up on Thumbprint describes a layered system (tokens, then components) that lets teams adopt incrementally and roll out brand changes centrally — [Figma blog](https://www.figma.com/blog/how-thumbtack-structures-their-design-system/)
- Thumbtack's 2026 job postings mention an evolving brand system (iconography, motion language, "moments of delight") being carried into partner and in-product experiences. They also describe Customer Growth designers working on A/B-tested conversion improvements — [Thumbtack Partnerships designer posting](https://job-boards.greenhouse.io/thumbtack/jobs/7350864); [Customer Growth posting](https://boards.greenhouse.io/thumbtack/jobs/6756461)
- Thumbtack's Head of Product Experience discussed its app redesign: broadening from hiring a pro to a single app for all home needs, rolled out through experiments on a small share of customers — [Airship podcast](https://airship.com/?p=40519)
- Big Human's TaskRabbit work covered editable scoping questions, Tasker recommendations grouped by budget and experience, a task dashboard, cost-breakdown task pages, and an accessible palette and type ramp. No results metrics were published — [Big Human](https://www.bighuman.com/work/taskrabbit)
- UX Breakdowns (Aug 2022) criticised:
  - TaskRabbit's Tasker search for cognitive overload
  - Out-of-context banners
  - Weak card hierarchy, recommending shadows and clearer separation
  - A filter icon used for sort
  - Missing ratings on cards
  - Reviews dominating profile space
  - No pre-booking messaging
  - Missing trust content
  - [UX Breakdowns](https://uxbreakdowns.substack.com/p/how-taskrabbit-could-make-their-mobile)
- Lazyweb catalogues 76 TaskRabbit app screens across dashboard, search, profile, booking and messaging, mostly gated — [Lazyweb](https://www.lazyweb.com/company/taskrabbit)

### Inferences
- The 2022 critique's points (ratings on cards, clear card hierarchy, messaging before booking) are now visibly addressed by Thumbtack's 2026 pro cards: rating word plus score, badges, "Online now" and a review snippet. Fixture's provider card should include all of these from day one.

### Gaps
- No Baymard Institute research specific to home-services booking was found. Its general checkout and form guidance would apply but is not service-specific.
- No Built for Mars, Really Good UX or Page Flows teardown of Thumbtack, Angi, TaskRabbit or Homeaglow surfaced in searches. The search index may not cover gated libraries; checking Mobbin and Page Flows directly with an account would close this.
- No designer-authored Medium, Behance or Dribbble case study from Thumbtack, Angi or Homeaglow staff was found.

## 9. Ranked verdict: best-designed US service for a multi-service local marketplace

### Takeaway
1. **Thumbtack** is the best-designed US home-services marketplace in 2026 and the best single service for Fixture to adapt visually and structurally.
2. **TaskRabbit** is the best model for the actual booking mechanics, since Fixture is instant-book with named self-employed providers, and it also operates in the UK.
3. **Angi** is third: its dual instant-book and quote model is the closest structural match for cleaning plus trades.
4. **Homeaglow** is the reference for cleaning-only conversion tactics, used selectively.

### Cited Findings (basis for the ranking)
- **Thumbtack:** a public, complete token system (colour ramps, radius, spacing, type, shadow) — [Thumbprint](https://thumbprint.design/tokens/). The highest consumer app rating at 4.89 from 475,941 ratings — [iTunes Search API](https://itunes.apple.com/search?term=thumbtack&entity=software&country=us). A clean homepage hierarchy (free-text plus zip, reassurance microcopy, stats, 14-trade tabs, value-prop triad with a capped guarantee). An 8-step single-question request modal with a progress bar and late contact capture. Information-rich pro cards — [thumbtack.com](https://www.thumbtack.com/); [category page](https://www.thumbtack.com/il/chicago/house-cleaning/). Redesigns in 2024 (one app) and 2026 (AI guided description) — [Business Wire 2024](https://www.businesswire.com/news/home/20240402253139/en/One-App-for-Your-Home-Introducing-a-New-Thumbtack-for-a-New-Generation-of-Homeowners); [Business Wire via Joplin Globe 2026](https://www.joplinglobe.com/region/national_business/thumbtack-introduces-ai-powered-experience-to-reinvent-how-homeowners-care-for-their-homes/article_5bb9e5b8-e863-5572-a61f-5c951b2eebdd.html)
- **TaskRabbit:** instant booking of an individual worker chosen by price, skills and reviews, with pay after completion and recurring cleaning — [TaskRabbit support](https://support.taskrabbit.com/hc/en-us/articles/210861763); [cleaning page](https://www.taskrabbit.com/services/cleaning). A clear 8-tab taxonomy with pill chips and "starting at" price anchors — [taskrabbit.com](https://www.taskrabbit.com/). The best provider recruitment page (earnings calculator, six steps, fee disclosure) — [become-a-tasker](https://www.taskrabbit.com/become-a-tasker). App rating 4.72 (45,691). UK presence — [taskrabbit.com header](https://www.taskrabbit.com/)
- **Angi:** instant-book upfront pricing alongside quote requests under one brand, 500+ categories, and price-anchored project cards with disclosure — [Angi How it works](https://www.angi.com/how-it-works); [angi.com](https://www.angi.com/). Older-feeling visual system (4px rectangular buttons, content- and email-capture-heavy page) — [computed styles](https://www.angi.com/). App rating 4.54 (116,388).
- **Homeaglow:** the strongest single-offer cleaning hero (photo plus overlapping offer card plus zip gate) and a useful hours-by-home-size chart, offset by urgency timers and membership terms that generate complaints — [homeaglow.com](https://www.homeaglow.com/); [Trustpilot UK](https://uk.trustpilot.com/review/homeaglow.com?page=7)
- **The rest:**
  - Handy: web booking discontinued; app last updated Oct 2025
  - Care.com: paywalled directory
  - Molly Maid / Merry Maids: franchise quote and phone lead-gen
  - Tidy: pivoted to AI property management
  - Porch: pivoted to insurance
  - Frontdoor: warranty
  - MaidThis: franchise; site not inspectable
  - [handy.com](https://www.handy.com/); [tidy.com](https://www.tidy.com/); [porch.com](https://porch.com/); [frontdoorhome.com](https://www.frontdoorhome.com/)

### Inferences
- **Full ranking (design quality plus conversion design, for a multi-service local marketplace):**
  1. Thumbtack
  2. TaskRabbit
  3. Angi
  4. Homeaglow (single-service)
  5. Handy (legacy, web defunct)
  6. Care.com
  7. Merry Maids
  8. Molly Maid
  9. Not ranked as marketplaces: Tidy, Porch, Frontdoor/AHS and MaidThis (pivoted, wrong model, or not inspectable)
- **Why Thumbtack first:** it is the most coherent, documented and current system. Its information architecture scales to 14+ trades without clutter, and its request modal is a ready blueprint for Fixture's scoping questions. Its pro cards are the richest trust component in the market. The design debt is low: one ink, one CTA colour, pill buttons, generous whitespace and editorial photography.
- **Where Fixture must deviate from Thumbtack:** Thumbtack is a lead-and-quote marketplace, so its final step is "message a pro". Fixture sells a fixed recurring slot with a known price. The end of the funnel should therefore borrow TaskRabbit's mechanics: show a shortlist of named, vetted cleaners with their price and open weekly slots, then book, then authorise the card, then charge after each visit. For trades with variable scope, use Angi's "instant book or request a quote" split.
- **Practical recommendation for the cross-country comparison:** Thumbtack is the US candidate for "single best-designed service". The adaptation spec should be:
  - Thumbtack's homepage, information architecture, tokens and pro card
  - TaskRabbit's booking and recruitment flows
  - Angi's price-anchor cards
  - Homeaglow's home-size-to-hours helper, without its dark patterns
- **Main risk of copying any of these closely:** they are US zip-and-dollar flows with US trust conventions (background checks, the guarantee amounts). Fixture needs UK equivalents: DBS checks, public liability insurance, right-to-work checks, and a £ guarantee cap.

### Gaps
- The ranking is my judgment from inspecting live pages and reading first-party documentation. No published conversion-rate benchmark compares these services.
- Thumbtack's 2026 AI guided flow is not yet fully rolled out and was not observed end to end. Neither was the post-booking area (dashboard, rescheduling, chat) of any service, which matters a lot for a recurring-slot product.
