# Build src/data/brain.json (outside and inside brain views split into hover layers).
# Usage: python3 make_brain_data.py <slide5.svg> <slide6.svg> <output.json>
# The slide SVGs come from pptx2svg.py, see README.md. Both views use the same drawing style.
import json, sys
from brainlib import load, poly, inside, path_el, d_attr

def mix_white(hex_color, amount):
    c = [int(hex_color[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(v + (255 - v) * amount):02X}' for v in c)

def darken(hex_color, amount):
    return '#' + ''.join(f'{round(int(hex_color[i:i + 2], 16) * (1 - amount)):02X}' for i in (1, 3, 5))

def soft(it):
    """Same softened colours in both views (white and unfilled paths stay as they are)."""
    f = it['fill']
    return f if f in ('none', '#FFFFFF') else mix_white(f, 0.25)

def centre(pg):
    return sum(p[0] for p in pg) / len(pg), sum(p[1] for p in pg) / len(pg)

def mask(mid, H, white, black=''):
    return (f'<defs><mask id="{mid}" maskUnits="userSpaceOnUse" x="-50" y="-50" width="1100" height="{H + 100}">'
            f'{white}{black}</mask></defs>')

# ---------- Outside view: lateral brain (left half of slide 5) ----------
# The cortex is one drawing; lobes are cut out of it with these polygons, which follow the
# visible sulci (central sulcus, lateral fissure) and the usual line to the occipital lobe.
# They are approximate, textbook-level boundaries.
C = [(536, -60), (536, 32), (514, 182), (498, 373), (492, 426)]  # central sulcus
F = [(268, 575), (300, 536), (409, 468)]                        # lateral fissure, front part
F_BACK = [(545, 400), (636, 359), (736, 345)]                   # lateral fissure, back part
P = [(855, -60), (845, 205), (832, 420), (818, 636), (818, 1010)]  # towards the occipital lobe
LOBES = {
    'frontal': [(-60, -60)] + C + [(409, 468), (300, 536), (268, 575), (230, 700), (-60, 700)],
    'parietal': C + F_BACK + [P[2], P[1], P[0]],
    'occipital': [P[0], (1060, -60), (1060, 1010), P[4], P[3], P[2], P[1]],
    'temporal': F + [C[-1]] + F_BACK + [P[2], P[3], P[4], (230, 1010), (230, 700)],
}

LOBE_TINT = {'frontal': '#B9AEF5', 'parietal': '#9EC4F2', 'occipital': '#F0A9C3', 'temporal': '#9FDDBF'}
CEREBELLUM = {'#A87580', '#BB939B'}
BRAINSTEM = {'#ECD6D8', '#DAB0B6'}
OUT_REGIONS = {  # name, label x, label y
    'brainstem': ('Brainstem', 590, 880), 'cerebellum': ('Cerebellum', 765, 790),
    'frontal': ('Frontal lobe', 240, 330), 'parietal': ('Parietal lobe', 680, 210),
    'occipital': ('Occipital lobe', 925, 440), 'temporal': ('Temporal lobe', 570, 570),
}

def outside_view(items, H):
    bases = {'cerebellum': [poly(it) for it in items if it['fill'] in CEREBELLUM],
             'brainstem': [poly(it) for it in items if it['fill'] in BRAINSTEM]}
    silhouette = next(it for it in items if it['fill'] == '#EDECF1')
    groups = {r: [] for r in OUT_REGIONS}
    for it in items:
        pg = poly(it)
        part = 'cerebellum' if it['fill'] in CEREBELLUM else 'brainstem' if it['fill'] in BRAINSTEM else None
        if part is None and it is not silhouette:
            c = centre(pg)
            part = next((k for k in ('cerebellum', 'brainstem') if any(inside(c, b) for b in bases[k])), None)
        if part:
            groups[part].append(it)
            continue
        # cortex paths go to every lobe they reach; the lobe mask cuts them at the boundary
        for lobe, polygon in LOBES.items():
            if any(inside(p, polygon) for p in pg[::2]):
                groups[lobe].append(it)

    cortex_d = d_attr(silhouette)
    outline = {'cerebellum': ' '.join(d_attr(it) for it in items if it['fill'] in CEREBELLUM),
               'brainstem': ' '.join(d_attr(it) for it in items if it['fill'] in BRAINSTEM)}
    layers = []
    for rid, (name, lx, ly) in OUT_REGIONS.items():
        mid = f'mask-{rid}'
        paths = ''.join(path_el(it, soft(it), cls='shape' if it is silhouette or it['fill'] in CEREBELLUM | BRAINSTEM else None)
                        for it in groups[rid])
        if rid in LOBES:
            pts = ' '.join(f'{x},{y}' for x, y in LOBES[rid])
            tint = LOBE_TINT[rid]
            svg = (mask(mid, H, f'<polygon points="{pts}" fill="white" stroke="white" stroke-width="2"/>') + f'<g mask="url(#{mid})">{paths}'
                   f'<path class="tint" d="{cortex_d}" fill="{tint}" opacity="0.45" style="mix-blend-mode:multiply"/></g>')
            colours = {'c1': mix_white(tint, 0.35), 'c2': tint, 'side': darken(mix_white(tint, 0.3), 0.18)}
            own = cortex_d
        else:
            # cerebellum and brainstem sit partly behind the cortex: hide what is covered
            black = f'<path d="{cortex_d}" fill="black"/>'
            if rid == 'brainstem': black += f'<path d="{outline["cerebellum"]}" fill="black"/>'
            svg = mask(mid, H, f'<path d="{outline[rid]}" fill="white" stroke="white" stroke-width="4"/>', black) + f'<g mask="url(#{mid})">{paths}</g>'
            main = '#A87580' if rid == 'cerebellum' else '#ECD6D8'
            colours = {'c1': mix_white(main, 0.4), 'c2': main, 'side': darken(main, 0.2)}
            own = outline[rid]
        layers.append({'id': rid, 'svg': svg, 'clickable': True, 'name': name, 'lx': lx, 'ly': ly,
                       'mask': mid, 'outline': own, **colours})
    return {'width': 1000, 'height': H, 'layers': layers}

# ---------- Inside view: midline cut (slide 6, mirrored to face left) ----------
IN_COLOURS = {
    'cortex': ['#EDECF1', '#D7D4DF'],
    'cerebellum': ['#E2BAB1', '#985A69', '#B1838C', '#FAF4F2'],
    'brainstem': ['#ECD6D8', '#DAB0B6', '#FBCD8D'],
    'callosum': ['#F3A494', '#FBDAD0', '#E3836D', '#ECAFAD'],
    'detail': ['#FDE4D2', '#FAD0B4', '#F5AB7B', '#E6CF57', '#C3B800', '#F7EFCC', '#DCA95F', '#FFF5DA',
               '#70481F', '#966C40', '#867C98', '#AFA9BD', '#FFF4E5'],
    'thalamus': ['#DF797D', '#CF2049', '#F8DFDC'],
    'hypothalamus': ['#B1CDC7', '#C5D9BC', '#389949', '#6DAA69', '#FFD54A', '#F9B500'],
}
IN_MAP = {c: r for r, cs in IN_COLOURS.items() for c in cs}
IN_BASE = {'cortex': {'#EDECF1'}, 'cerebellum': {'#E2BAB1', '#985A69'}, 'brainstem': {'#ECD6D8'},
           'callosum': {'#F3A494'}, 'thalamus': {'#DF797D'}, 'hypothalamus': {'#B1CDC7', '#389949', '#FFD54A'}}
IN_MAIN = {'cortex': '#EDECF1', 'cerebellum': '#E2BAB1', 'brainstem': '#ECD6D8',
           'callosum': '#F3A494', 'thalamus': '#DF797D', 'hypothalamus': '#B1CDC7'}
IN_REGIONS = {  # name, panel category, label x, label y (None = not clickable)
    'cortex': ('Cerebral cortex', 'Cerebrum', 500, 90), 'cerebellum': ('Cerebellum', 'Brainstem and cerebellum', 705, 700),
    'brainstem': ('Brainstem', 'Brainstem and cerebellum', 515, 700), 'callosum': ('Corpus callosum', 'Cerebrum', 520, 330),
    'detail': None, 'thalamus': ('Thalamus', 'Diencephalon', 500, 435),
    'hypothalamus': ('Hypothalamus and pituitary', 'Diencephalon', 420, 525),
}

def inside_view(items, H):
    order = list(IN_REGIONS)
    bases = {r: [poly(it) for it in items if it['fill'] in IN_BASE.get(r, ())] for r in order}
    paths = {r: [] for r in order}
    outlines = {r: [] for r in order}
    for it in items:
        region = IN_MAP.get(it['fill'])
        if region is None:
            c = centre(poly(it))
            # smallest structures are tested first, so a highlight lands on the part it sits on
            region = next((r for r in reversed(order) if any(inside(c, b) for b in bases[r])), order[0])
        is_base = it['fill'] in IN_BASE.get(region, ())
        if is_base: outlines[region].append(d_attr(it))
        paths[region].append(path_el(it, soft(it), cls='shape' if is_base else None))
    layers = []
    for n, rid in enumerate(order):
        info = IN_REGIONS[rid]
        layer = {'id': rid, 'svg': ''.join(paths[rid]), 'clickable': info is not None}
        if info:
            # Clip the part to what is visible: its own outline minus the parts drawn above it
            own = ' '.join(outlines[rid])
            above = ''.join(f'<path d="{" ".join(outlines[r])}" fill="black"/>' for r in order[n + 1:] if IN_REGIONS[r] and outlines[r])
            mid = f'in-mask-{rid}'
            layer['svg'] = mask(mid, H, f'<path d="{own}" fill="white" stroke="white" stroke-width="4"/>', above) + f'<g mask="url(#{mid})">{layer["svg"]}</g>'
            main = IN_MAIN[rid]
            layer.update({'name': info[0], 'group': info[1], 'lx': info[2], 'ly': info[3], 'mask': mid, 'outline': own,
                          'c1': mix_white(main, 0.5), 'c2': main, 'side': darken(main, 0.18)})
        layers.append(layer)
    return {'width': 1000, 'height': H, 'layers': layers}

slide5, slide6, output = sys.argv[1:4]
data = {'outside': outside_view(*load(slide5, half='left')), 'inside': inside_view(*load(slide6, mirror=True))}
json.dump(data, open(output, 'w'))
for view in data.values():
    print(view['height'], [(l['id'], l['svg'].count('<path')) for l in view['layers']])
