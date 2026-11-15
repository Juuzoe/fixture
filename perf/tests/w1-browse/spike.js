// Hybrid k6 SPIKE test (0 to 100 visitors in 20 seconds, held a minute) for workflow w1-browse: a visitor reads the public pages.
//
//   home  ->  a service's page  ->  pricing  ->  the guides
//
// Read-only, so it is safe against the live site. The other test types in this folder (average, stress, spike) are
// this file with a different `scenarios` block: tools/derive.mjs writes them from it. Edit the journey here.
//
// GENERATED from smoke.js by perf/tools/derive.mjs. Edit smoke.js, then run it again.
//
// Run:
//   k6 run tests/w1-browse/spike.js
//   BASE_URL=http://localhost:3000 k6 run tests/w1-browse/spike.js

import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { browser } from 'k6/browser';
import { Rate, Trend } from 'k6/metrics';

// --- Custom metrics -------------------------------------------------------------

// From a tap on "See cleaners near you" to the list page's heading showing: the one client-side navigation every
// household makes. Web Vitals cover the first render; this covers the action.
const timeToResult = new Trend('time_to_result', true);

// A browser iteration that throws is "interrupted", not "failed", in k6's summary. This makes it visible.
const iterationCompleted = new Rate('iteration_completed');

// --- Configuration --------------------------------------------------------------

const BASE_URL = (__ENV.BASE_URL || 'https://fixture.jlocate.com').replace(/\/$/, '');
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36';
const HTML = { Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' };

// --- Thresholds -----------------------------------------------------------------

const BACKEND_THRESHOLDS = {
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<500'],
  checks: ['rate>0.99'],
  'http_req_duration{name:Home}': ['p(95)<500'],
  'http_req_duration{name:ServicePage}': ['p(95)<500'],
  'http_req_duration{name:Pricing}': ['p(95)<500'],
  'http_req_duration{name:Guides}': ['p(95)<500'],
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

export function protocolIteration() {
  group('w1-browse', function () {
    // 1. The landing page.
    let res = http.get(`${BASE_URL}/`, { headers: HTML, tags: { name: 'Home' } });
    check(res, {
      'home 200': (r) => r.status === 200,
      'home has the service tabs': (r) => r.body.includes('role="tablist"'),
    });

    // 2. Its assets, six at a time as a browser does. Later pages reuse them from the cache.
    const assets = assetsOf(res.body || '');
    check(assets, { 'home names its assets': (a) => a.length > 3 });
    const got = http.batch(assets.map((path) => ['GET', `${BASE_URL}${path}`, null, { headers: { Referer: `${BASE_URL}/` }, tags: { name: 'Asset' } }]));
    check(got, { 'every asset 200': (rs) => rs.every((r) => r.status === 200) });

    think();

    // 3. One service's own page.
    res = http.get(`${BASE_URL}/services/cleaning`, { headers: HTML, tags: { name: 'ServicePage' } });
    check(res, {
      'service page 200': (r) => r.status === 200,
      'service page names the service': (r) => r.body.includes('Regular cleaning'),
    });

    think();

    // 4. Pricing.
    res = http.get(`${BASE_URL}/pricing`, { headers: HTML, tags: { name: 'Pricing' } });
    check(res, { 'pricing 200': (r) => r.status === 200, 'pricing shows a price': (r) => r.body.includes('£') });

    think();

    // 5. The guides.
    res = http.get(`${BASE_URL}/blog`, { headers: HTML, tags: { name: 'Guides' } });
    check(res, { 'guides 200': (r) => r.status === 200 });
  });
}

// --- Browser iteration ----------------------------------------------------------

export async function browserIteration() {
  const page = await browser.newPage();
  let success = true;

  try {
    await page.goto(BASE_URL, { waitUntil: 'load' });

    // Hydrated when the service tabs answer a click: the second tab's panel shows.
    const tab = page.locator('[role="tab"]').nth(1);
    await tab.waitFor({ state: 'visible' });
    await tab.click();
    await page.locator('[role="tabpanel"]:not([hidden])').waitFor({ state: 'visible' });

    await page.waitForTimeout(1000 + Math.random() * 2000);

    // The action: on to the list for that service, a client-side navigation.
    const go = page.locator('[role="tabpanel"]:not([hidden]) a[href^="/find?service="]');
    await go.waitFor({ state: 'visible' });
    const started = Date.now();
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), go.click()]);
    // By its words, not just "main h1": the app keeps the page it left in the document, hidden, so two h1 exist.
    const heading = page.locator('//main//h1[contains(., "near you")]');
    await heading.waitFor({ state: 'visible' });
    timeToResult.add(Date.now() - started);

    check(await heading.textContent(), { 'the list page has its heading': (t) => typeof t === 'string' && t.length > 3 });
  } catch (e) {
    success = false;
    console.error(`w1-browse browser iteration failed: ${(e && e.message) || e}`);
    throw e;
  } finally {
    iterationCompleted.add(success);
    await page.close();
  }
}
