# Load a converted slide SVG as flat paths with absolute coordinates, normalised to a 1000-wide box.
import re
def parse(svg_file):
    """Read the paths of a converted slide with absolute (slide) coordinates."""
    src = open(svg_file).read()
    items, stack = [], [(1, 1, 0, 0)]
    for tok in re.finditer(r'<g transform="matrix\((-?[\d.]+) 0 0 (-?[\d.]+) (-?\d+) (-?\d+)\)">|</g>|<path ([^>]*)/>', src):
        t = tok.group(0)
        if t == '</g>': stack.pop(); continue
        if tok.group(1):
            a, d, e, f = map(float, tok.group(1, 2, 3, 4)); A, D, E, F = stack[-1]
            stack.append((A * a, D * d, A * e + E, D * f + F)); continue
        A, D, E, F = stack[-1]
        attrs = dict(re.findall(r'([\w-]+)="([^"]*)"', tok.group(5)))
        segs = []
        for cmd, nums in re.findall(r'([MLCQZ])([^MLCQZ]*)', attrs['d']):
            v = list(map(float, nums.split()))
            segs.append((cmd, [(A * v[i] + E, D * v[i + 1] + F) for i in range(0, len(v), 2)]))
        items.append({'segs': segs, 'fill': attrs['fill'], 'stroke': attrs.get('stroke'),
                      'sw': float(attrs.get('stroke-width', 0)) * abs(A), 'fo': attrs.get('fill-opacity'), 'so': attrs.get('stroke-opacity')})
    return items

def split_halves(items):
    allx = [p[0] for it in items for _, ps in it['segs'] for p in ps]
    mid = (min(allx) + max(allx)) / 2
    centre = lambda it: sum(p[0] for _, ps in it['segs'] for p in ps) / max(1, sum(len(ps) for _, ps in it['segs']))
    return [it for it in items if centre(it) < mid], [it for it in items if centre(it) >= mid]

def bbox(items):
    xs = [p[0] for it in items for _, ps in it['segs'] for p in ps]; ys = [p[1] for it in items for _, ps in it['segs'] for p in ps]
    return min(xs), min(ys), max(xs), max(ys)

def transform(items, fx, k):
    for i, it in enumerate(items):
        it['i'] = i
        it['segs'] = [(c, [fx(x, y) for x, y in ps]) for c, ps in it['segs']]
        it['sw'] *= k

def load_pair(svg_file):
    """Both drawings of a two-view slide (left and right) in ONE coordinate system:
    same scale and height, the right drawing moved so the two are centred on each other."""
    left, right = split_halves(parse(svg_file))
    lx0, ly0, lx1, ly1 = bbox(left); rx0, ry0, rx1, ry1 = bbox(right)
    pad = 0.02 * (lx1 - lx0); x0, y0 = lx0 - pad, min(ly0, ry0) - pad
    k = 1000 / (lx1 - lx0 + 2 * pad)
    dx = (lx0 + lx1) / 2 - (rx0 + rx1) / 2
    transform(left, lambda x, y: ((x - x0) * k, (y - y0) * k), k)
    transform(right, lambda x, y: ((x + dx - x0) * k, (y - y0) * k), k)
    H = round((max(ly1, ry1) - y0 + pad) * k)
    return left, right, H

def load(svg_file, mirror=False, half=None):
    """half='left' or 'right' keeps only the paths on that half of the slide."""
    items = parse(svg_file)
    if half:
        allx = [p[0] for it in items for _, ps in it['segs'] for p in ps]
        mid = (min(allx) + max(allx)) / 2
        centre = lambda it: sum(p[0] for _, ps in it['segs'] for p in ps) / max(1, sum(len(ps) for _, ps in it['segs']))
        items = [it for it in items if (centre(it) < mid) == (half == 'left')]
    xs = [p[0] for it in items for _, ps in it['segs'] for p in ps]; ys = [p[1] for it in items for _, ps in it['segs'] for p in ps]
    pad = 0.02 * (max(xs) - min(xs)); x0, y0, x1 = min(xs) - pad, min(ys) - pad, max(xs) + pad
    k = 1000 / (x1 - x0); H = round((max(ys) - min(ys) + 2 * pad) * k)
    for i, it in enumerate(items):
        it['i'] = i
        it['segs'] = [(c, [(((x1 - x) if mirror else (x - x0)) * k, (y - y0) * k) for x, y in ps]) for c, ps in it['segs']]
        it['sw'] *= k
    return items, H

def poly(it):
    out, cur = [], (0, 0)
    for c, ps in it['segs']:
        if c == 'C':
            p0, (p1, p2, p3) = cur, ps
            for i in range(1, 9):
                t = i / 8; u = 1 - t
                out.append((u**3*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0], u**3*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1]))
        elif ps: out.extend(ps)
        if ps: cur = ps[-1]
    return out

def inside(pt, pg):
    x, y = pt; c = False
    for i in range(len(pg)):
        (x1, y1), (x2, y2) = pg[i], pg[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1 + 1e-9) + x1: c = not c
    return c

def d_attr(it):
    return ' '.join(c + ' '.join(f'{x:.1f} {y:.1f}' for x, y in ps) for c, ps in it['segs'])

def path_el(it, fill=None, stroke=None, cls=None):
    a = f'd="{d_attr(it)}" fill="{fill or it["fill"]}"'
    if it['fo']: a += f' fill-opacity="{it["fo"]}"'
    s = stroke or it['stroke']
    if it['stroke']: a += f' stroke="{s}" stroke-width="{max(it["sw"], 0.6):.1f}" stroke-linejoin="round"' + (f' stroke-opacity="{it["so"]}"' if it['so'] else '')
    if cls: a += f' class="{cls}"'
    return f'<path {a}/>'
