"""Zdjęcia do hero (v3): upscale bez zmiany rysów twarzy + głęboki, ale umiarkowany B/W.

1) Upscale x4 (Real-ESRGAN, model realesrgan-x4plus, ncnn-vulkan):
     realesrgan-ncnn-vulkan -i stage.jpg -o stage-x4.png -n realesrgan-x4plus
     realesrgan-ncnn-vulkan -i portrait.jpg -o portrait-x4.png -n realesrgan-x4plus
2) python scripts/hero_photos.py <katalog z: stage.jpg, stage-x4.png, portrait.jpg, portrait-x4.png>

Wynik ESRGAN jest mieszany z oryginałem powiększonym Lanczosem — model daje ostrość,
oryginał pilnuje geometrii twarzy (na małej twarzy w kadrze ze sceny udział modelu jest niższy,
żeby nie „wygładzał” rysów). Potem: B/W, poziomy wg percentyli, miękka S-krzywa, lekki
kontrast lokalny, ton kości słoniowej jak w reszcie zdjęć, drobne ziarno.
Wymaga pillow + numpy.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'photos')

# nazwa: (szerokość wyniku, waga ESRGAN, [(prostokąt twarzy w px oryginału, waga ESRGAN)])
JOBS = {
    'stage': (2400, 0.65, [((355, 250, 455, 360), 0.35)]),
    'portrait': (1600, 0.75, []),
}


def load(p):
    return np.asarray(Image.open(p).convert('RGB'), dtype=np.float32) / 255.0


def resize(a, size):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    return np.asarray(im.resize(size, Image.LANCZOS), dtype=np.float32) / 255.0


def weight_map(shape, scale, w, faces):
    m = np.full(shape[:2], w, np.float32)
    for (x0, y0, x1, y1), fw in faces:
        box = Image.new('L', (shape[1], shape[0]), 0)
        pad = 0.25 * (x1 - x0) * scale
        box.paste(255, tuple(int(v * scale) for v in (x0, y0, x1, y1)))
        soft = np.asarray(box.filter(ImageFilter.GaussianBlur(pad)), np.float32) / 255.0
        m = m * (1 - soft) + fw * soft
    return m[..., None]


def to_gray(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    y = 0.30 * r + 0.59 * g + 0.11 * b
    # mocno nasycona czerwień (tło w portrecie) idzie w głęboką szarość, skóra zostaje
    red = np.clip((r - np.maximum(g, b) - 0.38) / 0.3, 0, 1)
    return y * (1 - 0.45 * red)


def tone(g):
    lo, hi = np.percentile(g, [1.2, 99.9])
    hi = max(hi, 0.92)                              # bez przepalania bieli koszuli
    g = np.clip((g - lo) / (hi - lo), 0, 1)
    s = g * g * (3 - 2 * g)
    g = 0.38 * s + 0.62 * g                         # S-krzywa bez przesady
    blur = np.asarray(Image.fromarray((g * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(40)), np.float32) / 255
    g = np.clip(g + 0.18 * (g - blur), 0, 1)        # kontrast lokalny = głębia
    g = np.clip(g + np.random.default_rng(7).normal(0, 0.008, g.shape), 0, 1)
    lo_c = np.array([6, 6, 7], np.float32) / 255
    hi_c = np.array([239, 233, 222], np.float32) / 255
    return lo_c + g[..., None] * (hi_c - lo_c)


for name, (width, w, faces) in JOBS.items():
    orig = load(os.path.join(SRC, name + '.jpg'))
    esr = load(os.path.join(SRC, name + '-x4.png'))
    H, W = orig.shape[:2]
    size = (width, round(H * width / W))
    a = resize(orig, size)
    b = resize(esr, size)
    m = weight_map(a.shape, width / W, w, faces)
    mix = a * (1 - m) + b * m
    out = Image.fromarray((tone(to_gray(mix)) * 255).astype(np.uint8))
    out = out.filter(ImageFilter.UnsharpMask(1.0, 30, 2))
    out.save(os.path.join(OUT, f'hero-{name}.jpg'), quality=93)
    print(name, out.size)
