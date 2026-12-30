'use strict';
/* Home page: the pot, the rice, the plate builder and the poster grid. Needs paint.js and site.js. */

/* ---------- hero scene ---------- */
const hero = $('hero'), back = $('back'), stage = $('stage'), bx = back.getContext('2d'), sx = stage.getContext('2d');
let W, H, S, sc, frame = 0;
const ptr = { x: -999, y: -999, vx: 0, vy: 0, on: false, down: false, grab: null };

function layout() {
  jobs.length = 0; grainScale = innerWidth < 700 ? 1.6 : 1;
  W = hero.clientWidth; H = hero.clientHeight; S = Math.min(devicePixelRatio || 1, 1.5);
  const floor = clamp(H * .11, 74, 120), fy = H - floor;
  const pw = Math.min(W * (W < 700 ? .86 : .9), (H - floor) * .92), px = W / 2, py = fy - pw * .795;
  const L = clamp(W * .026, 27, 40), r = L * .155;
  hero.style.setProperty('--floor', floor + 'px');
  for (const [c, x] of [[back, bx], [stage, sx]]) { c.width = W * S; c.height = H * S; }

  /* backdrop: sun, Hunza peaks, cloth */
  const pk = (x, y) => [x * W, fy - y * Math.min(H * .8, Math.max(W * .62, H * .6))];
  const small = W < 700;
  const far = small ? [[-.05, 0], [-.05, .62], [.12, .86], [.3, .6], [.44, .74], [.66, 1.0], [.86, .72], [1.05, .84], [1.05, 0]]
                    : [[-.02, 0], [-.02, .5], [.07, .63], [.2, .93], [.31, .66], [.42, .5], [.6, .52], [.7, .7], [.8, .98], [.9, .72], [1.02, .84], [1.02, 0]];
  const caps = small ? [[[.12, .86], [.2, .744], [.15, .76], [.12, .71], [.08, .76], [.04, .748]], [[.66, 1], [.76, .86], [.7, .87], [.67, .81], [.62, .87], [.555, .876]]]
                     : [[[.2, .93], [.255, .795], [.225, .81], [.205, .74], [.175, .8], [.145, .803]], [[.8, .98], [.85, .85], [.825, .86], [.8, .78], [.775, .85], [.75, .84]]];
  const near = [[-.02, 0], [-.02, .3], [.09, .44], [.19, .27], [.33, .4], [.5, .25], [.68, .42], [.8, .26], [.92, .47], [1.02, .33], [1.02, 0]];
  const P = pts => g => { g.beginPath(); poly(g, pts.map(p => pk(...p))); g.fill(); };
  const sunR = small ? W * .3 : Math.min(W, H) * .27, sun = small ? [W * .3, H * .23] : [W * .5, H * .3];
  const dia = Math.max(26, W / 34);
  const bg = sprite(W, H, [
    { draw: g => g.fillRect(-20, -20, W + 40, H + 40), color: C.red, shade: C.garnet, light: C.goldfinch, dry: 0, tone: (u, v) => clamp(.16 - v * .4, 0, .2) },
    { draw: g => { g.translate(...sun); blob(g, sunR, 13, .03, 2); g.fill(); }, color: C.goldfinch, shade: C.red, light: C.butter, tone: (u, v) => clamp((v - .28) * 1.6, 0, .6) },
    { draw: P(far), color: C.ridge, shade: C.garnet, light: C.red, tone: (u, v) => clamp((v - .3) * .8, 0, .5) },
    { draw: g => caps.forEach(c => P(c)(g)), color: C.butter, shade: C.goldfinch, light: C.rice, tone: () => .15 },
    { draw: P(near), color: mix(C.goldfinch, C.red, .5), shade: C.red, light: C.butter, tone: (u, v) => clamp((v - .6) * 1.3, 0, .5) },
    { draw: g => { g.beginPath(); g.moveTo(-20, H + 20); for (let i = -1; i <= 25; i++) g.lineTo(i / 24 * W, fy + Math.sin(i * 2.3) * 2.5); g.lineTo(W + 20, H + 20); g.fill(); }, color: C.goldfinch, shade: C.red, light: C.butter, tone: (u, v) => clamp((v - .97) * 8, 0, .3) },
    { draw: g => { for (const [y] of [[fy + floor * .17], [H - floor * .15]]) for (let i = 0; i <= W / dia; i++) { const x = (i + .5) * dia; g.beginPath(); poly(g, [[-.32, 0], [0, -.26], [.32, 0], [0, .26]], dia * .55, dia * .55, x, y); g.fill(); } }, color: C.garnet, rough: .7, wobble: 3 },
  ], 1);

  /* pot */
  const m = 20, pot = sprite(pw * 1.0 + m * 2, pw * .8 + m * 2, [
    { draw: g => { g.translate(m + pw / 2, m); g.lineWidth = pw * .026; for (const s of [-1, 1]) { g.beginPath(); poly(g, [[.385, .15], [.45, .125], [.485, .17], [.46, .235], [.4, .24]], pw * s, pw); g.stroke(); } }, color: C.goldfinch, shade: C.red },
    { draw: g => { g.translate(m + pw / 2, m); g.beginPath(); poly(g, POT, pw); g.fill(); }, color: C.garnet, shade: C.bistre, light: C.red, dry: .25, tone: (u, v) => clamp(Math.abs(u - .46) * 1.5 - .42 + v * .3, 0, .75) },
    { draw: g => { g.translate(m + pw / 2, m); g.beginPath(); poly(g, [[-.37, .002], [.37, 0], [.383, .043], [-.383, .045]], pw); g.fill(); }, color: C.goldfinch, shade: C.red, light: C.butter, tone: (u) => clamp(Math.abs(u - .45) * 1.2 - .2, 0, .5) },
    { draw: g => { g.translate(m + pw / 2, m); for (let i = -7; i <= 7; i++) { g.beginPath(); poly(g, [[-.018, .115], [.018, .115], [0, .15]], pw, pw, i * .04 * pw, 0); g.fill(); } }, color: C.butter, rough: .6, wobble: 3 },
  ], S);
  const lip = sprite(pw * .8, pw * .09, [{ draw: g => { g.translate(pw * .4, pw * .045); g.beginPath(); poly(g, [[-.355, .02], [-.3, -.018], [-.1, -.034], [.14, -.032], [.31, -.016], [.355, .02], [.3, .04], [-.3, .04]], pw); g.fill(); }, color: C.bistre, light: C.garnet }], S);

  /* logo: every piece is painted and sprung separately */
  const letters = [], lk = pw * .7 / LOGO.w, lx = px - pw * .35, ly = py + pw * .178, pad = 8;
  LOGO.pieces.forEach(({ row, box: [x, y, w, h], d }, i) => {
    const shapes = d.map(p => new Path2D(p)), urdu = row === 1;
    const s = sprite(w * lk + pad * 2, h * lk + pad * 2, [{
      draw: g => { g.translate(pad, pad); g.scale(lk, lk); g.translate(-x, -y); shapes.forEach(p => g.fill(p)); },
      color: urdu ? C.goldfinch : C.butter, shade: urdu ? C.red : C.goldfinch, light: C.rice, rough: .55, dry: .25, wobble: 4,
    }], S);
    letters.push({ s, x: lx + (x + w / 2) * lk, y: ly + (y + h / 2) * lk, oy: 0, vy: 0, a: 0, va: 0, base: 0, i });
  });

  /* loose ingredients */
  const q = clamp(Math.min(W * .062, H * .1), 20, 78);
  /* [kind, size, where it drops 0..1, long shapes get a slimmer body and like to lie flat] */
  const PANTRY = [
    ['onion', 1.05, .1], ['tomato', .95, .9], ['lemon', .78, .22], ['slice', .9, .78], ['cinnamon', .85, .06, 1], ['garlic', .68, .94],
    ['chili', .8, .17, 1], ['anise', .55, .04], ['cardamom', .44, .4, 1], ['nutmeg', .5, .83], ['bay', .8, .97, 1], ['potato', .82, .13],
    ['clove', .42, .56, 1], ['ginger', .8, .87], ['plum', .5, .2], ['pepper', .42, .48], ['chili', .74, .81, 1], ['cardamom', .46, .09, 1],
    ['anise', .46, .6], ['bay', .72, .02, 1], ['clove', .46, .92, 1], ['cinnamon', .72, .85, 1], ['plum', .46, .96], ['nutmeg', .46, .16],
    ['cardamom', .42, .8, 1], ['pepper', .42, .19], ['clove', .42, .07, 1], ['tomato', .6, .03], ['lemon', .6, .98], ['anise', .5, .88],
  ].slice(0, small ? 17 : W < 1100 ? 23 : 30);
  const bigs = PANTRY.map(([k, f, u, long], i) => {
    const v = q * f, R = v * (long ? .66 : k === 'pepper' ? .85 : 1);
    return { s: ingredient(k, v, S), R, long, x: clamp(u * W, R, W - R), y: -v - 60 - i * 95, a: long ? rand(-.6, .6) : rand(0, 6), va: 0, px: 0, py: 0 };
  });
  bigs.forEach(b => { b.px = b.x - rand(-.4, .4); b.py = b.y; });

  const rice = grainSprites(L, S * 1.3, RICE), far2 = grainSprites(L * .62, S, [[C.garnet, C.bistre], [C.ridge, C.garnet], [C.garnet, C.bistre]]);
  sc = {
    fy, pw, px, py, L, r, bg, pot, lip, letters, bigs, rice, far2, grains: [], m, squash: 0, vs: 0, rain: 0, pourLeft: 0,
    max: Math.min(270, W * .1 + 85) | 0, solid: SOLID.map(([x, y]) => [px + x * pw, py + y * pw]),
    dust: Array.from({ length: Math.min(24, W / 55) | 0 }, () => ({ x: rand(0, W), y: rand(-H * .2, H), v: rand(1, 2.2), a: rand(0, 6), w: rand(-.02, .02), k: Math.random() * 3 | 0 })),
  };
  sc.pourLeft = small ? 70 : 130;
  drawBack();
}

/* ---------- physics: each grain is a short verlet stick of three circles ---------- */
const T3 = [0, .5, 1];
function addGrain(x, y, vx = 0, vy = 3) {
  const g = sc.grains; if (g.length > sc.max + 70) return;
  const a = rand(0, 6.283), h = sc.L * .34, c = Math.cos(a) * h, s = Math.sin(a) * h, w = rand(-.5, .5);
  g.push({ ax: x - c, ay: y - s, bx: x + c, by: y + s, pax: x - c - vx + w, pay: y - s - vy, pbx: x + c - vx - w, pby: y + s - vy, k: Math.random() * RICE.length | 0, z: 1, die: 0, c: 0 });
}
let nx = 0, ny = 0;
function hitPot(x, y, r) {
  const { solid, px, py, pw } = sc;
  if (y < py - r || Math.abs(x - px) > pw * .5 + r) return false;
  let inside = false, best = 1e9, bxn = 0, byn = 0;
  for (let i = 0, j = solid.length - 1; i < solid.length; j = i++) {
    const [x1, y1] = solid[j], [x2, y2] = solid[i], ex = x2 - x1, ey = y2 - y1;
    if ((y1 > y) !== (y2 > y) && x < ex * (y - y1) / ey + x1) inside = !inside;
    const t = clamp(((x - x1) * ex + (y - y1) * ey) / (ex * ex + ey * ey), 0, 1), dx = x - x1 - ex * t, dy = y - y1 - ey * t, d = dx * dx + dy * dy;
    if (d < best) { best = d; bxn = dx; byn = dy; }
  }
  const d = Math.sqrt(best) || .001;
  if (!inside && d >= r) return false;
  const p = inside ? -(d + r) / d : (r - d) / d; nx = bxn * p; ny = byn * p; return true;
}
function push(g, t, dx, dy, damp) {           // move the circle at t along the stick
  const w = (1 - t) * (1 - t) + t * t, a = (1 - t) / w, b = t / w;
  g.ax += dx * a; g.ay += dy * a; g.bx += dx * b; g.by += dy * b;
  g.pax += dx * a * damp; g.pay += dy * a * damp; g.pbx += dx * b * damp; g.pby += dy * b * damp;
  g.c = 1;
}
let head = new Int32Array(0), next = new Int32Array(0);
function step() {
  const { grains: G, bigs: B, r, L, fy } = sc, G0 = .1, len = L * .68;
  for (const g of G) {
    const k = g.c ? .945 : .978; g.c = 0;
    let vx = clamp((g.ax - g.pax) * k, -9, 9), vy = clamp((g.ay - g.pay) * k + G0, -9, 9); g.pax = g.ax; g.pay = g.ay; g.ax += vx; g.ay += vy;
    vx = clamp((g.bx - g.pbx) * k, -9, 9); vy = clamp((g.by - g.pby) * k + G0, -9, 9); g.pbx = g.bx; g.pby = g.by; g.bx += vx; g.by += vy;
  }
  for (const b of B) {
    if (b === ptr.grab) { b.px = b.x; b.py = b.y; b.x += clamp((ptr.x - b.x) * .25, -14, 14); b.y += clamp((ptr.y - b.y) * .25, -14, 14); }
    else { const vx = clamp((b.x - b.px) * .996, -13, 13), vy = clamp((b.y - b.py) * .996 + G0, -13, 13); b.px = b.x; b.py = b.y; b.x += vx; b.y += vy; }
    b.ride = b !== ptr.grab && inBowl(b) && b.y > sc.py - b.R * 1.6;   // in the pot: settle on the rice without shoving it out
    if (b.ride) { b.px += (b.x - b.px) * .25; b.va *= .8; if (b.y > sc.py - b.R * .8) { b.y -= .32; b.py += (b.y - b.py) * .2; } }
    b.a += b.va; b.va *= .995;
  }
  const cell = r * 2 + .5, cols = Math.ceil(W / cell) + 4, rows = Math.ceil(H / cell) + 4, n = G.length * 3;
  if (head.length < cols * rows) head = new Int32Array(cols * rows); if (next.length < n) next = new Int32Array(n + 600);
  const d2 = 4 * r * r;
  for (let it = 0; it < 2; it++) {
    head.fill(-1);
    for (let i = 0; i < n; i++) {
      const g = G[i / 3 | 0], t = T3[i % 3], x = g.ax + (g.bx - g.ax) * t, y = g.ay + (g.by - g.ay) * t;
      const cx = clamp((x / cell | 0) + 1, 1, cols - 2), cy = clamp((y / cell | 0) + 1, 1, rows - 2);
      if (y > -20) for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) for (let j = head[(cy + oy) * cols + cx + ox]; j >= 0; j = next[j]) {
        const q = G[j / 3 | 0]; if (q === g) continue;
        const u = T3[j % 3], dx = g.ax + (g.bx - g.ax) * t - q.ax - (q.bx - q.ax) * u, dy = g.ay + (g.by - g.ay) * t - q.ay - (q.by - q.ay) * u, d = dx * dx + dy * dy;
        if (d >= d2 || d === 0) continue;
        const e = Math.sqrt(d), p = (r * 2 - e) / e * .4; push(g, t, dx * p, dy * p, .7); push(q, u, -dx * p, -dy * p, .7);
      }
      next[i] = head[cy * cols + cx]; head[cy * cols + cx] = i;
    }
    for (const g of G) {
      const dx = g.bx - g.ax, dy = g.by - g.ay, d = Math.hypot(dx, dy) || 1, p = (d - len) / d * .5;
      g.ax += dx * p; g.ay += dy * p; g.bx -= dx * p; g.by -= dy * p;
      for (const t of T3) {
        let x = g.ax + (g.bx - g.ax) * t, y = g.ay + (g.by - g.ay) * t;
        if (hitPot(x, y, r)) { push(g, t, nx, ny, .75); x += nx; y += ny; }
        if (y > fy - r + 2) { push(g, t, 0, fy - r + 2 - y, .75); g.pax += (g.ax - g.pax) * .25; g.pbx += (g.bx - g.pbx) * .25; }
        if (W < 700) { if (x < -40 || x > W + 40) g.die = 1, g.z = 0; }   // phones: spill off the sides
         else if (x < r) push(g, t, r - x, 0, .5); else if (x > W - r) push(g, t, W - r - x, 0, .5);
        for (const b of B) { if (b.ride) continue; const ex = x - b.x, ey = y - b.y, m = b.R + r, q = ex * ex + ey * ey; if (q < m * m && q > 0) { const s = Math.sqrt(q), k = (m - s) / s; push(g, t, ex * k * .85, ey * k * .85, .6); b.x -= ex * k * .03; b.y -= ey * k * .03; } }
        if (ptr.on && !ptr.grab && !ptr.down) { const ex = x - ptr.x, ey = y - ptr.y, m = 30 + r, q = ex * ex + ey * ey; if (q < m * m && q > 0) { const s = Math.sqrt(q), k = Math.min(m - s, 5) / s; push(g, t, ex * k, ey * k, .45); } }
      }
    }
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      if (hitPot(b.x, b.y, b.R)) { b.x += nx; b.y += ny; b.px += nx * .7; b.py += ny * .7; }
      if (b.y > fy - b.R + 5) { const p = b.y - (fy - b.R + 5); b.y -= p; b.py -= p * .55; const v = b.x - b.px; b.px += v * .008; b.va += (v / b.R - b.va) * .3; if (b.long) b.va -= Math.sin(2 * b.a) * .006; }
      if (b.x < b.R) { b.px = b.R - (b.px - b.x) * .4; b.x = b.R; } else if (b.x > W - b.R) { b.px = W - b.R - (b.px - b.x) * .4; b.x = W - b.R; }
      for (let j = 0; j < i; j++) { const q = B[j], dx = b.x - q.x, dy = b.y - q.y, m = b.R + q.R, d = Math.hypot(dx, dy) || 1; if (d < m) { const p = (m - d) / d * .5; b.x += dx * p; b.y += dy * p; q.x -= dx * p; q.y -= dy * p; b.px += dx * p * .6; b.py += dy * p * .6; q.px -= dx * p * .6; q.py -= dy * p * .6; } }
    }
  }
}
const inBowl = b => Math.abs(b.x - sc.px) < sc.pw * .35 && b.y < sc.py + sc.pw * .1;
const inPot = (x, y) => y > sc.py && y < sc.fy && Math.abs(x - sc.px) < sc.pw * .47;
function jolt() {                              // smack the pot, rice jumps
  sc.vs = -.03;
  for (const g of sc.grains) if (Math.abs(g.ax - sc.px) < sc.pw * .4 && g.ay < sc.py + sc.pw * .1 && g.ay > sc.py - sc.pw * .3) { const v = rand(3, 8.5), h = rand(-1.8, 1.8); g.pay = g.ay + v; g.pby = g.by + v + rand(-1, 1); g.pax = g.ax - h; g.pbx = g.bx - h; }
  for (const b of sc.bigs) if (Math.abs(b.x - sc.px) < sc.pw * .42 && b.y < sc.py + sc.pw * .1 && b.y > sc.py - sc.pw * .35) { b.py = b.y + rand(4, 8); b.px = b.x - rand(-2, 2); b.va = rand(-.12, .12); }
  sc.letters.forEach(l => { l.vy -= rand(2, 5.5); l.va += rand(-.05, .05); });
}

function tick(dt) {
  const s = sc;
  if (s.pourLeft > 0) for (let i = 0; i < 2 && s.pourLeft > 0; i++, s.pourLeft--) addGrain(s.px + rand(-1, 1) * s.pw * .2, rand(-90, -20), rand(-.4, .4), 3);
  if (!calm) { s.rain += dt * clamp(W / 260, 2.5, 5.5); while (s.rain > 1) { s.rain--; addGrain(rand(20, W - 20), -30, rand(-.3, .3), 2.5); } }
  if (ptr.down && !ptr.grab) for (let i = 0; i < 1 + (frame & 1); i++) addGrain(ptr.x + rand(-16, 16), ptr.y + rand(-16, 16), clamp(ptr.vx * .3, -6, 6) + rand(-1, 1), clamp(ptr.vy * .3, -6, 6) + rand(-1, 2));
  /* retire the oldest settled grains so it never floods */
  let extra = s.grains.length - s.max;
  for (const g of s.grains) { if (extra <= 0) break; if (g.die) extra--; else if (g.c && !(Math.abs(g.ax - s.px) < s.pw * .36 && g.ay < s.py + s.pw * .11)) { g.die = 1; extra--; } }
  if (extra > 0) for (const g of s.grains) if (extra-- > 0) g.die = 1; else break;
  for (let i = s.grains.length - 1; i >= 0; i--) { const g = s.grains[i]; if (g.die && (g.z -= dt * 2.2) <= 0) s.grains.splice(i, 1); }
  step(); step();
  s.vs += -s.squash * .22; s.vs *= .82; s.squash += s.vs;
  for (const l of s.letters) {
    if (ptr.on) { const d = Math.hypot(l.x - ptr.x, l.y - ptr.y); if (d < s.pw * .09) { l.va += clamp(ptr.vx, -20, 20) * .0009; l.vy += clamp(ptr.vy, -20, 20) * .035; } }
    l.vy += -l.oy * .16; l.vy *= .84; l.oy += l.vy; l.va += -l.a * .14; l.va *= .87; l.a += l.va;
  }
  for (const d of s.dust) { d.y += d.v; d.a += d.w; if (d.y > s.fy) { d.y = -30; d.x = rand(0, W); } }
  ptr.vx *= .8; ptr.vy *= .8;
}

/* ---------- drawing ---------- */
let backStep = -1;
function drawBack(t) {                         // mountains: a new painting every 1 / BACKDROP_FPS seconds
  const i = t === undefined ? -1 : Math.floor(t / 1000 * BACKDROP_FPS);
  if (i >= 0 && i === backStep) return;
  backStep = i; bx.drawImage(frameOf(sc.bg, Math.max(i, 0)), 0, 0, back.width, back.height);
}
function blit(c, s, x, y, a, z = 1, f = frame) { const q = Math.cos(a) * S * z, w = Math.sin(a) * S * z; c.setTransform(q, w, -w, q, x * S, y * S); c.drawImage(frameOf(s, f), -s.w / 2, -s.h / 2, s.w, s.h); }
function draw() {
  const s = sc, c = sx, pw = s.pw;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, stage.width, stage.height);
  for (const d of s.dust) blit(c, s.far2[d.k], d.x, d.y, d.a);
  blit(c, s.lip, s.px, s.py, 0);
  s.grains.forEach((g, i) => blit(c, s.rice[g.k], (g.ax + g.bx) / 2, (g.ay + g.by) / 2, Math.atan2(g.by - g.ay, g.bx - g.ax), g.z, frame + g.k));
  const item = (b, i) => blit(c, b.s, b.x, b.y, b.a, b === ptr.grab ? 1.06 : 1, frame + i);
  s.bigs.forEach((b, i) => { if (inBowl(b) && b !== ptr.grab) item(b, i); });            // behind the rim
  const q = s.squash, base = s.py + pw * .8;    // squash from the floor up
  c.setTransform(S * (1 - q), 0, 0, S * (1 + q), s.px * S, base * S);
  c.drawImage(frameOf(s.pot, frame), -pw / 2 - s.m, -pw * .8 - s.m, s.pot.w, s.pot.h);
  for (const l of s.letters) blit(c, l.s, l.x, l.y + l.oy, l.base + l.a, 1, frame + l.i);
  s.bigs.forEach((b, i) => { if (!inBowl(b) || b === ptr.grab) item(b, i); });
}

/* ---------- input ---------- */
const bigAt = (x, y) => sc.bigs.find(b => Math.hypot(b.x - x, b.y - y) < b.R + 8);
const place = e => { const b = stage.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
stage.addEventListener('pointermove', e => {
  const [x, y] = place(e); if (ptr.on) { ptr.vx = x - ptr.x; ptr.vy = y - ptr.y; } ptr.x = x; ptr.y = y; ptr.on = true; wake();
  if (e.pointerType === 'mouse') stage.style.cursor = ptr.grab ? 'grabbing' : bigAt(x, y) ? 'grab' : 'pointer';
});
stage.addEventListener('pointerdown', e => {
  if (e.button) return; [ptr.x, ptr.y] = place(e); ptr.vx = ptr.vy = 0; ptr.on = true; wake();
  ptr.grab = bigAt(ptr.x, ptr.y) || null;
  if (!ptr.grab && inPot(ptr.x, ptr.y)) { jolt(); return; }
  ptr.down = true; stage.setPointerCapture(e.pointerId);
  if (!ptr.grab) for (let i = 0; i < 12; i++) addGrain(ptr.x + rand(-26, 26), ptr.y + rand(-26, 26), rand(-3, 3), rand(-4, 1));
});
const release = e => { ptr.down = false; ptr.grab = null; if (e.pointerType !== 'mouse' || e.type === 'pointerleave') ptr.on = false; };
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) stage.addEventListener(t, release);
/* dragging an ingredient on touch must not scroll the page */
stage.addEventListener('touchstart', e => { const [x, y] = place(e.touches[0]); if (bigAt(x, y)) e.preventDefault(); }, { passive: false });
$('pour').addEventListener('click', () => { sc.pourLeft = Math.min(sc.pourLeft + 60, 120); jolt(); wake(); });

/* ---------- poster grid: every grain leans away from you ---------- */
const field = $('field'), grid = $('grid'), gx = grid.getContext('2d');
const URDU = 'ہنزہ یادگار بریانی';
let F, fp = { x: -9999, y: -9999, v: 0 };
function layoutField() {
  const w = field.clientWidth, narrow = w < 700, cols = narrow ? 6 : 12, rows = narrow ? 6 : 4, gw = Math.min(w * .86, 1180), cw = gw / cols, ch = cw * 2.15;
  const pad = narrow ? 70 : 110, h = rows * ch + pad * 2, x0 = (w - gw) / 2, signCols = narrow ? 6 : 5, L = ch * .84;
  grid.width = w * S; grid.height = h * S; grid.style.height = h + 'px';
  const sw = signCols * cw;
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (r < rows - 1 || c < cols - signCols) cells.push({ x: x0 + (c + .5) * cw, y: pad + (r + .5) * ch, k: (c * 5 + r * 3) % RICE.length, base: ((c * 7 + r * 11) % 5 - 2) * .08 + ((c + r * 2) % 3 ? 1.57 : -1.57), a: 0, v: 0, p: rand(0, 6) });
  F = { w, h, cells, L, s: grainSprites(L, S, RICE.map(([a, b], i) => i === 4 ? [C.goldfinch, C.red] : [C.rice, C.goldfinch]), 5), bg: sprite(w, h, [{ draw: g => g.fillRect(-20, -20, w + 40, h + 40), color: C.garnet, shade: C.bistre, light: C.red, dry: 0 }], 1) };
  paintSign(sw, ch, x0 + gw - sw / 2, pad + (rows - .5) * ch);
}
/* the sign takes the last cells of the grid, painted like everything else */
let urduReady = false;
function paintSign(w, h, x, y) {
  const latin = TITLE.join(' '), gap = 7, adv = c => c === ' ' ? 34 : LETTERS[c][0] + gap;
  const k = w * .94 / [...latin].reduce((n, c) => n + adv(c), -gap);
  const layers = [{ draw: g => {
    let cx = w * .03; g.beginPath();
    [...latin].forEach((c, i) => { if (c !== ' ') for (const p of LETTERS[c].slice(1)) poly(g, p, k, k, cx, h * .68 + ((i * 5) % 4 - 1.5) * k * 3); cx += adv(c) * k; });
    g.fill('evenodd');
  }, color: C.goldfinch, shade: C.red, light: C.butter, rough: .45, dry: 0, wobble: 2 }];
  if (urduReady) layers.push({ draw: g => {
    g.font = '700 100px Marhey'; g.direction = 'rtl'; g.textAlign = 'center';
    g.font = `700 ${100 * w * .94 / g.measureText(URDU).width}px Marhey`; g.fillText(URDU, w / 2, h * .46);
  }, color: C.rice, shade: C.goldfinch, rough: .38, dry: 0, wobble: 1.5, tone: (u, v) => clamp((v - .3) * .6, 0, .2) });
  F.sign = { s: sprite(w, h, layers, S), x, y };
}
document.fonts.load('700 60px Marhey', URDU).then(f => { if (f.length) { urduReady = true; layoutField(); if (calm) drawField(0); } }).catch(() => {});

function drawField(t) {
  gx.setTransform(1, 0, 0, 1, 0, 0); breathe(gx, F.bg, t, grid.width, grid.height);
  blit(gx, F.sign.s, F.sign.x, F.sign.y, 0);
  F.cells.forEach((c, i) => {
    const dx = c.x - fp.x, dy = c.y - fp.y, d = Math.hypot(dx, dy), R = F.L * 1.7;
    const lean = calm ? 0 : Math.sin(t / 1300 + c.x * .006 + c.p * .15) * .06;
    const aim = d < R ? (dx > 0 ? 1 : -1) * (1 - d / R) * 1.1 : lean;
    c.v += (aim - c.a) * .07; c.v *= .84; c.a += c.v;
    blit(gx, F.s[c.k], c.x, c.y, c.base + c.a, 1, frame + i);
  });
}
field.addEventListener('pointermove', e => { const b = grid.getBoundingClientRect(); fp.x = e.clientX - b.left; fp.y = e.clientY - b.top; wake(); });
field.addEventListener('pointerdown', e => { const b = grid.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; for (const c of F.cells) { const d = Math.hypot(c.x - x, c.y - y); if (d < F.L * 2) c.v += (c.x > x ? 1 : -1) * .5 * (1 - d / (F.L * 2)); } });
field.addEventListener('pointerleave', () => { fp.x = fp.y = -9999; });

/* ---------- build a plate (front end only: options and order list are placeholders) ---------- */
const order = $('order'), form = $('plate-form'), ground = $('ground'), plate = $('plate'), px2 = plate.getContext('2d');
let dish = null, groundArt = null, PS = 0;
const gd = ground.getContext('2d');
function drawGround(t) { gd.clearRect(0, 0, ground.width, ground.height); breathe(gd, groundArt, t, ground.width, ground.height); }
/* links from the menu page arrive as index.html?filling=beef#order */
const want = new URLSearchParams(location.search).get('filling');
for (const el of form.elements.filling) if (el.value === want) el.checked = true;
const picked = () => Object.fromEntries(new FormData(form));
function layoutOrder() {
  const w = order.clientWidth, h = order.clientHeight;
  ground.width = w; ground.height = h;
  groundArt = sprite(w, h, [{ draw: g => { g.beginPath(); g.moveTo(-20, -20); g.lineTo(w + 20, -20); for (let i = 25; i >= -1; i--) g.lineTo(i / 24 * w, h - 12 + Math.sin(i * 2.9) * 5); g.fill(); }, color: C.goldfinch, shade: C.red, light: C.butter, dry: 0, tone: () => .02 }], 1);
  drawGround(0);
  PS = plate.clientWidth; plate.width = plate.height = PS * S; paintPlate();
}
function paintPlate() { dish = dishSprite(picked(), PS, S); drawPlate(); }
function drawPlate() { if (dish) { px2.clearRect(0, 0, plate.width, plate.height); px2.drawImage(frameOf(dish, frame), 0, 0, plate.width, plate.height); } }
form.addEventListener('change', () => { $('added').textContent = ''; paintPlate(); if (!calm) plate.animate([{ transform: 'rotate(-5deg) scale(.95)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,1.4,.4,1)' }); });

let ot; new ResizeObserver(() => { if (ground.height !== order.clientHeight || ground.width !== order.clientWidth) { clearTimeout(ot); ot = setTimeout(layoutOrder, 80); } }).observe(order);

form.addEventListener('submit', e => {
  e.preventDefault(); const o = picked(); addToCart(o); $('added').textContent = `${cap(o.filling)} biryani added to your order.`;
});

/* ---------- loop ---------- */
let last = 0, acc = 0, boil = 0, awake = 0, seen = { hero: true, field: false, order: false };
const wake = () => { awake = performance.now() + 4000; };
new IntersectionObserver(es => es.forEach(e => { seen[e.target.id] = e.isIntersecting; })).observe(hero);
new IntersectionObserver(es => es.forEach(e => { seen[e.target.id] = e.isIntersecting; })).observe(field);
new IntersectionObserver(es => es.forEach(e => { seen[e.target.id] = e.isIntersecting; })).observe($('order'));
function loop(t) {
  requestAnimationFrame(loop);
  if (t - last < 1000 / (ptr.grab ? 60 : MOTION_FPS) - 3) return;   // full rate only while dragging
  const dt = Math.min((t - last) / 1000, .07); last = t;
  if (calm && t > awake) return;                // reduced motion: only moves when touched
  let boiled = false; if (t - boil > BOIL_MS) { boil = t; frame++; boiled = true; }
  if (seen.hero) { acc += dt; let n = 0; while (acc >= 1 / 60 && n++ < 5) { acc -= 1 / 60; tick(1 / 60); } if (n > 5) acc = 0; drawBack(t); draw(); }
  if (seen.field) drawField(t);
  if (seen.order) { drawGround(t); if (boiled) drawPlate(); }
}
let lw = 0, lh = 0, rt;
function build() { lw = innerWidth; lh = innerHeight; layout(); layoutField(); layoutOrder(); if (calm) { for (let i = 0; i < 420; i++) tick(1 / 60); draw(); drawField(0); wake(); } }
addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth !== lw || Math.abs(innerHeight - lh) > 130) build(); }, 200); });
build(); requestAnimationFrame(loop);
