// Builds the backdrop masks from the hallmark's own geometry. Run from the repo root:
//
//     node scripts/brand/build_backdrops.mjs
//
// Writes public/backdrops/*.svg. Every file is a mask: black shapes on nothing, no colour of its own. The page paints a
// token through it (src/styles/backdrops.css), so tokens.css stays the only place a colour is named.
//
//   mark.svg            the punch with the F knocked out, clean: struck into the graphite band
//   stamp-mark.svg      the same shape as a rubber stamp leaves it: rough edge, uneven ink
//   halftone-mark.svg   the same shape as a one-ink print: a 45 degree screen, dots growing down the diagonal
//   halftone-corner.svg a screen that grows towards the bottom right corner, for the smaller ink panels
//   speckle.svg         sparse specks, tileable: the graphite surface
//   grain.svg           fine grain, tileable: the paper stock
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = join(process.cwd(), "public", "backdrops");
mkdirSync(OUT, { recursive: true });

// The monogram's two outlines, read from the generated logo paths so the mark here is the logo's, not a redrawing.
const paths = readFileSync(join(process.cwd(), "src", "components", "logo-paths.ts"), "utf8");
const mono = paths.match(/export const MONO = \{ punch: "([^"]+)", f: "([^"]+)", size: (\d+) \}/);
if (!mono) throw new Error("MONO not found in src/components/logo-paths.ts");
const [, PUNCH, F, SIZE_TEXT] = mono;
const SIZE = Number(SIZE_TEXT);

/** A path of M, H, V, L and Z commands (all the monogram uses) as a list of points. */
function polygon(d) {
  const points = [];
  let x = 0;
  let y = 0;
  for (const [, cmd, args] of d.matchAll(/([MHVLZ])([^MHVLZ]*)/g)) {
    const n = args.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (cmd === "M" || cmd === "L") [x, y] = n;
    else if (cmd === "H") [x] = n;
    else if (cmd === "V") [y] = n;
    else continue;
    points.push([x, y]);
  }
  return points;
}

function inside(points, px, py) {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

const punch = polygon(PUNCH);
const f = polygon(F);
const r1 = (n) => Math.round(n * 10) / 10;
const dot = (x, y, r) => `M${r1(x - r)} ${r1(y)}a${r1(r)} ${r1(r)} 0 1 0 ${r1(2 * r)} 0a${r1(r)} ${r1(r)} 0 1 0 ${r1(-2 * r)} 0`;

/** A 45 degree screen over a box: two square grids, the second set half a cell across and down. */
function* screen(width, height, pitch) {
  const cell = pitch * Math.SQRT2;
  for (let row = 0; row * cell <= height + cell; row++) {
    for (let col = 0; col * cell <= width + cell; col++) {
      yield [col * cell, row * cell];
      yield [col * cell + cell / 2, row * cell + cell / 2];
    }
  }
}

const svg = (viewBox, body, size = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${size}>${body}</svg>\n`;
const write = (name, text) => {
  writeFileSync(join(OUT, name), text);
  console.log(`${name}  ${(text.length / 1024).toFixed(1)} kB`);
};

// ── The clean mark ──
write("mark.svg", svg(`0 0 ${SIZE} ${SIZE}`, `<path fill-rule="evenodd" d="${PUNCH}${F}"/>`));

// ── The stamp: the edge wanders and the ink misses in places, as a rubber stamp on card does ──
write(
  "stamp-mark.svg",
  svg(
    `-60 -60 ${SIZE + 120} ${SIZE + 120}`,
    `<filter id="ink" x="-10%" y="-10%" width="120%" height="120%">` +
      `<feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="7" result="warp"/>` +
      `<feDisplacementMap in="SourceGraphic" in2="warp" scale="16" xChannelSelector="R" yChannelSelector="G" result="rough"/>` +
      `<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="4" seed="3" result="grain"/>` +
      `<feColorMatrix in="grain" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 8 0 0 0 -2.2" result="misses"/>` +
      `<feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="2" seed="5" result="pressure"/>` +
      `<feColorMatrix in="pressure" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 0 0.3" result="uneven"/>` +
      `<feComposite in="rough" in2="misses" operator="in" result="inked"/>` +
      `<feComposite in="inked" in2="uneven" operator="in"/>` +
      `</filter>` +
      `<path fill-rule="evenodd" d="${PUNCH}${F}" filter="url(#ink)"/>`,
  ),
);

// ── The halftone mark: dots only where the punch is and the F is not, growing from top left to bottom right ──
{
  const pitch = 30;
  const dots = [];
  for (const [x, y] of screen(SIZE, SIZE, pitch)) {
    if (!inside(punch, x, y) || inside(f, x, y)) continue;
    const tone = 0.07 + 0.6 * ((x + y) / (2 * SIZE)) ** 1.15;
    dots.push(dot(x, y, (pitch / 2) * Math.sqrt(tone) * 0.97));
  }
  write("halftone-mark.svg", svg(`0 0 ${SIZE} ${SIZE}`, `<path d="${dots.join("")}"/>`));
}

// ── The halftone corner: a screen that fills towards the bottom right and thins to nothing ──
{
  const [w, h, pitch, reach] = [800, 500, 26, 640];
  const dots = [];
  for (const [x, y] of screen(w, h, pitch)) {
    const tone = Math.max(0, 1 - Math.hypot(w - x, h - y) / reach) ** 1.25;
    const r = (pitch / 2) * Math.sqrt(tone) * 0.97;
    if (r >= 1.4) dots.push(dot(x, y, r));
  }
  write("halftone-corner.svg", svg(`0 0 ${w} ${h}`, `<path d="${dots.join("")}"/>`));
}

// ── The two tiles. stitchTiles makes the noise wrap, so the tile repeats without a seam. ──
const tile = (px, frequency, octaves, seed, slope, offset) =>
  svg(
    `0 0 ${px} ${px}`,
    `<filter id="n" x="0" y="0" width="100%" height="100%">` +
      `<feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="${octaves}" seed="${seed}" stitchTiles="stitch"/>` +
      `<feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${slope} 0 0 0 ${offset}"/>` +
      `</filter><rect width="${px}" height="${px}" filter="url(#n)"/>`,
    ` width="${px}" height="${px}"`,
  );
write("speckle.svg", tile(320, 0.82, 2, 11, 11, -6.6));
write("grain.svg", tile(256, 0.9, 3, 4, 3.2, -1.1));
