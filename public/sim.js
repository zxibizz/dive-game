// The fight without a screen: one arena, three kinds of sea creatures, a boss, and three ways to strike.
//   classic — the diver shoots the nearest creature while standing;
//   salvo   — the same, and a run charges a volley that stopping lets go;
//   seam    — stopping pulls a thread from the last stop to this one and cuts everything on it.
// Units: the arena is W × H, the diver is 0.36 in radius, time is in seconds. step() takes the finger's direction
// and leaves what happened in `events` for the picture and the sound.
export const W = 10, H = 13.5;
export const MODES = ['classic', 'salvo', 'seam'];
export const RULES = {
  speed: 5.2, hearts: 6, hurt: 1.1,          // seconds of safety after a hit
  aim: 0.12, every: 0.45, bolt: 14,
  dmg: { classic: 2.6, salvo: 1.5, seam: 1.5 },
  chargeRun: 4.5, chargeMin: 0.3, volley: 7, volleyDmg: 1.8, close: 2.6, far: 0.3,   // a full charge is a run of 4.5 units close to a creature; far from them it comes slowly
  cut: 7, cutMin: 1.6, cutEvery: 0.6, cutWide: 0.2,
  still: 2, bubble: 1, bubbleR: 1.15,
  threats: 2,
};
export const KINDS = {
  crab: { hp: 10, r: 0.5, speed: 2 },
  ray: { hp: 8, r: 0.48, speed: 1.6 },
  clam: { hp: 12, r: 0.55, speed: 0 },
  boss: { hp: 110, r: 1.05, speed: 1.1 },
};
export const WAVES = [['crab', 'crab', 'crab'], ['ray', 'ray', 'clam'], ['crab', 'crab', 'ray', 'clam', 'crab', 'ray'], ['boss']];
export const ROCKS = [{ x: 2.7, y: 5, r: 0.85 }, { x: 7.3, y: 8, r: 0.85 }];

const hyp = Math.hypot, TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const k = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
  return hyp(px - ax - dx * k, py - ay - dy * k);
}
export const clear = (ax, ay, bx, by) => ROCKS.every((o) => segDist(o.x, o.y, ax, ay, bx, by) > o.r);
function random(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function create(mode, seed = 1) {
  const g = {
    mode, rnd: random(seed), t: 0, wave: -1, rest: 0.8, over: '', hits: 0, events: [],
    me: { x: W / 2, y: H - 2.2, r: 0.36, hp: RULES.hearts, safe: 0, moving: false, still: 0, shot: 0, charge: 0, queue: 0, gap: 0, dx: 0, dy: -1, vx: 0, vy: 0 },
    pin: { x: W / 2, y: H - 2.2 }, cutT: 0, foes: [], bolts: [], zones: [], bubble: null, id: 0,
  };
  return g;
}

function spawn(g, kind) {
  const K = KINDS[kind], f = { id: ++g.id, kind, hp: K.hp, max: K.hp, r: K.r, x: 0, y: 0, born: 0.8, act: '', t: 0, wait: 0.7 + g.rnd() * 1.4, flash: 0, vx: 0, vy: 0, turn: g.rnd() < 0.5 ? 1 : -1, stuck: 0, n: 0 };
  let best = -1;
  for (let i = 0; i < 14; i++) {   // the place farthest from the diver and the others out of a few tries
    const x = kind === 'boss' ? W / 2 : 1 + g.rnd() * (W - 2), y = kind === 'boss' ? 2.6 : 1.2 + g.rnd() * (H * 0.6);
    let d = Math.min(5, hyp(x - g.me.x, y - g.me.y));
    for (const o of g.foes) d = Math.min(d, hyp(x - o.x, y - o.y) * 1.4);
    for (const o of ROCKS) if (hyp(x - o.x, y - o.y) < o.r + f.r) d = -0.5;
    if (d > best) { best = d; f.x = x; f.y = y; }
  }
  g.foes.push(f);
}

function out(o, r) {   // out of the walls and the rocks
  o.x = clamp(o.x, r, W - r); o.y = clamp(o.y, r, H - r);
  for (const k of ROCKS) {
    const dx = o.x - k.x, dy = o.y - k.y, d = hyp(dx, dy) || 0.01, m = k.r + r;
    if (d < m) { o.x = k.x + (dx / d) * m; o.y = k.y + (dy / d) * m; }
  }
}
function hurtMe(g, by) {
  const m = g.me;
  if (m.safe > 0 || g.over) return;
  m.hp--; g.hits++; m.safe = RULES.hurt;
  g.events.push({ k: 'hurt', x: m.x, y: m.y, by });
  if (m.hp <= 0) { g.over = 'lost'; g.events.push({ k: 'lost' }); }
}
export function hit(g, f, dmg, how) {
  if (f.born > 0 || f.hp <= 0) return;
  if (f.kind === 'boss') dmg *= f.stuck > 0 ? 1.6 : 0.6;   // the shell: strike while it is stuck in the wall
  f.hp -= dmg; f.flash = 0.12;
  g.events.push({ k: 'hit', x: f.x, y: f.y, how, dmg, weak: f.stuck > 0 });
  if (f.hp <= 0) g.events.push({ k: 'dead', x: f.x, y: f.y, r: f.r, kind: f.kind });
}
// what a seam pulled now would cut (the picture lights these up while the diver runs)
export function onSeam(g) {
  const m = g.me, p = g.pin;
  if (g.mode !== 'seam' || hyp(m.x - p.x, m.y - p.y) < RULES.cutMin) return [];
  return g.foes.filter((f) => f.born <= 0 && segDist(f.x, f.y, p.x, p.y, m.x, m.y) < f.r + RULES.cutWide);
}
export function targets(g) {
  const m = g.me;
  return g.foes.filter((f) => f.born <= 0 && f.hp > 0 && clear(m.x, m.y, f.x, f.y))
    .sort((a, b) => hyp(a.x - m.x, a.y - m.y) - a.r - hyp(b.x - m.x, b.y - m.y) + b.r);
}
function shoot(g, f, dmg, big) {
  const m = g.me, a = Math.atan2(f.y - m.y, f.x - m.x) + (big ? (g.rnd() - 0.5) * 0.5 : 0);
  m.dx = Math.cos(a); m.dy = Math.sin(a);
  g.bolts.push({ x: m.x + m.dx * 0.4, y: m.y + m.dy * 0.4, vx: m.dx * RULES.bolt, vy: m.dy * RULES.bolt, to: f, dmg, big, t: 0 });
  g.events.push({ k: big ? 'volley' : 'shot', x: m.x, y: m.y });
}

// ---------- the diver ----------
function diver(g, dx, dy, dt) {
  const m = g.me, l = hyp(dx, dy);
  const k = Math.min(1, dt * 6);   // the running speed, smoothed
  m.vx += ((l ? dx / l * RULES.speed : 0) - m.vx) * k; m.vy += ((l ? dy / l * RULES.speed : 0) - m.vy) * k;
  m.safe = Math.max(0, m.safe - dt); g.cutT = Math.max(0, g.cutT - dt);
  if (l > 0) {
    const x = m.x, y = m.y;
    if (!m.moving) m.queue = 0;
    m.moving = true; m.still = 0; m.dx = dx / l; m.dy = dy / l;
    m.x += m.dx * RULES.speed * dt; m.y += m.dy * RULES.speed * dt;
    out(m, m.r);
    const was = m.charge;
    m.close = g.foes.some((f) => f.born <= 0 && hyp(f.x - m.x, f.y - m.y) - f.r < RULES.close);
    if (g.mode === 'salvo') m.charge = Math.min(1, m.charge + (hyp(m.x - x, m.y - y) / RULES.chargeRun) * (m.close ? 1 : RULES.far));   // rubbing against a wall charges nothing
    if (was < 1 && m.charge >= 1) g.events.push({ k: 'full', x: m.x, y: m.y });
  } else {
    if (m.moving) {
      m.moving = false; m.shot = RULES.aim;
      const far = hyp(m.x - g.pin.x, m.y - g.pin.y);
      if (g.mode === 'seam' && g.cutT <= 0 && far >= RULES.cutMin) {
        const cut = onSeam(g);
        g.events.push({ k: 'seam', ax: g.pin.x, ay: g.pin.y, x: m.x, y: m.y, n: cut.length });
        for (const f of cut) hit(g, f, RULES.cut, 'seam');
        g.pin.x = m.x; g.pin.y = m.y; g.cutT = RULES.cutEvery;
      }
    }
    m.still += dt;
    const near = targets(g);
    if (near.length) {
      if (m.charge >= RULES.chargeMin) { m.queue = Math.round(m.charge * RULES.volley); m.charge = 0; m.gap = 0; }
      if (m.queue > 0) {
        m.gap -= dt;
        if (m.gap <= 0) { shoot(g, near[m.queue % Math.min(3, near.length)], RULES.volleyDmg, true); m.queue--; m.gap = 0.045; m.shot = RULES.every * 0.7; }
      } else if ((m.shot -= dt) <= 0) { shoot(g, near[0], RULES.dmg[g.mode], false); m.shot = RULES.every; }
    } else m.shot = Math.max(0.05, m.shot - dt);
  }
  // no resting place: a bubble swells under a diver who stands still, and bursts
  if (!g.bubble && m.still > RULES.still && g.foes.length) { g.bubble = { x: m.x, y: m.y, t: 0 }; g.events.push({ k: 'bubble' }); }
  if (g.bubble && (g.bubble.t += dt) >= RULES.bubble) {
    const b = g.bubble; g.bubble = null; m.still = 0;
    g.events.push({ k: 'pop', x: b.x, y: b.y, r: RULES.bubbleR });
    if (hyp(m.x - b.x, m.y - b.y) < RULES.bubbleR) hurtMe(g, 'bubble');
  }
}

// where a diver on the run will be in t seconds: the creatures strike there, so running round and round is no shelter
function ahead(g, t) {
  const m = g.me, o = { x: m.x + m.vx * t, y: m.y + m.vy * t };
  out(o, m.r);
  return o;
}
// ---------- the creatures: act is '' (moving), 'wind' (the attack is being shown), 'go' (it is on) ----------
const busy = (g) => g.foes.filter((f) => f.act === 'wind' || f.act === 'go').length + g.zones.length + (g.bubble ? 1 : 0);
function walk(g, f, x, y, dt, k = 1) {
  const dx = x - f.x, dy = y - f.y, d = hyp(dx, dy) || 1, s = KINDS[f.kind].speed * k * dt;
  f.x += (dx / d) * s; f.y += (dy / d) * s;
}
export const SECTOR = { r: 2.1, half: 0.75 };   // the crab's claw
export const inSector = (f, o) => {
  const d = hyp(o.x - f.x, o.y - f.y);
  if (d > SECTOR.r + o.r * 0.5) return false;
  const a = Math.atan2(o.y - f.y, o.x - f.x) - f.a;
  return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < SECTOR.half;
};
export function dashEnd(f, len) {   // where a dash along f.a ends: the wall or the length
  const c = Math.cos(f.a), s = Math.sin(f.a), r = f.r;
  let d = len;
  if (c > 0.001) d = Math.min(d, (W - r - f.x) / c); else if (c < -0.001) d = Math.min(d, (r - f.x) / c);
  if (s > 0.001) d = Math.min(d, (H - r - f.y) / s); else if (s < -0.001) d = Math.min(d, (r - f.y) / s);
  return Math.max(0, d);
}
function creature(g, f, dt) {
  const m = g.me, d = hyp(m.x - f.x, m.y - f.y), K = KINDS[f.kind];
  f.flash = Math.max(0, f.flash - dt);
  if (f.born > 0) { f.born -= dt; return; }
  f.wait -= dt;
  const ready = f.wait <= 0 && busy(g) < RULES.threats;
  const wind = (t) => { f.act = 'wind'; f.t = f.full = t; g.events.push({ k: 'wind', kind: f.kind, x: f.x }); };
  if (f.act === 'wind') f.t -= dt;

  if (f.kind === 'crab') {
    if (f.act === 'wind') {
      if (f.t <= 0) { g.events.push({ k: 'snap', x: f.x, y: f.y, a: f.a }); if (inSector(f, m)) hurtMe(g, 'crab'); f.act = ''; f.wait = 0.9; }
      return;
    }
    if (d < 1.7 && ready) { f.a = Math.atan2(m.y - f.y, m.x - f.x); wind(0.6); return; }
    if (d > 1.1) { const to = ahead(g, Math.min(0.9, d / 5)); walk(g, f, to.x, to.y, dt); }
  } else if (f.kind === 'ray') {
    if (f.act === 'wind') { if (f.t <= 0) { f.act = 'go'; f.left = dashEnd(f, 7.5); g.events.push({ k: 'dash', x: f.x }); } return; }
    if (f.act === 'go') { dash(g, f, 15, dt, 0.45); if (f.left <= 0) { f.act = ''; f.wait = 1.8 + g.rnd(); } return; }
    if (ready && d < 7.5) { const to = ahead(g, 0.8); f.a = Math.atan2(to.y - f.y, to.x - f.x); wind(0.75); return; }
    const a = Math.atan2(f.y - m.y, f.x - m.x) + 0.5 * f.turn;   // circles at a distance
    walk(g, f, m.x + Math.cos(a) * 4, m.y + Math.sin(a) * 4, dt);
    if (f.x < f.r + 0.1 || f.x > W - f.r - 0.1) f.turn = -f.turn;
  } else if (f.kind === 'clam') {
    if (ready) { g.zones.push({ ...ahead(g, 0.9), r: 1.15, t: 0, full: 1.05 }); f.wait = 2.3 + g.rnd(); f.flash = 0.08; g.events.push({ k: 'wind', kind: 'clam', x: f.x }); }
  } else {   // the boss rams; out of its way it sticks in the wall and is open to blows. Below half it also drops circles.
    if (f.stuck > 0) { f.stuck -= dt; return; }
    if (f.act === 'wind') {
      if (f.t > 0.4) { const to = ahead(g, 0.45); f.a = Math.atan2(to.y - f.y, to.x - f.x); }   // follows the diver, then holds the line
      if (f.t <= 0) { f.act = 'go'; f.left = dashEnd(f, 99); g.events.push({ k: 'ram', x: f.x }); }
      return;
    }
    if (f.act === 'go') {
      dash(g, f, 13, dt, 0.85);
      if (f.left <= 0) { f.act = ''; f.stuck = 2.2; f.wait = 1; f.n++; g.events.push({ k: 'stuck', x: f.x, y: f.y }); }
      return;
    }
    if (f.hp < K.hp / 2 && f.drops > 0) {
      if (f.wait <= 0) { g.zones.push({ x: m.x, y: m.y, r: 1.15, t: 0, full: 0.95 }); f.drops--; f.wait = f.drops ? 0.45 : 1.1; g.events.push({ k: 'wind', kind: 'clam', x: f.x }); }
      return;
    }
    if (f.wait <= 0) { f.drops = 3; wind(f.hp < K.hp / 2 ? 0.85 : 1.05); return; }
    if (d > 2) walk(g, f, m.x, m.y, dt);
  }
}
function dash(g, f, v, dt, wide) {
  const s = Math.min(f.left, v * dt), x = f.x, y = f.y;
  f.x += Math.cos(f.a) * s; f.y += Math.sin(f.a) * s; f.left -= s;
  if (f.left < 0.001) f.left = 0;
  if (segDist(g.me.x, g.me.y, x, y, f.x, f.y) < wide + g.me.r * 0.8) hurtMe(g, f.kind);
}

// ---------- a step ----------
export function step(g, dx, dy, dt) {
  if (g.over) return;
  g.t += dt;
  if (!g.foes.length && (g.rest -= dt) <= 0) {
    if (g.wave + 1 >= WAVES.length) { g.over = 'won'; g.events.push({ k: 'won' }); return; }
    g.wave++;
    for (const k of WAVES[g.wave]) spawn(g, k);
    g.events.push({ k: 'wave', n: g.wave });
  }
  diver(g, dx, dy, dt);
  for (const f of g.foes) if (f.hp > 0) creature(g, f, dt);
  for (const f of g.foes) if (f.act !== 'go') {
    for (const o of g.foes) if (o.id > f.id && o.act !== 'go') {
      const ex = o.x - f.x, ey = o.y - f.y, e = hyp(ex, ey) || 0.01, w = f.r + o.r;
      if (e < w) { const p = (w - e) / 2; f.x -= (ex / e) * p; f.y -= (ey / e) * p; o.x += (ex / e) * p; o.y += (ey / e) * p; }
    }
    out(f, f.r);
  }
  for (const z of g.zones) if ((z.t += dt) >= z.full) {
    z.done = true; g.events.push({ k: 'pop', x: z.x, y: z.y, r: z.r });
    if (hyp(g.me.x - z.x, g.me.y - z.y) < z.r) hurtMe(g, 'clam');
  }
  for (const b of g.bolts) {
    b.t += dt;
    if (b.to.hp > 0) {   // bends a little towards its mark
      const a = Math.atan2(b.to.y - b.y, b.to.x - b.x), c = Math.atan2(b.vy, b.vx), e = Math.atan2(Math.sin(a - c), Math.cos(a - c)), n = c + clamp(e, -7 * dt, 7 * dt);
      b.vx = Math.cos(n) * RULES.bolt; b.vy = Math.sin(n) * RULES.bolt;
    }
    const x = b.x, y = b.y;
    b.x += b.vx * dt; b.y += b.vy * dt;
    const f = g.foes.find((o) => o.hp > 0 && o.born <= 0 && segDist(o.x, o.y, x, y, b.x, b.y) < o.r + 0.12);
    if (f) { hit(g, f, b.dmg, b.big ? 'volley' : 'shot'); b.done = true; }
    else if (b.t > 2 || b.x < 0 || b.x > W || b.y < 0 || b.y > H || !clear(x, y, b.x, b.y)) b.done = true;
  }
  const had = g.foes.length;
  g.foes = g.foes.filter((f) => f.hp > 0); g.bolts = g.bolts.filter((b) => !b.done); g.zones = g.zones.filter((z) => !z.done);
  if (had && !g.foes.length) { g.rest = 1.2; g.zones = []; g.bubble = null; g.events.push({ k: 'clear' }); }
}

// ---------- players for the checks: stand, circle (runs round and stops on a clock), play (looks at the attacks) ----------
export function danger(g, x, y) {
  const o = { x, y, r: g.me.r };
  let d = 0;
  for (const z of g.zones) d += Math.max(0, z.r + 0.3 - hyp(x - z.x, y - z.y)) * 3;
  if (g.bubble) d += Math.max(0, RULES.bubbleR + 0.3 - hyp(x - g.bubble.x, y - g.bubble.y)) * 3;
  for (const f of g.foes) {
    if (f.kind === 'crab' && f.act === 'wind' && inSector(f, { ...o, r: 0.8 })) d += 3 - hyp(x - f.x, y - f.y);
    if ((f.kind === 'ray' || f.kind === 'boss') && (f.act === 'wind' || f.act === 'go')) {
      const l = dashEnd(f, f.kind === 'ray' ? 7.5 : 99), w = (f.kind === 'ray' ? 0.45 : 0.85) + 0.65;
      d += Math.max(0, w - segDist(x, y, f.x, f.y, f.x + Math.cos(f.a) * l, f.y + Math.sin(f.a) * l)) * 3;
    }
  }
  return d;
}
export function bot(name) {
  let goal = null, react = 0, hold = 0;
  return (g, dt) => {
    const m = g.me;
    if (name === 'stand') return [0, 0];
    if (name === 'circle') {   // round the arena: 0.9 s of running, 0.5 s of standing, whatever happens
      if (g.t % 1.4 > 0.9) return [0, 0];
      const a = Math.atan2(m.y - H / 2, m.x - W / 2) + 0.5, x = W / 2 + Math.cos(a) * 3.6, y = H / 2 + Math.sin(a) * 4.8;
      return [x - m.x, y - m.y];
    }
    react -= dt; hold -= dt;
    const here = danger(g, m.x, m.y);
    if (here > 0 && react <= -0.22) {   // a person needs about a fifth of a second
      let best = Infinity, go = [0, 0];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU, p = { x: m.x + Math.cos(a) * 1.5, y: m.y + Math.sin(a) * 1.5 };
        out(p, m.r);
        const v = danger(g, p.x, p.y) * 3 + danger(g, (p.x + m.x) / 2, (p.y + m.y) / 2) + hyp(p.x - W / 2, p.y - H / 2) * 0.05;
        if (v < best) { best = v; go = [p.x - m.x, p.y - m.y]; }
      }
      goal = null;
      return go;
    }
    if (here <= 0) react = 0;
    if (!g.foes.length) return [0, 0];
    if (goal) {
      const dx = goal.x - m.x, dy = goal.y - m.y;
      if (hyp(dx, dy) > 0.2 && (goal.t -= dt) > 0) return [dx, dy];
      goal = null; hold = g.mode === 'classic' ? 1.3 : g.mode === 'salvo' ? 0.5 : 0.35;
      return [0, 0];
    }
    if (hold > 0) return [0, 0];
    let top = null, n = -Infinity;
    for (let i = 0; i < 30; i++) {
      const p = { x: m.r + g.rnd() * (W - 2 * m.r), y: m.r + g.rnd() * (H - 2 * m.r) };
      out(p, m.r);
      const way = hyp(p.x - m.x, p.y - m.y);
      if (way < 1.2 || way > 6) continue;
      let v = -danger(g, p.x, p.y) * 2 - way * 0.25;
      for (const o of g.foes) v -= Math.max(0, (o.kind === 'crab' || o.kind === 'boss' ? 3.2 : 1.6) - hyp(o.x - p.x, o.y - p.y));
      if (g.mode === 'seam') {
        if (hyp(p.x - g.pin.x, p.y - g.pin.y) < RULES.cutMin + 0.3) continue;
        v += g.foes.filter((o) => segDist(o.x, o.y, g.pin.x, g.pin.y, p.x, p.y) < o.r).length * 3;
      } else {
        if (g.foes.some((o) => clear(p.x, p.y, o.x, o.y))) v += 2;
        if (g.mode === 'salvo') v += Math.min(1, way / RULES.chargeRun) * 2.5;
      }
      if (v > n) { n = v; top = p; }
    }
    goal = top && { ...top, t: 1.6 };
    return goal ? [goal.x - m.x, goal.y - m.y] : [0, 0];
  };
}
export function play(mode, name, seed, limit = 240) {
  const g = create(mode, seed), b = bot(name), dt = 1 / 60;
  while (!g.over && g.t < limit) { const [x, y] = b(g, dt); step(g, x, y, dt); g.events.length = 0; }
  return g;
}
