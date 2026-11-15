import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Apostrophes in UI copy are plain JSX text. The rule exists to catch stray closing tags; a typecheck does that here.
  { rules: { "react/no-unescaped-entities": "off" } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Session worktrees live here, each with its own .next output.
    ".claude/**",
    // Written by Payload's CLI (npm run cms:migration, npm run cms:types), not by hand.
    "src/cms/migrations/**",
    "src/cms/payload-types.ts",
    "src/app/(payload)/admin/importMap.js",
    // k6 scripts: run by k6's own runtime, with imports the app's rules do not know.
    "perf/**",
  ]),
]);

export default eslintConfig;
