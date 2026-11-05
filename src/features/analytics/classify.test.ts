import { strict as assert } from "node:assert";
import { test } from "node:test";
import { deviceOf, isBot, pageGroup, sourceOf } from "./classify.ts";

const view = (query: string, referrer = "", landing = true) => ({ path: "/", query, referrer, landing });

test("a phone, a tablet and a computer are told apart", () => {
  assert.equal(deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148"), "mobile");
  assert.equal(deviceOf("Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile Safari/537.36"), "mobile");
  assert.equal(deviceOf("Mozilla/5.0 (Linux; Android 14; SM-X710) Safari/537.36"), "tablet");
  assert.equal(deviceOf("Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)"), "tablet");
  assert.equal(deviceOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0"), "desktop");
});

test("crawlers are not visitors", () => {
  assert.equal(isBot("Mozilla/5.0 (compatible; Googlebot/2.1)"), true);
  assert.equal(isBot("Mozilla/5.0 (Windows NT 10.0) Chrome/140.0"), false);
});

test("a campaign link names its own source", () => {
  assert.deepEqual(sourceOf(view("utm_source=Leaflet&utm_medium=print&utm_campaign=B15-oct"), "fixture.jlocate.com"), { source: "leaflet", medium: "print", campaign: "b15-oct" });
});

test("a pro's invite link counts as one", () => {
  assert.deepEqual(sourceOf(view("ref=abc123"), "fixture.jlocate.com"), { source: "pro-invite", medium: "referral", campaign: "" });
});

test("a referrer is named by its site, and search and social are told apart", () => {
  assert.deepEqual(sourceOf(view("", "https://www.google.co.uk/"), "fixture.jlocate.com"), { source: "google.co.uk", medium: "search", campaign: "" });
  assert.deepEqual(sourceOf(view("", "https://l.facebook.com/l.php?u=x"), "fixture.jlocate.com"), { source: "l.facebook.com", medium: "social", campaign: "" });
  assert.deepEqual(sourceOf(view("", "https://t.co/abc"), "fixture.jlocate.com"), { source: "t.co", medium: "social", campaign: "" });
  // Contains "t.co" and "google" inside other words, and is neither.
  assert.deepEqual(sourceOf(view("", "https://www.interest-rates.com/x"), "fixture.jlocate.com").medium, "referral");
  assert.deepEqual(sourceOf(view("", "https://googleish.example.org/"), "fixture.jlocate.com").medium, "referral");
});

test("the site itself and no referrer at all are direct; pages after the first carry nothing", () => {
  assert.equal(sourceOf(view("", "https://fixture.jlocate.com/blog"), "fixture.jlocate.com").source, "direct");
  assert.equal(sourceOf(view(""), "fixture.jlocate.com").source, "direct");
  assert.deepEqual(sourceOf(view("utm_source=x", "", false), "fixture.jlocate.com"), { source: "", medium: "", campaign: "" });
});

test("pages about one person are counted as one page", () => {
  assert.equal(pageGroup("/pros/k3j4h5"), "/pros/…");
  assert.equal(pageGroup("/introductions/abc"), "/introductions/…");
  assert.equal(pageGroup("/blog/what-is-a-basic-dbs-check"), "/blog/…");
  assert.equal(pageGroup("/find"), "/find");
});
