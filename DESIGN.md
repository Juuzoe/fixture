# DESIGN.md

CONCEPT:       The agency's paper introduction card, done honestly: the pro's name, what they charge, where they go, when they are free, and what Fixture takes, all on one sheet.
FRAME:         From October 2026, laid out after Thumbtack, the best-designed home-services marketplace in the four markets researched (research/home-services-design-and-channels.md): its homepage order (search bar with service and postcode, a trade tab strip, value props, price-anchored job cards, how it works, area links), its type ramp, 8px cards, pill buttons and pro-card anatomy. Fixture keeps its own name, hallmark, marigold, copy and the published split. Booking stays slot-first: the household names the slot before it sees a pro.
DIRECTION:     Institutional / trustworthy structure (attribute map) with warm humanist type. Derived from two domain artifacts: the introduction card agencies hand to clients, and the tick list a cleaner leaves on the kitchen table. Not a named shelf direction; both calibration defaults (cream + serif + terracotta, and dark + acid accent) are refused.
NEVER:         Sparkles, bubbles, droplets, mops, brooms, house outlines or leaves anywhere near the brand. Cards with drop shadows. Gradients anywhere (tone comes from dot size and grain, see Backdrops). Uppercase tracked eyebrows. Numbered section markers. Stock photos of smiling cleaners. Stat rows ("10,000 cleans"). Em dashes. A second accent.

## Type
display:       Figtree, variable, headings at 650. A geometric humanist sans in the family of the marketplace faces (Thumbtack's Rise, Avenir); one family for everything, as Thumbtack does.
text:          Figtree 400 and 700. The hallmark and wordmark stay Bricolage Grotesque outlines, built once into logo-paths.ts, so the brand mark does not change with the UI face.
mono:          ui-monospace system stack. Postcodes, districts and reference numbers only.
scale:         The Thumbprint ramp: 14 / 16 / 20 / 22 / 28 / 36 / 48. Hero display clamp(2.5rem, 1.6rem + 3.2vw, 4rem), 48 to 64. Thumbtack's 10px size is not used.
leading:       1.15 headings, 1.55 body, 1.4 inside tables.
tracking:      -0.02em above 31px, 0 body, +0.04em on the one 12.8px label style (table headers).
measure:       62ch on prose.
details:       text-wrap: balance on h1 to h3; pretty on paragraphs; tabular-nums on every number in a column.

## Color
Hue sourced from the Marigold rubber glove (artifact ladder), H = 95. Competitors cluster at blue 250 (Housekeep, Maid2Clean, Bark, eMop) and green 150 to 160 (TaskRabbit, Helpling); 95 sits in the largest empty arc. Yellow peaks at L 0.905 so the brand solid is a black-text surface: primary buttons are ink on yellow, never white on yellow. Neutrals are tinted to 40 (warm), not 95, because grays at 85 to 175 read sickly. Split-complement 250 supplies the one cool tone for links and focus. Every pair below was computed, not eyeballed; ratios are WCAG against --bg.

| token | value | hex | job | contrast |
|---|---|---|---|---|
| --bg | oklch(1 0 0) | #ffffff | page | |
| --surface | oklch(1 0 0) | #ffffff | cards, inputs | |
| --surface-2 | oklch(0.975 0.003 40) | #f8f6f5 | table header, quiet bands | |
| --surface-3 | oklch(0.955 0.004 40) | #f2f0ef | chips, avatars, secondary buttons | |
| --night | oklch(0.21 0.008 40) | #1d1a19 | primary button, hero and pro bands | marigold on it 13+ |
| --text | oklch(0.22 0.015 40) | #211815 | body | 16.6 |
| --text-2 | oklch(0.38 0.015 40) | #4a403c | secondary | 9.6 |
| --text-muted | oklch(0.47 0.015 40) | #635855 | labels, hints, placeholders | 6.6 (6.0 on surface-2) |
| --border | oklch(0.89 0.012 40) | #e2d8d5 | hairlines | |
| --border-strong | oklch(0.78 0.015 40) | #c0b4b0 | outline buttons, table heads, dashed empty states | |
| --border-control | oklch(0.62 0.006 40) | | the edge of an input, select, textarea, choice tile, slot cell and tick box | 3.6 on white (WCAG 1.4.11 asks 3) |
| --accent | oklch(0.90 0.149 95) | #fddd5c | primary fill, tick, price highlight, selected slot | ink on it 12.9 |
| --accent-hover | oklch(0.86 0.160 95) | #f2cf3b | primary hover | |
| --accent-tint | oklch(0.965 0.050 95) | #fef4ce | selected row, highlighted figure background | |
| --accent-ink | oklch(0.46 0.090 80) | #72510d | text on accent-tint, the price figure | 6.9 (6.5 on tint) |
| --link | oklch(0.46 0.13 250) | #005a9d | links, interactive text | 6.8 |
| --focus | oklch(0.50 0.14 250) | #0465af | the ring | 5.7 vs bg, 4.5 vs accent |
| --ok | oklch(0.50 0.13 150) | #137738 | approved, accepted, active | 5.4 (5.1 on its tint) |
| --ok-tint | oklch(0.96 0.04 150) | #e0fae4 | | |
| --warn | oklch(0.54 0.125 60) | #a25a05 | pending, waiting, paused | 5.0 (4.7 on its tint) |
| --warn-tint | oklch(0.965 0.022 70) | #fdf1e4 | | |
| --danger | oklch(0.50 0.17 28) | #af2b25 | rejected, declined, ended, destructive | 6.3 (5.8 on its tint); surface on it 6.4 |
| --danger-tint | oklch(0.96 0.018 28) | #feeeeb | | |

Accent roles, the complete list: the primary button's label (ink pill, marigold text, Thumbtack's dark-pill-light-label pattern); the accent button on the ink bands; the hallmark punch behind the F; the split bar; the selected state of slot, service and district pickers; the active tab and nav underline; tinted icon discs. Nowhere else.
Dark mode: none in v1. color-scheme: light on :root. See Open.

## Geometry
radius:        8px for cards, inputs, panels and dialogs; full pills for buttons and chips; circles for avatars. Replaces the single 6px value (October 2026, Thumbtack frame). Buttons stay at least 44px tall, above Thumbtack's 40px.
border:        1px --border for separation, 1px --border-control for anything typed into or ticked (from 14 November 2026: --border-strong measured 1.7:1 on white), 2px --text for the one selected tile.
grid:          4px base. Page gutter 16px at phone, 24px at tablet, 32px at desktop. Content max 72rem; prose 62ch.

## Space
scale:         4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 (--sp-1 to --sp-9). No off-scale values.
rhythm:        within a group at most --sp-4; between sections at least --sp-8 (--sp-9 on the landing page).

## Motion
durations:     --dur-fast 120ms (press, hover, a menu, a tick), --dur 180ms (a notice arriving, a dialog), --dur-slow 280ms (the hallmark landing, the cookie question).
ease:          cubic-bezier(0.23, 1, 0.32, 1), ease-out only. Nothing bounces, nothing loops, nothing moves on its own.
properties:    transform and opacity only (scale for the hallmark, which is already placed with translate and rotate).
the rule:      every animation answers something the person did, or marks one thing arriving once. From 13 November 2026, in src/app/globals.css:
               strike    the hallmark lands on the landing hero on load, and the Vetted stamp lands when its section scrolls in: slightly large, then home, as a punch is struck
               grow      the price split bar fills to the pro's share as its panel scrolls into view (on load where the browser cannot tie it to the scroll: before, it played on load, far below the fold, and nobody saw it)
               rise      the three steps and the four checks arrive as their lists scroll in, each a little after the last. Those two lists and no others: a page where everything slides in says nothing
               arrive    a notice rises 12px into place; the cookie question does the same 600ms after the page
               drop      a menu drops 4px from its button
               pop       a tick lands in its slot
               nudge     the arrow on Find a pro leans 3px the way the button goes, on hover
reduced motion: all durations become 0.01ms at the token layer; the three that follow the scroll position (grow, rise, the stamp) have no duration and are switched off by name.

## Backdrops
From 13 November 2026 the ink and quiet bands are a surface, not a flat fill. Three were built from one idea, the hallmark in three materials; BACKDROP (src/server/env.ts) picks one and sets it on <html data-backdrop>. Source: a designer's list of 22 backgrounds that make a page less flat; the three kept are the one-ink print textures, which suit the paper card and the stamp and need no blend and no photograph.
halftone:      the default. The mark on the landing hero and the corner of each ink panel in a 45 degree marigold screen, dots growing down the diagonal, with a second grey pass 7px out of register. Panels with a button in the corner take the quiet ink screen, so the button stays the only marigold thing there.
graphite:      speckled graphite on every ink band; the mark struck into it, lit below and shaded above, as a hallmark is struck into metal. The quietest of the three.
paper:         paper stock (hue 75, a white, not a cream) with grain on the page and the quiet bands; the heroes turn light with ink text; the mark is a rubber stamp, hand-sized, in the corner. White cards then read as card on paper.
how:           every shape is a mask in public/backdrops (scripts/brand/build_backdrops.mjs, from the logo's own outlines) with a token painted through it, so tokens.css is still the only file that names a colour. No CSS gradients. The mark shows from 1280px, where it clears the headline; phones keep the surface alone.
to settle:     the owner picks one; the other two and their tokens can then be deleted.

## Copy
voice:         Plain, first person plural for Fixture, second person for the reader. Sentence case. Local, never in dialect. The name is ordinary British English; Birmingham shows up in the facts (districts, the Assay Office), not in put-on slang.
register:      The same in errors as in marketing. No apologies, no exclamation marks, no "please".
numbers:       Money always as £18.50, never £18.5 or 18.50. Hours as 2.5 hours. Windows by their name and clock: "mornings, 8 to 12".
never:         utilise, seamless, effortless, trusted by, hassle-free, premium, we're excited.

## Density
default:       comfortable
row height:    44px comfortable / 32px compact
toggle:        no. Compact exists only on the admin board (the named exception); nobody else sees enough rows to want it.

## Elevation
base:          no shadow, border only. Tiles, rows, panels, inputs.
raised:        --elev-1: 0 4px 12px -4px oklch(0.22 0.015 40 / 0.18). Popovers, the district picker list.
overlay:       --elev-2: 0 16px 40px -12px oklch(0.22 0.015 40 / 0.28). Dialogs only.
Rule: nothing renders a shadow that is not on this scale.

## Status encoding
pending:       --warn + clock glyph + the word "Waiting" (introductions) / "Being vetted" (cleaners)
approved:      --ok + tick glyph + "Approved"
accepted:      --ok + tick glyph + "Accepted"
active:        --ok + tick glyph + "Active"
paused:        --warn + pause glyph + "Paused"
declined:      --danger + cross glyph + "Declined"
rejected:      --danger + cross glyph + "Not approved"
withdrawn:     --text-muted + cross glyph + "Withdrawn"
ended:         --text-muted + cross glyph + "Ended"
scheduled:     --text-muted + clock glyph + "Coming up" (a visit not yet held)
confirmed:     --ok + tick glyph + "Confirmed" (a visit held on the card)
unconfirmed:   --warn + warning glyph + "Not confirmed" (the hold failed; the row says why and what to do)
paid:          --ok + tick glyph + "Paid"
cancelled:     --text-muted + cross glyph + "Cancelled" (the row says by whom and what it cost)
skipped:       --text-muted + skip-forward glyph + "Skipped" (a household's skip in good time; the row says nothing was charged and nothing is paid)
move asked:    --warn + clock glyph + "Move asked" (a second chip beside the visit's own status until the pro answers; the row says where to and by when)
moved:         --text-muted + calendar-and-clock glyph + "Moved" (a second chip beside the visit's own status; the row says from when, and that the price is the same)
no-show:       --danger + crossed-out person glyph + "No-show reported" (worded as the household's report, which it is; the row says what happened to the money)
payouts:       --ok + tick glyph + "Payouts on" / --warn + warning glyph + "Payouts not set up"
review:        --ok + tick glyph + "Shown" (to its household: "On Agnieszka's profile") / --text-muted + clock glyph + "Not shown yet" (reviews switched off) / --text-muted + cross glyph + "Hidden by Fixture"
Rule: never colour alone. The Status primitive takes the kind and renders all three channels.

## Tables
numbers:       right-aligned, tabular-nums
empty cell:    —
truncation:    ellipsis with title on names; districts wrap
row separator: hairline, one only
sticky header: yes

## Forms
labels:        above, always; "optional" in the label for optional fields, required ones unmarked, one legend at the top says so
validate:      on submit server-side always; client hints before failure; errors below the field wired with aria-describedby
dirty guard:   none in v1 (forms are short and save in one action); recorded in Open
primary:       left-aligned under the last field, filled accent, one per form

## Keyboard map
Escape:        closes the topmost dialog, then clears the search box on admin lists
Enter:         submits single-line forms (sign in, postcode check, admin search)
Cmd+Enter:     submits the introduction note textarea (Ctrl+Enter on Windows)
/:             focuses the search box on admin lists

## Commitments
1. FOCAL POINT:        the price unit in the hero: "£18.50 an hour" with "your cleaner keeps £14.50" set as one typographic block, the split bar under it
2. TENSION:            the hero's price panel sits across the hero's bottom edge, overlapping into the next section by --sp-7; the only element off the section grid
3. SIGNATURE ASSET:    the hallmark punch (a square with 15% clipped corners) as the logo's monogram and favicon, as the Vetted stamp on every cleaner tile and profile, and as the stamp heading the landing page's vetting section
4. UNCOMMON DECISION:  the split is published, and so is the fee formula. Every price shows the pro's share beside Fixture's fee, links to /pricing, and the pro's own rate control shows what a household will typically pay
5. NAMED EXCEPTION:    the admin board at /admin/match/[id] runs compact density; the only data-density="compact" in the app
6. COMPETENCE MOMENT:  slot-first matching, from PRODUCT.md

## Brand

### The name: Fixture

"She's become a fixture" is what people say about a cleaner who has come every Tuesday for six years. That is the product's whole promise, and it answers the complaint that runs through every agency's reviews: the cleaner stopped turning up. It is a real word, so nobody has to be taught it, and it is ordinary British English, so it reads the same in Edgbaston, Solihull and Sutton Coldfield.

How it was chosen, 15 October 2026:

1. Rules from the research. Avoid what AI naming tools converge on: dropped vowels, "-ly" and "-ify" endings, Latin-ish inventions, compound mashups, and the "X & Y" pattern that dominates 2025 and 2026 company registrations. Prefer a suggestive real word over an invented one, because it is registrable and needs no teaching. Say it aloud in a sentence. Check availability before falling for it.
2. Candidates came from the product's promise and the region's own vocabulary, not from a generator: fettle (Midlands and Northern dialect for putting a house in order, and the foundry word for cleaning a casting), hob (the Midlands household spirit that does the chores), grafter, turnout, latch, standing, scullery, pinny, the usual, and the old name, Bostin.
3. Bostin was dropped: it is Black Country dialect, not Brummie, which is a mismatch for the districts served, and it says nothing about the service.
4. Clearance, as far as public registers go:

| Name | Companies House, active names starting with it | Cleaning conflicts | Free domains |
|---|---|---|---|
| Fettle | 20 or more | Fettle Facilities Ltd, Fettle Homes Ltd, Fettled Edge Cleaning (Bradford) | fettle.cleaning |
| Hob | 20 or more | Hob Cleaning Ltd (Sheffield, June 2026) | hob.cleaning |
| Grafter | 9 | none found | graftercleaning.co.uk, grafterhome.co.uk |
| Turnout | 3 | none found | turnoutcleaning.co.uk, turnouthome.co.uk |
| **Fixture** | **8, none in cleaning** | **none found** | **fixturehome.co.uk, getfixture.co.uk, fixturecleaning.co.uk, fixture.cleaning, fixture.homes** |

Not done, and needed before money is spent on the name: a UK IPO search in classes 37 and 35, and a solicitor's view. fixture.co.uk is registered to someone else.

### The mark: a hallmark

Birmingham has stamped what it has checked since Matthew Boulton opened the Assay Office in 1773, and a maker's mark is initials in a punch. The Fixture mark is that: an F in a square punch with clipped corners. It means checked, which is the promise to households, and it comes from the city, not from the cleaning aisle.

Construction, reproducible with `python scripts/brand/build_mark.py`:

- Wordmark: Bricolage Grotesque at opsz 96, weight 720, width 88, outlined, overlaps removed, tracked -6 units with six hand-set pairs (Fi -14, ix +6, xt -4, ur +2, re -10).
- Monogram: the F at weight 800, width 92, cap height 60% of the punch, nudged 3.5% right and 1% down to centre its mass. Corners cut at 15% of the side: less reads as a rounded app icon, more reads as a stop sign.
- Lockup: mark at 1.2 times the cap height, centred on the cap middle, gap 0.32 times the mark.
- Colour: marigold punch, ink F. One colour: ink punch, paper F. Reversed: paper wordmark on ink, punch stays marigold.
- Tested at 16, 32, 64 and 128 px, in one colour and reversed. The favicon is the monogram alone.

Sources for the method: [how AI naming tools converge](https://llmrefs.com/blog/ai-brand-name), [trademark strength by name type](https://www.bitlaw.com/trademark/degrees.html), [why AI logos look like AI logos](https://www.lovart.ai/blog/trendy-vs-timeless-ai-logo-wont-look-dated), [testing a mark small and in one colour](https://inkbotdesign.com/logo-testing), [fettle](https://en.wiktionary.com/wiki/fettle), [hob](https://en.wikipedia.org/wiki/Hob_(folklore)), [the Birmingham Assay Office](https://en.wikipedia.org/wiki/Birmingham_Assay_Office), [Black Country dialect](https://en.wikipedia.org/wiki/Black_Country_dialect).

## Kept
- Light mode only. The pilot audience uses it three times; a second theme is a full verify pass for no user.
- Blue links on a yellow-accent brand. Derived as the split-complement, documented, and the only cool tone. It is not the browser default blue.
- Button colours: marigold on ink (primary), ink on marigold (accent, on dark bands), ink on grey (secondary), white on brick (danger). Yellow never carries white text.
- The tick is drawn by hand and stays as the status and bullet glyph. It is no longer the brand mark: a tick in a rounded yellow square is every task app's icon.
- The Vetted stamp is the one uppercase, tracked label in the app. It is a stamp, not an eyebrow, and it appears only where vetting is the point.
- A pro's own photo in the circle when they have added one, initials otherwise; never an SVG egg avatar. The pro card shows only true fields (reasons, real regular-household counts), and a score only from verified reviews, as the next line says.
- A pro's score, from 13 November 2026: one star glyph, the mean to one decimal and the count ("4.8 from 12 reviews"), in tabular figures, under the name on the tile and the profile. Only when the pro has a review that is not hidden and reviews are switched on (REVIEWS_PUBLIC). With none, the same place says "New on Fixture" for a pro who has not worked through it yet, and nothing otherwise: the stamp and the regular-household count already say the rest. Never a row of five stars, full or empty; there is no empty state to draw. The star is --accent-ink, like the tile's ticks: a mark beside a figure, not a new accent role.
- A review is scored on five numbered choice tiles with a word each (1 Poor to 5 Excellent), the same tiles as every other choice, not five stars to tap. A tile has a label; a star row has only colour.
- A reviewer is a first name and initial to everyone but the admin, signed in or not. A pro is a business with a public profile; a household is not.
- Prices with the fee broken out on every tile. Busier than a single number, and the point.
- No optimistic updates. Every mutation is a server action that redirects to the result; the button's loading state covers the wait, and the result page is the confirmation. Rollback has nothing to roll back.
- The slot grid's checkboxes and the choice tiles' radios are visually hidden behind their tiles. They stay in the tab order and announce their full label ("Tuesday mornings, 8 to 12"); the tile is the visible state.
- The states page lives at /states, not /_states: Next.js treats an underscore folder as private and never routes it.
- The hero shows the product's own object: a cleaner tile rendered by the real component and scored by the real matcher, with example details and a caption saying so. Not a screenshot, not a fake UI of divs.
- A dated price comparison on the landing page. The figures are the research's (agency pages, Housekeep's quote tool, lead-site pricing), with the check date printed, because a comparison without a date is a claim.
- A 36px small button from tablet width up. Below the 44px house standard, above WCAG's 24px floor, and the admin uses a mouse on a laptop. On a phone the small button is 44px, like everything else pressed with a thumb (14 November 2026).
- From the usability pass of 14 November 2026 (the ux-laws skill, measured in the browser at 1280 and 375 wide):
  - A link in running text is underlined. The colour alone was 1.3:1 against the words round it. Buttons, tiles, the logo and the nav take the line off with no-underline.
  - A visit's buttons (Skip, Move, Nobody came, Cancel, Accept, Decline) are 44px tall below the md breakpoint, and each one's name says which visit: "Skip this visit, Tue 17 Nov, mornings, 8 to 12".
  - The cookie choice is a bar across the bottom that is part of the page, not a card laid over a corner: the last thing in the document, sticking to the bottom of the screen. The page is therefore always tall enough to scroll what is under the bar clear of it. It can still start over the bottom of the first screen (92px at 1280 wide, 203px at 375) until the page is scrolled or the choice is made. As a corner card it sat on a button whichever corner it had: bottom left on "See who is free", on a page too short to scroll; bottom right on a pro's Accept, which the end-to-end suite caught.
  - A notice appears where the action that caused it left the person. "Review saved." is above the review form, not at the top of a page that has scrolled to the form.
  - What cannot be taken back asks once, in a dialog that says what happens: a pro declining a request, and an account asking to be deleted, joined skip, cancel, end and nobody came.
  - A visit's money line is true for the account reading it: with no card saved, or payouts not set up, it says so and links to where that is fixed, instead of saying the price is held from a date.
  - Focus is never left behind a bar fixed to the bottom: every focusable element keeps 96px clear below it when scrolled into view.
  - Read and left on the day, and done later the same day (the next list).
- From the handbook pass of 14 November 2026 (web-design-guidelines, ux-laws, design-taste, break-ui, read from the code; sizes are worked out from the classes, not measured in a browser):
  - The slot grid on a phone puts each window's name on its own line above its seven cells. A cell is then about 45px wide at 375; with the name beside them it was about 30. Same table, same inputs.
  - On a phone, 44px is the height of anything pressed: the small button, a choice tile with no second line, a row in a menu.
  - A long form has links to its parts above it (the pro's profile: five). It stays one form with one Save; a sticky Save bar would sit under the cookie bar, and closed sections would hide a field that needs focus.
  - What cannot be put back asks once: taking back a move request (a visit takes three, and each is emailed to the pro) and marking a no-show dealt with joined the list.
  - A menu closes when one of its links is pressed. The header stays while the page under it changes, so a plain disclosure stayed open over the new page (src/components/menu.tsx).
  - A submit button always shows the wait and takes one press, in a plain server-action form too (SubmitButton).
  - A name, an email address or a pasted link is one long word to a browser. Headings, notices, notes and reviews break it; a row beside an avatar has min-w-0.
  - A phone number that is there to be rung is a tel: link.
  - A refusal that belongs to no field takes focus, like a field error.
  - The cookie bar's reason is left to the privacy page on a phone, and focus is scrolled 192px clear of the bottom there.
- On a phone, a pro's profile keeps the price and the way to book in a bar fixed to the bottom, which steps aside while the booking panel is on screen. Without it the panel is two to four screens down, under the profile. Border, no shadow, like the header.
- Introductions are cards on a phone and a table from tablet width; seven columns do not fit 375px.
- The account lives under the name at the top right, as a disclosure (it opens without JavaScript, and closes on Escape, a click outside or a new page). The nav keeps only the role's working pages; the logo is always the way to the main site.
- The cookie question sits bottom left on a laptop and across the bottom on a phone, with "Essential only" the same size and weight as "Allow analytics". It never blocks the page.
- The admin (Payload) keeps Payload's own look, with the hallmark in its corner. It is a tool for one person on a laptop; restyling it would be a fork to maintain.
- Loading states are laid out as the page they stand in for, in the avatar and chip grey (surface-3): surface-2 all but vanishes on white, and on a phone in daylight it does.

## Open
- Rate bands: resolved 23 October 2026, guidance only.
- Trademark clearance for Fixture. Trigger: before any spend on signage, domain or print.
- Payments in-app: built in Stripe test mode, 24 October 2026. Live keys. Trigger: Valten Studio Ltd registered.
- The card form's look. Stripe's Payment Element sits in Stripe's own frame with its "stripe" theme and the 8px radius; it cannot read the tokens. Trigger: the first live booking.
- Sign-in rate limiting: in the app since November 2026 (per address, per address and email, per email), with one map per bucket. Caddy's own limit is still worth adding in front.
- A Connect Google button on Your details, for an account with a password whose address Google does not run (the sign-in refuses to join those by address alone). Trigger: the first person who asks why Google will not sign them in.
- Validation on blur. Today every form validates on the server at submit and echoes the input back; the zod schemas are shared, so a blur pass is wiring, not design. Trigger: the first household who abandons sign-up at a validation error.
- JSON-LD: built 14 November 2026 through the one component the gates allow (src/lib/json-ld.tsx), from src/lib/structured-data.ts. Still open: checking it in Google's Rich Results Test. Trigger: a search console account.
- HMRC platform-reporting fields on the cleaner profile (address, date of birth, National Insurance number). Trigger: the first paid clean; before 31 January.
- Dark mode. Trigger: cleaners say they use it at night; they are the phone-at-11pm audience.
- Dirty-form guard. Trigger: the cleaner profile form grows past one screen.
- Email. Trigger: more than 30 households, when the admin can no longer WhatsApp every change.
- Photos. Trigger: households ask who is coming before they accept.
- Reviews shown to the public. Built 13 November 2026 behind REVIEWS_PUBLIC, off. Trigger: the Online Safety Act check in PRODUCT.md, Before reviews go public.
- The score in ranking. matching.ts does not use it. Trigger: enough reviews per pro for a mean to mean something, and the owner's decision on the status-safe rule (no pro moved on ratings without a person looking).
- A review snippet on the tile, a pro's reply, a Report control, and a household removing its own review. Trigger: the same check; the Report control is likely to be one of its conditions.
- The reviewer's full name for a signed-in household. Trigger: the owner decides a review reads as more real with it; today it is a first name and initial for everyone.
