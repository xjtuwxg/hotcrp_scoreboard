#!/usr/bin/env python3
"""Generate the extension icons (requires Pillow).

The icon is a dark rounded square holding three result bars -- accepted
(green), rejected (red), undecided (amber) -- echoing the chips the
extension draws on the page.
"""

from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "extension" / "icons"
SCALE = 8  # supersampling factor for smooth edges
BACKGROUND = (31, 58, 95, 255)
BARS = [((63, 185, 104, 255), 0.78), ((229, 83, 75, 255), 0.56), ((242, 184, 58, 255), 0.40)]


def draw(size):
    s = size * SCALE
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=s * 0.2, fill=BACKGROUND)
    left, top, bar_h, gap = s * 0.17, s * 0.2, s * 0.15, s * 0.075
    for i, (color, width) in enumerate(BARS):
        y = top + i * (bar_h + gap)
        d.rounded_rectangle([left, y, left + s * width * 0.84, y + bar_h],
                            radius=bar_h / 2, fill=color)
    return img.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for size in (16, 32, 48, 128):
        draw(size).save(OUT / "icon{}.png".format(size))
        print("wrote", OUT / "icon{}.png".format(size))
