'use strict';
/* Hunza Yadgar Biryani: shared settings, palette and the textured cut-paper painter. No dependencies. */

const C = {
  bistre: [33, 1, 0], goldfinch: [230, 163, 65], butter: [254, 206, 121],
  red: [177, 74, 54], garnet: [140, 9, 2], rice: [255, 240, 207], ridge: [158, 45, 30],
};
const TITLE = ['HUNZA', 'YADGAR', 'BIRYANI'];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOTION_FPS = 24;                     // picture rate, stop-motion feel. Raise to 60 for silky, lower for choppier
const BOIL_MS = 520;                       // how often the hand-painted texture redraws
const BACKDROP_FPS = .5;                   // mountains on the home page: paintings per second (.5 = one every 2 seconds)
const DRIFT_MS = 5200;                     // other backgrounds: time to melt from one painted version to the next
const FRAMES = calm ? 1 : 3;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- pigment noise (tileable, evenly distributed 0..1) ---------- */
const NS = 512, NM = NS - 1;
function noise(octaves) {
  const out = new Float32Array(NS * NS);
  for (const [cells, amp] of octaves) {
    const lat = Float32Array.from({ length: cells * cells }, Math.random), k = cells / NS;
    for (let y = 0; y < NS; y++) {
      const gy = y * k, y0 = gy | 0, y1 = (y0 + 1) % cells; let fy = gy - y0; fy *= fy * (3 - 2 * fy);
      for (let x = 0; x < NS; x++) {
        const gx = x * k, x0 = gx | 0, x1 = (x0 + 1) % cells; let fx = gx - x0; fx *= fx * (3 - 2 * fx);
        const a = lat[y0 * cells + x0], b = lat[y0 * cells + x1], c = lat[y1 * cells + x0], d = lat[y1 * cells + x1];
        out[y * NS + x] += amp * (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy);
      }
    }
  }
  const sorted = Float32Array.from(out).sort(), lo = sorted[0], hi = sorted[sorted.length - 1];
  const cdf = new Float32Array(1025); let j = 0;
  for (let i = 0; i <= 1024; i++) { const v = lo + (hi - lo) * i / 1024; while (j < sorted.length && sorted[j] < v) j++; cdf[i] = j / sorted.length; }
  for (let i = 0; i < out.length; i++) out[i] = cdf[((out[i] - lo) / (hi - lo) * 1024) | 0];
  return out;
}
const FINE = noise([[512, .5], [256, .8], [128, .45]]);
const BLOT = noise([[5, 1], [11, .7], [27, .5], [64, .35]]);

/* ---------- painter: flat shape in, gouache out ---------- */
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* layer: {draw(ctx), color, shade, light, tone(u,v) 0..1 chance of shade, rough, dry} */
function paint(out, layer, S, f, seed) {
  const W = out.canvas.width, H = out.canvas.height;
  const m = canvas(W, H), g = m.getContext('2d', { willReadFrequently: true });
  g.setTransform(S, 0, 0, S, 0, 0); g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = g.lineCap = 'round';
  layer.draw(g);
  const soft = 2.4 * S / grainScale, sm = canvas(W / soft, H / soft), sg = sm.getContext('2d');
  sg.imageSmoothingQuality = 'high'; sg.drawImage(m, 0, 0, sm.width, sm.height);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(sm, 0, 0, W, H);
  const src = g.getImageData(0, 0, W, H).data, img = g.createImageData(W, H), d = img.data;
  const col = layer.color, sh = layer.shade || mix(col, C.bistre, .3), li = layer.light || mix(col, C.butter, .45);
  const rough = layer.rough ?? .62, dry = layer.dry ?? .8, wob = (layer.wobble ?? 5) * S / grainScale, tone = layer.tone;
  const k = grainScale / S, o1 = seed * 71 + f * 149, o2 = seed * 37 + f * 211, bo = seed * 53 + f * 6;
  for (let y = 0; y < H; y++) {
    const ny = (y * k) | 0, v = y / H;
    for (let x = 0; x < W; x++) {
      const nx = (x * k) | 0;
      const wb = BLOT[((ny + o1 & NM) << 9) + (nx + o2 & NM)] - .5;
      const sx = clamp(x + wb * wob | 0, 0, W - 1), sy = clamp(y - wb * wob | 0, 0, H - 1);
      const a0 = src[(sy * W + sx) * 4 + 3]; if (a0 < 12) continue;
      const n = FINE[((ny + o1 & NM) << 9) + (nx + o2 & NM)];
      let a = (a0 / 255 - .5 + (n - .5) * rough) * 5 + .5; if (a <= 0) continue; if (a > 1) a = 1;
      const b = BLOT[((ny + bo & NM) << 9) + (nx + bo * 2 & NM)];
      const n2 = FINE[((ny + o2 + 90 & NM) << 9) + (nx + o1 + 200 & NM)];
      let r = col[0], gg = col[1], bl = col[2], t;
      t = (b - .5) * .3;                                   // slow pigment pooling
      if (n2 < b * .32) t += .16;                          // crayon tooth
      if (tone && n2 < tone(x / W, v)) t += .5;            // stippled shadow
      if (t > 0) { r += (sh[0] - r) * t; gg += (sh[1] - gg) * t; bl += (sh[2] - bl) * t; }
      else { t = -t * 1.1; r += (li[0] - r) * t; gg += (li[1] - gg) * t; bl += (li[2] - bl) * t; }
      if (n > .975 && b < .6) { r += (li[0] - r) * .55; gg += (li[1] - gg) * .55; bl += (li[2] - bl) * .55; }
      if (dry && b < .16 && n2 > .72) a *= 1 - dry * .5;   // dry brush, ground shows through
      const i = (y * W + x) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = bl; d[i + 3] = a * 255;
    }
  }
  g.putImageData(img, 0, 0); out.drawImage(m, 0, 0);
}

let grainScale = 1;                        // >1 = finer texture, for small screens
let jobs = [], working = false, seedN = 1;
function work() { const j = jobs.shift(); if (!j) { working = false; return; } j(); setTimeout(work, 0); }
function sprite(w, h, layers, S) {
  const s = { w, h, frames: [] }, seed = seedN++;
  const build = f => { const c = canvas(Math.ceil(w * S), Math.ceil(h * S)), x = c.getContext('2d'); layers.forEach((l, i) => paint(x, l, S, f, seed + i * 5)); s.frames[f] = c; };
  build(0);
  for (let f = 1; f < FRAMES; f++) jobs.push(() => build(f));   // later frames fill in behind first paint
  if (!working) { working = true; setTimeout(work, 60); }
  return s;
}
const frameOf = (s, f) => s.frames[f % s.frames.length] || s.frames[0];
const poly = (g, pts, sx = 1, sy = sx, ox = 0, oy = 0) => { pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](ox + x * sx, oy + y * sy)); g.closePath(); };

/* large backgrounds never flick between frames, they slowly melt into the next one */
function breathe(ctx, s, t, w, h) {
  const p = calm ? 0 : t / DRIFT_MS, i = Math.floor(p), f = p - i;
  ctx.drawImage(frameOf(s, i), 0, 0, w, h);
  if (f > 0 && s.frames.length > 1) { ctx.globalAlpha = f * f * (3 - 2 * f); ctx.drawImage(frameOf(s, i + 1), 0, 0, w, h); ctx.globalAlpha = 1; }
}

/* ---------- shapes ---------- */
const LETTERS = {
  H: [78, [[0, 2], [24, 0], [25, 37], [52, 36], [51, 1], [76, 0], [78, 99], [53, 100], [53, 60], [26, 61], [27, 100], [2, 98]]],
  U: [76, [[0, 0], [25, 2], [26, 62], [32, 74], [44, 75], [50, 63], [50, 0], [75, 1], [75, 68], [62, 92], [40, 101], [15, 93], [1, 70]]],
  N: [82, [[0, 0], [25, 1], [57, 52], [56, 0], [81, 2], [80, 100], [58, 99], [25, 48], [26, 100], [1, 99]]],
  Z: [72, [[3, 0], [71, 2], [70, 22], [33, 76], [72, 75], [71, 100], [0, 99], [1, 79], [38, 25], [2, 26]]],
  A: [84, [[29, 0], [56, 1], [84, 100], [58, 99], [53, 80], [31, 81], [26, 100], [0, 98]], [[42, 30], [49, 60], [35, 61]]],
  Y: [80, [[0, 0], [27, 1], [40, 34], [54, 0], [80, 2], [53, 60], [52, 100], [27, 99], [28, 60]]],
  D: [78, [[0, 1], [38, 0], [64, 14], [78, 45], [70, 80], [42, 100], [1, 99]], [[25, 24], [37, 24], [51, 38], [52, 60], [40, 76], [25, 76]]],
  G: [80, [[46, 0], [74, 10], [66, 32], [46, 24], [30, 33], [25, 52], [32, 70], [46, 77], [56, 73], [56, 62], [42, 61], [43, 43], [79, 44], [79, 84], [48, 101], [18, 92], [0, 62], [4, 28], [20, 8]]],
  R: [76, [[0, 0], [46, 1], [70, 16], [71, 42], [54, 58], [76, 99], [48, 100], [32, 65], [25, 65], [26, 100], [1, 99]], [[25, 22], [40, 22], [47, 31], [41, 43], [25, 44]]],
  B: [74, [[0, 1], [45, 0], [68, 14], [67, 36], [56, 47], [73, 62], [72, 86], [48, 100], [1, 99]], [[25, 20], [38, 20], [44, 29], [38, 39], [25, 39]], [[25, 59], [41, 58], [48, 68], [42, 80], [25, 80]]],
  O: [82, [[28, 1], [56, 0], [77, 20], [82, 52], [73, 82], [50, 100], [26, 99], [7, 82], [0, 48], [8, 18]], [[34, 23], [50, 23], [57, 38], [57, 62], [48, 77], [33, 76], [25, 60], [26, 37]]],
  T: [72, [[0, 1], [71, 0], [72, 23], [49, 24], [50, 100], [24, 99], [24, 25], [1, 25]]],
  M: [98, [[6, 1], [30, 0], [49, 44], [67, 0], [92, 2], [98, 99], [74, 100], [71, 48], [58, 78], [41, 79], [28, 47], [25, 100], [0, 98]]],
  E: [62, [[0, 0], [60, 1], [59, 23], [26, 22], [26, 39], [53, 38], [52, 59], [26, 60], [26, 77], [62, 76], [61, 100], [1, 99]]],
  C: [74, [[46, 0], [73, 9], [67, 32], [47, 24], [31, 32], [26, 52], [32, 69], [48, 77], [68, 68], [74, 90], [48, 101], [19, 92], [0, 62], [4, 28], [20, 8]]],
  I: [27, [[0, 0], [26, 2], [27, 99], [1, 100]]],
};
/* pot, in units of its own width; origin = centre of the rim */
const POT = [[-.37, 0], [.37, 0], [.385, .045], [.3, .1], [.43, .215], [.5, .41], [.46, .61], [.33, .765], [.12, .8], [-.14, .795], [-.34, .765], [-.465, .6], [-.5, .4], [-.42, .21], [-.3, .1], [-.385, .045]];
const BOWL = [[.33, 0], [.24, .07], [0, .095], [-.24, .07], [-.33, 0]];
const SOLID = [POT[0], ...BOWL.slice().reverse(), ...POT.slice(1)];

function grainPath(g, L, flip, fat) {           // long body, notched germ end
  const y = v => v * L * flip * fat, x = v => v * L;
  g.beginPath(); g.moveTo(x(-.5), 0);
  g.bezierCurveTo(x(-.5), y(-.12), x(-.3), y(-.17), x(-.05), y(-.17));
  g.bezierCurveTo(x(.15), y(-.17), x(.25), y(-.15), x(.32), y(-.09));
  g.bezierCurveTo(x(.36), y(-.05), x(.4), y(-.08), x(.45), y(-.06));
  g.bezierCurveTo(x(.52), y(-.02), x(.5), y(.05), x(.44), y(.08));
  g.bezierCurveTo(x(.3), y(.15), x(.1), y(.17), x(-.1), y(.165));
  g.bezierCurveTo(x(-.35), y(.15), x(-.5), y(.1), x(-.5), 0);
  g.fill();
}
function grainSprites(L, S, colors, wobble = 1.5) {
  return colors.map(([color, shade], i) => sprite(L * 1.16, L * .5, [{
    draw: g => { g.translate(L * .58, L * .25); grainPath(g, L, i % 2 ? 1 : -1, .92 + (i % 3) * .1); },
    color, shade, light: C.rice, rough: .55, dry: 0, wobble, tone: (u, v) => clamp((v - .5) * 2.6, 0, .7),
  }], S));
}
const RICE = [[C.rice, C.goldfinch], [C.rice, C.goldfinch], [C.butter, C.goldfinch], [C.rice, C.goldfinch], [C.goldfinch, C.red], [C.butter, C.goldfinch], [C.rice, C.goldfinch]];

function blob(g, r, n, jit, s) { g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = r * (1 + Math.sin(i * 2.4 + s) * jit); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); }
const low = (u, v) => clamp((u + v - 1) * 1.1, 0, .6);
function ingredient(kind, R, S) {
  const D = R * 2.3, at = fn => g => { g.translate(D / 2, D / 2); fn(g); };
  const ring = (r, w, s) => at(g => { blob(g, r, 26, .02, s); g.lineWidth = w; g.stroke(); });
  const wedges = (n, r0, r1, gap) => at(g => { for (let i = 0; i < n; i++) { const a = i / n * 6.283, h = 3.1416 / n - gap; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a - h) * r1 * .93, Math.sin(a - h) * r1 * .93); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a + h) * r1 * .93, Math.sin(a + h) * r1 * .93); g.closePath(); g.fill(); } });
  const disc = (r, n = 26, j = .015) => at(g => { blob(g, r, n, j, 1); g.fill(); });
  /* helpers for the spices: P = filled shape in units of R, line = brush stroke */
  const P = (...shapes) => at(g => { for (const p of shapes) { g.beginPath(); poly(g, p, R); g.fill(); } });
  const line = (w, ...ls) => at(g => { g.lineWidth = R * w; for (const [x, y, cx, cy, X, Y] of ls) { g.beginPath(); g.moveTo(x * R, y * R); g.quadraticCurveTo(cx * R, cy * R, X * R, Y * R); g.stroke(); } });
  const dots = (...ds) => at(g => { for (const [x, y, q] of ds) { g.beginPath(); g.arc(x * R, y * R, q * R, 0, 7); g.fill(); } });
  const fine = { rough: .45, wobble: 1.5, dry: 0 }, wood = mix(C.red, C.bistre, .4), leaf = mix(C.goldfinch, C.bistre, .42), prune = mix(C.garnet, C.bistre, .62);
  const L = {
    cinnamon: [{ draw: P([[-1.05, -.5], [.98, -.56], [1.05, -.2], [-1, -.12]], [[-.92, -.12], [1.08, -.18], [1.04, .2], [-.98, .24]], [[-1.06, .22], [.94, .17], [1, .52], [-1, .56]]), color: wood, shade: C.bistre, light: C.goldfinch, tone: low }, { draw: line(.055, [-.85, -.32, 0, -.42, .8, -.38], [-.75, .06, 0, .02, .85, 0], [-.85, .4, 0, .42, .75, .34]), color: C.goldfinch, ...fine }, { draw: P([[-.14, -.62], [.14, -.62], [.16, .62], [-.12, .62]]), color: C.butter, shade: C.goldfinch, ...fine }],
    chili: [{ draw: at(g => { g.beginPath(); g.moveTo(-.72 * R, -.42 * R); g.bezierCurveTo(-.2 * R, -.72 * R, .75 * R, -.3 * R, 1.08 * R, .52 * R); g.bezierCurveTo(.5 * R, .32 * R, -.35 * R, .42 * R, -.8 * R, -.02 * R); g.closePath(); g.fill(); }), color: C.garnet, shade: C.bistre, light: C.red, tone: low }, { draw: line(.07, [-.45, -.3, .2, -.38, .68, .08]), color: C.red, light: C.butter, ...fine }, { draw: P([[-1.08, -.5], [-.98, -.62], [-.72, -.48], [-.58, -.44], [-.68, .04], [-.84, 0], [-.84, -.3]]), color: C.goldfinch, shade: C.bistre, ...fine }],
    cardamom: [{ draw: P([[-1.02, .02], [-.6, -.42], [-.05, -.56], [.55, -.42], [1.05, -.02], [.6, .4], [0, .56], [-.6, .42]]), color: C.butter, shade: leaf, light: C.rice, tone: low }, { draw: line(.06, [-.85, 0, 0, -.55, .88, -.02], [-.85, .02, 0, .02, .88, 0], [-.85, .04, 0, .6, .88, .02]), color: leaf, ...fine }],
    clove: [{ draw: P([[-1, -.1], [.3, -.2], [.62, -.5], [.72, -.22], [1.02, -.24], [.82, 0], [1.02, .26], [.72, .22], [.6, .5], [.3, .2], [-1, .12]]), color: mix(C.bistre, C.garnet, .3), light: C.red }, { draw: dots([.62, 0, .2]), color: C.goldfinch, shade: C.red, ...fine }],
    bay: [{ draw: P([[-1.08, .02], [-.55, -.34], [0, -.46], [.55, -.32], [1.08, 0], [.55, .34], [0, .46], [-.55, .32]]), color: leaf, shade: C.bistre, light: C.goldfinch, tone: low }, { draw: line(.055, [-1, .02, 0, -.04, .95, 0], [-.5, 0, -.38, -.16, -.2, -.28], [0, 0, .12, -.16, .3, -.27], [-.5, 0, -.38, .16, -.2, .28], [0, 0, .12, .16, .3, .26]), color: C.butter, ...fine }],
    nutmeg: [{ draw: disc(R, 18, .03), color: wood, shade: C.bistre, tone: low }, { draw: disc(R * .8, 18, .03), color: C.butter, shade: C.goldfinch }, { draw: line(.09, [-.6, -.1, -.3, -.5, 0, -.12], [0, -.12, .3, -.55, .58, -.12], [-.5, .3, -.2, 0, .06, .3], [.06, .3, .3, .02, .52, .28], [-.1, -.6, .1, -.45, .24, -.6], [-.2, .6, .05, .45, .26, .56]), color: wood, ...fine }],
    garlic: [{ draw: P([[-.1, -1.06], [.14, -1.04], [.2, -.62], [.62, -.36], [.92, .14], [.8, .62], [.4, .9], [-.36, .92], [-.82, .64], [-.94, .12], [-.6, -.38], [-.18, -.62]]), color: C.rice, shade: C.goldfinch, tone: low }, { draw: line(.055, [-.05, -.7, -.75, 0, -.42, .78], [.04, -.7, -.12, 0, 0, .84], [.1, -.7, .75, 0, .42, .78]), color: mix(C.red, C.butter, .35), ...fine }, { draw: line(.13, [-.22, .9, 0, .98, .22, .9]), color: C.goldfinch, ...fine }],
    ginger: [{ draw: P([[-1.04, .1], [-.86, -.24], [-.5, -.22], [-.42, -.7], [-.1, -.8], [.1, -.32], [.5, -.4], [.72, -.72], [1, -.5], [.9, -.06], [1.02, .28], [.66, .52], [.3, .36], [.18, .78], [-.18, .8], [-.34, .42], [-.8, .46]]), color: C.goldfinch, shade: C.red, light: C.butter, tone: low }, { draw: line(.055, [-.72, -.14, -.6, .1, -.7, .34], [-.38, -.48, -.2, -.42, -.04, -.5], [.62, -.36, .72, -.1, .62, .34], [-.2, .5, 0, .56, .16, .48]), color: C.red, ...fine }],
    potato: [{ draw: P([[-1, -.08], [-.72, -.6], [-.1, -.8], [.6, -.66], [1, -.12], [.88, .46], [.3, .78], [-.5, .74], [-.92, .4]]), color: C.goldfinch, shade: C.red, tone: low }, { draw: P([[-.84, -.06], [-.6, -.48], [-.08, -.65], [.52, -.52], [.83, -.08], [.72, .36], [.24, .62], [-.42, .59], [-.76, .32]]), color: C.butter, shade: C.goldfinch, light: C.rice, tone: low }],
    plum: [{ draw: disc(R, 11, .06), color: prune, light: C.red, tone: low }, { draw: line(.07, [-.6, -.3, -.1, -.5, .3, -.62], [-.66, .16, -.1, -.1, .6, -.22], [-.4, .55, .1, .2, .66, .24]), color: mix(C.garnet, C.red, .5), ...fine }],
    pepper: [{ draw: dots([-.5, -.28, .4], [.36, -.46, .38], [.02, .4, .42], [.68, .34, .3]), color: mix(C.bistre, C.garnet, .2), light: C.goldfinch, rough: .5 }, { draw: dots([-.6, -.4, .08], [.26, -.58, .08], [-.1, .28, .08], [.6, .26, .06]), color: C.goldfinch, ...fine }],
    onion: [{ draw: disc(R), color: C.rice, shade: C.goldfinch, tone: low }, ...[.84, .66, .48, .3].map((q, i) => ({ draw: ring(R * q, R * .045, i), color: C.goldfinch, rough: .9 })), { draw: at(g => { g.beginPath(); g.ellipse(-R * .08, 0, R * .06, R * .11, .2, 0, 7); g.ellipse(R * .1, 0, R * .06, R * .1, -.2, 0, 7); g.fill(); }), color: C.goldfinch }],
    lemon: [{ draw: disc(R), color: C.goldfinch, tone: low }, { draw: disc(R * .86), color: C.rice, shade: C.butter }, { draw: wedges(9, R * .1, R * .78, .07), color: C.butter, shade: C.goldfinch, tone: low }],
    slice: [{ draw: disc(R), color: C.garnet, tone: low }, { draw: disc(R * .88), color: mix(C.red, C.goldfinch, .35), shade: C.red }, { draw: wedges(6, R * .3, R * .74, .16), color: C.garnet }, { draw: at(g => { for (let i = 0; i < 18; i++) { const a = (i / 3 | 0) / 6 * 6.283 + (i % 3 - 1) * .2; g.save(); g.rotate(a); g.beginPath(); g.ellipse(R * (i % 3 === 1 ? .62 : .54), 0, R * .055, R * .03, 0, 0, 7); g.fill(); g.restore(); } }), color: C.butter, rough: .4, wobble: 1 }],
    tomato: [{ draw: disc(R, 10, .03), color: C.garnet, shade: C.bistre, light: C.red, tone: low }, { draw: at(g => { g.translate(0, -R * .25); g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 - 1.5, q = i % 2 ? R * .12 : R * (.55 + (i % 4) * .06); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q * .8); } g.closePath(); g.fill(); }), color: C.goldfinch, shade: C.red }],
    anise: [{ draw: at(g => { for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * 6.283); g.beginPath(); g.moveTo(0, -R * .1); g.lineTo(R * .55, -R * .26); g.lineTo(R * 1.02, 0); g.lineTo(R * .55, R * .24); g.lineTo(0, R * .1); g.fill(); g.restore(); } }), color: mix(C.bistre, C.garnet, .25), light: C.red }, { draw: at(g => { for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * 6.283); g.beginPath(); g.ellipse(R * .58, 0, R * .17, R * .08, 0, 0, 7); g.fill(); g.restore(); } }), color: C.goldfinch, rough: .5, wobble: 2 }],
  }[kind];
  return sprite(D, D, L, S);
}

/* ---------- a painted plate for any filling, size and spice ---------- */
const HEAT = ['mild', 'medium', 'hot'], SIZES = { single: .28, double: .34, family: .395 };
function dishSprite(o, D, S) {
  const c = D / 2, heat = HEAT.indexOf(o.spice), R = D * SIZES[o.size], L = D * .075;
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const disc = (r, n, j) => g => { g.translate(c, c); blob(g, r, n, j, 2); g.fill(); };
  /* evenly packed grains, split into overlapping passes so each one keeps its own shadow */
  const n = Math.round(210 * (R / D / .345) ** 2), warm = [C.butter, C.goldfinch, mix(C.goldfinch, C.red, .6)][heat];
  const spots = Array.from({ length: n }, (_, i) => { const a = i * 2.39996, d = Math.sqrt((i + .5) / n) * R * .97; return [c + Math.cos(a) * d + (rnd() - .5) * L * .3, c + Math.sin(a) * d + (rnd() - .5) * L * .3, rnd() * 6.283, i % 2 ? 1 : -1]; });
  const grains = (p, dx = 0) => g => { for (const [x, y, a, f] of p) { g.save(); g.translate(x + dx, y + dx * 1.4); g.rotate(a); grainPath(g, L, f, 1.05); g.restore(); } };
  const dark = mix(warm, C.garnet, .62), passes = [];
  const pass = (p, color) => passes.push({ draw: grains(p, D * .006), color: dark, rough: .4, dry: 0, wobble: 2 }, { draw: grains(p), color, shade: C.goldfinch, rough: .4, dry: 0, wobble: 2, tone: () => .08 });
  for (let k = 0; k < 5; k++) pass(spots.filter((_, i) => i % 5 === k), [C.rice, warm, C.rice, warm, C.rice][k]);
  const LAY = [[-.17, -.15], [.21, .13], [-.27, .33], [.36, -.33], [-.56, .02], [.12, -.58], [.58, .1]];
  const lay = (i, turn = 0) => { const [x, y] = LAY[i % 7], q = Math.cos(turn), w = Math.sin(turn); return [c + (x * q - y * w) * R, c + (x * w + y * q) * R, i * 2.3 + .5 + turn]; };
  const each = (pts, fn) => g => { for (const [x, y, a] of pts) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); fn(g, D * .00135); g.restore(); } };
  const m = { single: 2, double: 4, family: 6 }[o.size], pts = Array.from({ length: m }, (_, i) => lay(i));
  const legs = pts.map(([x, y]) => [x, y, Math.atan2(y - c, x - c) + .35]);          // bones point outward
  const chunk = (g, u) => { poly(g, [[-52, -30], [-8, -46], [44, -32], [56, 8], [28, 40], [-26, 42], [-58, 14]], u); g.fill(); };
  const drum = (g, u) => { poly(g, [[-72, -16], [-44, -46], [-6, -42], [34, -18], [62, -11], [62, 11], [30, 20], [-8, 42], [-48, 42], [-74, 14]], u); g.fill(); };
  const bone = (g, u) => { poly(g, [[52, -10], [98, -10], [108, -26], [126, -17], [121, 0], [127, 16], [110, 26], [98, 11], [52, 11]], u); g.fill(); };
  const meat = { shade: C.bistre, light: C.red, tone: (u, v) => .22, dry: .2 };
  const top = {
    chicken: [{ draw: each(legs, drum), color: mix(C.red, C.garnet, .6), ...meat }, { draw: each(legs, bone), color: C.butter, shade: C.goldfinch, light: C.rice, rough: .35, wobble: 2 }],
    beef: [{ draw: each(pts, chunk), color: mix(C.garnet, C.bistre, .45), ...meat }],
    mutton: [{ draw: each(pts, chunk), color: mix(C.garnet, C.bistre, .1), ...meat }, { draw: each(pts, (g, u) => { g.arc(-4 * u, -2 * u, 17 * u, 0, 7); g.fill(); }), color: C.rice, shade: C.goldfinch }, { draw: each(pts, (g, u) => { g.arc(-4 * u, -2 * u, 7 * u, 0, 7); g.fill(); }), color: C.red, rough: .4 }],
    vegetable: [{ draw: each(pts, (g, u) => { poly(g, [[-40, -36], [34, -42], [42, 32], [-32, 40]], u); g.fill(); }), color: C.butter, shade: C.goldfinch, tone: low }, { draw: each(Array.from({ length: m + 1 }, (_, i) => lay(i, 1.7)), (g, u) => { g.ellipse(0, 0, 32 * u, 28 * u, 0, 0, 7); g.fill(); }), color: mix(C.red, C.goldfinch, .3), shade: C.garnet, tone: low }],
  }[o.filling];
  const ch = Array.from({ length: [0, 2, 4][heat] }, (_, i) => lay(i + 2, 2.6));
  return sprite(D, D, [
    { draw: disc(D * .485, 22, .012), color: C.garnet, shade: C.bistre, light: C.red, dry: .2, tone: low },
    { draw: g => { g.translate(c, c); for (let i = 0; i < 30; i++) { g.save(); g.rotate(i / 30 * 6.283); g.beginPath(); poly(g, [[-.02, -.462], [.02, -.462], [0, -.428]], D); g.fill(); g.restore(); } }, color: C.butter, rough: .45, wobble: 2 },
    { draw: disc(R * 1.04, 15, .03), color: mix(C.garnet, C.bistre, .55), dry: 0 },
    { draw: disc(R * .95, 15, .03), color: dark, dry: 0 },
    ...passes, ...top,
    { draw: grains(spots.filter((_, i) => i % 13 === 5)), color: C.rice, shade: C.goldfinch, dry: 0, rough: .4, wobble: 2 },
    ...(ch.length ? [{ draw: each(ch, (g, u) => { g.moveTo(-52 * u, 0); g.quadraticCurveTo(0, -34 * u, 62 * u, 14 * u); g.quadraticCurveTo(0, 2 * u, -50 * u, 18 * u); g.closePath(); g.fill(); }), color: C.garnet, shade: C.bistre, light: C.red, rough: .4 }, { draw: each(ch, (g, u) => { poly(g, [[-76, 0], [-54, -4], [-46, 8], [-54, 20], [-62, 9], [-76, 9]], u); g.fill(); }), color: C.bistre, rough: .4 }] : []),
  ], S);
}
