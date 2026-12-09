// Seeds a realistic pilot: 40 cleaners and 16 trade pros, 60 households, 80 introductions plus two waiting on the test cleaner,
// a waitlist, one admin and two test accounts.
// Run: npm run seed            (refuses if users exist)
//      npm run seed -- --reset (deletes the database file first)
// Test credentials live here, except the pro's, which the Vercel demo shows testers (src/lib/demo.ts).
import { existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { db, one, run, transaction } from "../src/server/db/connection.ts";
import { hashPassword } from "../src/server/auth/password.ts";
import { newId } from "../src/lib/ids.ts";
import { LAUNCH_DISTRICTS } from "../src/lib/districts.ts";
import { quoteFee } from "../src/lib/pricing.ts";
import { SEED_POSTS } from "./seed-posts.ts";
/** The seeded pro, approved and with requests waiting. Seeded data only: a real server is never seeded. */
const DEMO_PRO = { email: "agnieszka@fixture.local", password: "fixture-cleaner-2026", name: "Agnieszka Nowak" } as const;
import { hoursOptions, isUsualRate, rateOptions, serviceById, type ServiceId, type ServiceOffer } from "../src/lib/services.ts";
import { slotKey, type Slot } from "../src/lib/slots.ts";

const DB_PATH = resolve(process.env.DATABASE_PATH ?? "./data/app.db");
const RESET = process.argv.includes("--reset");

const TEST = {
  // A demo admin only. On a real server the admin is made with npm run admin:create.
  admin: { email: "admin@fixture.local", password: "fixture-admin-2026", name: "Fixture admin" },
  household: { email: "priya@fixture.local", password: "fixture-household-2026", name: "Priya Chauhan" },
  cleaner: DEMO_PRO,
};

// Deterministic so a reseed produces the same pilot.
let seed = 20261015;
function rand(): number {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]!;
const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
const chance = (p: number) => rand() < p;
const daysAgo = (d: number, hourJitter = 23) => new Date(Date.now() - d * 86_400_000 - int(0, hourJitter) * 3_600_000).toISOString();

const CLEANER_NAMES = [
  "Beata Kowalczyk", "Shabana Hussain", "Marcia Thompson", "Ioana Dumitru", "Kelly Rowe", "Precious Adeyemi", "Dawn Whitehouse",
  "Nasreen Akhtar", "Donna Price", "Lorraine Bayliss", "Fatima Begum", "Gemma Hartley", "Sunita Mistry", "Joanna Wiśniewska",
  "Carol Dudley", "Amina Yusuf", "Tracey Boot", "Elena Petrova", "Halima Khan", "Sharon Pemberton", "Rita Mendes", "Kirsty Lowe",
  "Mariam Ahmed", "Claire Bedford", "Aldona Zielińska", "Yvonne Clarke", "Deborah Instone", "Parveen Bibi", "Michelle Round",
  "Oluwaseun Bello", "Lisa Hemming", "Rukhsana Malik", "Jade Winterton", "Agata Sobczak", "Janet Follows", "Safia Noor",
  "Karen Tipton", "Esther Mensah", "Nicola Astbury", "Hayley Coombes",
];
/** Pros who do something other than cleaning, with what they offer. */
const TRADE_PROS: Array<{ name: string; services: ServiceId[] }> = [
  { name: "Tomasz Wójcik", services: ["handyman", "assembly"] },
  { name: "Darren Cartwright", services: ["handyman"] },
  { name: "Andrii Kovalenko", services: ["handyman", "assembly"] },
  { name: "Imran Siddiqui", services: ["handyman"] },
  { name: "Lee Parkes", services: ["handyman", "gardening"] },
  { name: "Mihai Popescu", services: ["handyman", "assembly"] },
  { name: "Bogdan Ionescu", services: ["assembly"] },
  { name: "Kieran Doyle", services: ["assembly", "handyman"] },
  { name: "Yaroslav Shevchenko", services: ["assembly"] },
  { name: "Gareth Bowen", services: ["gardening"] },
  { name: "Oksana Melnyk", services: ["gardening", "windows"] },
  { name: "Winston Campbell", services: ["gardening"] },
  { name: "Ruth Ashby", services: ["gardening"] },
  { name: "Craig Mullins", services: ["windows"] },
  { name: "Paweł Nowicki", services: ["windows", "gardening"] },
  { name: "Sanjay Patel", services: ["windows"] },
];
const TRADE_HEADLINES: Record<Exclude<ServiceId, "cleaning" | "deep-clean" | "ironing">, string[]> = {
  handyman: ["Shelves level first time, and I hoover up after.", "Twenty years of small jobs. If I cannot fix it I say so.", "Doors, handles, sealant, curtain poles: the list you have been putting off."],
  assembly: ["Wardrobes up and fixed to the wall, cardboard flattened.", "I have built every IKEA wardrobe there is, some twice.", "Beds, desks and cots, built square and solid."],
  gardening: ["Regular tidies and the big autumn clear-up.", "Proper edging, clean borders, nothing left on the path.", "I know a weed from a seedling, and I ask before I cut."],
  windows: ["Water-fed pole, streak-free, every four weeks.", "Frames and sills done too, not just the glass.", "Ground floor inside and out, upstairs with the pole."],
};

/** A rate inside what most pros charge for the service, drawn the same way every reseed. */
function rateIn(id: ServiceId): number {
  const s = serviceById(id);
  return pick(rateOptions(s).filter((p) => isUsualRate(s, p)));
}

const HOUSEHOLD_NAMES = [
  "Tom Whitehouse", "Ravinder Sandhu", "Eleanor Fitch", "Jamal Hussain", "Charlotte Beddoes", "Oliver Pountney", "Meera Patel",
  "Daniel Okonkwo", "Hannah Bissell", "Mark Frearson", "Aisha Rahman", "George Tipping", "Rebecca Stanley", "Kwame Asante",
  "Laura Hinton", "Peter Moseley", "Sophie Garner", "Imran Chaudhry", "Jenny Wakelam", "Adam Fellows", "Nadia Iqbal",
  "Chris Whitmore", "Emily Dorrell", "Hardeep Kaur", "Richard Blakemore", "Katie Lavender", "Samuel Oyelaran", "Fiona Garbett",
  "Usman Shah", "Alice Thornbury", "Ben Carrington", "Zara Mahmood", "Lucy Pinfold", "Dev Sharma", "Rachel Bowater",
  "Matthew Hickman", "Simran Gill", "Jonathan Edgbaston", "Grace Ikande", "Neil Hadley", "Priyanka Rao", "Stephen Lacey",
  "Amelia Round", "Tariq Aziz", "Helen Marchant", "Robert Lenton", "Chloe Blakeway", "Vikram Nair", "Sarah Hollis",
  "Andrew Peplow", "Leila Haddad", "Ian Smallwood", "Bethany Cooke", "Yusuf Demir", "Megan Taylor-Gee", "Patrick Ennis",
  "Anjali Desai", "Liam Guest", "Farida Begum", "Owen Hackett",
];
const HEADLINES = [
  "Thorough, quiet, and I always do the skirting boards.",
  "Fourteen years of other people’s kitchens. Nothing surprises me.",
  "I bring my own eco products unless you’d rather I used yours.",
  "Ovens and bathrooms are where I earn my money.",
  "Reliable to the minute. I text if the bus is late.",
  "Happy around dogs, cats and toddlers' Lego.",
  "I like a tidy house to start with and a spotless one to leave.",
  "Fast, careful, and I put things back where they were.",
  "Ex-hotel housekeeping. Hospital corners if you want them.",
  "I work the same slots every week so you always know it’s me.",
  "Deep cleans are my favourite. Regulars get the same care.",
  "Twenty minutes early, never late, never a smell of bleach left behind.",
];
const BIOS = [
  "I started cleaning for neighbours in Moseley when my youngest went to school and never stopped. I keep the same households for years because I treat their homes like mine. I bring cloths and sprays; I’ll use your hoover.",
  "Before this I ran housekeeping on a floor of a city-centre hotel, so I’m used to standards and to working round people. I’m quiet, I don’t need telling twice, and I’m good with a difficult oven.",
  "Most of my regulars are in Solihull and Shirley. I drive, so I’m never late because of the buses. I like to do the kitchen and bathrooms first and finish with floors so nothing gets walked over.",
  "I’ve cleaned homes for eight years, the last four self-employed. I’m fine with pets, I’m happy to do ironing in the same visit if there’s time, and I’ll tell you honestly if something needs more hours than you’ve booked.",
  "",
];
const NOTES = [
  "Two cats, both friendly. Key under the plant pot is not a thing, we will be in.",
  "Parking is easy on the drive. Please use the back door, the front sticks.",
  "Baby asleep 1 to 3 most days, so mornings suit us best.",
  "We have an elderly dog who will follow you about. He is harmless.",
  "No bleach please, we have a septic tank.",
  "",
  "",
  "",
];
const WINDOWS = ["am", "pm", "eve"] as const;

function randomSlots(min: number, max: number): Slot[] {
  const n = int(min, max);
  const set = new Map<string, Slot>();
  let guard = 0;
  while (set.size < n && guard++ < 50) {
    const s: Slot = { day: int(1, 7) as Slot["day"], window: pick(WINDOWS) };
    if (s.day === 7 && chance(0.7)) continue;
    set.set(slotKey(s), s);
  }
  return [...set.values()];
}

function neighbours(home: string): string[] {
  const group = LAUNCH_DISTRICTS.find((d) => d.code === home)?.group;
  const same = LAUNCH_DISTRICTS.filter((d) => d.group === group && d.code !== home).map((d) => d.code);
  const out = new Set<string>([home]);
  const n = int(2, 6);
  while (out.size < n + 1 && out.size < same.length + 1) out.add(pick(same));
  if (chance(0.25)) out.add(pick(LAUNCH_DISTRICTS).code);
  return [...out];
}

function postcodeIn(district: string): string {
  const letters = "ABDEFGHJLNPQRSTUWXYZ";
  return `${district} ${int(0, 9)}${letters[int(0, letters.length - 1)]}${letters[int(0, letters.length - 1)]}`;
}

async function main() {
  if (RESET) {
    for (const suffix of ["", "-wal", "-shm"]) if (existsSync(DB_PATH + suffix)) rmSync(DB_PATH + suffix);
    console.log(`Removed ${DB_PATH}`);
  }
  db();
  const existing = Number(one<{ n: number }>("SELECT COUNT(*) AS n FROM users")?.n ?? 0);
  if (existing > 0) {
    console.log(`Database already has ${existing} users. Run with --reset to start again.`);
    return;
  }

  const now = new Date().toISOString();
  const hashes = {
    admin: await hashPassword(TEST.admin.password),
    household: await hashPassword(TEST.household.password),
    cleaner: await hashPassword(TEST.cleaner.password),
    shared: await hashPassword("fixture-seed-2026"),
  };

  const cleanerIds: Array<{ id: string; home: string; districts: string[]; availability: Slot[]; offers: ServiceOffer[]; status: string }> = [];
  const householdIds: Array<{ id: string; district: string; slots: Slot[]; hours: number; frequency: "weekly" | "fortnightly" }> = [];

  transaction(() => {
    // Admin
    const adminId = newId();
    run("INSERT INTO users (id, email, password_hash, role, name, phone, created_at, updated_at) VALUES (?, ?, ?, 'admin', ?, '', ?, ?)", adminId, TEST.admin.email, hashes.admin, TEST.admin.name, daysAgo(120), now);

    // Starter guides: three published, one draft, as if written over the last three weeks.
    for (const post of SEED_POSTS) {
      const at = new Date(Date.now() - post.daysAgo * 86_400_000).toISOString();
      run(
        "INSERT INTO posts (id, slug, title, excerpt, body, service, status, author_id, published_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        newId(),
        post.slug,
        post.title,
        post.excerpt,
        post.body,
        post.service,
        post.status,
        adminId,
        post.status === "published" ? at : null,
        at,
        at,
      );
    }

    // Cleaners
    const statuses = [...Array(28).fill("approved"), ...Array(6).fill("pending"), ...Array(3).fill("paused"), ...Array(3).fill("rejected")];
    CLEANER_NAMES.forEach((name, i) => {
      const id = newId();
      const isTest = i === 0;
      const email = isTest ? TEST.cleaner.email : `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@fixture.local`;
      const status = isTest ? "approved" : statuses[i] ?? "approved";
      const home = isTest ? "B15" : pick(LAUNCH_DISTRICTS).code;
      const districts = isTest ? ["B15", "B13", "B14", "B17", "B29", "B30"] : neighbours(home);
      const availability: Slot[] = isTest
        ? [{ day: 2, window: "am" }, { day: 2, window: "pm" }, { day: 3, window: "am" }, { day: 4, window: "am" }, { day: 5, window: "am" }]
        : randomSlots(3, 10);
      const rate = isTest ? 1450 : pick([1350, 1400, 1400, 1450, 1450, 1450, 1500, 1500, 1550, 1600, 1650]);
      // Most cleaners also take deep cleans; some do ironing in the same visit.
      const offers: ServiceOffer[] = isTest
        ? [{ id: "cleaning", rate_pence: 1450 }, { id: "deep-clean", rate_pence: 1650 }, { id: "ironing", rate_pence: 1400 }]
        : [
            { id: "cleaning", rate_pence: rate },
            ...(chance(0.55) ? [{ id: "deep-clean" as const, rate_pence: Math.min(1900, Math.max(1500, rate + 200)) }] : []),
            ...(chance(0.3) ? [{ id: "ironing" as const, rate_pence: rate }] : []),
          ];
      const years = isTest ? 6 : int(0, 14);
      const dbs = status === "approved" || status === "paused" ? "held" : pick(["none", "applied", "held"] as const);
      const ins = status === "approved" || status === "paused" ? "held" : chance(0.5) ? "held" : "none";
      const created = daysAgo(int(5, 110));
      run("INSERT INTO users (id, email, password_hash, role, name, phone, created_at, updated_at) VALUES (?, ?, ?, 'cleaner', ?, ?, ?, ?)", id, email, isTest ? hashes.cleaner : hashes.shared, isTest ? TEST.cleaner.name : name, `07${int(100, 999)} ${int(100, 999)} ${int(100, 999)}`, created, created);
      run(
        `INSERT INTO cleaner_profiles (user_id, headline, bio, years_experience, rate_pence, services, home_district, districts, availability, dbs_status, dbs_issued_on, insurance_status, insurance_expires_on, status, status_reason, status_changed_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        isTest ? HEADLINES[0] : status === "pending" && chance(0.3) ? "" : pick(HEADLINES),
        isTest ? BIOS[0] : pick(BIOS),
        years,
        Math.min(...offers.map((o) => o.rate_pence)),
        JSON.stringify(offers),
        home,
        JSON.stringify(districts),
        JSON.stringify(availability),
        dbs,
        dbs === "held" ? `2026-0${int(1, 9)}-1${int(0, 9)}` : null,
        ins,
        ins === "held" ? `2027-0${int(1, 9)}-0${int(1, 9)}` : null,
        status,
        status === "paused" ? "Insurance renewal not yet seen" : status === "rejected" ? "No DBS certificate shown at the meeting" : "",
        status === "pending" ? null : daysAgo(int(1, 60)),
        created,
      );
      cleanerIds.push({ id, home, districts, availability, offers, status });
    });

    // Trade pros: handymen, flat-pack fitters, gardeners and window cleaners. Mostly approved, a few waiting.
    TRADE_PROS.forEach((t, i) => {
      const id = newId();
      const status = i % 7 === 6 ? "pending" : "approved";
      const home = pick(LAUNCH_DISTRICTS).code;
      const districts = neighbours(home);
      const availability = randomSlots(4, 10);
      // Half of them cover the test household's district on Saturday mornings, so every trade has someone to show.
      if (i % 2 === 0) {
        if (!districts.includes("B15")) districts.push("B15");
        if (!availability.some((a) => slotKey(a) === "6am")) availability.push({ day: 6, window: "am" });
      }
      const offers: ServiceOffer[] = t.services.map((sid) => ({ id: sid, rate_pence: rateIn(sid) }));
      const main = t.services[0] as keyof typeof TRADE_HEADLINES;
      const created = daysAgo(int(5, 80));
      run(
        "INSERT INTO users (id, email, password_hash, role, name, phone, created_at, updated_at) VALUES (?, ?, ?, 'cleaner', ?, ?, ?, ?)",
        id,
        `${t.name.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z]+/g, ".")}@fixture.local`,
        hashes.shared,
        t.name,
        `07${int(100, 999)} ${int(100, 999)} ${int(100, 999)}`,
        created,
        created,
      );
      run(
        `INSERT INTO cleaner_profiles (user_id, headline, bio, years_experience, rate_pence, services, home_district, districts, availability, dbs_status, dbs_issued_on, insurance_status, insurance_expires_on, status, status_reason, status_changed_at, updated_at)
         VALUES (?, ?, '', ?, ?, ?, ?, ?, ?, 'held', ?, 'held', ?, ?, '', ?, ?)`,
        id,
        pick(TRADE_HEADLINES[main]),
        int(2, 22),
        Math.min(...offers.map((o) => o.rate_pence)),
        JSON.stringify(offers),
        home,
        JSON.stringify(districts),
        JSON.stringify(availability),
        `2026-0${int(1, 9)}-1${int(0, 9)}`,
        `2027-0${int(1, 9)}-0${int(1, 9)}`,
        status,
        status === "pending" ? null : daysAgo(int(1, 40)),
        created,
      );
      cleanerIds.push({ id, home, districts, availability, offers, status });
    });

    // Households
    HOUSEHOLD_NAMES.forEach((name, i) => {
      const id = newId();
      const isTest = i === 0;
      const email = isTest ? TEST.household.email : `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@fixture.local`;
      const district = isTest ? "B15" : pick(LAUNCH_DISTRICTS).code;
      const slots: Slot[] = isTest ? [{ day: 2, window: "am" }, { day: 4, window: "am" }, { day: 6, window: "am" }] : chance(0.1) ? [] : randomSlots(1, 4);
      const hours = isTest ? 2.5 : pick([2, 2.5, 2.5, 3, 3, 3.5, 4]);
      const frequency = isTest ? "weekly" : chance(0.6) ? "weekly" : "fortnightly";
      const created = daysAgo(int(0, 95));
      run("INSERT INTO users (id, email, password_hash, role, name, phone, created_at, updated_at) VALUES (?, ?, ?, 'household', ?, ?, ?, ?)", id, email, isTest ? hashes.household : hashes.shared, isTest ? TEST.household.name : name, chance(0.85) ? `07${int(100, 999)} ${int(100, 999)} ${int(100, 999)}` : "", created, created);
      run(
        "INSERT INTO household_profiles (user_id, postcode, district, address_line, bedrooms, bathrooms, hours, frequency, slots, notes, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        id,
        isTest ? "B15 2TT" : postcodeIn(district),
        district,
        isTest ? "14 Calthorpe Road" : chance(0.6) ? `${int(1, 120)} ${pick(["Oak", "Wake Green", "Vicarage", "Church", "Station", "Harborne Park", "Lordswood", "Jockey", "Streetsbrook", "Blossomfield"])} Road` : "",
        isTest ? 2 : int(1, 5),
        isTest ? 1 : int(1, 3),
        hours,
        frequency,
        JSON.stringify(slots),
        isTest ? NOTES[0] : pick(NOTES),
        created,
      );
      householdIds.push({ id, district, slots, hours, frequency });
    });

    // Introductions: only pairs that could really happen, never involving the test pair.
    const approved = cleanerIds.filter((c) => c.status === "approved");
    const statusPlan = [...Array(15).fill("requested"), ...Array(35).fill("accepted"), ...Array(12).fill("declined"), ...Array(8).fill("withdrawn"), ...Array(10).fill("ended")];
    const openPairs = new Set<string>();
    let made = 0;
    let guard = 0;
    while (made < statusPlan.length && guard++ < 5000) {
      const h = pick(householdIds);
      if (h.slots.length === 0 || h.id === householdIds[0]!.id) continue;
      const c = pick(approved);
      if (c.id === cleanerIds[0]!.id && h.id === householdIds[0]!.id) continue;
      if (!c.districts.includes(h.district) && c.home !== h.district) continue;
      const shared = h.slots.filter((s) => c.availability.some((a) => slotKey(a) === slotKey(s)));
      if (!shared.length) continue;
      const status = statusPlan[made]!;
      const offer = pick(c.offers);
      const svc = serviceById(offer.id);
      const pairKey = `${h.id}:${c.id}:${svc.id}`;
      if ((status === "requested" || status === "accepted") && openPairs.has(pairKey)) continue;
      if (status === "requested" || status === "accepted") openPairs.add(pairKey);
      const slot = pick(shared);
      const hours = svc.id === "cleaning" ? h.hours : pick(hoursOptions(svc));
      const frequency = svc.frequencies.includes(h.frequency) ? h.frequency : svc.defaultFrequency;
      // Locked as it would have been when asked: a balanced district, an established pro.
      const fee = quoteFee({ ratePence: offer.rate_pence, hours, frequency, market: { demand: 3, supply: 3 }, proRegulars: 1 });
      const created = daysAgo(status === "requested" ? (chance(0.5) ? int(0, 1) : int(2, 9)) : int(3, 90));
      const decided = status === "requested" ? null : new Date(new Date(created).getTime() + int(2, 40) * 3_600_000).toISOString();
      run(
        `INSERT INTO introductions (id, household_id, cleaner_id, service, day, window, hours, frequency, rate_pence, fee_pence, fee_visit_pence, household_note, cleaner_note, status, created_by, created_at, updated_at, decided_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        newId(),
        h.id,
        c.id,
        svc.id,
        slot.day,
        slot.window,
        hours,
        frequency,
        offer.rate_pence,
        fee.feePerHourPence,
        fee.feePence,
        chance(0.5) ? pick(NOTES.filter(Boolean)) : "",
        status === "declined" ? pick(["Sorry, that slot has just gone to someone else.", "Too far for me on a Tuesday, sorry.", ""]) : status === "accepted" ? pick(["Happy to. I’ll text you about the first visit.", "Yes please. Does 9 suit?", ""]) : "",
        status,
        chance(0.2) ? "admin" : "household",
        created,
        decided ?? created,
        decided,
      );
      made++;
    }

    // Two requests waiting on the test cleaner, so signing in as her shows accept and decline straight away.
    // Never from the test household, whose account stays empty for the primary task.
    const testCleaner = cleanerIds[0]!;
    let waiting = 0;
    for (const h of householdIds.slice(1)) {
      if (waiting === 2) break;
      if (!testCleaner.districts.includes(h.district) || openPairs.has(`${h.id}:${testCleaner.id}:cleaning`)) continue;
      const slot = h.slots.find((s) => testCleaner.availability.some((a) => slotKey(a) === slotKey(s)));
      if (!slot) continue;
      const created = daysAgo(waiting === 0 ? 0 : 1, 6);
      const lockedFee = quoteFee({ ratePence: 1450, hours: h.hours, frequency: h.frequency, market: { demand: 3, supply: 3 }, proRegulars: 1 });
      run(
        `INSERT INTO introductions (id, household_id, cleaner_id, service, day, window, hours, frequency, rate_pence, fee_pence, fee_visit_pence, household_note, cleaner_note, status, created_by, created_at, updated_at, decided_at)
         VALUES (?, ?, ?, 'cleaning', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested', 'household', ?, ?, NULL)`,
        newId(),
        h.id,
        testCleaner.id,
        slot.day,
        slot.window,
        h.hours,
        h.frequency,
        1450,
        lockedFee.feePerHourPence,
        lockedFee.feePence,
        NOTES[waiting + 1]!,
        "",
        created,
        created,
      );
      openPairs.add(`${h.id}:${testCleaner.id}:cleaning`);
      waiting++;
    }

    // Waitlist: districts nobody covers yet.
    for (const d of ["B45", "B45", "B45", "B27", "B27", "B38", "B38", "B23", "WS9"]) {
      run("INSERT INTO waitlist (id, email, postcode, district, created_at) VALUES (?, ?, ?, ?, ?)", newId(), `${pick(HOUSEHOLD_NAMES).toLowerCase().replace(/[^a-z]+/g, ".")}@fixture.local`, postcodeIn(d), d, daysAgo(int(1, 40)));
    }

    // Seeded people confirmed their email when they signed up; new sign-ups in a demo are asked to.
    run("UPDATE users SET email_verified_at = created_at");
  });

  const counts = {
    users: Number(one<{ n: number }>("SELECT COUNT(*) AS n FROM users")?.n),
    cleaners: Number(one<{ n: number }>("SELECT COUNT(*) AS n FROM cleaner_profiles")?.n),
    households: Number(one<{ n: number }>("SELECT COUNT(*) AS n FROM household_profiles")?.n),
    introductions: Number(one<{ n: number }>("SELECT COUNT(*) AS n FROM introductions")?.n),
    waitlist: Number(one<{ n: number }>("SELECT COUNT(*) AS n FROM waitlist")?.n),
    posts: Number(one<{ n: number }>("SELECT COUNT(*) AS n FROM posts")?.n),
  };
  console.log("Seeded", counts);
  console.log(`Admin: ${TEST.admin.email}  Household: ${TEST.household.email}  Cleaner: ${TEST.cleaner.email}  (passwords in scripts/seed.ts)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
