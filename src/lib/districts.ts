/** The launch districts, named the way locals name them. Cleaners may add any other valid district by hand. */
export const LAUNCH_DISTRICTS: ReadonlyArray<{ code: string; name: string; group: string }> = [
  { code: "B13", name: "Moseley, Billesley", group: "South Birmingham" },
  { code: "B14", name: "Kings Heath, Yardley Wood", group: "South Birmingham" },
  { code: "B15", name: "Edgbaston", group: "South Birmingham" },
  { code: "B16", name: "Edgbaston north, Ladywood", group: "South Birmingham" },
  { code: "B17", name: "Harborne", group: "South Birmingham" },
  { code: "B28", name: "Hall Green", group: "South Birmingham" },
  { code: "B29", name: "Selly Oak, Bournbrook, Weoley", group: "South Birmingham" },
  { code: "B30", name: "Bournville, Stirchley, Cotteridge", group: "South Birmingham" },
  { code: "B31", name: "Northfield", group: "South Birmingham" },
  { code: "B32", name: "Quinton, Bartley Green", group: "South Birmingham" },
  { code: "B72", name: "Sutton Coldfield, Wylde Green", group: "Sutton Coldfield" },
  { code: "B73", name: "Boldmere, New Oscott", group: "Sutton Coldfield" },
  { code: "B74", name: "Four Oaks, Streetly, Little Aston", group: "Sutton Coldfield" },
  { code: "B75", name: "Mere Green, Roughley", group: "Sutton Coldfield" },
  { code: "B76", name: "Walmley, Minworth", group: "Sutton Coldfield" },
  { code: "B90", name: "Shirley, Dickens Heath, Cheswick Green", group: "Solihull" },
  { code: "B91", name: "Solihull town", group: "Solihull" },
  { code: "B92", name: "Olton, Elmdon", group: "Solihull" },
  { code: "B93", name: "Knowle, Dorridge, Bentley Heath", group: "Solihull" },
  { code: "B94", name: "Hockley Heath, Earlswood", group: "Solihull" },
];

export const DISTRICT_GROUPS = ["South Birmingham", "Sutton Coldfield", "Solihull"] as const;

const byCode = new Map(LAUNCH_DISTRICTS.map((d) => [d.code, d]));

export function districtName(code: string): string | null {
  return byCode.get(code)?.name ?? null;
}

/** "B15 (Edgbaston)" for launch districts, plain code otherwise. */
export function districtLabel(code: string): string {
  const name = districtName(code);
  return name ? `${code} (${name.split(",")[0]})` : code;
}

export function isLaunchDistrict(code: string): boolean {
  return byCode.has(code);
}
