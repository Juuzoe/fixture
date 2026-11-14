# PRODUCT.md

SUBJECT:      Fixture matches households in south-west Birmingham, Sutton Coldfield and Solihull with vetted self-employed pros (cleaners, handymen, flat-pack fitters, gardeners, window cleaners) for a fixed recurring slot or a one-off job, at a published hourly price that shows the pro's share.
AUDIENCE:     Three people. A household (two earners, owner-occupied, B13 to B17, B28 to B30, B72 to B76, B90 to B94) uses it three times at the start, on a phone in the evening, after a cleaner stopped turning up. A self-employed pro uses it on a phone between jobs to fill gaps in a weekly rota and to answer requests. One admin (the founder) uses it daily on a laptop during the 12-week pilot to vet pros and match by hand.
PRIMARY TASK: A household picks a service, enters its postcode and slot, and chooses a vetted pro who is free then, in under five minutes.
SUCCESS:      At week 12 of the pilot, 60% of households that asked for an introduction still have a recurring slot, and the admin can match a new household from the board in under two minutes.

## Domain vocabulary
household     = the client account, and the home being cleaned          <- route /account, column "Household"
pro           = a self-employed provider with a public profile; the database role and tables keep the older name "cleaner"   <- routes /find, /pros/[id], /admin/pros
service       = one of the seven trades in src/lib/services.ts, each with its own rate band, visit lengths and rhythms   <- ?service= on /find and /pros/[id]
slot          = weekday + window (morning 8 to 12, afternoon 12 to 4, evening 4 to 8) + hours + frequency   <- the URL of /find
district      = the outward half of a postcode: B15, B91, WS9           <- column "District", cleaner coverage
rate          = what the pro charges per hour for one service, set freely by the pro; each service's usual range (regular cleaning £13.50 to £16.50, handyman £20 to £30; services.ts) is shown as guidance only
fee           = Fixture's fee on top of the rate, worked out per booking by the public formula in src/lib/pricing.ts and locked on the introduction   <- route /pricing
price         = rate + fee, what the household pays per hour; "From" prices are the lowest bookable today, never a theoretical minimum
introduction  = a household asking one pro for one service in one slot; the agencies' word, kept   <- route /introductions
vetting       = the admin check before a pro is listed: ID and right to work, Basic DBS, public liability insurance, six months' experience
board         = the admin's matching view for one household              <- route /admin/match/[id]
find          = what a household does on /find                           <- nav "Find a cleaner"
ask           = "Book with obligation to pay", the primary button on a cleaner profile
accept / decline = the cleaner's two answers to a request, with no penalty for declining
withdraw      = the household cancelling a request it made
approve / pause / reject = the admin's three decisions on a cleaner profile
introduce     = the admin sending an introduction on a household's behalf from the board
end           = either side closing an active introduction; every visit still to come is cancelled under the cancellation rules
visit         = one occurrence of an accepted introduction, planned four weeks ahead from its rhythm (src/lib/visits.ts)   <- section "Visits" on /introductions/[id]
hold          = the visit's price authorised on the household's saved card, up to six days before; the visit is "Confirmed" only once it is held
capture       = taking the hold after the visit: the pro's share to their Stripe account, Fixture's fee kept as the application fee
review        = a household's score from 1 to 5, with optional words, for the pro of one of its introductions; allowed once a visit of that introduction is paid for (captured), one per introduction   <- section "Review" on /introductions/[id], "Reviews" on /pros/[id]
score         = the mean of a pro's reviews that are not hidden, to one decimal, with how many: "4.8 from 12 reviews"
payouts       = the pro's Stripe Connect Express account, set up from /account   <- section "Payouts"
cover         = a visit another pro takes when its own pro cancels, at the price the household agreed   <- route /admin/visits/[id]
skip          = a household calling off one visit 24 hours or more before its window: any hold is released, nothing is charged, the arrangement carries on   <- button "Skip this visit" on /introductions/[id]
move          = a household asking its pro to do one visit in another window of the same week; the visit moves only when the pro accepts   <- button "Move" on /introductions/[id]
no-show       = a household's report that nobody came, made from the window opening until 24 hours after it closes   <- button "Nobody came" on /introductions/[id]; /admin/board
payment round = the job that plans visits, places holds, captures and closes; every ten minutes, and on demand from /admin/board

## Screens
| Route | The one job of this screen | Primary action | Empty state says |
|---|---|---|---|
| / | Make a household in a covered district type its postcode | Check my postcode | n/a (static) |
| /for-pros | Make a self-employed pro apply | Join as a pro | n/a (static) |
| /sign-up | Create a household or cleaner account; a household arriving from the landing search sees whether its postcode is covered, with the waitlist if not | Create account | n/a |
| /sign-in | Get back in | Sign in | n/a |
| /forgot-password, /reset-password | Get a forgotten account back by an emailed link | Send the link / Set the new password | "This link has expired or was already used." |
| /verify-email | Confirm the address a new account gave, from its emailed link | Confirm my email | "This link has expired or was already used." |
| /home (household) | Show where their introductions stand and push them to /find if they have none | Find a cleaner | "You have not asked anyone yet. Pick a slot and see who is free." |
| /home (cleaner) | Show requests waiting for an answer and their vetting status; where a saved profile lands, saying what happens next. The next two weeks' visits, with any a household skipped or moved, a notice for each move waiting for their answer, and visits reported as missed, each with what it means for their pay | Accept / Decline per request | "No requests yet. Households see you once your profile is approved and your districts and availability are set." |
| /find | Ask for the windows (and the postcode, when signed out or after Google sign-up), then rank approved pros who cover the district and are free in the slot, with the price for that booking. Under each name, the pro's score once reviews are public and they have one; "New on Fixture" for a pro with no paid visit and no regular household; otherwise nothing. Open without an account | Ask for an introduction | "No cleaner covers B45 on Tuesday mornings yet. Try another window, or leave your details and we will tell you when one joins." |
| /pros/[id] | Let a household decide on one pro, for one of their services. Once reviews are public: the score and the reviews, each by first name and initial, or "No reviews yet" with what is true. Open without an account | Book with obligation to pay; signed out, Create an account to book | n/a (404 if not approved) |
| /introductions | List every introduction for this account by status | Open one | per role, above |
| /introductions/[id] | Show one introduction and the next action for this side. Each visit says where its money stands; the household skips one, asks to move one or says nobody came, and for a week after a no-show sees the next pros free in the slot; the pro answers a move. Once a visit is paid for, the household is asked for its review here, and changes it here | Accept / Decline / Withdraw / End; per visit Skip, Move, Nobody came, Accept the move; Leave review | n/a (no review section until a visit is paid for) |
| /account (household) | Keep the home details, preferred slots and the payment card current | Save changes | "No card saved yet." |
| /account (cleaner) | Set rate, districts, availability and document status; add a photo; take a break; set up payouts; invite another pro. A failed save keeps everything ticked; a good one goes on to /home | Save changes | n/a |
| /admin | The admin, in Payload: what needs doing today (pros to vet, requests waiting two days, visits with a problem, unsent emails), the headline numbers, who is arriving, and the content | Open the card's page | zeros, never an empty page |
| /admin/audience | Who comes and who signs up, households and pros side by side: sources, devices, districts and services searched, how people heard of Fixture, windows wanted, rates, supply against demand by district | Change the period | "No visits recorded yet." per section |
| /admin/collections/posts | Write, preview, publish and unpublish guides (Payload, rich text, drafts and versions) | Create new | Payload's own |
| /admin/globals/site-settings | The announcement bar across the public pages | Save | off |
| /admin/board | Show what needs the admin today in detail: profiles to vet, requests waiting over 48 hours, visits reported as missed and visits needing cover, the payment round | Vet next | "Nothing waiting. Every profile is decided and every request has an answer." |
| /admin/pros | Filter and find any pro profile | Open one | "No pros match these filters." with counts |
| /admin/pros/[id] | Approve, pause or reject with a reason; read the pro's reviews and hide one with a reason, or show it again | Approve | "None yet. A household can leave one once a visit with Agnieszka is paid for." |
| /admin/clients | Find any household | Match | "No households yet." |
| /admin/clients/[id] | See a household and start matching | Match this household | n/a |
| /admin/match/[id] | Rank cleaners for this household's slots with the score breakdown | Introduce | "No approved cleaner covers this district." |
| /admin/introductions | See every introduction and its age | Open one | "No introductions yet." |
| /admin/visits/[id] | See where one visit's money stands, and give a visit its pro cancelled to another pro. For a visit reported as missed: the report, whether a refund is owed in Stripe, and clearing it from the board | Give it to them; Mark as dealt with | "No approved pro is free near B15 that day." |
| /pricing | Show the fee formula, worked examples and today's From prices | n/a | "—" where a service has no approved pro |
| /blog | List the guides, newest first | Open one | "The first guides are on their way." |
| /blog/[slug] | Answer one question a household or pro searches for, then offer the service | See pros near you | 404 if not published |
| /admin/dashboard | Show the numbers that decide what to do next: supply, demand, money booked, funnel, renewals | Open the list behind a tile | per section |
| /admin/emails | See every email sent or waiting, and send the waiting ones | Send the waiting emails now | "No emails yet." |
| /terms, /privacy | Say what Fixture is and is not responsible for, and what it collects, cookies included | n/a | n/a |

## Decisions, 23 October 2026
- Operator: Valten Studio, run by its owner as a sole trader until Valten Studio Ltd is registered. The terms show the owner's name and address once confirmed, as the law requires of a sole trader.
- Payments: Stripe Connect before any paid booking. The card is saved and authenticated at booking; each visit is authorised up to seven days ahead (a card hold lasts seven days) and only confirmed if the hold succeeds; the hold is captured after the visit. A refund before capture is releasing the hold.
- Fee: dynamic but public. Starts at 26% of the pro's rate, adjusted for how often, visit length, new pros and local demand, with a floor, a cap and a per-visit minimum (pricing.ts, /pricing). Never uses anything about the household. Advertised with "From" set to the lowest price bookable today.
- Rate bands: guidance only. Pros may set any rate; the usual range is shown beside the control.
- DBS: the pro pays for their own Basic DBS. Consequence: the free DWP Find a Job listing is likely refused (it rejects roles where the jobseeker pays costs).
- Late cancellation by a household, under 24 hours: half the visit price, all to the pro, no Fixture fee. Cancellation by a pro: the household is not charged; Fixture finds cover as soon as it can, and pros who take cover visits are ranked higher for a while. Built with the Stripe flow, which brings per-visit records.

## Looking before an account, 30 October 2026
- /find and /pros/[id] are open to someone not signed in. Their search is the URL (service, postcode, windows, hours, how often); nothing is saved until they book.
- The account is made at booking: Create an account to book on a profile goes through sign-up with the postcode filled in, saves the windows searched as the household's, and comes back to the profile with the ask form.
- Signed out, a pro is shown by first name and initial (Agnieszka N.), as on the landing page; the full name once signed in. Phone numbers stay hidden until an introduction is accepted, as before.
- Both pages carry noindex whatever robots.txt allows: each list is one search, and it names the people free on it.

## Payments, as built (24 October 2026, Stripe test mode)
- Stripe Connect with Express accounts. Each visit is a destination charge on Fixture's account on behalf of the pro (`on_behalf_of`), so the pro is the merchant the household sees and Fixture the disclosed agent. Stripe's fees come out of Fixture's balance, never the pro's.
- The household's card is saved with a SetupIntent when it asks for its first introduction, through Stripe's Payment Element with any 3D Secure step. One card per household, replaceable on /account.
- The first visit is the slot's next window at least 24 hours after the pro accepts. The hold is placed six days before the window opens, so it can still be captured after the window closes inside the seven days a hold lasts; a hold that would lapse first is replaced. A hold the bank stops for the household to confirm shows a "Confirm with your bank" button.
- Capture after the window closes: the full price, Fixture's fee as the application fee. Household cancelling under 24 hours before the window: half the hold captured with no application fee, the rest released. Otherwise, and whenever a pro or Fixture cancels, the hold is released.
- A pro who cancels leaves the visit on the admin board for cover; the admin gives it to another pro from /admin/visits/[id] at the same price, and that pro ranks higher on /find and the board for four weeks.
- src/server/env.ts accepts test and live keys. With no key at all, an offline test double stands in for Stripe; it is what the end-to-end tests run on.

## Email, as built (28 October 2026)
- Every email is written to `email_outbox` first and sent through Resend's HTTP API. With no key set nothing leaves the server; the admin reads what would have gone on /admin/emails. One that did not go out is tried again every ten minutes, five times at most, while it is still worth sending: an hour for a password link, a day for an email confirmation, three days for the rest.
- Accounts: a confirmation link at sign-up (24 hours, spent on a click), and password reset (an hour). An unconfirmed account is reminded on Home and Your details; nothing is blocked yet.
- Requests: the pro on a new request, with their share; the household on a decline with others to try; the pro on a withdrawal; each side that did not end an arrangement.
- Bookings: the household's confirmation when the pro accepts, with the price split, how payment and late cancellation work, the 14-day right to cancel and the model cancellation form.
- Visits: the other side on a cancellation; the household on a declined card, a bank confirm or a missing card; the pro on missing payouts; the household and the pro covering when cover is found.

## Accounts and the admin, as built (November 2026)
- Every signed-in page has the account's name at the top right; it opens the account's own places (for a pro: profile, photo, how households see them, a break, payouts, inviting a pro) and signing out. The logo always goes to the main site, and the public pages show a signed-in visitor their name menu and the way back in.
- A pro's photo is cropped to a 640-pixel square and stripped of its metadata on upload, kept beside the database, and shown to households once the pro is approved.
- A break: a pro picks the last day, and until then Find a pro leaves them off and their profile says when they are back. Regulars and booked visits carry on.
- Analytics are Fixture's own, and only after a yes to the cookie question: page views with the district searched (never the postcode), the device class and where the visit came from. A new account from such a browser keeps its first source. Sign-up asks, optionally, how the person heard of Fixture. The Audience report reads both.
- The admin is Payload at /admin, signed in through the site's own session: guides, pictures and the announcement bar live there, with the dashboard and the Audience report. The operations screens (board, vetting, matching, visits, emails, numbers) are the site's own pages under /admin, linked from Payload's sidebar.

## Security, sign-in and privacy, as built (13 November 2026)
- A security review of the whole app (research/security-audit-2026-11-13.md) found that any signed-in account could read the data of every admin page: the role was checked in the admin layout, and a layout does not stop its pages rendering into the response. Every admin page now calls requireAdmin before its first query, and tests/e2e/security.spec.ts keeps it shut. The other sixteen findings are fixed in the same change or listed there as accepted.
- Sign-in providers are a list (src/server/auth/providers.ts): Google, and Sign in with Apple, each hidden until its keys are set. An account is matched on the provider's own id for the person, kept in user_identities, not on the email address; a provider sign-in joins an existing password account only when the provider runs that mailbox (gmail.com, a Workspace domain, icloud.com, an Apple relay address).
- A confirmation link confirms an address only from inside the account it was sent for. Signed out, the page asks for a sign-in first.
- The session cookie is __Host-fixture_session on the live site, so no other host can set it. Everyone is signed out once when this ships.
- A live server will not start with no Stripe key unless PAYMENTS=test-double says the stand-in is meant.
- Your details has Your data: a download of everything the account holds as one JSON file (/api/account/export), and a button that asks for the account to be deleted. Deletion is done by hand within a month; the request emails the support address and the account.
- The retention the privacy notice promises now happens (src/server/retention.ts, hourly): analytics 13 months, the waitlist 12, copies of emails 12, and the text of an email with a sign-in or confirmation link as soon as it is sent or has run out.
- Every page carries a Content-Security-Policy and, on the live site, Strict-Transport-Security for this host only (next.config.ts).

## Skipping, moving and reporting a visit, as built (13 November 2026)
- Why: the competitor review of 13 November 2026 (research/competitors-2026-11-13.md) found a missed visit with no replacement to be the top complaint against every cleaning rival, and skip and pause to be what their customers praise. Until now a household could only cancel a visit or end the arrangement, and a no-show was found when the founder noticed.
- Skip: a household skips one visit while its window is 24 hours or more away. A hold, if placed, is released; nothing is charged; the arrangement and its later visits carry on; the pro is emailed. It takes the place of the household's "Cancel visit" at that distance, which did the same under a harder name. Under 24 hours there is no skip: the button is the late cancellation and carries its price before it is pressed ("Cancel visit and pay £22.85"). A skip pressed as the line passes is refused, never turned into a charge.
- Move: a household asks to move one visit to another window of the same Monday-to-Sunday week. The windows offered are the ones the pro lists as free on their profile, opening at least 24 hours from now, with none of the pro's other visits in them and no other accepted arrangement of theirs due then.
- A move needs the pro's yes, and is built as a request the pro answers (table visit_moves). Decided from the code: a pro's availability is a standing list of windows they could do, kept by hand on their profile. Accepting a booking takes nothing off it, two households can hold the same window, and nothing on Fixture commits a pro to a time except their own yes: a request is accepted or declined, and cover is given only after the admin has rung them. So a window that looks free proves nothing about that week, and a visit moved without asking would manufacture the no-show this work exists to prevent. Until the pro accepts, the visit stays where it is. They have until 12 hours before the earlier of the two windows; after that the request lapses, the visit stays, and the household is told. The household can take a request back, and a visit that is skipped or cancelled takes its request with it. One request at a time per visit.
- An accepted move keeps the price, the pro's share and the hold. The payment round places a hold that is now due and replaces one that would lapse before the new window closes, as it already did for any visit. The rhythm is still planned from the date the visit was first on, so the weeks after it do not follow it to another weekday. A visit someone is covering cannot be moved here: Fixture arranged it by hand.
- No-show: from a visit's window opening until 24 hours after it closes, the household can say nobody came, with a line on what happened. A hold still on the card is released, never captured, and the visit is closed. A visit already captured (the round captures within minutes of the window closing) is not refunded in code: it keeps its payment and carries the report, and the admin refunds it in the Stripe dashboard, as below. Only a visit that was confirmed or paid can be reported; one never held was never due.
- After a report: the pro and the admin (the support address) are emailed; the visit sits first in "Visits that need you" on the board, with the visits needing cover, until the admin marks it dealt with; and for a week the household sees, on the introduction, the next three vetted pros free in the arrangement's slot, ranked as Find a pro ranks them (src/features/cleaners/matching.ts), each with the price for the same visit and the way to ask them. Asking one is a new introduction; the old arrangement stays until the household ends it.
- The pro's side: Home shows skipped visits in the next two weeks, so they do not go, a notice for each move waiting for their answer, and visits reported as missed in the last four weeks. The introduction shows the same per visit. Each says what it means for their pay: nothing for a skip, the same for a move, nothing for a no-show whose hold was released, and for one already paid that Fixture checks with both sides before refunding anything.
- Emails, through the outbox with five new kinds (src/server/mail/policy.ts): the pro on a skip, on a move asked and on one taken back; the household on the pro's answer or a lapse; the pro and the admin on a no-show. What a person typed is put on one line.
- Rules kept: each action is the household's or the pro's own (requireAuth, then the visit's side, checked again inside the engine), runs under the per-visit lock, and releases a hold with its own idempotency key. The timing rules are pure and tested either side of the 24-hour line and across both clock changes (src/lib/visits.ts). The 24 hours are elapsed hours: on the night the clocks go forward, a Sunday 8:00 window is 23 hours after Saturday 8:00, and the line is where the hours put it.
- Left for the owner: what a reported no-show costs a pro (nothing automatic today; it is one side's word until the admin has heard both); whether 12 hours is the right time for a pro to answer a move; and whether a visit paid and then reported as missed should still count as paid for the review request and for the cover boost (today it does).

## Reviews, as built (13 November 2026)
- Why: the competitor review of 13 November 2026 (research/competitors-2026-11-13.md) ranked ratings on the person as the biggest gap. Every rival marketplace shows a score on the tile; Fixture showed the Vetted stamp alone.
- Verified, by the payment. A household can review the pro of one of its introductions once a visit of that introduction has been paid for: its hold captured, status completed, done by the introduction's own pro. A visit another pro covered does not count, and neither does one that was only held, skipped or cancelled. One review per introduction, kept by the table (migration 0011): a score from 1 to 5 and up to 600 characters, which are optional. The household can change it at any time; there is no way to remove it yet.
- The rule lives in one place, canReview in src/features/reviews/rules.ts, and both the page and the action use it. The action calls requireAuth("household") first, checks the introduction is the caller's and that a paid visit exists, and takes ten saves an hour from one account.
- Asked twice, once each way: on /introductions/[id] from the first paid visit, and one plain-text email as the second is paid for (kind "review-ask", once per introduction, never if a review is already there). The email offers no reward and says it is the only one. No reminder follows.
- Shown as a score and a count: "4.8 from 12 reviews", one star glyph beside the figure, on the tile and at the top of the profile, with the reviews listed on the profile. Only for a pro with at least one review that is not hidden. With none, the tile says "New on Fixture" for a pro with no paid visit and no regular household, and otherwise nothing more than it did: the stamp and the count of regular households are already there. Never an empty row of stars.
- The reviewer is a first name and initial (Riley T.) to everyone but the admin, signed in or not: a household is a private person. The pro reads a review of them on the introduction it came from.
- The admin reads every review on /admin/pros/[id] and hides one with a reason, or shows it again. A hidden review is in no score, count or list; its household still sees it on the introduction, marked "Hidden by Fixture", and the reason is in its data download. The page tells the admin what hiding is for: abuse, someone's address or phone number, or a review that is not about a visit. A low score is not a reason.
- One switch decides whether anyone but the author and the admin sees any of it: REVIEWS_PUBLIC, off unless set to 1 (src/server/env.ts). Off, reviews are still collected, the form and the email say they are not shown yet, and the tile and profile show no score. The owner sets it after the check below.
- Your data (the account's download) lists the reviews a household wrote, and for a pro the reviews of them that their profile shows.
- Not used in ranking. src/features/cleaners/matching.ts scores coverage, the slot, experience and recent cover, as before. Whether a score should move a pro up or down the list is an open decision: see below and DESIGN.md, Open.

## Before reviews go public: the Online Safety Act check
What the October research asks (research/home-services-design-and-channels.md, the paragraph on operational policies, and step 56 of its plan): assess the Online Safety Act before in-app messaging or public reviews of pros, because either "would probably bring it within the Act as a user-to-user service". The competitor review of 13 November repeats it for reviews. This section is what that assessment consists of, written from the research's source (Burges Salmon), Ofcom's guide to the illegal content duties and Schedule 1 of the Act, read on 13 November 2026. It is a list of what to settle, not legal advice; the answer to step 1 is the solicitor's.

1. Is Fixture in scope. A user-to-user service is one where something a user wrote can be read by another user. A household's review read by other households, and by the pro, is that. There is no exemption for being small. There is one for a service where users can only post comments and reviews on the provider's own content (Schedule 1, paragraph 4), and it probably does not fit: a review here is of a pro, whose headline, description and photo are the pro's own words, and the Act says content from a user is not the provider's. Two things follow. The exemption cannot be assumed for reviews. And the same question already applies to what is live today: a pro's profile shown to households, and the notes each side writes on an introduction. Ask the solicitor briefed at step 9 of the plan both questions together.
2. If it is in scope, what has to exist before the switch, per Ofcom's guide:
   - An illegal content risk assessment, in writing and kept: each kind of priority illegal content Ofcom lists, given a level from negligible to high, and any other illegal content likely to turn up. Ofcom publishes a template. A service the Act already applies to does a new one before a significant change, which showing reviews would be; a service new to the Act has three months. Ofcom recommends reviewing it every year.
   - A children's access assessment: whether children are likely to use the service. Every user-to-user service does one.
   - One named person accountable for online safety. For a sole trader, the owner.
   - Terms that say what may not go in a review, that Fixture can hide one, and how to object.
   - A way for anyone to report a review, and a complaints route, including for a household whose review was hidden.
   - Illegal content taken down quickly once Fixture knows of it.
   - A written record of the measures taken.
3. What the build already gives that assessment, and what it does not.
   - Built: only a household with a paid visit can write, so there is no open or anonymous posting; one review per introduction; text only, 600 characters, nothing in it becomes a link or an image; ten saves an hour; the admin hides a review with a recorded reason and it leaves every score and list at once; the reviewer is never shown by full name; one switch, off.
   - Not built: a Report control on a review for the pro and for readers; a reply from the pro; telling the pro when a review arrives; a section on reviews in the terms, and in the privacy notice a lawful basis and a retention period for them (it already says what a review holds and who reads it; both documents are still drafts for a solicitor); a household removing its own review; the two written assessments themselves.
4. Beside the Act, from the same research (the paragraph on messages to households): the CAP Code bans fake reviews (3.44), wants rewarded ones labelled (3.45) and forbids burying bad ones (3.46), and Fixture must hold evidence that each one is genuine. The build's answers: the paid visit is the evidence, nothing is offered for a review, and hiding needs a reason that is kept. Marketing email needs consent or the soft opt-in with a way out in every message; the one review email is sent to a household that has booked and says it is the only one, and whether it counts as marketing is the owner's call with the solicitor.
5. Switching on, once 1 to 4 are settled: `ssh vps app-env fixture REVIEWS_PUBLIC=1`, then a release or a restart of the service, since settings are read at start. Every review collected while it was off appears at that moment; each household was told so on the form and in the email.

Open decisions for the owner
- When to do the check, and whether to switch on before the pilot has enough reviews for a score to mean something. One review makes a score of its own.
- Ranking by score. Not built. Besides the small numbers, the October research's status-safe rules (step 10) say no pro is removed on ratings without a person looking; ranking is a softer form of the same control and belongs in that decision.
- Whether a signed-in household should see a reviewer's full name, as it sees a pro's. Built as first name and initial for everyone.
- Whether a household may remove its review, and whether the pro may reply.

## Out of scope for v1
- Live card payments until the live keys are in place. Built on Stripe Connect (see Payments, as built); the code takes live keys, and switching waits for the Ltd on Stripe. Until then the pilot takes payment with Stripe payment links sent by hand and pays pros by bank transfer, the pattern the October 2026 research calls the riskiest under the Payment Services Regulations.
- Refunds after capture and disputes. The admin handles them in the Stripe dashboard; a no-show reported after the visit was charged is put on the board for exactly that.
- Pausing an arrangement for several weeks, moving a visit to another week, and a pro asking to move a visit. A household skips visits one at a time; a pro who cannot come cancels, and Fixture looks for cover.
- Reviews shown to the public, until the Online Safety Act check above is done (REVIEWS_PUBLIC). Reviews of households by pros, a pro's reply, a Report control, and the score in ranking.
- In-app messaging. An introduction shows the other side's phone number once accepted, and that is the channel.
- HTML email and per-person email preferences. Every email is plain text and transactional; there is no marketing email to opt out of.
- Trades that need a registration Fixture cannot yet check: gas work, notifiable electrical work, F-gas, professional pesticides, work at height and rubbish removal.
- Automatic cover when a cleaner is ill. The admin rematches from the board.
- DBS or identity API checks. The cleaner states what they hold; the admin sees the certificate in person before approving.
- Dark mode. A second city. A native app.

## COMPETENCE MOMENT
Slot-first matching. The household names its slot before it sees a single cleaner, so the list only ever contains cleaners who cover that district and are free in that window, and every tile shows the price for that exact booking: hours x price per week, with the cleaner's share beside it. A directory first and availability later is how the agencies lose people; anyone who has run one knows the whole job is the slot.
