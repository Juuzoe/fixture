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
end           = either side closing an active introduction

## Screens
| Route | The one job of this screen | Primary action | Empty state says |
|---|---|---|---|
| / | Make a household in a covered district type its postcode | Check my postcode | n/a (static) |
| /for-pros | Make a self-employed pro apply | Join as a pro | n/a (static) |
| /sign-up | Create a household or cleaner account | Create account | n/a |
| /sign-in | Get back in | Sign in | n/a |
| /home (household) | Show where their introductions stand and push them to /find if they have none | Find a cleaner | "You have not asked anyone yet. Pick a slot and see who is free." |
| /home (cleaner) | Show requests waiting for an answer and their vetting status | Accept / Decline per request | "No requests yet. Households see you once your profile is approved and your districts and availability are set." |
| /find | Rank approved cleaners who cover the district and are free in the slot, with the weekly price | Ask for an introduction | "No cleaner covers B45 on Tuesday mornings yet. Try another window, or leave your details and we will tell you when one joins." |
| /pros/[id] | Let a household decide on one pro, for one of their services | Book with obligation to pay | n/a (404 if not approved) |
| /introductions | List every introduction for this account by status | Open one | per role, above |
| /introductions/[id] | Show one introduction and the next action for this side | Accept / Decline / Withdraw / End | n/a |
| /account (household) | Keep the home details and preferred slots current | Save changes | n/a |
| /account (cleaner) | Set rate, districts, availability and document status | Save changes | n/a |
| /admin | Show what needs the admin today: profiles to vet, requests waiting over 48 hours | Vet next | "Nothing waiting. Every profile is decided and every request has an answer." |
| /admin/pros | Filter and find any pro profile | Open one | "No pros match these filters." with counts |
| /admin/pros/[id] | Approve, pause or reject with a reason | Approve | n/a |
| /admin/clients | Find any household | Match | "No households yet." |
| /admin/clients/[id] | See a household and start matching | Match this household | n/a |
| /admin/match/[id] | Rank cleaners for this household's slots with the score breakdown | Introduce | "No approved cleaner covers this district." |
| /admin/introductions | See every introduction and its age | Open one | "No introductions yet." |
| /pricing | Show the fee formula, worked examples and today's From prices | n/a | "—" where a service has no approved pro |
| /blog | List the guides, newest first | Open one | "The first guides are on their way." |
| /blog/[slug] | Answer one question a household or pro searches for, then offer the service | See pros near you | 404 if not published |
| /admin/dashboard | Show the numbers that decide what to do next: supply, demand, money booked, funnel, renewals | Open the list behind a tile | per section |
| /admin/blog | Write, edit, publish and delete guides | New post | "No posts yet." |
| /terms, /privacy | Say what Fixture is and is not responsible for | n/a | n/a |

## Decisions, 23 October 2026
- Operator: Valten Studio, run by its owner as a sole trader until Valten Studio Ltd is registered. The terms show the owner's name and address once confirmed, as the law requires of a sole trader.
- Payments: Stripe Connect before any paid booking. The card is saved and authenticated at booking; each visit is authorised up to seven days ahead (a card hold lasts seven days) and only confirmed if the hold succeeds; the hold is captured after the visit. A refund before capture is releasing the hold.
- Fee: dynamic but public. Starts at 26% of the pro's rate, adjusted for how often, visit length, new pros and local demand, with a floor, a cap and a per-visit minimum (pricing.ts, /pricing). Never uses anything about the household. Advertised with "From" set to the lowest price bookable today.
- Rate bands: guidance only. Pros may set any rate; the usual range is shown beside the control.
- DBS: the pro pays for their own Basic DBS. Consequence: the free DWP Find a Job listing is likely refused (it rejects roles where the jobseeker pays costs).
- Late cancellation by a household, under 24 hours: half the visit price, all to the pro, no Fixture fee. Cancellation by a pro: the household is not charged; Fixture finds cover as soon as it can, and pros who take cover visits are ranked higher for a while. Built with the Stripe flow, which brings per-visit records.

## Out of scope for v1
- Card payments and payouts. The pilot takes payment with Stripe payment links sent by hand and pays pros by bank transfer. The October 2026 research (research/home-services-design-and-channels.md) makes Stripe Connect a launch blocker: this pattern is the riskiest under the Payment Services Regulations.
- Reviews and star ratings.
- In-app messaging. An introduction shows the other side's phone number once accepted, and that is the channel.
- Photo uploads. Profiles show initials.
- Email sending of any kind: no verification, no notifications, no password reset. The admin resets a password by hand. Also a launch blocker per the same research: consumer law wants a booking confirmation before the first visit.
- Trades that need a registration Fixture cannot yet check: gas work, notifiable electrical work, F-gas, professional pesticides, work at height and rubbish removal.
- Automatic cover when a cleaner is ill. The admin rematches from the board.
- DBS or identity API checks. The cleaner states what they hold; the admin sees the certificate in person before approving.
- Dark mode. A second city. A native app.

## COMPETENCE MOMENT
Slot-first matching. The household names its slot before it sees a single cleaner, so the list only ever contains cleaners who cover that district and are free in that window, and every tile shows the price for that exact booking: hours x price per week, with the cleaner's share beside it. A directory first and availability later is how the agencies lose people; anyone who has run one knows the whole job is the slot.
