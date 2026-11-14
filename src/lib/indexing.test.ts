import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CLOSED_PATHS, PRIVATE_PATHS, UNLISTED_PATHS, robotsRules } from "./indexing.ts";

test("closed is the default: robots.txt shuts every address", () => {
  assert.deepEqual(robotsRules(false), { userAgent: "*", disallow: "/" });
});

test("open, robots.txt lets search engines into the public pages and asks them not to fetch the signed-in areas", () => {
  const rules = robotsRules(true);
  // The guides' pictures are served from under /api: the longer rule wins, so they alone are let through.
  assert.deepEqual(rules.allow, ["/", "/api/media/file/"]);
  assert.deepEqual(rules.disallow, ["/admin", "/api", "/home", "/account", "/introductions"]);
});

test("the pages that name people can be fetched, so a crawler reads their noindex and drops them", () => {
  const disallowed = robotsRules(true).disallow as string[];
  for (const p of ["/find", "/pros", "/sign-in", "/sign-up", "/forgot-password"]) {
    assert.ok(!disallowed.includes(p), `${p} is disallowed, so its noindex would never be read`);
    assert.ok((CLOSED_PATHS as readonly string[]).includes(p), `${p} has no noindex header`);
  }
  assert.equal(CLOSED_PATHS.length, PRIVATE_PATHS.length + UNLISTED_PATHS.length);
});

test("the header in next.config.ts closes every closed area", () => {
  const config = readFileSync(new URL("../../next.config.ts", import.meta.url), "utf8");
  const list = config.match(/const CLOSED_PATHS = \[([^\]]*)\]/);
  assert.ok(list, "next.config.ts no longer has a CLOSED_PATHS list");
  const inConfig = list[1].split(",").map((s) => s.trim().replace(/^"|"$/g, "")).filter(Boolean);
  assert.deepEqual(inConfig, [...CLOSED_PATHS]);
  // And leaves the guides' pictures out of it, as robots.txt does.
  assert.ok(config.includes('"/api/((?!media/file/).*)"'), "next.config.ts no longer leaves /api/media/file/ open");
});
