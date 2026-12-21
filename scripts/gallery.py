"""Galeria (2026-12): zdjęcia od klientki → jednolity B/W jak w hero, bez zmiany rysów twarzy.

python scripts/gallery.py <katalog>   (pillow, numpy)
Małe pliki (Facebook) wymagają obok wersji <nazwa>-x4.png z Real-ESRGAN (realesrgan-x4plus) —
mieszanej z oryginałem (Lanczos); na twarzach udział modelu jest niższy.
"""
import glob
import os
import sys

import numpy as np
from PIL import Image, ImageFilter, ImageOps

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'gallery')
os.makedirs(OUT, exist_ok=True)

# nazwa: (szerokość, waga ESRGAN, prostokąt twarzy w px oryginału, waga na twarzy, kadr w px oryginału)
JOBS = {
    'portret': (1800, 0.7, (283, 78, 428, 250), 0.5, None),
    'radio': (1800, 0.5, (358, 8, 592, 350), 0.35, (35, 0, 1180, 701)),
    'plener': (1800, 0.6, (360, 254, 426, 342), 0.35, None),
    'recital': (1800, 0.65, (234, 204, 336, 306), 0.35, None),
    'bukiet': (2000, 0, None, 0, None),
    'lubuskie': (2000, 0, None, 0, None),
}


def arr(im):
    return np.asarray(im, np.float32) / 255


def blur(a, r):
    return arr(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)))


def tone(g):
    lo, hi = np.percentile(g, [1.0, 99.8])
    hi = max(hi, 0.92)
    g = np.clip((g - lo) / (hi - lo), 0, 1)
    g = 0.38 * g * g * (3 - 2 * g) + 0.62 * g
    g = np.clip(g + 0.16 * (g - blur(g, 40)), 0, 1)
    g = np.clip(g + np.random.default_rng(7).normal(0, 0.008, g.shape), 0, 1)
    a, b = np.array([6, 6, 7]) / 255, np.array([239, 233, 222]) / 255
    return a + g[..., None] * (b - a)


for name, (width, w, face, fw, crop) in JOBS.items():
    im = Image.open([p for p in glob.glob(os.path.join(SRC, name + '.*'))][0])
    im = ImageOps.exif_transpose(im).convert('RGB')
    k = width / im.width
    size = (width, round(im.height * k))
    a = arr(im.resize(size, Image.LANCZOS))
    if w:
        b = arr(Image.open(os.path.join(SRC, name + '-x4.png')).convert('RGB').resize(size, Image.LANCZOS))
        box = Image.new('L', size, 0)
        box.paste(255, tuple(int(v * k) for v in face))
        soft = arr(box.filter(ImageFilter.GaussianBlur(0.2 * (face[2] - face[0]) * k)))[..., None]
        m = w * (1 - soft) + fw * soft
        a = a * (1 - m) + b * m
    g = a @ np.array([0.30, 0.59, 0.11], np.float32)
    out = Image.fromarray((tone(g) * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.0, 30, 2))
    if crop:
        out = out.crop(tuple(round(v * k) for v in crop))
    out.save(os.path.join(OUT, name + '.jpg'), quality=88)
    print(name, out.size)
