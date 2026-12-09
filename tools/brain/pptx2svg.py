# Convert one PPTX slide's vector shapes (custGeom, solid fills) to SVG. Skips text.
import sys, xml.etree.ElementTree as ET
NS = {'a': 'http://schemas.openxmlformats.org/drawingml/2006/main', 'p': 'http://schemas.openxmlformats.org/presentationml/2006/main'}
A = '{%s}' % NS['a']; P = '{%s}' % NS['p']
src, out = sys.argv[1], sys.argv[2]
root = ET.parse(src).getroot()
tree = root.find('p:cSld/p:spTree', NS)
idx = [0]

def color(fill_parent):
    sf = fill_parent.find('a:solidFill', NS)
    if fill_parent.find('a:noFill', NS) is not None or sf is None: return None, 1
    c = sf.find('a:srgbClr', NS)
    if c is None: c = sf.find('a:schemeClr', NS); return ('#000000' if c is None else '#888888'), 1
    al = c.find('a:alpha', NS)
    return '#' + c.get('val'), (int(al.get('val')) / 100000 if al is not None else 1)

def shape(sp, parts, scale=1):
    if sp.find('p:txBody', NS) is not None and ''.join(t.text or '' for t in sp.iter(A + 't')).strip(): return
    spPr = sp.find('p:spPr', NS); geom = spPr.find('a:custGeom', NS); xf = spPr.find('a:xfrm', NS)
    if geom is None or xf is None: return
    ox, oy = int(xf.find('a:off', NS).get('x')), int(xf.find('a:off', NS).get('y'))
    cx, cy = int(xf.find('a:ext', NS).get('cx')), int(xf.find('a:ext', NS).get('cy'))
    d = []
    for path in geom.find('a:pathLst', NS):
        w = int(path.get('w', cx) or 1) or 1; h = int(path.get('h', cy) or 1) or 1
        sx, sy = cx / w, cy / h
        pt = lambda e: f"{ox + int(e.get('x')) * sx:.0f} {oy + int(e.get('y')) * sy:.0f}"
        for cmd in path:
            tag = cmd.tag[len(A):]; pts = cmd.findall('a:pt', NS)
            if tag == 'moveTo': d.append('M' + pt(pts[0]))
            elif tag == 'lnTo': d.append('L' + pt(pts[0]))
            elif tag == 'cubicBezTo': d.append('C' + ' '.join(pt(p) for p in pts))
            elif tag == 'quadBezTo': d.append('Q' + ' '.join(pt(p) for p in pts))
            elif tag == 'close': d.append('Z')
    fill, fa = color(spPr)
    ln = spPr.find('a:ln', NS); stroke, sa, sw = None, 1, 0
    if ln is not None:
        stroke, sa = color(ln); sw = int(ln.get('w', 12700)) / scale
    attrs = f'id="s{idx[0]}" d="{" ".join(d)}" fill="{fill or "none"}"'
    if fill and fa < 1: attrs += f' fill-opacity="{fa:.2f}"'
    if stroke: attrs += f' stroke="{stroke}" stroke-width="{sw:.2f}" stroke-linejoin="round"' + (f' stroke-opacity="{sa:.2f}"' if sa < 1 else '')
    idx[0] += 1
    parts.append(f'<path {attrs}/>')

def group(g, parts, scale=1):
    for el in g:
        if el.tag == P + 'sp': shape(el, parts, scale)
        elif el.tag == P + 'grpSp':
            xf = el.find('p:grpSpPr/a:xfrm', NS)
            off, ext = xf.find('a:off', NS), xf.find('a:ext', NS)
            choff, chext = xf.find('a:chOff', NS), xf.find('a:chExt', NS)
            sx = int(ext.get('cx')) / max(int(chext.get('cx')), 1); sy = int(ext.get('cy')) / max(int(chext.get('cy')), 1)
            ty = int(off.get('y')) - int(choff.get('y')) * sy
            if xf.get('flipH') == '1':
                tx = int(off.get('x')) + int(ext.get('cx')) + int(choff.get('x')) * sx; mx = -sx
            else:
                tx = int(off.get('x')) - int(choff.get('x')) * sx; mx = sx
            parts.append(f'<g transform="matrix({mx:.6f} 0 0 {sy:.6f} {tx:.0f} {ty:.0f})">'); group(el, parts, scale * sx); parts.append('</g>')

parts = []; group(tree, parts)
open(out, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12192000 6858000">' + '\n'.join(parts) + '</svg>')
print('paths:', idx[0])
