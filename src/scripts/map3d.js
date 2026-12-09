// Shared helpers for the map prototypes: drift, 3D tilt and link highlighting.

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Move the orbs gently around their base position and redraw the lines.
// Orbs need data-id, data-x, data-y (in % of the map). Optional data-px, data-py
// are used on portrait screens; without them x and y are swapped.
// fixedPoints() returns { id: [x, y] } for line ends that don't move (e.g. brain regions).
export function animate(map, orbs, lines, fixedPoints = () => ({})) {
  let portrait, fixed;
  const measure = () => {
    const w = map.clientWidth;
    const h = map.clientHeight;
    portrait = w < h;
    // Size units for the CSS: --u = 1% of the shorter side, --mw / --mh = 1% of width / height
    map.style.setProperty('--u', `${Math.min(w, h) / 100}px`);
    map.style.setProperty('--mw', `${w / 100}px`);
    map.style.setProperty('--mh', `${h / 100}px`);
    map.classList.toggle('portrait', portrait);
    fixed = fixedPoints();
  };

  function frame(t) {
    const points = { ...fixed };
    orbs.forEach((orb, i) => {
      const d = orb.dataset;
      let [x, y] = portrait ? [+(d.px ?? d.y), +(d.py ?? d.x)] : [+d.x, +d.y];
      if (!reduceMotion) {
        x += Math.sin(t / 4000 + i * 1.7) * 1.4;
        y += Math.cos(t / 5200 + i * 2.3) * 1.4;
      }
      orb.style.left = `${x}%`;
      orb.style.top = `${y}%`;
      points[d.id] = [x, y];
    });
    for (const line of lines) {
      const a = points[line.dataset.a];
      const b = points[line.dataset.b];
      if (!a || !b) continue;
      line.setAttribute('x1', a[0]);
      line.setAttribute('y1', a[1]);
      line.setAttribute('x2', b[0]);
      line.setAttribute('y2', b[1]);
    }
    if (!reduceMotion) requestAnimationFrame(frame);
  }

  measure();
  new ResizeObserver(() => {
    measure();
    if (reduceMotion) frame(0);
  }).observe(map);
  requestAnimationFrame(frame);
}

// Tilt the whole scene slightly towards the pointer.
export function tiltScene(map, scene) {
  if (reduceMotion) return;
  map.addEventListener('pointermove', (e) => {
    const r = map.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    scene.style.transform = `rotateX(${-y * 6}deg) rotateY(${x * 8}deg)`;
  });
  map.addEventListener('pointerleave', () => (scene.style.transform = ''));
}

// Tilt one element towards the pointer while hovered.
// Sets --rx, --ry (rotation) and --gx, --gy (light spot) measured against box.
export function tiltOnHover(el, box = el, strength = 30) {
  if (reduceMotion) return;
  el.addEventListener('pointermove', (e) => {
    const r = box.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--rx', `${-y * strength}deg`);
    el.style.setProperty('--ry', `${x * strength}deg`);
    el.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
    el.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
  });
  el.addEventListener('pointerleave', () => {
    for (const p of ['--rx', '--ry', '--gx', '--gy']) el.style.removeProperty(p);
  });
}

// On hover or keyboard focus: highlight a node, the nodes linked to it and their lines.
// nodes is a Map of id -> element, lines have data-a and data-b with node ids.
export function linkHighlight(map, nodes, lines) {
  const activate = (id) => {
    map.classList.add('has-active');
    nodes.get(id).classList.add('active');
    for (const line of lines) {
      const { a, b } = line.dataset;
      const on = a === id || b === id;
      line.classList.toggle('active', on);
      if (on) nodes.get(a === id ? b : a)?.classList.add('linked');
    }
  };
  const clear = () => {
    map.classList.remove('has-active');
    for (const el of nodes.values()) el.classList.remove('active', 'linked');
    for (const line of lines) line.classList.remove('active');
  };
  for (const [id, el] of nodes) {
    el.addEventListener('pointerenter', () => activate(id));
    el.addEventListener('focus', () => activate(id));
    el.addEventListener('pointerleave', clear);
    el.addEventListener('blur', clear);
  }
}
