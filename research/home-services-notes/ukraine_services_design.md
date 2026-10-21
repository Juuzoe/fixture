# Ukraine: home-services marketplaces and cleaning-booking platforms, product and visual design teardown (as of 20 October 2026)

Method note: live sites were fetched directly on 20 Oct 2026 (HTML, CSS, JS i18n bundles), viewed in a browser at 1366px and 375px widths, and cross-checked against Google Play / App Store listings and Ukrainian press. Hex values below come from the live CSS custom properties or stylesheet frequency counts, not from screenshots. Anything older than 2025 is flagged. No form was submitted on any site.

## 1. Which Ukrainian services are active and relevant in 2026?

### Takeaway
Ukraine has only one scaled, multi-category home-services marketplace in 2026: Kabanchik.ua (EVO group). It is live and current (footer copyright 2012–2026, prices dated October 2026). The rest of the field splits three ways: OLX's services classifieds, a tender board for renovation crews (Rabotniki.ua), and small single-company cleaning sites (Chysta Hata, CleanUp Lviv, Procleaning and similar). I found no live Ukrainian Uber-style, instant-booking home-services app. Settory, the one startup-style Kyiv cleaning-booking product I found, is defunct.

### Cited Findings
- **Kabanchik.ua is live.** Footer reads 2012–2026. It describes itself as an online service for ordering services, with "more than 100,000 verified specialists" in the hero. — [Kabanchik homepage](https://kabanchik.ua/)
- **Kabanchik's lifetime totals (About page):** 1,650,160 customers, 538,749 specialists, 5,027,684 orders, 2,763,161 reviews and 6,906,415 ratings. Launched September 2012 by Roman Kirigetov and Oleksandr Yuryev; now part of EVO. — [Kabanchik About](https://kabanchik.ua/ua/about)
- **Kabanchik's own figures conflict.** The hero says 100k+ *verified* specialists; About says 538,749 specialists; the performer app listing says 450,000+ specialists and 3,000,000 customers. — [homepage](https://kabanchik.ua/), [About](https://kabanchik.ua/ua/about), [App Store performer app](https://apps.apple.com/ua/app/id1120683645)
- **Kabanchik apps are actively maintained:**
  - Customer app (Google Play): 4.18★ from 7,223 ratings, 500k+ installs, updated 25 Aug 2026, developer "EVO.company Mobile". — [Google Play customer](https://play.google.com/store/apps/details?id=ua.kabanchik.customer)
  - Performer app (Google Play): 3.24★ from 9,138 ratings, 1M+ installs, updated 7 Sep 2026. — [Google Play executor](https://play.google.com/store/apps/details?id=ua.kabanchik.executor)
  - App Store: customer app 4.5★ (4,003 ratings, v1.2.31); performer app 3.9★ (1,168 ratings, v1.7.56). — [App Store customer](https://apps.apple.com/ua/app/id1193523632), [App Store performer](https://apps.apple.com/ua/app/id1120683645)
- **OLX Ukraine "Business and services" is live.** It shows category counts on 20 Oct 2026, e.g. Construction & repair 50,194; Household services 17,274; Cleaning 3,107; Transport & special machinery 24,492; Equipment repair 11,619. — [OLX services](https://www.olx.ua/uk/uslugi/)
- **OLX Kyiv cleaning had 448 listings,** dated 19–20 Oct 2026. — [OLX cleaning Kyiv](https://www.olx.ua/uk/uslugi/klining/kiev/)
- **Rabotniki.ua is live** (copyright 2013–2026) as a service for finding renovation crews. It claims 104,000 builders and 191,000 orders, with 190,640 tenders in total (624 active) and a price index of 28,536 current prices across 1,371 work types (dated 21.10.2026). — [Rabotniki.ua](https://www.rabotniki.ua/uk/)
- **Rabotniki's Android app (a TWA wrapper):** 4.03★ from 136 ratings, 50k+ installs, last updated 22 Apr 2025 (more than a year old). — [Google Play Rabotniki](https://play.google.com/store/apps/details?id=ua.rabotniki.www.twa)
- **Chysta Hata ("Clean Hut") is live.** Copyright 2026, built on the Ukrainian site builder Weblium, serving Kyiv and Odesa in the nav (the page title also names Kharkiv). — [Chysta Hata](https://chysta.com.ua/)
- **Chysta Hata background (AIN, July 2021, older):** founded 2014 by Ilya Sluchanko and Pavlo Zrodnikov. In 2021 it had 30+ cleaners in Kyiv, about 15 in Kharkiv and 7 in Odesa. — [AIN 2021](https://ain.ua/2021/07/29/chysta-hata/)
- **Settory is defunct.** It was a Kyiv cleaning-booking startup profiled by DOU in July 2016 (Rails + AngularJS, LiqPay card hold). settory.com now redirects to a third-party l.ink page. — [DOU 2016](https://dou.ua/lenta/articles/dou-projector-settory/); redirect observed via direct fetch of settory.com on 20 Oct 2026
- **Rozetka sells services as catalogue SKUs**, not as a marketplace. Its "Послуги та сервіси" (services) tree includes items such as an OS-installation product page with reviews. — [Rozetka service SKU](https://rozetka.com.ua/ua/srvc0053/p178961350/)
- **Local single-company cleaning sites are live but template-built:**
  - CleanUp Lviv (WordPress): apartment cleaning from 970 UAH. — [cleaning.lviv.ua](https://cleaning.lviv.ua/)
  - Procleaning Kyiv: "since 2008", copyright 2026. — [procleaning.com.ua](https://procleaning.com.ua/)
  - Clean Lviv: copyright 2025. — [clean.lviv.ua](https://clean.lviv.ua/)
- **Google Play (UA locale) searches turned up no Ukrainian on-demand home-services app.** I searched "прибирання" (cleaning), "клінінг Київ" (cleaning Kyiv), "викликати майстра" (call a handyman) and "прибирання квартири замовити" (book apartment cleaning). Results were mostly chore trackers and games. Kabanchik was the only Ukrainian marketplace; Qlean (developer ООО «Клин.ру», a Russian company) also surfaced. — [Play: Qlean "Мои Уборки"](https://play.google.com/store/apps/details?id=com.qleancleaners), [Play: Kabanchik](https://play.google.com/store/apps/details?id=ua.kabanchik.customer)
- **GetCleaner is not Ukrainian.** It appeared in UA Play results, but its site says "Now serving Israel". — [getcleaner.app](https://getcleaner.app/)
- **2024 market context (Ekonomichna Pravda, 13 Dec 2024):** Kabanchik orders fell 43% in 2022 vs 2021 and stabilised about 30% below pre-war levels. OLX services listings fell 34% since 2022. Both platforms blamed migration and mobilisation for the loss of providers. — [Ekonomichna Pravda](https://epravda.com.ua/biznes/domashniy-mayster-na-godinu-yak-zminivsya-rinok-poslug-800837/)
- **Makeup Hub (adjacent category):** a beauty-masters aggregator launched by Makeup in June 2025 with more than €500,000 invested; online booking and geolocation were promised for later. It is beauty, not home services. — [Forbes Ukraine](https://forbes.ua/company/booking-u-sviti-krasi-makeup-investue-500-000-v-agregator-beauty-maystriv-i-saloniv-chi-potribna-rinku-nova-platforma-18062025-30598) (seen via search summary only, not read in full)

### Inferences
- For "Ukrainian multi-service home marketplace", Kabanchik is effectively the whole category. Other teardowns are useful mainly for single patterns: Chysta Hata for fixed-price cleaning and prepaid bundles, OLX for filter and search components, Rabotniki for its public price index.
- "Мийка" (from the brief) in Ukrainian usually means a car wash. A car-wash booking app (ua.com.icarwash) surfaced in Play results. It is not relevant to Fixture and was not torn down.

### Gaps
- No market-share data for 2026 (e.g. Similarweb) was available. "Largest" rests on Kabanchik's own figures and the absence of competitors in app-store and press searches.
- I could not find live sites for brand names in the brief such as "Clean Plus" or "Chysto" (clean-plus.com.ua returned 403; chysto.ua and cleanplus.com.ua did not resolve). chisto.ua exists but is a supplier of cleaning equipment, not a booking service.
- Epicentr and Comfy service pages were blocked (Cloudflare) or redirected to contacts pages, so retail-chain installation services were not assessed.

## 2. Homepage structure, section by section

### Takeaway
Kabanchik's homepage has a wartime-patriotic hero with one search box. Below it sits a dense, SEO-driven category directory with raw counts, then a three-step how-it-works strip, testimonials, an app promo, a city list and a supply/demand CTA band. There is no pricing block, no provider-recruitment section beyond a footer button, and almost no trust content on the homepage itself. Chysta Hata's homepage, by contrast, leads with prices.

### Cited Findings
**Kabanchik.ua homepage (desktop 1366px, observed 20 Oct 2026; top to bottom):**

1. **Header (white, about 56px tall).**
   - Left: logo, a green pig-snout glyph plus the КАБАНЧИК wordmark and the tagline "сервіс замовлення послуг" (service-ordering service).
   - Next: an orange-outlined "Створити замовлення ▾" (Create order) dropdown button and a compact search field "Що потрібно зробити?" (What needs doing?) with an orange search button.
   - Right: UA/RU language toggle, "Увійти" (Log in) text link, and an orange-outlined "Зареєструватись" (Sign up) button.
   - Source: [homepage](https://kabanchik.ua/), browser observation.
2. **Hero (fixed 580px tall).** CSS class `kb-promotion_type_main`, `height:580px`. — [main CSS](https://kabanchik.ua/cloud-cgi/static/hoggy/static/css/responsive/main-hcfc9ddccfe49115f51fcee5eb14f00e04.css)
   - Background is a darkened photo of a Ukrainian soldier's backpack with a flag patch, served as `military-bg` PNG at 480/786/full-size breakpoints. — [hero image](https://kabanchik.ua/cloud-cgi/static/hoggy/static/css/images/military-bg_@786-hcb8c884a8ba92500d1c38df561eb71d77.png)
   - Stacked centre content: a white 40×40px rounded tile with "UA", the line "Разом до перемоги!" (Together to victory!), the H1 "Онлайн-сервіс замовлення послуг" (online service-ordering platform), a subtitle about 100k+ verified specialists, a 600px-max search bar with an orange "Знайти фахівця" (Find a specialist) button, an example link ("ремонт крану", tap repair), and two anchor links: "Всі категорії послуг" (All service categories) and "Як це працює" (How it works). — [homepage](https://kabanchik.ua/)
3. **Segment tabs.** Six icon tabs: Дім (Home), Доставка (Delivery), Фріланс (Freelance), Викладачі (Tutors), Бізнес (Business), Всі категорії (All categories). Grey line icons above labels. — [homepage](https://kabanchik.ua/)
4. **Category directory (the bulk of the page).**
   - Three columns on desktop. Each root category has a coloured line icon (40×34px PNG), a name and a count, followed by five subcategory links with counts and a "Показати ще ▾" (Show more) expander.
   - The 27 roots on the homepage run from Handyman, Appliance repair, Finishing works, Construction, Furniture works and Cleaning, through to Volunteer help and Other categories.
   - Example counts: Handyman 108,851; Plumber 13,316; Electrician 14,606; Cleaning 181,413; Apartment cleaning 21,190. The counts are unlabelled.
   - Source: [homepage](https://kabanchik.ua/)
5. **"Як працює Kabanchik.ua" (How Kabanchik works), three steps with illustrations:**
   - Create an order (describe what and when).
   - A specialist gets the task and contacts you.
   - Close the order and leave a rating.
   - The illustrations are flat vectors: a green phone bearing the pig-snout logo, a yellow cart tile, an orange-red swoosh and sparkles. — [homepage](https://kabanchik.ua/), [illustration](https://kabanchik.ua/cloud-cgi/static/hoggy/static/build/site/images/hiw-1-xmOk4.png)
6. **Testimonial carousel.** Four quotes with first name, job title and avatar; one is from a performer (copywriter). — [homepage](https://kabanchik.ua/)
7. **App promo.** "Kabanchik.ua — тисячі фахівців у вашому смартфоні" (thousands of specialists in your smartphone), with iOS and Android badges. — [homepage](https://kabanchik.ua/)
8. **"Географія Кабанчика" (Kabanchik's coverage).** A plain alphabetical list of about 70 towns. — [homepage](https://kabanchik.ua/); the app listing says 70 localities: [App Store](https://apps.apple.com/ua/app/id1193523632)
9. **Dual CTA band.** "Шукайте перевірених фахівців або вигідні замовлення" (Find verified specialists or profitable orders) with two buttons: "Знайти фахівця" (Find a specialist) and "Стати фахівцем" (Become a specialist). — [homepage](https://kabanchik.ua/)
10. **Footer (dark green #137849).**
    - Partners row (prom.ua, easy-pay) on some pages.
    - Kyiv office address, support email, support hours.
    - Four link columns: About, How it works (incl. "Як зареєструвати ФОП" (how to register as a sole trader), "Гарантія та безпека" (Guarantee and safety), Top performers), Help, Useful links (SEO terms such as "Клінінг Київ", cleaning Kyiv).
    - App badges, copyright 2012–2026, and the joke line "Сайт на 100% зроблений із вторинно перероблених пікселів" (site made from 100% recycled pixels).
    - Sources: [homepage](https://kabanchik.ua/), [About](https://kabanchik.ua/ua/about)

**Kabanchik city × category landing page (e.g. Kyiv apartment cleaning), the main SEO template, served from a newer Next.js stack:**
- **Hero:** H1 "Прибирання приватних квартир і приміщень в Києві" (apartment cleaning in Kyiv) with a subtitle promising savings of up to 40% by hiring household staff without intermediaries. Two CTAs: "Замовити прибирання" (Order cleaning) and "Стати фахівцем" (Become a specialist).
- **Breadcrumbs.**
- **Three-step how-to:** create an order, choose the specialist with the best offer, get the service and review.
- **Performer cards:** photo with a rank badge, name plus initial, last-seen time, category, city, star score (e.g. 4.7), review count, % positive, a "Запропонувати роботу" (Offer the job) button, a free-text bio and a "Читати далі" (Read more) link.
- **Interleaved blocks:** an app-download banner, a "Бажаєте працювати в цій категорії?" (Want to work in this category?) recruiting banner, and the latest reviews with the job title (e.g. "Прибрати 3к квартиру", clean a 3-room flat).
- **Social proof:** "24,933 reviews in this category".
- **Price table:** apartment cleaning from 25 UAH/m²; general cleaning 35 UAH/m²; post-renovation 35 UAH/m²; window washing 35 UAH/m²; bathroom from 300 UAH; fridge from 100 UAH; furniture dry-cleaning from 200 UAH. Stamped "Ціна актуальна на Жовтень 2026" (price current as of October 2026).
- **Long-form SEO text and FAQ;** a page rating widget (13 votes, 4.62/5); a "Калькулятор ціни" (price calculator) link; "22,171 specialists in this category".
- **Sidebar:** the cleaning sub-category list (21 items, incl. eco-cleaning, disinfestation, ozonation, space organisation) and "Також шукали" (also searched).
- Source: [Kabanchik Kyiv apartment cleaning](https://kabanchik.ua/ua/kyiv/category/prybyrannia-kvartyr)

**Chysta Hata homepage (Weblium template):**
- **Top bar:** city switcher (Kyiv | Odesa). Centred uppercase nav: Головна, Послуги ▾, Акції, Про нас, Питання, Контакти (Home, Services, Offers, About, FAQ, Contacts). A teal pill "ЗАМОВИТИ" (Order) button on the right.
- **Hero slider:** "Регулярне прибирання квартир від 1200 грн" (regular apartment cleaning from 1,200 UAH) and "Генеральне прибирання від 5000 грн" (deep cleaning from 5,000 UAH), each with a white pill "ЗАМОВИТИ" button.
- **"ПРОПОЗИЦІЇ" (Offers) price-card grid:**
  - Standard cleaning: 1-room up to 40 m² 1,500 UAH; 2-room up to 60 m² 1,700; 3-room up to 80 m² 2,000; 4-room up to 100 m² 2,300; plus 20 UAH per extra m².
  - "Чиста Хата +" loyalty bundle.
  - Deep cleaning: 5,000 to 8,000 UAH.
  - Dry-cleaning (armchair 600 UAH, sofa 1,200 UAH).
  - A borscht add-on (800 UAH).
  - Gift certificate.
- **"ЧОМУ МИ?" (Why us?) block:** four illustrated reasons. Staff hold sanitary books and pass training and a test; open price list; damage compensation; the company brings products and equipment.
- **Mission list.**
- **Phone CTA** with Viber, Telegram and phone buttons.
- **Footer:** office address, three phone numbers, hours 9:00–21:00 daily.
- **Floating teal chat bubble.**
- Source: [Chysta Hata](https://chysta.com.ua/), browser observation

**OLX services hub:**
- Classifieds chrome: search "напр., настінний розпис, перекладач" (e.g. mural painting, translator), location field, Search button, "Тільки з фото" (photos only) toggle, filters.
- Category pills with counts, then a "Рекомендоване вам" (Recommended for you) listing feed: photo, title, price (often marked "Договірна", negotiable), location and time.
- Source: [OLX services](https://www.olx.ua/uk/uslugi/)

**Rabotniki.ua homepage:**
- Search "Що потрібно зробити?" (What needs doing?) with a "Знайти майстра" (Find a tradesperson) button and the example "Зробити ремонт в 1-к квартирі" (renovate a 1-room flat).
- Headline stats (104,000 builders, 191,000 orders); a grid of 12 photo category tiles with "Показати ще категорії (1371)" (show more categories).
- A live tender feed with order ID, city, TOP badge, work items and "Бюджет до …" (budget up to …).
- A price index of average prices per unit for tiling, plaster, painting, wallpaper and more.
- Source: [Rabotniki.ua](https://www.rabotniki.ua/uk/)

### Inferences
- Kabanchik's homepage is built for SEO breadth and returning users, not for a first-time visitor's conversion. Neither the hero photo nor the copy says what the product does for a household beyond "online service". There is no price anchor and no guarantee above the fold, and the category grid is about 27 blocks of link lists.
- Chysta Hata's price-first homepage (room-count price cards and "from" prices in the hero) is the closest Ukrainian precedent for a Fixture-style fixed-price cleaning offer.

### Gaps
- The Kabanchik homepage testimonials are undated, and their age is unknown.
- I could not see Chysta Hata's illustrations in full because images were lazy-loaded behind grey placeholders during capture.

## 3. Booking or request funnel, step by step

### Takeaway
Kabanchik uses a request-for-offers model, not instant booking. A single long form with six progressively revealed sections ends with inline sign-up (Google or name, email and phone, verified by SMS or Viber code). Specialists then respond with offers. The system auto-assigns the best-rated one, or the customer chooses. Payment is cash, directly to the specialist. There is no recurring booking. Chysta Hata and similar firms use fixed price lists with a manager call-back.

### Cited Findings
**Kabanchik web order form `/ua/task/create`, observed 20 Oct 2026.** One page. Sections greyed out until reached. Section titles: Choose category; Order details; Address; Date; Payment for work; Contact details. — [order form](https://kabanchik.ua/ua/task/create)

1. **Entry points:**
   - Hero search or header search: "Що треба зробити?" (What needs doing?).
   - Header "Створити замовлення ▾" (Create order) dropdown.
   - Category-page CTA "Замовити прибирання" (Order cleaning).
   - "Запропонувати роботу" (Offer the job) on a performer card, which goes straight to that specialist.
   - Sources: [homepage](https://kabanchik.ua/), [category page](https://kabanchik.ua/ua/kyiv/category/prybyrannia-kvartyr)
2. **Category.** Pick by type-ahead search or by a "choose category yourself" flyout tree: a level-1 list (about 27 roots), then a level-2 panel to the right. A level-3 chevron appears where it exists. After selection, a breadcrumb (All categories › Cleaning services › Apartment cleaning) shows with a green check. — [order form](https://kabanchik.ua/ua/task/create); help confirms the two methods (tree or search): [Kabanchik help: detailed order creation](https://kabanchik.ua/ua/help/podrobnoe-opisanie-sozdaniya-zadaniya)
3. **Order details:**
   - Short title "Що потрібно зробити (коротко)?" (What needs doing, briefly?), with the placeholder "прибрати 1к квартиру" (clean a 1-room flat).
   - Long description textarea, with a category-specific example placeholder covering rooms, area, required works and equipment.
   - "+ Конфіденційні дані" (Confidential data: intercom code, extra contacts, shown only to the chosen pro).
   - "+ Додати файл" (Add file).
   - Sources: [order form](https://kabanchik.ua/ua/task/create), [help](https://kabanchik.ua/ua/help/podrobnoe-opisanie-sozdaniya-zadaniya)
4. **Address.** City dropdown (prefilled Kyiv), district dropdown (Kyiv's districts listed in config), street, and "Будинок (конфіденційно)" (building number, confidential). Courier and transport categories ask for two addresses and show a mini-map. — [order form](https://kabanchik.ua/ua/task/create), [help](https://kabanchik.ua/ua/help/podrobnoe-opisanie-sozdaniya-zadaniya)
5. **Date and time.** A horizontal strip of date cards covering 30 days. Each card shows the month label, a large day number and the weekday (or "Сьогодні"/"Завтра", today/tomorrow); the selected card is solid dark green with white text; a right-arrow pages through. Below it, four time-window radios: any time, 8–12, 12–16, 16–22. The latest selectable date is 30 days ahead. — [order form](https://kabanchik.ua/ua/task/create), [help](https://kabanchik.ua/ua/help/podrobnoe-opisanie-sozdaniya-zadaniya); config field `time_due` choices confirmed in the page's embedded JSON
6. **"Оплата роботи" (Payment for work) is really a price calculator.** For apartment cleaning:
   - Area in m² (default 45).
   - Add-on checkboxes: windows, bathroom, fridge, kitchen appliances, "has pets", ironing.
   - Who supplies cleaning products: customer or performer (default performer).
   - A pale-sage box labelled "Орієнтовна вартість" (estimated cost) showed 2,900 UAH for the defaults, with the "Ціна обговорюється" (price negotiable) checkbox ticked by default.
   - A disclaimer that the estimate excludes materials and the specialist sets the final price; after completion the customer can enter the actual amount paid.
   - Sources: [order form](https://kabanchik.ua/ua/task/create), [help](https://kabanchik.ua/ua/help/podrobnoe-opisanie-sozdaniya-zadaniya)
7. **Contact details (sign-up at the end).** "Увійдіть через Google" (Log in with Google) or a form for name, email and mobile; a "З правилами сервісу погоджуюсь" (I agree to the service rules) checkbox; then a "Опублікувати" (Publish) button. A note says the contact details become visible to the selected specialist. On Publish, an SMS (or Viber) code verifies the phone. Logged-in users see only Publish. — [order form](https://kabanchik.ua/ua/task/create), [help](https://kabanchik.ua/ua/help/podrobnoe-opisanie-sozdaniya-zadaniya); "SMS or Viber" string in the [UA i18n bundle](https://kabanchik.ua/cloud-cgi/static/hoggy/static/build/site/uk_ef41d5e67ebb1fecf2db.js)
8. **Right rail during the form.** "ТОП-фахівці в цій категорії" (TOP specialists in this category): ten cards with photo, last seen, review count, % positive and a full-width orange "Запропонувати роботу" (Offer the job) button. This is a direct-hire shortcut inside the request funnel. — [order form](https://kabanchik.ua/ua/task/create)
9. **After publishing: offers and selection.**
   - Specialists "subscribe" to the order with an offer (price plus message).
   - In **Automatic** mode the system picks the best-rated offer. For orders above 500 UAH it waits so that several offers can arrive.
   - **Self-select** mode is only available on cash orders, and only to customers who have previously left 5+ reviews.
   - Sources: [help: selection types](https://kabanchik.ua/ua/help/kakie-sushestvuyut-tipy-vybora-ispolnitelya); config labels "Вибір фахівця: Автоматично / Самостійно" (specialist selection: automatic / self) in the order page's embedded JSON
10. **Payment.** Help states that the only method is cash, paid directly between customer and specialist before or after the work. The order page's config has `site_payment_enabled: false`. — [help: payment methods](https://kabanchik.ua/ua/help/kakie-sushestvuyut-metody-oplaty), [order form config](https://kabanchik.ua/ua/task/create). **This contradicts** the How-it-works page, which still advertises "payment through the site, where the service holds your funds" and "every order is insured", and the config, which still lists a "Оплата через сайт (Безпечна угода)" (pay via site, Safe Deal) option. — [How it works](https://kabanchik.ua/ua/how-it-works)
11. **Close.** Mark complete and leave a review (three sub-scores, see section 6). — [How it works](https://kabanchik.ua/ua/how-it-works), [help: rating](https://kabanchik.ua/ua/help/kak-raschityvaetsya-rejting-na-servise)
12. **Recurring work is not supported as a product.** Help says Kabanchik suits one-off orders better. For regular work, either create a new order each time, or keep working with the chosen specialist off-platform. — [help: regular orders](https://kabanchik.ua/ua/help/kak-sozdat-zadanie-na-postoyannoj-osnove)
13. **Kabanchik app flow (App Store screenshots, about 2022 since dates in them read 11-12-2022, so older):**
    - Empty state with an orange circular "+" floating action button to create a task.
    - Task detail with tabs "Про завдання / Чат" (About task / Chat), an orange status "Очікує фахівця" (Waiting for a specialist), "Оплата готівкою 400 грн" (cash payment, 400 UAH), and A/B addresses with a map.
    - Push notifications ("we found a performer", "new chat message").
    - Offers list "Готові виконувати" (Ready to do it): avatar, name, quoted price, review count and % positive, and a green "Обрати виконавцем" (Choose as performer) link.
    - Source: [App Store customer app](https://apps.apple.com/ua/app/id1193523632)

**Chysta Hata (cleaning company, fixed price):**
- The customer picks a priced service and taps "ЗАМОВИТИ" (Order).
- A manager calls back within 30 minutes to confirm details. An SMS confirmation follows. After the job the customer pays cash or card. — [Chysta Hata standard cleaning](https://chysta.com.ua/services/basic)
- Prices are fixed by room count with a per-m² overage. Add-ons are priced individually: windows from 160 UAH/m² (both sides), fridge 400 UAH, oven 400 UAH, extra bathroom 400 UAH, steam disinfection 1,000 UAH, other work 400 UAH/hour. — [Chysta Hata standard cleaning](https://chysta.com.ua/services/basic)

**OLX (classifieds):**
- Search, then filter: distance radius from +0 to +100 km, premises type, cleaning type, private vs business, sort (recommended / newest / cheapest / most expensive), currency UAH or €. — [OLX cleaning Kyiv](https://www.olx.ua/uk/uslugi/klining/kiev/)
- Listing page: "Зв'язатися з продавцем" (Contact seller), with an in-app chat button and a masked phone number behind "показати" (show). Seller block shows "на OLX з …" (on OLX since …) and last-online time; there are "Поскаржитися" (Report), "Рекламувати" (Advertise) and "Підняти" (Bump) actions. There is no booking or payment. — [OLX cleaning listing example](https://www.olx.ua/d/uk/obyavlenie/uborka-ot-chastnika-klining-kvartiry-doma-ofisa-IDZVnnh.html)

**Rabotniki.ua (tenders):**
- "Створити тендер" (Create tender) with a budget; crews respond. Tenders are public with ID, city, scope and "Бюджет до N грн" (budget up to N UAH). — [Rabotniki.ua](https://www.rabotniki.ua/uk/)

**Settory (defunct, 2016):**
- Registration came first. The form asked for address, phone, rooms, date and time, and extras. An optional card payment was held via LiqPay and charged on completion. — [DOU 2016](https://dou.ua/lenta/articles/dou-projector-settory/)

### Inferences
- Kabanchik's form fills one long page but is effectively 6 steps and about 12–15 inputs. Its strongest conversion device is the category-specific calculator, which turns an open request into an anchored estimate. Its other good choices are delaying sign-up to the last block, offering Google SSO, and the inline "offer to a TOP specialist" rail.
- Its biggest gaps for Fixture's model:
  - no instant fixed price (the estimate is "negotiable" by default);
  - no online payment;
  - no recurring schedule;
  - auto-assignment that depends on bids arriving.
- Fixture's "match to a vetted cleaner for a fixed weekly slot" maps closest to Kabanchik's Automatic mode plus Chysta Hata's fixed room-count pricing.

### Gaps
- I did not proceed past Publish (doing so would create a real order), so the post-publish web screens (offer list, chat, and the closing and review dialogs) were not observed on web in 2026. The app screenshots that show them date from about 2022.
- Chysta Hata's order form contents were not captured (the "Order" control opens a Weblium form). Field list unknown.

## 4. Visual system (colours, type, radius, imagery, buttons)

### Takeaway
Kabanchik uses a two-colour system: a forest/emerald green brand with a hot orange CTA colour on a warm off-white page. It has no custom typeface (an OS system-ui stack at a 13px base), modest 4/8/16px radii and flat illustrations, plus an incongruous wartime photo hero. OLX has the most modern tokenised design system of the Ukrainian set (Geomanist, charcoal primary, teal accent). Chysta Hata is a teal template site with Proxima Nova.

### Cited Findings
**Kabanchik tokens.** Defined inline as CSS custom properties in the homepage and order-page HTML. — [homepage](https://kabanchik.ua/), [order form](https://kabanchik.ua/ua/task/create)

Colours:
- `--primary-color: #137849`, deep green. Used for the footer background, the selected date chip, and the category-header promo background (`kb-promotion_type_category-header{background-color:var(--primary-color)}`). — [main CSS](https://kabanchik.ua/cloud-cgi/static/hoggy/static/css/responsive/main-hcfc9ddccfe49115f51fcee5eb14f00e04.css)
- `--primary-pale-color: #1E905D`. The same value is used for `--action-color`, `--button-primary-color` and `--bg-alt-color` (green buttons and links). `--bg-base-color` is #137849.
- `--secondary-color: #EE4F30` (orange-red). `--secondary-dark-color` and `--button-secondary-color` are both #FF5722. This orange is the visible CTA colour for "Знайти фахівця" (Find a specialist), "Запропонувати роботу" (Offer the job) and the outlined Sign up / Create order buttons.
- `--secondary-pale-color: #72C39F` (mint); `--secondary-light-pale-color: #F1F4E8` (pale sage, the calculator box).
- `--accent-color: #FFBC00` (yellow); `--accent-pale-color` and `--primary-light-pale-color` are both #FFF9DB.
- Backgrounds: body #FAF9F7 (warm off-white); `--black-color` (text) #333333; tooltip #454545; error/red text #D82B2B (`--ek-text-color-red`).
- Neutrals: #8B8B8B, #959595, #B8B8B8, #D8DADD.

Spacing, radius, layout:
- Spacing scale: `--indent-xxs 4px`, `xs 8`, `s 16`, `m 24`, `l 32`, `xl 40`, `xxl 48`. — [homepage](https://kabanchik.ua/)
- Radius: `--round-s 4px`, `--round-m 8px`, `--round-l 16px`, `--round-content-block 0`. The most-used radii in CSS are 50% (avatars) and `var(--round-m)`. — [homepage](https://kabanchik.ua/), [main CSS](https://kabanchik.ua/cloud-cgi/static/hoggy/static/css/responsive/main-hcfc9ddccfe49115f51fcee5eb14f00e04.css)
- Content max-width 1240px (`--ek-body-max-width`); a legacy kit uses 1200px. — [site CSS](https://kabanchik.ua/cloud-cgi/static/hoggy/static/build/site/site_5c030ab2266f94a57282.css)

Buttons (`Button__root`):
- 1px border, `border-radius: var(--round-m)` (8px), inline-flex, 0.2s transition.
- Sizes: small 33px tall with 0 20px padding; default 40px with 0 50px; medium and large 50px with 5px radius and 0 30px / 0 70px padding.
- Themes: Primary (filled #1E905D), Secondary (#FF5722 border/text, white text when filled), Action (#1E905D), Neutral (#B8B8B8 fill), and a link type.
- The search button is attached to its input (`border-radius: 0 8px 8px 0`).
- Source: [site CSS](https://kabanchik.ua/cloud-cgi/static/hoggy/static/build/site/site_5c030ab2266f94a57282.css), [main CSS](https://kabanchik.ua/cloud-cgi/static/hoggy/static/css/responsive/main-hcfc9ddccfe49115f51fcee5eb14f00e04.css)

Type:
- Body font is the system-ui stack: `system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, sans-serif`. A legacy component kit still declares `Arial, Tahoma, Helvetica, "Liberation Sans"`.
- Body text is 13px with 1.2 line-height. Heading scale: h1 24, h2 22, h3 20, h4 18, h5 16, h6 14; "big" text 15px, "small" 11px.
- Hero title is 27–30px normal weight in #FFFEFC with a `0 0 7px rgba(0,0,0,.3)` text shadow; subtitle 16–18px.
- The only webfont is an icon font, `icons-kabanchik`. Cyrillic support therefore comes from OS fonts (Segoe UI, Roboto and SF all cover Cyrillic).
- Source: [main CSS](https://kabanchik.ua/cloud-cgi/static/hoggy/static/css/responsive/main-hcfc9ddccfe49115f51fcee5eb14f00e04.css), [site CSS](https://kabanchik.ua/cloud-cgi/static/hoggy/static/build/site/site_5c030ab2266f94a57282.css), [vendor CSS](https://kabanchik.ua/cloud-cgi/static/hoggy/static/build/site/site_vendors_c6252f895f4a82260c34.css)

Imagery:
- Hero: a darkened documentary photo of a soldier with a flag patch. — [hero image](https://kabanchik.ua/cloud-cgi/static/hoggy/static/css/images/military-bg_@786-hcb8c884a8ba92500d1c38df561eb71d77.png)
- How-it-works: flat vector illustrations in brand green, yellow and orange with sparkles. — [illustration](https://kabanchik.ua/cloud-cgi/static/hoggy/static/build/site/images/hiw-1-xmOk4.png)
- Category icons: multi-colour line icons, e.g. an orange wrench for Handyman and a blue plug for Appliance repair, as 40×34px PNGs. — [icon example](https://images.kabanchik.ua/966d51a2-d80f-41cb-ae35-07655cb4777f.png)
- Performer cards use real user photos. App-store creatives use green backgrounds, star doodles, zig-zags and a smiling stock model. — [App Store](https://apps.apple.com/ua/app/id1193523632)

Tech stack:
- Homepage and order form run on an older stack ("hoggy") with hashed CSS-module classes, and the markup still carries an Internet Explorer warning.
- Content and SEO pages (category, safety, how-it-works, about, help) load from `/cloud-cgi/static/next/_next/` (Next.js) with Tailwind v4 variables, but keep the same system-ui font and inline colour tokens.
- Source: [homepage](https://kabanchik.ua/), [category page](https://kabanchik.ua/ua/kyiv/category/prybyrannia-kvartyr)

**OLX Ukraine tokens.** Inline in the services page HTML. — [OLX services](https://www.olx.ua/uk/uslugi/)
- Action and foreground: `--colorsBackgroundActionPrimary`, `--colorsForegroundPrimary` and `--colorsBorderActionPrimary` are all #02282C (near-black teal charcoal), with white text on action buttons.
- Teal ramp: BG-light #E9FCFB, light #C8F8F6, primary #23E5DB, dark #00A49F, BG-dark #085C5D.
- Yellow primary #FFCE32; red primary #FF5636; blue primary #3A77FF.
- Greys: #FAFBFB, #F2F4F5, #D8DFE0, #7F9799, #406367, charcoal #02282C.
- Font `--fontFamilyPrimary: Geomanist` (button label "GeomanistOLX"). Buttons: medium 16px/500/18px line-height, small 14px/500.
- Radii: none 0, small 2px, medium 4px, large 12px, full 9999px. Button container radius 4px; button heights 32/40/48px.

**Chysta Hata.** Inline CSS frequency counts on the homepage. — [Chysta Hata](https://chysta.com.ua/)
- Teal #65C7C4 (pill CTAs, chat bubble); text #443D3D (warm charcoal); slate #546A7B; amber accent #F7B32B; light greys #EDF0F5 and #F7F8FA; error #D9534C.
- Fonts: 'Proxima Nova' and 'Avenir Next Cyr' (Cyrillic cuts).
- Fully rounded pill buttons; component radii of 3–5px; illustrations in the "Why us" and service blocks.

**Rabotniki.ua.** Stylesheet frequency counts. — [Rabotniki.ua](https://www.rabotniki.ua/uk/)
- Blue #5385C2 (most frequent), orange #F46F44, green #0E9948, red #D8250C, text #252525, greys #757575 and #505050.
- Bootstrap system font stack; radius mostly 0.15rem (about 2.4px), with some 1rem.

### Inferences
- Kabanchik's palette (deep green trust colour plus orange action colour on warm off-white) is coherent and borrowable. The execution is dated:
  - a 13px body;
  - no brand typeface;
  - two coexisting front-end stacks;
  - legacy IE markup;
  - a hero image chosen for patriotic signalling rather than for explaining the product.
- For Fixture, the system-ui choice is a negative example: a single variable webfont with Latin and Cyrillic coverage would lift perceived quality at low cost.
- OLX is the best-crafted design system in the Ukrainian set, but it is a classifieds UI. Its value to Fixture is in components: filter chips, radius scale, button sizes and charcoal-on-white primary buttons.

### Gaps
- No public design-system documentation or Figma community file was found for Kabanchik (EVO) or OLX Ukraine. OLX tokens are group-wide naming and may not be Ukraine-specific.
- I did not measure live computed sizes in the app; the app visual notes come from App Store marketing screenshots (about 2022).

## 5. How multi-category services are organised, and how the provider side is presented

### Takeaway
Kabanchik's taxonomy is a three-level tree of 1,286 nodes (27 roots, 314 second-level, 945 third-level), exposed as a link directory on the homepage and as a flyout tree or type-ahead search in the order form. The provider side is a mature gig-supply machine:
- verification;
- category subscriptions and order alerts;
- a per-order "payment for access" fee of 6–51% deducted from a prepaid balance;
- an earned TOP-specialist status;
- sole-trader (ФОП) registration guides.

### Cited Findings
**Taxonomy:**
- The order page's embedded JSON contains 1,286 category records with `parent_id`: 27 roots, 314 at depth 1 and 945 at depth 2. — [order form](https://kabanchik.ua/ua/task/create) (counted from the embedded JSON)
- The app listing markets "more than 1,000 categories". — [App Store](https://apps.apple.com/ua/app/id1193523632)
- **Home-relevant roots and their depth:**
  - Handyman: plumber, electrician, "handyman by the hour", carpenter, locksmith, appliance installation.
  - Appliance repair: 13+ subtypes, with a third level by phone brand.
  - Finishing works: renovation, tiling, plaster, insulation, heating, drywall, painting, wallpaper, floors, doors, windows, facade, ceilings.
  - Construction; Furniture works.
  - Cleaning: apartments, deep, post-renovation, dry-cleaning, houses, windows, facades, eco, offices, restaurants, shops, grounds, disinsection, disinfection, deratisation, ozonation, after floods and fires, industrial, space organisation, other.
  - "Installation and repair of energy-saving devices" (generators, inverters).
  - Transport and storage; Household services; Pet services; Volunteer help.
  - Source: [homepage](https://kabanchik.ua/), [category page sidebar](https://kabanchik.ua/ua/kyiv/category/prybyrannia-kvartyr)
- **Grouping above the tree:** five audience tabs (Home, Delivery, Freelance, Tutors, Business). A Digital Marketing / AI services / Design / Web-dev cluster sits alongside the home trades. — [homepage](https://kabanchik.ua/)
- **The form adapts by category.** It is flagged in config (e.g. `is_ikea_category`), and cleaning shows the area-plus-add-ons calculator. — [order form](https://kabanchik.ua/ua/task/create)
- **City × category SEO pages** exist (e.g. `/ua/kyiv/category/prybyrannia-kvartyr`, `/ua/dnipro/category/prybyrannia-kvartyr`) with "best cleaning companies" tag pages. — [category page](https://kabanchik.ua/ua/kyiv/category/prybyrannia-kvartyr)

**Provider recruitment and onboarding:**
- `/registration/performer` is a split choice: "Почати заробляти" (Start earning) vs "Замовити послугу" (Order a service). — [registration](https://kabanchik.ua/ua/registration/performer)
- The jobs landing page ("Робота в Києві", work in Kyiv) shows 1,942 open orders and a five-step how-to: register and get verified, fill in the profile and prices, pick an order and press "Виконати" (Do it), do the job, get paid and exchange reviews.
- It also has an app promo and a salary table by year, 2021–2026. For example, housekeeper monthly figures run from 22,000 (2021) to 45,000 UAH (2026).
- Source: [Kabanchik jobs](https://kabanchik.ua/ua/rabota)

**Verification:**
- Three steps: confirm email, choose work categories, complete a questionnaire with passport data (individuals) or company documents (companies). Moderation takes up to 5 days, after which the profile gets "Перевірений виконавець" (Verified performer) status. — [help: verification](https://kabanchik.ua/ua/help/kak-projti-proverku)
- The safety page lists phone, document, email and profile-photo confirmation. — [Safety](https://kabanchik.ua/ua/safety)
- The UA bundle contains strings for scanning a QR code to send a copy of a digital document via the Diia state app, references to Diia.Signature (Дія.Підпис), and `DiiaPopup` / `DiiaInfoPanel` UI components. — [UA i18n bundle](https://kabanchik.ua/cloud-cgi/static/hoggy/static/build/site/uk_ef41d5e67ebb1fecf2db.js), [site CSS](https://kabanchik.ua/cloud-cgi/static/hoggy/static/build/site/site_5c030ab2266f94a57282.css)

**Earnings and fees ("payment for access"):**
- 6% to 51% of order value depending on category and region, plus 20% VAT on the fee. For orders above 20,000 UAH the fee is fixed at 1,200 to 10,200 UAH (+VAT).
- Specialists can pay an extra "promotion" percentage, e.g. 10% access plus 20% promotion.
- The fee is charged from the specialist's balance only when the order is completed and closed. — [help: commission](https://kabanchik.ua/ua/help/komissiya-servisu)
- The bundle refers to a "Гарантійний платіж" (guarantee deposit/balance) from which the commission is deducted after closure. Help covers balance top-up, card withdrawal and IBAN. — [UA i18n bundle](https://kabanchik.ua/cloud-cgi/static/hoggy/static/build/site/uk_ef41d5e67ebb1fecf2db.js), [help index](https://kabanchik.ua/ua/help)

**Ratings and status:**
- Profile rating is the share of 5-star scores (5s divided by all scores, ×100); only 5s count as positive. Sub-ratings cover work quality, punctuality and politeness. — [help: rating](https://kabanchik.ua/ua/help/kak-raschityvaetsya-rejting-na-servise)
- **TOP-specialist status requires:**
  - ≥95% rating over the last 10 orders;
  - ≥10 reviews in a level-1 category;
  - success rate ≥50% of the category average;
  - balance ≥0 UAH.
  - Ranking is by the sum of completed order budgets over 90 days. Slots are limited per city and category; TOP profiles are highlighted and can attach "TOP offers". — [help: TOP specialist](https://kabanchik.ua/ua/help/kak-stat-top-specialistom)
- **Supply nudges:** "Встигніть підписатися на замовлення першим! 😎" (Be first to subscribe to the order!); a help article on getting orders in the first 5 minutes; a "Сертифікат для новачків" (newcomer certificate); sole-trader registration explainers. — [UA i18n bundle](https://kabanchik.ua/cloud-cgi/static/hoggy/static/build/site/uk_ef41d5e67ebb1fecf2db.js), [help index](https://kabanchik.ua/ua/help)
- **Performer app** features: manage current orders, search and filter new orders by city, district and category, view address and attachments, and react instantly to customer offers. 14 work categories are listed for providers. — [App Store performer](https://apps.apple.com/ua/app/id1120683645)

**Other providers:**
- OLX shows only "on OLX since" and last-online for sellers; monetisation is paid ads and bumps. — [OLX listing](https://www.olx.ua/d/uk/obyavlenie/uborka-ot-chastnika-klining-kvartiry-doma-ofisa-IDZVnnh.html)
- Rabotniki has "Працевлаштування" (employment), vacancies, CVs and a forum. — [Rabotniki.ua](https://www.rabotniki.ua/uk/)
- Chysta Hata recruits its own cleaners: about 50 applicants yield 2–3 hires, through an interview, test task, internship and trial period (AIN 2021, older). — [AIN 2021](https://ain.ua/2021/07/29/chysta-hata/)

### Inferences
- Kabanchik's information architecture (audience tabs, then 27 roots, then 314, then 945, with counts and "show more") shows that a multi-trade taxonomy can scale. But the directory-of-links presentation suits SEO more than discovery. For Fixture's day-one multi-service launch, a shallow first level (about 6–8 home trades) with search is more appropriate than exposing depth.
- Kabanchik's provider economics (high, variable take rates charged from a prepaid balance) and gamified TOP status show what a bid marketplace needs to keep supply responsive. In a matched, fixed-slot model like Fixture's, a comparable "earned badge" (rating threshold plus volume) could drive matching priority rather than bid visibility.

### Gaps
- I did not see the provider-side web dashboard or the actual Diia verification screens (they require a performer account). Whether Diia verification is mandatory or optional is unconfirmed.
- The unlabelled counts next to Kabanchik categories (e.g. Cleaning 181,413) are not defined on the page; they may be orders, reviews or specialists.

## 6. Trust signals (guarantees, verification, reviews, insurance, price transparency)

### Takeaway
Kabanchik's trust stack:
- passport-checked "Verified" badges with Diia hooks;
- 5-star-share ratings with three sub-scores and visible review counts;
- an earned TOP badge;
- confidential address fields;
- a narrow compensation programme (up to 1,000 UAH, police report required).

Its guarantee messaging is internally inconsistent (insurance and escrow claimed; cash-only in practice). Cleaning companies lean on fixed public price lists and damage promises. OLX offers almost none.

### Cited Findings
- **Kabanchik safety page:**
  - Verification covers phone, documents, email and profile photo.
  - Ratings and reviews are public.
  - A "Програма захисту Замовників" (Customer Protection Programme) may compensate customers harmed by a specialist's dishonest actions. To claim, the customer must: have created the order on-site; provide a police report naming the specialist; provide passport and tax-ID (РНОКПП) scans; apply within 30 days of closure; and not have been compensated in the last 90 days.
  - Quality complaints are not considered. Payouts are taxable. Orders outside Ukraine or in temporarily occupied territories are excluded.
  - Source: [Safety](https://kabanchik.ua/ua/safety)
- **The compensation cap is up to 1,000 UAH per order** (the help page names it "Страховка завдань", task insurance). — [help: guarantees](https://kabanchik.ua/ua/help/kakie-garantii-predostavlyaet-servis)
- **How-it-works advertises three guarantees:** verified specialists (passport check), "payment via the site" with the service holding funds, and "every order is insured". — [How it works](https://kabanchik.ua/ua/how-it-works). This conflicts with help, which says cash only: [help: payment](https://kabanchik.ua/ua/help/kakie-sushestvuyut-metody-oplaty).
- **Review surfaces:**
  - Performer cards show score, review count and % positive.
  - Category pages show recent reviews with the job title and an aggregate ("24,933 reviews in category").
  - Ratings are split into quality, punctuality and politeness. — [category page](https://kabanchik.ua/ua/kyiv/category/prybyrannia-kvartyr), [help: rating](https://kabanchik.ua/ua/help/kak-raschityvaetsya-rejting-na-servise)
- **Privacy-by-design fields:** "Конфіденційні дані" (confidential data) and "Будинок (конфіденційно)" (building number, confidential) are shown only to the selected specialist. Contact details are revealed only to the chosen specialist. — [order form](https://kabanchik.ua/ua/task/create)
- **Kabanchik price transparency:**
  - Per-city price tables with a "current as of October 2026" stamp.
  - The calculator estimate inside the order form.
  - Customers can record the actual amount paid after completion. — [category page](https://kabanchik.ua/ua/kyiv/category/prybyrannia-kvartyr), [order form](https://kabanchik.ua/ua/task/create)
- **Kabanchik's own survey (2021 vs 2024):** "specialist raised price after accepting" complaints rose from 6% to 10%, and "couldn't find a specialist" from 49% to 52% of dissatisfied clients. — [Ekonomichna Pravda](https://epravda.com.ua/biznes/domashniy-mayster-na-godinu-yak-zminivsya-rinok-poslug-800837/)
- **Chysta Hata trust blocks:**
  - Maids hold sanitary books, are trained and pass a test.
  - It claims to be "the only service with an open price list".
  - It promises to compensate damage.
  - It brings all products and equipment. — [Chysta Hata](https://chysta.com.ua/)
  - In 2021 it used an internal damage fund instead of insurers (claims were too slow), and it called any client who rated a cleaning below 4/5. — [AIN 2021](https://ain.ua/2021/07/29/chysta-hata/)
- **OLX** shows seller tenure and last-online, a report button and generic safety rules. No verification badge appeared on the sampled service listing. — [OLX listing](https://www.olx.ua/d/uk/obyavlenie/uborka-ot-chastnika-klining-kvartiry-doma-ofisa-IDZVnnh.html)
- **Kabanchik awards (self-reported):** The Best Consumer Startup 2013. PaySpace Magazine Awards "best marketplace": 2nd place in 2017, 2018 and 2020, 3rd place in 2019. — [About](https://kabanchik.ua/ua/about)

### Inferences
- The Kabanchik pattern worth copying is not its guarantee but its granular reputation: three-axis ratings, visible counts, % positive and an earned badge, together with confidential-until-assigned address fields.
- A UK product should avoid Kabanchik's mismatch between advertised insurance or escrow and the real cash-only flow. Fixture's guarantee copy must match its actual payment and insurance mechanics.

### Gaps
- No independent verification of Kabanchik compensation payouts, or of how many claims are paid.
- No evidence of third-party insurance partners for any Ukrainian platform in 2026.

## 7. Mobile app vs web emphasis, and wartime adaptations

### Takeaway
Kabanchik is web-first for demand (SEO pages, desktop order form) with companion apps. Both apps are maintained, but the customer app's store creatives are about four years old, and the performer app (1M+ installs) is the heavier mobile surface. Wartime shows up everywhere:
- a soldier hero and a "Together to victory!" banner;
- a volunteer-help category;
- exclusion of occupied territories from protection;
- power-outage-driven demand (generators, voltage relays, appliance repair);
- a cleaning company selling "cleaning without electricity";
- support moderation against saboteur tasks.

### Cited Findings
- **Kabanchik mobile web (375px):**
  - Header: green pig-snout icon, orange-outlined "Створити замовлення ▾" (Create order) pill, and a profile icon.
  - Full-bleed photo hero; full-width search input above a full-width orange "Знайти фахівця" (Find a specialist) button.
  - Audience tabs in a 2-column icon grid; categories stack in one column with coloured line icons.
  - Source: [homepage](https://kabanchik.ua/), browser observation at 375×812
- **App installs:** customer app 500k+ (Google Play, 4.18★); performer app 1M+ (3.24★). — [Play customer](https://play.google.com/store/apps/details?id=ua.kabanchik.customer), [Play executor](https://play.google.com/store/apps/details?id=ua.kabanchik.executor)
- **Wartime UI:** the hero background file is named `military-bg` and shows a soldier with a flag patch. Above the H1 sits a "UA" tile with "Разом до перемоги!" (Together to victory!). — [homepage](https://kabanchik.ua/), [hero image](https://kabanchik.ua/cloud-cgi/static/hoggy/static/css/images/military-bg_@786-hcb8c884a8ba92500d1c38df561eb71d77.png)
- **Volunteer help category:** a root with subcategories for help to elderly people, transport, fuel delivery, housing and food delivery. Root count 362,701. — [homepage](https://kabanchik.ua/), [volunteer category](https://kabanchik.ua/ua/kyiv/category/volonterska-dopomoha)
- **March 2022 (older):** Kabanchik shifted its main effort to volunteering. Help-category orders were about 40% transport, 30% medicine delivery and 18% food. Ads and experiments were paused, and support reviewed every task to filter occupier sabotage tasks. — [AIN 2022](https://ain.ua/2022/03/15/fokus-volonterstvo-yak-praczyuye-kabanchik-ua-v-umovah-vijny/)
- **The About page cites** an EVO platform for volunteer requests launched at the Ministry of Digital Transformation's initiative. — [About](https://kabanchik.ua/ua/about)
- **Demand shifts (Dec 2024):**
  - Generator installation and repair, fridge, washing-machine and boiler repair after outages, and voltage-relay installation all rose.
  - A new service appeared: standing in queues at territorial recruitment centres (ТЦК) for men updating military records.
  - Construction and repair prices roughly doubled from 2021 to 2024; handyman prices rose about 50%.
  - Tasks per active specialist went from 16 (2021) to 13 (2022) to about 17 (late 2024).
  - Kabanchik tracks supply with an "Offer Rate" metric, where above 90% means adequate supply. — [Ekonomichna Pravda](https://epravda.com.ua/biznes/domashniy-mayster-na-godinu-yak-zminivsya-rinok-poslug-800837/)
- **Chysta Hata blackout product:** "Стандартне прибирання без світла" (standard cleaning without electricity), same prices as standard (1-room 1,500 UAH). The customer must prepare 10 litres of technical water for the maid. Kärcher vacuum delivery is priced individually. The product copy says "we do it even without power". — [Chysta Hata blackout cleaning](https://chysta.com.ua/services/lightsout)
- **Regulation coming:** Ukraine's digital-platforms law No. 15111-д passed in full and takes effect on 1 January 2027.
  - Platforms such as OLX and Kabanchik become tax agents and must register with the tax service by end-2026.
  - Individuals without sole-trader (ФОП) status pay a 10% single payment instead of 18% PIT plus military levy.
  - Sole traders must be registered as such on the platform. — [AIN June 2026 column](https://ain.ua/2026/06/16/iak-zakon-pro-cifrovi-platformi-vpline-na-biznes-kolonka/) (an opinion column, not the statute)

### Inferences
- The wartime hero is understandable in Ukraine but is a pure brand and solidarity choice. It should not be transplanted into Fixture's design. The transferable lesson is resilience productisation: Chysta Hata turned an outage constraint into a named, priced product with a one-line customer preparation instruction.
- The coming tax-agent regime will likely push Ukrainian platforms toward on-platform payments and sole-trader onboarding flows in 2027. Kabanchik already ships sole-trader explainers, which is a UK-analogous pattern (self-employed onboarding and UTR/HMRC guidance).

### Gaps
- No 2025–2026 article quantifying Kabanchik's current app vs web split of orders.
- No evidence found of air-raid or shelter-aware scheduling features (e.g. auto-reschedule on alerts) in any Ukrainian home-services product.

## 8. UX critiques, case studies (Behance/Dribbble/Medium/DOU), awards

### Takeaway
I found no published redesign case study, Behance/Dribbble project or DOU or Medium UX critique of Kabanchik or of any live Ukrainian cleaning-booking product. The only Ukrainian write-ups are founder stories (Settory on DOU in 2016; Chysta Hata on AIN in 2021) and unverified designer portfolio concepts. Ukraine's strong design-studio scene does not show up in this category, at least in sources I could reach.

### Cited Findings
- **Settory (DOU "Проектор", 6 July 2016, older):**
  - Founders Stanislav and Yaroslav Prysiazhniuk. Stanislav was a UX/UI consultant at Toptal.
  - Bootstrap v3 was used for lack of time for custom design; the landing page was built in one evening.
  - Payments via LiqPay hold, charged on completion; registration was required before ordering; about ten cleanings were done in early weeks.
  - Source: [DOU 2016](https://dou.ua/lenta/articles/dou-projector-settory/)
- **"CleanStory" concept:** a cleaning booking platform concept by Ukrainian designer Yulia Sadova. Process listed: competitor analysis, persona, JTBD, journey map, user flows, IA, wireframes, prototype and visual design. Goal: pick cleaning type and extras and book in a few steps with easy rescheduling. — [LinkedIn profile](https://ua.linkedin.com/in/yulia-sadova) (via search summary; portfolio not opened, concept only)
- **"CLEANY":** a freelance portfolio entry by a Kyiv designer for a cleaning-company SaaS (client site plus mobile app: online booking, order status, client account). — [Freelancehunt (search result)](https://freelancehunt.com/en/freelancer/echocode.html) (via search summary only; unverified)
- **Halo Lab's marketplace design service page** describes its approach: design buyer and seller flows as separate information architectures, with search, listing, messaging, transaction and review flows built as one system, and supply/demand homepage paths plus trust signals. It is a service page, not a Ukrainian home-services case study. — [Halo Lab](https://www.halo-lab.com/service/ui-ux-design-marketplace)
- **Dribbble searches** ("kabanchik", "cleaning service app", "handyman app") returned empty pages (blocked) via both direct fetch and WebFetch. Web searches for Kabanchik on Behance or Dribbble returned no Kabanchik project. — [Dribbble search](https://dribbble.com/search/kabanchik)
- **Kabanchik awards (self-reported):** Best Consumer Startup 2013; PaySpace Magazine Awards "best marketplace" 2nd (2017, 2018, 2020) and 3rd (2019). No design-specific award found. — [About](https://kabanchik.ua/ua/about)
- **User-reported quality issues (Kabanchik's own 2024 survey):** 52% of dissatisfied clients couldn't find a specialist; 10% saw price raised after acceptance; 8% cited lack of professionalism. — [Ekonomichna Pravda](https://epravda.com.ua/biznes/domashniy-mayster-na-godinu-yak-zminivsya-rinok-poslug-800837/)
- **Store ratings:** the performer app is markedly lower (3.24★ Google Play, 3.9★ App Store) than the customer app (4.18★, 4.5★). — [Play executor](https://play.google.com/store/apps/details?id=ua.kabanchik.executor), [App Store performer](https://apps.apple.com/ua/app/id1120683645), [Play customer](https://play.google.com/store/apps/details?id=ua.kabanchik.customer), [App Store customer](https://apps.apple.com/ua/app/id1193523632)

### Inferences (my own UX critique, based on the live observations cited above)
**Kabanchik, strengths:**
- Progressive single-page form with sign-up last and Google SSO.
- Category-aware price calculator.
- Tappable date chips plus time windows (fast, thumb-friendly).
- An inline TOP-specialist rail that gives a direct-hire path.
- Confidential fields.
- Rich, granular reputation data.
- City × category landing pages with dated price tables, which give strong SEO and a price anchor.

**Kabanchik, weaknesses:**
- Dated typography (13px system-ui) and two front-end generations.
- The hero communicates solidarity, not value.
- The homepage is a link farm with unlabelled counts.
- No instant price or booking; payment is cash only, against guarantee copy that implies escrow and insurance.
- No recurring product, even though "regular cleaning" is a core cleaning use case.
- Performer-app satisfaction is low.

**Chysta Hata:** clear price cards and bundle logic, undermined by a template look, call-back-only booking and slow lazy-loaded imagery.

**OLX:** polished components but no service-specific trust or booking.

### Gaps
- Behance could not be searched effectively (client-rendered). Ukrainian studios such as Halo Lab, Tubik, Cieden and Fireart may have unpublished or NDA'd home-services work that I could not see.
- No Medium/DOU UX teardown of Kabanchik found; no usability study data.

## 9. Ranked verdict: best-designed Ukrainian service for a multi-service local marketplace

### Takeaway
1. **Kabanchik.ua** is the clear Ukrainian winner on product and conversion design for a multi-service marketplace. It has the taxonomy, request form with calculator, reputation system, provider tooling and SEO landing template. Its visual design is dated, though, and its bid, cash-only, one-off model fits Fixture's fixed-slot recurring model poorly.
2. **Chysta Hata** ranks second as a fixed-price recurring-cleaning reference.
3. **OLX Services** ranks third: the best visual system, but a classifieds model.
4. **Rabotniki.ua** ranks fourth: tender model plus price index.
5. **Generic cleaning-company sites** rank fifth.

No Ukrainian service is likely to be the single best-designed service across the US, Poland, Ukraine and Russia. Ukraine's contribution should be specific components, not a whole design.

### Cited Findings
The ranking rests on the evidence in sections 1–8. Scores are my own judgement, out of 10: design quality / conversion design / fit for Fixture.

1. **Kabanchik.ua: about 6 / 7 / 5.**
   - Only scaled Ukrainian multi-service marketplace: 27 roots and 1,286 nodes, 5M+ lifetime orders. — [About](https://kabanchik.ua/ua/about), [order form](https://kabanchik.ua/ua/task/create)
   - Well-built request funnel and reputation system. — [order form](https://kabanchik.ua/ua/task/create), [help: rating](https://kabanchik.ua/ua/help/kak-raschityvaetsya-rejting-na-servise)
   - Held back by visual age, cash-only payment and no recurring product. — [help: payment](https://kabanchik.ua/ua/help/kakie-sushestvuyut-metody-oplaty), [help: regular orders](https://kabanchik.ua/ua/help/kak-sozdat-zadanie-na-postoyannoj-osnove)
2. **Chysta Hata: about 4 / 6 / 6 (for cleaning only).**
   - Fixed room-count price grid, prepaid bundle discounts (2 cleanings −10%, 3 −13%, 4 −16%, 5+ −20%, with unused cleanings giftable) and a blackout product. — [Chysta Hata +](https://chysta.com.ua/services/chystahataplus), [blackout cleaning](https://chysta.com.ua/services/lightsout)
   - Template site with call-back booking. — [standard cleaning](https://chysta.com.ua/services/basic)
3. **OLX Services: about 7.5 / 3 / 2.**
   - Tokenised modern design system (Geomanist, #02282C primary, teal #23E5DB/#00A49F, radii 2/4/12/9999px). — [OLX services](https://www.olx.ua/uk/uslugi/)
   - No booking, payment or service trust layer. — [OLX listing](https://www.olx.ua/d/uk/obyavlenie/uborka-ot-chastnika-klining-kvartiry-doma-ofisa-IDZVnnh.html)
4. **Rabotniki.ua: about 3.5 / 4 / 3.**
   - Bootstrap-era UI. The public price index (28,536 prices, 1,371 work types) is a strong transparency device for repair trades. — [Rabotniki.ua](https://www.rabotniki.ua/uk/)
5. **Single-company cleaning sites (CleanUp Lviv, Procleaning, Clean Lviv): about 3 / 3 / 2.** WordPress or Next templates with phone and messenger CTAs and "from" prices. — [cleaning.lviv.ua](https://cleaning.lviv.ua/), [procleaning.com.ua](https://procleaning.com.ua/), [clean.lviv.ua](https://clean.lviv.ua/)
- **Not ranked:** Rozetka (services as checkout SKUs) — [Rozetka](https://rozetka.com.ua/ua/srvc0053/p178961350/); Settory (defunct) — [DOU 2016](https://dou.ua/lenta/articles/dou-projector-settory/).

### Inferences
**Concrete Ukrainian components worth adapting for Fixture (from Kabanchik unless noted):**
1. **Single-page progressive request form.** Category, details, address, date, price, contact, with sign-up last and Google SSO.
2. **Category-specific calculator inside the form.** For cleaning: m² or bedrooms, add-on checkboxes, who supplies products. For Fixture this should output a fixed price, not "negotiable".
3. **Horizontal date-chip strip** (month / big day number / weekday, selected = solid brand colour) **plus time-window radios.** For Fixture it would become "pick your weekly slot", with day of week and window.
4. **Confidential fields** (door code, flat number) revealed only to the assigned pro.
5. **Reputation block on pro cards.** Photo, last-seen, review count, % positive, three sub-scores (quality, punctuality, politeness), and an earned TOP badge with published thresholds.
6. **City × service SEO landing template.** Hero with two CTAs (book / become a pro), a three-step how-to, pro cards, recent reviews with the job name, a dated price table and FAQ.
7. **Supply-side split entry ("Start earning" vs "Order a service")** and a jobs landing page with a five-step earn flow plus self-employment registration guides. The UK equivalent is HMRC self-employment guidance.
8. **From Chysta Hata:** room-count price cards and prepaid multi-visit bundles with escalating discounts. This is the closest Ukrainian analogue to Fixture's weekly or fortnightly plan pricing.
9. **From OLX:** charcoal-primary button style and a restrained radius scale (4px controls, 12px cards, full pills) as a modern counterpoint to Kabanchik's styling.

**Patterns to avoid:**
- Bid or auto-assign uncertainty at checkout.
- Cash-only settlement.
- Guarantee copy that overstates protection.
- An unlabelled category link farm on the homepage.
- A hero that doesn't state the offer.

**Overall:** for the cross-country decision, Ukraine is unlikely to supply the "single best-designed service". Kabanchik's IA and funnel are solid but conventional, and its visual layer is the weakest of the major marketplaces likely to be compared (TaskRabbit, Thumbtack, Fixly, Profi.ru, YouDo).

### Gaps
- Scores are qualitative judgements, not measured conversion data. No Ukrainian platform publishes funnel conversion rates.
- The post-publish offer and selection screens on Kabanchik web, the provider dashboard and the Diia verification UI were not directly observed in 2026, so those parts of the teardown rely on help-centre text and about-2022 app screenshots.
