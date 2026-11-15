// Writes each workflow's other test files from its smoke.js: the same journey, a different load shape.
// The k6 skill wants one self-contained file per test type; this keeps them identical where they should be.
//
//   node perf/tools/derive.mjs
//
// The shapes are short and capped on purpose: the live server is shared with other products (see runbook.md).
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const tests = join(dirname(fileURLToPath(import.meta.url)), "..", "tests");

const browserFor = (duration) =>
  `browser: { executor: 'constant-vus', exec: 'browserIteration', vus: 1, duration: '${duration}', options: { browser: { type: 'chromium' } } },`;
const ramp = (stages) =>
  `protocol: { executor: 'ramping-vus', exec: 'protocolIteration', startVUs: 0, stages: [${stages.map(([d, t]) => `{ duration: '${d}', target: ${t} }`).join(", ")}] },`;

const SHAPES = {
  // Functional: one pass of each half. Every check must hold.
  protocol: { title: "PROTOCOL functional test (one pass, every check must hold)", strict: true, scenarios: [`protocol: { executor: 'shared-iterations', exec: 'protocolIteration', vus: 1, iterations: 1 },`] },
  browser: { title: "BROWSER functional test (one pass, every check must hold)", strict: true, scenarios: [`browser: { executor: 'shared-iterations', exec: 'browserIteration', vus: 1, iterations: 1, options: { browser: { type: 'chromium' } } },`] },
  // Load: up to N simulated visitors at once, plus one real browser measuring Web Vitals meanwhile.
  average: { title: "AVERAGE-load test (0 to 20 visitors at once, 3.5 minutes)", scenarios: [ramp([["1m", 20], ["2m", 20], ["30s", 0]]), browserFor("3m30s")] },
  stress: { title: "STRESS test (0 to 50 visitors at once, 4 minutes)", scenarios: [ramp([["1m30s", 50], ["2m", 50], ["30s", 0]]), browserFor("4m")] },
  spike: { title: "SPIKE test (0 to 100 visitors in 20 seconds, held a minute)", scenarios: [ramp([["20s", 100], ["1m", 100], ["20s", 0]]), browserFor("1m40s")] },
};

for (const workflow of readdirSync(tests)) {
  const source = join(tests, workflow, "smoke.js");
  if (!existsSync(source)) continue;
  const smoke = readFileSync(source, "utf8");
  const open = smoke.indexOf("// <scenarios>");
  const close = smoke.indexOf("// </scenarios>");
  if (open < 0 || close < open || !smoke.includes("SMOKE test")) throw new Error(`${source}: no scenarios block or title to replace`);
  for (const [type, shape] of Object.entries(SHAPES)) {
    let text =
      smoke.slice(0, open) +
      `// <scenarios>\n  scenarios: {\n${shape.scenarios.map((s) => `    ${s}`).join("\n")}\n  },\n  ` +
      smoke.slice(close);
    text = text.replace("SMOKE test", shape.title).replace("// Run:", `// GENERATED from smoke.js by perf/tools/derive.mjs. Edit smoke.js, then run it again.\n//\n// Run:`);
    text = text.replaceAll("/smoke.js", `/${type}.js`);
    if (shape.strict) text = text.replace("checks: ['rate>0.99']", "checks: ['rate==1']");
    writeFileSync(join(tests, workflow, `${type}.js`), text);
    console.log(`${workflow}/${type}.js`);
  }
}
