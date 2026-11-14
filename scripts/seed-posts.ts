// Starter guides for the demo blog. Facts are the October 2026 research's (research/home-services-design-and-channels.md),
// dated where they can change. On a real launch, edit or replace these from /admin/blog before publishing anything.
import type { ServiceId } from "../src/lib/services.ts";

export type SeedPost = { slug: string; title: string; excerpt: string; service: ServiceId | null; status: "draft" | "published"; daysAgo: number; body: string };

export const SEED_POSTS: SeedPost[] = [
  {
    slug: "how-much-does-a-cleaner-cost-in-birmingham",
    title: "How much does a cleaner cost in Birmingham in 2026?",
    excerpt: "What regular cleaning costs an hour across Birmingham agencies, apps and independent cleaners, how much of it the cleaner keeps, and what to ask before you sign anything.",
    service: "cleaning",
    status: "published",
    daysAgo: 6,
    body: `Regular home cleaning in Birmingham costs £17 to £39 an hour, depending on who you book through. What the cleaner takes home differs more. We checked both in October 2026.

## What you pay an hour

- **Introduction agencies** in Birmingham listed £16.95 to £18.95 an hour, plus an agency fee on top.
- **A national cleaning app** quoted £39.00 an hour for an Edgbaston postcode, plus a £2.50 booking fee.
- **Independent cleaners** found through neighbours or lead sites set their own price, usually somewhere between the two.

## What the cleaner keeps

Most services do not show this number. Agency job adverts in Birmingham offered cleaners £12.50 to £16 an hour, often paid in cash on the day. Lead sites charge cleaners £7 to £14 plus VAT for each enquiry, shared with about five others, whether or not it becomes work.

On Fixture the cleaner sets their own rate, usually £13.50 to £16.50 an hour, and keeps all of it. Our fee goes on top, and [the way it is worked out is public](/pricing).

## How long a clean takes

A two-bedroom home with one bathroom is usually about **2.5 hours** for a regular weekly or fortnightly clean. Add time for ovens, fridges, ironing or a lot of stairs. A first clean after a long gap can take longer than the regulars that follow.

## Questions to ask before you agree

1. Is there a contract or a notice period? Some agencies ask for two months' notice or three months paid up front.
2. Who is the cleaner's employer, if anyone? If they are self-employed, who carries their insurance?
3. Have their ID, right to work and a [criminal record check](/blog/what-is-a-basic-dbs-check) been seen by someone, and when?
4. What happens if they are ill: is cover arranged, and who pays for a missed visit?

> Prices change. The dates are part of the answer, so check them again before you decide.`,
  },
  {
    slug: "what-is-a-basic-dbs-check",
    title: "What a Basic DBS check is, and why every Fixture pro has one",
    excerpt: "A Basic DBS certificate shows unspent criminal convictions. Who can get one, what it costs since October 2026, how long it takes, and what it does not tell you.",
    service: null,
    status: "published",
    daysAgo: 13,
    body: `Anyone letting a cleaner or a handyman into their home wants to know who they are. A Basic DBS check is one part of that answer.

## What it is

A Basic DBS certificate comes from the Disclosure and Barring Service. It lists **unspent** criminal convictions and conditional cautions. Anyone in England and Wales can apply for their own, for any job.

## What it costs and how long it takes

Since **5 October 2026** a Basic check costs **£20**, down from £21.50. You apply on gov.uk, and most certificates arrive in about two weeks.

## What it does not tell you

- It does not show spent convictions.
- It is a snapshot of the day it was issued.
- It is not an Enhanced check. Enhanced checks are only lawful for particular roles, such as personal care, so they are not available for cleaning or handyman work.

## How Fixture uses it

Before a pro is listed, the person running Fixture meets them and sees the original certificate, along with photo ID, their right to work in the UK and their public liability insurance. Our terms ask for a certificate issued within the last 12 months, and pros tell us if anything changes.

A DBS check on its own guarantees nothing. We look at four things, and we [publish what the Vetted stamp means](/#vetted).`,
  },
  {
    slug: "end-of-tenancy-cleaning-checklist",
    title: "End-of-tenancy cleaning checklist for Birmingham renters",
    excerpt: "The rooms and details that come up at a check-out inspection, how long a proper end-of-tenancy clean takes, and what your landlord can and cannot charge you for.",
    service: "deep-clean",
    status: "published",
    daysAgo: 20,
    body: `A check-out inspection compares the home with the inventory from the day you moved in. Most deposit disputes about cleaning come down to a handful of places people forget.

## Kitchen

- Inside the oven, the racks and the glass door
- The hob, the extractor hood and its filter
- Inside the fridge and freezer, defrosted and dry
- Inside cupboards and drawers, including the tops
- Behind and under appliances you can move safely

## Bathroom

- Limescale on taps, shower heads and screens
- Grout and sealant around the bath and shower
- The toilet, including under the rim and the base
- Extractor fan covers

## Every room

- Skirting boards, door frames and light switches
- Inside windows and sills
- Floors hoovered and mopped, including under the bed
- Marks on walls, where they lift without damage

## How long it takes

A one-bedroom flat is often four to five hours for one person. A family house can take a full day. Book it for after your things are out, not before.

On Fixture a deep or end-of-tenancy clean is one visit of 3 to 8 hours, and [the price is published](/pricing).

## What your landlord can charge

Under the Tenant Fees Act 2019, a landlord or agent in England cannot make you pay for a professional clean as a condition of your tenancy. They can deduct from your deposit to bring the home back to the standard recorded at check-in, allowing for fair wear and tear. Keep your own photos from the day you leave.`,
  },
  {
    slug: "what-a-fixture-handyman-will-and-wont-do",
    title: "What a Fixture handyman will and will not do",
    excerpt: "Shelves, curtain poles, sticking doors and sealant: yes. Gas, notifiable electrical work and rubbish removal: not on Fixture yet, and why.",
    service: "handyman",
    status: "draft",
    daysAgo: 2,
    body: `Handyman jobs on Fixture are the small ones that sit on the list for months. Some jobs need a registration we cannot check yet, so they are not offered.

## Yes

- Shelves, curtain poles, pictures and mirrors
- Doors that stick and loose handles
- Sealant around baths and sinks
- Flat-pack, through our assembly service

## Not yet

- **Gas work** needs a Gas Safe registered engineer.
- **Notifiable electrical work** needs a registered electrician under a competent person scheme.
- **Rubbish removal** needs a waste carrier licence.

We would rather say no than send someone who should not do the job.`,
  },
];
