# Polish home-services marketplaces and cleaning-booking platforms: design teardown (state as of 20 Oct 2026)

Method note: most findings come from loading the live sites on 20 Oct 2026. I downloaded the HTML and CSS and counted colour, radius and font frequencies, read computed styles in a 1366x900 browser, and walked each booking or request funnel up to (never past) the contact or payment step. Where a citation is a site URL with "observed", it means I saw it on the live page that day. No request, order or contact data was submitted anywhere. Hex values are from the live CSS or computed styles unless marked "approx".

## 1. Which services exist and are active in 2026 (status check)

### Takeaway
Fixly, Oferteo, CleanWhale, Stepapp and Pozamiatane are all live and taking orders in October 2026. Sprzatnij.pl, Clean2Go, ZlecenieGo and Pani Ząbek no longer resolve (NXDOMAIN), helpling.pl fails DNS, and I found no evidence Helpling ever ran a Polish operation. Oferia.pl now redirects to Leroy Merlin. The two relevant cleaning brands that the brief did not list are **CleanWhale** (Warsaw-based, multi-city, multi-service) and **Stepapp** (Warsaw/Wrocław/Poznań subscription cleaning).

### Cited Findings
- **Fixly.pl (OLX Group): active.** The homepage title claims 589,038 contractors, the H1 line shows an average rating of 4.7 and "2,514 online now", and the cleaning category shows reviews dated 16–17 Oct 2026 — [fixly.pl](https://fixly.pl/), [fixly.pl/kategoria/sprzatanie-mieszkan](https://fixly.pl/kategoria/sprzatanie-mieszkan) (observed). Since 15 Nov 2025 the operator has been a separate company, FIXLY sp. z o.o., within OLX — [Kydi](https://kydi.pl/baza-wiedzy/fixly-dla-wykonawcow-cennik/). The provider app v2.60.1 was updated around 29–30 Apr 2026 — [AppBrain](https://www.appbrain.com/app/fixly-dla-wykonawc%C3%B3w/com.fixly.android.provider).
- **Oferteo.pl: active.** Its advice articles are dated 04.05.2026, and the cleaning page is titled "Najlepsze oferty 2026" with a review dated 20 Oct 2026 — [oferteo.pl](https://www.oferteo.pl/), [oferteo.pl/sprzatanie-domu](https://www.oferteo.pl/sprzatanie-domu) (observed). It has operated since 2008 according to a comparison blog — [digad.pl](https://digad.pl/oferteo-fixly-cennik-koszt-zlecenia/) (a competitor-adjacent blog, so treat with caution).
- **CleanWhale (cleanwhale.pl): active.** CSS is versioned "20261017-cleaner-profile-v2", meaning it was deployed 17 Oct 2026, and the order calendar shows live slots for Oct–Nov 2026 — [cleanwhale.pl](https://cleanwhale.pl/), [order page](https://cleanwhale.pl/order/1/1/once-a-week) (observed). Clean Whale Sp. z o.o. is registered in Warsaw. Company materials say it started as a project in Minsk in 2016 and has operated in Poland since 2019, while LinkedIn says it was founded in 2020 (a conflict) — summarised from [LinkedIn](https://pl.linkedin.com/company/cleanwhale-global) and [cleanwhale.pl/en/about](https://cleanwhale.pl/en/about). Its city menu lists dozens of Polish cities plus Plzeň, Latvia and New York, and the footer has an "open a CleanWhale franchise in your city" link — [cleanwhale.pl/become-partner](https://cleanwhale.pl/become-partner) (observed).
- **Stepapp (stepapp.pl and app.stepapp.pl): active.** The booking app's city picker offers only Poznań, Wrocław and Warszawa — [app.stepapp.pl](https://app.stepapp.pl/service/standardowe) (observed) — although SEO pages for Kraków still exist — [stepapp.pl/krakow](https://stepapp.pl/krakow/). It is a Polish-Swedish startup founded by Thomas Werner and Jakub Mocarski, backed by Smok Ventures (pre-seed) and a 2.2M zł seed round — [MamStartup](https://mamstartup.pl/smok-ventures-zainwestowal-w-startup-oferujacy-uslugi-sprzatajace-na-abonament/), [Forbes.pl](https://www.forbes.pl/biznes/stepapp-z-22-mln-zl-finansowania-zainwestowali-min-smok-ventures-i-zalozyciele/6t3cnhk). The footer shows KRS 0000896336 — [app.stepapp.pl](https://app.stepapp.pl/service/standardowe) (observed).
- **Pozamiatane.pl: active but on a legacy stack.** The order form defaults to 21/10/2026 and prices 2h at 165 zł — [pozamiatane.pl/orders/new?city=waw](https://pozamiatane.pl/orders/new?city=waw) (observed). It launched in March 2015 in Warsaw at 30 zł/h, founded by Jakub Łączkowski — [Spidersweb, Aug 2016](https://spidersweb.pl/2016/08/pozamiatane.html).
- **Sprzatnij.pl, clean2go.pl, zleceniego.pl, panizabek.pl:** DNS returned "Non-existent domain" on 20 Oct 2026, and **helpling.pl** returned "Server failed" (my nslookup and curl, 20 Oct 2026). A search found no Polish Helpling operation; Helpling's documented closures were in Spain, Brazil, Sweden and Canada — [novobrief](https://novobrief.com/?p=3831), [startbase](https://www.startbase.com/news/helpling-uebernimmt-konkurrenten-call-jeffrey/).
- **Oferia.pl** now redirects to leroymerlin.pl (observed by curl). Leroy Merlin Polska bought oferia.pl from the Allegro group in April 2014 — [Bankier.pl](https://www.bankier.pl/wiadomosc/Firma-Leroy-Merlin-Polska-kupila-serwis-www-oferia-pl-3101120.html). A different site, oferia.com.pl, is now a separate 2026 entrant that blogs about Fixly and Oferteo — [oferia.com.pl](https://oferia.com.pl/pl/blog/fixly-oferteo-useme-oferia-porownanie-platform-zleceniowych-2026).
- **Booksy** has a "Sprzątanie domu" category, but Warsaw shows only 10 listings among beauty categories. It is marginal for home services — [booksy.com/pl-pl/s/sprzatanie-domu/3_warszawa](https://booksy.com/pl-pl/s/sprzatanie-domu/3_warszawa) (observed).
- **Useme** is a freelancer invoicing platform ("work without a company, issue invoices"), not a home-services marketplace — [useme.com](https://useme.com/pl/) (observed). **Fachowcy.pl** and **Zlecenia.pl** are thin text and SEO pages with no product flow — [fachowcy.pl](https://www.fachowcy.pl/), [zlecenia.pl](https://www.zlecenia.pl/) (observed). **mojfachowiec.pl** is a domain for sale — [aftermarket redirect](https://www.aftermarket.pl/domena/mojfachowiec.pl/) (observed).
- Small cleaning-app sites exist: **CLEANLO** (calls itself "the first app in Poland" for ordering cleaning) — [cleanlo.pl](https://cleanlo.pl/) — and **CLEAN APP** (aggregates cleaning firms, 4.9 average rating claim) — [clean-app.pl](https://clean-app.pl/). Both are marketing sites only (observed). **Greensage** is a single Warsaw cleaning company with a modern site — [greensagecleaning.pl](https://greensagecleaning.pl/). **LocaYo** is a 2026 entrant that charges nothing per reply — [locayo.app](https://www.locayo.app/pl/blog/fixly-czy-oferteo-czy-locayo-gdzie-szukac-fachowca-2026).

### Inferences
- The Polish market splits into two archetypes that map onto Fixture's two halves:
  - **Quote and lead-gen marketplaces for all trades:** Fixly and Oferteo. There is no price up front and providers pay per lead.
  - **Instant-price managed cleaning platforms:** CleanWhale, Stepapp and Pozamiatane. These show a fixed price and take the booking online.
- Only CleanWhale bridges the two archetypes with fixed-price handyman bookings, which makes it the closest Polish analogue to "Fixture multi-service from day one".
- The disappearance of several 2015–2019 cleaning startups (Sprzątnij, Clean2Go and others) matches a pattern of consolidation into a few funded operators.

### Gaps
- I could not confirm when Sprzatnij.pl, Clean2Go and Pani Ząbek closed; no closure press was found. I did not query KRS records.
- CleanWhale's founders are only partly identified (a LinkedIn CTO/co-founder named Ilya Shyla) — [LinkedIn](https://pl.linkedin.com/company/cleanwhale-global). I found no independent revenue or volume data.

## 2. Homepage structure, section by section

### Takeaway
The cleaning platforms put the price calculator or "order" CTA in the hero:
- CleanWhale uses room and bathroom steppers.
- Stepapp uses a single CTA.
- Pozamiatane uses a postcode field.

The trade marketplaces put search plus a category grid in the hero and surround it with live activity feeds and big counters (Fixly, Oferteo). CleanWhale's and Oferteo's pages are very long and SEO-heavy (14,012 px and 8,483 px). Fixly's is compact (2,512 px).

### Cited Findings

#### Fixly — [fixly.pl](https://fixly.pl/) (observed; page height 2,512 px at 1366 wide)
1. **Header (70 px):** a solid yellow square logo block on the left. Nav on the right: "Usługi" dropdown, "Moje zapytania", "Zaloguj się", and "Fixly dla wykonawców" at the far right. On mobile, the header holds the logo, an inline search field and a hamburger menu.
2. **Promo carousel:** a full-width rounded card with a photo on the left, a yellow panel with one line of copy, and a round arrow button. It has three slides (made-to-measure furniture, flat renovation, appliance hook-up) and dot pagination.
3. **Hero, left column:** the H1 runs over two lines. Below it is a stat line (589,038 contractors, average 4.7 with a star, 2,514 online now), then a search input ("Wyszukaj usługę, której potrzebujesz…") with a yellow square magnifier button.
4. **Hero, right column:** a live activity feed component with cards such as "X rated Y for service Z, Excellent!", "N contractors wrote to X about tile laying" and "X added a request", each with a timestamp and town. It auto-scrolls and has a "Dalej" control.
5. **Category grid:** 20 top-level categories in 3 columns, each with a blue line icon and a blue text link: Budowa domu, Elektryk, Hydraulik, Malarz, Meble i zabudowa, Motoryzacja, Ogród, Organizacja imprez, Projektowanie, Remont, Sprzątanie, Szkolenia i języki obce, Transport, Usługi dla biznesu, Montaż i naprawa, Usługi finansowe, Usługi prawne i administracyjne, Usługi zdalne, Zdrowie i uroda, Złota rączka. On mobile it becomes a full-width list with icon, label and chevron rows.
6. **"Most popular services" carousel:** each card shows a lifetime request count, for example appliance repair 242,340, flat renovation 221,883 and home cleaning 176,488.
7. **Three value props:** Nie musisz szukać / Polecamy polecanych / Cenimy Twój czas.
8. **App download block,** then blog posts, then a footer with useful links, help and company data.

#### Fixly category page (the real landing page from SEO) — [fixly.pl/kategoria/sprzatanie-mieszkan](https://fixly.pl/kategoria/sprzatanie-mieszkan) (observed)
- **Hero:** a full-bleed photo (a mop on a floor) under a dark overlay, with a small category chip (icon plus "Sprzątanie") and a centred H1.
- **Location bar:** a white bar with a pin icon, a "Wybierz lokalizację" dropdown that preloads the top 8 cities, and a yellow "Znajdź wykonawcę" button.
- **Four stat tiles with line icons:**
  - 75,104 contractors, rated 4.8 from 7,316 reviews.
  - "Price: learn the cost from the contractor" (no price shown).
  - Contractors have 24 hours to contact you.
  - Typical wait for the first message is 11 min.
- Activity feed on the right, then a reviews carousel. Each review card shows the contractor's name and city, the reviewer, a date and a "Fixly review" tag.

#### Oferteo — [oferteo.pl](https://www.oferteo.pl/) (observed; 8,483 px)
1. **Hero (640 px):** a dark interior photo (#1A1A1A base) behind a centred translucent white card. The card holds the H1 "Otrzymaj oferty od firm", a one-line scope statement (from house building to business services, finance, beauty, education), a search input ("Jakiej usługi / produktu szukasz?") and an orange pill "Porównaj oferty". Below sit a shield-icon link "Zlecasz bezpiecznie z Ochroną Zlecających" and a live ticker of the form "a company wrote to a requester…".
2. **Category browser** ("Znajdź Wykonawcę do Twojego zlecenia") with "Pokaż podkategorie" accordions per top-level group: estate agency, for the home, suppliers for business, and so on.
3. **Counter strip:** 24,455,287 offers submitted, 13,706,926 requesters, 796,090 sellers, plus a live "2 minutes ago a company sent an offer" line.
4. **"Jak działamy?"** in 3 steps on a grey #F2F2F2 band: tell us what you need, we notify matching firms, interested firms send free offers.
5. Company reviews, then "Sprawdź aktualne zlecenia" (a job board aimed at providers, 1,794 px tall).
6. A savings claim (80% of time, 30% of budget), buyer testimonials, provider testimonials, a city list, brand logos, and advice articles.
- Bands alternate white and #F2F2F2.

#### Oferteo category page — [oferteo.pl/sprzatanie-domu](https://www.oferteo.pl/sprzatanie-domu) (observed; 16,340 px)
- **Hero:** a cleaner photo with a white card titled "Sprzątanie mieszkań: Najlepsze oferty 2026", a "W jakim rejonie…" location input and a "Sprawdź" button.
- 3-step strip.
- **Firm ranking:** "ranking of 32,560 firms", average 4.89 from 16,551 reviews.
- **Filter sidebar:** verified firm, has a project gallery, has reviews, chosen by 25/50/75/100+ requesters, rating thresholds, years of experience, response time under 1/4/8 h.
- **Price-range widget:** average cost 754–1,239 zł net, average 997 zł, on a "cheap → expensive" scale, with a "Wyceń swój projekt" CTA.
- "Promowani Wykonawcy" cards with "Zapytaj o ofertę" buttons.
- Anonymised recent requests that expose the full questionnaire answers.

#### CleanWhale — [cleanwhale.pl](https://cleanwhale.pl/) (observed; 14,012 px)
1. **Header (72 px, white):**
   - Left: whale logo, language switch (14 languages, including PL, UA, RU, BY, EN, CZ, DE, Hindi and Chinese per the [partner page](https://cleanwhale.pl/become-partner)), city picker "Warszawa", messenger icons.
   - Centre: a row of service chips with small icons (Sprzątanie, Mycie okien, Pranie mebli, Złota rączka, Poremontowe, "Więcej usług ▾").
   - Right: a gift icon ("cleaning as a gift"), "Konto osobiste" and a hamburger.
2. **Hero (900 px):**
   - A full-bleed bright living-room photo.
   - A dark pill "✦ Zamów przez AI" with chips for Claude, ChatGPT, Siri and Głos (voice). This "AI Hub" offers install-in-ChatGPT, add-to-Claude and Siri ordering.
   - A large two-line H1 and a subline saying kitchen, bathroom, rooms and hallway are included.
   - An inline calculator: a white bar with [– 1 pokój +] [– 1 łazienka +] and a blue "Policz koszty" button. On mobile the steppers stack full-width, and a green round chat bubble floats bottom-right.
3. **Reviews carousel** (591 px): first-name review cards with "Zobacz opinie".
4. **USP row:**
   - Fixed price that depends on room count, not m².
   - Pay by card after the cleaning.
   - Insured.
   - Cleaners bring all supplies and equipment.
5. **Pricing block** ("Ile kosztuje…"): frequency tabs (-20% weekly, -15% fortnightly, -10% monthly, one-off) and three cards (1-room 146.92 zł, 2-room 178.92 zł, 3-room 210.92 zł at the weekly price), each with "Zamów sprzątanie". Prices include "CleanWhale Protect" at 3.00 zł per order.
6. **"What does the cleaning include"** as tabs per room (room, hallway, kitchen, bathroom) with checklists.
7. **"All our services" grid** (1,625 px) of about 30 services: flat cleaning, post-renovation, windows, upholstery, Złota rączka (handyman), plumbing emergency, pest control, wall painting, moving, drone washing, space organising, post-fire and post-death cleaning and more. Below it is an add-on price list.
8. City SEO text, then FAQ (payment by card, cash, Apple Pay or Google Pay), then a long SEO article (2,927 px).
9. "Nasi partnerzy / Programy bonusowe" (B2B employee benefit), a district link list, "Działamy w całej Polsce" (city list) and the blog.

#### Stepapp — [stepapp.pl](https://stepapp.pl/) (observed; 11,096 px; WordPress + Elementor)
1. **Header:** wordmark, Usługi, O nas, Opinie, Praca u nas, PL/EN/UA flags, phone 22 12 255 22, "Zaloguj się", and a navy "Zamawiam" button.
2. **Hero:**
   - A large pale-blue rounded panel.
   - Two rating lines: Google 4.8/5 (400 reviews) and a star with 4.9/5 (20,000+ reviews).
   - The H1 is set in two lines: a bold roman first line, then an italic second line ("…bez kiwnięcia palcem.").
   - A one-line subline: professional, verified, insured, order online in 3 minutes.
   - A small purple tag "-30 zł z kodem …" docked on top of the navy CTA "Zamów sprzątanie →".
   - Three blue checkmarks: always the same trusted person; punctual and thorough; liability insurance up to 1,000,000 zł.
   - A video tile.
3. A B2B strip linking to the companies offer.
4. **Social proof:** 4.95/5 from 20,000+ reviews, "we clean 2,000+ homes and offices a month", review cards.
5. **"Why 9 in 10 clients stay with us for years"**, four checkmarked reasons: a fixed person rather than random visits; cleanliness rather than a checklist; clear rules and a fixed price; a relationship.
6. **Services cards:** cleaning "from 45 zł/h", for companies, general cleaning, windows, upholstery, garden.
7. **"3 simple steps":** book online (3 min), meet your cleaner, enjoy.
8. **Customer stories:** video plus long case-study narratives for four personas (a retiree, a tattoo studio, a hybrid-working professional, a business couple).
9. **Trust block** ("Your home in safe hands"):
   - Verified staff: trained, with background and experience checked, and "the only ones in Poland not using intermediaries".
   - Discretion rules.
   - OC insurance of 1,000,000 zł per order.
10. FAQ on a light lilac tint (rgba(229,229,238,.28)), then "Why Stepapp was founded" (grey economy and staff rotation), then press logos.
11. **Recruitment band:** full navy #000054, addressed to women ("Gotowa zostać profesjonalistką…"), with a horizontal scroller and "Chcę dołączyć do Stepapp".
12. Contact, then a black (#000) footer with app download, live-chat hours and "secure payments".

#### Pozamiatane — [pozamiatane.pl](https://pozamiatane.pl/) (observed; 3,480 px)
- **Header:** coral logo, Dla firm, Cennik, Rodzaje sprzątania, Kontakt, a coral "Zaloguj" button and a PL language switch.
- **Hero:** white. Five stars with "Ponad 20 000 opinii", a centred H1 "Odpocznij, my zrobimy resztę!", a postcode input next to a coral "Sprawdź koszty sprzątania" button, and a lifestyle photo band underneath (living room with teal armchairs).
- **Cleaning-type cards:** standard (from 2h), general (from 4h), office. Each has "Wybierz" and "Rozwiń"; expanding shows per-room scope lists plus "what we don't do".
- **Trust row:** OC insurance of 1 mln zł, secure online payments, trusted and verified cleaners.
- "3 proste kroki", a quality and safety block (cleaners work legally, references and background checked), then customer reviews.

### Inferences
- **The best homepage pattern for Fixture:**
  - CleanWhale's hero calculator: instant price intent above the fold, with no free-text search needed.
  - Stepapp's calm hero hierarchy: rating proof, then a two-tone headline, then one CTA, then three checkmarks.
  - Fixly's category grid as the multi-service entry.
- Fixly and Oferteo's "live activity feed" and counters are strong liquidity signals for a big marketplace. A new Birmingham marketplace cannot fake them honestly, so Fixture should not copy them until it has real volume.

### Gaps
- I did not capture full-page screenshots of every section, so section heights come from DOM measurements. I did not check Stepapp's hero video content.

## 3. Booking or request funnel, step by step

### Takeaway
- **Instant fixed price:**
  - CleanWhale: price shown from the homepage, all on one long page with a sticky summary, guest checkout, and payment after the cleaning.
  - Stepapp: m²-based live price, multi-step app.
  - Pozamiatane: hour-based price.
- **Quotes:**
  - Fixly: a 10-screen modal wizard, no price, then SMS or e-mail contact. Providers respond, typically within about 11 minutes.
  - Oferteo: a similar questionnaire, then offers.
- Measured on actual inputs, CleanWhale is the shortest route to a priced, booked slot.

### Cited Findings

#### CleanWhale (instant price, single page) — [cleanwhale.pl/order/1/1/once-a-week](https://cleanwhale.pl/order/1/1/once-a-week) (observed)
- **Entry:** the homepage steppers (rooms, bathrooms) and "Policz koszty" deep-link to /order/{rooms}/{baths}/{frequency}, so the price is set before the order page loads.
- **Layout:** a 3-segment progress bar (1 services, 2 address and contact, 3 payment), but every step sits on one scrolling page. A sticky right summary card holds the service description, an estimated duration ("3 godziny"), a promo-code field, a referral link, a "CleanWhale Protect" badge (damage cover up to 10,000 zł), the struck-through and discounted price, and a full-width blue "Zamawiam" button.
- **Sections in order:**
  1. "Wprowadź swój adres" in a yellow-highlighted box, so prices can be checked for the area.
  2. Cleaning type: three cards.
     - Standard.
     - Gruntowne: badge "NAJPOPULARNIEJSZE"; all extras plus 1 hour plus 2 cleaners.
     - Move-out.
  3. Flat: room and bathroom steppers; kitchen vs kitchenette (kitchenette -10 zł); detached house ×1.2.
  4. "Wybierz wykonawcę": "no preference", "experienced cleaner" (×1.2), or a grid of named cleaner cards. Each card shows a first name, number of completed orders (for example 1,212), a 5.0 rating and a ×1.2 price tag, and one shows an hourly 88 zł/h.
  5. Calendar month grid with per-day discount badges ("dzisiaj -10%", -15%, -20% on low-demand days) and time chips from 7:30 to 20:00.
  6. Frequency cards: weekly -20% 146.92 zł; fortnightly -15% 155.92 zł; monthly -10% 164.91 zł; one-off 182.90 zł shown with a sad-face emoji. A note says the subscription can be cancelled or moved at any time.
  7. Add-ons grid with struck-through "was" prices (oven 32/40 zł, cooker hood, inside kitchen cupboards 52/65, fridge 32/40, windows 32/40, ironing 40 zł/h, extra hours 36 zł/h, laundry load 40/50, vacuum hire 28 zł, and others).
  8. Address details: house no., flat, staircase, floor, intercom code.
  9. Contact: name, phone (+48), e-mail.
  10. Comment field labelled "Asystent AI": AI reads the comment and suggests add-ons, which are added only after confirmation.
  11. Invoice-for-company toggle.
  12. Payment method: cash, card/Apple Pay/Google Pay, bank transfer, BLIK, Klarna in 3 instalments (48.97 zł/month), Revolut Pay.
  13. Terms and marketing consents, then "Zamawiam za 146.92 zł".
- **No account creation is required** before ordering; the contact fields act as guest checkout (observed). The homepage USP says payment happens after the cleaning — [cleanwhale.pl](https://cleanwhale.pl/) (observed). A search summary adds that the next visit can be cancelled up to 16 h ahead with no prepayment — [cleanwhale.pl/en/order](https://cleanwhale.pl/en/order).
- **Same engine for handyman:** [cleanwhale.pl/handyman](https://cleanwhale.pl/handyman) (observed).
  - A private/company toggle and a minimum order of 120 zł.
  - An itemised menu grouped by trade (plumbing, building, locksmith…), with a +/– stepper and fixed price on every line. Examples: tap replacement 120 zł, sink siphon 72 zł, washing-machine hook-up 120 zł, bathroom fan 60 zł, toilet fitting 192 zł, drain cleaning 240 zł, curtain rail from 96 zł, shelf or mirror from 48 zł, picture hanging from 48 zł.
  - The same provider-specific calendar follows (it shows that provider's free slots, or you pick another provider or "any").

#### Stepapp (instant price by m², app-style multi-step) — [app.stepapp.pl/service/standardowe/configure](https://app.stepapp.pl/service/standardowe) (observed)
- **Header:** back chevron, wordmark, city picker, PL, a "Czat" pill (#CCCCDD, fully rounded) and a "Menu" pill. A 2-segment progress bar sits under it.
- **Step 0:** a "Wybierz miasto" modal with Poznań, Wrocław, Warszawa, "Zmień kraj" (change country) and "Zaproponuj miasto" (suggest a city).
- **Step 1, configure (one long form):**
  - Area in m².
  - Address: full street name, used to check availability.
  - "Jak często?" as a 2×2 tile grid: every 4 weeks -15%; weekly -15% "same person" with a salmon "Polecane" corner ribbon; fortnightly -15% "same person" with a "Polecane" ribbon; one-off -10%. Discount lines carry 🔥.
  - Supplies: Stepapp brings them for +5 zł, or "I have my own" for free.
  - Pets: yes/no.
  - Extras: bed-linen change +10 zł/bed, windows +30 zł/window, microwave +19 zł, fridge +39 zł, "more extras".
  - Notes.
- **Sticky bottom bar:** live price (146 PLN at 0 m², 207 PLN at 50 m², 276 PLN at 90 m² in my test), a "szczegóły" link and a full-width navy "Dalej".
- **Right rail:** a testimonial card, a "Rezerwację chroni stepcover" card (insured to 1,000,000 PLN), and a "Co zawiera usługa?" accordion by room with small illustrations, including a red-X "not included" row.
- **Payment:** none taken in advance. Payment is cashless after the cleaning, once the client accepts the job in the app — summarised from Stepapp pages via [search](https://stepapp.pl/aplikacja-do-sprzatania/).

#### Pozamiatane (instant price by hours) — [pozamiatane.pl](https://pozamiatane.pl/) → [/orders/new?city=waw](https://pozamiatane.pl/orders/new?city=waw) (observed)
- **Step 1:** a postcode on the homepage.
- **Step 2, "Szczegóły sprzątania":**
  - Frequency radios: one-off, weekly, fortnightly.
  - Type select: Standard, General, Office.
  - Hours dropdown (default 2) with a "calculate it in the calculator" link.
  - Extras checkboxes: windows, ironing, pets in the flat.
  - Disinfection yes/no and supplies yes/no.
  - A full-width coral "Dalej".
- **Summary:** date 21/10/2026, 2 h, standard, one-off, 165 zł.
- **Price list:** supplies 12 zł (≤3 h) or 24 zł (>3 h); disinfection 12/24/36 zł; last-minute orders (<24 h) may cost more; insured to 1 mln zł — [pozamiatane.pl/cennik](https://pozamiatane.pl/cennik).

#### Fixly (quotes; modal wizard) — [fixly.pl/kategoria/sprzatanie-mieszkan](https://fixly.pl/kategoria/sprzatanie-mieszkan) (observed)
- **Entry:** pick a city and click the yellow "Znajdź wykonawcę".
- **Wizard:** a centred white modal (about 330 px wide at 1366), a thin progress bar at the top, one question per screen, uppercase "POWRÓT" / "DALEJ" buttons (yellow primary).
- **Screens:**
  1. District (dropdown, skippable with "POMIŃ").
  2. Flat size in bands: <30, 30–50, 51–70, 71–90, 90–120, 120–160, >160 m².
  3. Frequency: once, weekly, twice weekly, fortnightly, monthly, other.
  4. Rooms (checkboxes): room, bathroom, kitchen, basement or storage, other.
  5. Extras: none, windows, post-renovation general, unoccupied building, other.
  6. Timing: ASAP, within days, 1–2 weeks, flexible, exact date.
  7. Free-text description plus up to 5 photos, with a prompt that photos help contractors price the job.
  8. Intent: "I have a job to do" vs "I only need a quote".
  9. Interstitial: "we sent your request to 8,921 matched contractors". This appears **before** any contact detail has been given.
  10. "How should we tell you about messages from verified contractors?" with two large icon tiles, SMS (recommended) and E-mail, then "WYŚLIJ". **I stopped here; nothing was sent.**
- No price is shown anywhere; the price tile says the contractor will tell you. Contractors have 24 h to reply, and the typical first message arrives in 11 min — [category page](https://fixly.pl/kategoria/sprzatanie-mieszkan) (observed). One comparison blog says at most 5 firms respond per request — [digad.pl](https://digad.pl/oferteo-fixly-cennik-koszt-zlecenia/) (unverified on-site).

#### Oferteo (quotes; questionnaire) — [oferteo.pl/sprzatanie-domu](https://www.oferteo.pl/sprzatanie-domu) (observed; inferred from published sample requests, form not walked)
- **Entry:** a location field and "Sprawdź", or "Zapytaj o oferty" on any firm card.
- **Questions:**
  1. Where (flat or house).
  2. Which rooms (room, hallway, room with kitchenette, bathroom).
  3. How many rooms.
  4. Total area as an exact m² figure.
  5. Scope (general, windows, appliances, inside cupboards, grout…).
  6. Frequency.
  7. Free details.
  8. When.
- Then contact details, and firms send free, non-binding offers.

#### Booksy (instant slot booking, for reference) — [booksy cleaning Warsaw](https://booksy.com/pl-pl/s/sprzatanie-domu/3_warszawa) (observed)
- Provider listings with service menus that carry a price and an "Usługa mobilna" (mobile service) tag, with Booksy Pay and Klarna badges. This is the beauty-salon booking model applied to a handful of cleaners.

### Inferences
- **Steps to a priced booking:**
  - CleanWhale: 0 clicks to see a price (it is on the homepage cards), then one page.
  - Stepapp: city, then configure (m²), then address and contact and payment on later screens (not walked). About 3 screens.
  - Pozamiatane: postcode, details, then (not walked) date and contact.
  - Fixly: 10 screens to a request that has no price.
- **Pricing inputs differ:**
  - Room count (CleanWhale) is easier to answer than m², and the site says so explicitly as a USP.
  - m² (Stepapp) is more precise.
  - Hours (Pozamiatane) push the estimating work onto the customer.
  - For Birmingham, bedrooms and bathrooms (the UK norm, as with Housekeep) map directly onto CleanWhale's room steppers.
- Fixly's "sent to 8,921 contractors" screen before contact capture is a commitment device that raises contact completion. It is also slightly misleading, because nothing has been sent yet.
- **Patterns Fixture can reuse:**
  - CleanWhale's provider picker (named cleaner, order count, rating, price multiplier for choosing a specific person). It fits Fixture's "same vetted cleaner, fixed weekly slot" promise.
  - Stepapp's "same person" label printed on the recurring-frequency tiles.

### Gaps
- I did not walk the Stepapp or Pozamiatane steps after "Dalej" because they need address or contact data. Sign-up timing is therefore inferred: Stepapp has a "Zaloguj się" in the app menu, and its iOS reviews mention card and personal data requests — [App Store](https://apps.apple.com/pl/app/sprz%C4%85tanie-obowi%C4%85zki-domowe/id1518882905).
- The Oferteo form was not walked; its question list is reconstructed from published sample requests.

## 4. Visual system (colours, type, radius, imagery, buttons)

### Takeaway
- **Fixly:** OLX-era yellow plus link blue, Poppins/Lato, 4 px radius. Functional but dated.
- **Oferteo:** the most systematic token set (Tailwind, a full 50–900 orange scale, Mulish, pill CTAs).
- **CleanWhale:** cobalt blue plus green and yellow on Futura PT/Montserrat. Every dimension is in vw units.
- **Stepapp:** the most refined, with deep navy #000054, salmon #F49090, Schibsted Grotesk and custom fonts, an italic headline line, and 10 px buttons.
- **Pozamiatane:** a Bootstrap 3 legacy of cyan #08A8D5 and coral #FC4258.

### Cited Findings

#### Fixly
- **Sources:** CSS at [cdn.fixly.pl main.chunk.css](https://cdn.fixly.pl/static/css/main.v1.3.0.70235baa.chunk.css) plus Homepage, TopCategories, ServiceSearchHeader and ActivityFeed chunks; computed styles on [fixly.pl](https://fixly.pl/) (observed).
- **Colours:**
  - Brand yellow: meta theme-color **#FFD700**, with variants #FFDB1A, #F3CE00, #F2CE00, #FFEA00 (states) and a yellow focus ring 0 0 0 3px rgba(255,215,0,.7).
  - Link and secondary blue: **#0071BC** (29 uses, focus ring 0 0 0 3px rgba(0,113,188,.4)), with some computed link/button text at rgb(24,99,220) ≈ **#1863DC**. Dark blue **#004266**.
  - Text: headings **#414141**, body **#676767**, muted **#A0A0A0**.
  - Surfaces: #FAFAFA and #F6F6F6. Borders: #EBEBEB, #E6E6E6, #DADADA.
  - Error **#F02942**; OLX dark teal **#002F34** (2 uses).
- **Type:** **Poppins** for headings (H1 42px/700, H2 24px/500, H3 24px/700) and **Lato** for body (16 px, and 14 px in UI). Common sizes are 14, 16, 13 and 18 px.
- **Shape and depth:** radius **4px** dominant (32 occurrences), 3 px secondary, 50% avatars, 20px 20px 0 0 for bottom sheets. Shadows are mostly none.
- **Imagery and icons:** blue line icons for categories; photographic hero on category pages; yellow square logo block. Buttons are flat yellow with dark text, and labels in the wizard are uppercase.

#### Oferteo
- **Sources:** inline Tailwind CSS on [oferteo.pl](https://www.oferteo.pl/); computed styles (observed).
- **Colours:**
  - Primary blue **#1462D3**, with tints #A1C0ED, #E8EFFB, #F8FBFF and dark #0C3B7F. H1 navy **#082754**.
  - Accent orange **#E7760D** as a full scale: 50 #FEF2E7, 100 #FCE5D0, 200 #F9CBA1, 300 #F6B171, 400 #F3963F, 500 #E7760D, 600 #C0640F, 700 #904B0B, 800 #603208, 900 #301904. Accent background #FFFCFA.
  - Danger **#DA291C**, success **#0E875F**, warn **#FFBF3F**.
  - Text #1A1A1A, grey #575756, section bands #F2F2F2.
- **Type:** **Mulish** 300–900 (H1 40px/500, H2 24px/700).
- **Buttons and inputs:** the CTA is a **pill** (radius 9999px), 56 px tall, 18px/700 white on #E7760D. Inputs have radius 8 px and are 56 px tall.
- **Imagery:** dark interior photo hero with a frosted card; illustrated SVG "how we work" icons.

#### CleanWhale
- **Sources:** [front.css](https://cleanwhale.pl/assets/frontend/build/css/front.css?v=20261017-cleaner-profile-v2), [base.css](https://cleanwhale.pl/assets/frontend/build/css/base.css?v=20261017-cleaner-profile-v2), Typekit kit kei7aql; computed styles (observed).
- **Colours:**
  - Primary cobalt **#2457C6** (32 uses; the selected frequency card has a #2457C6 background with white text), with variants #2855C5 and #1C47A6.
  - Green **#59B78B** / #4EA47C. Yellow badge **#FFC73B** ("NAJPOPULARNIEJSZE"), with #FFEA84 and #F1E1AA. Orange-red **#E4410D**.
  - The AI-hub component uses Tailwind slate and sky: #0F172A, #64748B, #94A3B8, #E2E8F0, #F1F5F9, #F8FAFC, #0284C7, #38BDF8.
  - Step bar grey #DEDEDE.
- **Type:** **futura-pt** (Adobe) for body and the homepage H1 (57px/700 at 1366); **Montserrat** 700/900 for order-page headings (H1 27px) and uppercase section titles ("WPROWADŹ SWÓJ ADRES", 27 px).
- **Sizing:** almost everything is in **vw**. The most common font sizes are 4vw, 3.5vw and 2vw, and radii are 1vw, 0.3vw and 10vw, which renders cards at about 4 px radius at 1366 wide.
- **Imagery:** bright Scandinavian-interior photography in the hero; small colourful icons in the header service chips.

#### Stepapp
- **Sources:** Elementor global tokens and kit CSS on [stepapp.pl](https://stepapp.pl/); computed styles on [stepapp.pl](https://stepapp.pl/) and [app.stepapp.pl](https://app.stepapp.pl/service/standardowe) (observed).
- **Colours:**
  - Primary navy **#000054** (button background rgb(0,0,84); also the recruitment band) and Elementor "secondary" **#1202BE**. Other blues in CSS: #0000AD, #0305E8.
  - Salmon **#F49090** ("Polecane" ribbons; 30 inline uses) and pink #E8527B.
  - Text **#000000**, grey #666666, borders #DADADB, #BCBCBC, #EDEDED.
  - Hero panel pale blue (approx #E5E5EE family; the FAQ uses rgba(229,229,238,.28)). Footer **#000**. Chat pill **#CCCCDD**.
- **Type:**
  - **Schibsted Grotesk** (dominant; body 18 px; 169 declarations).
  - A custom **"Stepapp"** face and **Azbuka / AzbukaPro** (buttons 16px/700, app UI).
  - **Sharp Grotesk 20** and **Tiempos Text** (serif) webfonts are also loaded.
  - The H1 pairs a bold roman line with an italic line.
- **Buttons:** **10px** radius, padding 20px 40px, 56 px tall, white on navy, with a trailing arrow.
- **Other shapes and imagery:** cards at 10 px and 20 px, sheet tops at 20px 20px 0 0, pills at 100px. Soft shadow 0 0 5px rgba(0,0,0,.1). Real-people video and photography (cleaners and clients), with emoji checkmarks in some headings.

#### Pozamiatane
- **Sources:** [style-2bd932a1ee.css](https://pozamiatane.pl/css/style-2bd932a1ee.css), [redesign_css/style.css](https://pozamiatane.pl/redesign_css/style.css), Bootstrap 3, Font Awesome 4.2, jQuery bxSlider (observed).
- **Colours:** cyan **#08A8D5** (130 uses, the older primary), coral **#FC4258** (61 uses; current CTA and logo) and #EC043A. Dark #0E161B; H1 text #33383F; body #696969. Bootstrap defaults are still present (#337AB7 and others).
- **Type:** **Open Sans** (H1 49px/700) plus museo-sans-rounded, Titillium Web and Bariol.
- **Shape:** radius 5–6 px.

#### Others
- **Greensage:** Next.js + Tailwind v4; Inter + Outfit; forest #052E16 / #14532D with lime #A3E635 / #D9F99D — [greensagecleaning.pl](https://greensagecleaning.pl/).
- **Useme (out of scope):** Chakra UI; #4955FF / #1953FF / #FF9C00; Lato + Nexa — [useme.com](https://useme.com/pl/).

### Inferences
- **Stepapp's palette and type** (one deep navy, one warm salmon accent, lots of white and pale blue, an editorial italic) is the most premium and most "trustworthy home" of the Polish set. It transfers well to a UK audience.
- **CleanWhale's vw-based sizing** makes text and controls scale with window width (tiny on small laptops, huge on wide screens). This is an anti-pattern to avoid even while copying its flow.
- **Oferteo's token architecture** (accent, danger, success and warn as 50–900 scales) is the best model for Fixture's design-system file structure.

### Gaps
- Stepapp's exact hero panel hex (I only have the approx #E5E5EE family) and the colour of its italic headline accent were not isolated.
- I did not inspect the Fixly and Oferteo apps' native design.

## 5. Multi-category organisation and the provider side

### Takeaway
- **Fixly** has the deepest taxonomy: 20 top-level categories, 400+ services, search-first, with SEO category × city pages.
- **CleanWhale** treats about 30 services as bookable products in the same checkout, with fixed itemised prices for handyman tasks.
- **Stepapp** is cleaning plus garden only.
- On the provider side:
  - **Stepapp** has the best recruitment page, with transparent earnings maths.
  - **Fixly** and **Oferteo** sell leads (points).
  - **Pozamiatane** stresses legal employment.

### Cited Findings
- **Fixly taxonomy:** 20 top-level categories on the homepage (listed in section 2) — [fixly.pl](https://fixly.pl/) (observed). Fixly claims 400+ service categories, 1,200,000+ registered clients and 1,500,000+ requests — [fixly.pl/rejestracja/wykonawca](https://fixly.pl/rejestracja/wykonawca) (observed). URLs follow /kategorie/{L1} → /kategoria/{service} → /kategoria/{service}/{city} — [fixly.pl/kategoria/sprzatanie-mieszkan](https://fixly.pl/kategoria/sprzatanie-mieszkan) (observed).
- **Fixly provider page:**
  - Hero "Register on Fixly, earn more" with app-store badges, and the provider app rated 4.7 from 950 App Store reviews.
  - Blocks for matched jobs, a simple mobile app, and seeing the job scope before you offer.
  - About 50% of jobs sit in free categories, and a "welcome pack" makes the first 5 jobs in paid categories free.
  - Onboarding: choose trade, town and e-mail, then profile, photo and portfolio photos, and you can ask outside clients for reviews.
  - Source: [fixly.pl/rejestracja/wykonawca](https://fixly.pl/rejestracja/wykonawca) (observed).
- **Fixly provider pricing:** an offer costs 0–50 points by category and town; packages run from 99 zł gross for 30 points to 999 zł gross for 700 points — [Kydi](https://kydi.pl/baza-wiedzy/fixly-dla-wykonawcow-cennik/). Points reportedly expire after 180 days — [digad.pl](https://digad.pl/oferteo-fixly-cennik-koszt-zlecenia/).
- **Oferteo:** the category browser groups trades under top-level areas with "show subcategories" accordions; it is also B2B-heavy (IT, office suppliers) — [oferteo.pl](https://www.oferteo.pl/) (observed). Providers pay to unlock client contact details; the smallest package is 25 points for 259 zł net, at 6.00–10.36 zł net per point — [digad.pl](https://digad.pl/oferteo-fixly-cennik-koszt-zlecenia/), [oferia.com.pl](https://oferia.com.pl/pl/blog/oferteo-opinie-cennik-porownanie-oferia-2026) (both competitor blogs). There is a provider "safety" page and a separate specialist app — [oferteo.pl/bezpieczenstwo-dla-wykonawcow](https://www.oferteo.pl/bezpieczenstwo-dla-wykonawcow) (observed).
- **CleanWhale multi-service:**
  - Header service chips plus a "Więcej usług" dropdown, and an "all services" grid of about 30 services — [cleanwhale.pl](https://cleanwhale.pl/) (observed).
  - Handyman is a fixed-price item menu in the same booking template — [cleanwhale.pl/handyman](https://cleanwhale.pl/handyman) (observed).
  - A garden-work product exists — [cleanwhale.pl/gardering-work](https://cleanwhale.pl/gardering-work).
  - The provider side has a "Zostań cleanerem / Zacznij zarabiać z CleanWhale" menu item, a "become a platform partner" page for service firms, and a franchise CTA — [cleanwhale.pl/become-partner](https://cleanwhale.pl/become-partner) (observed).
  - The cleaner picker shows first names and order counts, which works as the visible verification and reputation layer — [order page](https://cleanwhale.pl/order/1/1/once-a-week) (observed).
  - There is a blog post on jobs for deaf and hard-of-hearing cleaners — [cleanwhale.pl blog](https://cleanwhale.pl/blog/praca-w-cleanwhale-dla-osob-gluchych-i-slaboslyszacych-sprzatanie-bez-barier).
- **Stepapp provider page** — [stepapp.pl/praca](https://stepapp.pl/praca/) (observed):
  - Headline earnings claim of up to 2,000 zł a week.
  - Flexible schedule, no experience needed (training, then a starter kit), payouts weekly on Wednesdays, premium jobs and monthly or quarterly bonuses.
  - Minimum 33 zł/h. Per-job pay runs from 82.50 zł up to 500+ zł gross, for jobs of 2.5 h to 16 h.
  - **Worked example:** an 82.50 zł job estimated at 2.5 h and finished in 2 h works out to 41.25 zł/h gross, with a disclaimer that this is not a guaranteed rate.
  - 3 steps: apply (SMS and e-mail link, online or in-person meeting), training, accept jobs in the app. Cities: Warszawa, Wrocław, Poznań. Testimonials from a student and an experienced cleaner ("Housekeeperka").
- **Stepapp customer offer:** services split into cleaning, business and garden (terrace and driveway cleaning) — [stepapp.pl/praca](https://stepapp.pl/praca/) nav (observed). It runs on a subscription model with one-off jobs and an employee-benefit product — [Strefa Biznesu](https://strefabiznesu.pl/stepapp-przywoluje-branze-sprzatajaca-do-porzadku/ar/c3-18030549), [MamStartup](https://mamstartup.pl/startup-stepapp-walczy-ze-stygmatyzacja-branzy-sprzatajacej-aplikacja-mobilna-pomoze-uporzadkowac-szara-strefe/).
- **Pozamiatane provider page:** cities are Warsaw, Kraków, Wrocław and Tricity, chosen from city buttons. Six benefit tiles: legal employment with contract and insurance, good pay with bonuses, flexible schedule, regular payouts, supplies provided with training, and "several hundred people". Cleaner testimonials, and the page is available in ru/en/pl — [pozamiatane.pl/praca](https://pozamiatane.pl/praca) (observed).

### Inferences
- **For Fixture's IA:**
  - Use Fixly-style top-level categories (Cleaning, Handyman, Plumbing, Electrical, Painting, Garden…) as the browse layer.
  - For fixed-scope trade jobs, use CleanWhale's itemised fixed-price menu (+/– per task, minimum order).
  - Keep a Fixly-style question wizard only for open-ended jobs that need a quote, such as renovations.
- **Stepapp's earnings worked example** (estimated vs actual time, gross per hour, disclaimer) is the most credible and compliant way to present self-employed earnings. It suits Fixture's self-employed cleaner recruitment under UK rules.

### Gaps
- I found no published Fixly identity or ID verification process for contractors; the "Sprawdzeni wykonawcy" (verified contractors) claim is not explained on the pages I saw.
- I did not open CleanWhale's cleaner sign-up form or see its earnings claims.

## 6. Trust signals

### Takeaway
- **Cleaning platforms** lead with insurance figures: Stepapp OC 1,000,000 zł, Pozamiatane 1 mln zł, CleanWhale Protect up to 10,000 zł. They add pay-after-cleaning, a "same person" promise and room-by-room inclusion lists.
- **Marketplaces** lead with scale counters, live feeds, reviews and a buyer-protection badge (Oferteo's "Ochrona Zlecających").

### Cited Findings
- **Stepapp:**
  - Insurance: OC 1,000,000 zł per order, shown in the hero checks, the trust block and a booking-rail card ("stepcover").
  - Ratings: Google 4.8/5 (400 reviews) and 4.9–4.96/5 (19,000–20,000+ reviews; the figure varies between page blocks).
  - Screening: training and background/experience checks, "no intermediaries".
  - "Not included" list in the booking flow.
  - Sources: [stepapp.pl](https://stepapp.pl/), [app.stepapp.pl](https://app.stepapp.pl/service/standardowe) (observed).
  - The iOS app lists a satisfaction guarantee (errors fixed) and the same cleaner each time — [App Store](https://apps.apple.com/pl/app/sprz%C4%85tanie-obowi%C4%85zki-domowe/id1518882905).
- **CleanWhale:**
  - "CleanWhale Protect": damage cover up to 10,000 zł, built into the price at 3 zł per order.
  - Pay after cleaning; cleaners bring supplies.
  - Named cleaners with order counts and ratings; room-by-room checklist; FAQ on payments.
  - Sources: [cleanwhale.pl](https://cleanwhale.pl/), [order page](https://cleanwhale.pl/order/1/1/once-a-week) (observed).
  - Trustpilot reviews are mixed, with some complaints escalated to consumer and labour authorities — [Trustpilot](https://www.trustpilot.com/review/cleanwhale.pl), [pl.trustpilot](https://pl.trustpilot.com/review/cleanwhale.pl?page=2).
- **Pozamiatane:** "20,000+ reviews" stars in the hero; OC insurance 1 mln zł; secure online payments; verified cleaners — [pozamiatane.pl](https://pozamiatane.pl/), [cennik](https://pozamiatane.pl/cennik) (observed).
- **Fixly:**
  - Counters (589,038 contractors, 4.7 average, contractors online now).
  - Per-category stats (75,104 cleaners, 4.8 from 7,316 reviews, 24 h response window, 11 min first reply).
  - A live feed of reviews and requests; review cards tagged "Opinia z Fixly", with a note that comments are moderated.
  - Sources: [fixly.pl](https://fixly.pl/), [category](https://fixly.pl/kategoria/sprzatanie-mieszkan) (observed).
- **Oferteo:**
  - A shield badge "Zlecasz bezpiecznie z Ochroną Zlecających" in the hero.
  - Counters: 24.5M offers, 13.7M requesters.
  - "Verified firm" filter, firm rating 4.89 from 16,551 reviews, a price-range widget, and a brand-logo wall.
  - Sources: [oferteo.pl](https://www.oferteo.pl/), [sprzatanie-domu](https://www.oferteo.pl/sprzatanie-domu) (observed).
- **Greensage**, as a single firm, lists six trust items: OC insurance, written fixed price, own equipment, steady verified staff, invoices and legal employment, complaints policy — [greensagecleaning.pl](https://greensagecleaning.pl/) (observed).

### Inferences
- **For Fixture** (UK, self-employed cleaners), the transferable stack is:
  - A quantified insurance figure on the booking rail (Stepapp).
  - Pay-after or charge-after-visit (CleanWhale, Stepapp).
  - The same named cleaner on the recurring tiles (Stepapp, CleanWhale).
  - A "what's included / not included" accordion (Stepapp).
- **Reliability is a risk.** Both instant-booking players get complaints about no-shows and replacements (Stepapp App Store reviews, CleanWhale Trustpilot). Fixture's trust copy should promise a concrete remedy, not just ratings.

### Gaps
- I did not verify the policy wording behind any insurance claim. Oferteo's "Ochrona Zlecających" terms page returned 404 at the URL I guessed (/ochrona-zlecajacych).

## 7. Mobile app vs web emphasis

### Takeaway
- **Fixly** and **Oferteo** run two-sided native apps (customer and provider).
- **Stepapp** is app-centric (web booking app plus iOS/Android) for both sides.
- **CleanWhale** is web-first and is experimenting with ordering via AI assistants (ChatGPT, Claude, Siri, voice) rather than pushing an app.
- **Pozamiatane** is web-only today.

### Cited Findings
- **Fixly** homepage links the provider apps (iOS "Fixly dla wykonawców" id1293721839; Android com.fixly.android.provider), and the homepage has a "download the Fixly app" block — [fixly.pl](https://fixly.pl/) (observed). A customer app "Fixly – do usług!" (com.fixly.android.user) exists — [Google Play](https://play.google.com/store/apps/details?id=com.fixly.android.user&hl=en_US).
- **Oferteo** links a buyer app (iOS id1621301704; Android pl.epoint.oferteo.buyers.oferteo_ordering) and a specialist app (iOS id1585161508; Android TWA pl.oferteo.twa) — [oferteo.pl](https://www.oferteo.pl/) (observed HTML).
- **Stepapp's** booking runs in a web app (app.stepapp.pl) with an "Open apps / mobile app" menu item — [app.stepapp.pl](https://app.stepapp.pl/service/standardowe) (observed). The iOS customer app is rated 3.8/5 from 102 ratings, v4.4.1 (2025), category Lifestyle — [App Store](https://apps.apple.com/pl/app/sprz%C4%85tanie-obowi%C4%85zki-domowe/id1518882905). Cleaners take jobs in an app — [stepapp.pl/praca](https://stepapp.pl/praca/) (observed).
- **CleanWhale's** homepage has no app-store links in the HTML. It offers "Zamów przez AI" with Claude, ChatGPT, Siri and voice, an "install in ChatGPT" button, and an AI assistant in the order comment field — [cleanwhale.pl](https://cleanwhale.pl/) (observed). Messenger links (Telegram, WhatsApp, Messenger) sit in the header (observed).
- **Pozamiatane** had Android and iOS apps in 2016 — [Spidersweb](https://spidersweb.pl/2016/08/pozamiatane.html). Its current homepage HTML has no app links (observed).

### Inferences
- **For a pilot in one city,** Fixture can follow CleanWhale: web-first, a responsive single-page checkout, and messaging channels. An app pays off mainly on the provider side (job acceptance, as with Stepapp, Fixly and Oferteo).
- CleanWhale's AI-assistant ordering is novel in the Polish market, but no conversion evidence exists.

### Gaps
- I found no download or traffic data comparing app and web for any Polish player. Fixly's customer-app rating could not be fetched (Play and AppBrain blocked the request).

## 8. UX critiques, case studies, awards

### Takeaway
I found no Behance or Dribbble case studies or design awards for Fixly, Oferteo, CleanWhale, Stepapp or Pozamiatane. The available critique is user-review based: Fixly gets "no offers" and "pay-to-play" complaints, Stepapp app reviews mention no-show replacements, and CleanWhale's Trustpilot is mixed. The press covers business and social mission (grey economy) rather than design.

### Cited Findings
- A search for Fixly case studies on Behance and Dribbble returned nothing relevant — [search result set](https://dribbble.com/pszymanski/collections/1490890-Case-study) (no Fixly items).
- **Fixly:** one customer-app reviewer got zero offers for their jobs, and a provider-app review says the model benefits OLX more than contractors — [Google Play](https://play.google.com/store/apps/details?id=com.fixly.android.user&hl=en_US), [apkgk](https://apkgk.com/pl/com.fixly.android.provider) (via search summary).
- **Stepapp:** reviews praise one-click subscriptions but report missing replacement cleaners and day-before cancellations — [App Store](https://apps.apple.com/pl/app/sprz%C4%85tanie-obowi%C4%85zki-domowe/id1518882905).
- **Stepapp press** frames it as tackling the stigma and grey economy of cleaning work — [MamStartup](https://mamstartup.pl/startup-stepapp-walczy-ze-stygmatyzacja-branzy-sprzatajacej-aplikacja-mobilna-pomoze-uporzadkowac-szara-strefe/), [Magazyn Rekruter](https://www.magazynrekruter.pl/stepapp-przywoluje-branze-sprzatajaca-do-porzadku/). Its founders appeared in Forbes "25 under 25" — [Forbes.pl](https://www.forbes.pl/biznes/stepapp-platforma-do-zamawiania-sprzatania-liczy-na-kilka-milionow-zlotych-w-rundzie/ylde3j0).
- **Pozamiatane** was covered in 2016 as an "order cleaning like Uber" story — [Spidersweb](https://spidersweb.pl/2016/08/pozamiatane.html).
- **My own critique from the live sites** (observed 20 Oct 2026):
  - CleanWhale: cookie banner offers only "OK, rozumiem" on the first layer (the refusal option is in the personalisation layer); discount framing everywhere (struck prices, daily -20% badges, a sad emoji on one-off); a cluttered header with about 12 items; vw-scaled type; a 14,000 px SEO page.
  - Stepapp: some page blocks rendered in English for a Polish URL (auto-translation); rating counts are inconsistent across blocks (19,000+, 20,000+, 4.9 / 4.95 / 4.96).
  - Fixly: the "request sent to 8,921 contractors" interstitial appears before contact capture.
  - Pozamiatane: visibly legacy (Bootstrap 3 and jQuery).

### Inferences
- With no external case studies, the ranking below rests on first-hand teardown evidence. That is arguably better for a designer rebuilding flows, but it is not peer-validated.

### Gaps
- No Polish design-award data (for example KTR or Polish Graphic Design Awards) was found for these products. I did not search Medium in Polish exhaustively.

## 9. Ranked verdict: best-designed Polish service for a multi-service local marketplace

### Takeaway
**#1 CleanWhale** for conversion design and multi-service fit. It shows a fixed price on the homepage, has one-page checkout, lets you pick a named cleaner, offers a frequency discount ladder and pay-after, and reuses the same engine for itemised handyman jobs. It is the closest template to Fixture's model. **#2 Stepapp** has the best visual craft and "same trusted person" subscription storytelling, and the best provider recruitment page. **#3 Fixly** has the best multi-trade taxonomy and quote wizard, but no prices and a dated look. Then **#4 Oferteo** and **#5 Pozamiatane**. Recommendation: adapt CleanWhale's flow and components, skin them with Stepapp's restraint, and borrow Fixly's category IA for quote-only trades.

### Cited Findings (basis for scoring)

| Rank | Service | Visual quality (1–5) | Conversion design (1–5) | Multi-service fit (1–5) | Evidence |
|---|---|---|---|---|---|
| 1 | CleanWhale | 3 | 5 | 5 | Homepage price steppers; single-page order with sticky summary, provider picker, demand-priced calendar, frequency ladder (-20/-15/-10%), guest checkout, BLIK/Klarna/Apple Pay, pay after; same template for handyman with fixed itemised prices — [order](https://cleanwhale.pl/order/1/1/once-a-week), [handyman](https://cleanwhale.pl/handyman) (observed) |
| 2 | Stepapp | 5 | 4 | 2 | Navy #000054 / salmon #F49090, Schibsted Grotesk, italic H1, 10 px buttons; m² live price with sticky bar, "same person" on frequency tiles, insurance and inclusion rails; transparent earnings page — [stepapp.pl](https://stepapp.pl/), [app](https://app.stepapp.pl/service/standardowe), [praca](https://stepapp.pl/praca/) (observed) |
| 3 | Fixly | 3 | 3 | 5 | 20 top-level categories and 400+ services, search plus category grid, live feed, stat tiles, 10-screen modal wizard, no price — [fixly.pl](https://fixly.pl/), [category](https://fixly.pl/kategoria/sprzatanie-mieszkan) (observed) |
| 4 | Oferteo | 3.5 | 3 | 4 | Clean Tailwind tokens (#1462D3 / #E7760D, Mulish, pill CTA), price-range widget, filters; SEO-heavy and B2B-generic — [oferteo.pl](https://www.oferteo.pl/), [sprzatanie-domu](https://www.oferteo.pl/sprzatanie-domu) (observed) |
| 5 | Pozamiatane | 2 | 3 | 1 | Postcode-first, hour-based price on one form; Bootstrap 3 and jQuery legacy — [pozamiatane.pl](https://pozamiatane.pl/), [order](https://pozamiatane.pl/orders/new?city=waw) (observed) |
| n/r | Booksy, Greensage, CLEANLO, CLEAN APP, Useme | — | — | — | Out of scope or too small — see section 1 |

(Scores are my judgement from the observed evidence, not external metrics.)

### Inferences
- **Why CleanWhale over Stepapp for Fixture:**
  - Fixture needs cleaning plus handymen and trades from day one, with a fixed recurring slot. CleanWhale is the only Polish product where one booking architecture handles a recurring cleaning subscription (frequency ladder, chosen cleaner, calendar) and fixed-price trade jobs (item menu plus provider calendar).
  - Its funnel has the fewest decisions before a price appears.
  - Its weaknesses are visual and ethical (vw sizing, clutter, discount pressure, cookie consent). Those can be fixed in an adaptation; architecture is much harder to fix.
- **What to take from each:**
  - **CleanWhale (structure):** a hero bedrooms/bathrooms stepper, then a deep-link to a one-page configurator. The order of blocks:
    1. Address/postcode check.
    2. Service tier cards.
    3. Rooms.
    4. Choose your cleaner (named cards with completed jobs and rating).
    5. Calendar (drop the demand-discount badges unless they are real).
    6. Frequency cards with "same cleaner" and saving.
    7. Add-ons.
    8. Contact.
    9. Payment (card, Apple/Google Pay; in the UK, direct debit instead of BLIK).
    - A sticky summary carries the insurance badge and the CTA.
    - Handyman becomes the same page with a task menu plus a minimum order.
  - **Stepapp (look and narrative):** one deep brand colour plus one warm accent, a grotesk with an italic second headline line, a pale tinted hero panel, 10 px radius, and a three-checkmark trust line under the CTA. Put a "Co zawiera usługa / not included" accordion and an insurance card on the booking rail. Use the earnings worked-example pattern on the cleaner recruitment page.
  - **Fixly (IA and quotes):** a top-level category grid with line icons, category × city landing pages with a photo hero, location bar and four stat tiles. A one-question-per-screen modal wizard with m² or size bands and photo upload, reserved for jobs that cannot be fixed-priced.
  - **Oferteo (system):** a tokenised colour scale (50–900 for accent, success, danger, warn) and a price-range "typical cost" widget for quote-based trades.
- **If the client insists on one service to "closely adapt"** across the four countries, the Polish candidate should be CleanWhale's booking flow. It should be re-skinned rather than copied visually, because Stepapp is visually stronger.

### Gaps
- No quantitative conversion data (funnel completion, AOV, retention) is public for any of these players, so "conversion design" is judged heuristically: steps to price, decisions before price, guest checkout, payment timing.
- Rankings across the US, Ukraine and Russia are outside this note's scope.
