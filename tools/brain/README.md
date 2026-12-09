# Brain illustration data

`src/data/brain.json` holds the two brain views used by the brain map, split into hover layers.

## Source and license

Illustrations from **Servier Medical Art** (https://smart.servier.com), licensed under
**CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/). Changes made: converted to SVG,
split into regions, lightened and tinted. The site must show a credit line.

- Outside view: slide 5 "Brain (3)", left drawing (lateral view) of `SMART-Nervous-system.pptx`.
  Lobe boundaries are approximate polygons drawn along the visible sulci (see `LOBES` in the script).
- Inside view: slide 5, right drawing (midline cut) of the same brain. Both views are loaded
  together so they share the same scale and position.

Download: https://smart.servier.com/wp-content/uploads/2016/10/SMART-Nervous-system.pptx

## Rebuild the data

```bash
unzip SMART-Nervous-system.pptx -d pptx
python3 pptx2svg.py pptx/ppt/slides/slide5.xml slide5.svg
python3 make_brain_data.py slide5.svg ../../src/data/brain.json
```

Colours, region names and label positions are set at the top of `make_brain_data.py`.
