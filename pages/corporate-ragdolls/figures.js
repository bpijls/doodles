/* Live figures for the guide and its wiki pages: a canvas with its own scale and, if needed, its own
   physics world. Needs planck.min.js and ragdolls.js. */
const $ = id => document.getElementById(id), figs = [], NAVY = C.navy;

const eye = new IntersectionObserver(es => es.forEach(e => { const f = figs.find(q => q.c === e.target); if (f) f.seen = e.isIntersecting; }), { rootMargin: '100px' });

/* ───────── a figure: a canvas with its own drawing scale and, if needed, its own physics world ───────── */
function figure(id, H, o) {
  const c = $(id).querySelector('canvas'), f = { c, H, W: 800, S: 1, x: c.getContext('2d'), seen: false, things: [], posing: !!o.posing, held: new Map(), ...o };
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (!w || (f.cw === w && f.ch === h)) return; f.cw = w; f.ch = h; c.width = w * d; c.height = h * d; f.S = h / H; f.W = w / f.S; use(f); f.sized?.(); done(f); };
  if (o.physics) { use(f); f.world = world = newWorld(); if (f.posing) world.setGravity(new planck.Vec2(0, 0)); done(f); }
  figs.push(f); eye.observe(c); f.watch = new ResizeObserver(size); f.watch.observe(c); size();
  const at = e => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) / f.S, y: (e.clientY - r.top) / f.S - (o.physics ? H : 0) }; };
  const grab = f.grab && ((p, slop) => { use(f); const q = f.grab(p, slop); done(f); return q; });
  if (grab) {
    // Scrolling keeps working on a phone unless the finger lands on something that can be dragged.
    c.addEventListener('touchstart', e => { if (grab(at(e.changedTouches[0]), 26 / f.S)) e.preventDefault(); }, { passive: false });
    c.addEventListener('pointerdown', e => { const p = at(e), h = grab(p, (e.pointerType === 'mouse' ? 10 : 26) / f.S); if (!h) return; c.setPointerCapture(e.pointerId); use(f); f.held.set(e.pointerId, f.down ? f.down(h, p) : h); done(f); c.classList.add('held'); });
    c.addEventListener('pointermove', e => { const h = f.held.get(e.pointerId), p = at(e); if (h) { p.x = Math.max(0, Math.min(f.W, p.x)); use(f); f.move(h, p); done(f); } else if (e.pointerType === 'mouse') c.style.cursor = grab(p, 10 / f.S) ? 'grab' : 'default'; });
    const end = e => { const h = f.held.get(e.pointerId); if (!h) return; f.held.delete(e.pointerId); use(f); f.up?.(h); done(f); c.classList.remove('held'); };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  }
  if (f.key) c.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { e.preventDefault(); f.key(k[0] * 12, k[1] * 12); } });
  return f;
}
const use = f => { g = f.x; posing = f.posing; things = f.things; if (f.world) world = f.world; };
const done = f => { f.things = things; };
const dragging = {                                             // the same grabbing as in the app
  grab: (p, slop) => pickAt(p, slop), down: (h, p) => ({ ...h, j: pin(h.t, h.b, p), p }),
  move(h, p) { h.p = p; h.j.setTarget(V(p.x, Math.min(0, p.y))); }, up(h) { unpin(h.j, h.b); if (posing) still(); } };
const clear = () => { things.forEach(t => t.bodies.forEach(b => world.destroyBody(b))); things = []; };

/* The hidden half: blocks and hinges. */
function blocks(t) {
  for (const b of t.bodies) at(b, () => { for (let f = b.getFixtureList(); f; f = f.getNext()) { const s = f.getShape(); g.beginPath(); if (s.m_vertices) s.m_vertices.forEach(v => g.lineTo(v.x * U, v.y * U)); else g.arc(s.m_p.x * U, s.m_p.y * U, s.m_radius * U, 0, TAU); g.closePath(); fill('#ffffffd9'); line(NAVY, 2.5); } });
  for (const b of t.bodies) if (b.joint) { const p = pt(b, 0, 0); dot(p.x, p.y, 6.500, C.coral); }
}
const text = (s, x, y, f, c = NAVY) => { g.font = `600 ${15 / f.S}px Outfit,Poppins,sans-serif`; g.textAlign = 'center'; g.fillStyle = c; g.fillText(s, x, y); };
const handle = (p, f) => { dot(p.x, p.y, 13 / f.S, NAVY); dot(p.x, p.y, 8 / f.S, C.coral); };
const near = (p, list, slop) => list.reduce((a, q) => { const d = Math.hypot(p.x - q.x, p.y - q.y); return d < slop + 24 && (!a || d < a[1]) ? [q, d] : a; }, null)?.[0];
const stand = (t, x, floor) => { const e = Math.max(...t.bodies.slice(4, 10).map(b => pt(b, 0, 13).y)); shift(t, x - pt(t.bodies[0], 0, 0).x, floor - e); };

const place = (f, list) => list.forEach(q => { q.x = q.u * f.W; q.y = q.v * f.H; }), put = (f, q, p) => { q.u = Math.max(.06, Math.min(.94, p.x / f.W)); q.v = Math.max(.08, Math.min(.92, p.y / f.H)); };
const arrow = (a, b, c, w = 6) => { const l = Math.hypot(b.x - a.x, b.y - a.y); if (l < 4) return; const x = (b.x - a.x) / l, y = (b.y - a.y) / l, h = Math.min(18, l * .5); seg(c, w, a.x, a.y, b.x, b.y); seg(c, w, b.x - x * h - y * h * .7, b.y - y * h + x * h * .7, b.x, b.y, b.x - x * h + y * h * .7, b.y - y * h - x * h * .7); };
const dash = (c, w, ...p) => { g.setLineDash([4, 12]); seg(c, w, ...p); g.setLineDash([]); };
// Take a figure off the page again.
function dropFigure(f) { f.watch.disconnect(); eye.unobserve(f.c); figs.splice(figs.indexOf(f), 1); }

/* ───────── loop: only figures on screen are alive ───────── */
let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame); acc += Math.min(.05, (now - last) / 1000); last = now; const n = Math.floor(acc * 120); acc -= n / 120;
  for (const f of figs) if (f.seen) { use(f); if (f.tick) for (let i = 0; i < n; i++) f.tick(1 / 120);
    const d = f.c.width / f.W; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, f.c.width, f.c.height); g.setTransform(d, 0, 0, d, 0, f.physics ? f.c.height : 0); f.draw(now / 1000); done(f); }
}
requestAnimationFrame(frame);
