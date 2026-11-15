// Hybrid k6 SPIKE test (0 to 100 visitors in 20 seconds, held a minute) for workflow w2-find: a household looks for a pro.
//
//   Find a pro  ->  a search (service, postcode, a time window)  ->  the first pro's profile, when the search finds one
//
// Read-only, so it is safe against the live site: it stops before an account or a request is made. While a district has
// no approved pro the search ends on the waiting-list state, and the profile step is skipped. The other test types in
// this folder (average, stress) are this file with a different `scenarios` block: tools/derive.mjs writes them from it.
//
// GENERATED from smoke.js by perf/tools/derive.mjs. Edit smoke.js, then run it again.
//
// Run:
//   k6 run tests/w2-find/spike.js
//   BASE_URL=http://localhost:3000 k6 run tests/w2-find/spike.js

import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { browser } from 'k6/browser';
import { Rate, Trend } from 'k6/metrics';

// --- Custom metrics -------------------------------------------------------------

// From opening a search to its answer showing (the pros, or the waiting-list form): the page that reads the most.
const timeToResult = new Trend('time_to_result', true);

// A browser iteration that throws is "interrupted", not "failed", in k6's summary. This makes it visible.
const iterationCompleted = new Rate('iteration_completed');

// How many searches found a pro: 0 on a site with nobody approved yet, which is worth seeing in the summary.
const searchFoundPros = new Rate('search_found_pros');

// --- Configuration --------------------------------------------------------------

const BASE_URL = (__ENV.BASE_URL || 'https://fixture.jlocate.com').replace(/\/$/, '');
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36';
const HTML = { Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' };

// Searches a household makes: the launch districts, three services, a few windows. Varied so no one page is cached for all.
const SEARCHES = [
  'service=cleaning&postcode=B15%202TT&slots=2am',
  'service=cleaning&postcode=B13%208AB&slots=3pm',
  'service=deep-clean&postcode=B17%209PA&slots=6am',
  'service=handyman&postcode=B91%203QJ&slots=4am',
  'service=gardening&postcode=B74%202UG&slots=5pm',
  'service=cleaning&postcode=B29%206BD&slots=1am,3am',
];

// --- Thresholds -----------------------------------------------------------------

const BACKEND_THRESHOLDS = {
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<500'],
  checks: ['rate>0.99'],
  'http_req_duration{name:FindStart}': ['p(95)<500'],
  'http_req_duration{name:FindSearch}': ['p(95)<800'],
  'http_req_duration{name:Profile}': ['p(95)<800'],
  'http_req_duration{name:Asset}': ['p(95)<400'],
};

const BROWSER_THRESHOLDS = {
  browser_web_vital_lcp: ['p(95)<2500'],
  browser_web_vital_inp: ['p(95)<200'],
  browser_web_vital_cls: ['p(95)<0.1'],
  'iteration_duration{scenario:browser}': ['p(95)<10000'],
  time_to_result: ['p(95)<3000'],
  'iteration_completed{scenario:browser}': ['rate>0.99'],
};

// --- Options --------------------------------------------------------------------

export const options = {
  userAgent: USER_AGENT,
  // <scenarios>
  scenarios: {
    protocol: { executor: 'ramping-vus', exec: 'protocolIteration', startVUs: 0, stages: [{ duration: '20s', target: 100 }, { duration: '1m', target: 100 }, { duration: '20s', target: 0 }] },
    browser: { executor: 'constant-vus', exec: 'browserIteration', vus: 1, duration: '1m40s', options: { browser: { type: 'chromium' } } },
  },
  // </scenarios>
  thresholds: { ...BACKEND_THRESHOLDS, ...BROWSER_THRESHOLDS },
};

// --- Protocol iteration ---------------------------------------------------------

/** The stylesheets and scripts a page names, as a new visitor's browser fetches them. Read from the page, so a release that renames them needs no edit here. */
function assetsOf(html) {
  const found = new Set();
  const re = /(?:href|src)="(\/_next\/static\/[^"]+\.(?:css|js))"/g;
  let m;
  while ((m = re.exec(html)) !== null) found.add(m[1]);
  return [...found];
}

const think = () => sleep(Math.random() * 3 + 1);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function protocolIteration() {
  group('w2-find', function () {
    // 1. Find a pro, before anything is typed.
    let res = http.get(`${BASE_URL}/find`, { headers: HTML, tags: { name: 'FindStart' } });
    check(res, { 'find 200': (r) => r.status === 200 });

    // 2. Its assets, six at a time as a browser does.
    const assets = assetsOf(res.body || '');
    check(assets, { 'find names its assets': (a) => a.length > 3 });
    const got = http.batch(assets.map((path) => ['GET', `${BASE_URL}${path}`, null, { headers: { Referer: `${BASE_URL}/find` }, tags: { name: 'Asset' } }]));
    check(got, { 'every asset 200': (rs) => rs.every((r) => r.status === 200) });

    think();

    // 3. The search: a service, a postcode and a window.
    const query = pick(SEARCHES);
    res = http.get(`${BASE_URL}/find?${query}`, { headers: HTML, tags: { name: 'FindSearch' } });
    const profile = /href="(\/pros\/[a-z0-9]+[^"]*)"/.exec(res.body || '');
    check(res, {
      'search 200': (r) => r.status === 200,
      'search answers: pros, or the waiting list': (r) => profile !== null || r.body.includes('Leave your email'),
    });
    searchFoundPros.add(profile !== null);
    if (!profile) return;

    think();

    // 4. The first pro's profile, with the service and windows carried over.
    res = http.get(`${BASE_URL}${profile[1].replace(/&amp;/g, '&')}`, { headers: HTML, tags: { name: 'Profile' } });
    check(res, {
      'profile 200': (r) => r.status === 200,
      // An unlisted pro's page streams "Pro not found" with a 200, so the body is what says it worked.
      'profile shows a pro': (r) => !r.body.includes('Pro not found'),
    });
  });
}

// --- Browser iteration ----------------------------------------------------------

export async function browserIteration() {
  const page = await browser.newPage();
  let success = true;

  try {
    const started = Date.now();
    await page.goto(`${BASE_URL}/find?${pick(SEARCHES)}`, { waitUntil: 'load' });
    // The answer streams in after the shell: either a pro's card or the waiting-list form.
    const answer = page.locator('a[href^="/pros/"], form input[type="email"]').first();
    await answer.waitFor({ state: 'visible' });
    timeToResult.add(Date.now() - started);

    check(await page.locator('main h1').textContent(), { 'the search page has its heading': (t) => typeof t === 'string' && t.length > 3 });
    await page.waitForTimeout(1000 + Math.random() * 2000);
  } catch (e) {
    success = false;
    console.error(`w2-find browser iteration failed: ${(e && e.message) || e}`);
    throw e;
  } finally {
    iterationCompleted.add(success);
    await page.close();
  }
}
