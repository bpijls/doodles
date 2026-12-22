/* Corporate ragdolls: the engine shared by the app (index.html) and the guide (how-it-works.html).
   It generates characters and props from a seed, gives them Planck.js bodies, and draws them on a canvas.
   A page points `g` at the canvas context to draw on and `world` at the physics world to build in. */

/* ───────── basics ───────── */
let g, world, posing = false, things = [], group = 0, grainOn = true;
const U = 100;                       // drawing units per physics metre
const TAU = Math.PI * 2, V = (x, y) => new planck.Vec2(x / U, y / U);
const CAT = { thing: 1, floor: 2, side: 4 };

const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const kit = seed => { const r = rng(seed); return {
  r, n: (a, b) => a + (b - a) * r(), i: (a, b) => Math.floor(a + (b - a + 1) * r()),
  pick: a => a[Math.floor(r() * a.length)], yes: p => r() < p,
  not(a, ...no) { const f = a.filter(c => !no.includes(c)); return f[Math.floor(r() * f.length)]; } }; };

const C = { navy: '#1f1b4d', blue: '#3d5afe', peri: '#8c9eff', violet: '#7b68ff', teal: '#0e8f83', mint: '#8fe0c6', coral: '#ff6b57', pink: '#ff9eb5', gold: '#ffb930', cream: '#fff3df', wine: '#7a1f4b', white: '#ffffff', leaf: '#1c7a63', leaf2: '#3fae7e' };
const SKIN = ['#ffc3a3', '#f2a27e', '#c9764f', '#8f4d37', '#5a2f35', '#a08cff', '#5f8dff', '#ff8f9c', '#ff9b6a', '#4fb7b0'];
const CLOTH = [C.navy, C.blue, C.coral, C.pink, C.gold, C.cream, C.wine, C.teal, C.violet, C.white, C.mint];
const HAIR = [C.navy, C.wine, '#2c1a3f', '#e0522f', C.gold, '#4a2b7a', '#143f56'];
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const dark = (c, t = .22) => mix(c, '#1f1b4d', t);

/* ───────── drawing helpers ───────── */
const fill = c => { g.fillStyle = c; g.fill(); };
const line = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
const dot = (x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, TAU); fill(c); };
const oval = (x, y, rx, ry, c, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); fill(c); };
const rr = (x, y, w, h, r, c) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (c) fill(c); };
const poly = (pts, c) => { g.beginPath(); pts.forEach(p => g.lineTo(p[0], p[1])); g.closePath(); if (c) fill(c); };
const svg = (d, c) => { g.fillStyle = c; g.fill(typeof d === 'string' ? new Path2D(d) : d); };
const seg = (c, w, ...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); line(c, w); };

// Speckled shade that fades out from its left edge: the "grain" of the style.
const grain = (() => { const c = document.createElement('canvas'), n = c.width = c.height = 160, x = c.getContext('2d'), r = rng(7); x.fillStyle = C.navy;
  for (let i = 0; i < 5200; i++) { const u = r(), v = r(); if (r() < Math.pow(1 - u, 2.4)) x.fillRect(u * n, v * n, 1.5, 1.5); } return c; })();
const shade = (...a) => { if (grainOn) g.drawImage(grain, ...a); };
const at = (b, fn) => { const p = b.getPosition(); g.save(); g.translate(p.x * U, p.y * U); g.rotate(b.getAngle()); fn(); g.restore(); };
const pt = (b, x, y) => { const p = b.getWorldPoint(V(x, y)); return { x: p.x * U, y: p.y * U }; };

/* A noodle: a tapered tube through three joints with a soft bend in the middle. */
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
function noodle(A, B, D, wA, wB, wD, k = .62) {
  const P = lerp(B, A, k), Q = lerp(B, D, k), e = .5 * (1 - k);
  const p = t => { if (t <= e) return lerp(A, P, t / e); if (t >= 1 - e) return lerp(Q, D, (t - 1 + e) / e);
    const u = (t - e) / (1 - 2 * e); return lerp(lerp(P, B, u), lerp(B, Q, u), u); };
  const w = t => { const s = t < .5 ? t * 2 : t * 2 - 1, q = s * s * (3 - 2 * s); return (t < .5 ? wA + (wB - wA) * q : wB + (wD - wB) * q) / 2; };
  const n = t => { const a = p(Math.max(0, t - .01)), b = p(Math.min(1, t + .01)), l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: (a.y - b.y) / l, y: (b.x - a.x) / l }; };
  return { p, w, n };
}
function tube(z, t0, t1, grow = 0, cap0 = 1, cap1 = 1, shape, N = 30) {
  const L = [], R = []; let s, e;
  for (let i = 0; i <= N; i++) { const t = t0 + (t1 - t0) * i / N, p = z.p(t), n = z.n(t), w = (z.w(t) + grow) * (shape ? shape(t) : 1);
    L.push([p.x + n.x * w, p.y + n.y * w]); R.push([p.x - n.x * w, p.y - n.y * w]); const o = [p, Math.atan2(n.y, n.x), w]; if (!i) s = o; e = o; }
  g.beginPath(); L.forEach(q => g.lineTo(q[0], q[1]));
  if (cap1) g.arc(e[0].x, e[0].y, e[2], e[1], e[1] - Math.PI, true);
  R.reverse().forEach(q => g.lineTo(q[0], q[1]));
  if (cap0) g.arc(s[0].x, s[0].y, s[2], s[1] + Math.PI, s[1], true);
  g.closePath();
}

// The tightest outline around a set of points, like a rubber band around pins.
function hull(P) {
  P = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = A => { const h = []; for (const p of A) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(P), ...half([...P].reverse())];
}

/* ───────── physics ───────── */
function newWorld() {
  const w = new planck.World({ gravity: new planck.Vec2(0, 24), allowSleep: true, continuousPhysics: false });
  w.ground = w.createBody();
  w.on('pre-solve', c => { if (posing) c.setEnabled(false); });      // while posing, everything passes through everything
  w.on('begin-contact', c => { if (posing) c.setEnabled(false); });
  return w;
}
const wall = (x, y, hw, hh, cat) => { const b = world.createBody({ position: V(x, y) }); b.createFixture({ shape: new planck.Box(hw / U, hh / U), friction: .8, filterCategoryBits: cat, filterMaskBits: 65535 }); return b; };
const shift = (t, dx, dy) => t.bodies.forEach(b => { const p = b.getPosition(); b.setTransform(new planck.Vec2(p.x + dx / U, p.y + dy / U), b.getAngle()); b.setAwake(true); });

const capsule = (y0, y1, w0, w1) => { const s = Math.sign(y1 - y0), a = w0 / 2, b = w1 / 2; return new planck.Polygon([[-a * .5, y0 - s * a * .3], [a * .5, y0 - s * a * .3], [a, y0 + s * a * .4], [b, y1 - s * b * .5], [b * .5, y1], [-b * .5, y1], [-b, y1 - s * b * .5], [-a, y0 + s * a * .4]].map(p => V(p[0], p[1]))); };
const box = (x, y, w, h) => new planck.Box(w / 2 / U, h / 2 / U, V(x + w / 2, y + h / 2), 0);
const ball = (x, y, r) => new planck.Circle(V(x, y), r / U);

function addBody(t, x, y, a, shapes, o = {}) {
  const b = world.createBody({ type: 'dynamic', position: V(x, y), angle: a, linearDamping: .05, angularDamping: o.spin ?? 2.2 });
  for (const s of [].concat(shapes)) b.createFixture({ shape: s, density: o.density ?? .6, friction: o.friction ?? .55, restitution: o.bounce ?? .12, filterGroupIndex: -t.group, filterCategoryBits: CAT.thing, filterMaskBits: o.ghost ? 0 : 65535 });
  b.heavy = o.heavy; t.bodies.push(b); return b;
}
// Hang a part from its parent: its own origin is the joint.
function hang(t, parent, x, y, a, shapes, lo, hi, o = {}) {
  const p = parent.getWorldPoint(V(x, y)), b = addBody(t, p.x * U, p.y * U, parent.getAngle() + a, shapes, o);
  b.joint = world.createJoint(new planck.RevoluteJoint({ bodyA: parent, bodyB: b, localAnchorA: V(x, y), localAnchorB: V(0, 0), referenceAngle: 0, enableLimit: true, lowerAngle: lo, upperAngle: hi, enableMotor: true, motorSpeed: 0, maxMotorTorque: (o.stiff ?? .25) * b.getMass() }));
  return b;
}

/* ───────── characters ───────── */
function person(t, k, x, y) {
  const { n, i, pick, yes, not } = k, dir = yes(.5) ? 1 : -1;
  const slim = n(.78, 1.2);
  const d = { chest: n(66, 96), hips: n(42, 62), sh: n(74, 118) * slim, waist: n(56, 88) * slim, hip: n(70, 112) * slim, neck: n(12, 22), head: n(17, 23), hx: n(.86, 1), arm: n(74, 104), fore: n(70, 100), aw: n(32, 46), ww: n(17, 23), thigh: n(96, 140), shin: n(94, 138), tw: n(50, 78), kw: n(36, 54), nw: n(20, 30), hand: n(.95, 1.3), foot: n(.95, 1.3) };
  const skin = pick(SKIN), top = not(CLOTH, skin), pants = not(CLOTH, top, skin, C.white), hair = not(HAIR, top);
  const L = { skin, skinD: dark(skin, .16), skinL: dark(skin, .5), top, topD: dark(top, .18), pants, pantsD: dark(pants, .25), hair, shoe: not(CLOTH, pants), sole: pick([C.white, C.navy, C.gold]), acc: not(CLOTH, top) };
  const s = { sleeve: pick([.28, .5, .94, .94, .94]), leg: pick([.96, .96, .96, .8, .45]), skirt: yes(.22), over: pick(['none', 'none', 'stripes', 'dots', 'jacket', 'jacket', 'block']), neck: pick(['crew', 'turtle', 'vee', 'tie', 'badge', 'badge']), hairdo: pick(['afro', 'bob', 'long', 'bun', 'quiff', 'pony', 'crop', 'curls', 'bald', 'beanie', 'scarf']), face: pick(['dots', 'dots', 'closed', 'blank', 'side']), glasses: yes(.25), beard: yes(.2), cheeks: yes(.5), nose: i(0, 2), shoe: i(0, 2), socks: yes(.4), fingers: i(0, 2), bumps: Array.from({ length: 11 }, () => n(.75, 1.2)), blink: n(0, 5) };
  if (s.skirt) s.leg = 0;
  if (s.hairdo === 'scarf' || s.hairdo === 'long') s.beard = false;

  const a = posing ? .12 : .9, jig = m => n(-m, m) * a, lean = jig(.5);
  const chest = addBody(t, x, y, lean, capsule(4, d.chest, d.sh * .86, d.waist * .92), { heavy: 1 });
  const hips = hang(t, chest, 0, d.chest, jig(.3), capsule(0, d.hips, d.waist * .9, d.hip * .84), -.55, .55, { heavy: 1, stiff: 6 });
  const head = hang(t, chest, 0, 2, jig(.4), ball(0, -d.neck - d.head * .95, d.head * 1.05), -.7, .7, { stiff: 3 });
  const arm = m => { const u = hang(t, chest, m * (d.sh / 2 - d.aw * .42), d.aw * .5, -m * (posing ? n(.1, .7) : n(.1, 2.2)), capsule(0, d.arm, d.aw * .9, d.aw * .75), -3, 3), f = hang(t, u, 0, d.arm, -m * n(0, 1.2), capsule(0, d.fore, d.aw * .7, d.ww), -2.5, 2.5), h = hang(t, f, 0, d.fore, jig(.5), capsule(0, 30 * d.hand, 20, 22), -.9, .9, { density: .4 }); return { u, f, h, m }; };
  const leg = m => { const u = hang(t, hips, m * d.hip * .23, d.hips - 8, -m * n(.03, .25) + jig(.6), capsule(0, d.thigh, d.tw * .9, d.kw), -2.2, 2.2), f = hang(t, u, 0, d.thigh, jig(.7), capsule(0, d.shin, d.kw * .9, d.nw), -2.4, 2.4), h = hang(t, f, 0, d.shin, 0, box(dir > 0 ? -12 : -44 * d.foot + 12, -4, 44 * d.foot, 19), -.7, .7, { friction: .9 }); return { u, f, h, m }; };
  const aB = arm(dir), lB = leg(dir), lF = leg(-dir), aF = arm(-dir);
  // hit-testing goes last to first, so list in drawing order
  t.bodies = [chest, ...[aB, lB, lF].flatMap(q => [q.u, q.f, q.h]), hips, head, aF.u, aF.f, aF.h];

  const drawHand = (q, c) => at(q.h, () => { const z = d.hand, m = q.m; g.scale(m * z, z);
    g.beginPath(); g.moveTo(0, -3); g.lineTo(0, 12); line(c, d.ww * .92 / z); oval(0, 14, 10.5, 12, c);
    const f = s.fingers === 1 ? .32 : .16; for (let j = 0; j < 4; j++) { const an = (j - 1.5) * f, l = [15, 19, 18, 13][j]; seg(c, 6, (j - 1.5) * 5, 18, (j - 1.5) * 5 + Math.sin(an) * l, 18 + Math.cos(an) * l); }
    g.beginPath(); g.moveTo(-6, 10); g.quadraticCurveTo(-17, 14, s.fingers === 2 ? -19 : -14, s.fingers === 2 ? 14 : 26); line(c, 6.5); });
  const drawArm = (q, far) => { const z = noodle(pt(q.u, 0, 0), pt(q.f, 0, 0), pt(q.h, 0, 4), d.aw, d.aw * .86, d.ww), c = far ? L.topD : L.top, sk = far ? L.skinD : L.skin;
    tube(z, 0, 1); fill(sk); drawHand(q, sk); tube(z, 0, s.sleeve, 2.5, 1, 0); fill(c);
    if (s.sleeve > .9) { tube(z, s.sleeve - .05, s.sleeve, 3.5, 0, 0); fill(s.over === 'jacket' ? C.white : dark(c, .16)); }
    if (s.over === 'stripes') for (let v = .1; v < s.sleeve - .05; v += .13) { tube(z, v, v + .05, 2.6, 0, 0); fill(far ? dark(L.acc) : L.acc); }
    if (!far) { tube(z, 0, s.sleeve, 2.5, 1, 0); g.save(); g.clip(); at(q.u, () => { g.scale(q.m, 1); g.globalAlpha = .5; shade(-d.aw * .62, -26, d.aw * 1.1, d.arm + 26); }); g.restore();
      const e = z.p(.5), nn = z.n(.5), w = z.w(.5); if (s.sleeve > .6) seg(dark(c, .35), 1.8, e.x + nn.x * w * .9, e.y + nn.y * w * .9, e.x + nn.x * w * .2 + 3, e.y + nn.y * w * .2 + 3); } };
  const drawFoot = (q, far) => at(q.h, () => { g.scale(dir * d.foot, d.foot); const c = far ? dark(L.shoe) : L.shoe, so = far ? dark(L.sole) : L.sole;
    if (s.shoe === 1) svg('M-12 -14H12V-2Q36 0 36 13H-13Z', c); else if (s.shoe === 2) { svg('M-12 -4H8Q14 4 35 7Q37 13 35 14H4L-4 9L-9 15H-13Z', c); return; } else svg('M-13 -5Q-3 0 9 -6Q16 2 28 3Q37 6 36 13H-13Z', c);
    rr(-14, 11, 51, 5.5, 2.7, so); if (!s.shoe) { seg(so, 2, 11, 0, 15, -3); seg(so, 2, 16, 3, 20, 0); } });
  const drawLeg = (q, far) => { const z = noodle(pt(q.u, 0, 0), pt(q.f, 0, 0), pt(q.h, 0, 0), d.tw, d.kw, d.nw, .55), c = far ? L.pantsD : L.pants;
    tube(z, 0, 1); fill(far ? L.skinD : L.skin); if (s.socks || s.leg > .9) { tube(z, .88, 1, .6, 0, 1); fill(s.socks ? L.acc : far ? L.skinD : L.skin); }
    drawFoot(q, far); if (!s.leg) return;
    tube(z, 0, s.leg, 2, 1, 0); fill(c);
    if (!far) { g.save(); g.clip(); at(q.u, () => { g.scale(q.m, 1); g.globalAlpha = .5; shade(-d.tw * .6, -20, d.tw, d.thigh * 1.1); }); g.restore();
      if (s.leg > .6) { const e = z.p(.5), nn = z.n(.5), w = z.w(.5); seg(dark(c, .4), 1.8, e.x - nn.x * w * .95, e.y - nn.y * w * .95, e.x - nn.x * w * .25, e.y - nn.y * w * .25 + 5); } } };

  function skirt() { // the hull of both thighs, so the fabric stretches with the legs
    const P = []; for (const q of [lB, lF]) for (const [v, w] of [[0, d.tw * .55], [d.thigh * .72, d.kw * .62]]) { const c = pt(q.u, 0, v); for (let a = 0; a < 28; a++) P.push([c.x + Math.cos(a / 28 * TAU) * w, c.y + Math.sin(a / 28 * TAU) * w]); }
    poly(hull(P), L.pants); g.save(); g.clip(); at(lF.u, () => { g.scale(dir, 1); g.globalAlpha = .45; shade(-d.tw * .7, -10, d.tw * 1.6, d.thigh); }); g.restore(); }

  function torso() {
    const z = noodle(pt(chest, 0, 0), pt(hips, 0, 0), pt(hips, 0, d.hips + 6), d.sh, d.waist, d.hip, .8);
    const round = v => v < .2 ? Math.pow(1 - Math.pow(1 - v / .2, 2.6), .42) : v > .88 ? Math.pow(1 - Math.pow((v - .88) / .125, 2.4), .5) : 1;
    tube(z, .55, 1, 1, 0, 0, round); fill(L.pants);
    const end = s.skirt ? .72 : .84;
    const shirt = () => tube(z, .001, end, 2, 0, 0, round);
    shirt(); fill(L.top); g.save(); g.clip();
    at(chest, () => {
      if (s.over === 'stripes') for (let v = 16; v < 190; v += 19) seg(L.acc, 7, -90, v, 90, v);
      if (s.over === 'dots') for (let v = 10, o = 0; v < 170; v += 16, o ^= 1) for (let u = -80; u < 80; u += 22) dot(u + o * 11, v, 3.4, L.acc);
      if (s.over === 'block') { g.fillStyle = L.acc; g.fillRect(-90, d.chest * .55, 180, 160); }
      if (s.over === 'jacket') { const f = dir * 5; poly([[f - 14, -8], [f + 14, -8], [f + 11, 60], [f + 15, 180], [f - 15, 180], [f - 11, 60]], L.acc); poly([[f - 14, -6], [f - 27, 20], [f - 17, 26], [f - 22, 34], [f - 8, 66], [f - 11, 20]], L.topD); poly([[f + 14, -6], [f + 27, 20], [f + 17, 26], [f + 22, 34], [f + 8, 66], [f + 11, 20]], L.topD); }
      g.save(); g.scale(-dir, 1); g.globalAlpha = .55; shade(-d.sh * .56, 0, d.sh * .95, d.chest + d.hips); g.restore();
    }); g.restore();
    at(chest, () => { const f = dir * 4, w = d.head * .62;
      g.beginPath(); g.moveTo(f * .3, -d.neck * .5); g.lineTo(f * .3, 3); line(L.skin, w * 1.45);
      if (s.neck === 'turtle') { rr(f * .3 - w, -9, w * 2, 15, 5, dark(L.top, .12)); }
      else if (s.neck === 'vee' && s.over !== 'jacket') poly([[f * .3 - w * .9, -1], [f * .3 + w * .9, -1], [f * .3 + 1, 24]], L.skin);
      else oval(f * .3, 3, w * .95, 7, L.skin);
      if (s.neck === 'tie') { const c = L.acc === top || s.over === 'jacket' ? C.navy : L.acc; poly([[f - 12, 0], [f, 9], [f - 9, 17]], C.white); poly([[f + 12, 0], [f, 9], [f + 9, 17]], C.white); poly([[f - 5, 8], [f + 5, 8], [f + 3, 16], [f + 8, d.chest * .74], [f, d.chest * .84], [f - 8, d.chest * .74], [f - 3, 16]], c); }
      if (s.neck === 'badge') { const c = L.top === C.gold ? C.navy : C.gold, yb = d.chest * .62; seg(c, 3.2, f - w * .9, 2, f, yb, f + w * .9, 2); rr(f - 11, yb, 22, 28, 4, C.white); dot(f, yb + 11, 5, L.skin); seg(C.navy, 2, f - 5, yb + 21, f + 5, yb + 21); }
    });
  }

  const inHead = fn => at(head, () => { g.translate(dir * 2, -d.neck - d.head * .95); g.scale(dir * d.head / 20, d.head / 20); fn(); });  // face looks to +x, head radius 20
  function hairBack() { const c = L.hair, h = s.hairdo; inHead(() => {
    if (h === 'afro') { for (let j = 0; j < 11; j++) { const a = Math.PI * (.72 + j * .125); dot(-3 + Math.cos(a) * 20, -7 + Math.sin(a) * 19, 13 * s.bumps[j], c); } dot(-4, -9, 24, c); }
    if (h === 'long') svg('M14 -20C-8 -34 -28 -20 -25 4C-23 22 -36 34 -33 54C-24 62 -2 60 4 48C10 34 4 20 6 6Z', c);
    if (h === 'bob') svg('M12 -22C-10 -32 -28 -18 -26 4C-26 14 -30 20 -26 24C-14 28 0 26 6 20Z', c);
    if (h === 'bun') { dot(-15, -27, 12 * s.bumps[0], c); }
    if (h === 'pony') { g.beginPath(); g.moveTo(-17, -12); g.bezierCurveTo(-48, -22, -34, 20, -50, 32); g.bezierCurveTo(-28, 40, -18, 14, -15, -2); fill(c); }
    if (h === 'curls') for (let j = 0; j < 9; j++) dot(-19 + Math.sin(j * 2.1) * 6, -14 + j * 5, 9 * s.bumps[j], c);
    if (h === 'scarf') svg('M10 -25C-14 -34 -30 -16 -27 6C-26 22 -34 30 -30 40C-12 46 14 44 24 34C22 24 14 22 12 16Z', c);
  }); }
  function face(time) { inHead(() => { const c = L.skinL, h = s.hairdo;
    g.save(); g.scale(d.hx, 1);
    svg(s.nose === 1 || s.face === 'side' ? 'M-18 -4C-19 -22 -6 -23 2 -23C16 -23 18 -10 18 -5L26 4Q26 8 18 8C18 18 10 24 0 23C-12 22 -17 12 -18 -4Z' : 'M-18 -4C-19 -22 -6 -23 2 -23C15 -23 19 -12 18 0C18 14 11 24 1 23C-12 22 -17 12 -18 -4Z', L.skin);
    if (s.beard) svg('M-17 2C-17 18 -9 27 3 27C14 27 18 16 18 9C12 11 8 7 2 9C-6 11 -10 6 -12 -2Z', L.hair);
    if (h !== 'scarf') { dot(-14, 3, 5, L.skin); g.beginPath(); g.arc(-14, 3, 2.3, .5, 4); line(c, 1.3); }
    if (s.cheeks && s.face !== 'blank') { g.globalAlpha = .4; oval(1, 9, 4.6, 3, C.coral); g.globalAlpha = 1; }
    const shut = s.face === 'closed' || (time + s.blink) % 4.5 < .12;
    if (s.face !== 'blank') {
      for (const x of s.face === 'side' ? [11] : [4, 14]) { if (shut) { g.beginPath(); g.arc(x, -2, 2.6, .2, Math.PI - .2); line(c, 1.7); } else dot(x, -1, 1.9, C.navy); g.beginPath(); g.moveTo(x - 3.4, -7.5); g.quadraticCurveTo(x, -10, x + 3, -8); line(c, 1.7); }
      g.beginPath(); g.moveTo(5, 13); g.quadraticCurveTo(10, 18, 15, 12.500); line(s.beard ? C.white : c, 2); }
    if (!s.nose && s.face !== 'side') { g.beginPath(); g.moveTo(9, -2); g.lineTo(12, 6); g.lineTo(8, 7); line(c, 1.7); }
    if (s.glasses && s.face !== 'blank') { const q = L.hair === C.navy ? C.coral : C.navy; for (const x of s.face === 'side' ? [11] : [3, 15]) { g.beginPath(); g.arc(x, -1, 5.6, 0, TAU); line(q, 1.8); } seg(q, 1.8, -2.6, -2, -13, -1); }
    g.restore();
    const c2 = L.hair;
    if (h === 'afro') { for (let j = 0; j < 6; j++) dot(-14 + j * 5.6, -20 + Math.abs(j - 2) * 1.500, 7 * s.bumps[j], c2); }
    if (h === 'bob' || h === 'long') svg('M17 -11C16 -27 -4 -32 -16 -22C-26 -12 -23 4 -20 14C-12 10 -10 -4 -6 -12C0 -9 10 -8 17 -11Z', c2);
    if (h === 'bun' || h === 'pony') svg('M18 -9C18 -25 0 -29 -10 -24C-21 -18 -21 -4 -18 2C-12 0 -12 -8 -8 -13C2 -16 10 -14 18 -9Z', c2);
    if (h === 'quiff') svg('M-19 3C-25 -12 -20 -22 -12 -24C-8 -38 16 -40 27 -28C28 -20 20 -14 13 -14C4 -12 -6 -14 -11 -10C-12 -4 -13 0 -19 3Z', c2);
    if (h === 'crop') svg('M18 -10C18 -26 2 -28 -8 -25C-20 -21 -21 -8 -19 2L-13 -1C-13 -8 -11 -12 -7 -14C2 -12 10 -14 18 -10Z', c2);
    if (h === 'curls') for (let j = 0; j < 7; j++) dot(-17 + j * 5.5, -17 - Math.sin(j / 6 * Math.PI) * 8, 7.5 * s.bumps[j], c2);
    if (h === 'beanie') { svg('M-20 -9C-22 -32 -6 -36 1 -36C12 -36 21 -28 19 -9Z', L.acc); rr(-22, -15, 43, 9, 4.500, dark(L.acc)); dot(0, -37, 6, dark(L.acc)); }
    if (h === 'scarf') svg('M19 -10C20 -26 0 -32 -12 -26C-28 -18 -24 8 -20 22C-12 34 8 34 15 24C4 26 -8 18 -10 2C-10 -10 2 -16 19 -10Z', dark(c2, .15));
  }); }

  // Painter's order: whatever is drawn later covers what came before.
  t.layers = [['far arm', () => drawArm(aB, true)], ['hair, back', hairBack], ['far leg', () => drawLeg(lB, true)], ['near leg', () => drawLeg(lF, false)], ...(s.skirt ? [['skirt', skirt]] : []), ['torso', torso], ['head', face], ['near arm', () => drawArm(aF, false)]];
  t.draw = time => t.layers.forEach(l => l[1](time));
  t.d = d; t.s = s; t.look = L; t.dir = dir;
  t.box = [d.neck + d.head * 2.5, d.chest + d.hips + d.thigh + d.shin + 20, 90];
}

/* ───────── office attributes: each returns shapes, a drawing and its reach [up, down, sideways] ───────── */
const chartBits = (k, x, y, w, h) => { const type = k.i(0, 3), cs = [C.coral, C.blue, C.gold, C.mint], v = Array.from({ length: 5 }, (_, j) => (.25 + j * .13) * k.n(.75, 1.15)), o = k.i(0, 3);
  return () => { if (type === 0) v.forEach((q, j) => rr(x + j * w / 5 + 2, y + h - h * q, w / 5 - 5, h * q, [5, 5, 0, 0], cs[(j + o) % 4]));
    else if (type === 1) { g.beginPath(); v.forEach((q, j) => g.lineTo(x + 5 + j * (w - 10) / 4, y + h - h * q)); line(cs[o], 6); v.forEach((q, j) => dot(x + 5 + j * (w - 10) / 4, y + h - h * q, 6, C.navy)); }
    else if (type === 2) { const r = Math.min(w, h) / 2; let a = -1.5; [.45, .3, .25].forEach((q, j) => { g.beginPath(); g.moveTo(x + w / 2, y + h / 2); g.arc(x + w / 2, y + h / 2, r, a, a += q * TAU); fill(cs[(j + o) % 4]); }); }
    else for (let j = 0; j < 4; j++) { dot(x + 8, y + 9 + j * h / 4, 6, cs[(j + o) % 4]); rr(x + 22, y + 5 + j * h / 4, (w - 24) * v[4 - j], 8, 4, C.navy); } }; };

const props = {
  desk(k) { const w = k.n(250, 350), h = k.n(128, 150), top = k.pick([C.gold, C.white, C.coral, C.pink]), lg = k.not([C.navy, C.wine, C.blue], top), st = k.i(0, 2), x = -w / 2, y = -h / 2;
    return { fix: [box(x, y, w, 15), box(x + 14, y + 15, st === 2 ? 74 : 16, h - 15), box(-x - 30, y + 15, 16, h - 15)], reach: [h / 2, h / 2, w / 2], draw() {
      if (st === 0) { seg(lg, 10, x + 34, y + 12, x + 18, -y - 5); seg(lg, 10, -x - 34, y + 12, -x - 18, -y - 5); seg(lg, 7, x + 26, 12, -x - 26, 12); }
      else { rr(-x - 30, y + 8, 13, h - 8, 4, lg); if (st === 1) { rr(x + 17, y + 8, 13, h - 8, 4, lg); rr(x + 30, y + 15, w - 60, 40, 0, dark(top, .3)); } else { rr(x + 14, y + 8, 74, h - 8, 5, lg); for (let j = 0; j < 3; j++) { const q = y + 22 + j * (h - 28) / 3; rr(x + 20, q, 62, (h - 28) / 3 - 6, 4, mix(lg, '#ffffff', .22)); seg(top, 4, x + 43, q + 10, x + 59, q + 10); } } }
      rr(x, y, w, 15, 7, top); rr(x + 8, y + 10, w - 16, 5, 2, dark(top, .2)); } }; },
  chair(k) { const c = k.pick([C.coral, C.blue, C.teal, C.wine, C.violet]), f = k.yes(.5) ? 1 : -1, bh = k.n(70, 110), P = q => q.map(a => a); const bx = f > 0 ? -52 : 36;
    return { fix: [box(-44, -6, 88, 18), box(bx, -bh, 16, bh), box(-6, 12, 12, 40), box(-42, 52, 84, 20)], reach: [bh, 74, 50], draw() { g.save(); g.scale(f, 1);
      seg(C.navy, 9, 0, 12, 0, 50); seg(C.navy, 9, -36, 60, 0, 48, 36, 60); for (const q of [-36, 0, 36]) dot(q, 65, 8, C.navy); seg(C.navy, 8, -42, -20, -38, 8, 0, 14);
      rr(-54, -bh, 22, bh - 8, 11, c); rr(-46, -8, 92, 21, 10.500, dark(c, .2)); rr(-46, -8, 92, 14, 7, c); seg(C.navy, 7, -40, -34, 14, -34); g.restore(); } }; },
  laptop(k) { const c = k.pick([C.peri, C.navy, C.pink, C.white]), sc = k.pick([C.navy, C.white, C.mint]), lid = c === sc ? C.gold : c, bits = chartBits(k, -40, -38, 80, 44);
    return { fix: [box(-58, -52, 116, 72), box(-72, 20, 144, 12)], reach: [52, 32, 72], draw() { rr(-58, -52, 116, 76, 9, lid); rr(-50, -45, 100, 60, 4, sc === C.navy ? C.cream : sc); bits(); rr(-72, 20, 144, 12, [3, 3, 8, 8], dark(lid, .25)); rr(-16, 20, 32, 5, [0, 0, 4, 4], lid); } }; },
  mug(k) { const c = k.pick([C.coral, C.blue, C.gold, C.white, C.teal]), a = k.not([C.navy, C.pink, C.cream], c), sg = k.i(0, 2);
    return { fix: [box(-24, -26, 48, 54), box(24, -14, 14, 28)], reach: [28, 28, 38], draw() { g.beginPath(); g.arc(24, 1, 13, 0, TAU); line(dark(c, .15), 7); rr(-25, -27, 50, 55, [4, 4, 14, 14], c); oval(0, -26, 25, 5, C.wine); if (sg === 0) svg('M0 16C-22 0 -10 -14 0 -4C10 -14 22 0 0 16Z', a); else if (sg === 1) { for (const q of [-8, 8]) dot(q, -4, 2.8, a); g.beginPath(); g.arc(0, 2, 10, .3, 2.8); line(a, 3); } else { seg(a, 7, -25, -6, 25, -6); seg(a, 7, -22, 12, 22, 12); } } }; },
  bubble(k) { const w = k.n(100, 160), h = k.n(66, 90), c = k.pick([C.white, C.coral, C.blue, C.gold]), ink = c === C.white || c === C.gold ? C.navy : C.white, m = k.i(0, 3), f = k.yes(.5) ? 1 : -1;
    return { density: .22, bounce: .4, fix: [box(-w / 2, -h / 2, w, h), new planck.Polygon([V(f * w * .32, h / 2 - 4), V(f * w * .1, h / 2 - 4), V(f * w * .36, h / 2 + 24)])], reach: [h / 2, h / 2 + 24, w / 2], draw() { poly([[f * w * .36, h / 2 - 6], [f * w * .08, h / 2 - 6], [f * w * .37, h / 2 + 25]], c); rr(-w / 2, -h / 2, w, h, 24, c);
      if (m === 0) for (const q of [-1, 0, 1]) dot(q * 24, 0, 8, ink); else if (m === 1) svg('M0 24C-36 0 -18 -26 0 -8C18 -26 36 0 0 24Z', ink === C.white ? ink : C.coral); else if (m === 2) seg(ink, 11, -20, 0, -5, 15, 22, -15); else { seg(ink, 8, -w * .32, -h * .18, w * .3, -h * .18); seg(ink, 8, -w * .32, h * .14, w * .08, h * .14); } } }; },
  board(k) { const w = k.n(150, 210), h = k.n(110, 145), bar = k.pick([C.navy, C.coral, C.teal, C.violet]), b = chartBits(k, -w / 2 + 20, -h / 2 + 40, w - 40, h - 58);
    return { density: .35, fix: box(-w / 2, -h / 2, w, h), reach: [h / 2, h / 2, w / 2], draw() { rr(-w / 2, -h / 2, w, h, 13, C.white); rr(-w / 2, -h / 2, w, 25, [13, 13, 0, 0], bar); [C.pink, C.gold, C.mint].forEach((c, j) => dot(-w / 2 + 17 + j * 15, -h / 2 + 12.5, 4.6, c)); b(); } }; },
  phone(k) { const c = k.pick([C.navy, C.wine, C.violet]), s = k.pick([C.white, C.mint, C.pink]), h = k.n(150, 205), w = h * .52, b = chartBits(k, -w / 2 + 18, 0, w - 36, h * .32);
    return { density: .4, fix: box(-w / 2, -h / 2, w, h), reach: [h / 2, h / 2, w / 2], draw() { rr(-w / 2, -h / 2, w, h, 17, c); rr(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 10, s); rr(-15, -h / 2 + 8, 30, 7, [0, 0, 5, 5], c); dot(0, -h * .22, 17, C.gold); dot(0, -h * .24, 6, C.navy); oval(0, -h * .15, 10, 5, C.navy); b(); } }; },
  lamp(k) { const c = k.pick([C.gold, C.coral, C.teal, C.pink]), h = k.n(230, 300), w = k.n(76, 104), y = -h / 2;
    return { fix: [new planck.Polygon([V(-w * .28, y), V(w * .28, y), V(w / 2, y + 60), V(-w / 2, y + 60)]), box(-4, y + 60, 8, h - 70), box(-36, -y - 10, 72, 10)], reach: [h / 2, h / 2, w / 2], draw() { seg(C.navy, 7, 0, y + 50, 0, -y - 6); rr(-36, -y - 10, 72, 10, [8, 8, 2, 2], C.navy); seg(C.navy, 3, w * .25, y + 55, w * .25, y + 82); dot(w * .25, y + 84, 4, C.coral); dot(0, y + 60, 14, C.cream); poly([[-w * .28, y], [w * .28, y], [w / 2, y + 60], [-w / 2, y + 60]], c); poly([[-w * .28, y], [-w * .1, y], [-w * .2, y + 60], [-w / 2, y + 60]], dark(c, .16)); } }; },
  gear(k) { const c = k.pick([C.blue, C.coral, C.gold, C.violet, C.teal]), n = k.i(7, 10), r = k.n(34, 58);
    return { fix: [ball(0, 0, r * 1.12)], bounce: .25, reach: [r * 1.2, r * 1.2, r * 1.2], draw() { for (let j = 0; j < n; j++) { g.save(); g.rotate(j / n * TAU); rr(-r * .17, -r * 1.22, r * .34, r * .5, 4, c); g.restore(); } dot(0, 0, r, c); g.beginPath(); g.arc(0, 0, r * .68, 0, TAU); line(dark(c, .25), 4); dot(0, 0, r * .36, C.cream); } }; },
  idea(k) { const c = k.pick([C.gold, C.gold, C.mint, C.pink]);
    return { density: .3, bounce: .35, fix: [ball(0, -14, 40), box(-16, 22, 32, 34)], reach: [54, 58, 42], draw() { svg('M0 -56C-52 -56 -52 0 -26 18Q-17 25 -17 34H17Q17 25 26 18C52 0 52 -56 0 -56Z', c); g.beginPath(); g.moveTo(-6, 32); g.lineTo(-13, -8); g.lineTo(-4, -2); g.lineTo(0, -10); g.lineTo(4, -2); g.lineTo(13, -8); g.lineTo(6, 32); line(C.navy, 3); g.beginPath(); g.arc(0, -16, 29, 3.4, 4.4); line(C.white, 5); rr(-17, 33, 34, 9, 4, C.navy); rr(-15, 43, 30, 8, 4, C.navy); rr(-8, 51, 16, 7, 3, C.navy); } }; },
  mail(k) { const c = k.pick([C.white, C.pink, C.gold, C.mint]), w = k.n(88, 124), h = w * .66, x = w / 2, y = h / 2;
    return { density: .3, fix: box(-x, -y, w, h), reach: [y, y, x], draw() { rr(-x, -y, w, h, 8, c); poly([[-x + 3, y - 3], [0, -4], [x - 3, y - 3]], dark(c, .1)); g.beginPath(); g.moveTo(-x + 5, -y + 3); g.lineTo(0, h * .13); g.lineTo(x - 5, -y + 3); g.closePath(); fill(dark(c, .22)); dot(x - 2, -y + 2, 13, C.coral); seg(C.white, 4, x - 2, -y - 4, x - 2, -y + 8); } }; },
  books(k) { const n = k.i(3, 5), b = Array.from({ length: n }, () => ({ w: k.n(92, 130), o: k.n(-9, 9), h: k.n(17, 25), c: k.pick(CLOTH.filter(q => q !== C.white)) })), T = b.reduce((a, q) => a + q.h, 0); let y = -T / 2; b.forEach(q => { q.y = y; y += q.h; });
    return { fix: b.map(q => box(-q.w / 2 + q.o, q.y, q.w, q.h)), reach: [T / 2, T / 2, 70], draw() { for (const q of b) { const x = -q.w / 2 + q.o; rr(x, q.y, q.w, q.h, [8, 2, 2, 8], q.c); rr(x + 12, q.y + 4, q.w - 12, q.h - 8, [3, 0, 0, 3], C.white); seg(dark(q.c, .4), 3, x + 5, q.y + 6, x + 5, q.y + q.h - 6); } } }; },
  briefcase(k) { const c = k.pick([C.wine, C.navy, C.coral, C.teal]), w = k.n(110, 140);
    return { density: .8, fix: [box(-w / 2, -36, w, 78), box(-20, -52, 40, 16)], reach: [52, 42, w / 2], draw() { rr(-22, -53, 44, 34, 10); line(dark(c, .3), 8); rr(-w / 2, -36, w, 78, 12, c); rr(-w / 2, -36, w, 36, [12, 12, 4, 4], mix(c, '#ffffff', .14)); rr(-11, -8, 22, 18, 5, C.gold); } }; },
  pencil(k) { const c = k.pick([C.gold, C.coral, C.blue, C.mint]), h = k.n(190, 270), y = -h / 2;
    return { density: .4, fix: [box(-14, y, 28, h - 34), new planck.Polygon([V(-14, -y - 34), V(14, -y - 34), V(0, -y)])], reach: [h / 2, h / 2, 16], draw() { rr(-14, y, 28, 26, [10, 10, 0, 0], C.pink); rr(-14, y + 20, 28, 12, 0, C.navy); rr(-14, y + 32, 28, h - 66, 0, c); rr(5, y + 32, 9, h - 66, 0, dark(c, .18)); poly([[-14, -y - 34], [14, -y - 34], [0, -y]], C.cream); poly([[-5, -y - 12], [5, -y - 12], [0, -y]], C.navy); } }; },
  cooler(k) { const c = k.pick([C.white, C.coral, C.navy]);
    return { fix: [box(-32, -20, 64, 130), new planck.Polygon([V(-14, -20), V(14, -20), V(30, -44), V(30, -108), V(-30, -108), V(-30, -44)])], reach: [108, 110, 34], draw() { svg('M-14 -14V-28Q-30 -34 -30 -48V-98Q-30 -108 -20 -108H20Q30 -108 30 -98V-48Q30 -34 14 -28V-14Z', C.peri); svg('M-14 -14V-28Q-30 -34 -30 -48V-82Q-14 -90 0 -82T30 -82V-48Q30 -34 14 -28V-14Z', C.blue); dot(-10, -56, 5, C.peri); dot(6, -68, 7, C.peri); rr(-32, -20, 64, 130, [10, 10, 4, 4], c); rr(-22, 0, 44, 38, 6, c === C.navy ? C.peri : C.navy); seg(C.coral, 7, -9, 6, -9, 15); seg(C.mint, 7, 9, 6, 9, 15); } }; },
  plant(k) { const h = k.n(58, 86), w = k.n(66, 96), c = k.pick([C.coral, C.gold, C.white, C.blue, C.pink]), st = k.i(0, 2), kind = k.pick(['monstera', 'monstera', 'oval', 'blade', 'palm', 'round']), n = kind === 'blade' ? k.i(5, 7) : k.i(4, 7), wide = kind === 'blade' ? .5 : 1.15;
    const stems = Array.from({ length: n }, (_, j) => { const a = ((j + .5) / n - .5) * 2 * wide + k.n(-.1, .1); return { a, l: k.n(100, 165) * (1.12 - Math.abs(a) * .3), s: k.n(.8, 1.25), c: mix(k.pick([C.leaf, C.leaf2, C.teal, C.leaf]), C.navy, k.n(0, .2)) }; }).sort(() => k.r() - .5);
    return { density: 1.1, fix: new planck.Polygon([V(-w / 2, -h / 2), V(w / 2, -h / 2), V(w * .36, h / 2), V(-w * .36, h / 2)]), reach: [h / 2 + 190, h / 2, 110], stems, kind, h, draw() {
      if (st === 1) { for (const q of [-1, 1]) seg(C.navy, 6, q * w * .28, h * .2, q * w * .36, h / 2 - 3); g.save(); g.scale(1, .82); } poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w * .36, h / 2], [-w * .36, h / 2]], c); poly([[w * .2, -h / 2], [w / 2, -h / 2], [w * .36, h / 2], [w * .14, h / 2]], dark(c, .15));
      if (st === 2) { g.beginPath(); for (let j = 0; j <= 8; j++) g.lineTo(-w * .42 + j * w * .105, j % 2 ? -3 : 9); line(c === C.white ? C.coral : C.navy, 5); } rr(-w / 2 - 5, -h / 2 - 6, w + 10, 16, 6, dark(c, .08)); if (st === 1) g.restore(); } }; },
};

function leaf(kind, c, s, l) { // base at 0,0 growing to -y
  const v = mix(c, '#ffffff', .3); g.scale(s, s);
  if (kind === 'monstera') { svg('M0 6C-34 14 -44 -14 -36 -30L-20 -24L-33 -39C-30 -52 -20 -60 -15 -63L-8 -46L-9 -68Q-4 -76 0 -78Q4 -76 9 -68L8 -46L15 -63C20 -60 30 -52 33 -39L20 -24L36 -30C44 -14 34 14 0 6Z', c); seg(v, 2, 0, 4, 0, -66); seg(v, 1.6, -22, -14, 0, -4, 22, -14); seg(v, 1.6, -16, -40, 0, -28, 16, -40); }
  if (kind === 'oval') { svg('M0 6C-30 -8 -24 -52 0 -72C24 -52 30 -8 0 6Z', c); svg('M0 6C30 -8 24 -52 0 -72Z', dark(c, .16)); seg(v, 1.8, 0, 6, 0, -58); }
  if (kind === 'round') { oval(0, -24, 27, 25, c); seg(v, 2, 0, 0, 0, -38); seg(v, 1.6, -13, -30, 0, -17, 13, -30); }
  if (kind === 'palm') { for (let j = -4; j <= 4; j++) { g.save(); g.rotate(j * .34); svg('M0 2C-8 -20 -7 -44 0 -62C7 -44 8 -20 0 2Z', j % 2 ? c : dark(c, .13)); g.restore(); } }
}

function prop(t, k, x, y, name) {
  const s = props[name](k), a = posing ? 0 : k.n(-.35, .35), b = addBody(t, x, y, a, s.fix, { density: s.density ?? .55, bounce: s.bounce });
  t.box = s.reach;
  if (!s.stems) { t.draw = () => at(b, s.draw); return; }
  const blade = s.kind === 'blade';
  const st = s.stems.map((q, j) => { const f = hang(t, b, (j / (s.stems.length - 1) - .5) * 22, -s.h / 2 + 4, q.a, blade ? capsule(0, -q.l, 26, 10) : [capsule(0, -q.l, 10, 8), ball(0, -q.l - 28 * q.s, 24 * q.s)], q.a - 1.1, q.a + 1.1, { density: .06, ghost: true, spin: 2 }); f.rest = q.a; f.joint.setMaxMotorTorque(14 * f.getMass()); return [f, q, j]; });
  t.bodies = [...st.map(q => q[0]), b]; t.stems = st.map(q => q[0]);
  t.draw = () => { for (const [f, q] of st) { // the stem leaves the pot upright and bends towards its leaf
      const p0 = pt(b, f.joint.getLocalAnchorA().x * U, -s.h / 2 + 6), p1 = pt(b, f.joint.getLocalAnchorA().x * U, -s.h / 2 - q.l * .45), p2 = pt(f, 0, -q.l);
      if (blade) { const z = noodle(p0, lerp(p1, pt(f, 0, -q.l * .5), .7), p2, 20, 30, 3, .9); tube(z, 0, 1); fill(q.c); g.beginPath(); for (let v = .05; v < .85; v += .1) { const e = z.p(v); g.lineTo(e.x, e.y); } line(mix(q.c, C.gold, .5), 4); continue; }
      g.beginPath(); g.moveTo(p0.x, p0.y); g.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y); line(dark(q.c, .15), 5);
      g.save(); g.translate(p2.x, p2.y); g.rotate(f.getAngle() + (f.getAngle() - b.getAngle()) * .35); leaf(s.kind, q.c, q.s); g.restore(); }
    at(b, s.draw); };
}

/* ───────── building, holding, posing ───────── */
function build(kind, seed, x, y, k = kit(seed)) {
  const t = { kind, seed, group: ++group, bodies: [], born: performance.now(), x, y };
  kind === 'person' ? person(t, k, x, y) : prop(t, k, x, y, kind);
  if (posing) t.bodies.forEach(b => damp(b, true));
  things.push(t); return t;
}
// Posing keeps the joints but swaps gravity for thick air: parts stay where they are put,
// and the trunk resists more than the limbs, so moving a hand moves the arm first.
function damp(b, on) { b.setLinearDamping(on ? (b.heavy && !b.held ? 260 : 25) : .05); b.setAngularDamping(on ? (b.heavy && !b.held ? 260 : 25) : 2.2); }
const still = () => things.forEach(t => t.bodies.forEach(b => { b.setLinearVelocity(new planck.Vec2(0, 0)); b.setAngularVelocity(0); }));
// Plant stems are hinges that steer back to their resting angle; tiny changes are skipped so they can sleep.
function springs() { if (!posing) for (const t of things) if (t.stems) for (const f of t.stems) if (f.isAwake()) { const v = (f.rest - f.joint.getJointAngle()) * 10; if (Math.abs(v - f.joint.getMotorSpeed()) > .15) f.joint.setMotorSpeed(v); } }

// What is under the pointer? Front things first; `slop` forgives near misses.
function pickAt(p, slop) {
  for (const r of [0, slop * .5, slop]) for (let i = things.length; i--;) { const t = things[i];
    for (let j = t.bodies.length; j--;) for (let f = t.bodies[j].getFixtureList(); f; f = f.getNext())
      for (let a = 0; a < (r ? 8 : 1); a++) if (f.testPoint(V(p.x + Math.cos(a * TAU / 8) * r, p.y + Math.sin(a * TAU / 8) * r))) return { t, b: t.bodies[j] }; }
}
// Pin a body to a point in space with a soft spring, at exactly the spot that was grabbed.
function pin(t, b, p) {
  const mass = t.bodies.reduce((a, q) => a + q.getMass(), 0);
  const j = world.createJoint(new planck.MouseJoint({ maxForce: mass * (posing ? 9000 : 900), frequencyHz: posing ? 14 : 7, dampingRatio: .9 }, world.ground, b, V(p.x, p.y)));
  t.bodies.forEach(q => q.setAwake(true)); b.held = (b.held || 0) + 1; if (posing) t.bodies.forEach(q => damp(q, true));
  return j;
}
function unpin(j, b) { world.destroyJoint(j); b.held--; }
