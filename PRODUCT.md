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
payouts       = the pro's Stripe Connect Express account, set up from /account   <- section "Payouts"
cover         = a visit another pro takes when its own pro cancels, at the price the household agreed   <- route /admin/visits/[id]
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
| /home (cleaner) | Show requests waiting for an answer and their vetting status; where a saved profile lands, saying what happens next | Accept / Decline per request | "No requests yet. Households see you once your profile is approved and your districts and availability are set." |
| /find | Ask for the windows (and the postcode, when signed out or after Google sign-up), then rank approved pros who cover the district and are free in the slot, with the price for that booking. Open without an account | Ask for an introduction | "No cleaner covers B45 on Tuesday mornings yet. Try another window, or leave your details and we will tell you when one joins." |
| /pros/[id] | Let a household decide on one pro, for one of their services. Open without an account | Book with obligation to pay; signed out, Create an account to book | n/a (404 if not approved) |
| /introductions | List every introduction for this account by status | Open one | per role, above |
| /introductions/[id] | Show one introduction and the next action for this side | Accept / Decline / Withdraw / End | n/a |
| /account (household) | Keep the home details, preferred slots and the payment card current | Save changes | "No card saved yet." |
| /account (cleaner) | Set rate, districts, availability and document status; add a photo; take a break; set up payouts; invite another pro. A failed save keeps everything ticked; a good one goes on to /home | Save changes | n/a |
| /admin | The admin, in Payload: what needs doing today (pros to vet, requests waiting two days, visits with a problem, unsent emails), the headline numbers, who is arriving, and the content | Open the card's page | zeros, never an empty page |
| /admin/audience | Who comes and who signs up, households and pros side by side: sources, devices, districts and services searched, how people heard of Fixture, windows wanted, rates, supply against demand by district | Change the period | "No visits recorded yet." per section |
| /admin/collections/posts | Write, preview, publish and unpublish guides (Payload, rich text, drafts and versions) | Create new | Payload's own |
| /admin/globals/site-settings | The announcement bar across the public pages | Save | off |
| /admin/board | Show what needs the admin today in detail: profiles to vet, requests waiting over 48 hours, visits needing cover, the payment round | Vet next | "Nothing waiting. Every profile is decided and every request has an answer." |
| /admin/pros | Filter and find any pro profile | Open one | "No pros match these filters." with counts |
| /admin/pros/[id] | Approve, pause or reject with a reason | Approve | n/a |
| /admin/clients | Find any household | Match | "No households yet." |
| /admin/clients/[id] | See a household and start matching | Match this household | n/a |
| /admin/match/[id] | Rank cleaners for this household's slots with the score breakdown | Introduce | "No approved cleaner covers this district." |
| /admin/introductions | See every introduction and its age | Open one | "No introductions yet." |
| /admin/visits/[id] | See where one visit's money stands, and give a visit its pro cancelled to another pro | Give it to them | "No approved pro is free near B15 that day." |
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

## Out of scope for v1
- Live card payments until the live keys are in place. Built on Stripe Connect (see Payments, as built); the code takes live keys, and switching waits for the Ltd on Stripe. Until then the pilot takes payment with Stripe payment links sent by hand and pays pros by bank transfer, the pattern the October 2026 research calls the riskiest under the Payment Services Regulations.
- Refunds after capture, disputes, and a household reporting a no-show in the app. The admin handles them in the Stripe dashboard.
- Reviews and star ratings.
- In-app messaging. An introduction shows the other side's phone number once accepted, and that is the channel.
- HTML email and per-person email preferences. Every email is plain text and transactional; there is no marketing email to opt out of.
- Trades that need a registration Fixture cannot yet check: gas work, notifiable electrical work, F-gas, professional pesticides, work at height and rubbish removal.
- Automatic cover when a cleaner is ill. The admin rematches from the board.
- DBS or identity API checks. The cleaner states what they hold; the admin sees the certificate in person before approving.
- Dark mode. A second city. A native app.

## COMPETENCE MOMENT
Slot-first matching. The household names its slot before it sees a single cleaner, so the list only ever contains cleaners who cover that district and are free in that window, and every tile shows the price for that exact booking: hours x price per week, with the cleaner's share beside it. A directory first and availability later is how the agencies lose people; anyone who has run one knows the whole job is the slot.
