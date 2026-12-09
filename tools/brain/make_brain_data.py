# Build src/data/brain.json (outside and inside brain views split into hover layers).
# Usage: python3 make_brain_data.py <slide10.svg> <slide6.svg> <output.json>
# The slide SVGs come from pptx2svg.py, see README.md.
import json, sys
from brainlib import load, poly, inside, path_el, d_attr

def mix_white(hex_color, amount):
    c = [int(hex_color[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(v + (255 - v) * amount):02X}' for v in c)

def split(items, colour_map, base_colours, order, recolour, big_to_back=False):
    """Assign each path to a layer: by colour, otherwise by which base shape contains its centre."""
    bases = {r: [poly(it) for it in items if it['fill'] in base_colours.get(r, ())] for r in order}
    layers = {r: [] for r in order}
    outlines = {r: [] for r in order}
    for it in items:
        region = colour_map.get(it['fill'])
        pg = poly(it)
        if big_to_back and max(p[0] for p in pg) - min(p[0] for p in pg) > 600:
            region = 'back'
        if region is None:
            cx = sum(p[0] for p in pg) / len(pg); cy = sum(p[1] for p in pg) / len(pg)
            # smallest structures are tested first, so a highlight lands on the part it sits on
            region = next((r for r in reversed(order) if any(inside((cx, cy), b) for b in bases[r])), order[0])
        fill, stroke = recolour(region, it)
        cls = 'shape' if it['fill'] in base_colours.get(region, ()) else None
        if cls: outlines[region].append(d_attr(it))
        layers[region].append(path_el(it, fill, stroke, cls))
    return layers, outlines

# Outside view (lateral): one colour family per lobe, recoloured to temporary pastels
OUT_FAMILY = {'#A0D880': 'frontal', '#CBEFB4': 'frontal', '#6666FF': 'parietal', '#A7A7F9': 'parietal',
              '#A027A0': 'occipital', '#BC5ABF': 'occipital', '#FFB000': 'temporal', '#F7CD79': 'temporal',
              '#E2CFD6': 'cerebellum', '#BFA5AF': 'cerebellum', '#F2E9ED': 'cerebellum',
              '#F99BBB': 'brainstem', '#F7CBDC': 'brainstem'}
OUT_BASE = {'frontal': {'#A0D880'}, 'parietal': {'#6666FF'}, 'occipital': {'#A027A0'},
            'temporal': {'#FFB000'}, 'cerebellum': {'#E2CFD6'}, 'brainstem': {'#F99BBB'}}
OUT_LIGHT = {'#CBEFB4', '#A7A7F9', '#BC5ABF', '#F7CD79', '#F2E9ED', '#F7CBDC'}
OUT_PALETTE = {  # base, light, shadow, dark
    'frontal': ('#CFC7FA', '#E8E3FE', '#B3A8EE', '#7E72BE'),
    'parietal': ('#BCD7F6', '#DDEBFB', '#9DBFE8', '#6E8FB8'),
    'occipital': ('#F4C6D7', '#FBE3EC', '#E6A9BF', '#B07890'),
    'temporal': ('#BFE8D5', '#E0F5EB', '#9DD6BC', '#6FA88E'),
    'cerebellum': ('#FBDCC8', '#FDEEE4', '#EBC0A4', '#B98A6E'),
    'brainstem': ('#F3E2B3', '#FAF1D6', '#E2CB8E', '#B39A5E'),
}

def out_recolour(region, it):
    if region == 'back':
        return ('#5d5975' if it['fill'] == '#333333' else it['fill']), '#5d5975'
    base, light, shadow, dark = OUT_PALETTE[region]
    f = it['fill']
    fill = base if f in OUT_BASE[region] else light if f in OUT_LIGHT else shadow if f == '#BFA5AF' else dark if f == '#333333' else f
    return fill, dark

# Inside view (midline cut): colours mapped to structures, small parts stay in 'detail'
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

def darken(hex_color, amount):
    return '#' + ''.join(f'{round(int(hex_color[i:i + 2], 16) * (1 - amount)):02X}' for i in (1, 3, 5))

# Colours per region: c1 / c2 (light and deeper tone, used to tint bubbles), side (3D edge)
OUT_COLOURS = {r: {'c1': p[0], 'c2': p[2], 'side': darken(p[2], 0.12)} for r, p in OUT_PALETTE.items()}
IN_MAIN = {'cortex': '#EDECF1', 'cerebellum': '#E2BAB1', 'brainstem': '#ECD6D8',
           'callosum': '#F3A494', 'thalamus': '#DF797D', 'hypothalamus': '#B1CDC7'}
IN_COLOURS_UI = {r: {'c1': mix_white(c, 0.5), 'c2': mix_white(c, 0.2), 'side': darken(mix_white(c, 0.3), 0.15)}
                 for r, c in IN_MAIN.items()}

def in_recolour(region, it):
    f = it['fill']
    return (f if f in ('none', '#FFFFFF') else mix_white(f, 0.3)), None

# Region names, label positions (in viewBox units) and whether they are clickable
OUT_REGIONS = {
    'back': None,
    'brainstem': ('Brainstem', 585, 665), 'cerebellum': ('Cerebellum', 755, 575),
    'frontal': ('Frontal lobe', 190, 300), 'parietal': ('Parietal lobe', 560, 180),
    'temporal': ('Temporal lobe', 470, 500), 'occipital': ('Occipital lobe', 860, 360),
}
IN_REGIONS = {
    'cortex': ('Cerebral cortex', 'Cerebrum', 500, 90), 'cerebellum': ('Cerebellum', 'Brainstem and cerebellum', 705, 700),
    'brainstem': ('Brainstem', 'Brainstem and cerebellum', 515, 700), 'callosum': ('Corpus callosum', 'Cerebrum', 520, 330),
    'detail': None, 'thalamus': ('Thalamus', 'Diencephalon', 500, 435),
    'hypothalamus': ('Hypothalamus and pituitary', 'Diencephalon', 420, 525),
}

def build(H, split_result, regions, colours, with_group, prefix):
    layers, outlines = split_result
    order = list(layers)
    out = []
    for n, (rid, paths) in enumerate(layers.items()):
        info = regions[rid]
        layer = {'id': rid, 'svg': ''.join(paths), 'clickable': info is not None}
        if info:
            # Clip the part to what is visible: its own outline minus the parts drawn above it,
            # so a lifted part doesn't show edges that were hidden underneath
            own = ' '.join(outlines[rid])
            above = ''.join(f'<path d="{" ".join(outlines[r])}" fill="black"/>' for r in order[n + 1:] if regions[r] and outlines[r])
            mid = f'{prefix}mask-{rid}'
            layer['svg'] = (f'<defs><mask id="{mid}" maskUnits="userSpaceOnUse" x="-50" y="-50" width="1100" height="{H + 100}">'
                            f'<path d="{own}" fill="white" stroke="white" stroke-width="4"/>{above}</mask></defs>'
                            f'<g mask="url(#{mid})">{layer["svg"]}</g>')
            layer['mask'] = mid
            layer['name'] = info[0]
            layer['outline'] = own
            layer.update(colours[rid])
            if with_group: layer['group'], layer['lx'], layer['ly'] = info[1], info[2], info[3]
            else: layer['lx'], layer['ly'] = info[1], info[2]
        out.append(layer)
    return {'width': 1000, 'height': H, 'layers': out}

slide10, slide6, output = sys.argv[1:4]
items, H = load(slide10)
outside = split(items, OUT_FAMILY, OUT_BASE, list(OUT_REGIONS), out_recolour, big_to_back=True)
items6, H6 = load(slide6, mirror=True)  # mirrored so both views face left
inside_layers = split(items6, IN_MAP, IN_BASE, list(IN_REGIONS), in_recolour)
data = {'outside': build(H, outside, OUT_REGIONS, OUT_COLOURS, False, ''), 'inside': build(H6, inside_layers, IN_REGIONS, IN_COLOURS_UI, True, 'in-')}
json.dump(data, open(output, 'w'))
for view in data.values():
    print(view['height'], [(l['id'], l['svg'].count('<path')) for l in view['layers']])
