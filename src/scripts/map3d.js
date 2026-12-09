// Shared helpers for the map prototypes: drift, 3D tilt and link highlighting.

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Pointer position over the map, shared by the helpers below (null when outside)
const pointers = new WeakMap();
function trackPointer(map) {
  if (pointers.has(map)) return pointers.get(map);
  const p = { x: 0, y: 0, inside: false };
  map.addEventListener('pointermove', (e) => {
    const r = map.getBoundingClientRect();
    p.x = e.clientX - r.left;
    p.y = e.clientY - r.top;
    p.inside = true;
  });
  map.addEventListener('pointerleave', () => (p.inside = false));
  pointers.set(map, p);
  return p;
}

// Move the orbs gently around their base position and redraw the lines.
// Orbs near the pointer are pulled towards it a little (magnet effect).
// Orbs need data-id, data-x, data-y (in % of the map). Optional data-px, data-py
// are used on portrait screens; without them x and y are swapped.
// fixedPoints() returns { id: [x, y] } for line ends that don't move (e.g. brain regions).
export function animate(map, orbs, lines, fixedPoints = () => ({})) {
  const pointer = trackPointer(map);
  const pull = orbs.map(() => ({ x: 0, y: 0 }));
  let w, h, portrait, fixed;
  const measure = () => {
    w = map.clientWidth;
    h = map.clientHeight;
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
        // Magnet: within reach, move towards the pointer (smoothed)
        const cx = (x / 100) * w;
        const cy = (y / 100) * h;
        const reach = orb.offsetWidth * 1.6;
        const dist = Math.hypot(pointer.x - cx, pointer.y - cy);
        const k = pointer.inside && dist < reach && !orb.inert ? (1 - dist / reach) * 0.4 : 0;
        pull[i].x += ((pointer.x - cx) * k - pull[i].x) * 0.12;
        pull[i].y += ((pointer.y - cy) * k - pull[i].y) * 0.12;
        x += (pull[i].x / w) * 100;
        y += (pull[i].y / h) * 100;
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

// Turn the whole scene towards the pointer (up to maxX / maxY degrees).
// Without a pointer it sways slowly, so it never stands completely still.
export function tiltScene(map, scene, maxX = 6, maxY = 8) {
  if (reduceMotion) return;
  const pointer = trackPointer(map);
  const now = { x: 0, y: 0 };
  function frame(t) {
    let x, y;
    if (pointer.inside) {
      x = -(pointer.y / map.clientHeight - 0.5) * 2 * maxX;
      y = (pointer.x / map.clientWidth - 0.5) * 2 * maxY;
    } else {
      x = Math.sin(t / 4100) * maxX * 0.35;
      y = Math.sin(t / 3000) * maxY * 0.45;
    }
    now.x += (x - now.x) * 0.05;
    now.y += (y - now.y) * 0.05;
    scene.style.transform = `rotateX(${now.x}deg) rotateY(${now.y}deg)`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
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

// The pointer is the light source for the orbs: the bright spot turns towards it
// and the shadow falls away from it, so the orbs read as lit spheres.
export function lightOrbs(map, orbs) {
  if (reduceMotion) return;
  map.addEventListener('pointermove', (e) => {
    for (const orb of orbs) {
      const r = orb.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, len / r.width); // light sits closer to the centre when the pointer is on the orb
      const ux = (dx / len) * reach;
      const uy = (dy / len) * reach;
      orb.style.setProperty('--gx', `${50 + ux * 28}%`);
      orb.style.setProperty('--gy', `${50 + uy * 28}%`);
      orb.style.setProperty('--sx', `${-ux * 18}px`);
      orb.style.setProperty('--sy', `${16 - uy * 14}px`);
    }
  });
  map.addEventListener('pointerleave', () => {
    for (const orb of orbs) for (const p of ['--gx', '--gy', '--sx', '--sy']) orb.style.removeProperty(p);
  });
}

// On hover or keyboard focus: highlight a node, the nodes linked to it and their lines.
// nodes is a Map of id -> element, lines have data-a and data-b with node ids.
// onChange(id or null) is called when the highlighted node changes.
export function linkHighlight(map, nodes, lines, onChange = () => {}) {
  const activate = (id) => {
    map.classList.add('has-active');
    nodes.get(id).classList.add('active');
    for (const line of lines) {
      const { a, b } = line.dataset;
      const on = a === id || b === id;
      line.classList.toggle('active', on);
      if (on) nodes.get(a === id ? b : a)?.classList.add('linked');
    }
    onChange(id);
  };
  const clear = () => {
    map.classList.remove('has-active');
    for (const el of nodes.values()) el.classList.remove('active', 'linked');
    for (const line of lines) line.classList.remove('active');
    onChange(null);
  };
  for (const [id, el] of nodes) {
    el.addEventListener('pointerenter', () => activate(id));
    el.addEventListener('focus', () => activate(id));
    el.addEventListener('pointerleave', clear);
    el.addEventListener('blur', clear);
  }
}
