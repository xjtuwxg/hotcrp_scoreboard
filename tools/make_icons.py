#!/usr/bin/env python3
"""Generate the extension icons (requires Pillow).

Two styles:

* ``logo`` (default): the HotCRP logo (tools/assets/hotcrp-review48.svg) with
  a green check badge. Needs Google Chrome to rasterize the SVG. See
  tools/assets/NOTICE.md for the logo's license and trademark terms.
* ``paper``: an original drawing with no third-party artwork -- a paper on a
  warm background listing accepted / rejected / undecided outcomes.
"""

import os
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "extension" / "icons"
SCALE = 8  # supersampling factor for smooth edges

BG_TOP = (240, 113, 40)
BG_BOTTOM = (214, 64, 36)
PAPER = (255, 255, 255, 255)
FOLD = (255, 214, 190, 255)
LINE = (203, 210, 217, 255)
GREEN = (46, 160, 90, 255)
RED = (214, 64, 56, 255)
AMBER = (232, 163, 23, 255)
WHITE = (255, 255, 255, 255)


def background(s):
    """Rounded square with a vertical orange-to-red gradient."""
    grad = Image.new("RGBA", (s, s))
    gd = ImageDraw.Draw(grad)
    for y in range(s):
        t = y / (s - 1)
        gd.line([(0, y), (s, y)], fill=tuple(
            round(a + (b - a) * t) for a, b in zip(BG_TOP, BG_BOTTOM)) + (255,))
    mask = Image.new("L", (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, s - 1, s - 1], radius=s * 0.21, fill=255)
    out = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    out.paste(grad, (0, 0), mask)
    return out


def draw(size):
    s = size * SCALE
    img = background(s)
    d = ImageDraw.Draw(img)

    # Paper with a folded top-right corner.
    left, right, top, bottom = s * 0.20, s * 0.80, s * 0.13, s * 0.87
    fold = s * 0.17
    d.polygon([(left, top), (right - fold, top), (right, top + fold),
               (right, bottom), (left, bottom)], fill=PAPER)
    d.polygon([(right - fold, top), (right, top + fold), (right - fold, top + fold)], fill=FOLD)

    # Three outcome rows: a coloured badge and a grey "title" line.
    r = s * 0.075                      # badge radius
    cx = left + s * 0.135              # badge centre x
    line_w = max(1, round(s * 0.035))  # stroke width inside badges
    for i, color in enumerate((GREEN, RED, AMBER)):
        cy = top + s * 0.27 + i * s * 0.19
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
        if size >= 32:
            if color == GREEN:
                d.line([(cx - r * 0.5, cy), (cx - r * 0.1, cy + r * 0.4), (cx + r * 0.5, cy - r * 0.4)],
                       fill=WHITE, width=line_w, joint="curve")
            elif color == RED:
                k = r * 0.42
                d.line([(cx - k, cy - k), (cx + k, cy + k)], fill=WHITE, width=line_w)
                d.line([(cx - k, cy + k), (cx + k, cy - k)], fill=WHITE, width=line_w)
            else:
                k = r * 0.2
                for dx in (-r * 0.45, 0, r * 0.45):
                    d.ellipse([cx + dx - k, cy - k, cx + dx + k, cy + k], fill=WHITE)
        # Title line; the first is shorter so it clears the folded corner.
        x0 = cx + r + s * 0.05
        x1 = right - s * (0.20 if i == 0 else 0.08)
        h = s * 0.028
        d.rounded_rectangle([x0, cy - h, x1, cy + h], radius=h, fill=LINE)
    return img.resize((size, size), Image.LANCZOS)


# --------------------------------------------------------------------------
# "logo" style: the HotCRP logo with a green check badge
# --------------------------------------------------------------------------

LOGO_SVG = Path(__file__).resolve().parent / "assets" / "hotcrp-review48.svg"
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
RENDER = 768  # render large, then downscale

# Drawn in the logo's own 48x48 coordinate system, bottom-right corner.
BADGE = """
<circle cx="35.5" cy="35.5" r="11.2" fill="#fff"/>
<circle cx="35.5" cy="35.5" r="9.4" fill="#2ea05a"/>
<path d="M30.6 35.9 34 39.2 40.6 31.9" fill="none" stroke="#fff"
      stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/>
"""


def render_logo():
    """Rasterize logo + badge with headless Chrome; return an RGBA image."""
    svg = LOGO_SVG.read_text()
    svg = svg.replace('width="48" height="48"', 'width="{0}" height="{0}"'.format(RENDER), 1)
    svg = svg.replace("</svg>", BADGE + "</svg>")
    with tempfile.TemporaryDirectory() as tmp:
        src, png = Path(tmp) / "icon.svg", Path(tmp) / "icon.png"
        src.write_text(svg)
        subprocess.run(
            [CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
             "--force-device-scale-factor=1", "--default-background-color=00000000",
             "--window-size={0},{0}".format(RENDER),
             "--screenshot={}".format(png), src.as_uri()],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return Image.open(png).convert("RGBA").copy()


if __name__ == "__main__":
    # "logo" (default) builds on the HotCRP logo; "paper" is the original
    # drawing above, which uses no third-party artwork.
    style = sys.argv[1] if len(sys.argv) > 1 else "logo"
    if style not in ("logo", "paper"):
        sys.exit("usage: make_icons.py [logo|paper]")
    OUT.mkdir(parents=True, exist_ok=True)
    big = render_logo() if style == "logo" else None
    for size in (16, 32, 48, 128):
        icon = big.resize((size, size), Image.LANCZOS) if big else draw(size)
        icon.save(OUT / "icon{}.png".format(size))
        print("wrote", OUT / "icon{}.png".format(size))
