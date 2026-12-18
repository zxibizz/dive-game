// The run without a screen: ten rooms in one arena, three kinds of sea creatures, a boss in the middle and at the end.
// The diver shoots the nearest creature while standing; a run close to creatures charges a volley that stopping lets go.
// A card before every room: six abilities, all fed by the volley or by the run that charges it. The third step of an
// ability is its evolution into one of two forms; two abilities at the second step that go together make a link.
// Units: the arena is W × H, the diver is 0.36 in radius, time is in seconds. step() takes the finger's direction
// and leaves what happened in `events` for the picture and the sound. While `pick` is set the fight waits for choose().
export const W = 10, H = 13.5;
export const RULES = {
  speed: 5.2, hearts: 6, hurt: 1.1,          // seconds of safety after a hit
  aim: 0.12, every: 0.45, bolt: 14, dmg: 1.5,
  chargeRun: 4.5, chargeMin: 0.3, volley: 7, volleyDmg: 1.8, close: 2.6, far: 0.2,   // a full charge is a run of 4.5 units close to a creature; far from them it comes slowly
  still: 2, bubble: 1, bubbleR: 1.15,
  slots: 4, rerolls: 2, breath: 2,
};
export const KINDS = {
  crab: { hp: 10, r: 0.5, speed: 2 },
  ray: { hp: 8, r: 0.48, speed: 1.6 },
  clam: { hp: 12, r: 0.55, speed: 0 },
  boss: { hp: 110, r: 1.05, speed: 1.1 },
};
const C = 'crab', R = 'ray', L = 'clam';
export const ROOMS = [   // waves of a room; hp multiplies the creatures' health; threats — how many may attack at once
  { hp: 1, threats: 2, waves: [[C, C, C]] },
  { hp: 1.1, threats: 2, waves: [[R, R, L], [C, C]] },
  { hp: 1.3, threats: 2, waves: [[C, C, C, C], [C, R, R]] },
  { hp: 1.5, threats: 3, waves: [[L, L, C, C], [R, R, C, C]] },
  { hp: 1.15, threats: 2, waves: [['boss']] },
  { hp: 2, threats: 3, waves: [[C, C, C, C, C, L], [C, C, R, R, L]] },
  { hp: 2.2, threats: 3, waves: [[R, R, R, L], [L, L, R, R, C]] },
  { hp: 2.5, threats: 3, waves: [[C, C, C, L, L, R], [C, C, R, R, R, L]] },
  { hp: 2.9, threats: 4, waves: [[C, C, C, C, C, R, R], [L, L, L, R, R], [C, C, C, C, L, L]] },
  { hp: 4.2, threats: 3, waves: [['boss', C, C, L]] },
];
export const ROCKS = [{ x: 2.7, y: 5, r: 0.85 }, { x: 7.3, y: 8, r: 0.85 }];

// ---------- the abilities ----------
export const ABILITIES = {
  swarm: ['squall', 'bounce'],
  spark: ['storm', 'wire'],
  cold: ['shatter', 'glacier'],
  trail: ['eruption', 'comet'],
  fish: ['shark', 'shoal'],
  mines: ['whirl', 'chain'],
};
export const LINKS = { superc: ['spark', 'cold'], eels: ['fish', 'spark'], sappers: ['mines', 'fish'], cluster: ['swarm', 'mines'], hot: ['trail', 'swarm'], thermal: ['cold', 'trail'] };
export const POWER = {   // two numbers are for the first and the second step
  swarm: [3, 6], bounces: 2, bounceR: 4.5,
  jumps: [1, 3], jumpR: [2.4, 3.2], jump: [0.9, 1.2], storm: 9, wire: 2, wireR: 2.8, wireEvery: 0.3, superc: 2.5,
  chill: [4, 2], ice: [1.8, 2.6], iceMore: [1.4, 1.8], shatter: 14, shatterR: 2.2, glacierR: 3.4,
  puff: [0.45, 0.62], puffLife: [1.8, 2.8], burn: [4, 7], eruption: 8, comet: 9, cometFast: 1.2, hot: 4, thermal: 10, thermalR: 1.6,
  fish: [2, 4], bite: [1.3, 1.8], biteEvery: 0.7, shark: 8, shoal: 9, sapper: 5,
  mine: [6, 10], mineR: [1.5, 1.9], fuse: 0.9, mineEvery: 1.2, whirlR: 3.2, whirl: 16, chain: 9, chainR: 1.8, frag: 2, frags: 5,
};
export const rank = (g, id) => g.own[id] || 0;
export const form = (g, name) => g.forms.includes(name);
export const linked = (g, l) => LINKS[l].every((id) => rank(g, id) >= 2);
const by = (g, id, pair) => pair[Math.min(2, rank(g, id)) - 1];

// three cards: an ability at its second step shows both of its forms; otherwise at least one card goes on with what is owned
export function offer(g) {
  const ids = Object.keys(ABILITIES), full = ids.filter((id) => rank(g, id)).length >= RULES.slots;
  const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(g.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const two = mix(ids.filter((id) => rank(g, id) === 2)), one = mix(ids.filter((id) => rank(g, id) === 1)), none = full ? [] : mix(ids.filter((id) => !rank(g, id)));
  const kin = none.filter((id) => Object.values(LINKS).some((p) => p.includes(id) && p.some((o) => o !== id && rank(g, o))));
  const cards = two.length ? ABILITIES[two[0]].map((f) => ({ id: two[0], step: 3, form: f })) : [];
  const rest = [...one.slice(0, 1), ...kin.slice(0, 1), ...mix([...one.slice(1), ...none.filter((id) => id !== kin[0])])].map((id) => ({ id, step: rank(g, id) + 1 }));
  if (g.me.hp <= 3 && g.rnd() < 0.4 && cards.length + rest.length > 2) rest.splice(2 - cards.length, 0, { id: 'breath' });
  while (cards.length < 3 && rest.length) cards.push(rest.shift());
  while (cards.length < 3 && two.length > 1) cards.push(...ABILITIES[two.pop()].map((f, i, a) => ({ id: Object.keys(ABILITIES).find((k) => ABILITIES[k] === a || ABILITIES[k].includes(f)), step: 3, form: f })).slice(0, 3 - cards.length));
  if (cards.length < 3) cards.push({ id: 'breath' });
  for (const c of cards) {   // the link this card closes now, or the one it leads to
    for (const [l, p] of Object.entries(LINKS)) if (p.includes(c.id) && c.step < 3) {
      const o = rank(g, p.find((x) => x !== c.id));
      if (c.step === 2 && o >= 2) { c.link = l; c.now = [...(c.now || []), l]; } else if (!c.now && o > 0) c.link = l;
    }
  }
  return cards;
}
export function choose(g, i) {
  const c = g.pick && g.pick[i];
  if (!c) return;
  if (c.id === 'breath') g.me.hp = Math.min(RULES.hearts, g.me.hp + RULES.breath);
  else { g.own[c.id] = c.step; if (c.form) g.forms.push(c.form); }
  g.pick = null; g.room++; g.clean = true; g.wave = -1; g.rest = 0.5; g.extra = 0;
  g.puffs = []; g.mines = []; g.fish = []; g.bolts = []; g.later = [];
  Object.assign(g.me, { charge: 0, queue: 0, again: 0, still: 0 });
  g.events.push({ k: 'room', n: g.room });
}
export function reroll(g) { if (g.pick && g.rerolls > 0) { g.rerolls--; g.pick = offer(g); } }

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

export function create(seed = 1) {
  const g = {
    rnd: random(seed), t: 0, room: -1, wave: -1, rest: 0, over: '', hits: 0, events: [], own: {}, forms: [], rerolls: RULES.rerolls, pick: null, dealt: {},
    me: { x: W / 2, y: H - 2.2, r: 0.36, hp: RULES.hearts, safe: 0, moving: false, still: 0, shot: 0, charge: 0, queue: 0, again: 0, gap: 0, dx: 0, dy: -1, vx: 0, vy: 0 },
    foes: [], bolts: [], zones: [], bubble: null, id: 0,
    puffs: [], puffT: 0, puffD: 0, mines: [], mineT: 0, fish: [], extra: 0, rage: 0, bites: 0, wireT: 0, later: [],
  };
  g.pick = offer(g);
  return g;
}

function spawn(g, kind) {
  const K = KINDS[kind], hp = K.hp * ROOMS[g.room].hp, f = { id: ++g.id, kind, hp, max: hp, chill: 0, ice: 0, warm: 0, fire: 0, ram: 0, r: K.r, x: 0, y: 0, born: 0.8, act: '', t: 0, wait: 0.7 + g.rnd() * 1.4, flash: 0, vx: 0, vy: 0, turn: g.rnd() < 0.5 ? 1 : -1, stuck: 0, n: 0 };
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
  m.hp--; g.hits++; g.clean = false; m.safe = RULES.hurt;
  g.events.push({ k: 'hurt', x: m.x, y: m.y, by });
  if (m.hp <= 0) { g.over = 'lost'; g.events.push({ k: 'lost' }); }
}
export function hit(g, f, dmg, how) {
  if (f.born > 0 || f.hp <= 0) return;
  if (f.kind === 'boss') dmg *= f.stuck > 0 ? 1.6 : 0.6;   // the shell: strike while it is stuck in the wall
  if (f.ice > 0) dmg *= by(g, 'cold', POWER.iceMore);
  g.dealt[how] = (g.dealt[how] || 0) + Math.min(dmg, f.hp);
  f.hp -= dmg; f.flash = 0.12;
  g.events.push({ k: 'hit', x: f.x, y: f.y, how, dmg, weak: f.stuck > 0 });
  if (f.hp > 0) return;
  g.events.push({ k: 'dead', x: f.x, y: f.y, r: f.r, kind: f.kind });
  if (f.ice > 0 && form(g, 'shatter')) { blast(g, f.x, f.y, POWER.shatterR, POWER.shatter, 'ice'); for (const o of near(g, f.x, f.y, POWER.shatterR)) freeze(g, o); }
  if (form(g, 'chain')) blast(g, f.x, f.y, POWER.chainR, POWER.chain, 'boom');
}
export function targets(g) {
  const m = g.me;
  return g.foes.filter((f) => f.born <= 0 && f.hp > 0 && clear(m.x, m.y, f.x, f.y))
    .sort((a, b) => hyp(a.x - m.x, a.y - m.y) - a.r - hyp(b.x - m.x, b.y - m.y) + b.r);
}
function shoot(g, f, dmg, big) {
  const m = g.me, a = Math.atan2(f.y - m.y, f.x - m.x) + (big ? (g.rnd() - 0.5) * 0.5 : 0);
  m.dx = Math.cos(a); m.dy = Math.sin(a);
  g.bolts.push({ x: m.x + m.dx * 0.4, y: m.y + m.dy * 0.4, vx: m.dx * RULES.bolt, vy: m.dy * RULES.bolt, to: f, dmg, big, how: big ? 'volley' : 'shot', left: big && form(g, 'bounce') ? POWER.bounces : 0, t: 0 });
  g.events.push({ k: big ? 'volley' : 'shot', x: m.x, y: m.y });
}

// ---------- what the abilities do ----------
const near = (g, x, y, r, skip) => g.foes.filter((f) => f !== skip && f.born <= 0 && f.hp > 0 && hyp(f.x - x, f.y - y) < r + f.r)
  .sort((a, b) => hyp(a.x - x, a.y - y) - hyp(b.x - x, b.y - y));
function blast(g, x, y, r, dmg, how) {
  g.events.push({ k: 'blast', x, y, r, how });
  for (const f of near(g, x, y, r)) hit(g, f, dmg, how);
}
function zap(g, f, dmg, from) {
  if (linked(g, 'superc') && (f.ice > 0 || f.chill > 0)) dmg *= POWER.superc;
  g.events.push({ k: 'zap', ax: from.x, ay: from.y, x: f.x, y: f.y });
  hit(g, f, dmg, 'spark');
}
function jump(g, f, n) { for (const o of near(g, f.x, f.y, by(g, 'spark', POWER.jumpR), f).slice(0, n)) zap(g, o, by(g, 'spark', POWER.jump), f); }
function freeze(g, f) {
  if (f.ice > 0 || f.warm > 0 || f.act === 'go' || f.hp <= 0 || f.born > 0) return;
  f.ice = by(g, 'cold', POWER.ice) * (f.kind === 'boss' ? 0.4 : 1); f.chill = 0;
  g.events.push({ k: 'freeze', x: f.x, y: f.y, r: f.r });
}
function chill(g, f) { if (f.ice <= 0 && f.warm <= 0 && ++f.chill >= by(g, 'cold', POWER.chill) * (f.kind === 'boss' ? 5 : 1)) freeze(g, f); }
function burn(g, f, dps) {
  hit(g, f, dps * 0.25, 'burn');
  if (f.ice > 0 && f.hp > 0 && linked(g, 'thermal')) { f.ice = 0; f.warm = 1.2; blast(g, f.x, f.y, POWER.thermalR, POWER.thermal, 'steam'); }
}
function landed(g, f) {   // a shard of the volley has hit
  if (rank(g, 'cold')) chill(g, f);
  if (linked(g, 'hot')) f.fire = 2;
  if (rank(g, 'spark')) jump(g, f, by(g, 'spark', POWER.jumps));
}
function released(g, full) {   // the volley is let go
  g.rage = full ? 3 : 1.5;   // the volley sends the fish hunting
  if (form(g, 'shoal')) g.extra = Math.min(POWER.shoal - POWER.fish[1], g.extra + 1);
  if (!full) return;
  const m = g.me;
  g.events.push({ k: 'release', x: m.x, y: m.y });
  if (form(g, 'squall')) m.again = 1;
  if (form(g, 'storm')) g.later.push({ t: 0.18, k: 'storm' });
  if (form(g, 'glacier')) { g.events.push({ k: 'blast', x: m.x, y: m.y, r: POWER.glacierR, how: 'ice' }); for (const f of near(g, m.x, m.y, POWER.glacierR)) freeze(g, f); }
  if (form(g, 'eruption')) {
    for (const f of g.foes) { const n = g.puffs.filter((p) => hyp(p.x - f.x, p.y - f.y) < 1.05 + f.r).length; if (n) hit(g, f, POWER.eruption * Math.min(3, n), 'burn'); }
    g.puffs.forEach((p, i) => { if (i % 2 === 0) g.events.push({ k: 'blast', x: p.x, y: p.y, r: 0.9, how: 'steam' }); });
    g.puffs = [];
  }
}
function powers(g, dt) {
  const m = g.me, P = POWER;
  g.rage = Math.max(0, g.rage - dt); g.mineT -= dt;
  for (const l of g.later) if ((l.t -= dt) <= 0) {
    if (l.k === 'storm') for (const f of near(g, W / 2, H / 2, 99)) zap(g, f, P.storm, { x: f.x + (g.rnd() - 0.5) * 2, y: Math.max(0, f.y - 5) });
  }
  g.later = g.later.filter((l) => l.t > 0);
  // the trail, and everything that burns: four times a second
  for (const p of g.puffs) p.t += dt;
  g.puffs = g.puffs.filter((p) => p.t < p.life);
  for (const f of g.foes) { f.warm = Math.max(0, f.warm - dt); f.ram = Math.max(0, f.ram - dt); f.fire = Math.max(0, f.fire - dt); }
  if ((g.puffT -= dt) <= 0) {
    g.puffT = 0.25;
    for (const f of g.foes) {
      if (f.born <= 0 && g.puffs.some((p) => hyp(p.x - f.x, p.y - f.y) < p.r + f.r * 0.8)) burn(g, f, by(g, 'trail', P.burn));
      if (f.fire > 0) burn(g, f, P.hot);
    }
  }
  if (m.moving && m.charge >= 1 && form(g, 'comet')) for (const f of near(g, m.x, m.y, 0.6)) if (f.ram <= 0) { f.ram = 0.6; g.events.push({ k: 'ramhit', x: f.x, y: f.y }); hit(g, f, P.comet, 'burn'); }
  if (m.moving && m.charge >= RULES.chargeMin && form(g, 'wire') && (g.wireT -= dt) <= 0) { g.wireT = P.wireEvery; for (const f of near(g, m.x, m.y, P.wireR).slice(0, 3)) zap(g, f, P.wire, m); }
  // mines
  const whirl = form(g, 'whirl');
  for (const b of g.mines) {
    b.t += dt;
    if (whirl) for (const f of near(g, b.x, b.y, P.whirlR)) if (f.kind !== 'boss' && f.act !== 'go') { const d = hyp(b.x - f.x, b.y - f.y) || 1, s = Math.min(d, 4.2 * dt); f.x += (b.x - f.x) / d * s; f.y += (b.y - f.y) / d * s; }
    if (b.t < P.fuse) continue;
    b.done = true;
    blast(g, b.x, b.y, by(g, 'mines', P.mineR), whirl ? P.whirl : by(g, 'mines', P.mine), 'boom');
    if (linked(g, 'cluster')) { const to = near(g, b.x, b.y, 5); for (let i = 0; i < P.frags && to.length; i++) { const a = i / P.frags * TAU; g.bolts.push({ x: b.x, y: b.y, vx: Math.cos(a) * RULES.bolt, vy: Math.sin(a) * RULES.bolt, to: to[i % to.length], dmg: P.frag, big: true, how: 'boom', left: 0, t: 0 }); } }
  }
  g.mines = g.mines.filter((b) => !b.done);
  // the fish: round the diver, and off to bite
  if (!rank(g, 'fish')) return;
  const shark = form(g, 'shark'), n = shark ? 1 : by(g, 'fish', P.fish) + g.extra;
  while (g.fish.length < n) g.fish.push({ x: m.x, y: m.y, a: 0, cd: g.rnd() * 0.5 });
  g.fish.forEach((o, i) => {
    o.cd -= dt;
    const prey = o.cd > 0 || g.rage <= 0 ? null : shark ? near(g, o.x, o.y, 99)[0] : near(g, m.x, m.y, 3.6)[i % Math.max(1, near(g, m.x, m.y, 3.6).length)];
    const w = g.t * 2 + i / n * TAU, to = prey || { x: m.x + Math.cos(w) * 1.3, y: m.y + Math.sin(w) * 1.3 };
    const dx = to.x - o.x, dy = to.y - o.y, d = hyp(dx, dy), s = Math.min(d, (shark ? 10 : 8) * dt);
    if (d > 0.01) { o.x += dx / d * s; o.y += dy / d * s; o.a = Math.atan2(dy, dx); }
    if (!prey || d > prey.r + 0.25) return;
    o.cd = P.biteEvery * (shark ? 0.6 : 1);
    g.events.push({ k: 'bite', x: prey.x, y: prey.y });
    hit(g, prey, shark ? P.shark : by(g, 'fish', P.bite), 'bite');
    if (linked(g, 'eels')) jump(g, prey, 2);
    if (linked(g, 'sappers') && ++g.bites % (shark ? 2 : 4) === 0) blast(g, prey.x, prey.y, 1.3, P.sapper, 'boom');
  });
}

// ---------- the diver ----------
function diver(g, dx, dy, dt) {
  const m = g.me, l = hyp(dx, dy);
  const v = RULES.speed * (m.charge >= 1 && form(g, 'comet') ? POWER.cometFast : 1), k = Math.min(1, dt * 6);   // k: the running speed, smoothed
  m.vx += ((l ? dx / l * v : 0) - m.vx) * k; m.vy += ((l ? dy / l * v : 0) - m.vy) * k;
  m.safe = Math.max(0, m.safe - dt);
  if (l > 0) {
    const x = m.x, y = m.y;
    if (!m.moving) {
      m.queue = m.again = 0;
      if (rank(g, 'mines') && g.mineT <= 0 && g.foes.length) { g.mineT = POWER.mineEvery; g.mines.push({ x, y, t: 0 }); g.events.push({ k: 'mine', x, y }); }
    }
    m.moving = true; m.still = 0; m.dx = dx / l; m.dy = dy / l;
    m.x += m.dx * v * dt; m.y += m.dy * v * dt;
    out(m, m.r);
    const was = m.charge, way = hyp(m.x - x, m.y - y);   // rubbing against a wall charges nothing
    m.close = g.foes.some((f) => f.born <= 0 && hyp(f.x - m.x, f.y - m.y) - f.r < RULES.close);
    m.charge = Math.min(1, m.charge + (way / RULES.chargeRun) * (m.close ? 1 : RULES.far));
    if (rank(g, 'trail') && g.foes.length && (g.puffD += way) > 0.42) { g.puffD = 0; g.puffs.push({ x: m.x, y: m.y, t: 0, r: by(g, 'trail', POWER.puff), life: by(g, 'trail', POWER.puffLife) }); }
    if (was < 1 && m.charge >= 1) g.events.push({ k: 'full', x: m.x, y: m.y });
  } else {
    if (m.moving) { m.moving = false; m.shot = RULES.aim; }
    m.still += dt;
    const seen = targets(g);
    if (seen.length) {
      if (m.charge >= RULES.chargeMin) {
        const full = m.charge >= 1;
        m.queue = m.size = Math.round(m.charge * (RULES.volley + (rank(g, 'swarm') ? by(g, 'swarm', POWER.swarm) : 0)));
        m.charge = 0; m.gap = 0; m.again = 0;
        released(g, full);
      }
      if (m.queue > 0) {
        m.gap -= dt;
        if (m.gap <= 0) {
          shoot(g, seen[m.queue % Math.min(3, seen.length)], RULES.volleyDmg, true); m.queue--; m.gap = 0.045; m.shot = RULES.every * 0.7;
          if (!m.queue && m.again) { m.again = 0; m.queue = m.size; m.gap = 0.25; }
        }
      } else if ((m.shot -= dt) <= 0) { shoot(g, seen[0], RULES.dmg, false); m.shot = RULES.every; }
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
  if (f.ice > 0) { if ((f.ice -= dt) <= 0) f.warm = 1.2; return; }
  f.wait -= dt;
  const ready = f.wait <= 0 && busy(g) < ROOMS[g.room].threats;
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
    if (ready) { for (const t of g.room > 4 ? [0.35, 0.95] : [0.7]) g.zones.push({ ...ahead(g, t), r: 1.15, t: 0, full: 0.75 + t * 0.3 }); f.wait = 2.3 + g.rnd(); f.flash = 0.08; g.events.push({ k: 'wind', kind: 'clam', x: f.x }); }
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
    if (f.hp < f.max / 2 && f.drops > 0) {
      if (f.wait <= 0) { g.zones.push({ ...ahead(g, f.drops % 2 * 0.6), r: 1.15, t: 0, full: 0.95 }); f.drops--; f.wait = f.drops ? 0.45 : 1.1; g.events.push({ k: 'wind', kind: 'clam', x: f.x }); }
      return;
    }
    if (f.wait <= 0) { f.drops = 3; f.a = Math.atan2(m.y - f.y, m.x - f.x); wind(f.hp < f.max / 2 ? 0.85 : 1.05); return; }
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
  if (g.over || g.pick) return;
  g.t += dt;
  const room = ROOMS[g.room], last = g.wave + 1 >= room.waves.length;
  if (g.foes.length <= (last || g.wave < 0 ? 0 : 1) && (g.rest -= dt) <= 0) {
    if (last) {
      if (g.room + 1 >= ROOMS.length) { g.over = 'won'; g.events.push({ k: 'won' }); return; }
      if (g.clean && g.me.hp < RULES.hearts) { g.me.hp++; g.events.push({ k: 'heal' }); }   // a room without a hit gives a heart back
      if (room.waves[0][0] === 'boss') g.me.hp = Math.min(RULES.hearts, g.me.hp + RULES.breath);   // a breath after the boss
      g.pick = offer(g); g.events.push({ k: 'pick' });
      return;
    }
    g.wave++;
    for (const k of room.waves[g.wave]) spawn(g, k);
    g.rest = g.wave + 1 >= room.waves.length ? 1 : 0.4;
    g.events.push({ k: 'wave', n: g.wave });
  }
  diver(g, dx, dy, dt);
  powers(g, dt);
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
    if (f) {
      hit(g, f, b.dmg, b.how);
      if (b.how === 'volley') landed(g, f);
      const on = b.left > 0 && near(g, f.x, f.y, POWER.bounceR, f)[0];
      if (on) { const a = Math.atan2(on.y - f.y, on.x - f.x), d = f.r + 0.2; g.events.push({ k: 'bounce', x: f.x, y: f.y }); g.bolts.push({ ...b, x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d, vx: Math.cos(a) * RULES.bolt, vy: Math.sin(a) * RULES.bolt, to: on, left: b.left - 1, t: 0 }); }
      b.done = true;
    }
    else if (b.t > 2 || b.x < 0 || b.x > W || b.y < 0 || b.y > H || !clear(x, y, b.x, b.y)) b.done = true;
  }
  const had = g.foes.length;
  g.foes = g.foes.filter((f) => f.hp > 0); g.bolts = g.bolts.filter((b) => !b.done); g.zones = g.zones.filter((z) => !z.done);
  if (had && !g.foes.length && g.wave + 1 >= room.waves.length) { g.rest = 1; g.zones = []; g.bubble = null; g.events.push({ k: 'clear' }); }
}

// ---------- players for the checks: stand, circle (runs round and stops on a clock), play (looks at the attacks) ----------
export function danger(g, x, y) {
  const o = { x, y, r: g.me.r };
  let d = 0;
  for (const z of g.zones) d += Math.max(0, z.r + 0.3 - hyp(x - z.x, y - z.y)) * 3;
  if (g.bubble) d += Math.max(0, RULES.bubbleR + 0.3 - hyp(x - g.bubble.x, y - g.bubble.y)) * 3;
  for (const f of g.foes) {
    if (f.ice > 0.4) continue;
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
      for (let i = 0; i < 48; i++) {
        const a = (i / 16) * TAU, l = 1.1 + (i >> 4) * 0.8, p = { x: m.x + Math.cos(a) * l, y: m.y + Math.sin(a) * l };
        out(p, m.r);
        const v = danger(g, p.x, p.y) * 3 + danger(g, (p.x + m.x) / 2, (p.y + m.y) / 2) + hyp(p.x - W / 2, p.y - H / 2) * 0.05 + l * 0.15 + g.foes.reduce((n, o) => n + (o.kind === 'crab' && o.ice <= 0 ? Math.max(0, 2 - hyp(o.x - p.x, o.y - p.y)) * 0.4 : 0), 0);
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
      goal = null; hold = 0.5 + (g.own.swarm || 0) * 0.15;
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
      if (g.foes.some((o) => clear(p.x, p.y, o.x, o.y))) v += 2;
      v += Math.min(1, way / RULES.chargeRun) * 2.5;
      for (const o of g.foes) if (segDist(o.x, o.y, m.x, m.y, p.x, p.y) < RULES.close) { v += 1; break; }   // past a creature: that is where the charge is
      if (v > n) { n = v; top = p; }
    }
    goal = top && { ...top, t: 1.6 };
    return goal ? [goal.x - m.x, goal.y - m.y] : [0, 0];
  };
}
// who picks the cards: `none` leaves them, `any` takes the first that comes, `focus` goes for evolutions, a list of names goes for those first
export function picker(how) {
  const want = how.split(',');
  return (g) => {
    if (how === 'none') { g.pick = [{ id: 'breath' }]; return 0; }
    if (how === 'any') return Math.floor(g.rnd() * g.pick.length);
    const worth = (c) => (c.id === 'breath' ? (g.me.hp <= 2 ? 6 : -1) : (want.includes(c.form) ? 20 : want.includes(c.id) && !c.form ? 12 : 0) + c.step * 2 + (c.now ? 3 : c.link ? 1 : 0));
    if (how !== 'focus' && g.rerolls && !g.pick.some((c) => worth(c) >= 12) && want.some((w) => ABILITIES[w] && rank(g, w) < 3)) reroll(g);
    return g.pick.reduce((b, c, i) => (worth(c) > worth(g.pick[b]) ? i : b), 0);
  };
}
export function play(name, cards, seed, limit = 1200) {
  const g = create(seed), b = bot(name), p = picker(cards), dt = 1 / 60;
  while (!g.over && g.t < limit) {
    if (g.pick) choose(g, p(g));
    const [x, y] = b(g, dt); step(g, x, y, dt); g.events.length = 0;
  }
  return g;
}
