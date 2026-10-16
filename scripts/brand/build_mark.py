"""Builds the Fixture logo from Bricolage Grotesque outlines. Run from the repo root:

    python scripts/brand/build_mark.py

Needs: pip install fonttools skia-pathops uharfbuzz pillow numpy

Writes:
  src/components/logo-paths.ts   path data for the React logo components (generated, do not edit)
  src/app/icon.svg               the monogram, for browsers that take an SVG favicon
  src/app/favicon.ico            16, 32, 48 and 64 px rasters of the monogram
  src/app/apple-icon.png         180 px, for iOS home screens
  scripts/brand/proof.png        a proof sheet: large, small, one colour, reversed

The font is Bricolage Grotesque (SIL Open Font License), downloaded on first run and not committed.
"""
import json, os, sys, urllib.request
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.basePen import BasePen
import uharfbuzz as hb
from PIL import Image, ImageDraw

ROOT = os.getcwd()
HERE = os.path.join(ROOT, "scripts", "brand")
CACHE = os.path.join(HERE, ".cache")
os.makedirs(CACHE, exist_ok=True)
SRC = os.path.join(CACHE, "BricolageGrotesque-VF.ttf")
FONT_URL = "https://raw.githubusercontent.com/google/fonts/main/ofl/bricolagegrotesque/BricolageGrotesque%5Bopsz%2Cwdth%2Cwght%5D.ttf"
if not os.path.exists(SRC):
    urllib.request.urlretrieve(FONT_URL, SRC)

# The wordmark: display optical size, a touch condensed, heavy but not the heaviest.
WORD = "Fixture"
WORD_AXES = {"opsz": 96, "wght": 720, "wdth": 88}
TRACK = -6  # units per em between every pair
PAIR_TWEAKS = {("F", "i"): -14, ("i", "x"): 6, ("x", "t"): -4, ("t", "u"): 0, ("u", "r"): 2, ("r", "e"): -10}

# The monogram: an F in a maker's-mark punch, heavier so it survives 16px.
MONO_AXES = {"opsz": 96, "wght": 800, "wdth": 92}
S = 1000  # monogram canvas
CUT = 150  # clipped corner: 15% of the side reads as a punch, not a rounded app icon

INK = (33, 24, 21)
PAPER = (254, 249, 247)
MARIGOLD = (253, 221, 92)


def instance(axes, name):
    inst = instantiateVariableFont(TTFont(SRC), axes, inplace=False)
    removeOverlaps(inst)  # variable fonts keep overlapping contours; a logo should not
    path = os.path.join(CACHE, f"inst-{name}.ttf")
    inst.save(path)
    return path


def shape(font_path, text):
    font = hb.Font(hb.Face(hb.Blob.from_file_path(font_path)))
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(font, buf, {"kern": True, "liga": False})
    return [(i.codepoint, p.x_advance, p.x_offset) for i, p in zip(buf.glyph_infos, buf.glyph_positions)]


class FlattenPen(BasePen):
    def __init__(self, glyphSet, xf):
        super().__init__(glyphSet)
        self.xf, self.polys, self.cur = xf, [], []

    def _p(self, pt):
        a, b, c, d, e, f = self.xf
        return (a * pt[0] + c * pt[1] + e, b * pt[0] + d * pt[1] + f)

    def _moveTo(self, pt):
        self.cur = [self._p(pt)]

    def _lineTo(self, pt):
        self.cur.append(self._p(pt))

    def _qCurveToOne(self, p1, p2):
        p0 = self._getCurrentPoint()
        for i in range(1, 9):
            t = i / 8
            self.cur.append(self._p(((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])))

    def _curveToOne(self, p1, p2, p3):
        p0 = self._getCurrentPoint()
        for i in range(1, 11):
            t, m = i / 10, 1 - i / 10
            self.cur.append(self._p((m**3 * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t**3 * p3[0], m**3 * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t**3 * p3[1])))

    def _closePath(self):
        if self.cur:
            self.polys.append(self.cur)
        self.cur = []

    _endPath = _closePath


def fill_polys(size, polys):
    mask = np.zeros((size[1], size[0]), bool)
    for poly in polys:
        m = Image.new("1", size, 0)
        ImageDraw.Draw(m).polygon(poly, fill=1)
        mask ^= np.array(m)  # overlaps are removed, so even-odd is exact
    return Image.fromarray(mask)


# ── Wordmark ──
wpath = instance(WORD_AXES, "word")
wt = TTFont(wpath)
wgs = wt.getGlyphSet()
cap = wt["OS/2"].sCapHeight
shaped = shape(wpath, WORD)
chars = list(WORD)


def word_positions():
    x, out = 0, []
    for i, (gid, adv, off) in enumerate(shaped):
        out.append((wt.getGlyphName(gid), x + off))
        if i < len(chars) - 1:
            x += adv + TRACK + PAIR_TWEAKS.get((chars[i], chars[i + 1]), 0)
    return out


positions = word_positions()
xmin, xmax, ymin, ymax = 1e9, -1e9, 1e9, -1e9
for name, gx in positions:
    bp = BoundsPen(wgs)
    wgs[name].draw(bp)
    if bp.bounds:
        bx0, by0, bx1, by1 = bp.bounds
        xmin, xmax, ymin, ymax = min(xmin, gx + bx0), max(xmax, gx + bx1), min(ymin, by0), max(ymax, by1)

# SVG space: x shifted so ink starts at 0; cap top at y=0, baseline at y=cap.
parts = []
for name, gx in positions:
    pen = SVGPathPen(wgs)
    wgs[name].draw(TransformPen(pen, (1, 0, 0, -1, gx - xmin, cap)))
    parts.append(pen.getCommands())
word_d = " ".join(parts)
word_w = round(xmax - xmin)
word_top = round(cap - ymax)  # negative: the i's dot and the t rise above the cap line
word_h = round(ymax - ymin)

# ── Monogram ──
mpath = instance(MONO_AXES, "mono")
mt = TTFont(mpath)
mgs = mt.getGlyphSet()
fname = mt.getBestCmap()[ord("F")]
bp = BoundsPen(mgs)
mgs[fname].draw(bp)
fx0, fy0, fx1, fy1 = bp.bounds
scale = (S * 0.60) / (fy1 - fy0)  # cap height fills 60% of the punch
ox = (S - (fx1 - fx0) * scale) / 2 - fx0 * scale + S * 0.035  # the F's mass sits left; nudge right
oy = (S - (fy1 - fy0) * scale) / 2 + fy1 * scale + S * 0.01
pen = SVGPathPen(mgs)
mgs[fname].draw(TransformPen(pen, (scale, 0, 0, -scale, ox, oy)))
f_d = pen.getCommands()
punch_d = f"M{CUT} 0H{S - CUT}L{S} {CUT}V{S - CUT}L{S - CUT} {S}H{CUT}L0 {S - CUT}V{CUT}Z"

# ── Lockup geometry: the mark is 1.2 x the cap height, centred on the cap middle ──
mark_h = round(cap * 1.2)
gap = round(mark_h * 0.32)
lock = {
    "markSize": mark_h,
    "markY": round(cap / 2 - mark_h / 2),
    "wordX": mark_h + gap,
    "top": min(round(cap / 2 - mark_h / 2), word_top),
}
lock["bottom"] = max(round(cap / 2 + mark_h / 2), word_top + word_h)
lock["width"] = lock["wordX"] + word_w

ts = f"""// Generated by scripts/brand/build_mark.py from Bricolage Grotesque outlines. Do not edit by hand.
export const WORD = {{ d: {json.dumps(word_d)}, width: {word_w}, top: {word_top}, height: {word_h}, capHeight: {cap} }} as const;
export const MONO = {{ punch: {json.dumps(punch_d)}, f: {json.dumps(f_d)}, size: {S} }} as const;
export const LOCKUP = {json.dumps(lock)} as const;
"""
open(os.path.join(ROOT, "src", "components", "logo-paths.ts"), "w", encoding="utf-8").write(ts)

icon_svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}"><path fill="#fddd5c" d="{punch_d}"/><path fill="#211815" d="{f_d}"/></svg>\n'
open(os.path.join(ROOT, "src", "app", "icon.svg"), "w", encoding="utf-8").write(icon_svg)


# ── Rasters ──
def render_mono(px, punch_fill, f_fill, bg=(0, 0, 0, 0)):
    SS = 8
    img = Image.new("RGBA", (px * SS, px * SS), bg)
    k = px * SS / S
    pts = [(CUT, 0), (S - CUT, 0), (S, CUT), (S, S - CUT), (S - CUT, S), (CUT, S), (0, S - CUT), (0, CUT)]
    ImageDraw.Draw(img).polygon([(a * k, b * k) for a, b in pts], fill=punch_fill)
    fp = FlattenPen(mgs, (scale * k, 0, 0, -scale * k, ox * k, oy * k))
    mgs[fname].draw(fp)
    img.paste(f_fill, mask=fill_polys(img.size, fp.polys))
    return img.resize((px, px), Image.LANCZOS)


def render_word(cap_px, fg, bg, pad):
    SS = 4
    k = cap_px / cap
    W, H = int(word_w * k + 2 * pad), int(word_h * k + 2 * pad)
    img = Image.new("RGB", (W * SS, H * SS), bg)
    polys = []
    for name, gx in positions:
        fp = FlattenPen(wgs, (k * SS, 0, 0, -k * SS, (gx - xmin) * k * SS + pad * SS, (cap - word_top) * k * SS + pad * SS))
        wgs[name].draw(fp)
        polys += fp.polys
    img.paste(fg, mask=fill_polys(img.size, polys))
    return img.resize((W, H), Image.LANCZOS)


def render_lockup(cap_px, bg):
    k = cap_px / cap
    pad = 12
    W, H = int(lock["width"] * k) + 2 * pad, int((lock["bottom"] - lock["top"]) * k) + 2 * pad
    img = Image.new("RGB", (W, H), bg)
    m = render_mono(int(mark_h * k), MARIGOLD, INK, bg + (255,))
    img.paste(m.convert("RGB"), (pad, pad + int((lock["markY"] - lock["top"]) * k)))
    w = render_word(cap_px, INK, bg, 0)
    img.paste(w, (pad + int(lock["wordX"] * k), pad + int((word_top - lock["top"]) * k)))
    return img


ico = [render_mono(s, MARIGOLD, INK) for s in (64, 48, 32, 16)]
ico[0].save(os.path.join(ROOT, "src", "app", "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48), (64, 64)], append_images=ico[1:])
render_mono(180, MARIGOLD, INK, MARIGOLD + (255,)).convert("RGB").save(os.path.join(ROOT, "src", "app", "apple-icon.png"))

proof = Image.new("RGB", (1400, 760), PAPER)
proof.paste(render_lockup(96, PAPER), (30, 30))
x = 30
for px in (128, 64, 32, 16):
    proof.paste(render_mono(px, MARIGOLD, INK, PAPER + (255,)).convert("RGB"), (x, 240))
    x += px + 30
proof.paste(render_mono(128, INK, PAPER, PAPER + (255,)).convert("RGB"), (x + 20, 240))
dark = Image.new("RGB", (620, 200), INK)
dark.paste(render_word(70, PAPER, INK, 0), (30, 40))
proof.paste(dark, (700, 240))
proof.paste(render_lockup(28, PAPER), (30, 450))
proof.paste(render_lockup(16, PAPER), (30, 540))
proof.paste(render_word(12, INK, PAPER, 4), (300, 548))
proof.save(os.path.join(HERE, "proof.png"))
print("word", word_w, "x", word_h, "top", word_top, "cap", cap, "| lockup", lock)
