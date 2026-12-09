# Brain illustration data

`src/data/brain.json` holds the two brain views used by the brain map, split into hover layers.

## Source and license

Illustrations from **Servier Medical Art** (https://smart.servier.com), licensed under
**CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/). Changes made: converted to SVG,
split into regions, mirrored (inside view) and recoloured. The site must show a credit line.

- Outside view: slide 10 "Brain (8)" of `SMART-Nervous-system.pptx`
- Inside view: slide 6 "Brain (4)" of the same file

Download: https://smart.servier.com/wp-content/uploads/2016/10/SMART-Nervous-system.pptx

## Rebuild the data

```bash
unzip SMART-Nervous-system.pptx -d pptx
python3 pptx2svg.py pptx/ppt/slides/slide10.xml slide10.svg
python3 pptx2svg.py pptx/ppt/slides/slide6.xml slide6.svg
python3 make_brain_data.py slide10.svg slide6.svg ../../src/data/brain.json
```

Colours, region names and label positions are set at the top of `make_brain_data.py`.
