"""Kadry z filmów -> jednolity grading B/W (kość słoniowa w światłach), zapis do src/assets/photos.
Uruchomienie: python scripts/grade.py <katalog_z_kadrami>  (wymaga pillow + numpy)."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'photos')

# nazwa: (plik, środek x, środek y, szerokość kadru w px źródła, proporcja w/h)
JOBS = {
  'v01': ('zMT0lwV7Go8_t30.jpg', 640, 560, 1000, 16/9),
  'v02': ('DF52j53Bzwk_44.jpg', 760, 540, 1500, 16/9),
  'v03': ('LZ0mCfITAeg_t70.jpg', 600, 470, 760, 16/9),
  'v04': ('_vvooDoN1Rk_t30.jpg', 940, 520, 1250, 16/9),
  'v05': ('yQAZpFhQii8_44.jpg', 560, 560, 1100, 16/9),
  'v06': ('auF10DGc8EA_56.jpg', 720, 560, 1350, 16/9),
  'v07': ('toc_40.jpg', 860, 600, 1560, 16/9),
  'v08': ('6Arg3TX39jg_32.jpg', 900, 560, 1600, 16/9),
  'v09': ('s1_13.jpg', 427, 240, 854, 16/9),
  'media': ('rdc_940.jpg', 790, 430, 980, 16/10),
  'hands': ('rdc_1940.jpg', 640, 360, 1280, 16/9),
  'hands2': ('rdc_2020.jpg', 700, 380, 900, 4/5),
  'stage': ('s1_13.jpg', 427, 250, 854, 854/480),
  'portrait': ('eryk-ploplis.jpg', 300, 300, 600, 1),
}

def grade(im):
    g = np.asarray(im.convert('L'), dtype=np.float32) / 255.0
    g = np.clip((g - 0.04) / 0.92, 0, 1)            # czerń w dół, biel lekko
    s = g * g * (3 - 2 * g)                          # S-krzywa
    g = 0.55 * s + 0.45 * g
    rng = np.random.default_rng(7)
    g = np.clip(g + rng.normal(0, 0.012, g.shape), 0, 1)  # ziarno
    lo = np.array([6, 6, 7], np.float32) / 255       # czerń prawie neutralna
    hi = np.array([239, 233, 222], np.float32) / 255 # kość słoniowa
    rgb = lo + g[..., None] * (hi - lo)
    out = Image.fromarray((rgb * 255).astype(np.uint8))
    return out.filter(ImageFilter.UnsharpMask(1.2, 40, 2))

for name, (f, cx, cy, w, ar) in JOBS.items():
    im = Image.open(os.path.join(SRC, f)).convert('RGB')
    W, H = im.size
    w = min(w, W); h = w / ar
    if h > H: h = H; w = h * ar
    x0 = min(max(cx - w / 2, 0), W - w); y0 = min(max(cy - h / 2, 0), H - h)
    c = im.crop((round(x0), round(y0), round(x0 + w), round(y0 + h)))
    grade(c).save(os.path.join(OUT, name + '.jpg'), quality=92)
    print(name, c.size)
