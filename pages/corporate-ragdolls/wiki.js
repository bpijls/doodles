/* The wiki behind the guide. Each entry explains one idea, with a live figure.
     on    what it builds on (other entries; "Leads to" is worked out from this)
     used  the parts of the guide that rely on it
     ctl   controls: ['r', id, label, min, max, step, value] slider, ['c', id, label, on] checkbox, ['b', id, label] button
     math  formulas as [TeX, plain version]; sym explains the symbols, with $TeX$ in the text
     fig   makes the figure when the page opens
   In the texts, [[id|words]] is a link to another entry and [[#id|words]] to a part of the guide. */
const val = id => +$('w-' + id).value, ticked = id => $('w-' + id).checked, press = (id, fn) => { $('w-' + id).onclick = fn; };
const say = m => { const e = $('w-say'); if (e.textContent !== m) e.textContent = m; };
const rad = d => d * Math.PI / 180, deg = r => Math.round(r * 180 / Math.PI), sum = (a, b) => ({ x: a.x + b.x, y: a.y + b.y }), len = a => Math.hypot(a.x, a.y), to = (a, b) => ({ x: b.x - a.x, y: b.y - a.y }), times = (a, k) => ({ x: a.x * k, y: a.y * k });
const SOFT = '#1f1b4d44', TEAL = C.teal;
// A figure with points you can drag. The arrow keys move the last one.
const sketch = o => { const d = o.draw; if (o.pts) Object.assign(o, { draw(t) { place(this, o.pts); d.call(this, t); if (!o.bare) o.pts.forEach(q => handle(q, this)); }, grab: (p, s) => near(p, o.pts, s), move(q, p) { put(this, q, p); }, key(x, y) { const q = o.pts.at(-1); put(this, q, { x: q.x + x, y: q.y + y }); } }); return figure('wfig', o.H || 560, o); };
const at2 = (u, v) => ({ u, v });

const WIKI = {
/* ───────── numbers and directions ───────── */
lerp: { t: 'Lerp', s: 'Going part of the way from one value to another.', on: [], used: ['generation', 'mesh', 'paint'],
  ctl: [['r', 't', 'How far', 0, 1, .01, .35]],
  html: `<p class="try">Slide from 0 to 1. Drag the two ends.</p>
<p><b>Lerp</b> is short for linear interpolation: start at one value and go part of the way to another. At 0 you are at the start, at 1 at the end, at 0.5 exactly halfway.</p>
<p>It works on anything made of numbers. The dot in the figure blends three things with the same <b>t</b>: its place, its size and its colour. A colour is just three numbers, for red, green and blue.</p>
<p>The app uses it everywhere. An arm length is a lerp between the shortest and the longest arm, with a [[random|random number]] as t. The darker shade of a far leg is a lerp towards navy. And lerps of lerps make [[bezier|curves]].</p>`,
  math: [[String.raw`\operatorname{lerp}(a,b,t)=a+(b-a)\,t=(1-t)\,a+t\,b`, `lerp(a, b, t) = a + (b − a)·t = (1 − t)·a + t·b`]],
  sym: String.raw`Both forms are the same. The second one shows the mix: a share of b and the rest of a.`,
  code: `const lerp = (a, b, t) => a + (b - a) * t;

// an arm of 89
lerp(74, 104, 0.5);

// the same, for red, green and blue
mix(shirt, navy, 0.22);`,
  fig: () => sketch({ pts: [at2(.16, .66), at2(.84, .32)], draw() { const [a, b] = this.pts, t = val('t'), p = lerp(a, b, t), c = mix(C.gold, C.wine, t); seg(SOFT, 5, a.x, a.y, b.x, b.y); for (let i = 1; i < 10; i++) { const q = lerp(a, b, i / 10); dot(q.x, q.y, 4, '#1f1b4d77'); } dot(p.x, p.y, 26 + 44 * t, c); text('0', a.x, a.y + 44, this); text('1', b.x, b.y + 44, this); say(`t = ${t.toFixed(2)}: ${Math.round((1 - t) * 100)}% of the start and ${Math.round(t * 100)}% of the end.`); } }) },

easing: { t: 'Easing', s: 'Bending a straight change into one that starts and stops gently.', on: ['lerp'], used: ['mesh'],
  ctl: [['r', 't', 'How far', 0, 1, .01, .3], ['c', 'soft', 'Ease', true]],
  html: `<p class="try">Switch easing off and look at the middle of the limb.</p>
<p>A [[lerp|lerp]] changes at a constant pace and stops abruptly. <b>Easing</b> first bends the t itself: slow at the start, quick in the middle, slow at the end. The start and end values stay the same.</p>
<p>The best-known version is called <b>smoothstep</b>. Every noodle limb uses it for its width, going from shoulder to elbow and from elbow to wrist. With a plain lerp you would see a kink at the elbow, where one slope suddenly becomes another.</p>
<p>The same idea makes movement look natural. New characters pop in with an easing that shoots slightly past full size and comes back.</p>`,
  math: [[String.raw`s(t)=3t^2-2t^3`, `s(t) = 3t² − 2t³`], [String.raw`s'(t)=6t\,(1-t)`, `s′(t) = 6t(1 − t)`]],
  sym: String.raw`The second line is the slope. It is zero at $0$ and at $1$, which is why the change starts and stops gently.`,
  code: `// smoothstep
const ease = t => t * t * (3 - 2 * t);

const width =
  lerp(elbowWidth, wristWidth, ease(t));`,
  fig: () => sketch({ draw() { const q = ticked('soft') ? t => t * t * (3 - 2 * t) : t => t, W = this.W, w = [150, 60, 130], N = 60, L = [], R = [], x0 = 60, x1 = W - 60;
    for (let i = 0; i <= N; i++) { const t = i / N, s = t < .5 ? t * 2 : t * 2 - 1, v = (t < .5 ? lerp1(w[0], w[1], q(s)) : lerp1(w[1], w[2], q(s))) / 2, x = lerp1(x0, x1, t); L.push([x, 130 - v]); R.push([x, 130 + v]); } poly([...L, ...R.reverse()], C.coral);
    const bx = W / 2 - 130, by = 500, z = 230; seg(SOFT, 3, bx, by - z, bx, by, bx + 260, by); const P = []; for (let i = 0; i <= 40; i++) P.push(bx + i / 40 * 260, by - q(i / 40) * z); seg(C.blue, 6, ...P);
    const t = val('t'), p = { x: bx + t * 260, y: by - q(t) * z }; dash(NAVY, 3, p.x, by, p.x, p.y, bx, p.y); dot(p.x, p.y, 12, C.gold); text('t goes in', bx + 130, by + 36, this); say(`t = ${t.toFixed(2)} becomes ${q(t).toFixed(2)}.`); } }) },

vector: { t: 'Vectors', s: 'An arrow: how far and which way, stored as two numbers.', on: [], used: ['mesh', 'collision'],
  ctl: [['c', 'unit', 'Make both one step long', false]],
  html: `<p class="try">Drag the tips of the two arrows.</p>
<p>A <b>vector</b> is an arrow without a fixed place. Two numbers describe it: how far to the right, and how far down. (On a screen, y grows downwards.) The same two numbers can also mean a point: the arrow from the corner of the canvas to that spot.</p>
<p><b>Adding</b> two vectors is walking one after the other. Gravity plus a throw, or a point on a limb plus a step sideways: always a sum. The <b>length</b> comes from Pythagoras.</p>
<p>Often only the direction matters. Divide a vector by its own length and you get a <b>unit vector</b>, exactly one step long. Multiply that by half the width of an arm and you know where its edge is.</p>`,
  math: [[String.raw`\vec a+\vec b=\begin{pmatrix}a_x+b_x\\a_y+b_y\end{pmatrix}`, `a + b = (ax + bx, ay + by)`], [String.raw`|\vec a|=\sqrt{a_x^2+a_y^2}\qquad\hat a=\frac{\vec a}{|\vec a|}`, `|a| = √(ax² + ay²),   â = a / |a|`]],
  sym: String.raw`An arrow on top means a vector, bars mean its length, and a hat means a unit vector.`,
  code: `const add = (a, b) => ({
  x: a.x + b.x,
  y: a.y + b.y
});

// √(x² + y²)
const length = a => Math.hypot(a.x, a.y);
const unit = a => ({
  x: a.x / length(a),
  y: a.y / length(a)
});`,
  fig: () => sketch({ pts: [at2(.62, .7), at2(.36, .3)], draw() { const o = { x: this.W * .24, y: 440 }; let a = to(o, this.pts[0]), b = to(o, this.pts[1]); if (ticked('unit')) { a = times(a, 90 / (len(a) || 1)); b = times(b, 90 / (len(b) || 1)); } const c = sum(a, b); dash(SOFT, 4, o.x + a.x, o.y + a.y, o.x + c.x, o.y + c.y, o.x + b.x, o.y + b.y); arrow(o, sum(o, c), C.violet, 9); arrow(o, sum(o, a), C.coral, 9); arrow(o, sum(o, b), TEAL, 9); dot(o.x, o.y, 8, NAVY); const f = v => `(${Math.round(v.x)}, ${Math.round(v.y)})`; say(ticked('unit') ? 'Only the directions are left. Both arrows are now one step long.' : `Red ${f(a)} plus green ${f(b)} is purple ${f(c)}, with a length of ${Math.round(len(c))}.`); } }) },

dot: { t: 'Dot product', s: 'One number that tells how far one arrow goes along another.', on: ['vector'], used: ['collision'],
  html: `<p class="try">Drag the red arrow around the green one.</p>
<p>The <b>dot product</b> answers a simple question: if I walk along the red arrow, how far do I get in the green direction? It is the length of the red arrow’s shadow on the green line.</p>
<p>Same direction: a large number. At a right angle: exactly zero. Backwards: negative. The calculation is just two multiplications and a sum, provided the green arrow is a [[vector|unit vector]].</p>
<p>The lamp in [[#collision|the collision test]] is nothing but this. The shadow of a block runs from the smallest to the largest dot product of its corners.</p>`,
  math: [[String.raw`\vec a\cdot\vec b=a_xb_x+a_yb_y=|\vec a|\,|\vec b|\cos\theta`, `a · b = ax·bx + ay·by = |a||b| cos θ`]],
  sym: String.raw`$\theta$ is the angle between the arrows. If $\vec b$ is one step long, what is left is exactly the length of the shadow.`,
  code: `const dot = (a, b) => a.x * b.x + a.y * b.y;

// the shadow of a block on a direction
const all = corners.map(c => dot(c, direction));
const from = Math.min(...all);
const to = Math.max(...all);`,
  fig: () => sketch({ pts: [at2(.82, .62), at2(.6, .2)], draw() { const o = { x: this.W * .4, y: 330 }, d = to(o, this.pts[0]), a = to(o, this.pts[1]), n = times(d, 1 / (len(d) || 1)), k = a.x * n.x + a.y * n.y, s = sum(o, times(n, k)); seg(SOFT, 4, o.x - n.x * 900, o.y - n.y * 900, o.x + n.x * 900, o.y + n.y * 900); seg(k < 0 ? C.pink : C.gold, 20, o.x, o.y, s.x, s.y); dash(NAVY, 3, this.pts[1].x, this.pts[1].y, s.x, s.y); arrow(o, this.pts[0], TEAL, 8); arrow(o, this.pts[1], C.coral, 8); say(`The shadow is ${Math.round(k)} long. ` + (Math.abs(k) < 8 ? 'The arrows are at a right angle.' : k > 0 ? 'Both point more or less the same way.' : 'Negative: red points backwards.')); } }) },

normal: { t: 'Normals', s: 'The direction straight out from a line or a side.', on: ['vector', 'lerp'], used: ['mesh', 'collision'],
  ctl: [['r', 't', 'Walk along the line', 0, 1, .01, .3]],
  html: `<p class="try">Walk along the line, and drag its three points.</p>
<p>The <b>tangent</b> is the direction in which a line is heading. The <b>normal</b> is at a right angle to it: straight out. In two dimensions you get one from the other with a trick that needs no angles: swap x and y, and flip one sign.</p>
<p>To find the tangent, the app looks a tiny bit back and a tiny bit ahead along the curve and draws an arrow between those two points.</p>
<p>[[#mesh|Noodle limbs]] step along the normal to both sides to find their outline. [[#collision|Collision tests]] use the normals of all sides as lamp directions.</p>`,
  math: [[String.raw`\hat t\approx\frac{\vec p(t+\varepsilon)-\vec p(t-\varepsilon)}{|\vec p(t+\varepsilon)-\vec p(t-\varepsilon)|}`, `tangent ≈ (p(t+ε) − p(t−ε)) / its length`], [String.raw`\hat n=\begin{pmatrix}-\hat t_y\\ \hat t_x\end{pmatrix}\qquad\hat t\cdot\hat n=0`, `n = (−ty, tx),   t · n = 0`]],
  sym: String.raw`$\varepsilon$ is a tiny step. The dot product of zero says that the two are at a right angle.`,
  code: `const a = curve(t - 0.01), b = curve(t + 0.01);
const tangent = unit(subtract(b, a));

// a quarter turn
const normal = { x: -tangent.y, y: tangent.x };`,
  fig: () => sketch({ pts: [at2(.14, .3), at2(.5, 1), at2(.86, .24)].map((p, i) => i === 1 ? at2(.5, .9) : p), draw() { const [a, b, c] = this.pts, q = t => lerp(lerp(a, b, t), lerp(b, c, t), t), P = []; for (let i = 0; i <= 50; i++) { const p = q(i / 50); P.push(p.x, p.y); } seg(C.peri, 12, ...P); const t = val('t'), p = q(t), d = to(q(t - .01), q(t + .01)), l = len(d) || 1, T = times(d, 110 / l), N = { x: -T.y, y: T.x }; arrow(p, sum(p, times(N, -1)), C.gold, 7); arrow(p, sum(p, N), C.coral, 8); arrow(p, sum(p, T), TEAL, 8); dot(p.x, p.y, 10, NAVY); say('Green is the tangent. Red is the normal, yellow the same arrow to the other side.'); } }) },

cross: { t: 'Which side?', s: 'One number that tells whether a point is left or right of a line.', on: ['vector'], used: ['cloth'],
  html: `<p class="try">Drag the third point across the line.</p>
<p>You walk from the first point to the second. Is the third one on your left or on your right? The <b>cross product</b> answers with a single number. Its sign is the side. Zero means exactly on the line.</p>
<p>The size has a meaning too: it is twice the area of the coloured triangle. Flip the triangle over and the area becomes negative.</p>
<p>A computer that can only compare numbers can suddenly say “this corner turns left”. That is all you need to wrap [[hull|a rubber band]] around a set of points, or to [[convex|find dents]].</p>`,
  math: [[String.raw`\begin{aligned}(\vec b-\vec a)\times(\vec c-\vec a)=\ &(b_x-a_x)(c_y-a_y)\\ -\ &(b_y-a_y)(c_x-a_x)\end{aligned}`, `(b − a) × (c − a) = (bx − ax)(cy − ay) − (by − ay)(cx − ax)`]],
  sym: String.raw`The result is plus or minus twice the area of the triangle.`,
  code: `const side = (a, b, c) =>
  (b.x - a.x) * (c.y - a.y) -
  (b.y - a.y) * (c.x - a.x);

// on a screen: a turn to the right
side(a, b, c) > 0`,
  fig: () => sketch({ pts: [at2(.18, .74), at2(.66, .44), at2(.42, .2)], draw() { const [a, b, c] = this.pts, k = turn(a, b, c), d = to(a, b), l = len(d) || 1; dash(SOFT, 4, a.x - d.x / l * 900, a.y - d.y / l * 900, a.x + d.x / l * 900, a.y + d.y / l * 900); g.globalAlpha = .55; poly([[a.x, a.y], [b.x, b.y], [c.x, c.y]], k > 0 ? C.gold : C.violet); g.globalAlpha = 1; arrow(a, b, NAVY, 8); arrow(b, c, k > 0 ? C.gold : C.violet, 8); say(Math.abs(k) < 1500 ? 'Almost zero: the three points are in line.' : `${Math.round(k)}: a turn to the ${k > 0 ? 'right' : 'left'}.`); } }) },

/* ───────── turning and moving shapes ───────── */
angle: { t: 'Angles, sine and cosine', s: 'Translating between a turn and a position.', on: ['vector'], used: ['kinematics'],
  ctl: [['r', 'a', 'Angle', 0, 360, 1, 40]],
  html: `<p class="try">Send the dot around the circle.</p>
<p>Walk around a circle with a radius of 1. At any angle, the <b>cosine</b> is how far right you are, and the <b>sine</b> how far down. That is all they are: a translation from a turn to a [[vector|direction]].</p>
<p><b>atan2</b> translates back: give it an arrow, and it tells you the angle. The app uses it to find out which way a hand or a pointer is.</p>
<p>Computers count angles in <b>radians</b>: the distance walked along that circle. A full turn is $2\\pi|2π$, about $6.28$. Because y points down on a screen, angles grow clockwise.</p>`,
  math: [[String.raw`\vec d=\begin{pmatrix}\cos\theta\\ \sin\theta\end{pmatrix}\qquad\theta=\operatorname{atan2}(d_y,d_x)`, `d = (cos θ, sin θ),   θ = atan2(dy, dx)`], [String.raw`360^\circ=2\pi\ \text{radians}`, `360° = 2π radians`]],
  sym: ``,
  code: `// from an angle to a direction
const x = Math.cos(angle);
const y = Math.sin(angle);

// and back
const angle = Math.atan2(y, x);

const radians = degrees * Math.PI / 180;`,
  fig: () => sketch({ draw() { const a = rad(val('a')), o = { x: this.W / 2, y: 280 }, R = 205, p = { x: o.x + Math.cos(a) * R, y: o.y + Math.sin(a) * R }; g.beginPath(); g.arc(o.x, o.y, R, 0, TAU); line(SOFT, 4); seg(SOFT, 3, o.x - 250, o.y, o.x + 250, o.y); seg(SOFT, 3, o.x, o.y - 250, o.x, o.y + 250); g.beginPath(); g.arc(o.x, o.y, R, 0, a); line(C.gold, 9); seg(TEAL, 9, o.x, o.y, p.x, o.y); seg(C.coral, 9, p.x, o.y, p.x, p.y); arrow(o, p, NAVY, 5); dot(p.x, p.y, 13, NAVY); say(`${val('a')}° is ${a.toFixed(2)} radians. Cosine (green) ${Math.cos(a).toFixed(2)}, sine (red) ${Math.sin(a).toFixed(2)}.`); } }) },

rotation: { t: 'Rotation', s: 'Turning every point of a shape around a fixed spot.', on: ['angle', 'vector'], used: ['ragdoll', 'kinematics'],
  ctl: [['r', 'a', 'Turn', -180, 180, 1, 35]],
  html: `<p class="try">Turn the briefcase and follow its marked corner.</p>
<p>To turn a shape, you turn its corners. Each corner says: “I am so far along the x-axis and so far along the y-axis.” So turn the two <b>axes</b>, and walk the same distances along the new ones. That is what the dark red and green arrows show.</p>
<p>The turned x-axis points to $(\\cos\\theta,\\ \\sin\\theta)|(cos θ, sin θ)$. The turned y-axis is its [[normal|normal]]: $(-\\sin\\theta,\\ \\cos\\theta)|(−sin θ, cos θ)$. Add the two walks and you have the famous formula. Written as a little table of four numbers, it is called a <b>rotation matrix</b>.</p>
<p>Every point turns around the <b>pivot</b>, the point with coordinates (0, 0). For a forearm that is the elbow.</p>`,
  math: [[String.raw`\vec p\,'=\underbrace{\begin{pmatrix}\cos\theta&-\sin\theta\\ \sin\theta&\cos\theta\end{pmatrix}}_{R(\theta)}\begin{pmatrix}p_x\\p_y\end{pmatrix}`, `p′ = (px·cos θ − py·sin θ, px·sin θ + py·cos θ)`]],
  sym: String.raw`Read the matrix by column: the first is the turned x-axis, the second the turned y-axis.`,
  code: `const c = Math.cos(angle), s = Math.sin(angle);
const turned = {
  // p.x along the new x-axis (c, s)
  x: p.x * c - p.y * s,
  // p.y along the new y-axis (-s, c)
  y: p.x * s + p.y * c
};`,
  fig: () => sketch({ draw() { this.bag ??= props.briefcase(kit(3)); const a = rad(val('a')), o = { x: this.W / 2, y: 290 }, k = 2.6, p = { x: 52 * k, y: 40 * k }, X = { x: Math.cos(a) * p.x, y: Math.sin(a) * p.x }, Y = { x: -Math.sin(a) * p.y, y: Math.cos(a) * p.y }, q = sum(o, sum(X, Y)); g.save(); g.translate(o.x, o.y); g.globalAlpha = .18; g.scale(k, k); this.bag.draw(); g.restore(); g.save(); g.translate(o.x, o.y); g.rotate(a); g.scale(k, k); this.bag.draw(); g.restore(); g.setLineDash([4, 12]); g.beginPath(); g.arc(o.x, o.y, len(p), Math.min(Math.atan2(p.y, p.x), Math.atan2(p.y, p.x) + a), Math.max(Math.atan2(p.y, p.x), Math.atan2(p.y, p.x) + a)); line(NAVY, 3); g.setLineDash([]); arrow(o, sum(o, X), '#fff', 15); arrow(o, sum(o, X), C.wine, 8); arrow(sum(o, X), q, '#fff', 15); arrow(sum(o, X), q, TEAL, 8); dot(o.x, o.y, 10, NAVY); dot(q.x, q.y, 13, NAVY); dot(q.x, q.y, 8, C.gold); say(`The corner (${Math.round(p.x)}, ${Math.round(p.y)}) moves to (${Math.round(q.x - o.x)}, ${Math.round(q.y - o.y)}).`); } }) },

transform: { t: 'Transformations', s: 'Moving, turning and scaling, and why the order matters.', on: ['rotation', 'vector'], used: ['ragdoll', 'paint'],
  ctl: [['r', 'm', 'Move', 0, 220, 1, 170], ['r', 'a', 'Turn', -180, 180, 1, 40], ['r', 'k', 'Size', .4, 1.8, .05, 1], ['c', 'first', 'Move first, then turn', false]],
  html: `<p class="try">Set a move and a turn. Then swap the order.</p>
<p>A <b>transformation</b> places a shape in the world: scale it, [[rotation|turn]] it, move it. The shape itself is described once, around its own origin. This is its <b>local</b> space. After the transformation it lives in <b>world</b> space.</p>
<p>The order matters. Turn first and then move, and the mug spins on the spot it is taken to. Move first and then turn, and it swings around the origin like the hand of a clock.</p>
<p>This keeps drawing simple. A face is drawn with the nose always pointing right and the head always upright. The transformation of the head block does the rest. Going the other way, from world to local, is how the app knows which spot on an arm you grabbed. Stack transformations and you get [[skeleton|a skeleton]].</p>`,
  math: [[String.raw`\vec p_{\text{world}}=s\,R(\theta)\,\vec p_{\text{local}}+\vec m`, `p_world = s · R(θ) · p_local + m`], [String.raw`\vec p_{\text{local}}=\tfrac1s\,R(-\theta)\,(\vec p_{\text{world}}-\vec m)`, `p_local = 1/s · R(−θ) · (p_world − m)`]],
  sym: String.raw`$s$ is the size, $R$ the rotation and $\vec m$ the move. Moving first gives $R(\theta)(\vec p+\vec m)$, and that is something else.`,
  code: `function toWorld(p) {
  p = scale(p, size);
  p = rotate(p, angle);
  return add(p, position);
}

// everything undone, in reverse order
function toLocal(p) {
  p = subtract(p, position);
  p = rotate(p, -angle);
  return scale(p, 1 / size);
}

// the canvas can do it for you
ctx.translate(x, y);
ctx.rotate(angle);

// always drawn around (0, 0)
drawMug();`,
  fig: () => sketch({ draw() { this.cup ??= props.mug(kit(4)); const o = { x: this.W * .36, y: 280 }, m = val('m'), a = rad(val('a')), k = val('k') * 1.7, first = ticked('first'); seg(SOFT, 3, 0, o.y, this.W, o.y); seg(SOFT, 3, o.x, 0, o.x, 560); g.save(); g.translate(o.x, o.y); g.globalAlpha = .2; g.scale(1.7, 1.7); this.cup.draw(); g.restore(); g.save(); g.translate(o.x, o.y); if (first) { g.setLineDash([4, 12]); g.beginPath(); g.arc(0, 0, m, Math.min(0, a), Math.max(0, a)); line(C.gold, 5); g.setLineDash([]); g.rotate(a); g.translate(m, 0); } else { dash(C.gold, 5, 0, 0, m, 0); g.translate(m, 0); g.rotate(a); } g.scale(k, k); this.cup.draw(); arrow({ x: 0, y: 0 }, { x: 62, y: 0 }, C.wine, 4); arrow({ x: 0, y: 0 }, { x: 0, y: 62 }, TEAL, 4); g.restore(); dot(o.x, o.y, 9, NAVY); say(first ? 'Moved first, then turned around the origin.' : 'Turned on its own spot first, then moved.'); } }) },

skeleton: { t: 'Hierarchical skeletons', s: 'Bones that carry other bones, each placed relative to its parent.', on: ['transform'], used: ['kinematics', 'posing', 'ragdoll'],
  ctl: [['r', 's', 'Shoulder', -170, 60, 1, -20], ['r', 'e', 'Elbow', -140, 0, 1, -50], ['r', 'w', 'Wrist', -60, 60, 1, 20], ['c', 'ax', 'Show each bone’s own axes', true]],
  html: `<p class="try">Turn only the shoulder. Everything after it comes along.</p>
<p>A skeleton is a <b>tree</b>. The chest is the parent of the upper arm, which is the parent of the forearm, which is the parent of the hand. Each bone stores only its own angle, relative to its parent. The elbow says “bent by 50 degrees” and doesn’t care what the shoulder does.</p>
<p>To find where the hand is, you walk down the tree and stack the [[transform|transformations]]: first the shoulder’s, then the elbow’s, then the wrist’s. The angles simply add up. Going from angles to positions like this is <b>forward kinematics</b>. Going back is [[#kinematics|inverse kinematics]].</p>
<p>The app uses the tree once, to build a new character in its starting pose. After that it lets go of the hierarchy: the physics gives each block its own place in the world, and hinges hold them together. That is why you can pull a hand and the chest follows. In a pure tree, a child never moves its parent.</p>`,
  math: [[String.raw`\Theta_i=\theta_1+\theta_2+\dots+\theta_i`, `Θi = θ1 + θ2 + … + θi`], [String.raw`\vec p_{i+1}=\vec p_i+L_i\begin{pmatrix}\cos\Theta_i\\ \sin\Theta_i\end{pmatrix}`, `p(i+1) = p(i) + Li · (cos Θi, sin Θi)`]],
  sym: String.raw`$\theta_i$ is the angle of bone $i$ relative to its parent, $\Theta_i$ its angle in the world, and $L_i$ its length.`,
  code: `// the arms and the legs come in pairs
chest
├─ upper arm ─ forearm ─ hand
├─ hips ─ thigh ─ shin ─ foot
└─ head

function place(bone, parent) {
  bone.angle = parent.angle + bone.localAngle;
  const step = rotate(bone.offset, parent.angle);
  bone.position = add(parent.position, step);
  for (const child of bone.children)
    place(child, bone);
}`,
  fig: () => sketch({ draw() { const o = { x: this.W * .3, y: 300 }, a = [rad(val('s')), rad(val('e')), rad(val('w'))], L = [165, 145, 70], J = [o], A = []; let t = 0; a.forEach((q, i) => { t += q; A.push(t); J.push({ x: J[i].x + Math.cos(t) * L[i], y: J[i].y + Math.sin(t) * L[i] }); });
    tube(noodle({ x: o.x - 50, y: o.y - 34 }, { x: o.x - 48, y: o.y + 120 }, { x: o.x - 48, y: 640 }, 140, 112, 140), 0, 1); fill(C.gold); seg('#c9764f', 28, o.x - 46, o.y - 92, o.x - 46, o.y - 116); dot(o.x - 44, o.y - 138, 32, '#c9764f'); svg(`M${o.x - 77} ${o.y - 134}q-6 -44 34 -44 38 0 34 30 -24 -8 -44 -2 -8 14 -24 16z`, NAVY);
    const z = noodle(J[0], J[1], J[2], 54, 48, 28, .45); seg('#c9764f', 24, J[2].x, J[2].y, J[3].x - Math.cos(A[2]) * 25, J[3].y - Math.sin(A[2]) * 25); for (let j = -1.5; j < 2; j++) seg('#c9764f', 9, J[2].x + Math.cos(A[2]) * 40 - Math.sin(A[2]) * j * 7, J[2].y + Math.sin(A[2]) * 40 + Math.cos(A[2]) * j * 7, J[3].x - Math.sin(A[2]) * j * 10, J[3].y + Math.cos(A[2]) * j * 10); tube(z, 0, 1); fill('#c9764f'); tube(z, 0, .94, 2, 1, 0); fill(C.blue); seg('#ffffffaa', 4, ...J.flatMap(q => [q.x, q.y]));
    if (ticked('ax')) A.forEach((q, i) => { const c = Math.cos(q) * 56, s = Math.sin(q) * 56; arrow(J[i], { x: J[i].x - s, y: J[i].y + c }, TEAL, 6); arrow(J[i], { x: J[i].x + c, y: J[i].y + s }, C.coral, 6); }); J.slice(0, 3).forEach(q => dot(q.x, q.y, 9, C.gold)); say(`The hand points to ${val('s')} + ${val('e')} + ${val('w')} = ${val('s') + val('e') + val('w')}°.`.replace(/\+ -/g, '− ').replace(/= -/, '= −')); } }) },

cosines: { t: 'The law of cosines', s: 'Three sides of a triangle give you its angles.', on: ['angle', 'dot'], used: ['kinematics'],
  html: `<p class="try">Drag the corners, and look for the right angle.</p>
<p>Everyone remembers Pythagoras: $a^2+b^2=c^2|a² + b² = c²$, but only for a right angle. The <b>law of cosines</b> is the version for every triangle. It adds one correction, which is zero at 90 degrees.</p>
<p>Turn the formula around, and three lengths give you an angle. This is what an arm needs. The upper arm and the forearm have a fixed length, and the distance to the coffee can be measured. So the bend of the elbow is known.</p>
<p>If the coffee is too far away, the formula asks for a cosine larger than 1. That doesn’t exist, which is the mathematical way to say “out of reach”. More bones than two? Then there are endless solutions, and you need [[fabrik|another approach]].</p>`,
  math: [[String.raw`c^2=a^2+b^2-2ab\cos\gamma`, `c² = a² + b² − 2ab·cos γ`], [String.raw`\gamma=\arccos\frac{a^2+b^2-c^2}{2ab}`, `γ = arccos((a² + b² − c²) / 2ab)`]],
  sym: String.raw`$\gamma$ is the angle opposite side $c$: the elbow.`,
  code: `// c² = a² + b² − 2ab · cos(C), turned around:
const C = Math.acos((a*a + b*b - c*c) / (2*a*b));`,
  fig: () => sketch({ pts: [at2(.2, .3), at2(.8, .4), at2(.42, .8)], draw() { const [p, q, r] = this.pts, a = len(to(r, p)), b = len(to(r, q)), c = len(to(p, q)), G = Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - c * c) / (2 * a * b)))); poly([[p.x, p.y], [q.x, q.y], [r.x, r.y]], '#ffffff'); seg(C.blue, 14, p.x, p.y, r.x, r.y, q.x, q.y); dash(C.coral, 6, p.x, p.y, q.x, q.y); let s = Math.atan2(p.y - r.y, p.x - r.x), e = Math.atan2(q.y - r.y, q.x - r.x), k = ((e - s) % TAU + TAU) % TAU; if (k > Math.PI) { s = e; k = TAU - k; } g.beginPath(); g.arc(r.x, r.y, 52, s, s + k); line(C.gold, 9); const m = (u, v, n, o) => { const h = lerp(u, v, .5), d = to(u, v), l = len(d) || 1; text(n, h.x - d.y / l * o, h.y + d.x / l * o + 6, this); }; m(p, r, 'a', 32); m(r, q, 'b', 32); m(p, q, 'c', -32); say(`a = ${Math.round(a)}, b = ${Math.round(b)}, c = ${Math.round(c)}. The elbow is at ${deg(G)}°${Math.abs(deg(G) - 90) < 2 ? ': Pythagoras!' : '.'}`); } }) },

fabrik: { t: 'Reaching with many bones', s: 'Solving inverse kinematics by dragging a chain back and forth.', on: ['skeleton', 'lerp', 'constraints'], used: ['kinematics', 'posing'],
  ctl: [['r', 'n', 'Bones', 2, 12, 1, 6], ['r', 'k', 'Rounds', 1, 12, 1, 6]],
  html: `<p class="try">Drag the target. Then lower the number of rounds.</p>
<p>With two bones there is [[cosines|a formula]]. With more, there are endless ways to reach a point. A popular method, called <b>FABRIK</b>, doesn’t calculate angles at all.</p>
<p>Put the last bone on the target, and pull the others behind it like a string of beads, each at its own length. Now the shoulder has come loose. So put the shoulder back, and pull the chain the other way. Repeat. After a few rounds both ends are where they should be.</p>
<p>This is an example of a powerful idea: fix one thing at a time and go round until it settles. The [[constraints|physics solver]] does the same with hinges. The app doesn’t use FABRIK. It poses with that solver instead, which can handle a whole body with [[#posing|several hands pulling]].</p>`,
  math: [[String.raw`\vec p_i\leftarrow\vec p_{i+1}+L\,\frac{\vec p_i-\vec p_{i+1}}{|\vec p_i-\vec p_{i+1}|}`, `p(i) ← p(i+1) + L · (direction from p(i+1) to p(i))`]],
  sym: String.raw`Put joint $i$ back at distance $L$ from its neighbour, in the direction where it already was.`,
  code: `for (let round = 0; round < rounds; round++) {
  // from the hand back
  joints[n] = target;
  for (let i = n - 1; i >= 0; i--)
    joints[i] = follow(joints[i + 1], joints[i]);

  // from the shoulder out
  joints[0] = shoulder;
  for (let i = 1; i <= n; i++)
    joints[i] = follow(joints[i - 1], joints[i]);
}

// one bone length away from the leader
function follow(leader, joint) {
  const d = distance(leader, joint);
  return lerp(leader, joint, boneLength / d);
}`,
  fig: () => sketch({ pts: [at2(.72, .3)], draw() { const n = val('n'), o = { x: this.W * .2, y: 440 }, L = 480 / n, T = this.pts[0]; if (this.J?.length !== n + 1) this.J = Array.from({ length: n + 1 }, (_, i) => ({ x: o.x + i * L * .7, y: o.y - i * L * .7 - Math.sin(i) * 9 })); const J = this.J, keep = (f, l) => lerp(f, l, L / (len(to(f, l)) || 1)); g.setLineDash([3, 13]); g.beginPath(); g.arc(o.x, o.y, 480, 0, TAU); line(SOFT, 3); g.setLineDash([]); for (let k = val('k'); k--;) { J[n] = { x: T.x, y: T.y }; for (let i = n; i--;) J[i] = keep(J[i + 1], J[i]); J[0] = o; for (let i = 1; i <= n; i++) J[i] = keep(J[i - 1], J[i]); } J.slice(1).forEach((q, i) => seg(i % 2 ? C.violet : C.blue, 40 - 20 * i / n, J[i].x, J[i].y, q.x, q.y)); J.forEach(q => dot(q.x, q.y, 7, C.gold)); const m = len(to(J[n], T)); say(m < 3 ? 'On target.' : len(to(o, T)) > 480 ? 'Out of reach: the chain can only point.' : `Still ${Math.round(m)} away, and getting closer.`); } }) },

/* ───────── shapes ───────── */
bezier: { t: 'Bézier curves', s: 'Smooth curves made of nothing but lerps.', on: ['lerp'], used: ['mesh', 'deformation'],
  ctl: [['r', 't', 'How far', 0, 1, .01, .4], ['c', 'con', 'Show construction', true]],
  html: `<p class="try">Slide along the curve, and drag the middle point.</p>
<p>Take three points. [[lerp|Lerp]] from the first to the second, and with the same t from the second to the third. You now have two dots that travel along the two straight lines. Lerp between those two dots. The path of that last dot is a <b>Bézier curve</b>.</p>
<p>The curve starts at the first point and ends at the third. It never touches the middle one, but leans towards it, like a magnet. With four points and one more layer of lerps you get the curves of letters, logos and drawing programs.</p>
<p>A [[#mesh|noodle limb]] uses one for the bend only. The app cuts the sharp corner off at the elbow and lets a Bézier curve take over there. The rest of the arm stays straight. The “softness” decides where the cut is.</p>`,
  math: [[String.raw`B(t)=(1-t)^2P_0+2t(1-t)P_1+t^2P_2`, `B(t) = (1 − t)²·P0 + 2t(1 − t)·P1 + t²·P2`]],
  sym: String.raw`This is what you get if you write the three lerps out. The three weights always add up to $1$, so the curve is a moving average of its points.`,
  code: `function bezier(a, b, c, t) {
  const p = lerp(a, b, t);
  const q = lerp(b, c, t);
  return lerp(p, q, t);
}`,
  fig: () => sketch({ pts: [at2(.14, .76), at2(.4, .14), at2(.86, .64)], draw() { const [a, b, c] = this.pts, t = val('t'), P = []; for (let i = 0; i <= 60; i++) { const s = i / 60, p = lerp(lerp(a, b, s), lerp(b, c, s), s); P.push(p.x, p.y); } seg(C.peri, 10, ...P); const n = Math.round(t * 60) * 2 + 2; if (n > 3) seg(C.coral, 14, ...P.slice(0, n)); const p = lerp(a, b, t), q = lerp(b, c, t), r = lerp(p, q, t); if (ticked('con')) { dash(NAVY, 4, a.x, a.y, b.x, b.y, c.x, c.y); seg(TEAL, 6, p.x, p.y, q.x, q.y); dot(p.x, p.y, 11, TEAL); dot(q.x, q.y, 11, TEAL); } dot(r.x, r.y, 17, NAVY); dot(r.x, r.y, 11, C.gold); say('Three lerps with the same t: two on the dashed lines, one on the green line.'); } }) },

mesh: { t: 'Meshes', s: 'Shapes made of corners, sides and triangles.', on: ['normal', 'bezier'], used: ['mesh', 'deformation'],
  ctl: [['r', 'n', 'Slices', 2, 24, 1, 9], ['c', 'tri', 'Show triangles', true]],
  html: `<p class="try">Change the number of slices, and drag the limb.</p>
<p>A computer can’t store “an arm”. It stores a list of <b>corners</b> and which of them belong together. That is a <b>mesh</b>. In games and films it consists of triangles, because three points are always flat and are quick to fill.</p>
<p>A limb is an easy one: two corners per slice, and two triangles between every pair of slices. This is called a triangle strip. Bend the middle line, calculate the corners again along the [[normal|normals]], and the triangles follow.</p>
<p>The app stays flat, so it skips the triangles. It connects the left corners, goes back along the right ones and has the canvas fill the outline. Same corners, less work.</p>`,
  math: [[String.raw`\vec l_i=\vec p(t_i)+w(t_i)\,\hat n(t_i)`, `li = p(ti) + w(ti)·n(ti)`], [String.raw`\vec r_i=\vec p(t_i)-w(t_i)\,\hat n(t_i)\qquad t_i=\tfrac in`, `ri = p(ti) − w(ti)·n(ti),   ti = i/n`]],
  sym: String.raw`$\vec p$ is the middle line, $\hat n$ its normal, $w$ half the width and $n$ the number of slices.`,
  code: `// two corners per slice …
corners.push(left(i), right(i));

// … and two triangles up to the next slice
const k = 2 * i;
triangles.push([k, k + 1, k + 2]);
triangles.push([k + 1, k + 3, k + 2]);`,
  fig: () => sketch({ pts: [at2(.2, .24), at2(.76, .4), at2(.3, .82)], draw() { const [a, b, c] = this.pts, z = noodle(a, b, c, 130, 100, 60, .5), n = val('n'), L = [], R = [], cs = [C.coral, C.gold, C.pink, C.peri]; for (let i = 0; i <= n; i++) { const p = z.p(i / n), m = z.n(i / n), w = z.w(i / n); L.push([p.x + m.x * w, p.y + m.y * w]); R.push([p.x - m.x * w, p.y - m.y * w]); } if (ticked('tri')) for (let i = 0; i < n; i++) { poly([L[i], R[i], L[i + 1]], cs[i % 4]); line('#fff', 2.5); poly([R[i], R[i + 1], L[i + 1]], cs[(i + 1) % 4]); line('#fff', 2.5); } else { poly([...L, ...[...R].reverse()], C.coral); line(NAVY, 4); } [...L, ...R].forEach(p => dot(p[0], p[1], 6, NAVY)); say(`${2 * n + 2} corners` + (ticked('tri') ? ` and ${2 * n} triangles.` : ', connected into one outline.')); } }) },

convex: { t: 'Convex shapes', s: 'Shapes without dents, and why they are so easy to work with.', on: ['cross'], used: ['collision', 'cloth'],
  html: `<p class="try">Pull a corner inwards to make a dent.</p>
<p>A shape is <b>convex</b> if it has no dents. Pick any two points inside it, and the straight line between them stays inside. Walk around its edge and you only ever turn the same way, which is easy to check by asking [[cross|which side]] each next corner is on.</p>
<p>Without dents, many questions become simple. Is a point inside? Then it is [[inside|behind every side]]. Do two shapes touch? Then there is [[#collision|no gap in any direction]]. In a dent, a point can sit “in front” and still be surrounded.</p>
<p>So the app builds everything from convex pieces. A desk is one block for the top and two for the legs. A body part is a block with eight corners. The curvy drawing on top never takes part in the physics.</p>`,
  math: [[String.raw`\begin{gathered}(1-t)\,\vec a+t\,\vec b\in S\\ \text{for all }\vec a,\vec b\in S,\ 0\le t\le1\end{gathered}`, `(1 − t)·a + t·b lies in S, for all a and b in S and t from 0 to 1`]],
  sym: String.raw`The definition in one line: the lerp between any two points of the shape $S$ never leaves it.`,
  code: `const turns = corners.map((c, i) =>
  side(c, next(i), next(i + 1)));

const convex = turns.every(t => t > 0)
            || turns.every(t => t < 0);`,
  fig: () => sketch({ pts: Array.from({ length: 6 }, (_, i) => at2(.5 + Math.cos(i / 6 * TAU) * .27, .5 + Math.sin(i / 6 * TAU) * .34)), draw() { const P = this.pts, n = P.length, t = P.map((p, i) => turn(P[(i + n - 1) % n], p, P[(i + 1) % n])), pos = t.reduce((a, b) => a + b, 0) > 0, bad = t.map(q => pos ? q < 0 : q > 0), k = bad.filter(Boolean).length; poly(P.map(p => [p.x, p.y]), k ? C.pink : C.mint); line(NAVY, 5); if (k) { g.setLineDash([4, 12]); poly(hull(P.map(p => [p.x, p.y]))); line(TEAL, 4); g.setLineDash([]); } bad.forEach((b, i) => b && dot(P[i].x, P[i].y, 25, C.gold)); say(k ? `${k} dent${k > 1 ? 's' : ''}: not convex. The dashed line is the smallest convex shape around it.` : 'Every corner turns the same way: convex.'); } }) },

hull: { t: 'Wrapping the rubber band', s: 'Finding the convex hull of a set of points, step by step.', on: ['cross', 'convex'], used: ['cloth'],
  ctl: [['r', 'k', 'Step', 0, 40, 1, 14], ['b', 'new', 'New points']],
  html: `<p class="try">Go through it step by step.</p>
<p>A person sees the outer points at a glance. A computer needs a recipe. This one is called the <b>monotone chain</b>:</p>
<ol><li>Sort the points from left to right.</li><li>Walk along them and add each one to the chain.</li><li>If the last corner turns the wrong way, throw out its middle point. Check again.</li><li>At the far right, walk back for the other half.</li></ol>
<p>The only question it ever asks is [[cross|“left or right?”]]. A point that is thrown out never comes back, so it is fast: each point is added and removed at most once per half.</p>
<p>The app does this for each [[#cloth|skirt]], in every frame, with a few dozen points.</p>`,
  math: [[String.raw`(\vec q-\vec o)\times(\vec p-\vec o)\le0\;\Rightarrow\;\text{throw out }\vec q`, `(q − o) × (p − o) ≤ 0  →  throw out q`]],
  sym: String.raw`$\vec o$ and $\vec q$ are the last two points of the chain, $\vec p$ is the new one. Sorting is the slowest part, so the work grows like $n\log n$.`,
  code: `points.sort((a, b) => a.x - b.x || a.y - b.y);
for (const p of points) {
  while (chain.length > 1 &&
         side(chain.at(-2), chain.at(-1), p) <= 0)
    chain.pop();
  chain.push(p);
}`,
  fig() { const f = sketch({ seed: 5, make() { const k = kit(this.seed), P = Array.from({ length: 13 }, () => at2(k.n(.1, .9), k.n(.1, .9))).sort((a, b) => a.u - b.u), S = [{ c: [], h: [] }]; let c = [], done = []; for (const half of [P, [...P].reverse()]) { c = []; for (const p of half) { for (;;) { const bad = c.length > 1 && turn2(c.at(-2), c.at(-1), p) <= 0; if (!bad) break; S.push({ c: [...c, p], out: c.at(-1), h: done }); c.pop(); } c.push(p); S.push({ c: [...c], h: done }); } done = [...done, [...c]]; } S.push({ c: [], h: done, end: 1 }); this.P = P; this.steps = S; $('w-k').max = S.length - 1; }, draw() { if (!this.steps) this.make(); const { c, h, out, end } = this.steps[Math.min(val('k'), this.steps.length - 1)], X = p => [p.u * this.W, p.v * 560]; if (end) { g.beginPath(); h.flat().forEach(p => g.lineTo(...X(p))); fill(C.pink); } h.forEach(q => seg(TEAL, 7, ...q.flatMap(X))); if (c.length > 1) seg(C.violet, 7, ...c.flatMap(X)); this.P.forEach(p => dot(...X(p), 9, NAVY)); if (out) { dot(...X(out), 20, C.coral); const [x, y] = X(out); seg('#fff', 5, x - 7, y - 7, x + 7, y + 7); seg('#fff', 5, x + 7, y - 7, x - 7, y + 7); } say(end ? 'Both halves together are the convex hull.' : out ? 'Wrong turn: the marked point is thrown out.' : c.length ? 'Right turn: the point stays, for now.' : 'Thirteen points, sorted from left to right.'); } }); press('new', () => { f.seed++; f.make(); $('w-k').value = 0; }); return f; } },

inside: { t: 'Is the pointer on it?', s: 'Checking whether a point lies inside a block.', on: ['convex', 'normal', 'dot'], used: ['spring', 'collision'],
  html: `<p class="try">Move the point into the block.</p>
<p>When you click, the app has to know what you clicked on. For a [[convex|convex]] block there is a simple rule: a point is inside if it isn’t <b>in front of</b> any side.</p>
<p>In front means: starting from a corner of that side, you have to go outwards to get to the point, so the [[dot|dot product]] with the [[normal|normal]] is positive. One positive answer is enough to say no.</p>
<p>The app asks this for each block, from front to back. A finger is not very precise. If the exact spot misses, the app tries eight points in a small circle around it, and then in a bigger one.</p>`,
  math: [[String.raw`\hat n_i\cdot(\vec p-\vec c_i)\le0\quad\text{for every side }i`, `n(i) · (p − c(i)) ≤ 0 for every side i`]],
  sym: String.raw`$\hat n_i$ is the normal of side $i$ and $\vec c_i$ one of its corners.`,
  code: `const inside = block.sides.every(side => {
  const d = subtract(point, side.corner);
  return dot(d, side.normal) <= 0;
});`,
  fig: () => sketch({ pts: [at2(.72, .3)], draw() { const P = capsule(0, 88, 40, 26).m_vertices.map(v => ({ x: this.W / 2 + (v.x * .82 - v.y * .57) * U * 3.6 + 90, y: 150 + (v.x * .57 + v.y * .82) * U * 3.6 })), n = P.length, q = this.pts[0], c = { x: P.reduce((a, p) => a + p.x, 0) / n, y: P.reduce((a, p) => a + p.y, 0) / n }; let k = 0; const S = P.map((a, i) => { const b = P[(i + 1) % n], d = to(a, b), l = len(d); let m = { x: d.y / l, y: -d.x / l }; if (m.x * (a.x - c.x) + m.y * (a.y - c.y) < 0) m = times(m, -1); const front = m.x * (q.x - a.x) + m.y * (q.y - a.y) > 0; if (front) k++; return { a, b, m, front }; }); poly(P.map(p => [p.x, p.y]), k ? C.peri : C.mint); for (const s of S) { seg(s.front ? C.coral : TEAL, s.front ? 11 : 6, s.a.x, s.a.y, s.b.x, s.b.y); if (s.front) { const h = lerp(s.a, s.b, .5); arrow(h, sum(h, times(s.m, 46)), C.coral, 6); } } say(k ? `In front of ${k} side${k > 1 ? 's' : ''}, so outside.` : 'Behind every side: you would grab this one.'); } }) },

boxes: { t: 'Boxes first', s: 'Skipping nearly all collision tests with simple upright boxes.', on: ['vector'], used: ['collision'],
  ctl: [['r', 'n', 'Blocks', 4, 60, 1, 24], ['r', 'd', 'Levels of the tree', 0, 5, 1, 2]],
  html: `<p class="try">Add blocks and watch the two numbers. Then open the tree.</p>
<p>Sixty blocks make 1,770 pairs. A crowd in the app can have 900 blocks, which makes over 400,000. Testing them all precisely, 120 times per second, is hopeless.</p>
<p>So first a rough test, the <b>broad phase</b>. Put an upright box around each block. Two such boxes overlap only if they overlap both from left to right and from top to bottom: four comparisons. Only the pairs that pass get [[#collision|the precise test]].</p>
<p>Even four comparisons per pair is too much. So the boxes go into a <b>tree</b>: a big box around everything, two smaller ones inside, and so on. If you miss the big box, you can skip everything in it. The library also makes each box a bit too large, so the tree doesn’t need an update for every tiny movement.</p>`,
  math: [[String.raw`\text{pairs}=\frac{n(n-1)}2`, `pairs = n(n − 1) / 2`]],
  sym: String.raw`Twice as many blocks give about four times as many pairs. With a tree, the work grows only a little faster than $n$ itself.`,
  code: `const overlap = (a, b) =>
  a.left < b.right && b.left < a.right &&
  a.top < b.bottom && b.top < a.bottom;`,
  fig: () => sketch({ draw() { const n = val('n'), k = kit(12), B = Array.from({ length: n }, () => { const x = k.n(50, this.W - 50), y = k.n(45, 515), w = k.n(16, 42), h = k.n(9, 18), a = k.n(0, 3), c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return { x, y, w, h, a, W: w * c + h * s, H: w * s + h * c }; }); let hit = 0; B.forEach((a, i) => B.slice(i + 1).forEach(b => { if (Math.abs(a.x - b.x) < a.W + b.W && Math.abs(a.y - b.y) < a.H + b.H) { hit++; a.on = b.on = 1; } }));
    const split = (L, d) => { if (!L.length) return; const e = [Math.min(...L.map(b => b.x - b.W)), Math.min(...L.map(b => b.y - b.H)), Math.max(...L.map(b => b.x + b.W)), Math.max(...L.map(b => b.y + b.H))], m = 3 + (5 - d); g.beginPath(); g.roundRect(e[0] - m, e[1] - m, e[2] - e[0] + 2 * m, e[3] - e[1] + 2 * m, 8); line([C.coral, C.violet, C.teal, C.gold, C.blue, C.wine][d], 4); if (d >= val('d') || L.length < 2) return; const wide = e[2] - e[0] > e[3] - e[1], S = [...L].sort((a, b) => wide ? a.x - b.x : a.y - b.y), h = S.length >> 1; split(S.slice(0, h), d + 1); split(S.slice(h), d + 1); };
    B.forEach(b => { g.save(); g.translate(b.x, b.y); g.rotate(b.a); rr(-b.w, -b.h, b.w * 2, b.h * 2, 6, b.on ? C.coral : C.peri); g.restore(); g.beginPath(); g.rect(b.x - b.W, b.y - b.H, b.W * 2, b.H * 2); line('#1f1b4d66', 1.5); }); split(B, 0); say(`${n * (n - 1) / 2} pairs, but only ${hit} need${hit === 1 ? 's' : ''} a precise test.`); } }) },

clip: { t: 'Contact points', s: 'Finding the one or two spots where blocks push on each other.', on: ['normal', 'dot', 'lerp'], used: ['collision'],
  ctl: [['r', 'k', 'Step', 1, 4, 1, 1], ['r', 'a', 'Tilt', -40, 40, 1, 6]],
  html: `<p class="try">Go through the four steps. Then change the tilt.</p>
<p>The [[#collision|lamp test]] says that two blocks touch and what the shortest way out is. But where should they push? Four steps give the answer:</p>
<ol><li>Take the side that belongs to the shortest way out.</li><li>On the other block, find the side that faces it most directly. That is the one with the most opposite [[normal|normal]].</li><li>Cut off what sticks out beyond the ends of the first side. The cutting point is a [[lerp|lerp]].</li><li>Keep the ends that are below the surface.</li></ol>
<p>A block that lies flat gets two points and rests quietly. A tilted block touches with one corner, starts to turn, and falls until it gets its second point.</p>`,
  math: [[String.raw`t=\frac{e-a_x}{b_x-a_x}\qquad\vec a\leftarrow\vec a+t\,(\vec b-\vec a)`, `t = (e − ax) / (bx − ax),   a ← a + t·(b − a)`]],
  sym: String.raw`$e$ is the edge where the side is cut off.`,
  code: `// where to cut
const t = (edge - a.x) / (b.x - a.x);
if (a.x < edge) a = lerp(a, b, t);
const contacts = [a, b].filter(p => depth(p) > 0);`,
  fig: () => sketch({ draw() { const k = val('k'), a = rad(val('a')), y0 = 350, x0 = this.W * .34, x1 = this.W * .9, w = 150, h = 70, c = Math.cos(a), s = Math.sin(a), L = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => ({ x: x * c - y * s, y: x * s + y * c })), low = Math.max(...L.map(p => p.y)), o = { x: x0 + 40, y: y0 - low + 44 }, P = L.map(p => sum(o, p)), E = P.map((p, i) => { const q = P[(i + 1) % 4]; return { p, q, d: -(to(p, q).x) / len(to(p, q)) }; }).sort((u, v) => v.d - u.d)[0]; let [m, n] = E.p.x < E.q.x ? [E.p, E.q] : [E.q, E.p]; rr(x0, y0, x1 - x0, 170, [0, 0, 20, 20], C.gold); poly(P.map(p => [p.x, p.y])); g.globalAlpha = .85; fill(C.blue); g.globalAlpha = 1; seg(NAVY, 9, x0, y0, x1, y0); arrow({ x: x1 - 60, y: y0 }, { x: x1 - 60, y: y0 - 64 }, NAVY, 6);
    if (k > 1) seg(C.coral, 9, m.x, m.y, n.x, n.y); if (k > 2) { dash(NAVY, 4, x0, y0 - 190, x0, y0 + 90); dash(NAVY, 4, x1, y0 - 190, x1, y0 + 90); if (m.x < x0) m = lerp(m, n, (x0 - m.x) / (n.x - m.x)); if (n.x > x1) n = lerp(m, n, (x1 - m.x) / (n.x - m.x)); seg('#fff', 13, m.x, m.y, n.x, n.y); seg(C.coral, 9, m.x, m.y, n.x, n.y); } const keep = [m, n].filter(p => p.y >= y0); if (k > 3) keep.forEach(p => { dot(p.x, p.y, 15, NAVY); dot(p.x, p.y, 10, C.gold); }); say(['The top side of the yellow block, with its normal.', 'The facing side of the blue block, in red.', 'Trimmed to the width of the yellow side.', `${keep.length} contact point${keep.length === 1 ? '' : 's'} below the surface.`][k - 1]); } }) },

/* ───────── movement ───────── */
motion: { t: 'Position, velocity, acceleration', s: 'Three quantities, each of which changes the one before.', on: ['vector'], used: ['ragdoll', 'spring'],
  html: `<p class="try">Drag the tip of the arrow to throw differently.</p>
<p><b>Position</b> is where something is. <b>Velocity</b> is how that position changes: an arrow, so it has a direction as well as a speed. <b>Acceleration</b> is how the velocity changes.</p>
<p>Gravity is an acceleration: the same small arrow downwards, added again and again. The red arrows get a little more “down” in each step, while their sideways part stays the same. Together this gives the well-known arc.</p>
<p>Physics is mostly this. [[force|Forces]] decide the acceleration. The acceleration changes the velocity, and the velocity changes the position. Letting a computer do that in small steps is called [[integration|integration]].</p>`,
  math: [[String.raw`\vec v=\frac{d\vec x}{dt}\qquad\vec a=\frac{d\vec v}{dt}`, `v = dx/dt,   a = dv/dt`], [String.raw`\vec x(t)=\vec x_0+\vec v_0\,t+\tfrac12\,\vec g\,t^2`, `x(t) = x0 + v0·t + ½·g·t²`]],
  sym: String.raw`$d\vec x/dt$ means: how fast $\vec x$ changes at this moment. The second line is the arc of the throw.`,
  code: `// dt: the length of a time step
velocity = add(velocity, times(gravity, dt));
position = add(position, times(velocity, dt));`,
  fig: () => sketch({ pts: [at2(.12, .78), at2(.3, .3)], draw(time) { this.cup ??= props.mug(kit(4)); const [a, b] = this.pts, v = times(to(a, b), 2.3), G = 620, p = t => ({ x: a.x + v.x * t, y: a.y + v.y * t + G * t * t / 2 }), P = []; for (let t = 0; t < 4; t += .03) { const q = p(t); P.push(q.x, q.y); if (q.y > 640) break; } seg(SOFT, 4, ...P); for (let t = 0; t < 4; t += .25) { const q = p(t); if (q.y > 600) break; arrow(q, { x: q.x + v.x * .16, y: q.y + (v.y + G * t) * .16 }, C.coral, 5); dot(q.x, q.y, 6, NAVY); } const dur = P.length / 2 * .03 + .5, q = p(matchMedia('(prefers-reduced-motion:reduce)').matches ? .5 : time % dur); g.save(); g.translate(q.x, q.y); g.rotate(q.x / 130); this.cup.draw(); g.restore(); arrow(a, b, NAVY, 7); say('Red: the velocity at equal moments. Gravity keeps bending it down.'); } }) },

force: { t: 'Force, mass and spin', s: 'Why a push moves things, and an off-centre push turns them.', on: ['motion', 'cross'], used: ['spring', 'ragdoll'],
  ctl: [['r', 'x', 'Where to push', -115, 115, 1, 70], ['r', 'm', 'Mass', 1, 6, .5, 1], ['b', 'go', 'Push']],
  html: `<p class="try">Push in the middle, then near the edge.</p>
<p>A <b>force</b> changes [[motion|velocity]], and <b>mass</b> resists it. Twice the mass, half the effect. That is Newton’s second law. A very short push, like the one here, is called an <b>impulse</b>.</p>
<p>Push through the centre, and something moves straight ahead. Push beside it, and it also turns. This turning effect is <b>torque</b>: the force times the distance from the centre. The calculation is the same as for [[cross|which side]], so the sign says which way it spins.</p>
<p>Spin has its own kind of mass, the <b>moment of inertia</b>. It counts not only how heavy something is but also how far that weight is from the middle. A pencil is harder to spin end over end than a ball of the same weight.</p>
<p>This is why a character swings around [[#spring|the spot you hold]].</p>`,
  math: [[String.raw`\vec F=m\,\vec a\qquad\Delta\vec v=\frac{\vec J}m`, `F = m·a,   Δv = J / m`], [String.raw`\tau=\vec r\times\vec F\qquad\Delta\omega=\frac{\vec r\times\vec J}I`, `τ = r × F,   Δω = (r × J) / I`]],
  sym: String.raw`$\vec J$ is the impulse, $\vec r$ the arrow from the centre to the pushed spot, $\omega$ the spin and $I$ the moment of inertia.`,
  code: `const change = times(impulse, 1 / mass);
velocity = add(velocity, change);

const arm = subtract(pushedSpot, centre);
spin += cross(arm, impulse) / inertia;`,
  fig() { const f = sketch({ H: 560, physics: true, reset() { clear(); world.setGravity(new planck.Vec2(0, 0)); const t = { kind: 'x', group: ++group, bodies: [], born: 0 }; this.b = addBody(t, this.W / 2, -190, 0, box(-125, -65, 250, 130), { density: val('m') * .4 }); this.b.setAngularDamping(.4); this.b.setLinearDamping(.9); things.push(t); this.go = 0; }, sized() { this.reset(); }, tick(dt) { world.step(dt, 8, 3); }, draw() { this.pic ??= props.board(kit(8)); at(this.b, () => { g.globalAlpha = 1; rr(-125, -65, 250, 130, 13, mix(C.white, C.peri, (val('m') - 1) / 6)); rr(-125, -65, 250, 26, [13, 13, 0, 0], C.navy); seg(C.coral, 7, -95, 40, -40, 0, 10, 22, 90, -18); dot(0, 0, 9, NAVY); dot(0, 0, 5, C.gold); }); if (!this.go) { const x = this.W / 2 + val('x'); arrow({ x, y: -40 }, { x, y: -120 }, C.coral, 10); dash(NAVY, 3, x, -190, this.W / 2, -190); } say(this.go ? 'Move a slider to try again.' : Math.abs(val('x')) < 6 ? 'Through the centre: no spin.' : `${Math.abs(val('x'))} from the centre: it will spin.`); } }); press('go', () => { use(f); if (f.go) f.reset(); f.go = 1; f.b.applyLinearImpulse(new planck.Vec2(0, -3.2), f.b.getWorldPoint(V(val('x'), 65)), true); done(f); }); for (const id of ['x', 'm']) $('w-' + id).oninput = () => { use(f); f.reset(); done(f); }; return f; } },

integration: { t: 'Numerical integration', s: 'Predicting movement in small steps, and the errors that creep in.', on: ['motion', 'lerp'], used: ['ragdoll', 'spring'],
  ctl: [['r', 'n', 'Steps per second', 10, 120, 1, 24]],
  html: `<p class="try">Take fewer steps per second.</p>
<p>In reality, [[motion|velocity]] changes all the time. A computer can only take steps. It pretends that nothing changes during one step, moves everything a bit, and then looks again. Adding up many small changes is called <b>numerical integration</b>.</p>
<p>The figure shows a weight bouncing on a spring. The grey line is the exact answer. The <b>naive</b> way moves first and updates the speed afterwards. It is always a little too late, and each bounce gets higher. That is how simulations explode.</p>
<p>Now swap two lines: first the speed, then the position. This is <b>semi-implicit Euler</b>. It isn’t exact, but the error doesn’t pile up, so the bounce stays the same height. Physics engines like the one in the app do this.</p>
<p>Smaller steps are more accurate but cost more time. The app takes [[timestep|up to 120 per second]].</p>`,
  math: [[String.raw`\text{naive}\ \begin{cases}x_{n+1}=x_n+v_n\,\Delta t\\ v_{n+1}=v_n+a(x_n)\,\Delta t\end{cases}`, `naive: x(n+1) = x(n) + v(n)·Δt,  v(n+1) = v(n) + a(x(n))·Δt`], [String.raw`\text{stable}\ \begin{cases}v_{n+1}=v_n+a(x_n)\,\Delta t\\ x_{n+1}=x_n+v_{n+1}\,\Delta t\end{cases}`, `stable: v(n+1) = v(n) + a(x(n))·Δt,  x(n+1) = x(n) + v(n+1)·Δt`]],
  sym: String.raw`The only difference is $v_n$ or $v_{n+1}$. On a spring with $a=-\omega^2x$, every naive step makes the bounce $\sqrt{1+\omega^2\Delta t^2}$ times higher.`,
  code: `// naive: explodes
position += velocity * dt;
velocity += force / mass * dt;

// semi-implicit: stable
velocity += force / mass * dt;
position += velocity * dt;`,
  fig: () => sketch({ draw() { const n = val('n'), h = 1 / n, w = TAU, T = 4, x0 = 40, sx = (this.W - 80) / T, y = v => 280 - Math.max(-2.3, Math.min(2.3, v)) * 92, run = naive => { let x = 1, v = 0; const P = [x0, y(1)], D = []; for (let i = 1; i <= T * n; i++) { if (naive) { const o = x; x += v * h; v -= w * w * o * h; } else { v -= w * w * x * h; x += v * h; } P.push(x0 + i * h * sx, y(x)); D.push([x0 + i * h * sx, y(x)]); if (Math.abs(x) > 1e6) break; } return [P, D]; }; const E = []; for (let t = 0; t <= T; t += .02) E.push(x0 + t * sx, y(Math.cos(w * t))); seg('#1f1b4d33', 12, ...E); g.save(); g.beginPath(); g.rect(0, 20, this.W, 520); g.clip(); const [a] = run(true), [b, D] = run(false); seg(C.coral, 4.5, ...a); seg(C.blue, 5, ...b); if (n < 60) D.forEach(p => dot(p[0], p[1], 5, C.blue)); g.restore(); text('Naive', this.W * .3, 40, this, '#c23b28'); text('Semi-implicit', this.W * .52, 40, this, C.blue); text('Exact', this.W * .74, 40, this, '#6d6a92'); say(`${n} steps per second. After 4 seconds the naive bounce would be ${Math.pow(1 + w * w * h * h, T * n / 2) > 999 ? 'over a thousand' : Math.pow(1 + w * w * h * h, T * n / 2).toFixed(1)} times too high.`); } }) },

timestep: { t: 'A steady clock', s: 'Keeping physics at a fixed pace, whatever the screen does.', on: ['integration'], used: ['ragdoll'],
  ctl: [['r', 'f', 'Frames per second', 15, 144, 1, 50]],
  html: `<p class="try">Change the speed of the screen.</p>
<p>Screens differ. One shows 60 pictures per second, another 144, and a busy phone perhaps 25. If the physics took one step per picture, characters would fall faster on a better screen. The [[integration|errors]] would differ too.</p>
<p>So the physics has its own clock. Time that has passed goes into a <b>piggy bank</b>. As long as there is enough for a step of 1/120 of a second, one is taken out. Some pictures get two steps, some three, some none. What is left waits for the next picture.</p>
<p>What if a step takes so long that you fall further behind? The app limits what goes into the piggy bank, so the world slows down instead of getting stuck. When a pile gets heavy, it also switches to steps of 1/60.</p>`,
  math: [[String.raw`b\leftarrow\min(b+\Delta,\,0.05)\qquad k=\left\lfloor\frac b{\Delta t}\right\rfloor`, `b ← min(b + Δ, 0.05),   k = ⌊b / Δt⌋`]],
  sym: String.raw`$b$ is the piggy bank, $\Delta$ the time since the last picture, and $k$ the number of steps. The brackets mean: round down.`,
  code: `bank = Math.min(bank + timeSinceLastFrame, 0.05);
while (bank >= dt) {
  world.step(dt);
  bank -= dt;
}
draw();`,
  fig: () => sketch({ draw() { const f = val('f'), T = .1, x0 = 30, sx = (this.W - 60) / T, cs = [C.coral, C.blue, C.gold, C.teal, C.violet, C.pink]; let k = 0; const list = []; for (let i = 0; i / f < T; i++) { const a = i / f, b = Math.min(T, (i + 1) / f), n = Math.floor((i + 1) / f * 120 + 1e-6) - Math.floor(i / f * 120 + 1e-6); list.push(n); rr(x0 + a * sx + 2, 130, (b - a) * sx - 4, 100, 12, cs[i % 6]); for (let j = 0; j < n && k < 12; j++, k++) { const x = x0 + (k + .5) * sx / 120; rr(x0 + k * sx / 120 + 2, 330, sx / 120 - 4, 70, 8, cs[i % 6]); if (k % 1 === 0) seg(cs[i % 6], 4, x, 326, x0 + (b + a) / 2 * sx, 234); } } text('Pictures on the screen', this.W / 2, 104, this); text('Steps of the physics, always 1/120 second', this.W / 2, 446, this); say(`A tenth of a second at ${f} pictures per second. Steps per picture: ${list.slice(0, 8).join(', ')}${list.length > 8 ? ', …' : '.'}`); } }) },

drag: { t: 'Damping', s: 'Air, syrup and other things that take speed away.', on: ['motion', 'integration'], used: ['posing', 'spring'],
  ctl: [['b', 'go', 'Shove them again']],
  html: `<p class="try">Shove all three and compare.</p>
<p>Without friction, everything would swing for ever. <b>Damping</b> takes away a part of the speed in every step. Not a fixed amount but a percentage: fast things lose a lot, slow things little. The speed fades out along a smooth curve.</p>
<p>Simply subtracting “damping × speed” can go wrong. With thick syrup and a large time step you would subtract more than there is, and things would shoot backwards. Dividing instead can never pass zero, however thick the syrup.</p>
<p>The app uses very little for normal movement, so characters fly freely. The joints lose their swing faster. In [[#posing|pose mode]] the damping is so strong that everything stops as soon as you let go.</p>`,
  math: [[String.raw`\frac{dv}{dt}=-c\,v\quad\Rightarrow\quad v(t)=v_0\,e^{-ct}`, `dv/dt = −c·v   →   v(t) = v0·e^(−ct)`], [String.raw`v_{n+1}=\frac{v_n}{1+c\,\Delta t}`, `v(n+1) = v(n) / (1 + c·Δt)`]],
  sym: String.raw`The first line is the exact fade, the second the version in steps. It stays between $0$ and $v_n$ for any damping $c$.`,
  code: `velocity *= 1 / (1 + damping * dt);

// air:             0.05
// swinging limbs:  2.2
// posed limbs:     25
// posed trunk:     260`,
  fig() { const f = sketch({ start() { this.p = [.05, 2.2, 25].map(d => ({ d, x: 0, v: 620 })); }, tick(dt) { if (!this.p) this.start(); for (const q of this.p) { q.v *= 1 / (1 + q.d * dt); q.x += q.v * dt; } }, draw() { if (!this.p) this.start(); this.cup ??= props.mug(kit(4)); this.p.forEach((q, i) => { const y = 120 + i * 175; rr(20, y + 42, this.W - 40, 14, 7, [C.mint, C.peri, C.gold][i]); g.save(); g.translate(70 + q.x, y); g.scale(1.45, 1.45); this.cup.draw(); g.restore(); g.textAlign = 'left'; text(`${['Air', 'Swinging limb', 'Posed limb'][i]}: ${q.d}`, this.W - 110, y + 88, this); }); say('The same shove for all three.'); } }); press('go', () => f.start()); return f; } },

constraints: { t: 'Solving hinges one by one', s: 'Keeping parts together by correcting them again and again.', on: ['motion', 'vector'], used: ['ragdoll', 'posing'],
  ctl: [['b', 'one', 'Fix the next link'], ['b', 'all', 'One full round'], ['b', 'no', 'Pull it apart']],
  html: `<p class="try">Fix the links one at a time. Watch what happens to the previous one.</p>
<p>A <b>constraint</b> is a rule that must hold: these two bones meet in the elbow, this foot stays above the floor. Fixing one is easy. If a link is too long, pull both ends together, each half of the error.</p>
<p>But every end is also part of the next link. Fix that one, and the first is wrong again, though less than before. You could solve all rules at once with a large set of equations. It is cheaper to just <b>go round a few times</b>. The error shrinks with every round.</p>
<p>The figure moves positions. Planck.js mostly corrects <b>velocities</b>: it gives both parts a small opposite [[force|impulse]], so that they no longer move apart, eight rounds per step. A few extra rounds then repair what is left of the positions. It also remembers the impulses from the previous step as a first guess, which is called warm starting.</p>`,
  math: [[String.raw`C=|\vec b-\vec a|-L`, `C = |b − a| − L`], [String.raw`\vec a\leftarrow\vec a+\tfrac12\,C\,\hat u\qquad\vec b\leftarrow\vec b-\tfrac12\,C\,\hat u`, `a ← a + ½·C·u,   b ← b − ½·C·u`]],
  sym: String.raw`$C$ is the error, and the goal is $C=0$. $\hat u$ points from $\vec a$ to $\vec b$.`,
  code: `for (let round = 0; round < 8; round++)
  for (const link of links) {
    const d = distance(link.a, link.b);
    const error = d - link.length;
    // half each
    pullTogether(link.a, link.b, error / 2);
  }`,
  fig() { const f = sketch({ reset() { this.i = 0; this.P = Array.from({ length: 7 }, (_, i) => ({ x: this.W * (.12 + i * .127), y: 280 + (i % 2 ? 1 : -1) * (i ? 90 : 0) })); }, fix() { const a = this.P[this.i], b = this.P[this.i + 1], L = this.L(), d = to(a, b), l = len(d) || 1, e = (l - L) / l, k = this.i ? .5 : 0; a.x += d.x * e * k; a.y += d.y * e * k; b.x -= d.x * e * (1 - k); b.y -= d.y * e * (1 - k); this.last = this.i; this.i = (this.i + 1) % 6; }, L() { return this.W * .115; }, sized() { this.reset(); }, draw() { const L = this.L(); let s = 0; this.P.slice(1).forEach((b, i) => { const a = this.P[i], e = Math.abs(len(to(a, b)) - L); s += e; seg(e < 2 ? TEAL : mix(C.gold, C.coral, Math.min(1, e / 60)), i === this.last ? 24 : 14, a.x, a.y, b.x, b.y); }); this.P.forEach((p, i) => { dot(p.x, p.y, 13, NAVY); dot(p.x, p.y, 7, i ? C.white : C.gold); }); const y = 505; rr(this.W * .12, y, this.W * .76, 14, 7, SOFT); rr(this.W * .12, y, Math.max(8, Math.min(1, s / 500) * this.W * .76), 14, 7, C.coral); say(`Total error: ${Math.round(s)}. ` + (s < 6 ? 'Good enough.' : 'Green links have the right length.')); } }); press('one', () => f.fix()); press('all', () => { do f.fix(); while (f.i); f.last = -1; }); press('no', () => { f.reset(); f.last = -1; }); return f; } },

bounce: { t: 'Bounce and friction', s: 'What happens at the moment two things touch.', on: ['force', 'dot', 'clip'], used: ['ragdoll', 'collision'],
  ctl: [['r', 'b', 'Bounce', 0, .9, .05, .4], ['r', 'f', 'Friction', 0, 1, .05, .5], ['b', 'go', 'Drop']],
  html: `<p class="try">Make the ramp slippery, or everything bouncy.</p>
<p>At a [[clip|contact point]], the velocity is split in two with the [[dot|dot product]]: the part into the surface, and the part along it.</p>
<p><b>Bounce</b> works on the first part. The blocks may not move into each other, so an impulse stops them. Give a bit more, and they jump apart. At 0 things land with a thud, at 1 they keep all their speed.</p>
<p><b>Friction</b> works on the second part, but it has a limit: it can never be stronger than a fraction of the force that presses the surfaces together. Under that limit something stays put. Above it, it slides. That is why a steep ramp suddenly lets go.</p>
<p>In the app, characters hardly bounce (0.12) and have moderate friction (0.55). Shoes grip better (0.9), and speech bubbles are light and bouncy.</p>`,
  math: [[String.raw`v_n'=-e\,v_n`, `v′n = −e·vn`], [String.raw`|J_t|\le\mu\,J_n`, `|Jt| ≤ μ·Jn`]],
  sym: String.raw`$v_n$ is the speed into the surface and $e$ the bounce. $J_n$ is the push out of the surface, $J_t$ the push along it, and $\mu$ the friction.`,
  code: `// negative: moving in
const into = dot(velocity, normal);

// simplified: one block, no spin
const push = -(1 + bounce) * into * mass;
const limit = friction * push;
const grip = clamp(-along * mass, -limit, limit);`,
  fig() { const f = sketch({ H: 560, physics: true, sized() { this.st?.forEach(b => world.destroyBody(b)); clear(); const r = wall(this.W * .3, -250, this.W * .3, 14, CAT.floor); r.setTransform(r.getPosition(), .42); this.st = [wall(this.W / 2, 600 - 30, 9000, 600, CAT.floor), wall(this.W + 600, 0, 600, 5000, CAT.side), wall(-600, 0, 600, 5000, CAT.side), r]; this.drop(); }, drop() { if (things.length > 7) things.splice(0, 2).forEach(t => t.bodies.forEach(b => world.destroyBody(b))); for (const [n, x, y] of [['gear', .12, -520], ['books', .3, -470]]) { const s = 20 + things.length, t = build(n, s, this.W * x, y); t.bodies[0].setTransform(t.bodies[0].getPosition(), .3); } this.set(); }, set() { for (const t of things) for (let q = t.bodies[0].getFixtureList(); q; q = q.getNext()) { q.setRestitution(val('b')); q.setFriction(val('f') * val('f') / .8); } for (let c = world.getContactList(); c; c = c.getNext()) { c.resetFriction(); c.resetRestitution(); } things.forEach(t => t.bodies[0].setAwake(true)); }, tick(dt) { world.step(dt, 8, 3); }, draw(t) { g.fillStyle = C.gold; g.fillRect(0, -30, this.W, 30); at(this.st[3], () => rr(-this.W * .3, -14, this.W * .6, 28, 14, C.teal)); things.forEach(q => q.draw(t)); say(val('f') < .1 ? 'Like ice.' : val('f') > .7 ? 'Like rubber on a dry road.' : 'Like shoes on an office floor.'); } }); press('go', () => { use(f); f.drop(); done(f); }); for (const id of ['b', 'f']) $('w-' + id).oninput = () => { use(f); f.set(); done(f); }; return f; } },

/* ───────── chance ───────── */
random: { t: 'Random numbers from a seed', s: 'How a machine that never improvises makes surprises.', on: ['lerp'], used: ['generation'],
  ctl: [['r', 's', 'Seed', 1, 999, 1, 26], ['c', 'bad', 'Use a poor recipe', false]],
  html: `<p class="try">Change the seed. Then try the poor recipe.</p>
<p>A computer does exactly what it is told, so real chance is hard for it. Instead it calculates numbers that only <b>look</b> random. Take a number, the <b>seed</b>. Mix it up thoroughly: multiply, shift, combine. The result is your random number, and also the start for the next one.</p>
<p>Nothing is left to chance. The same seed always gives the same row. This is a feature: one number is enough to store a complete character.</p>
<p>Each dot in the figure uses two numbers in a row as its place. A good recipe fills the square evenly. A poor one hides a pattern: all dots lie on a few lines.</p>
<p>The recipe gives values between 0 and 1. A [[lerp|lerp]] turns them into something useful, such as an arm between 74 and 104 long.</p>`,
  math: [[String.raw`x=a+(b-a)\,u\qquad 0\le u<1`, `x = a + (b − a)·u,   0 ≤ u < 1`], [String.raw`x_{n+1}=(21\,x_n+11)\bmod256`, `x(n+1) = (21·x(n) + 11) mod 256`]],
  sym: String.raw`The first line puts a random $u$ in a range. The second is the poor recipe from the figure: it only knows 256 different numbers.`,
  code: `// “mulberry32”, used in the app
function next() {
  seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  // from 0 up to 1
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const between = (a, b) => lerp(a, b, next());`,
  fig: () => sketch({ draw() { const s = val('s'); let x = s % 256; const r = ticked('bad') ? () => (x = (x * 21 + 11) % 256) / 256 : rng(s), z = 440, o = { x: this.W / 2 - z / 2, y: 26 }, cs = [C.coral, C.blue, C.gold, C.teal, C.violet]; rr(o.x - 12, o.y - 12, z + 24, z + 24, 18, '#fff'); let a = r(); const first = []; for (let i = 0; i < 420; i++) { const b = r(); if (i < 5) first.push(a); dot(o.x + a * z, o.y + b * z, 5, cs[i % 5]); a = b; } first.forEach((v, i) => { const w = this.W / 5; rr(i * w + 12, 520, w - 24, 14, 7, SOFT); rr(i * w + 12, 520, Math.max(14, (w - 24) * v), 14, 7, cs[i]); }); say(`Seed ${s} starts with ${first.map(v => v.toFixed(2)).join(', ')}.`); } }) },

grain: { t: 'Grain', s: 'Shading with dots by playing with probability.', on: ['random'], used: ['paint'],
  ctl: [['r', 'p', 'Fade', .2, 6, .1, 2.4], ['r', 'n', 'Dots', 500, 9000, 100, 5200]],
  html: `<p class="try">Change how fast the grain fades.</p>
<p>Printers know this trick: many small dots look like a shade. The app throws thousands of dots at [[random|random]] places, but not all of them stay. For each dot it rolls the dice once more. On the left nearly every dot may stay, on the right hardly any.</p>
<p>The <b>chance</b> of staying is a curve. Raise it to a higher power, and it drops faster, so the shade hugs the edge. The number in the app is 2.4.</p>
<p>All of this happens once, at the start. The result is kept as a small picture, and is stamped onto sleeves, legs and torsos, clipped to their outline and [[transform|turned along]] with the bone. Rolling the dice again for every frame would make the shade flicker.</p>`,
  math: [[String.raw`P(\text{stays})=(1-x)^{2.4}`, `P(stays) = (1 − x)^2.4`]],
  sym: String.raw`$x$ runs from $0$ on the dense side to $1$ on the other.`,
  code: `for (let i = 0; i < 5200; i++) {
  const x = next(), y = next();
  if (next() < (1 - x) ** 2.4) drawDot(x, y);
}`,
  fig: () => sketch({ draw() { const r = rng(7), W = this.W, p = val('p'); rr(30, 26, W - 60, 340, 40, C.coral); g.save(); rr(30, 26, W - 60, 340, 40); g.clip(); g.fillStyle = NAVY; let k = 0; for (let i = val('n'); i--;) { const u = r(), v = r(); if (r() < Math.pow(1 - u, p)) { k++; g.fillRect(30 + u * (W - 60), 26 + v * 340, 3, 3); } } g.restore(); const P = []; for (let i = 0; i <= 50; i++) P.push(30 + i / 50 * (W - 60), 530 - Math.pow(1 - i / 50, p) * 120); seg(SOFT, 3, 30, 530, W - 30, 530); seg(C.blue, 6, ...P); text('Chance that a dot stays', W * .62, 430, this); say(`${k} of ${val('n')} dots stayed.`); } }) },
};
const lerp1 = (a, b, t) => a + (b - a) * t, turn = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x), turn2 = (a, b, c) => (b.u - a.u) * (c.v - a.v) - (b.v - a.v) * (c.u - a.u);

/* ───────── from entries to pages ───────── */
const LEVEL = id => WIKI[id].level ??= 1 + Math.max(0, ...WIKI[id].on.map(LEVEL)), GUIDE = {};
const wikiLink = (id, words) => `<a class="w" href="#wiki-${id}" title="${WIKI[id].s}">${words ?? WIKI[id].t}</a>`;
const linked = s => s.replace(/\[\[(#?)([\w-]+)\|([^\]]+)\]\]/g, (_, h, id, w) => h ? `<a href="#${id}">${w}</a>` : wikiLink(id, w));
// $formula$ or $formula|plain version$ in a text; without a plain version the simplest commands are spelled out
const spell = t => t.replace(/\\vec\s*(\w)|\\hat\s*(\w)/g, '$1$2').replace(/\\(theta|Theta|gamma|omega|mu|varepsilon|Delta|le)\b/g, (_, n) => ({ theta: 'θ', Theta: 'Θ', gamma: 'γ', omega: 'ω', mu: 'μ', varepsilon: 'ε', Delta: 'Δ', le: '≤' })[n]).replace(/\\sqrt/, '√').replace(/\\log/, ' log ').replace(/\^2/g, '²').replace(/[{}\\]/g, '');
const formulas = s => s.replace(/\$([^$|]+)(?:\|([^$]+))?\$/g, (_, t, p) => tex(t, p ?? spell(t)));
const chips = list => `<p class="chips">${list.join('')}</p>`;
const control = ([k, id, label, a, b, step, v]) => k === 'b' ? `<button id="w-${id}" type="button">${label}</button>` : k === 'c' ? `<label><input id="w-${id}" type="checkbox"${a ? ' checked' : ''}> ${label}</label>` : `<label class="wide">${label} <input id="w-${id}" type="range" min="${a}" max="${b}" step="${step}" value="${v}"></label>`;
const TINT = ['#c5f0e2', '#ffe3a6', '#c9d3ff', '#ffd3dc', '#ffd2c0', '#e3deff', '#fff3df'];

function wikiPage(id) {
  const e = WIKI[id], next = Object.keys(WIKI).filter(k => WIKI[k].on.includes(id));
  return `<section style="background:${TINT[(LEVEL(id) - 1) % 7]}">${crumbs()}<div class="in">
  <figure class="fig" id="wfig"><canvas tabindex="0" role="application" aria-label="Figure: ${e.s}"></canvas><p id="w-say" role="status"></p><div class="ctl">${(e.ctl || []).map(control).join('')}</div></figure>
  <div><h1>${e.t}</h1>${formulas(linked(e.html))}<h2>In symbols</h2><div class="math">${e.math.map(([t, p]) => tex(t, p, true)).join('')}</div>${e.sym ? `<p>${formulas(e.sym)}</p>` : ''}<h2>In code</h2><pre>${escapeHtml(e.code)}</pre></div></div></section>
  <section style="background:#fff"><div class="in three"><div><h2>Builds on</h2>${e.on.length ? chips(e.on.map(k => wikiLink(k))) : '<p>Nothing. This is where it starts.</p>'}</div><div><h2>Leads to</h2>${next.length ? chips(next.map(k => wikiLink(k))) : '<p>This is the end of the line. Back to the guide!</p>'}</div><div><h2>In the guide</h2>${chips(e.used.map(k => `<a class="w" href="#${k}">${GUIDE[k]}</a>`))}</div></div></section>`;
}
const crumbs = () => `<nav class="crumbs" aria-label="Wiki"><button type="button" onclick="history.back()">Back</button><a href="#top">The guide</a><a href="#wiki">All topics</a></nav>`;
function wikiIndex() {
  const names = ['Start here', 'One step up', 'Two steps up', 'Three steps up', 'Four steps up', 'Five steps up', 'Six steps up', 'Seven steps up', 'Eight steps up'], by = {}; Object.keys(WIKI).forEach(k => (by[LEVEL(k)] ??= []).push(k));
  return `<section style="background:#e3deff">${crumbs()}<div class="in one"><div><h1>All topics</h1><p>Every page builds only on pages in the groups above it. If something is unclear, follow a link and go one level deeper.</p></div></div></section>` + Object.keys(by).map((l, i) => `<section class="slim" style="background:${TINT[i % 7]}"><div class="in one"><div><h2>${names[i]}</h2><ul class="index">${by[l].map(k => `<li>${wikiLink(k)}<br>${WIKI[k].s}</li>`).join('')}</ul></div></div></section>`).join('');
}

/* Shows one wiki page at a time in place of the guide, chosen by the address: #wiki, #wiki-lerp, … */
function startWiki() {
  const main = document.querySelector('main'), page = $('page'), title = document.title; let live = null, left = null;
  document.querySelectorAll('main section[id]').forEach(s => { GUIDE[s.id] = s.dataset.name; const mine = Object.keys(WIKI).filter(k => WIKI[k].used.includes(s.id)).sort((a, b) => LEVEL(b) - LEVEL(a)); s.querySelector('details').insertAdjacentHTML('beforebegin', `<p class="deeper"><b>Go deeper</b></p>${chips(mine.map(k => wikiLink(k)))}`); });
  document.querySelectorAll('main [data-w]').forEach(a => { a.className = 'w'; a.href = '#wiki-' + a.dataset.w; a.title = WIKI[a.dataset.w].s; });
  const route = () => {
    const h = location.hash.slice(1), id = h.startsWith('wiki-') && WIKI[h.slice(5)] ? h.slice(5) : null, show = id || h === 'wiki';
    if (live) { dropFigure(live); live = null; }
    if (show) {
      if (!main.hidden) left = { h: main.dataset.h || '', y: scrollY };
      main.hidden = true; page.hidden = false; page.innerHTML = id ? wikiPage(id) : wikiIndex(); document.title = (id ? WIKI[id].t : 'All topics') + ' · ' + title;
      notation(page); if (id) live = WIKI[id].fig(); scrollTo({ top: 0, behavior: 'instant' });
    } else {
      const back = main.hidden; main.hidden = false; page.hidden = true; page.innerHTML = ''; document.title = title;
      if (back && left && left.h === h) scrollTo({ top: left.y, behavior: 'instant' }); else if (back) (h && $(h) || main).scrollIntoView({ behavior: 'instant' }); main.dataset.h = h;
    }
  };
  notation(main);
  addEventListener('hashchange', route); if (location.hash.startsWith('#wiki')) route(); else main.dataset.h = location.hash.slice(1);
}
