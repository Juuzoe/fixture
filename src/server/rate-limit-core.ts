const hits = new Map<string, number[]>();
const MAX_KEYS = 10_000;

/** Sliding window: records one attempt and returns false once `max` attempts fall inside `windowMs`. */
export function hit(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.delete(key);
  hits.set(key, recent);
  if (hits.size > MAX_KEYS) hits.delete(hits.keys().next().value as string);
  return true;
}

export function resetHits(): void {
  hits.clear();
}
