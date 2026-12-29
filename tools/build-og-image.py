#!/usr/bin/env python3
"""
Renders src/og.jpg, the link-preview card (1200x630).

Typographic, no photo: the hero headline over the page colour, name and
discipline below. Words come from src/_data/site.json, fonts and colours from
"karte" in src/_data/marke.json, so every copy of the site gets its own card.
Every glyph becomes an SVG path here; rasterising needs no installed fonts.

Setup:  pip install fonttools brotli   (plus sharp, already in node_modules)
Run:    python3 tools/build-og-image.py
        -> writes tools/og.svg (gitignored intermediate) and src/og.jpg

Re-run after changing the headline, the name or a font.
"""
import json
import subprocess
import sys
from pathlib import Path

try:
    from fontTools.ttLib import TTFont
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.varLib.instancer import instantiateVariableFont
except ImportError:
    sys.exit("Fehlt: pip install fonttools brotli")

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "src" / "fonts"

W, H = 1200, 630
DATA = ROOT / "src" / "_data"
SITE = json.loads((DATA / "site.json").read_text(encoding="utf-8"))
CARD = json.loads((DATA / "marke.json").read_text(encoding="utf-8"))["karte"]


class Face:
    """A font ready to hand out glyph outlines in SVG user units."""

    def __init__(self, path, axes=None):
        self.font = TTFont(path)
        if axes and "fvar" in self.font:
            # Pin the variable axis: a static instance keeps the outlines
            # honest instead of relying on the renderer to interpolate.
            self.font = instantiateVariableFont(self.font, axes)
        self.upem = self.font["head"].unitsPerEm
        self.cmap = self.font.getBestCmap()
        self.glyphset = self.font.getGlyphSet()
        self.hmtx = self.font["hmtx"]

    def name_for(self, char):
        name = self.cmap.get(ord(char))
        if name is None:
            raise SystemExit(
                f"Zeichen {char!r} fehlt im Font — Text aendern oder Font wechseln."
            )
        return name

    def kerning_free_advance(self, char):
        return self.hmtx[self.name_for(char)][0]

    def text_paths(self, text, size, x, y, tracking=0.0):
        """Return (svg path data, total advance width) for `text`.

        `y` is the baseline. `tracking` is in em, like CSS letter-spacing.
        """
        scale = size / self.upem
        track = tracking * size
        pen_x = x
        parts = []
        for char in text:
            if char == " ":
                pen_x += self.kerning_free_advance(" ") * scale + track
                continue
            name = self.name_for(char)
            pen = SVGPathPen(self.glyphset)
            self.glyphset[name].draw(pen)
            d = pen.getCommands()
            if d:
                # SVG y grows downward, font y grows upward.
                parts.append(
                    f'<path d="{d}" transform="translate({pen_x:.2f} {y:.2f}) '
                    f'scale({scale:.6f} {-scale:.6f})"/>'
                )
            pen_x += self.kerning_free_advance(char) * scale + track
        return "".join(parts), pen_x - x - track

    def width(self, text, size, tracking=0.0):
        return self.text_paths(text, size, 0, 0, tracking)[1]


def group(paths, fill):
    return f'<g fill="{fill}">{paths}</g>'


def build_svg():
    head, text = CARD["ueberschrift"], CARD["text"]
    display = Face(FONTS / head["datei"], axes=head.get("achsen"))
    body = Face(FONTS / text["datei"], axes=text.get("achsen"))
    tracking = head.get("laufweite", 0)
    hero, brand = SITE["hero"], SITE["brand"]
    claim = [hero["title_line1"], hero["title_line2"]]
    sub = ", ".join(dict.fromkeys(v for v in (brand.get("tagline"), brand.get("discipline")) if v))

    margin = 88
    out = []

    # The claim carries the card, as large as two lines allow: link previews
    # are shown a few centimetres wide.
    size = 112
    longest = max(display.width(line, size, tracking) for line in claim)
    size = min(size, size * (W - 2 * margin) / longest)
    for i, line in enumerate(claim):
        paths, _ = display.text_paths(line, size, margin, 188 + i * size * 1.12, tracking)
        out.append(group(paths, CARD["tinte"]))

    # Brand block on the bottom margin, set like the wordmark on the site.
    paths, _ = display.text_paths(brand["name"], 42, margin, 502, tracking / 2)
    out.append(group(paths, CARD["tinte"]))
    paths, _ = body.text_paths(sub, 25, margin, 542)
    out.append(group(paths, CARD["leise"]))

    shapes = "\n  ".join(out)
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" '
        f'viewBox="0 0 {W} {H}">\n'
        f'  <rect width="{W}" height="{H}" fill="' + CARD['papier'] + '"/>\n'
        f"  {shapes}\n"
        f"</svg>\n"
    )


def main():
    # Intermediate stays out of src/ so Eleventy never mistakes it for an asset.
    svg_path = ROOT / "tools" / "og.svg"
    jpg_path = ROOT / "src" / "og.jpg"
    svg_path.write_text(build_svg(), encoding="utf-8")

    # sharp ships with eleventy-img, so no extra dependency for the raster step.
    script = (
        "const sharp=require('sharp');"
        f"sharp('{svg_path}').jpeg({{quality:88,chromaSubsampling:'4:4:4'}})"
        f".toFile('{jpg_path}').then(i=>console.log('og.jpg',i.width+'x'+i.height,"
        "Math.round(i.size/1024)+' KB'));"
    )
    subprocess.run(["node", "-e", script], cwd=ROOT, check=True)


if __name__ == "__main__":
    main()
