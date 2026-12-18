// The picture of the fight: one unbroken world seen through a camera that follows the hero upwards; flat shapes drawn by code,
// attacks on top of everything so that nothing hides them. Only what is in view is drawn.
import { W, RULES, POWER, SECTOR, dashEnd, form, gateRow } from './sim.js';
import { TINT, icon } from './cards.js';
import { t } from './kit/i18n.js';

const TAU = Math.PI * 2, C = { sea: '#0f2730', floor: '#1f4650', tile: '#24505b', rock: '#3d6a70', rockTop: '#55868a', me: '#f2ead8', gold: '#ffc857', bad: '#ff5a4a', foe: '#8fb0b3', foeDark: '#5d8085' };
const HOW = { shot: '#fff', volley: C.gold, spark: TINT.spark, ice: TINT.cold, burn: TINT.trail, steam: TINT.trail, bite: TINT.fish, boom: TINT.mines };
export const fx = [];
const add = (o) => { if (fx.length < 260) fx.push({ t: 0, ...o }); };
export function effect(e) {
  if (e.k === 'hit') { add({ k: 'num', x: e.x + (Math.random() - 0.5) * 0.6, y: e.y - 0.6, s: String(Math.max(1, Math.round(e.dmg))), big: e.dmg >= 8, c: HOW[e.how], life: 0.5 }); dots(e.x, e.y, 2, HOW[e.how]); }
  if (e.k === 'dead') { dots(e.x, e.y, e.kind === 'boss' ? 40 : 12, C.foe); add({ k: 'ring', x: e.x, y: e.y, r: e.r * 2.2, c: C.foe, life: 0.35 }); }
  if (e.k === 'zap') add({ k: 'zap', ax: e.ax, ay: e.ay, x: e.x, y: e.y, j: [0.3, 0.6].map(() => (Math.random() - 0.5) * 0.9), life: 0.2 });
  if (e.k === 'blast') { add({ k: 'blast', x: e.x, y: e.y, r: e.r, c: HOW[e.how], life: 0.34 }); dots(e.x, e.y, 5, HOW[e.how]); }
  if (e.k === 'freeze') add({ k: 'ring', x: e.x, y: e.y, r: e.r * 1.7, c: TINT.cold, life: 0.3 });
  if (e.k === 'release') add({ k: 'blast', x: e.x, y: e.y, r: 1.2, c: C.gold, life: 0.25 });
  if (e.k === 'bounce') dots(e.x, e.y, 2, C.gold);
  if (e.k === 'ramhit') dots(e.x, e.y, 8, TINT.trail);
  if (e.k === 'snap') add({ k: 'snap', x: e.x, y: e.y, a: e.a, life: 0.16 });
  if (e.k === 'pop') add({ k: 'ring', x: e.x, y: e.y, r: e.r, c: C.bad, life: 0.28 });
  if (e.k === 'hurt') { add({ k: 'ring', x: e.x, y: e.y, r: 1.2, c: '#fff', life: 0.3 }); dots(e.x, e.y, 10, C.bad); }
  if (e.k === 'full') add({ k: 'ring', x: e.x, y: e.y, r: 0.9, c: C.gold, life: 0.25 });
  if (e.k === 'stuck') dots(e.x, e.y, 14, C.rockTop);
  if (e.k === 'prize') add({ k: 'ring', x: e.x, y: e.y, r: 2.4, c: C.gold, life: 0.5 });
  if (e.k === 'taken') { add({ k: 'ring', x: e.x, y: e.y, r: 2.2, c: C.gold, life: 0.45 }); add({ k: 'blast', x: e.x, y: e.y, r: 1.2, c: C.gold, life: 0.3 }); dots(e.x, e.y, 22, C.gold); }
  if (e.k === 'wake') add({ k: 'bang', ids: e.ids, life: 0.9 });
  if (e.k === 'heal') { add({ k: 'ring', x: cur ? cur.me.x : 0, y: cur ? cur.me.y : 0, r: 1.1, c: '#ff7a5c', life: 0.4 }); add({ k: 'num', x: cur ? cur.me.x : 0, y: cur ? cur.me.y - 0.8 : 0, s: '+' + e.n, big: true, c: '#ff7a5c', life: 0.8 }); }
  if (e.k === 'seal') for (let i = 0; i < 12; i++) dots(0.4 + i * 0.84, e.y, 1, C.rockTop);
}
function dots(x, y, n, c) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 1.5 + Math.random() * 4; add({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, r: 0.05 + Math.random() * 0.09, life: 0.35 + Math.random() * 0.2 }); } }
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };

// ---------- the colours: they drift a little by thirds of the run (parts 1-4, 5-7, 8-10) ----------
const PAL = [
  { floor: '#1f4650', tile: '#24505b', rock: '#3d6a70', top: '#55868a', wall: '#2f5a61' },
  { floor: '#2a3556', tile: '#314063', rock: '#55527a', top: '#7a76a3', wall: '#403f6a' },
  { floor: '#46303a', tile: '#533a46', rock: '#7a4f5c', top: '#a06f78', wall: '#613f4d' },
].map((p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16))])));
const stage = (i) => (i < 4 ? 0 : i < 7 ? 1 : 2);
const TONES = new Map();
function tone(key, v) {   // the colour between two stages, cached by steps of a fiftieth
  const q = Math.round(Math.min(2, Math.max(0, v)) * 50), id = key + q;
  let c = TONES.get(id);
  if (!c) {
    const x = q / 50, i = Math.min(1, Math.floor(x)), f = Math.min(1, x - i), a = PAL[i][key], b = PAL[i + 1][key];
    TONES.set(id, c = `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`);
  }
  return c;
}
function shade(parts, y) {   // the stage at height y, blended over 3 units at the seam of two parts
  let p = parts.find((o) => y <= o.bottom && y >= o.top);
  if (!p) p = y < parts[0].top ? parts.reduce((a, o) => (o.top < a.top ? o : a)) : parts.reduce((a, o) => (o.bottom > a.bottom ? o : a));
  let v = stage(p.i);
  const up = parts.find((o) => o.i === p.i + 1), down = parts.find((o) => o.i === p.i - 1);
  if (up && y - p.top < 3) v += (stage(up.i) - v) * 0.5 * (1 - Math.max(0, y - p.top) / 3);
  if (down && p.bottom - y < 3) v += (stage(down.i) - v) * 0.5 * (1 - Math.max(0, p.bottom - y) / 3);
  return v;
}

// ---------- the camera: along y only; the hero stands at 60% of the height, and the view does not sink below the start ----------
export const cam = { top: 0, set: false };
const floorEnd = (g) => { const low = g.parts.reduce((a, o) => (o.bottom > a.bottom ? o : a)); return low.back.ops.length ? Infinity : low.bottom + 2; };
export function follow(g, box, dt, snap) {
  const vh = box.h / box.k, want = Math.min(g.me.y - vh * 0.6, floorEnd(g) - vh);
  if (snap || !cam.set || dt <= 0) { cam.top = want; cam.set = true; } else cam.top += (want - cam.top) * (1 - Math.exp(-dt / 0.15));
}

const PICS = {};
function pic(id, c) {   // an icon of the cards as a picture for the canvas
  const key = id + c;
  if (!PICS[key]) { const im = new Image(); im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(icon(id).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" style="color:${c}" `)); PICS[key] = im; }
  return PICS[key];
}
const pillars = new WeakMap();
const pillarsOf = (w) => { let r = pillars.get(w); if (!r) pillars.set(w, r = gateRow({ ...w, ops: w.ops, chosen: null }, false)); return r; };
let cur = null;

export function draw(g, s, box, dt, stick) {   // box: { x, k, w, h, top, bot } in canvas pixels: the world's left edge, the size of a unit, the screen, the free strips under the HUD and above the finger
  cur = s;
  follow(s, box, dt, false);
  const now = performance.now() / 1000, vh = box.h / box.k, y0 = cam.top - 2.5, y1 = cam.top + vh + 2.5, parts = s.parts;
  const seen = (y, r = 0) => y + r >= y0 && y - r <= y1;
  g.save();
  g.translate(box.x, -cam.top * box.k); g.scale(box.k, box.k); g.lineCap = g.lineJoin = 'round';
  // the floor: tiles without end along y, a wall at each side
  const end = floorEnd(s), r0 = Math.floor(y0 / 1.928), r1 = Math.floor(Math.min(y1, end) / 1.928);
  for (let j = r0; j <= r1; j++) {
    const y = j * 1.928, v = shade(parts, y + 0.96);
    g.fillStyle = tone('floor', v); g.fillRect(0, y, W, 1.93);
    g.fillStyle = tone('tile', v);
    for (let x = ((j % 2) + 2) % 2; x < 5; x += 2) { g.beginPath(); g.roundRect(x * 2 + 0.06, y + 0.06, 1.88, 1.8, 0.25); g.fill(); }
    g.fillStyle = tone('wall', v); g.fillRect(0, y, 0.22, 1.93); g.fillRect(W - 0.22, y, 0.22, 1.93);
  }
  for (const p of parts) {   // the gates: pillars of the same circles the hero runs into; a shutter in a closed passage, light in an open one
    const up = parts.find((o) => o.i === p.i + 1), sealed = up && up.back.sealed;
    if (seen(p.gate.y, 1.5)) gate(g, p.gate, !p.gate.open || sealed, now, s);
    if (!p.back.ops.length && seen(p.back.y, 1)) gate(g, p.back, true, now, s);
  }
  for (const p of parts) for (const o of p.rocks) {
    if (!seen(o.y, o.r)) continue;
    const v = shade(parts, o.y);
    g.fillStyle = 'rgba(0,0,0,.25)'; disc(g, o.x + 0.08, o.y + 0.16, o.r); g.fill();
    g.fillStyle = tone('rock', v); disc(g, o.x, o.y, o.r); g.fill();
    g.fillStyle = tone('top', v); disc(g, o.x - 0.12, o.y - 0.16, o.r * 0.68); g.fill();
  }
  for (const p of parts) if (p.gate.open && !parts.some((o) => o.i === p.i + 1 && o.back.sealed)) p.gate.ops.forEach((o, i) => { if (o.sign && (p.gate.chosen == null || i === p.gate.chosen) && seen(p.gate.y - 2.4, 2)) sign(g, o.x, p.gate.y - 2.4, o.sign, now); });   // the sign of the passage not taken goes out
  if (s.prize && seen(s.prize.y, 2)) prize(g, s.prize, now);
  const m = s.me;
  // what the diver has put on the floor: soft fills without outlines, so that the red outlines stay the only danger
  for (const p of s.puffs) { g.globalAlpha = 0.34 * (1 - p.t / p.life) + 0.08; g.fillStyle = TINT.trail; disc(g, p.x, p.y, p.r * (0.8 + 0.2 * Math.sin(p.t * 9 + p.x))); g.fill(); }
  g.globalAlpha = 1;
  for (const b of s.mines) {
    const k = b.t / POWER.fuse;
    if (form(s, 'whirl')) { g.strokeStyle = TINT.mines; g.globalAlpha = 0.35; g.lineWidth = 0.08; for (let i = 0; i < 3; i++) { const a = -s.t * 7 + i * TAU / 3; g.beginPath(); g.arc(b.x, b.y, POWER.whirlR * (1 - (k + i / 3) % 1 * 0.8), a, a + 1.5); g.stroke(); } g.globalAlpha = 1; }
    g.fillStyle = TINT.mines; disc(g, b.x, b.y, 0.24 + (Math.floor(k * 9) % 2) * 0.07); g.fill(); g.fillStyle = '#17313a'; disc(g, b.x, b.y, 0.1); g.fill();
  }
  for (const f of s.foes) if (seen(f.y, 2)) creature(g, f, s);
  for (const b of s.bolts) {
    const l = b.big ? 0.028 : 0.02;
    g.strokeStyle = HOW[b.how]; g.lineWidth = b.big ? 0.2 : 0.13;
    g.beginPath(); g.moveTo(b.x - b.vx * l, b.y - b.vy * l); g.lineTo(b.x, b.y); g.stroke();
  }
  for (const o of s.fish) {
    const r = form(s, 'shark') ? 0.5 : 0.2;
    g.save(); g.translate(o.x, o.y); g.rotate(o.a); g.globalAlpha = s.rage > 0 ? 1 : 0.6; g.fillStyle = TINT.fish;
    g.beginPath(); g.moveTo(r * 1.2, 0); g.quadraticCurveTo(0, r, -r, 0); g.lineTo(-r * 1.7, r * 0.6); g.lineTo(-r * 1.5, 0); g.lineTo(-r * 1.7, -r * 0.6); g.lineTo(-r, 0); g.quadraticCurveTo(0, -r, r * 1.2, 0); g.fill();
    g.restore();
  }
  diver(g, m, s);
  for (const e of fx) paint(g, e, dt);
  for (let i = fx.length - 1; i >= 0; i--) if (fx[i].t >= fx[i].life) fx.splice(i, 1);
  // the attacks, last
  for (const f of s.foes) {
    if (f.act !== 'wind') continue;
    const k = 1 - f.t / f.full;
    g.save(); g.translate(f.x, f.y); g.rotate(f.a);
    if (f.kind === 'crab') {
      const shape = (r) => { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, -SECTOR.half, SECTOR.half); g.closePath(); };
      g.fillStyle = 'rgba(255,90,74,.22)'; shape(SECTOR.r); g.fill(); g.strokeStyle = C.bad; g.lineWidth = 0.07; g.stroke();
      g.fillStyle = 'rgba(255,90,74,.45)'; shape(SECTOR.r * k); g.fill();
    } else {
      const l = dashEnd(s, f, f.kind === 'ray' ? 7.5 : 99), w = f.kind === 'ray' ? 0.45 : 0.85;
      g.fillStyle = 'rgba(255,90,74,.2)'; g.fillRect(0, -w, l, w * 2); g.strokeStyle = C.bad; g.lineWidth = 0.07; g.strokeRect(0, -w, l, w * 2);
      g.fillStyle = 'rgba(255,90,74,.4)'; g.fillRect(0, -w, l * k, w * 2);
    }
    g.restore();
  }
  for (const z of s.zones) circle(g, z.x, z.y, z.r, z.t / z.full);
  if (s.bubble) circle(g, s.bubble.x, s.bubble.y, RULES.bubbleR, s.bubble.t / RULES.bubble);
  g.restore();
  pointers(g, s, box, now);
  if (stick) {
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = stick.r * 0.06; disc(g, stick.x, stick.y, stick.r); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.5)'; disc(g, stick.x + stick.dx * stick.r * 0.6, stick.y + stick.dy * stick.r * 0.6, stick.r * 0.42); g.fill();
  }
}
function circle(g, x, y, r, k) {
  g.fillStyle = 'rgba(255,90,74,.2)'; disc(g, x, y, r); g.fill(); g.strokeStyle = C.bad; g.lineWidth = 0.07; g.stroke();
  g.fillStyle = 'rgba(255,90,74,.42)'; disc(g, x, y, r * Math.min(1, k)); g.fill();
}
function diver(g, m, s) {
  if (m.safe > 0 && Math.floor(m.safe * 12) % 2) g.globalAlpha = 0.4;
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(m.x, m.y + 0.34, 0.4, 0.17, 0, 0, TAU); g.fill();
  if (m.charge > 0.02) {   // the charge: a ring that closes, bright when a volley is ready
    g.strokeStyle = m.charge >= RULES.chargeMin ? C.gold : 'rgba(255,200,87,.45)'; g.lineWidth = m.charge >= 1 ? 0.17 : m.close && m.moving ? 0.14 : 0.09;
    g.beginPath(); g.arc(m.x, m.y, 0.64, -Math.PI / 2, -Math.PI / 2 + TAU * m.charge); g.stroke();
  }
  if (m.charge >= 1 && form(s, 'comet')) { g.globalAlpha = 0.5; g.fillStyle = TINT.trail; disc(g, m.x, m.y, 0.85 + Math.sin(s.t * 30) * 0.05); g.fill(); g.globalAlpha = 1; }
  if (m.moving && m.charge >= RULES.chargeMin && form(s, 'wire')) { g.strokeStyle = TINT.spark; g.globalAlpha = 0.3; g.lineWidth = 0.05; disc(g, m.x, m.y, POWER.wireR); g.stroke(); g.globalAlpha = 1; }
  g.save(); g.translate(m.x, m.y); g.rotate(Math.atan2(m.dy, m.dx));
  g.fillStyle = '#d98a4b'; g.beginPath(); g.roundRect(-0.42, -0.2, 0.26, 0.4, 0.1); g.fill();       // the air tank
  g.fillStyle = C.me; disc(g, 0, 0, 0.34); g.fill();
  g.fillStyle = '#17313a'; disc(g, 0.11, 0, 0.19); g.fill(); g.fillStyle = C.gold; disc(g, 0.14, 0, 0.12); g.fill();   // the lamp in the helmet
  g.restore(); g.globalAlpha = 1;
}
function creature(g, f, s) {
  const a = f.sleep ? -Math.PI / 2 : f.act ? f.a : Math.atan2(s.me.y - f.y, s.me.x - f.x), r = f.r;
  if (f.born > 0 && !f.sleep) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 0.06; disc(g, f.x, f.y, r * (0.3 + 0.7 * (1 - f.born / 0.8))); g.stroke(); return; }
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(f.x, f.y + r * 0.75, r, r * 0.4, 0, 0, TAU); g.fill();
  if (f.sleep) g.globalAlpha = 0.55;   // asleep: dim, with a z
  g.save(); g.translate(f.x, f.y); g.rotate(a);
  const body = f.flash > 0 ? '#fff' : f.ice > 0 ? '#c9f2ff' : C.foe, dark = C.foeDark;
  g.fillStyle = dark;
  if (f.kind === 'crab') {
    for (const k of [-1, 1]) { disc(g, r * 0.85, k * r * 0.75, r * 0.4); g.fill(); g.beginPath(); g.ellipse(-r * 0.3, k * r * 0.85, r * 0.25, r * 0.45, 0, 0, TAU); g.fill(); }
    g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, r * 0.8, r, 0, 0, TAU); g.fill();
  } else if (f.kind === 'ray') {
    g.strokeStyle = dark; g.lineWidth = 0.1; g.beginPath(); g.moveTo(-r * 0.5, 0); g.lineTo(-r * 2, 0); g.stroke();
    g.fillStyle = body; g.beginPath(); g.moveTo(r * 1.2, 0); g.quadraticCurveTo(0, r * 0.5, -r * 0.4, r * 1.3); g.quadraticCurveTo(-r * 0.5, 0, -r * 0.4, -r * 1.3); g.quadraticCurveTo(0, -r * 0.5, r * 1.2, 0); g.fill();
  } else if (f.kind === 'clam') {
    g.rotate(-a); g.beginPath(); g.ellipse(0, r * 0.25, r, r * 0.7, 0, 0, TAU); g.fill();
    g.fillStyle = body; g.beginPath(); g.arc(0, 0, r, Math.PI, TAU); g.closePath(); g.fill();
    g.strokeStyle = dark; g.lineWidth = 0.05; for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(k) * r * 0.9, -Math.cos(k) * r * 0.9); g.stroke(); }
  } else {   // an old diving bell that woke up: dark shell, a lit hatch when it is stuck and open to blows
    g.beginPath(); g.roundRect(-r, -r * 0.95, r * 1.9, r * 1.9, 0.5); g.fill();
    g.fillStyle = body; g.beginPath(); g.roundRect(-r * 0.85, -r * 0.75, r * 1.5, r * 1.5, 0.4); g.fill();
    g.fillStyle = '#17313a'; disc(g, r * 0.1, 0, r * 0.45); g.fill();
    g.fillStyle = f.stuck > 0 ? C.gold : C.bad; disc(g, r * 0.1, 0, r * (f.stuck > 0 ? 0.36 : 0.16)); g.fill();
  }
  g.restore();
  if (f.sleep) {
    g.globalAlpha = 1; g.fillStyle = '#d6ecef'; g.textAlign = 'center';
    for (let i = 0; i < 2; i++) { const k = ((performance.now() / 1600 + i / 2 + f.id * 0.37) % 1); g.globalAlpha = Math.sin(k * Math.PI); g.font = `800 ${0.4 + i * 0.2}px system-ui, sans-serif`; g.fillText('z', f.x + r * 0.5 + k * 0.5, f.y - r * 0.6 - k * 0.9); }
    g.globalAlpha = 1;
  }
  if (f.ice > 0) { g.globalAlpha = 0.4; g.fillStyle = TINT.cold; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(f.x + Math.cos(i * TAU / 6) * r * 1.35, f.y + Math.sin(i * TAU / 6) * r * 1.35); g.closePath(); g.fill(); g.globalAlpha = 1; }
  else if (f.chill > 0) { g.fillStyle = TINT.cold; for (let i = 0; i < Math.min(5, f.chill); i++) { disc(g, f.x - r + i * 0.2, f.y + r + 0.16, 0.07); g.fill(); } }
  if (f.fire > 0) { g.fillStyle = TINT.trail; disc(g, f.x + Math.sin(s.t * 13 + f.id) * 0.2, f.y - r * 0.6, 0.15); g.fill(); }
  if (f.hp < f.max) {
    const w = f.kind === 'boss' ? 2.2 : 1, y = f.y - r - 0.32;
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(f.x - w / 2, y, w, 0.14); g.fillStyle = C.me; g.fillRect(f.x - w / 2, y, w * Math.max(0, f.hp / f.max), 0.14);
  }
}
function paint(g, e, dt) {
  e.t += dt;
  const k = Math.min(1, e.t / e.life);
  g.globalAlpha = 1 - k * k;
  if (e.k === 'dot') { e.x += e.vx * dt; e.y += e.vy * dt; g.fillStyle = e.c; disc(g, e.x, e.y, e.r * (1 - k * 0.5)); g.fill(); }
  else if (e.k === 'ring') { g.strokeStyle = e.c; g.lineWidth = 0.16 * (1 - k) + 0.02; disc(g, e.x, e.y, e.r * (0.6 + 0.4 * k)); g.stroke(); }
  else if (e.k === 'blast') { g.globalAlpha *= 0.5; g.fillStyle = e.c; disc(g, e.x, e.y, e.r * (0.45 + 0.55 * Math.sqrt(k))); g.fill(); }
  else if (e.k === 'zap') {
    const dx = e.x - e.ax, dy = e.y - e.ay;
    for (const [c, w] of [[TINT.spark, 0.2], ['#fff', 0.07]]) { g.strokeStyle = c; g.lineWidth = w * (1 - k * 0.6); g.beginPath(); g.moveTo(e.ax, e.ay); e.j.forEach((j, i) => { const q = (i + 1) / 3; g.lineTo(e.ax + dx * q - dy * j * 0.3, e.ay + dy * q + dx * j * 0.3); }); g.lineTo(e.x, e.y); g.stroke(); }
  } else if (e.k === 'snap') { g.strokeStyle = '#fff'; g.lineWidth = 0.14; g.beginPath(); g.arc(e.x, e.y, SECTOR.r * 0.9, e.a - SECTOR.half, e.a + SECTOR.half); g.stroke(); }
  else if (e.k === 'bang') {
    g.fillStyle = C.bad; g.textAlign = 'center'; g.font = '900 0.9px system-ui, sans-serif';
    for (const id of e.ids) { const f = cur && cur.foes.find((o) => o.id === id); if (f) { g.strokeStyle = '#2a0d0a'; g.lineWidth = 0.14; g.strokeText('!', f.x, f.y - f.r - 0.3 - k * 0.3); g.fillText('!', f.x, f.y - f.r - 0.3 - k * 0.3); } }
  }
  else if (e.k === 'num') { g.fillStyle = e.c; g.font = `800 ${e.big ? 0.62 : 0.4}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(e.s, e.x, e.y - k * 0.7); }
  g.globalAlpha = 1;
}

// ---------- gates, signs, the prize ----------
function gate(g, w, closed, now, s) {
  const ps = pillarsOf(w), v = shade(s.parts, w.y);   // all the pillars at once: three fills
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); for (const o of ps) { g.moveTo(o.x + 0.08 + o.r, o.y + 0.16); g.arc(o.x + 0.08, o.y + 0.16, o.r, 0, TAU); } g.fill();
  g.fillStyle = tone('rock', v); g.beginPath(); for (const o of ps) { g.moveTo(o.x + o.r, o.y); g.arc(o.x, o.y, o.r, 0, TAU); } g.fill();
  g.fillStyle = tone('top', v); g.beginPath(); for (const o of ps) { g.moveTo(o.x - 0.12 + o.r * 0.68, o.y - 0.16); g.arc(o.x - 0.12, o.y - 0.16, o.r * 0.68, 0, TAU); } g.fill();
  w.ops.forEach((o, i) => {
    const x0 = o.x - w.hw, x1 = o.x + w.hw;
    if (closed || (w.chosen != null && i !== w.chosen)) {   // a shutter of bars: the passage is shut, or she took the other one
      g.fillStyle = '#2b3b42'; g.beginPath(); g.roundRect(x0 - 0.35, w.y - 0.55, x1 - x0 + 0.7, 1.1, 0.25); g.fill();
      g.strokeStyle = '#7d9aa0'; g.lineWidth = 0.14;
      for (let x = x0 - 0.1; x <= x1 + 0.1; x += 0.5) { g.beginPath(); g.moveTo(x, w.y - 0.45); g.lineTo(x, w.y + 0.45); g.stroke(); }
    } else {   // light in the passage
      const k = 0.8 + 0.2 * Math.sin(now * 3);
      const gr = g.createLinearGradient(0, w.y - 2.6, 0, w.y + 1.4);
      gr.addColorStop(0, 'rgba(255,236,160,0)'); gr.addColorStop(0.55, `rgba(255,236,160,${0.3 * k})`); gr.addColorStop(1, 'rgba(255,236,160,0)');
      g.fillStyle = gr; g.fillRect(x0 - 0.2, w.y - 2.6, x1 - x0 + 0.4, 4);
    }
  });
}
function heart(g, x, y, r) {
  g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.8, y - r * 1.1, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.8, y - r * 1.1, x + r * 1.5, y - r * 0.1, x, y + r * 0.9); g.fill();
}
function sign(g, x, y, sg, now) {   // what the next part gives, large enough to read from a phone
  const w = 3.9, h = 3.1, bob = Math.sin(now * 2.2 + x) * 0.06;
  let c = C.gold, name = '';
  if (sg.k === 'card') { c = TINT[sg.id]; name = t(sg.id === 'breath' ? 'breath' : 'a.' + sg.id); }
  else if (sg.k === 'danger') { c = C.bad; name = t('sign.danger'); }
  else if (sg.k === 'spring') { c = '#ff7a5c'; name = '+2'; }
  else { c = C.bad; name = t('sign.boss'); }
  g.save(); g.translate(x, y + bob);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.roundRect(-w / 2 + 0.08, -h / 2 + 0.16, w, h, 0.5); g.fill();
  g.fillStyle = '#12303a'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 0.5); g.fill();
  g.strokeStyle = c; g.lineWidth = 0.14; g.stroke();
  g.fillStyle = c; g.textAlign = 'center';
  if (sg.k === 'card') { const im = pic(sg.id, c); if (im.complete) g.drawImage(im, -0.75, -h / 2 + 0.2, 1.5, 1.5); }
  else if (sg.k === 'danger') {
    g.beginPath(); g.moveTo(0, -h / 2 + 0.2); g.lineTo(0.85, -h / 2 + 1.7); g.lineTo(-0.85, -h / 2 + 1.7); g.closePath(); g.fill();
    g.fillStyle = '#12303a'; g.font = '900 1px system-ui, sans-serif'; g.fillText('!', 0, -h / 2 + 1.55);
  } else if (sg.k === 'spring') { heart(g, -0.5, -h / 2 + 0.95, 0.55); heart(g, 0.5, -h / 2 + 0.95, 0.55); }
  else {   // the boss: a bell with a red eye
    g.beginPath(); g.roundRect(-0.7, -h / 2 + 0.25, 1.4, 1.4, 0.4); g.fill();
    g.fillStyle = '#12303a'; disc(g, 0, -h / 2 + 0.95, 0.4); g.fill(); g.fillStyle = '#fff'; disc(g, 0, -h / 2 + 0.95, 0.15); g.fill();
  }
  g.fillStyle = '#fff'; g.font = `800 ${sg.k === 'spring' ? 0.95 : 0.5}px system-ui, sans-serif`;
  if (sg.k === 'danger') { g.font = '800 0.62px system-ui, sans-serif'; g.fillText(name, 0, h / 2 - 0.35, w - 0.4); }
  else g.fillText(name, 0, h / 2 - 0.35, w - 0.4);
  g.restore();
}
function prize(g, p, now) {
  const y = p.y + Math.sin(now * 3) * 0.18, k = 1 + 0.08 * Math.sin(now * 5);
  const gr = g.createRadialGradient(p.x, y, 0.1, p.x, y, 2.2);
  gr.addColorStop(0, 'rgba(255,220,120,.75)'); gr.addColorStop(1, 'rgba(255,200,87,0)');
  g.fillStyle = gr; disc(g, p.x, y, 2.2); g.fill();
  g.save(); g.translate(p.x, y); g.rotate(now * 1.2);
  g.fillStyle = C.gold; g.beginPath();
  for (let i = 0; i < 8; i++) { const r = (i % 2 ? 0.42 : 0.9) * k, a = i * TAU / 8; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  g.closePath(); g.fill(); g.fillStyle = '#fff4c8'; disc(g, 0, 0, 0.3); g.fill();
  g.restore();
}

// ---------- arrows at the edge of the screen: the prize, then the gates, and the creatures that are awake out of sight ----------
function pointers(g, s, box, now) {
  const top = box.top, bot = box.h - box.bot, at = (x, y) => [box.x + x * box.k, (y - cam.top) * box.k];
  const one = (x, y, c, size) => {
    const [sx, sy] = at(x, y);
    if (sy >= top && sy <= bot) return;
    const up = sy < top, px = Math.max(box.x + size * 2, Math.min(box.x + W * box.k - size * 2, sx)), py = up ? top + size : bot - size, bob = Math.sin(now * 6) * size * 0.2 * (up ? -1 : 1);
    g.save(); g.translate(px, py + bob); if (!up) g.rotate(Math.PI);
    g.fillStyle = c; g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = size * 0.2; g.beginPath(); g.moveTo(0, -size); g.lineTo(size * 0.9, size * 0.7); g.lineTo(0, size * 0.25); g.lineTo(-size * 0.9, size * 0.7); g.closePath(); g.stroke(); g.fill();
    g.restore();
  };
  const u = box.k;
  if (s.prize) one(s.prize.x, s.prize.y, C.gold, u * 0.7);
  else if (s.fork) { const o = s.fork.reduce((a, b) => (Math.abs(b.x - s.me.x) < Math.abs(a.x - s.me.x) ? b : a)); one(o.x, s.part.top, '#fff4c8', u * 0.7); }
  let n = 0;
  for (const f of s.foes) if (!f.sleep && f.born <= 0 && n < 6) { one(f.x, f.y, C.bad, u * 0.32); n++; }
}
