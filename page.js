'use strict';
/* Inner pages: painted paper, cut-out title and one illustration each. Needs paint.js. */

const paper = $('paper'), pc = paper.getContext('2d'), kind = document.body.dataset.ground;
const S = Math.min(devicePixelRatio || 1, 1.5);
const GROUND = { garnet: [C.garnet, C.bistre, C.red], goldfinch: [C.goldfinch, C.red, C.butter], red: [C.red, C.garnet, C.goldfinch] }[kind];
let paperArt, flakes = [], flakeArt, arts = [], frame = 0, lastW = 0, lastH = 0;

function cutTitle(cv) {
  const word = cv.dataset.cut, h = cv.clientHeight || 120, gap = 8, raw = [...word].reduce((n, c) => n + LETTERS[c][0] + gap, -gap);
  const room = cv.parentElement.clientWidth, k = Math.min(h * .82 / 100, (room - 12) / raw), w = raw * k + 12;
  cv.style.width = w + 'px'; cv.style.height = 'auto'; cv.style.aspectRatio = `${w} / ${k * 122}`;
  const lay = parity => g => { let x = 6; g.beginPath(); [...word].forEach((c, i) => { if (i % 2 === parity) for (const p of LETTERS[c].slice(1)) poly(g, p, k, k * (1 + (i * 3 % 4) * .02), x, k * (8 + [0, 6, -3, 5, -2, 4, 0][i % 7])); x += (LETTERS[c][0] + gap) * k; }); g.fill('evenodd'); };
  const [a, b] = kind === 'goldfinch' ? [C.garnet, C.garnet] : [C.butter, C.butter];
  const base = { shade: kind === 'goldfinch' ? C.bistre : C.goldfinch, light: kind === 'goldfinch' ? C.red : C.rice, rough: .5, dry: .15, wobble: 4 };
  return sprite(w, k * 122, [{ draw: lay(0), color: a, ...base }, { draw: lay(1), color: b, ...base }], S);
}

function peaks(w, h) {
  const P = pts => g => { g.beginPath(); poly(g, pts, w, h); g.fill(); }, pw = w * .36, px = w * .5, py = h * .6;
  const inside = draw => g => { g.beginPath(); poly(g, [[.03, .04], [.52, .02], [.97, .05], [.98, .5], [.965, .96], [.45, .98], [.025, .955], [.015, .5]], w, h); g.clip(); draw(g); };
  const heap = (n, seed) => g => { for (let i = 0; i < n; i++) { const u = ((i * .7549 + seed) % 1) * 2 - 1, v = ((i * .5698 + seed * 2) % 1); g.save(); g.translate(px + u * pw * .34, py - v * (1 - u * u) * pw * .25 + pw * .02); g.rotate(i * 2.4); grainPath(g, pw * .085, i % 2 ? 1 : -1, 1); g.restore(); } };
  return sprite(w, h, [
    { draw: inside(g => g.fillRect(0, 0, w, h)), color: C.goldfinch, shade: C.red, light: C.butter, tone: (u, v) => clamp(.3 - v, 0, .25) },
    { draw: g => { g.translate(w * .5, h * .36); blob(g, h * .24, 13, .03, 2); g.fill(); }, color: C.butter, shade: C.goldfinch, light: C.rice, tone: (u, v) => clamp((v - .35) * 1.5, 0, .5) },
    { draw: inside(P([[0, .75], [.08, .5], [.23, .17], [.36, .47], [.46, .62], [.6, .56], [.78, .12], [.9, .4], [1, .33], [1, 1], [0, 1]])), color: C.red, shade: C.garnet, tone: (u, v) => clamp((v - .3) * .7, 0, .5) },
    { draw: inside(g => { P([[.23, .17], [.304, .34], [.265, .33], [.235, .41], [.2, .335], [.157, .34]])(g); P([[.78, .12], [.852, .288], [.81, .28], [.785, .37], [.75, .29], [.698, .32]])(g); }), color: C.rice, shade: C.goldfinch, tone: () => .12 },
    { draw: inside(P([[0, .7], [.14, .58], [.3, .72], [.5, .62], [.7, .74], [.87, .57], [1, .68], [1, 1], [0, 1]])), color: mix(C.red, C.garnet, .55), shade: C.garnet, light: C.red, tone: (u, v) => clamp((v - .7), 0, .4) },
    { draw: heap(60, .77), color: C.garnet, dry: 0, rough: .4, wobble: 2 },
    { draw: heap(46, .1), color: C.goldfinch, shade: C.red, dry: 0, rough: .4, wobble: 2 },
    { draw: heap(46, .43), color: C.rice, shade: C.goldfinch, dry: 0, rough: .4, wobble: 2 },
    { draw: g => { g.translate(px, py); g.lineWidth = pw * .03; for (const s of [-1, 1]) { g.beginPath(); poly(g, [[.385, .15], [.45, .125], [.485, .17], [.46, .235], [.4, .24]], pw * s, pw); g.stroke(); } }, color: C.goldfinch },
    { draw: g => { g.translate(px, py); g.beginPath(); poly(g, POT, pw); g.fill(); }, color: mix(C.garnet, C.bistre, .35), shade: C.bistre, light: C.red, dry: 0, tone: u => clamp(Math.abs(u - .48) * 3 - .15, 0, .6) },
    { draw: g => { g.translate(px, py); g.beginPath(); poly(g, [[-.37, .002], [.37, 0], [.383, .043], [-.383, .045]], pw); g.fill(); for (let i = -7; i <= 7; i++) { g.beginPath(); poly(g, [[-.018, .125], [.018, .125], [0, .165]], pw, pw, i * .04 * pw, 0); g.fill(); } }, color: C.goldfinch, light: C.butter, rough: .5, wobble: 2 },
  ], S);
}

function setup() {
  lastW = innerWidth; lastH = innerHeight; jobs.length = 0; grainScale = innerWidth < 700 ? 1.6 : 1;
  const w = paper.width = innerWidth, h = paper.height = Math.max(innerHeight, 400);
  paperArt = sprite(w, h, [{ draw: g => g.fillRect(-20, -20, w + 40, h + 40), color: GROUND[0], shade: GROUND[1], light: GROUND[2], dry: 0, tone: () => .015 }], 1);
  /* a few grains drift down the side margins, clear of the text */
  flakeArt = grainSprites(34, S, kind === 'goldfinch' ? [[C.rice, C.goldfinch], [C.garnet, C.bistre]] : [[C.rice, C.goldfinch], [C.goldfinch, C.red]]);
  const side = Math.max(0, (w - Math.min(w * .88, 1240 * .88)) / 2 - 20);
  flakes = calm || side < 50 ? [] : Array.from({ length: 9 }, (_, i) => ({ x: i % 2 ? rand(10, side) : w - rand(10, side), y: rand(0, h), v: rand(.7, 1.4), a: rand(0, 6), w: rand(-.015, .015), k: i % 4 ? 0 : 1 }));
  arts = [...document.querySelectorAll('[data-cut],[data-art]')].map(cv => {
    if (cv.dataset.cut) { const s = cutTitle(cv); cv.width = s.w * S; cv.height = s.h * S; return { cv, s }; }
    const cw = cv.clientWidth, chh = cv.clientHeight, a = cv.dataset.art; cv.width = cw * S; cv.height = chh * S;
    if (a === 'peaks') return { cv, s: peaks(cw, chh) };
    if (a === 'pantry') {
      const R = Math.min(cw, chh) * .27;
      return { cv, grains: grainSprites(R * .36, S, RICE), parts: [['bay', .62, .12, .12], ['cinnamon', .62, .86, .5], ['onion', .86, .32, .29], ['slice', .7, .66, .22], ['garlic', .5, .9, .16], ['tomato', .76, .7, .73], ['lemon', .64, .39, .74], ['chili', .56, .12, .52], ['nutmeg', .34, .52, .49], ['anise', .42, .13, .83], ['cardamom', .3, .56, .93], ['clove', .3, .92, .9], ['plum', .3, .93, .7]].map(([k, f, x, y], i) => ({ s: ingredient(k, R * f, S), x: x * cw, y: y * chh, i })) };
    }
    return { cv, s: dishSprite({ filling: a, size: 'double', spice: { chicken: 'medium', beef: 'hot', mutton: 'medium', vegetable: 'mild' }[a] }, cw, S) };
  });
  render(0);
}
function put(c, s, x, y, a) { const q = Math.cos(a) * S, w = Math.sin(a) * S; c.setTransform(q, w, -w, q, x * S, y * S); return s; }
function drawArt(o, t) {
  const c = o.cv.getContext('2d'), W = o.cv.width, H = o.cv.height; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
  if (o.s) { c.drawImage(frameOf(o.s, frame), 0, 0, W, H); return; }
  for (let i = 0; i < 54; i++) { const g = o.grains[i % 7]; put(c, g, ((i * .7549) % 1 * .9 + .05) * W / S, ((i * .5698 + .1) % 1 * .88 + .06) * H / S, i * 2.4); c.drawImage(frameOf(g, frame + i), -g.w / 2, -g.h / 2, g.w, g.h); }
  for (const p of o.parts) { put(c, p.s, p.x, p.y, calm ? 0 : Math.sin(t / 2600 + p.i * 1.7) * .14); c.drawImage(frameOf(p.s, frame + p.i), -p.s.w / 2, -p.s.h / 2, p.s.w, p.s.h); }
}
function render(t) {
  pc.setTransform(1, 0, 0, 1, 0, 0); breathe(pc, paperArt, t, paper.width, paper.height);
  for (const f of flakes) { const s = flakeArt[f.k], q = Math.cos(f.a), w = Math.sin(f.a); pc.setTransform(q, w, -w, q, f.x, f.y); pc.drawImage(frameOf(s, frame + f.k), -s.w / 2, -s.h / 2, s.w, s.h); }
  for (const o of arts) drawArt(o, t);
}
let last = 0, boil = 0;
function loop(t) {
  requestAnimationFrame(loop); if (t - last < 1000 / MOTION_FPS - 3) return;
  const k = Math.min(t - last, 70) / 16.7; last = t;
  if (t - boil > BOIL_MS) { boil = t; frame++; }
  for (const f of flakes) { f.y += f.v * k; f.a += f.w * k; if (f.y > paper.height + 30) f.y = -30; }
  render(t);
}
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth !== lastW || Math.abs(innerHeight - lastH) > 130) { document.querySelectorAll('[data-cut]').forEach(c => c.removeAttribute('style')); setup(); } }, 200); });
setup(); if (!calm) requestAnimationFrame(loop);
