// Per-icon deep imports keep the bundle to the icons used. Tabler ships no .d.ts beside the .mjs files.
declare module "@tabler/icons-react/dist/esm/icons/*.mjs" {
  import type { Icon } from "@tabler/icons-react";
  const C: Icon;
  export default C;
}
