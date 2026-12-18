"""Okładki EIRIC (Spotify / katalog iTunes) -> B/W w tonie strony -> src/assets/eiric/<slug>.jpg.
Uruchomienie: python scripts/eiric_covers.py <eiric.json>  (wymaga pillow + numpy; dane: src/data/eiric.ts)."""
import io, json, os, re, sys, urllib.request
import numpy as np
from PIL import Image, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'eiric')
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')

def grade(im):
    rgb = np.asarray(im.convert('RGB'), np.float32) / 255
    g = 0.30 * rgb[..., 0] + 0.59 * rgb[..., 1] + 0.11 * rgb[..., 2]
    lo, hi = np.percentile(g, [0.8, 99.6]); g = np.clip((g - lo) / max(hi - lo, 0.2), 0, 1)
    g = 0.35 * (g * g * (3 - 2 * g)) + 0.65 * g
    lo_c = np.array([6, 6, 7], np.float32) / 255; hi_c = np.array([239, 233, 222], np.float32) / 255
    return Image.fromarray(((lo_c + g[..., None] * (hi_c - lo_c)) * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(0.8, 25, 2))

d = json.load(open(sys.argv[1]))
for r in d['albums'] + d['extra']:
    raw = urllib.request.urlopen(urllib.request.Request(r['img'], headers={'User-Agent': 'curl/8'}), timeout=30).read()
    im = Image.open(io.BytesIO(raw)); im = im.resize((640, 640), Image.LANCZOS) if im.size != (640, 640) else im
    grade(im).save(os.path.join(OUT, slug(r['title']) + '.jpg'), quality=90)
    print(slug(r['title']), im.size)
