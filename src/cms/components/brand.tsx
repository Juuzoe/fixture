import { Monogram, Wordmark } from "@/components/logo";

/** The admin's logo on its own screens, and its icon in the sidebar: Fixture's own marks. */
export function AdminLogo() {
  return (
    <span className="fx-mark">
      <Monogram size={36} />
      <Wordmark capHeight={22} />
    </span>
  );
}

export function AdminIcon() {
  return (
    <span className="fx-mark">
      <Monogram size={18} title="Fixture admin" />
    </span>
  );
}
