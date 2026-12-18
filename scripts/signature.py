"""Ścieżka „pióra” dla podpisu w preloaderze.
Wejście: raster logotypu (biały na czarnym, skala S) + {x, y, S} z viewBoxu.
Szkielet glifów (skimage) -> przejście DFS od lewej -> odcinki w jednostkach viewBoxu -> src/data/signature.json.
python scripts/signature.py logo_raster.png logo_raster.json   (scikit-image, numpy, pillow)"""
import sys, os, json, math
import numpy as np
from PIL import Image
from skimage.morphology import skeletonize
from scipy.ndimage import distance_transform_edt, label

img = np.asarray(Image.open(sys.argv[1]).convert('L')) > 128
meta = json.load(open(sys.argv[2]))
S, X0, Y0 = meta['S'], meta['x'], meta['y']

skel = skeletonize(img)
dist = distance_transform_edt(img)
width = (np.percentile(dist[skel], 99) * 2 + 6) / S   # grubość pióra w jednostkach viewBoxu

pts = set(zip(*np.nonzero(skel)))  # (r, c)
N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
nb = lambda p: [(p[0] + dr, p[1] + dc) for dr, dc in N8 if (p[0] + dr, p[1] + dc) in pts]

lab, n = label(skel, structure=np.ones((3, 3)))
comps = []
for k in range(1, n + 1):
    rr, cc = np.nonzero(lab == k)
    if len(rr) < 6: continue
    comp = set(zip(rr, cc))
    ends = [p for p in comp if len(nb(p)) == 1]
    start = min(ends or comp, key=lambda p: (p[1], p[0]))
    comps.append((min(cc), start))
comps.sort()

def rdp(P, eps):
    if len(P) < 3: return P
    a, b = np.array(P[0], float), np.array(P[-1], float)
    ab = b - a; L = np.hypot(*ab) or 1e-9
    d = [abs(ab[0] * (p[1] - a[1]) - ab[1] * (p[0] - a[0])) / L for p in P[1:-1]]
    i = int(np.argmax(d)) + 1
    if d[i - 1] > eps: return rdp(P[:i + 1], eps)[:-1] + rdp(P[i:], eps)
    return [P[0], P[-1]]

segments = []
seen = set()
for _, start in comps:
    stack = [start]; seen.add(start); cur = [start]; prev_dir = None
    while stack:
        p = stack[-1]
        cand = [q for q in nb(p) if q not in seen]
        if not cand:
            stack.pop()
            if len(cur) > 1: segments.append(cur)
            cur = [stack[-1]] if stack else []
            prev_dir = None
            continue
        if prev_dir:  # wybierz sąsiada najbardziej „na wprost”
            cand.sort(key=lambda q: -((q[0] - p[0]) * prev_dir[0] + (q[1] - p[1]) * prev_dir[1]))
        q = cand[0]
        prev_dir = (q[0] - p[0], q[1] - p[1])
        seen.add(q); stack.append(q); cur.append(q)
    if len(cur) > 1: segments.append(cur)

out = []
for seg in segments:
    s = rdp(seg, 1.2)
    P = [(c / S + X0, r / S + Y0) for r, c in s]
    L = sum(math.dist(P[i], P[i + 1]) for i in range(len(P) - 1))
    if L < 0.8: continue
    d = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in P)
    out.append({'d': d, 'len': round(L, 1), 'x': min(x for x, _ in P)})

# pióro idzie od lewej do prawej: kolejność wg najbardziej lewego punktu odcinka
out.sort(key=lambda o: o['x'])
for o in out: del o['x']

dst = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'signature.json')
json.dump({'width': round(width, 2), 'strokes': out}, open(dst, 'w'))
print(len(out), 'strokes, pen', round(width, 2), 'total len', round(sum(o['len'] for o in out)), 'bytes', os.path.getsize(dst))
