"""Makes the phone versions of the forest textures: public/world/*.webp at half the size, in public/world/s/.

A phone draws the forest about 550 pixels wide, so it never shows more than this, and it has far less to download.
Run it again after changing anything in public/world:  python scripts/world_textures_small.py
"""
import os
from glob import glob

from PIL import Image

SRC, OUT, K = "public/world/", "public/world/s/", 0.5
TILED = {"bark", "grass", "path", "petal-carpet", "paper", "wood", "stone"}

os.makedirs(OUT, exist_ok=True)
total = 0
for f in sorted(glob(SRC + "*.webp")):
    name, im = os.path.basename(f)[:-5], Image.open(f)
    im = im.convert("RGBA" if im.mode == "RGBA" else "RGB")
    w, h = round(im.width * K), round(im.height * K)
    if name in TILED:  # shrink a 3 x 3 field and keep the middle, so the edges still meet
        field = Image.new(im.mode, (im.width * 3, im.height * 3))
        for i in range(9):
            field.paste(im, (i % 3 * im.width, i // 3 * im.height))
        im = field.resize((w * 3, h * 3), Image.LANCZOS).crop((w, h, w * 2, h * 2))
    else:
        im = im.resize((w, h), Image.LANCZOS)
    im.save(OUT + name + ".webp", quality=72, method=6, exact=True, alpha_quality=88)
    total += os.path.getsize(OUT + name + ".webp")
print(f"{total // 1024} KB in {OUT}")
