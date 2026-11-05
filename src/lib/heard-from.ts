/** "How did you hear about Fixture?" at sign-up: optional, and the same list for both sides so the two can be compared. */
export const HEARD_FROM = [
  { id: "search", label: "Searching on Google or another search engine" },
  { id: "facebook", label: "Facebook, including local groups" },
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "nextdoor", label: "Nextdoor" },
  { id: "friend", label: "A friend, neighbour or family member" },
  { id: "pro", label: "A pro who uses Fixture" },
  { id: "leaflet", label: "A leaflet, poster or card" },
  { id: "jobs", label: "A job site or job advert" },
  { id: "other", label: "Somewhere else" },
] as const;

export type HeardFrom = (typeof HEARD_FROM)[number]["id"];

export function heardFromLabel(id: string): string {
  return HEARD_FROM.find((h) => h.id === id)?.label ?? (id || "Not said");
}

export function parseHeardFrom(v: unknown): HeardFrom | "" {
  return HEARD_FROM.some((h) => h.id === v) ? (v as HeardFrom) : "";
}
