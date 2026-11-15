/** UK postcode handling. A district is the outward code: the part before the space (B15, B91, WS9). */

/** What every postcode box says to something that is not one. */
export const POSTCODE_INVALID = "That does not look like a UK postcode. A full one looks like B15 2TT.";

const FULL = /^([A-Z]{1,2}[0-9][A-Z0-9]?)\s*([0-9][A-Z]{2})$/;
const DISTRICT = /^[A-Z]{1,2}[0-9][A-Z0-9]?$/;

export function normalisePostcode(input: string): string | null {
  const s = input.toUpperCase().replace(/\s+/g, "");
  const m = s.match(/^([A-Z]{1,2}[0-9][A-Z0-9]?)([0-9][A-Z]{2})$/);
  if (!m) return null;
  return `${m[1]} ${m[2]}`;
}

export function isFullPostcode(input: string): boolean {
  return FULL.test(input.toUpperCase().replace(/\s+/g, " ").trim()) || normalisePostcode(input) !== null;
}

/** "B15 2TT" -> "B15"; "b15" -> "B15"; anything else -> null. */
export function districtOf(input: string): string | null {
  const full = normalisePostcode(input);
  if (full) return full.split(" ")[0];
  const d = input.toUpperCase().replace(/\s+/g, "");
  return DISTRICT.test(d) ? d : null;
}

/** "B15" -> "B"; "WS9" -> "WS". */
export function areaOf(district: string): string {
  return district.replace(/[0-9].*$/, "");
}

export function isDistrict(input: string): boolean {
  return DISTRICT.test(input.toUpperCase().trim());
}

/** Sorts districts the way a person expects: by area letters, then by number, then by the trailing letter. */
export function sortDistricts(districts: string[]): string[] {
  return [...districts].sort((a, b) => {
    const [aa, an, as] = split(a);
    const [ba, bn, bs] = split(b);
    return aa.localeCompare(ba) || an - bn || as.localeCompare(bs);
  });
}

function split(d: string): [string, number, string] {
  const m = d.match(/^([A-Z]{1,2})([0-9]+)([A-Z]?)$/);
  return m ? [m[1], Number(m[2]), m[3]] : [d, 0, ""];
}
