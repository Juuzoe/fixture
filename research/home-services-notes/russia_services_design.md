# Russian home-services marketplaces and cleaning booking: design teardown (state as of 20 October 2026)

How this was gathered: live HTML and CSS were fetched on 20 Oct 2026 from a UK IP (Birmingham). Pages were rendered in a real browser to take screenshots and computed styles, and the booking wizards were walked up to the point where personal data is requested. Hex values come from live CSS custom properties or `getComputedStyle`, not from screenshots. No phone numbers or personal data were entered, so steps that sit behind a phone or SMS gate were not observed.

Access notes, where they affect what could be seen:
- Avito blocked the browser with a "Доступ ограничен: проблема с IP" page ("access restricted: IP problem"), but plain HTTP requests returned full HTML and CSS.
- YouDo shows a JS challenge (servicepipe.tech) to non-browser clients. A normal browser passed it without a CAPTCHA, and the Wayback copy dated 2026-10-05 holds only the challenge page.
- remontnik.ru returned a Cloudflare 403. getclean.ru and helpers.ru did not respond.
- Yandex geolocated the visit and showed "Каталог услуг в Бирмингеме" ("service catalogue in Birmingham"). Its hero image failed to load in mobile emulation.

---

## 1. Which services are active in 2026, and which are relevant

### Takeaway
Five services are live and observable in October 2026: Qlean (fixed-price cleaning, Moscow and St Petersburg), Profi.ru (a 10-vertical marketplace that now also runs a fixed-price "Под ключ" ("turnkey") mode), Yandex Uslugi (renamed **Яндекс Исполнители / "Yandex Ispolniteli"** but still on uslugi.yandex.ru), YouDo (task-and-bid model) and Avito Услуги (classifieds-style). No evidence was found of a Sber or Kuper home-services booking product. Ozon Услуги exists in older coverage, but its 2026 status was not verified.

### Cited findings
- **Qlean is live.** The footer reads "© 2026, Qlean". The city switcher offers Moscow and St Petersburg. Top-level tabs are Уборка (cleaning) and Химчистка (dry cleaning). Sub-nav: Поддерживающая (regular), Окна (windows), Генеральная (deep), После ремонта (after renovation), Кондиционеры (air conditioners), Премиум (premium), Сертификат (gift certificate). — [qlean.ru](https://qlean.ru/)
- Qlean's client iOS app is published by KLIN.RU OOO. The listing claims about 3,000 vetted cleaners, a subscription with discounts of up to 20%, payment only after the clean (card or cash), and the option to assign a favourite cleaner. One storefront shows 4.8 from 70 ratings, which suggests this storefront's data is small or stale. — [App Store: Qlean](https://apps.apple.com/ru/app/1011771034); [App Store (US, ru)](https://apps.apple.com/us/app/qlean-%D1%83%D0%B1%D0%BE%D1%80%D0%BA%D0%B0-%D0%BA%D0%B2%D0%B0%D1%80%D1%82%D0%B8%D1%80/id1011771034?l=ru)
- Qlean runs a separate cleaner app, "Мои Уборки" ("My Cleanings"). It advertises earnings of up to 100,000 RUB and a self-chosen schedule. — [App Store: Мои Уборки](https://apps.apple.com/us/app/id1225188664)
- Qlean ownership is unclear. InCRussia reports that founders Alexander Korovin and Nikita Pavlov sold their stakes "in July", but the year is not given in the snippet. Older items cover a PIK-Comfort partnership and the 2018 acquisition of Washdrop by "Qlean.Стирка" (Qlean Laundry). — [InCRussia (Shelly co-founder item)](https://incrussia.ru/news/soosnovatel-shelly-ushel-iz-proekta/); [InCRussia: PIK](https://incrussia.ru/news/servis-qlean-pomozhet-s-uborkoj-kvartir-zhitelyam-domov-pik/); [InCRussia: Washdrop](https://incrussia.ru/news/qlean-pokupaet-washdrop/)
- **Profi.ru is live.** The footer reads "© ПРОФИ.РУ, 2006–2026", with country switches for Russia, Belarus and Kazakhstan. Reviews on the homepage are dated 17–19 October 2026. — [profi.ru](https://profi.ru/)
- **Yandex Uslugi has been renamed.** The `<title>` and og:title now read "Яндекс Исполнители — поиск услуг и специалистов" ("Yandex Ispolniteli: find services and specialists"), and the domain is still uslugi.yandex.ru. Yandex's terms and help pages also use the new name. No dated rename announcement was found. — [uslugi.yandex.ru](https://uslugi.yandex.ru/); [Yandex terms](https://yandex.ru/legal/uslugi_termsofuse/); [Yandex help for providers](https://yandex.ru/support/uslugi-masters)
- **YouDo is live.** The footer reads "© 2026 YouDo (youdo.com, youdo.ru, юду.рф)". The homepage says it has been operating for more than 14 years. — [youdo.com](https://youdo.com/)
- **Avito Услуги (Avito Services) is live.** The services root lists 5,481,363 listings across Russia, and the Moscow cleaning category shows 2,903. The footer reads "© ООО «КЕХ еКоммерц» 2007–2026". — [avito.ru services](https://www.avito.ru/all/predlozheniya_uslug); [avito.ru Moscow cleaning](https://www.avito.ru/moskva/predlozheniya_uslug/uborka_klining-ASgBAgICAUSYC7L3AQ)
- **Ozon.** Ozon launched an "Ozon Услуги" (Ozon Services) section with more than 800 offers in 12 categories, starting in Moscow. Ozon checks permits, fixes the price, and takes about a 5% commission. Ozon and YouDo also launched appliance installation in 12 categories in September 2020, using YouDo's escrow ("сделка без риска", "risk-free deal"). — [Skillbox](https://skillbox.ru/media/business/zarabotal_servis_ozon_uslugi/); [Retail.ru 2020](https://www.retail.ru/news/ozon-i-youdo-zapustili-servis-ustanovki-bytovoy-tekhniki-8-sentyabrya-2020-197486/)
- **Kuper (formerly SberMarket).** A February 2026 release pairs Kuper's cleaning-product sales data with cleaning-service data from Avito Услуги. It does not show Kuper selling services itself. — [Retail.ru, 13 Feb 2026](https://www.retail.ru/news/kuper-rossiyane-stali-chashche-vybirat-rossiyskuyu-bytovuyu-khimiyu-i-klining-13-fevralya-2026-274488/)
- **Other cleaning brands.** A Lifehacker "best cleaning companies in Moscow 2026" list ranks Cleanon (cleanon.ru) first, ahead of Kolibri, Клининг24, Sirius, Домовёнок and Qlean. It is a press release supplied by Cleanon, not independent research. — [Lifehacker](https://lifehacker.ru/spisok-luchshix-kliningovyx-kompanij-moskvy-2026/)

### Inferences
- Qlean remains the only Russian service with a productised, fixed-price cleaning booking flow at scale. The others are lead or bid marketplaces. Profi's new "Под ключ" mode is the one place where a multi-category marketplace has adopted a Qlean-style fixed price.
- Getclean and Helpers may be defunct or geo-blocking. They are not credible design references for 2026.

### Gaps
- No dated source for the Yandex Uslugi to Yandex Ispolniteli rename.
- Qlean's current owner could not be confirmed. The founder share sale year is unverified.
- Ozon Услуги's 2026 status was not checked live.
- getclean.ru and helpers.ru were unreachable, so their status is unknown.

---

## 2. Homepage structure, section by section

### Takeaway
Qlean's homepage is a single-service sales page whose content does the selling: a promo bar, then an inline price form, eight benefit tiles, three steps, a room-by-room checklist with priced add-ons, a price table, cleaner cards, reviews, FAQ, app, and a closing CTA. Profi, Yandex and YouDo lead with search and then show a category grid. Profi's version is the most complete for a multi-service marketplace: search, then fixed-price shortcuts, then value props, then counted verticals, then an animated how-it-works, then verified reviews.

### Cited findings — Qlean ([qlean.ru](https://qlean.ru/), observed 20 Oct 2026)
The page is built from separate micro-frontend widgets. Their script names give the section order: topbar, navbar, info-banner, form, texts, reglament, prices, persons, feedback, faq, mobile-app, cta, footer. — [qlean.ru HTML](https://qlean.ru/)
1. **Topbar.** "Qlean" wordmark on the left. Tabs УБОРКА / ХИМЧИСТКА (cleaning / dry cleaning) sit in small caps, with the active tab in green and underlined. On the right are the city switcher, "Войти" (log in) and a Telegram icon. — [qlean.ru](https://qlean.ru/)
2. **Sub-nav.** A horizontal row of service links. The active link is green (#00B368). — [qlean.ru](https://qlean.ru/)
3. **Promo bar.** Full width and yellow. It offers 15% off regular cleaning for new customers with code HELLO15. — [qlean.ru](https://qlean.ru/)
4. **Hero and calculator.** The H1 is the service name, centred, with a subline "from 3,090 RUB". Below it is a single-row form:
   - a "− 1-комнатная +" stepper (rooms)
   - a "− 1 санузел +" stepper (bathrooms)
   - a phone field masked as +7 (___) ___-__-__
   - a green "Рассчитать стоимость" (calculate price) button
   - a consent line underneath

   A captcha modal is pre-mounted in the DOM, and the form posts to `/http/form/submit`. — [qlean.ru](https://qlean.ru/); [form widget JS](https://widgets.cloud.qlean.ru/master/web-widget-form/assets/client.9cf6bbbcfb9341696243_0.10.0.js)
5. **Benefit grid.** Eight bordered tiles in a 4×2 grid, each with a line icon, a bold title and two lines of grey text:
   - 11 years and more than 4 million cleanings
   - strict selection and training
   - quality guarantee (the cleaner fixes defects)
   - favourite cleaner when subscribed
   - support
   - discounts for regulars
   - "honest price": pay per room, not per m²
   - app

   — [qlean.ru](https://qlean.ru/)
6. **How it works.** Three bordered cards headed with small-caps numbered labels: (1) calculate the price online without calls; (2) order, with no prepayment needed on the site; (3) spend time with loved ones. — [qlean.ru](https://qlean.ru/)
7. **What's included ("reglament").** Tabs for Whole flat, Kitchen, and Bathroom & WC. Each tab has three columns: a room photo, an "Входит в стоимость" (included) list with ⓘ tooltips, and a "Можно добавить" (can add) list with prices in green. Add-ons include:
   - windows: 800 RUB per window
   - balcony glazing: 1,800
   - pet hair removal: 500
   - courier-delivered vacuum: 1,000
   - experienced cleaner: 1,200
   - ironing: 800 per hour
   - key pickup or drop-off: 800 each
   - chandelier: 600
   - fridge: 700
   - oven: 600
   - microwave: 300
   - kitchen cabinets: 900
   - "complex kitchen": 1,700
   - limescale removal: 900

   Long lists collapse behind "Ещё N опций" (N more options). A "Премиум" upsell costs +2,300. — [qlean.ru](https://qlean.ru/)
8. **What's not included.** Six exclusions, for example deep stains, dusting walls, and more than two cleaners. Each one cross-sells the deep clean. — [qlean.ru](https://qlean.ru/)
9. **Price table.** "Depends on number of rooms, not square metres":
   - 1-room: from 3,090
   - 2-room or studio with separate bedroom: from 3,690
   - 3-room or 2-room with kitchen-living room: from 4,190

   A footnote says these are weekly subscription prices with one bathroom and no extras. — [qlean.ru](https://qlean.ru/)
10. **Cleaners.** A row of four portrait cards with first name, star rating and number of cleanings (for example 4.9 · 119; 4.9 · 273). — [qlean.ru](https://qlean.ru/)
11. **Reviews.** "Average 4.8 of 5 from 372,515 reviews", with cards showing a star score, first name, text and a "Раскрыть" (expand) control. — [qlean.ru](https://qlean.ru/)
12. **FAQ.** An accordion. It defines bathrooms as the number of toilets and says bonus points can cover 15% of the price. — [qlean.ru](https://qlean.ru/)
13. **App block, SEO text, closing CTA.** The closing CTA is a final "Рассчитать стоимость" button. — [qlean.ru](https://qlean.ru/)
14. **Footer.** Platform links (help, docs, prices, reviews, "Стать клинером" (become a cleaner), vacancies), a services list, cities, and links to room-count landing pages. — [qlean.ru](https://qlean.ru/)

### Cited findings — Profi.ru ([profi.ru](https://profi.ru/), observed 20 Oct 2026)
1. **Header.** A red "профи.ру" wordmark, a city switcher, "Сайт для специалистов ↗" (site for specialists) and "Вход и регистрация" (log in / sign up). A thin advertising banner sits above it. — [profi.ru](https://profi.ru/)
2. **Hero.** The H1 is "Быстрый поиск специалистов" (fast specialist search), large and black. Below it is a counter: 21,855,306 clients have found their pro. A wide grey search field ("Услуга или специалист", service or specialist) sits next to a red "Найти" (search) button. — [profi.ru](https://profi.ru/)
3. **"Считайте, всё уже сделано" ("consider it done").** A large light-blue card with a 3D red push-button illustration sells the turnkey mode: "pros matched turnkey, rating from 4.8, price known immediately". Its CTA is "Нажать скорее" ("press now"). To the right is a stack of three fixed-price rows with arrow buttons, which rotate. Examples: lock repair from 2,500 RUB, washing-machine repair from 1,500, electrics from 3,500, dry cleaning from 4,000. — [profi.ru](https://profi.ru/)
4. **Four value props.** Specialists contact you; compare prices; verified pros (passport, experience, education); real reviews (only after the job, each one checked). — [profi.ru](https://profi.ru/)
5. **Supply counters and category grid.** "456,553 specialists in your region, 470,824 more remotely". Then 10 verticals, each with a headcount, five top sub-links and an "All N services" link. Examples: repair 218,424 people and 1,993 services; domestic staff 52,609 people and 405 services. — [profi.ru](https://profi.ru/)
6. **"Try the new Profi.ru".** A QR code that downloads the app. — [profi.ru](https://profi.ru/)
7. **How it works.** An illustrated mock-up of the actual wizard. It shows where to meet (remote / at the specialist / at mine), when (morning / day / evening), a "describe the task" step, and mock chat bubbles from pros with ratings ("Все вместе 2000 рублей", "2,000 roubles for everything"). It ends with "agree details and pay the specialist directly". — [profi.ru](https://profi.ru/)
8. **Reviews.** "863,796 reviews in the last 12 months, 836,639 positive." Each card shows the specialist's name and rating, the review count, an "Очень хвалят" (highly praised) badge, the reviewer, the date, the metro station or town, and the service. — [profi.ru](https://profi.ru/)
9. **Blog teasers, then the footer.** The footer has Clients, Specialists and Company columns, plus the QR code again. — [profi.ru](https://profi.ru/)

### Cited findings — Profi "Под ключ" landing ([profi.ru/pod-kluch](https://profi.ru/pod-kluch/))
- The hero is a large rounded container with a pale-blue gradient and the H1 "Под ключ от Профи.ру" ("turnkey from Profi.ru"). It has a red pill CTA, "Найти мастера за 5 минут" (find a tradesperson in 5 minutes), and three white feature cards with 3D illustrations (clock, coin, cup with star): matching in 5 minutes; price known immediately with no hidden extras; only pros rated 4.8 or higher. — [profi.ru/pod-kluch](https://profi.ru/pod-kluch/)
- Category cards with "from" prices: dry cleaning from 4,000; plumbing from 3,000; appliance installation from 3,000. — [profi.ru/pod-kluch](https://profi.ru/pod-kluch/)
- Trust claims: "only 1% of specialists pass selection" and "work is insured". — [profi.ru/pod-kluch](https://profi.ru/pod-kluch/)
- How it works in three steps: choose a service and see the price; pick a day and time; matched in 5 minutes. — [profi.ru/pod-kluch](https://profi.ru/pod-kluch/)
- A side-by-side comparison of "Под ключ" and "Обычный поиск" (normal search). Turnkey: price known in advance, pros rated 4.8+ only, Profi negotiates for you, matched in 5 minutes. Normal search: wait for offers and compare, beginners possible, negotiate yourself, first offer in 5–10 minutes. — [profi.ru/pod-kluch](https://profi.ru/pod-kluch/)
- Fixed price list: sofa from 3,000, mattress from 1,600, carpet 390/m², armchair 900, chair 500, rug from 1,500, curtains 1,740. — [profi.ru/pod-kluch](https://profi.ru/pod-kluch/)
- FAQ: the price is shown as soon as you start; it is guaranteed not to change; extras are also fixed; you can decline the matched pro; matching is free and you pay the pro only for the work; turnkey work is insured up to 50,000 RUB. — [profi.ru/pod-kluch](https://profi.ru/pod-kluch/)

### Cited findings — Yandex Ispolniteli ([uslugi.yandex.ru](https://uslugi.yandex.ru/))
- **Header.** The Yandex logo plus "Исполнители", a pill search ("Чем вам помочь?", how can we help?), and the links Создать заказ (create an order), Найти специалиста (find a specialist), Мои заказы (my orders), Стать исполнителем (become a provider) and Войти (log in). — [uslugi.yandex.ru](https://uslugi.yandex.ru/)
- **Hero.** A rotating banner on a grey-blue panel. The observed slide was the H1 "Установка бытовой техники" (appliance installation) with a large 3D wrench and an orange pill "Найти специалиста". — [uslugi.yandex.ru](https://uslugi.yandex.ru/)
- **Search card and categories.** A pill input with an orange "Найти" button, then a horizontal carousel of 3D category icons: installation, electrics, washing machines, furniture dry-cleaning, A/C, ironing, plumbing, fridges, pest control, waste removal. — [uslugi.yandex.ru](https://uslugi.yandex.ru/)
- **"Поручите дела специалистам" ("hand your tasks to specialists").** Large white rounded tiles, two per row on mobile. — [uslugi.yandex.ru](https://uslugi.yandex.ru/)
- **City catalogue.** A three-line model statement: describe the task and providers offer; choose by rating and reviews; agree the price yourself. Then a list of top-level categories (repair & construction, lawyers, moving & couriers, IT, beauty, rentals, car repair). — [uslugi.yandex.ru](https://uslugi.yandex.ru/)

### Cited findings — YouDo ([youdo.com](https://youdo.com/))
- **Header.** "YOU DO" logo, "Создать задание" (create a task), "Найти задания" (find tasks) and "Войти". — [youdo.com](https://youdo.com/)
- **Hero.** On the left, the headline "Освободим вас от забот" ("we'll free you from chores"), a subline, a white search card with an input and a green "Найти" button, an example query link, and a pale-green pill "Стать исполнителем и начать зарабатывать" (become a provider and start earning). On the right, a flat vector illustration of a multi-armed handyman holding tools. — [youdo.com](https://youdo.com/)
- **Categories.** "More than 5,000,000 providers across Russia" above 16 categories with icons, and an outline button "Посмотреть все услуги" (see all services). — [youdo.com](https://youdo.com/)
- **Stats row.** More than 12,000 services; 3,000,000 customers; more than 14 years; safe payment and insurance. — [youdo.com](https://youdo.com/)
- **How it works.** Three icons: describe the task (free, 3–4 minutes); get responses with prices, usually within 30 minutes; choose a provider. — [youdo.com](https://youdo.com/)
- **Review carousel.** Each card shows the task title, "provider found in X minutes", the price and payment type (СБР escrow or cash), the text, the date, the reviewer, and the provider's rating and job count. **The reviews shown are all dated 2021.** — [youdo.com](https://youdo.com/)
- **Blog, footer.** The footer has RuStore, App Store, Google Play and AppGallery badges. — [youdo.com/tasks/new](https://youdo.com/tasks/new)

### Cited findings — Avito Услуги ([avito.ru services](https://www.avito.ru/all/predlozheniya_uslug))
- **Services root.** The global Avito header, a search bar with region selector, and the H1 "Услуги" (services) with the listing count. Below it are about 11 big category tiles (moving, renovation, appliance repair, cleaning, events, beauty, construction, business, education, appliance installation, all), then a "Все услуги" (all services) taxonomy of about 37 top-level groups, each with sub-links. — [avito.ru services](https://www.avito.ru/all/predlozheniya_uslug)
- **Cleaning category (Moscow).** "Услуги уборки в Москве 2 903", with sub-category chips (deep clean, simple clean, windows, carpets, upholstery). Below are related-need blocks: "Сложные случаи" (difficult cases: waste removal, pest control), "Забота о близких" (caring for family: nannies, pet care) and "Бытовые услуги" (household services). Then come listing cards. — [avito.ru Moscow cleaning](https://www.avito.ru/moskva/predlozheniya_uslug/uborka_klining-ASgBAgICAUSYC7L3AQ)

### Inferences
- For Fixture's homepage, the strongest Russian pattern is a hybrid. Take Qlean's above-the-fold calculator and its "what's included / can add" checklist for cleaning. Wrap it in Profi's structure: search, then fixed-price shortcuts by trade, then value props, then categories, then verified reviews. That structure lets cleaning lead without hiding handyman and repair services.
- Qlean's "pay per room, not per m²" and its toilet-count definition of a bathroom are cheap clarity wins that suit UK bedroom/bathroom counts directly.

### Gaps
- The Avito services-root hero and listing grid could not be rendered visually because the browser was blocked by IP. The structure above comes from the HTML text.
- Yandex's hero rotates, so only one slide was observed.

---

## 3. Booking and request funnels, step by step

### Takeaway
Two fundamentally different funnels exist. Qlean is instant fixed price: rooms, bathrooms and phone on the homepage, no prepayment, subscription discounts, and a favourite cleaner. Profi's new turnkey wizard asks one question per screen, shows **a fixed price under each answer option**, and has a step rail and a percentage progress bar. YouDo, Yandex and normal Profi are bid flows: describe the task, receive offers, choose, negotiate. Avito is browse and contact. Of these, Profi's turnkey wizard is the closest analogue to a multi-trade fixed-price funnel.

### Cited findings
- **Qlean, step 1 (homepage).** Pick the room count and bathroom count with steppers, then enter a phone number. Pressing "Рассчитать стоимость" with the phone empty did nothing visible (no navigation). The phone is gated before the detailed price, even though "from" prices are shown. — [qlean.ru](https://qlean.ru/) (observed); [form widget](https://widgets.cloud.qlean.ru/master/web-widget-form/assets/client.9cf6bbbcfb9341696243_0.10.0.js)
- **Qlean, payment timing and subscription.** "No prepayment needed on the site" (homepage). The app says payment happens after the clean by card or cash. Subscribers set a schedule once, discounts reach 20%, and you can pin a favourite cleaner. The homepage "from" prices are weekly-subscription prices. — [qlean.ru](https://qlean.ru/); [App Store](https://apps.apple.com/ru/app/1011771034)
- **Qlean, extras and loyalty.** Extras are priced line items on the homepage (see section 2). Bonus points can cover up to 15% of an order. The logged-in menu includes "Мои уборки" (my cleanings), "Оплата" (payment), "Бонусы" (bonuses) and "Настройки профиля" (profile settings). — [qlean.ru](https://qlean.ru/)
- **Profi turnkey wizard (example: plumbing).** It opens at `/order/seamless/` with a left rail of three steps: "Детали задачи" (task details) with a live percentage, "Ваш профи" (your pro) and "Цены на услуги" (service prices). The main panel is a white rounded card on a #f4f5fb background.
  - Q1 "Что требуется?" (what's needed?) has radio options: unblock, leak, repair, install.
  - Q2 "Где засор?" (where's the blockage?): flat 3,600 RUB or private house 15,000 RUB, with the price shown under each option.
  - Q3 "Насколько сложный?" (how difficult?): slow drain 3,600, not draining 8,000, other pros failed 10,000.
  - Selecting an option auto-advances. Progress went 1%, 7%, 14%, which implies about 14 questions.
  - The footer holds a grey square back button (or "Начать заново", start over, on the first screen) and a red "Продолжить →" (continue). — [profi.ru turnkey wizard](https://profi.ru/remont/santehnika/?seamless=1&tabName=ORDER&std=1)
- **Profi turnkey promise.** Choose the service and see the price, pick a day and time, matched in 5 minutes. Matching starts only after you confirm all terms. The price cannot change. You pay the pro directly for the work. — [profi.ru/pod-kluch](https://profi.ru/pod-kluch/)
- **Profi normal flow.** Describe the task, pros respond with offers and prices, choose, then pay directly. The homepage mock-up shows meeting place, time of day and description as the first questions. — [profi.ru](https://profi.ru/)
- **YouDo task creation.**
  - Step 0 at `/tasks/new`: pick a category from 16 rounded chips (the selected chip is highlighted). The sub-category list appears below, for example regular cleaning, deep cleaning, window washing, ironing, cooking, pet care, nannies, carers.
  - Then an interstitial: "We'll quickly find suitable providers — just fill in the details, 3 minutes", with three mock provider responses (avatar, rating, message) and a green "Далее" (next).
  - Then one question per screen with a progress label ("Задание заполнено на 10%", task 10% complete), starting with "Как назвать задание?" (what should the task be called?).
  - A sticky right panel shows avatars and "8973 providers can help you".
  - Offers usually arrive within 30 minutes. — [youdo.com/tasks/new](https://youdo.com/tasks/new); [youdo.com](https://youdo.com/)
- **YouDo payment.** Payment is either through "СБР" (Сделка без риска, an escrow-style "risk-free deal") or cash. Review cards show which was used. — [youdo.com](https://youdo.com/)
- **Yandex Ispolniteli.** "Создать заказ" (create order): describe the task, providers offer, choose by rating and reviews, and agree the price yourself. — [uslugi.yandex.ru](https://uslugi.yandex.ru/)
- **Avito Услуги.** Browse listings priced as "350 ₽ м²", "от 150 ₽ м²" or "Цена договорная" (price negotiable), then contact the seller. Avito built its own online booking tool for beauty masters, where clients can reschedule or cancel. — [avito.ru Moscow cleaning](https://www.avito.ru/moskva/predlozheniya_uslug/uborka_klining-ASgBAgICAUSYC7L3AQ); [Sostav](https://www.sostav.ru/publication/avito-61381.html)

### Inferences
- Showing the price on each answer option, as Profi does, is the most transferable conversion device for Fixture's handyman and repair trades. It turns a quote-style questionnaire into a visible running price without a separate calculator.
- Qlean's phone-before-price gate is a lead-capture choice that probably costs conversion with privacy-conscious UK users. Fixture should show the full price before asking for contact details. This is an inference; no Qlean conversion data was found.
- The pattern to adopt is subscription price anchoring, where the headline "from" price is the weekly subscription price, footnoted. Disclose it more prominently than Qlean does to stay within UK pricing-transparency norms (CMA/DMCC drip-pricing rules).

### Gaps
- Qlean's steps after the phone (date and time picker, extras, address, payment) were not observed, because that would mean entering a real phone number. No public walkthrough was found.
- Profi's later steps (date and time, address, phone or SMS, confirmation) were not walked.
- YouDo's later steps (address, date, budget, payment choice, phone) were not walked.

---

## 4. Visual systems (colours, type, radius, imagery, motion)

### Takeaway
Profi has the most rigorous system: named design tokens, a custom display face (ONY-FORM) and red #FA2A48 used sparingly against black #181818 controls. Qlean is clean but dated: green #00B368 on white, Museo Sans, 4px radii, flat bordered cards, real photography. Yandex Ispolniteli uses orange #FF6332, YS Text, very round 24–28px radii and 3D icons. YouDo uses green #6FC727, Lato, 8px radii and flat vector illustration. Avito is moving its token system to its own Avito Sans, announced 16 Oct 2026.

### Cited findings — Qlean
- **Colour system.** HSL tokens: `--color-primary-h:155; -s:100%; -l:35%` (#00B368, confirmed by computed style rgb(0,179,104) on the CTA and active nav). `--color-secondary` is hsl(50,100%,60%), about #FFDD33, used for the promo bar. — [Qlean container CSS](https://qlean.ru/web-app-qlean-cleaning-assets/containerClient-9cd43547ff134198c8ea.css); [qlean.ru computed](https://qlean.ru/)
- **Neutrals.** Text #262626; input border #D9D9D9 (rgb 217,217,217); greys hsla(0,0%,65%), 85% and 97%; error hsla(360,90%,60%), about #F53D3D. — [Qlean UI kit CSS](https://widgets.cloud.qlean.ru/master/web-widget-tooltip/assets/uikit.v4.10.2_0.10.0.css)
- **Typography.** Museo Sans (self-hosted, weights via fonts.css), with -apple-system and system-ui as fallbacks. H1 and H2 are 40px/700. Body is 16px. Button text is 16px/500. — [Qlean fonts.css](https://cdn.cloud.qlean.ru/master/fonts/fonts.css); [qlean.ru computed](https://qlean.ru/)
- **Shape and spacing.** Buttons and inputs are 50px tall with a 4px radius. The UI kit uses 4px, 6px and 100px (pill) radii. Shadows are subtle: 0 2px 6px and 0 4px 12px at rgba(0,0,0,.10). Transitions are `all .1s ease-in-out` and `.25s`. Buttons darken 5% lightness on hover. — [Qlean UI kit CSS](https://widgets.cloud.qlean.ru/master/web-widget-tooltip/assets/uikit.v4.10.2_0.10.0.css); [Qlean container CSS](https://qlean.ru/web-app-qlean-cleaning-assets/containerClient-9cd43547ff134198c8ea.css)
- **Imagery and density.** Real interior photography for the room tabs (webp at 1x/2x/3x, mobile and wide crops), real cleaner portraits, and thin line icons in the benefit tiles. The layout is a 12-column grid with 10-of-12 content width. It is a white page with hairline-bordered cards, small grey secondary text and moderate density. — [qlean.ru](https://qlean.ru/)

### Cited findings — Profi.ru
- **Brand and control colours.** `--uikit-color-decorBrand` and `controlPrimaryBrand` are #FA2A48 (hover #E2223D, pressed #CC1932). `controlPrimary` is #181818 (hover #3B3B3B). `controlSecondary` is #EFF1F8. — [profi.ru CSS bundles](https://profi.ru/)
- **Text and surfaces.** textPrimary #181818, textSecondary #838398, textHint #A9A9C1, textDisabled #C9C9DD. backgroundSecondary #F4F5FB. Borders #C9C9DD and #E9EBF5. — [profi.ru CSS](https://profi.ru/)
- **Status and accent colours.** Success #1BB577 (text #12A469, background #D6FAEB). Warning #FFAD0B. Error #F54A63 (background #FFEDF0). Accent blue #617EF8. — [profi.ru CSS](https://profi.ru/)
- **Typography.** The display family is "ONY-FORM" (`--uikit-font-fontFamily-display`). UI text uses the system-ui stack, with Roboto also loaded. The type scale:

  | Role | Size steps |
  |---|---|
  | Display L | 80 / 60px |
  | Display M | 60 / 40px |
  | Display S | 40 / 32px |
  | Headline L | 32 / 28px |
  | Headline M | 28 / 22px |
  | Headline S | 22 / 17px |
  | Body L / M / S | 17 / 15 / 13px |
  | Caption | 12px |

  Measured on the live page: H1 is ONY-FORM 64px/600; body is 15px. — [profi.ru CSS](https://profi.ru/); [profi.ru computed](https://profi.ru/)
- **Radius.** xs 4, s 8, m 8, l 12, xl 12, ml 20, xxl 40px. The hero search button measured 67px tall, 13.2px radius, 22px/600 text. — [profi.ru CSS](https://profi.ru/); [profi.ru computed](https://profi.ru/)
- **Imagery and motion.** Glossy 3D renders (a red push-button, an alarm clock, a coin, a trophy cup) on pale-blue gradient panels with very rounded containers. Motion is token-driven (`--uikit-transition-stateChange-*`, a floating-label transition, transform .3–.4s ease-out). — [profi.ru](https://profi.ru/); [profi.ru/pod-kluch](https://profi.ru/pod-kluch/)
- **Rebrand history.** The ONY agency rebranded Profi in November 2021, lowercased the wordmark and kept red because users associate it with the brand. Type designer Ilya Ruderman remarked that the product itself still looked dated at the time. — [Sostav](https://www.sostav.ru/publication/profi-ru-71363.html); [Skillbox 2021 logos](https://skillbox.ru/media/design/8-novykh-logotipov-kak-izmenilas-aydentika-krupnykh-kompaniy-v-2021-godu/)

### Cited findings — Yandex Ispolniteli
- **Colours.** `--color-primary-accent-normal` #FF6332 (hover #FF4C00, light #FFA78B, surface #FFF2EE). Secondary accent #F5CD00 (light #FAE680, surface #FEFAE6). Text #242729, #36434D and #7B92A4. Greys #ABBDC9, #D9E4EB and #F0F6FA. Green #00AE84. Red #CB2544. — [uslugi.yandex.ru inline CSS](https://uslugi.yandex.ru/)
- **Typography.** "YS Text" (Yandex's corporate face). Font sizes 11/13/15/20px; header sizes 20/26/38/56px. — [uslugi.yandex.ru](https://uslugi.yandex.ru/)
- **Radius and shadow.** A radius scale from 2px to 96px (`--rounded-3xs` 12, `-xs` 20, `-s` 24, `-m` 28, `-l` 36px). Inputs are 24px (pill). Shadow 0 2px 12px rgba(67,108,135,.15), and 0 4px 20px at .25 on hover. — [uslugi.yandex.ru](https://uslugi.yandex.ru/)
- **Imagery.** 3D object renders (wrench) and 3D category icons. — [uslugi.yandex.ru](https://uslugi.yandex.ru/)

### Cited findings — YouDo
- **Colours.** Primary CTA green #6FC727 (rgb 111,199,39) with white text. Links #4099FB. Text #444444 and black on white. — [youdo.com computed](https://youdo.com/)
- **Typography.** Lato (latoregular and latobold webfonts). Body is 15px. The CTA is 18px. — [youdo.com computed](https://youdo.com/)
- **Shape.** Buttons have an 8px radius: the CTA is 56px tall, secondary buttons are 48px white with grey text. — [youdo.com computed](https://youdo.com/)
- **Imagery.** Flat vector character illustration in orange, blue and grey, plus line icons for categories. — [youdo.com](https://youdo.com/)

### Cited findings — Avito
- **Palette.** blue500 #0AF (#00AAFF), green500 #04E061, red600 #FF4053, violet600 #965EEB, beige50 #F2EFE9, and a 4%-step grey ramp ending at #0A0A0A. The page background is #F2F1F0. — [Avito CSS](https://www.avito.st/dstatic/build/client/css/bootstrap-desktop.c398c3d7d5a6db7e.css); [avito.ru services](https://www.avito.ru/all/predlozheniya_uslug)
- **Buttons.** The default button is beige50 with black text. The "safeDeal" (safe deal) button is violet500 #A168F7. — [Avito CSS](https://www.avito.ru/all/predlozheniya_uslug)
- **Badges.** Seller trust badges render with background #CCECFF and black text (dark mode #004078 and #E3E3E3). — [avito.ru Moscow cleaning](https://www.avito.ru/moskva/predlozheniya_uslug/uborka_klining-ASgBAgICAUSYC7L3AQ)
- **Font.** `--theme-font-family: "Primary Sans", Manrope, Arial…`. Radii in use are 6, 8, 12, 16, 20 and 24px. — [Avito CSS](https://www.avito.ru/all/predlozheniya_uslug)
- **Avito Sans.** Announced 16 Oct 2026 and built with Contrast Foundry over about two years. It has 15 styles across Avito Display, Avito Text and Avito Mono. Avito Text keeps Manrope's proportions so it can be swapped in without reworking interfaces. It completes the 2022 rebrand and 2023 product redesign. The rebrand gives each business vertical its own colour, Avito Услуги included. — [Skillbox, 16 Oct 2026](https://skillbox.ru/media/design/avito-predstavilo-sobstvennoe-shriftovoe-semeystvo-avito-sans/); [Skillbox: design system](https://skillbox.ru/media/design/platforma-avito-predstavila-novuyu-dizaynsistemu/)

### Inferences
- "Primary Sans" in Avito's live CSS is very likely the token alias for Avito Sans during rollout, since Manrope is the declared fallback and Avito Text matches Manrope's metrics. This is inferred, not confirmed.
- For Fixture, the reusable devices are Profi's split between a black primary control and a brand-colour hero CTA, its pale-tint panels and its token naming (text primary/secondary/hint, control primary/secondary/tertiary). Qlean's 4px-radius, small-type look reads as about 2018-era.

### Gaps
- Exact Profi `--uikit-radius-*` values were not found in the CSS bundles; they are probably set in JS. The `--ui-border-radius-*` values above are the ones found.
- Avito's main primary-button preset colour was not located in the fetched CSS.

---

## 5. Multi-category organisation and the provider side

### Takeaway
Profi organises about 10 verticals into "headcount + 5 popular sub-links + all N services" tiles, with separate hub and catalog pages. It is the cleanest large taxonomy, and it now overlays a curated fixed-price subset (turnkey). YouDo uses 16 chips with a sub-category list. Avito uses about 37 top-level groups and filter facets. Yandex leads with an icon carousel of high-frequency home jobs. On the provider side, the bid platforms sell responses or promotion, while Qlean recruits cleaners into a separate app.

### Cited findings
- **Profi taxonomy.** 10 verticals, each with live counts:
  - tutors: 234,780 people, 1,932 subjects
  - repair: 218,424 people, 1,993 services
  - beauty: 79,622
  - freelancers: 128,736
  - accountants and lawyers: 55,664
  - sport: 26,938
  - artists: 39,088
  - domestic staff: 52,609 people, 405 services
  - vets: 7,360
  - driving instructors: 2,652

  Plus an "anyone else?" row. URLs follow `/catalog/{vertical}/` and `/hub/{vertical}/`. — [profi.ru](https://profi.ru/)
- **Profi turnkey scope.** Available so far in dry cleaning, plumbing, lock repair and appliance connection, with a "+10" more-categories chip. — [profi.ru/pod-kluch](https://profi.ru/pod-kluch/)
- **Profi provider side.** A separate site and app called "Для профи" (for pros) claims more than 500,000 orders per month. Sign-up is by phone with an SMS code. The flow: clients post orders and suggest a price; pros choose orders, respond and negotiate in chat; pros are paid directly by clients. There is a "Тарифы" (plans) section. Clients are asked to confirm passport, experience and education. — [profi.ru/registration](https://profi.ru/registration/); [profi.ru](https://profi.ru/)
- **YouDo.** 16 top-level categories, mixing home services (cleaning and housekeeping, repair and construction, appliance installation, moving) with freelance work (design, software, virtual assistant). It claims more than 12,000 services and more than 5 million providers. Providers sign up through "Стать исполнителем" (become a provider). — [youdo.com/tasks/new](https://youdo.com/tasks/new); [youdo.com](https://youdo.com/)
- **Avito.** About 37 top-level service groups. Within cleaning, sub-categories are deep, simple, windows, carpets, upholstery and more. Filters include "Кто оказывает услуги" (private person or company) and "Статус исполнителя" (provider status, for example "Надёжный исполнитель", reliable provider, with a superhost-style icon). Avito's "Уровень сервиса" (service level) score rates sellers and providers. — [avito.ru Moscow cleaning](https://www.avito.ru/moskva/predlozheniya_uslug/uborka_klining-ASgBAgICAUSYC7L3AQ); [vc.ru author page on Avito service level](https://vc.ru/u/1848593-aleksandr-podvalnyi)
- **Yandex provider side.** Help sections cover profile, listing services, paid "Продвижение профиля" (profile promotion), a substitute (masked) phone number, orders, reviews and rating, and profile check. The provider app "Яндекс Исполнители: заказы" advertises more than 12,000 orders a day and 7 free responses a day, with no paying for contacts. — [Yandex help for providers](https://yandex.ru/support/uslugi-masters/); [App Store](https://apps.apple.com/ru/app/id1537579597)
- **Qlean provider side.** "Стать клинером" (become a cleaner) and vacancies links in the footer, plus the "Мои Уборки" app (earn up to 100,000 RUB, choose your own schedule). Cleaners appear to clients as first name, photo, rating and number of cleanings. — [qlean.ru](https://qlean.ru/); [App Store: Мои Уборки](https://apps.apple.com/us/app/id1225188664)

### Inferences
- For Fixture's multi-trade launch, Profi's model of a curated fixed-price set at the top with a long-tail catalogue below maps well: cleaning plus a handful of fixed-price handyman jobs first, everything else as "request a quote" later. Its comparison table is a ready-made way to explain two modes, if Fixture ever runs both.
- A Qlean-style cleaner card (first name, photo, rating, jobs done) is the right level of provider exposure for a managed, vetted model. Profi-style full names and review counts suit open marketplaces.

### Gaps
- Profi's provider pricing (cost per response or plan levels) was not captured.
- No public Qlean cleaner-earnings or verification-process page was fetched.

---

## 6. Trust signals

### Takeaway
Trust in Russian services is built from very large public counters (reviews, jobs, people), verification badges, and guarantees. Qlean offers a free re-clean and no prepayment. Profi turnkey offers insurance up to 50,000 RUB and a fixed price. YouDo offers escrow ("СБР") plus insurance. Avito shows "documents verified" badges. Profi's "reviews only after the work, each one checked" is the most specific claim.

### Cited findings
- **Qlean.**
  - counters: 11 years, more than 4 million cleanings, 372,515 reviews averaging 4.8
  - "strict selection" with testing and professional training
  - quality guarantee: the cleaner fixes defects if you are unhappy
  - no prepayment; pay per room, not per m²
  - a list of exclusions, which is itself a transparency signal
  - the SEO block repeats vetting, review-based quality control and on-time arrival

  — [qlean.ru](https://qlean.ru/)
- **Qlean reviews.** App Store reviews include complaints about cleaners not arriving for booked jobs. — [App Store](https://apps.apple.com/ru/app/1011771034)
- **Profi.** Verified pros (passport, experience, education). Reviews only after the work, each checked. 863,796 reviews in 12 months, 836,639 positive. Turnkey adds "only 1% pass selection", pros rated 4.8+, a guaranteed fixed price and insurance up to 50,000 RUB. — [profi.ru](https://profi.ru/); [profi.ru/pod-kluch](https://profi.ru/pod-kluch/)
- **YouDo.** "Безопасная оплата и страховка от неприятностей" (safe payment and insurance against mishaps). Review cards show the escrow payment method and the provider's job count. — [youdo.com](https://youdo.com/)
- **Avito.** Badge bar on listings: "Документы проверены" (documents verified, 71 occurrences on the Moscow cleaning page), "Реквизиты проверены" (company details verified, 45) and "Надёжный исполнитель" (reliable provider). — [avito.ru Moscow cleaning](https://www.avito.ru/moskva/predlozheniya_uslug/uborka_klining-ASgBAgICAUSYC7L3AQ)
- **Yandex.** Choose by rating and reviews; "Проверка профиля" (profile check); masked phone numbers. — [uslugi.yandex.ru](https://uslugi.yandex.ru/); [Yandex help](https://yandex.ru/support/uslugi-masters/)

### Inferences
- The most transferable trust devices for Fixture:
  1. Qlean's included / not included lists with fixed extra prices
  2. Qlean's re-clean guarantee
  3. Profi's capped insurance figure and "price will not change" promise
  4. Avito-style small verification chips on provider cards (DBS checked, ID verified, insured)

  UK equivalents would cite DBS checks and public-liability cover instead of passport checks.

### Gaps
- No Russian service publishes third-party insurance underwriter details on the pages observed.

---

## 7. Mobile app versus web emphasis

### Takeaway
All five push apps hard, but web remains a full booking surface. Profi and Avito are app-first for providers. Qlean positions its app for managing subscriptions and cleaners after the first booking. Distribution has shifted to RuStore, AppGallery and APK, reflecting app-store constraints in Russia.

### Cited findings
- **Qlean.** "Установите приложение" ("install the app") block for managing cleanings, chatting with the cleaner and getting promos. A benefit tile reads "Приложение: управляйте своими уборками и клинерами" ("app: manage your cleanings and cleaners"). On mobile web the calculator stacks into full-width steppers, then the phone field, then a full-width green button. — [qlean.ru](https://qlean.ru/) (desktop and 375px emulation)
- **Profi.** A homepage QR block, "Попробуйте новый Профи.ру" ("try the new Profi.ru"), points to the app, and the footer repeats the QR. The provider side pushes the "Для профи" app with QR codes. There is a separate mobile-site link (`?site_version=mobile`). — [profi.ru](https://profi.ru/); [profi.ru/registration](https://profi.ru/registration/)
- **YouDo.** The footer lists RuStore, App Store, Google Play and AppGallery. — [youdo.com/tasks/new](https://youdo.com/tasks/new)
- **Avito.** "Download the app": App Store, RuStore, Galaxy Store, AppGallery, GetApps, or an APK file straight from the site. — [avito.ru services](https://www.avito.ru/all/predlozheniya_uslug)
- **Yandex.** The mobile web is a stacked hero card, a pill search and a two-column category tile grid. A separate provider app exists. — [uslugi.yandex.ru](https://uslugi.yandex.ru/); [App Store](https://apps.apple.com/ru/app/id1537579597)

### Inferences
- RuStore, APK and AppGallery placement is a sanctions-era artefact with no relevance to the UK. Fixture should not copy those app-badge rows. The relevant lesson is Qlean's "book on web, manage in app" split.

### Gaps
- App-internal booking flows (for example, the Qlean app's subscription setup screens) were not captured.

---

## 8. UX critiques, case studies, awards

### Takeaway
Public design case studies for these products are scarce. Searches of Behance, Habr and vc.ru found no Qlean or Profi product-design case study and no Tilda or other award listings. The available critique is old (Profi's 2021 rebrand) or anecdotal (app reviews). Direct observation surfaces several concrete issues.

### Cited findings
- **Profi, 2021.** The ONY rebrand was discussed in design media. Ruderman said the product still looked visually outdated, and Profi's design lead said red was kept deliberately. — [Sostav](https://www.sostav.ru/publication/profi-ru-71363.html); [Skillbox](https://skillbox.ru/media/design/8-novykh-logotipov-kak-izmenilas-aydentika-krupnykh-kompaniy-v-2021-godu/)
- **Avito.** Its design-system work is publicly documented (2022 rebrand, 2023 product redesign, Avito Sans in October 2026, A/B-tested before rollout). — [Skillbox](https://skillbox.ru/media/design/avito-predstavilo-sobstvennoe-shriftovoe-semeystvo-avito-sans/); [Mobile-Review press release](https://mobile-review.com/all/press_releases/uverennee-dinamichnee-i-sovremennee-avito-obnovil-dizajn-sistemu-k-svoemu-15-letiyu/)
- **Observed issue, YouDo.** The 2026 homepage still shows a review carousel dated 2021. — [youdo.com](https://youdo.com/)
- **Observed issue, Qlean.** The phone number is required before the detailed price, there is a pre-mounted captcha, and type is small and grey. Prices are shown with "р." rather than a currency symbol in places. — [qlean.ru](https://qlean.ru/)
- **Observed issue, Yandex.** The hero image failed to load in mobile emulation (broken-image alt text visible). — [uslugi.yandex.ru](https://uslugi.yandex.ru/)

### Inferences
- With no external awards to lean on, the ranking below rests on observed design and conversion craft.

### Gaps
- No Qlean redesign case study turned up in Behance-targeted searches.
- No Dribbble or Behance shots, Tilda awards, Workspace or Ratingruneta entries were found for any of the five services. Habr and vc.ru searches returned no design-system write-ups for Profi or Qlean.

---

## 9. Ranked verdict: best-designed Russian service for a multi-service local marketplace

### Takeaway
**1. Profi.ru (2026, with the "Под ключ" turnkey mode)** is the best Russian design reference for Fixture's multi-trade launch. **2. Qlean** is the best cleaning-specific booking reference. Fixture should adopt Profi's structure and token discipline and borrow Qlean's cleaning module: rooms and bathrooms steppers, included / can-add lists, subscription anchoring, cleaner cards.

### Cited findings (basis for the ranking)
1. **Profi.ru.** Score: design quality 8/10, conversion design 8/10 for a multi-service marketplace.
   - Strengths:
     - a tokenised design system with a custom display face
     - restrained red-on-black hierarchy
     - a clean 10-vertical taxonomy with counts
     - a one-question-per-screen wizard with a step rail and percentage progress
     - **fixed prices on each answer option**
     - an explicit turnkey-versus-normal comparison table
     - insurance up to 50,000 RUB
     - verified post-job reviews with location and service tags

     — [profi.ru](https://profi.ru/); [profi.ru/pod-kluch](https://profi.ru/pod-kluch/); [turnkey wizard](https://profi.ru/remont/santehnika/?seamless=1&tabName=ORDER&std=1)
   - Weaknesses: the homepage is directory-heavy, cleaning is buried under "domestic staff", and the core model is still bids with direct payment. — [profi.ru](https://profi.ru/)
2. **Qlean.** Score: design quality 6.5/10, conversion design 8/10 for cleaning.
   - Strengths:
     - an above-the-fold calculator with steppers
     - per-room pricing
     - photo-led, room-by-room included and add-on lists with exact prices
     - an exclusions list
     - subscription price anchoring
     - favourite cleaner
     - no prepayment
     - cleaner cards and a large review counter

     — [qlean.ru](https://qlean.ru/)
   - Weaknesses: the visual language is dated (Museo Sans, 4px radius, small grey type); it gates the price behind a phone number; it covers a single vertical. — [qlean.ru](https://qlean.ru/)
3. **Yandex Ispolniteli.** Score: design 6.5/10, conversion 5/10.
   - Strengths: a modern rounded system (24–28px radii, orange #FF6332, YS Text, 3D icons).
   - Weaknesses: it is a generic lead marketplace where you "agree the price yourself"; the brand was renamed without a clear consumer story; a broken hero image was observed.

   — [uslugi.yandex.ru](https://uslugi.yandex.ru/)
4. **Avito Услуги.** Score: design 6/10 as a booking product (strong system, listing-centric UI), conversion 5/10 for booking.
   - Strengths: a mature token system, verification badges and huge supply.
   - Weaknesses: per-m² or "negotiable" pricing and classifieds browsing rather than booking. Online booking exists only for beauty.

   — [avito.ru Moscow cleaning](https://www.avito.ru/moskva/predlozheniya_uslug/uborka_klining-ASgBAgICAUSYC7L3AQ); [Sostav](https://www.sostav.ru/publication/avito-61381.html)
5. **YouDo.** Score: design 5/10, conversion 6/10.
   - Strengths: a good chip-based category picker and a progressive task wizard with social proof ("8973 providers can help").
   - Weaknesses: a dated Lato and flat-illustration look, 2021 reviews on the 2026 homepage, and a bid model.

   — [youdo.com](https://youdo.com/); [youdo.com/tasks/new](https://youdo.com/tasks/new)

### Inferences
- The scores are this researcher's qualitative judgement from direct observation, not externally sourced.
- The concrete blueprint for Fixture from the Russian set:
  1. **Homepage:** Profi's hero (big H1, wide search, brand CTA), then a "fixed-price services" card row (Profi turnkey) whose first card is a Qlean-style cleaning calculator (bedrooms and bathrooms steppers, weekly or fortnightly toggle, price shown without a phone gate), then 4 value props, then trade categories, then Qlean-style vetted cleaner cards, then verified reviews with town and service tags, then FAQ, then a provider recruitment band.
  2. **Booking:** Profi's wizard shell (left step rail, percentage progress, one question per card, a price shown on each option, auto-advance, a back button plus a primary "Continue →"), with Qlean's included / can-add checklist as the extras step and a subscription selector that shows the per-visit saving.
  3. **Tokens:** Profi-style semantic naming (textPrimary, textSecondary, hint, controlPrimary black, controlBrand accent, backgroundSecondary as a cool off-white like #F4F5FB, radii 8/12/20/40), recoloured for Fixture's brand.
- Fixture is a curated, fixed-price, recurring-slot service, so Qlean's "managed service" tone (first names, re-clean guarantee, favourite cleaner) fits its trust model better than the open-marketplace devices of Profi, YouDo and Avito. Profi wins as the layout reference because it already solves the multi-trade problem.

### Gaps
- No conversion metrics for any of these flows are public, so the conversion scores are heuristic.
- Steps behind the phone or SMS gates (Qlean checkout, Profi confirmation) were not observed. A designer rebuilding those steps would need app screenshots or a test account.
