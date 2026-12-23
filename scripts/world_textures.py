"""Turns the generated art in .superpowers/sakura/raw into the web textures in public/world.
Needs numpy, scipy and Pillow. Run from the repo root."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

RAW, OUT = ".superpowers/sakura/raw/", "public/world/"
load = lambda n, m="RGBA": np.asarray(Image.open(RAW + n + ".png").convert(m)).astype(np.float32) / 255
size = lambda a, w, h: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float32) / 255

def bleed(a):
    """Push edge colour out under the transparent pixels so mipmaps never pull in black."""
    solid = a[..., 3] > 0.6
    idx = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    far = a[..., :3][idx[0], idx[1]]
    soft = np.stack([nd.gaussian_filter(far[..., k], 6) for k in range(3)], -1)
    d = np.clip(nd.distance_transform_edt(~solid)[..., None] / 24, 0, 1)
    out = a.copy(); out[..., :3] = np.where(solid[..., None], a[..., :3], far * (1 - d) + soft * d)
    return out

def save(a, name, q=80):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
    im.save(OUT + name + ".webp", quality=q, method=6, exact=True, alpha_quality=88)
    import os; print(f"{name:12s} {im.size} {os.path.getsize(OUT + name + '.webp') // 1024} KB")

def crop(a, pad=0.02):
    ys, xs = np.where(a[..., 3] > 0.04); h, w = a.shape[:2]; p = int(pad * max(h, w))
    return a[max(0, ys.min() - p):ys.max() + p, max(0, xs.min() - p):xs.max() + p]

def fit(a, n):
    h, w = a.shape[:2]; k = n / max(h, w); b = size(a, max(1, round(w * k)), max(1, round(h * k)))
    o = np.zeros((n, n, 4), np.float32); y, x = (n - b.shape[0]) // 2, (n - b.shape[1]) // 2
    o[y:y + b.shape[0], x:x + b.shape[1]] = b; return o

def seamless(a, band=0.16):
    """Cross-fade each edge with the half-shifted image, and take out low-frequency blotches."""
    a = a[..., :3]; h, w = a.shape[:2]
    low = np.stack([nd.gaussian_filter(a[..., k], w / 7, mode="wrap") for k in range(3)], -1)
    a = a - (low - low.mean((0, 1))) * 0.8
    s = np.roll(a, (h // 2, w // 2), (0, 1))
    r = lambda n: np.minimum(np.arange(n), np.arange(n)[::-1]) / (band * n)
    m = np.clip(np.minimum(r(h)[:, None], r(w)[None, :]), 0, 1); m = (m * m * (3 - 2 * m))[..., None]
    return a * m + s * (1 - m)

def atlas():
    n = 512; o = np.zeros((1024, 1024, 4), np.float32)
    for i, name in enumerate(["blossom-a", "blossom-b", "blossom-d", "blossom-c"]):
        c = bleed(fit(crop(load(name)), n - 12)); y, x = divmod(i, 2)
        cell = np.zeros((n, n, 4), np.float32); cell[..., :3] = c[..., :3].mean((0, 1)); cell[6:-6, 6:-6] = c
        o[y * n:y * n + n, x * n:x * n + n] = cell
    save(o, "blossom", 78)

def petals():
    save(size(bleed(load("petals")), 512, 512), "petals", 80)

def surfaces():
    for n, s, q in [("bark", 512, 72), ("grass", 768, 66), ("path", 768, 62), ("petal-carpet", 512, 74), ("paper", 512, 70), ("wood", 256, 74), ("stone", 512, 66)]:
        save(size(seamless(load(n, "RGB")), s, s), n, q)

def sky():
    for n, w, q in [("cloud-1", 900, 70), ("cloud-2", 1200, 70), ("mountains", 2048, 74)]:
        c = crop(load(n), 0.0) if n != "mountains" else load(n)[120:680]
        k = w / c.shape[1]; c = size(c, w, round(c.shape[0] * k)); save(bleed(c), n, q)
    save(size(crop(load("moon"), 0.0), 384, 384), "moon", 76)

def branches():
    for n in ("branch-1", "branch-2"):
        c = load(n); h = np.where(c[..., 3].max(1) > 0.04)[0].max() + 12; c = c[:h]
        k = 1100 / max(c.shape[:2]); save(bleed(size(c, round(c.shape[1] * k), round(c.shape[0] * k))), n, 76)

for f in (sys.argv[1:] or ["atlas", "petals", "surfaces", "sky", "branches"]): globals()[f]()
