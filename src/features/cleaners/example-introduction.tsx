import { serviceById } from "@/lib/services";
import { ProCard } from "./pro-card";
import { scoreOne, type MatchCleaner } from "./matching";

/** A real card, scored by the real matcher, for a real-shaped booking. Example data, not a testimonial. */
const EXAMPLE: MatchCleaner = {
  id: "example",
  name: "Agnieszka N.",
  headline: "Thorough, quiet, and I always do the skirting boards.",
  services: [
    { id: "cleaning", rate_pence: 1450 },
    { id: "ironing", rate_pence: 1400 },
  ],
  home_district: "B15",
  districts: ["B13", "B14", "B15", "B17", "B29", "B30"],
  availability: [
    { day: 2, window: "am" },
    { day: 2, window: "pm" },
    { day: 4, window: "am" },
  ],
  years_experience: 6,
  status: "approved",
};

export function ExampleIntroduction() {
  const service = serviceById("cleaning");
  const match = scoreOne({ service: "cleaning", district: "B15", slots: [{ day: 2, window: "am" }], hours: 2.5, frequency: "weekly" }, EXAMPLE);
  if (!match) return null;
  return (
    <figure className="flex flex-col gap-3">
      <ProCard match={match} service={service} hours={2.5} frequency="weekly" href="/sign-up?role=household" />
      <figcaption className="text-xs text-muted">What a household in B15 sees for a 2.5-hour weekly clean on Tuesday mornings. Example details.</figcaption>
    </figure>
  );
}
