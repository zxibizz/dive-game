// The picture of the fight: flat shapes drawn by code, attacks on top of everything so that nothing hides them.
import { W, H, ROCKS, RULES, SECTOR, dashEnd, onSeam } from './sim.js';

const TAU = Math.PI * 2, C = { sea: '#0f2730', floor: '#1f4650', tile: '#24505b', rock: '#3d6a70', rockTop: '#55868a', me: '#f2ead8', gold: '#ffc857', bad: '#ff5a4a', foe: '#8fb0b3', foeDark: '#5d8085' };
export const fx = [];
const add = (o) => { if (fx.length < 220) fx.push({ t: 0, ...o }); };
export function effect(e) {
  if (e.k === 'hit') { add({ k: 'num', x: e.x + (Math.random() - 0.5) * 0.6, y: e.y - 0.6, s: String(Math.max(1, Math.round(e.dmg))), big: e.how === 'seam' || e.weak, life: 0.5 }); dots(e.x, e.y, 3, C.gold); }
  if (e.k === 'dead') { dots(e.x, e.y, e.kind === 'boss' ? 40 : 12, C.foe); add({ k: 'ring', x: e.x, y: e.y, r: e.r * 2.2, c: C.foe, life: 0.35 }); }
  if (e.k === 'seam') add({ k: 'seam', ax: e.ax, ay: e.ay, x: e.x, y: e.y, hot: e.n > 0, life: 0.32 });
  if (e.k === 'snap') add({ k: 'snap', x: e.x, y: e.y, a: e.a, life: 0.16 });
  if (e.k === 'pop') add({ k: 'ring', x: e.x, y: e.y, r: e.r, c: C.bad, life: 0.28 });
  if (e.k === 'hurt') { add({ k: 'ring', x: e.x, y: e.y, r: 1.2, c: '#fff', life: 0.3 }); dots(e.x, e.y, 10, C.bad); }
  if (e.k === 'full') add({ k: 'ring', x: e.x, y: e.y, r: 0.9, c: C.gold, life: 0.25 });
  if (e.k === 'stuck') dots(e.x, e.y, 14, C.rockTop);
}
function dots(x, y, n, c) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 1.5 + Math.random() * 4; add({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, r: 0.05 + Math.random() * 0.09, life: 0.35 + Math.random() * 0.2 }); } }
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };

export function draw(g, s, box, dt, stick) {   // box: { x, y, k } — the arena's corner and the size of a unit in canvas pixels
  g.save();
  g.translate(box.x, box.y); g.scale(box.k, box.k); g.lineCap = g.lineJoin = 'round';
  g.fillStyle = C.floor; g.beginPath(); g.roundRect(0, 0, W, H, 0.5); g.fill();
  g.fillStyle = C.tile;
  for (let y = 0; y < 7; y++) for (let x = y % 2; x < 5; x += 2) { g.beginPath(); g.roundRect(x * 2 + 0.06, y * 1.928 + 0.06, 1.88, 1.8, 0.25); g.fill(); }
  for (const o of ROCKS) {
    g.fillStyle = 'rgba(0,0,0,.25)'; disc(g, o.x + 0.08, o.y + 0.16, o.r); g.fill();
    g.fillStyle = C.rock; disc(g, o.x, o.y, o.r); g.fill();
    g.fillStyle = C.rockTop; disc(g, o.x - 0.12, o.y - 0.16, o.r * 0.68); g.fill();
  }
  const m = s.me;
  // the thread: from the last stop; it lights up when it has something to cut
  const lit = onSeam(s);
  if (s.mode === 'seam' && !s.over) {
    const far = Math.hypot(m.x - s.pin.x, m.y - s.pin.y), ok = far >= RULES.cutMin && s.cutT <= 0;
    g.strokeStyle = C.gold; g.globalAlpha = ok ? (lit.length ? 0.95 : 0.5) : 0.2; g.lineWidth = lit.length && ok ? 0.12 : 0.06;
    g.beginPath(); g.moveTo(s.pin.x, s.pin.y); g.lineTo(m.x, m.y); g.stroke();
    g.globalAlpha = 1; g.fillStyle = C.gold; disc(g, s.pin.x, s.pin.y, 0.15); g.fill();
  }
  for (const f of s.foes) creature(g, f, s, lit.includes(f));
  for (const b of s.bolts) {
    const l = b.big ? 0.028 : 0.02;
    g.strokeStyle = C.gold; g.lineWidth = b.big ? 0.2 : 0.13;
    g.beginPath(); g.moveTo(b.x - b.vx * l, b.y - b.vy * l); g.lineTo(b.x, b.y); g.stroke();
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
      const l = dashEnd(f, f.kind === 'ray' ? 7.5 : 99), w = f.kind === 'ray' ? 0.45 : 0.85;
      g.fillStyle = 'rgba(255,90,74,.2)'; g.fillRect(0, -w, l, w * 2); g.strokeStyle = C.bad; g.lineWidth = 0.07; g.strokeRect(0, -w, l, w * 2);
      g.fillStyle = 'rgba(255,90,74,.4)'; g.fillRect(0, -w, l * k, w * 2);
    }
    g.restore();
  }
  for (const z of s.zones) circle(g, z.x, z.y, z.r, z.t / z.full);
  if (s.bubble) circle(g, s.bubble.x, s.bubble.y, RULES.bubbleR, s.bubble.t / RULES.bubble);
  g.restore();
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
  if (s.mode === 'salvo' && m.charge > 0.02) {   // the charge: a ring that closes, bright when a volley is ready
    g.strokeStyle = m.charge >= RULES.chargeMin ? C.gold : 'rgba(255,200,87,.45)'; g.lineWidth = m.charge >= 1 ? 0.17 : m.close && m.moving ? 0.14 : 0.09;
    g.beginPath(); g.arc(m.x, m.y, 0.64, -Math.PI / 2, -Math.PI / 2 + TAU * m.charge); g.stroke();
  }
  g.save(); g.translate(m.x, m.y); g.rotate(Math.atan2(m.dy, m.dx));
  g.fillStyle = '#d98a4b'; g.beginPath(); g.roundRect(-0.42, -0.2, 0.26, 0.4, 0.1); g.fill();       // the air tank
  g.fillStyle = C.me; disc(g, 0, 0, 0.34); g.fill();
  g.fillStyle = '#17313a'; disc(g, 0.11, 0, 0.19); g.fill(); g.fillStyle = C.gold; disc(g, 0.14, 0, 0.12); g.fill();   // the lamp in the helmet
  g.restore(); g.globalAlpha = 1;
}
function creature(g, f, s, lit) {
  const a = f.act ? f.a : Math.atan2(s.me.y - f.y, s.me.x - f.x), r = f.r;
  if (f.born > 0) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 0.06; disc(g, f.x, f.y, r * (0.3 + 0.7 * (1 - f.born / 0.8))); g.stroke(); return; }
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(f.x, f.y + r * 0.75, r, r * 0.4, 0, 0, TAU); g.fill();
  g.save(); g.translate(f.x, f.y); g.rotate(a);
  const body = f.flash > 0 ? '#fff' : C.foe, dark = C.foeDark;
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
  if (lit) { g.strokeStyle = C.gold; g.lineWidth = 0.1; disc(g, f.x, f.y, r + 0.14); g.stroke(); }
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
  else if (e.k === 'seam') {
    for (const [c, w] of [[C.gold, e.hot ? 0.42 : 0.16], ['#fff', e.hot ? 0.16 : 0.06]]) { g.strokeStyle = c; g.lineWidth = w * (1 - k); g.beginPath(); g.moveTo(e.ax, e.ay); g.lineTo(e.x, e.y); g.stroke(); }
  } else if (e.k === 'snap') { g.strokeStyle = '#fff'; g.lineWidth = 0.14; g.beginPath(); g.arc(e.x, e.y, SECTOR.r * 0.9, e.a - SECTOR.half, e.a + SECTOR.half); g.stroke(); }
  else if (e.k === 'num') { g.fillStyle = e.big ? C.gold : '#fff'; g.font = `800 ${e.big ? 0.62 : 0.4}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(e.s, e.x, e.y - k * 0.7); }
  g.globalAlpha = 1;
}
