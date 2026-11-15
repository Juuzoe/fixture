# Load-test runbook

What this suite tests, where, and what was decided. Made on 15 November 2026 with the `k6-perf-test-website` skill
(Grafana's, in the skills handbook), k6 2.4.0.

## Decisions

The skill asks the owner these before anything is written. On 15 November the request was "check latency and
scalability, test it and make sure it works", with nothing more, so the answers below are defaults chosen for a
site that is live but not yet open. Change any of them here first, then the scripts.

| Question | Answer |
| --- | --- |
| Site | `https://fixture.jlocate.com` (the owner's, on the owner's VPS). `BASE_URL` points a run elsewhere. |
| Workflows | **w1-browse**: a visitor reads the landing page, a service's page, pricing and the guides. **w2-find**: a household opens Find a pro, searches by service, postcode and window, and opens the first pro's profile when there is one. |
| Sign-in | None. Both journeys are a signed-out visitor's. |
| Reads or writes | Reads only. On the live site nothing signs up, asks, pays or joins a waiting list. Journeys that write (sign-up, a request, a card) are for a local copy with seeded data, and are not written yet. |
| What worries us | One Node process serves everyone and SQLite calls are synchronous, so one slow page delays every other request. The server is shared with other live products. |
| Targets | None agreed yet. The skill's defaults stand: under 1% failed requests, 95% of requests under 500 ms (search and profile under 800 ms), LCP under 2.5 s, INP under 200 ms, CLS under 0.1. |
| Where each test runs | All from this PC. No Grafana Cloud run (paid; only when asked). |
| Test types | smoke (3 visitors, 1 minute), average (up to 20, 3.5 minutes), stress (up to 50, 4 minutes), spike (100 within 20 seconds, held a minute). Shorter than the skill's defaults on purpose. **No soak and no breakpoint run against the live server**: it hosts other products, and finding where it breaks is not something to do to them unasked. |
| Backend | The owner's. No Grafana on it; the server is watched over ssh during a run (load average, the service's CPU and memory) and the other products are timed from outside. |

## What differs from the skill's procedure

- **No recording step.** The skill records each journey with Playwright into a HAR and converts it with `har-to-k6`.
  These journeys are plain page loads, so the requests are written by hand, and the stylesheets and scripts are read
  from each page as it is fetched. A release that renames them therefore needs no re-recording.
- **One source per workflow.** `smoke.js` holds the journey; `perf/tools/derive.mjs` writes the other test types from it
  with a different load shape. The files stay self-contained, as the skill wants, without being edited by hand five times.
- **The PC monitor is PowerShell** (`perf/tools/run.ps1`), because the skill's is a bash script for macOS and Linux.

## Running

```powershell
# every functional check (must be green before any load run); Git Bash, with k6 on PATH
bash perf/tests/run-all.sh

# one run, with the PC watched
powershell -ExecutionPolicy Bypass -File perf\tools\run.ps1 perf\tests\w1-browse\smoke.js
powershell -ExecutionPolicy Bypass -File perf\tools\run.ps1 perf\tests\w2-find\stress.js -BaseUrl http://localhost:3000
```

Before a run against the live site: say so to whoever else uses the server, keep to the shapes above, and stop the
run (Ctrl+C) if another product slows. After changing a journey in `smoke.js`: `node perf/tools/derive.mjs`.

k6 is not on PATH on the PC this was written on: the installer needs an administrator, so the program was unpacked to
`%LOCALAPPDATA%\Programs\k6\k6.exe`, which `run.ps1` finds. `winget install GrafanaLabs.k6` in an administrator
PowerShell installs it properly.

## Results

See `results-2026-11-15.md`.
