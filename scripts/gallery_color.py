"""Galeria w kolorze (prośba klientki, 2026-12-22): te same kadry i wyostrzenie co w gallery.py, bez B/W.

python scripts/gallery_color.py assets-src/gallery <katalog wyjściowy>   (pillow, numpy)
"""
import glob
import os
import sys

import numpy as np
from PIL import Image, ImageFilter, ImageOps

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
# nazwa: (szerokość, waga ESRGAN, twarz w px oryginału, waga na twarzy, kadr)
JOBS = {
    'portret': (1800, 0.7, (283, 78, 428, 250), 0.5, None),
    'radio': (1800, 0.5, (358, 8, 592, 350), 0.35, (35, 0, 1180, 701)),
    'plener': (1800, 0.6, (360, 254, 426, 342), 0.35, None),
    'recital': (1800, 0.65, (234, 204, 336, 306), 0.35, None),
    'bukiet': (2000, 0, None, 0, None),
    'lubuskie': (2000, 0, None, 0, None),
}
arr = lambda im: np.asarray(im, np.float32) / 255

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
    out = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.0, 25, 2))
    if crop:
        out = out.crop(tuple(round(v * k) for v in crop))
    out.save(os.path.join(OUT, name + '.jpg'), quality=92)
    print(name, out.size)
