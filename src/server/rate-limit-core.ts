// One map per bucket. With one shared map, a flood of new keys in any bucket (page views, say) pushed out the oldest
// keys of every other bucket, and a sign-in count pushed out starts again from zero.
const buckets = new Map<string, Map<string, number[]>>();
const MAX_KEYS_PER_BUCKET = 10_000;

/**
 * Sliding window: records one attempt and returns false once `max` attempts fall inside `windowMs`.
 * `key` is "bucket:who"; everything before the first colon names the bucket.
 */
export function hit(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const cut = key.indexOf(":");
  const name = cut < 0 ? "" : key.slice(0, cut);
  let hits = buckets.get(name);
  if (!hits) {
    hits = new Map();
    buckets.set(name, hits);
  }
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  const allowed = recent.length < max;
  if (allowed) recent.push(now);
  // Re-inserted on every attempt, refused ones too, so the map runs from least to most recently tried. A full bucket
  // then drops the key nobody has tried for longest, never one that is being hammered right now.
  hits.delete(key);
  hits.set(key, recent);
  if (hits.size > MAX_KEYS_PER_BUCKET) hits.delete(hits.keys().next().value as string);
  return allowed;
}

export function resetHits(): void {
  buckets.clear();
}
