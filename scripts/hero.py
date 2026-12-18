"""Zdjęcie hero: najostrzejsza klatka z nagrania Ravel/Pasja (2024, 1080p) → miękki B/W.
python scripts/hero.py <klatka.jpg>  (pillow, numpy)"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter

src = Image.open(sys.argv[1]).convert('RGB')
im = src.filter(ImageFilter.MedianFilter(3))  # lekko zbija kompresję wideo
g = np.asarray(im.convert('L'), dtype=np.float32) / 255
g = np.clip((g - 0.02) / 0.96, 0, 1)
g = 0.72 * g + 0.28 * (g * g * (3 - 2 * g))          # łagodna S-krzywa
g = g ** 1.18                                         # całość ciemniej (ciemna strona)
H, W = g.shape
y, x = np.mgrid[0:H, 0:W]
r = np.sqrt(((x - W * 0.3) / W) ** 2 + ((y - H * 0.5) / H) ** 2)
g *= np.clip(1.08 - 0.55 * r, 0.55, 1)                # winieta wokół pianisty
lo = np.array([8, 8, 9], np.float32) / 255
hi = np.array([240, 235, 225], np.float32) / 255
rgb = lo + g[..., None] * (hi - lo)
out = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.0, 60, 2))
out.save(os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'photos', 'hero.jpg'), quality=94)
print(out.size)
