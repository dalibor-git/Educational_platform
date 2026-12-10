// Shared helpers for the map prototypes: drift, 3D tilt and link highlighting.

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Phones, tablets and small windows get a flat, still map: 3D layers and constant animation
// made it very slow there (same media query as the "flat map" CSS in src/pages/index.astro).
export const FLAT_QUERY = '(hover: none), (max-width: 700px)';
export const flatMap = matchMedia(FLAT_QUERY).matches;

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
// The orbs also shift a little against the pointer (depth effect), on their own,
// independent of the brain. Orbs need data-id, data-x, data-y (in % of the map).
// Optional data-px, data-py are used on portrait screens; without them x and y are swapped.
// otherPoints() returns { id: [x, y] } for the other line ends (e.g. brain regions), read every frame.
export function animate(map, orbs, lines, otherPoints = () => ({}), still = false) {
  const moving = !reduceMotion && !still;
  const pointer = trackPointer(map);
  const shift = { x: 0, y: 0 };
  let w, h, portrait;
  const measure = () => {
    w = map.clientWidth;
    h = map.clientHeight;
    portrait = w < h;
    // Size units for the CSS: --u = 1% of the shorter side, --mw / --mh = 1% of width / height
    map.style.setProperty('--u', `${Math.min(w, h) / 100}px`);
    map.style.setProperty('--mw', `${w / 100}px`);
    map.style.setProperty('--mh', `${h / 100}px`);
    map.classList.toggle('portrait', portrait);
  };

  function frame(t) {
    // depth shift: up to 14px against the pointer, smoothed
    const tx = pointer.inside ? -(pointer.x / w - 0.5) * 28 : 0;
    const ty = pointer.inside ? -(pointer.y / h - 0.5) * 28 : 0;
    shift.x += (tx - shift.x) * 0.04;
    shift.y += (ty - shift.y) * 0.04;
    const points = otherPoints();
    orbs.forEach((orb, i) => {
      const d = orb.dataset;
      let [x, y] = portrait ? [+(d.px ?? d.y), +(d.py ?? d.x)] : [+d.x, +d.y];
      if (moving) {
        const depth = 0.6 + (i % 3) * 0.2; // orbs at slightly different depths
        x += Math.sin(t / 6000 + i * 1.7) * 0.6 + ((shift.x * depth) / w) * 100;
        y += Math.cos(t / 7500 + i * 2.3) * 0.6 + ((shift.y * depth) / h) * 100;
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
    if (moving) requestAnimationFrame(frame);
  }

  measure();
  new ResizeObserver(() => {
    measure();
    if (!moving) frame(0);
  }).observe(map);
  requestAnimationFrame(frame);
  return { redraw: () => frame(performance.now()) };
}

// Turn an element (e.g. the brain) towards the pointer (up to maxX / maxY degrees).
// Without a pointer it sways slowly, so it never stands completely still.
// Returns the current angles { x, y } in degrees (updated every frame).
export function tiltScene(map, el, maxX = 6, maxY = 8) {
  const now = { x: 0, y: 0 };
  if (reduceMotion) return now;
  const pointer = trackPointer(map);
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
    el.style.transform = `rotateX(${now.x}deg) rotateY(${now.y}deg)`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return now;
}

// Tilt one element towards the pointer while hovered.
// Sets --rx, --ry (rotation) and --gx, --gy (light spot) on target, measured against box.
// el receives the pointer events (e.g. a flat hit area), target is what moves.
export function tiltOnHover(el, box = el, strength = 30, target = el) {
  if (reduceMotion) return;
  el.addEventListener('pointermove', (e) => {
    const r = box.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    target.style.setProperty('--rx', `${-y * strength}deg`);
    target.style.setProperty('--ry', `${x * strength}deg`);
  });
  el.addEventListener('pointerleave', () => {
    for (const p of ['--rx', '--ry']) target.style.removeProperty(p);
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
// nodes is a Map of id -> element that receives the events, lines have data-a and data-b with node ids.
// visuals (optional) is a Map of id -> element that gets the classes, if that is a different element.
// onChange(id or null) is called when the highlighted node changes.
// Only a mouse or pen hovers; touch uses the returned activate / clear (tap to select).
// Returns { activate(id), clear() }.
export function linkHighlight(map, nodes, lines, onChange = () => {}, visuals = nodes) {
  const activate = (id) => {
    map.classList.add('has-active');
    visuals.get(id).classList.add('active');
    for (const line of lines) {
      const { a, b } = line.dataset;
      const on = a === id || b === id;
      line.classList.toggle('active', on);
      if (on) visuals.get(a === id ? b : a)?.classList.add('linked');
    }
    onChange(id);
  };
  const clear = () => {
    map.classList.remove('has-active');
    for (const el of visuals.values()) el.classList.remove('active', 'linked');
    for (const line of lines) line.classList.remove('active');
    onChange(null);
  };
  const hovers = (e) => e.pointerType !== 'touch';
  for (const [id, el] of nodes) {
    el.addEventListener('pointerenter', (e) => hovers(e) && activate(id));
    el.addEventListener('focus', () => activate(id));
    el.addEventListener('pointerleave', (e) => hovers(e) && clear());
    el.addEventListener('blur', clear);
  }
  return { activate, clear };
}
