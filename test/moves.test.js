// The new attacks of the creatures (MOVES): the leap, the boar's wall and second dash, the flower's trail, the armour, the stomp and the rocks of the first boss, the chain, the cracks and the call of the second;
// each comes in its part and not before, strikes inside and not outside, can be left by a step in the time of the wind-up less 0.22 s, and is knocked down by the push as it should be.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOWS, KINDS, MOVES, RULES, ROOMS, W, create, step, choose, act, bot, picker, danger, busy, hit, play } from '../public/sim.js';

const dt = 1 / 60, TAU = Math.PI * 2, REACT = 0.22, SPEED = 5.2;
const run = (g, secs, dx = 0, dy = 0) => { const ev = []; for (let i = 0; i < Math.round(secs / dt); i++) { step(g, dx, dy, dt); ev.push(...g.events); g.events.length = 0; } return ev; };
const count = (ev, k, f = () => true) => ev.filter((e) => e.k === k && f(e)).length;
const hurts = (g, key) => g.log.hurts[key] || 0;
function arena(kit, foes = [], at = 0, seed = 3) {   // an open field, the hero at (5, 0) with 99 hearts, the creatures sit still until `wait: 0`
  const g = create(seed, at, null, kit); g.pick = null; g.room = at;
  g.rocks = []; g.lo = -100; g.hi = 100; g.zones = []; g.cracks = []; g.me.x = 5; g.me.y = 0; g.me.hp = g.max = 99; g.me.safe = 0; g.foes = []; g.part.waves = []; g.events.length = 0;
  for (const [kind, x, y, extra] of foes) g.foes.push({ id: ++g.id, kind, grp: 0, hp: 500, max: 500, chill: 0, ice: 0, warm: 0, fire: 0, mark: 0, r: KINDS[kind].r, x, y, born: 0, act: '', t: 0, wait: 99, stun: 0, shove: null, flash: 0, vx: 0, vy: 0, turn: 1, stuck: 0, n: 0, side: 0, daze: 0, armor: 0, armorMax: 0, move: '', form: kind === 'boss' ? 1 : undefined, ...extra });
  g.part.cleared = false;
  return g;
}
const finite = (g) => [g.me.x, g.me.y, g.me.hp, g.t, ...g.foes.flatMap((f) => [f.x, f.y, f.hp, f.armor || 0, f.daze || 0]), ...g.zones.flatMap((z) => [z.x, z.y, z.t, z.full]), ...g.cracks.flatMap((c) => [c.x, c.y, c.ex, c.ey, c.t])].every(Number.isFinite);
function canLeave(make, key, still, horizon) {   // she stands for `still` seconds (the reaction), then goes one way: some way leaves no heart behind; and standing still costs one
  const stay = make(); run(stay, horizon);
  assert.ok(hurts(stay, key) >= 1, `standing in it hurts (${key})`);
  for (let i = 0; i < 32; i++) {
    const g = make(), a = i / 32 * TAU;
    run(g, still); run(g, horizon - still, Math.cos(a), Math.sin(a));
    if (!hurts(g, key) && g.me.hp === 99) return true;
  }
  return false;
}
const first = (ev, k, f = () => true) => ev.find((e) => e.k === k && f(e));
const seeds = (n) => Array.from({ length: n }, (_, i) => i + 1);

// ---------- the numbers ----------
test('the numbers: no new wind-up is shorter than 0.45 s, the parts counted from one, everything in one constant', () => {
  const w = [MOVES.leap.wind, MOVES.again.wind, MOVES.trail.wind, MOVES.stomp.wind, MOVES.rocks.wind, ...MOVES.chain.winds, MOVES.cracks.wind, MOVES.call.wind];
  for (const x of w) assert.ok(x >= 0.45, `wind ${x}`);
  assert.ok(MOVES.floor >= 0.45);
  assert.ok(MOVES.trail.step >= 0.25 - 1e-9);
  assert.deepEqual([MOVES.leap.from, MOVES.rush.from, MOVES.again.from, MOVES.trail.from, MOVES.armor.from, MOVES.armor.dangerFrom], [3, 4, 6, 3, 6, 3]);
});

// ---------- the mushroom's leap ----------
const leapKit = {};
const leaper = (extra = {}, at = 2, seed = 3) => arena(leapKit, [['crab', 5, -4, { wait: 0, hop: true, ...extra }]], at, seed);
test('leap: from part 3 and not before, sometimes and not always', () => {
  const tries = (at) => seeds(30).map((s) => count(run(arena(leapKit, [['crab', 5, -4, { wait: 0 }]], at, s), 1.5), 'mstart', (e) => e.move === 'leap'));
  assert.equal(tries(1).reduce((a, b) => a + b, 0), 0, 'not in part 2');
  const t = tries(2).reduce((a, b) => a + b, 0);
  assert.ok(t >= 4 && t <= 26, `${t} of 30 approaches`);
  assert.equal(tries(0).reduce((a, b) => a + b, 0), 0, 'not in part 1');
});
test('leap: the place is fixed at the start, 0.8 s of wind-up, 0.35 s over the rocks, a circle of 1.2 that hurts inside and not outside, open for 0.9 s after', () => {
  const g = leaper(); g.rocks = [{ x: 5, y: -2, r: 0.6 }];
  const ev = run(g, 0.05), s = first(ev, 'mstart');
  assert.ok(s && s.move === 'leap' && Math.abs(s.t - 0.8) < 1e-9 && s.r === 1.2);
  const f = g.foes[0], tx = f.tx, ty = f.ty;
  assert.ok(Math.hypot(tx - 5, ty) < 1e-6, 'where she stood');
  g.me.x = 8.5;   // she goes on: the place stays
  const ev2 = run(g, 0.8); assert.equal(f.tx, tx);
  assert.ok(f.act === 'go' && f.air, 'in the air at 0.85 s'); assert.equal(count(ev2, 'leap'), 1);
  const ev3 = run(g, 0.5);
  assert.equal(hurts(g, 'leap'), 0, 'outside the circle');
  assert.ok(Math.hypot(f.x - tx, f.y - ty) < 1e-6 && !f.air && f.act === '' && f.move === '');
  assert.ok(first(ev3, 'daze', (e) => e.why === 'leap' && e.len === 0.9) && first(ev3, 'mend', (e) => e.move === 'leap'));
  assert.ok(f.daze > 0 && f.daze <= 0.9, 'open');
  const h = leaper(); run(h, 1.3);
  assert.equal(hurts(h, 'leap'), 1, 'inside the circle'); assert.equal(h.log.hurtAt[h.part.i].leap, 1);
  const edge = leaper(); run(edge, 0.05); edge.me.x = 5 + 1.15; run(edge, 1.2); assert.equal(hurts(edge, 'leap'), 1, 'just inside');
  const out = leaper(); run(out, 0.05); out.me.x = 5 + 1.25; run(out, 1.2); assert.equal(hurts(out, 'leap'), 0, 'just outside');
});
test('leap: the place is a free point, not inside a rock, and the one flying is not hurt by what lies on the ground; the open one takes more', () => {
  const g = leaper(); g.rocks = [{ x: 5, y: 1.6, r: 1.2 }]; run(g, 0.05);
  const f = g.foes[0]; assert.ok(Math.hypot(f.tx - 5, f.ty - 1.6) >= 1.2 + f.r - 0.02, 'off the rock');
  // a gin and a bomb under the flight
  const a = arena(leapKit, [['crab', 5, -4, { wait: 0, hop: true }], ['crab', 7, -1.7, { wait: 99 }]], 2);
  a.gins.push({ x: 5, y: -2, t: 0, boom: false, hold: 1.5 });
  a.bombs.push({ x: 5, y: -1.7, t: 0, fuse: 1.0, r: 1.5, dmg: 6 });
  run(a, 1.0);
  assert.ok(a.foes[0].air, 'in the air'); assert.equal(a.gins.length, 1, 'the gin lets it by'); assert.equal(a.foes[0].hp, 500); assert.ok(a.foes[1].hp < 500, 'the blast hurts the one on the ground');
  run(a, 0.3);
  const o = arena(leapKit, [['crab', 5, 0, { daze: 1 }], ['crab', 8, 0, {}]], 2);
  hit(o, o.foes[0], 10, 'volley'); hit(o, o.foes[1], 10, 'volley'); assert.ok(Math.abs((500 - o.foes[0].hp) / (500 - o.foes[1].hp) - MOVES.open) < 1e-9, 'open takes more');
});
test('leap: it is a place she can leave: a step from the centre in the wind-up less 0.22 s', () => {
  assert.ok(canLeave(() => { const g = leaper(); run(g, dt); return g; }, 'leap', REACT, 1.3));
  assert.ok((MOVES.leap.wind - REACT) * SPEED > MOVES.leap.r + 0.5);
  for (const vows of [['fast']]) { const g = arena({ vows }, [['crab', 5, -4, { wait: 0, hop: true }]], 2); const s = first(run(g, 0.05), 'mstart'); assert.ok(s.t >= 0.45 && Math.abs(s.t - 0.64) < 1e-9, 'fast: 0.64'); }
});
test('leap: the push knocks it down, in the wind-up and in the air; ice and a stun mid-way leave it no worse than waiting', () => {
  for (const when of [0.3, 0.9]) {
    const g = arena({ act: 'push' }, [['crab', 5, -3, { wait: 0, hop: true }]], 2); run(g, when);
    const f = g.foes[0]; assert.ok(f.act, 'it is at it');
    assert.ok(act(g)); run(g, 0.05);
    assert.ok(f.act === '' && f.move === '' && !f.air && f.hop === undefined, `knocked at ${when}`);
    const ev = run(g, 2); assert.equal(hurts(g, 'leap'), 0); assert.equal(count(ev, 'mend', (e) => e.move === 'leap'), 0);
  }
  for (const [what, at] of [['ice', 0.3], ['ice', 1.2], ['stun', 0.3], ['stun', 0.9], ['stun', 1.2]]) {   // never a long stay in a move
    const g = leaper(); g.me.x = 9; g.me.y = 0; run(g, at);
    const f = g.foes[0];
    if (what === 'ice') f.ice = 1.8; else f.stun = 1.5;
    let span = 0, worst = 0;
    for (let i = 0; i < 60 * 8; i++) { step(g, 0, 0, dt); g.events.length = 0; span = f.act || f.move || f.air ? span + dt : 0; worst = Math.max(worst, span); assert.ok(finite(g)); }
    assert.ok(worst < 3.6, `${what} at ${at}: ${worst}`); assert.ok(!f.air);
  }
});

// ---------- the boar ----------
const boar = (at, extra = {}, x = 8.6) => arena({}, [['ray', x, 0, { act: 'wind', t: 0.01, full: 0.75, a: 0, ...extra }]], at);
test('boar: from part 4 a dash into a wall or a rock stuns it for 1.0 s, and not before', () => {
  for (const [at, want] of [[2, 0], [3, 1], [6, 1]]) {
    const g = boar(at), ev = run(g, 0.5);
    assert.equal(count(ev, 'daze', (e) => e.why === 'wall'), want, `part ${at + 1}`);
    assert.equal(g.foes[0].daze > 0.4, !!want);
  }
  const rock = arena({}, [['ray', 2, 0, { act: 'wind', t: 0.01, full: 0.75, a: 0 }]], 3); rock.rocks = [{ x: 6, y: 0, r: 1 }];
  assert.equal(count(run(rock, 0.6), 'daze', (e) => e.why === 'wall'), 1, 'a rock too');
  const open = arena({}, [['ray', 0.6, 0, { act: 'wind', t: 0.01, full: 0.75, a: 0 }]], 3);   // 7.5 long, ends short of the wall at 9.52
  assert.equal(count(run(open, 0.7), 'daze'), 0, 'nothing met: no stun');
  const w = arena({}, [['ray', 2, 0, { act: 'wind', t: 0.01, full: 0.75, a: 0 }]], 3); w.rocks = [{ x: 8, y: 0, r: 1 }]; run(w, 0.1); assert.equal(w.foes[0].daze, 0, 'it is not yet there'); run(w, 0.4);
  assert.ok(w.foes[0].daze > 0.5 && w.foes[0].daze <= 1.0);
});
test('boar: from part 6 a dash that met nothing is made once more, a new wind-up of 0.5 s aimed anew, and no third', () => {
  for (const [at, want] of [[4, 0], [5, 1]]) {
    const g = arena({}, [['ray', 0.6, 0, { act: 'wind', t: 0.01, full: 0.75, a: 0 }]], at);
    const ev = run(g, 0.7);
    assert.equal(count(ev, 'mstart', (e) => e.move === 'redash'), want, `part ${at + 1}`);
  }
  const g = arena({}, [['ray', 0.6, 0, { act: 'wind', t: 0.01, full: 0.75, a: 0 }]], 5);
  const f = g.foes[0]; run(g, 0.2); g.me.x = 5; g.me.y = -4;   // she goes up the field while the first dash is on
  run(g, 0.4);
  assert.ok(f.act === 'wind' && f.move === 'redash' && Math.abs(f.full - 0.5) < 1e-9);
  assert.ok(Math.abs(f.a - Math.atan2(g.me.y - f.y, g.me.x - f.x)) < 0.05, 'turned to her');
  const ev = run(g, 2.5);
  assert.equal(count(ev, 'dash'), 1, 'one more dash'); assert.equal(count(ev, 'mstart', (e) => e.move === 'redash'), 0, 'not a third');
  assert.equal(count(ev, 'mend', (e) => e.move === 'redash'), 1); assert.ok(f.act === '' && f.move === '');
  const far = arena({}, [['ray', 0.6, -30, { act: 'go', left: 0.001, full: 0.75, a: 0, blocked: false }]], 5);
  assert.equal(count(run(far, 0.5), 'mstart'), 0, 'not out of her sight');
});
test('boar: the second dash can be left, the push knocks both down', () => {
  const mk = () => { const g = arena({}, [['ray', 2, 0, { act: 'wind', t: 0.5, full: 0.5, a: 0, move: 'redash' }]], 5); g.me.x = 6; run(g, dt); return g; };
  assert.ok(canLeave(mk, 'ray', REACT, 1.2));
  for (const [t, move] of [[0.3, ''], [0.3, 'redash']]) {
    const g = arena({ act: 'push' }, [['ray', 6.5, 0, { act: 'wind', t, full: 0.75, a: Math.PI, move }]], 5); assert.ok(act(g)); run(g, 0.05);
    assert.ok(g.foes[0].act === '' && g.foes[0].move === ''); assert.equal(count(run(g, 1), 'dash'), 0);
  }
  const d = arena({ act: 'push' }, [['ray', 6.5, 0, { act: 'go', left: 6, a: Math.PI, blocked: false, move: 'redash' }]], 5); assert.ok(act(d)); run(d, 0.05);
  assert.ok(d.foes[0].act === '' && d.foes[0].left === 0);
});

// ---------- the flower's trail ----------
const flower = (at = 2, extra = {}, kit = {}) => arena(kit, [['clam', 5, -7, { wait: 0, n: 1, ...extra }]], at);   // n: 1 — the next one is the trail
test('trail: from part 3, every other time; from part 6 the trail and the pair take turns', () => {
  const seq = (at) => {
    const g = arena({}, [['clam', 5, -7, { wait: 0 }]], at), out = [];
    for (let i = 0; i < 60 * 14; i++) {
      step(g, 0, 0, dt);
      for (const e of g.events) if (e.k === 'wind') out.push(g.zones.filter((z) => z.t < 0.05).length >= 3 || g.foes[0].move === 'trail' ? 'trail' : g.zones.filter((z) => z.t < 0.05).length >= 2 ? 'pair' : 'one');
      g.events.length = 0; g.zones = g.zones.filter((z) => z.t < 0.05 || true); g.me.hp = 99; g.me.safe = 9;
    }
    return out;
  };
  assert.deepEqual(seq(1).filter((x) => x === 'trail'), [], 'not in part 2');
  assert.deepEqual(seq(2).slice(0, 4), ['one', 'trail', 'one', 'trail']);
  assert.deepEqual(seq(5).slice(0, 4), ['pair', 'trail', 'pair', 'trail']);
});
test('trail: three circles in a line, one on her, one before and one behind, a step of 0.25 s, 0.85 s each, a circle hurts inside only', () => {
  const g = flower(), when = [];
  g.me.x = 5; g.me.y = 0;
  let t = 0; const seen = [];
  for (let i = 0; i < 60 * 3; i++) { step(g, 0, 0, dt); t += dt; for (const z of g.zones) if (!seen.includes(z)) { seen.push(z); when.push(t); } g.events.length = 0; if (seen.length === 3 && t > 1.5) break; }
  assert.equal(seen.length, 3);
  const [a, b, c] = seen;
  assert.ok(Math.hypot(b.x - 5, b.y - 0) < 1e-6, 'the second is on her'); assert.ok(a.y < b.y && b.y < c.y, 'before, on and behind (the flower is above)');
  assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - MOVES.trail.gap) < 1e-6 && Math.abs(Math.hypot(c.x - b.x, c.y - b.y) - MOVES.trail.gap) < 1e-6);
  assert.ok(Math.abs(when[1] - when[0] - 0.25) < 0.03 && Math.abs(when[2] - when[1] - 0.25) < 0.03, `step ${when}`);
  for (const z of seen) { assert.ok(Math.abs(z.full - 0.85) < 1e-9 && z.r === 1.15 && z.by === 'trail' && z.set === a.set && !z.solid); }
  assert.equal(seen.filter((z) => z.last).length, 1);
  const h = flower(); run(h, 1.6); assert.equal(hurts(h, 'trail'), 1, 'inside');
  const o = flower(); run(o, 0.05); o.me.x = 8; run(o, 1.6); assert.equal(hurts(o, 'trail'), 0, 'outside');
  const ev = run(flower(), 2); assert.equal(count(ev, 'mend', (e) => e.move === 'trail'), 1); assert.equal(count(ev, 'mstart', (e) => e.move === 'trail'), 1);
});
test('trail: she can leave each circle in its wind-up less 0.22 s; the push turns the circles on the creatures and knocks down a trail that is still coming', () => {
  for (const k of [0, 1, 2]) {
    const mk = () => {
      const g = flower(); run(g, dt);
      g.me.y = (k - 1) * MOVES.trail.gap; g.me.x = 5;   // she stands where the circle k will be: on the line from the flower to her, a gap from her
      return g;
    };
    const ok = (() => {
      const stay = mk(); run(stay, 2); if (!hurts(stay, 'trail')) return false;
      for (let i = 0; i < 32; i++) { const g = mk(), a = i / 32 * TAU; run(g, k * MOVES.trail.step + REACT); run(g, 1.6, Math.cos(a), Math.sin(a)); if (!hurts(g, 'trail')) return true; }
      return false;
    })();
    assert.ok(ok, `circle ${k}`);
  }
  const g = flower(1 + 1, {}, { act: 'push' }); g.foes.push({ ...g.foes[0], id: ++g.id, kind: 'crab', x: 5, y: -2, wait: 99, r: 0.5, hp: 500, max: 500 });
  run(g, 0.4); assert.ok(g.zones.length >= 2); assert.ok(act(g)); run(g, 0.05);
  assert.ok(g.zones.every((z) => z.rev), 'turned');
  assert.ok(g.foes[0].cast === null && g.foes[0].move === '' || g.foes[0].act === '', 'the trail is over');
  const c = flower(2, {}, { act: 'push' }); c.foes[0].y = -2; run(c, 0.1); assert.equal(c.zones.length, 1); assert.ok(act(c)); run(c, 0.05);
  assert.equal(c.foes[0].cast, null); run(c, 1.5); assert.equal(c.zones.length, 0, 'no more circles came');
});

// ---------- the armour ----------
const arrive = (g) => {   // every wave of the part at once
  g.pick = null; const all = [];
  while (g.part.waves.length) { g.part.waveT = 0; step(g, 0, 0, 1e-6); all.push(...g.foes); g.foes = []; }
  if (all.length) g.foes = all;
  return g;
};
test('armour: one of a wave has 0.4 of its health from part 6 and in a dangerous part from part 3, not elsewhere, not on a boss', () => {
  const plated = (seed, at, sign) => { const g = arrive(create(seed, at, sign)); const groups = {}; for (const f of g.foes) (groups[f.grp] = groups[f.grp] || []).push(f); return Object.values(groups).map((a) => a.filter((f) => f.armor > 0).length).concat(g.foes.filter((f) => f.armor > 0 && Math.abs(f.armor - 0.4 * f.hp) > 1e-9)); };
  for (const seed of seeds(6)) {
    for (const at of [0, 1, 2, 3, 4]) assert.ok(plated(seed, at, null).every((n) => n === 0), `part ${at + 1}`);
    for (const at of [5, 6, 7, 8, 9]) assert.ok(plated(seed, at, null).every((n) => n === 1 || (at === 9 && n === 1)), `part ${at + 1}`);
    for (const at of [2, 3, 5]) assert.ok(plated(seed, at, { k: 'danger' }).every((n) => n === 1), `danger ${at + 1}`);
    assert.ok(plated(seed, 1, { k: 'danger' }).every((n) => n === 0), 'a danger in part 2 has none');
    assert.ok(create(seed, 9).foes.filter((f) => f.kind === 'boss').every((f) => !f.armor));
  }
});
test('armour: the plain bolt does half to it, the volley, the push and the blasts in full; broken it stuns for 0.8 s; what is over goes on to the health', () => {
  const mk = () => arena({}, [['crab', 5, -3, { armor: 10, armorMax: 10, hp: 20, max: 20 }]], 5);
  for (const [how, dmg, left] of [['shot', 6, 7], ['volley', 6, 4], ['push', 4, 6], ['boom', 8, 2], ['gin', 3, 7]]) {
    const g = mk(), f = g.foes[0]; hit(g, f, dmg, how);
    assert.ok(Math.abs(f.armor - left) < 1e-9, `${how}: ${f.armor}`); assert.equal(f.hp, 20);
    assert.ok(g.events.some((e) => e.k === 'hit' && e.armor === true));
  }
  const g = mk(), f = g.foes[0]; f.act = 'wind'; f.move = 'leap'; f.t = 0.3;
  hit(g, f, 14, 'volley');   // 10 to the armour, 4 over
  assert.equal(f.armor, 0); assert.ok(Math.abs(f.hp - 16) < 1e-9, 'over to the health');
  assert.ok(g.events.some((e) => e.k === 'armorbreak' && e.id === f.id) && g.events.some((e) => e.k === 'daze' && e.why === 'armor' && e.len === 0.8));
  assert.ok(f.act === '' && f.move === '' && Math.abs(f.daze - 0.8) < 1e-9, 'stunned, what it did is over');
  const s = mk(); hit(s, s.foes[0], 30, 'shot'); assert.ok(Math.abs(s.foes[0].armor) < 1e-9 && Math.abs(s.foes[0].hp - 10) < 1e-9, 'a shot of 30: 20 of it to the armour (10), 10 left over');
  run(g, 0.5); assert.ok(g.foes[0].daze > 0); run(g, 0.5); assert.equal(g.foes[0].daze, 0);
});
test('armour: the execution of the hunt takes the armour first and does not kill through it', () => {
  const g = arena({ bow: 'shuttle' }, [['crab', 5, -3, { hp: 2, max: 20, armor: 8, armorMax: 8 }]], 5);
  g.own.volley = { way: 'hunt', step: 2 }; g.me.charge = 1;
  let ev = [];
  for (let i = 0; i < 60 && !count(ev, 'exec'); i++) { step(g, 0, 0, dt); ev = g.events.slice(); g.events.length = 0; }
  assert.equal(count(ev, 'exec'), 1, 'executed'); assert.equal(count(ev, 'armorbreak'), 1);
  assert.ok(g.foes.length === 1 && g.foes[0].armor === 0 && g.foes[0].hp === 2, 'the armour went, the creature did not');
  run(g, 1); assert.equal(g.foes.length, 0, 'the rest of the volley kills it');
});
test('armour: a bot that runs and charges breaks it; only standing and shooting is slow', () => {
  const g = arena({ act: '' }, [['crab', 5, -6, { armor: 10, armorMax: 10, hp: 20, max: 20 }]], 5);
  let shots = 0; for (let i = 0; i < 40; i++) { const f = g.foes[0]; const a = f.armor; hit(g, f, 1.5, 'shot'); shots += f.armor < a ? 1 : 0; }
  assert.ok(shots > 0);
  const h = arena({}, [['crab', 5, -3, { armor: 10, armorMax: 10, hp: 20, max: 20 }]], 5);
  let n = 0; while (h.foes[0].armor > 0) { hit(h, h.foes[0], 1.5, 'shot'); n++; }
  const v = arena({}, [['crab', 5, -3, { armor: 10, armorMax: 10, hp: 20, max: 20 }]], 5);
  hit(v, v.foes[0], RULES.volleyDmg * RULES.volley, 'volley'); assert.equal(v.foes[0].armor, 0); assert.ok(n >= 12, `the plain bolts need ${n} of them`);
});

// ---------- the first boss ----------
const boss1 = (extra = {}, kit = {}) => arena(kit, [['boss', 5, -2, { wait: 0, form: 1, ...extra }]], 4);
test('stomp: she is nearer than 3, 0.95 s of wind-up, a circle of 2.9 round it, open for 1.0 s after, not oftener than every 5 s; the push does not turn it', () => {
  const g = boss1(); g.me.y = 0; const ev = run(g, 0.05), s = first(ev, 'mstart');
  assert.ok(s && s.move === 'stomp' && Math.abs(s.t - 0.95) < 1e-9 && s.r === 2.9); assert.equal(g.zones.length, 1);
  const z = g.zones[0]; assert.ok(z.solid && z.by === 'stomp' && z.r === 2.9 && z.x === g.foes[0].x);
  const ev2 = run(g, 1.0); assert.equal(hurts(g, 'stomp'), 1); assert.equal(count(ev2, 'pop'), 1);
  const f = g.foes[0]; assert.ok(f.daze > 0.5 && f.daze <= 1.0 && first(ev2, 'daze', (e) => e.why === 'stomp' && e.len === 1.0), 'open');
  assert.ok(first(ev2, 'mend', (e) => e.move === 'stomp'));
  const far = boss1(); far.me.y = 3.2; far.foes[0].y = 0; far.me.y = 3.5; far.foes[0].y = 0; assert.equal(count(run(far, 0.5), 'mstart'), 0, 'not from 3.5');
  const out = boss1(); out.me.y = 0; run(out, 0.05); out.me.y = 3.3; run(out, 1.0); assert.equal(hurts(out, 'stomp'), 0, 'outside 2.9');
  // oftener than every 5 s: from the start of one to the start of the next
  const again = (since) => { const o = boss1(); o.foes[0].stompT = o.t - since; return count(run(o, 0.1), 'mstart', (e) => e.move === 'stomp'); };
  assert.equal(again(4.9), 0, 'not yet'); assert.equal(again(5.1), 1, 'now');
  const p = boss1({}, { act: 'push' }); run(p, 0.3); assert.ok(act(p)); run(p, 0.1);
  assert.ok(p.foes[0].act === 'wind' && p.foes[0].move === 'stomp', 'the boss keeps its wind'); assert.ok(p.zones.every((z) => !z.rev), 'the circle is not turned');
});
test('stomp: she can leave it from beside the boss in the wind-up less 0.22 s', () => {
  for (const d of [1.5, 2.2, 2.8]) assert.ok(canLeave(() => { const g = boss1(); g.foes[0].y = -d; run(g, dt); return g; }, 'stomp', REACT, 1.1), `at ${d}`);
  const f = arena({ vows: ['fast'] }, [['boss', 5, -2, { wait: 0, form: 1 }]], 4); assert.ok(first(run(f, 0.05), 'mstart').t >= 0.45);
});
test('rocks: below half health four circles across her way with a gap of 1.6, as one threat; the circles cannot be turned; she can leave from the middle of any', () => {
  const mk = (seed = 3) => { const g = arena({}, [['boss', 5, -8, { wait: 0, form: 1, hp: 200, max: 500 }]], 4, seed); g.part.threats = 1; return g; };
  const calm = arena({}, [['boss', 5, -8, { wait: 0, form: 1, hp: 300, max: 500 }]], 4); assert.equal(count(run(calm, 0.1), 'mstart', (e) => e.move === 'rocks'), 0, 'above half: none');
  let four = 0, gaps = 0;
  for (const s of seeds(24)) {
    const g = mk(s); const ev = run(g, 0.1), st = first(ev, 'mstart', (e) => e.move === 'rocks');
    assert.ok(st, 'rocks'); assert.ok(Math.abs(st.t - 0.95) < 1e-9);
    const zs = g.zones.filter((z) => z.by === 'rocks');
    assert.ok(zs.length >= 1 && zs.length <= 4 && zs.every((z) => z.solid && z.set === zs[0].set && z.r === 1.15));
    assert.equal(busy(g), 1, 'one threat');
    assert.ok(zs.every((z) => Math.abs(z.y - zs[0].y) < 1e-6), 'a straight row across');
    assert.ok(zs.some((z) => Math.hypot(z.x - 5, z.y - 0) < 1e-6), 'one falls where she is going to be');
    if (zs.length === 4) {
      four++; const xs = zs.map((z) => z.x).sort((a, b) => a - b), edge = xs.slice(1).map((x, i) => x - xs[i] - 2 * 1.15);
      assert.equal(edge.filter((e) => Math.abs(e - 1.6) < 1e-6).length, 1, `one gap of 1.6: ${edge}`); assert.ok(edge.filter((e) => Math.abs(e - 1.6) > 1e-6).every((e) => e < 0), 'the others touch'); gaps++;
    }
  }
  assert.ok(four >= 4 && gaps === four, `${four} full rows of 24`);
  assert.ok(canLeave(() => { const g = mk(); run(g, dt); return g; }, 'rocks', REACT, 1.1));
  const k = arena({ act: 'push' }, [['boss', 5, -4, { wait: 0, form: 1, hp: 200, max: 500 }]], 4); run(k, 0.1); assert.ok(act(k)); assert.ok(k.zones.every((z) => !z.rev));
});
test('the first boss from the start to the end: the ram as it was, the stomp, the rocks below half; the fight ends', () => {
  const seen = {};
  for (const seed of seeds(8)) {   // the bot keeps off the body, so she is near enough for a stomp in some runs only
    const g = create(seed, 4, null, { act: 'push' }); g.me.hp = g.max = 60; const b = bot('play', 'focus', ''), p = picker('focus');
    let guard = 0;
    while (!g.part.cleared && !g.over && g.t < 600) {
      if (g.pick) choose(g, p(g)); if (g.act) { /* the bot's reflex */ }
      const [x, y] = b(g, dt); step(g, x, y, dt); assert.ok(finite(g), 'finite'); guard++;
      for (const e of g.events) seen[e.k + (e.move ? ':' + e.move : '')] = (seen[e.k + (e.move ? ':' + e.move : '')] || 0) + 1; g.events.length = 0;
    }
    assert.ok(g.part.cleared, `seed ${seed}: the boss dies (${g.t.toFixed(0)} s)`);
  }
  for (const k of ['ram', 'mstart:stomp', 'mstart:rocks', 'stuck', 'mend:stomp', 'mend:rocks']) assert.ok(seen[k] > 0, `${k} seen`);
});

// ---------- the second boss ----------
const boss2 = (extra = {}, kit = {}, y = -8) => { const g = arena(kit, [['boss', 5, y, { wait: 0, form: 2, ...extra }]], 9); g.hi = 10; g.lo = -40; return g; };   // a hall with walls 10 below her and 40 above
test('chain: three rams, wind-ups 0.9 / 0.6 / 0.6 s, a pause of 0.25 s at the wall after the first two, stuck 2.4 s after the third', () => {
  const g = boss2(); g.part.threats = 1;
  const log = []; let stuckAt = 0;
  for (let i = 0; i < 60 * 12; i++) {
    step(g, 0, 0, dt);
    for (const e of g.events) { if (e.k === 'mstart' || e.k === 'wind' || e.k === 'ram' || e.k === 'stuck' || e.k === 'mend') log.push([e.k, g.t, e.move, e.t]); if (e.k === 'stuck') stuckAt = g.t; }
    g.events.length = 0; g.me.hp = 99; g.me.safe = 9;
    if (stuckAt) break;
  }
  const winds = log.filter((l) => l[0] === 'wind'), rams = log.filter((l) => l[0] === 'ram');
  assert.equal(log.filter((l) => l[0] === 'mstart' && l[2] === 'chain').length, 1); assert.equal(winds.length, 3); assert.equal(rams.length, 3); assert.equal(log.filter((l) => l[0] === 'stuck').length, 1);
  assert.ok(Math.abs(rams[0][1] - winds[0][1] - 0.9) < 0.03 && Math.abs(rams[1][1] - winds[1][1] - 0.6) < 0.03 && Math.abs(rams[2][1] - winds[2][1] - 0.6) < 0.03, 'the wind-ups');
  const f = g.foes[0];
  assert.ok(Math.abs(f.stuck - 2.4) < 0.05 && f.chain === 0 && f.move === '', 'stuck 2.4 s');
  assert.equal(log.filter((l) => l[0] === 'mend' && l[2] === 'chain').length, 1);
  // between the first two: the pause is 0.25 s and not a stuck state
  const h = boss2(); h.me.x = 9.5; h.me.y = 0; let was = null, between = null;
  for (let i = 0; i < 60 * 6; i++) { step(h, 0, 0, dt); h.me.hp = 99; h.me.safe = 9; for (const e of h.events) if (e.k === 'ram') was = was === null ? h.t : was; h.events.length = 0; const f2 = h.foes[0]; if (was !== null && f2.act === '' && f2.chain === 1 && between === null) between = [f2.pause, f2.stuck]; }
  assert.ok(between && between[0] > 0 && between[0] <= 0.25 + 1e-9 && between[1] === 0, `${between}`);
});
test('chain: every ram can be left in its wind-up less 0.22 s; the push does not touch the boss', () => {
  for (const [wind, name] of [[0.9, 'first'], [0.6, 'second']]) assert.ok(canLeave(() => { const g = boss2({ act: 'wind', move: 'chain', t: wind, full: wind, a: Math.PI / 2, wait: 99 }, {}, -6); run(g, dt); return g; }, 'ram', REACT, wind + 1.2), name);
  const g = boss2({ act: 'wind', move: 'chain', t: 0.5, full: 0.9, a: Math.PI / 2, wait: 99 }, { act: 'push' }, -2); assert.ok(act(g)); run(g, 0.02);
  assert.ok(g.foes[0].act === 'wind' && g.foes[0].move === 'chain', 'it keeps the wind');
  const f = arena({ vows: ['fast'] }, [['boss', 5, -8, { wait: 0, form: 2 }]], 9); const ev = run(f, 0.05); assert.ok(Math.abs(first(ev, 'wind') ? f.foes[0].full - 0.72 : 1) < 1e-9, 'fast 0.72');
});
test('cracks: after a chain three strips in a fan, 0.5 rad apart, the middle on her, half-width 0.5 to the wall, 1.0 s, hurt inside and not outside; below half a second fan in the gaps 0.55 s after', () => {
  const mk = (extra = {}, y = -8) => boss2({ alt: true, ...extra }, {}, y);
  const g = mk(); g.part.threats = 1; const ev = run(g, 0.05), s = first(ev, 'mstart', (e) => e.move === 'cracks');
  assert.ok(s && s.fan === 1 && Math.abs(s.t - 1.0) < 1e-9); assert.equal(g.cracks.length, 3); assert.equal(busy(g), 1, 'a fan is one threat');
  const to = Math.atan2(0 - -8, 5 - 5);
  const as = g.cracks.map((c) => c.a).sort((a, b) => a - b);
  assert.ok(Math.abs(as[1] - to) < 1e-6 && Math.abs(as[2] - as[1] - 0.5) < 1e-9 && Math.abs(as[1] - as[0] - 0.5) < 1e-9, `${as}`);
  for (const c of g.cracks) {
    assert.equal(c.half, 0.5); assert.ok(c.ex < 1e-6 || c.ex > W - 1e-6 || Math.abs(c.ey - g.hi) < 1e-6 || Math.abs(c.ey - g.lo) < 1e-6, 'to the wall'); assert.ok(Math.hypot(c.ex - c.x, c.ey - c.y) > 1);
  }
  const ev2 = run(g, 1.0); assert.equal(count(ev2, 'crack'), 3); assert.equal(hurts(g, 'cracks'), 1, 'on the middle strip'); assert.ok(first(ev2, 'mend', (e) => e.move === 'cracks'));
  assert.equal(g.cracks.length, 0);
  const o = mk(); run(o, 0.05); o.me.x = 5 + 7 * Math.tan(0.25); o.me.y = -1; run(o, 1.2); assert.equal(hurts(o, 'cracks'), 0, 'between the strips');   // 7 below it the gap is 1.7 either side
  const near = mk({}, -7.5); near.me.y = 0; run(near, 0.05); const c0 = near.cracks.find((c) => Math.abs(c.a - to) < 1e-6);
  near.me.x = 5 + 0.5 + g.me.r * 0.8 + 0.02; run(near, 1.2); assert.equal(hurts(near, 'cracks'), 0, 'just off the strip');
  const edge = mk({}, -7.5); run(edge, 0.05); edge.me.x = 5 + 0.5 + edge.me.r * 0.8 - 0.02; run(edge, 1.2); assert.ok(c0 && hurts(edge, 'cracks') >= 1, 'just on it');
  // below half: the second fan in the gaps
  const b = mk({ hp: 200, max: 500, calls: 2 }); const e1 = run(b, 0.05); assert.ok(first(e1, 'mstart', (e) => e.move === 'cracks' && e.fan === 1));
  b.me.x = 9.9; b.me.y = 0; const base = b.foes[0].base; let t1 = null, t2 = null; const evs = [];
  for (let i = 0; i < 60 * 3.2; i++) { step(b, 0, 0, dt); for (const e of b.events) { if (e.k === 'crack' && e.fan === 1 && t1 === null) t1 = b.t; if (e.k === 'mstart' && e.fan === 2) t2 = b.t; evs.push(e); } b.events.length = 0; b.me.hp = 99; b.me.safe = 9; }
  assert.ok(t1 !== null && t2 !== null && Math.abs(t2 - t1 - 0.55) < 0.05, `the second 0.55 s after: ${t1} ${t2}`);
  const second = evs.filter((e) => e.k === 'crack' && e.fan === 2); assert.equal(second.length, 2);
  for (const e of second) assert.ok([-0.25, 0.25].some((d) => Math.abs(Math.atan2(e.ey - e.y, e.ex - e.x) - base - d) < 1e-6), 'in the gaps');
  assert.equal(count(evs, 'mend', (e) => e.move === 'cracks'), 1, 'one end');
  assert.equal(evs.filter((e) => e.k === 'mstart' && e.move === 'cracks').length, 1);
});
test('cracks: she can leave a strip from its middle, in the first fan and the second', () => {
  for (const d of [4, 6, 8]) assert.ok(canLeave(() => { const g = boss2({ alt: true }, {}, -d); g.me.y = 0; run(g, dt); return g; }, 'cracks', REACT, 1.1), `first fan at ${d}`);
  const mk = () => {   // the second fan has just come up: she stands in the middle of one of its strips
    const h = boss2({ alt: true, hp: 200, max: 500, calls: 2 }, {}, -8); h.me.x = 9.9; h.me.y = 0; h.me.safe = 9;
    run(h, 1.0 + 0.55 + 0.05); h.me.hp = 99;
    const c = h.cracks[0]; assert.ok(c && c.fan === 2, 'the second fan is up');
    h.me.x = c.x + (c.ex - c.x) * 0.5; h.me.y = c.y + (c.ey - c.y) * 0.5; h.me.safe = 0;
    return h;
  };
  assert.ok(canLeave(mk, 'cracks', REACT, 1.05));
});
test('call: at 66 % and 33 % of the health a mushroom and three bugs grow in the last hall, never more than four others, not twice for one share; the push does not touch the boss', () => {
  const g = boss2({ hp: 330, max: 500 }); const ev = run(g, 0.05);
  assert.ok(first(ev, 'mstart', (e) => e.move === 'call') && first(ev, 'call')); assert.equal(g.foes.filter((f) => f.kind === 'crab').length, 1); assert.equal(g.foes.filter((f) => f.kind === 'bug').length, 3);
  for (const c of g.foes.filter((f) => f.kind !== 'boss')) assert.ok(c.born > 0.9, 'they grow');
  assert.equal(g.foes[0].calls, 1);
  const again = boss2({ hp: 330, max: 500, calls: 1 }); run(again, 0.1); assert.equal(again.foes.filter((f) => f.kind === 'crab').length, 0, 'not twice for 66 %');
  const second = boss2({ hp: 160, max: 500, calls: 1 }); run(second, 0.1); assert.equal(second.foes.filter((f) => f.kind !== 'boss').length, 4, 'the second call at 33 %'); assert.equal(second.foes[0].calls, 2);
  const none = boss2({ hp: 100, max: 500, calls: 2 }); run(none, 0.1); assert.equal(none.foes.filter((f) => f.kind === 'crab').length, 0, 'only two calls');
  const capped = (others) => { const h = boss2({ hp: 330, max: 500 }); for (let i = 0; i < others; i++) h.foes.push({ ...h.foes[0], id: ++h.id, kind: 'clam', r: 0.55, wait: 99, act: '', move: '', form: undefined }); run(h, 0.05); return h.foes.filter((f) => f.kind !== 'boss').length; };
  assert.deepEqual([0, 2, 3, 4, 5].map(capped), [4, 4, 4, 4, 5]);
  const p = boss2({ act: 'wind', move: 'call', t: 0.5, full: 0.9, wait: 99 }, { act: 'push' }, -2); assert.ok(act(p)); run(p, 0.02); assert.ok(p.foes[0].act === 'wind' && p.foes[0].move === 'call');
  assert.ok(first(run(arena({ vows: ['fast'] }, [['boss', 5, -8, { wait: 0, form: 2, hp: 330, max: 500 }]], 9), 0.05), 'mstart', (e) => e.move === 'call').t >= 0.45);
});
test('the second boss: the stomp too; ice, a stun and a push mid-chain leave it no worse than waiting', () => {
  const g = boss2({}, {}, -2); const ev = run(g, 0.05); assert.ok(first(ev, 'mstart', (e) => e.move === 'stomp'), 'near: the stomp first');
  for (const [what, at] of [['ice', 0.5], ['ice', 1.3], ['stun', 0.5], ['stun', 1.7], ['ice', 2.4], ['stun', 2.9]]) {
    const h = boss2({}, {}, -9); h.me.x = W - 0.5; h.me.y = 0; run(h, at);
    const f = h.foes[0]; if (what === 'ice') f.ice = 1.5; else f.stun = 1.5;
    let span = 0, worst = 0;
    for (let i = 0; i < 60 * 14; i++) { step(h, 0, 0, dt); h.events.length = 0; h.me.hp = 99; h.me.safe = 9; span = f.act || f.move || f.stuck > 0 || f.pause > 0 ? span + dt : 0; worst = Math.max(worst, span); assert.ok(finite(h)); }
    assert.ok(worst < 12, `${what} at ${at}: ${worst}`);
  }
});
test('the second boss from the start to the end: the chains, the cracks, the calls and the stomps, never more than four others, then the end of the run', () => {
  const seen = {};
  for (const seed of [1, 2]) {
    const g = create(seed, 9, null, { act: 'push' }); g.me.hp = g.max = 99; const b = bot('play', 'focus', ''), p = picker('focus');
    let others = 0;
    while (g.over !== 'won' && g.over !== 'lost' && g.t < 900) {
      if (g.pick) choose(g, p(g)); if (g.act) { const m = g.me; if (g.actReady && g.foes.some((f) => !f.sleep && f.born <= 0 && Math.hypot(f.x - m.x, f.y - m.y) < 2.5)) act(g); }
      const [x, y] = b(g, dt); step(g, x, y, dt); assert.ok(finite(g), 'finite');
      others = Math.max(others, g.foes.filter((f) => f.kind !== 'boss').length);
      for (const e of g.events) seen[e.k + (e.move ? ':' + e.move : '')] = (seen[e.k + (e.move ? ':' + e.move : '')] || 0) + 1; g.events.length = 0;
    }
    assert.equal(g.over, 'won', `seed ${seed}: the end of the run (${g.t.toFixed(0)} s)`); assert.ok(others <= 4, `others ${others}`);
  }
  for (const k of ['mstart:chain', 'mstart:cracks', 'mstart:call', 'mstart:stomp', 'ram', 'crack', 'stuck']) assert.ok(seen[k] > 0, `${k} seen`);
  assert.ok(seen['mstart:call'] >= 2 * 1, 'calls');
});

// ---------- the rules of all of them ----------
test('threats: a trail, a row of rocks and a fan are one threat each; the limit holds; crowd lets one more in', () => {
  const g = arena({}, [['clam', 5, -7, { wait: 0, n: 1 }], ['crab', 3, -2, { wait: 0 }], ['crab', 7, -2, { wait: 0 }]], 2); g.part.threats = 1;
  let top = 0; for (let i = 0; i < 60 * 6; i++) { step(g, 0, 0, dt); top = Math.max(top, busy(g)); g.events.length = 0; g.me.hp = 99; g.me.safe = 9; g.me.still = 0; }
  assert.equal(top, 1, 'one at a time');
  const c = arena({ vows: ['crowd'] }, [['clam', 5, -7, { wait: 0, n: 1 }], ['crab', 3, -2, { wait: 0 }], ['crab', 7, -2, { wait: 0 }]], 2); c.part.threats = 1;
  top = 0; for (let i = 0; i < 60 * 6; i++) { step(c, 0, 0, dt); top = Math.max(top, busy(c)); c.events.length = 0; c.me.hp = 99; c.me.safe = 9; c.me.still = 0; }
  assert.equal(top, 2, 'crowd: two');
  const b = boss2({ alt: true }); b.part.threats = 1; b.foes.push({ ...b.foes[0], id: ++b.id, kind: 'crab', r: 0.5, form: undefined, hp: 500 }); b.foes[1].wait = 0;
  top = 0; for (let i = 0; i < 60 * 4; i++) { step(b, 0, 0, dt); top = Math.max(top, busy(b)); b.events.length = 0; b.me.hp = 99; b.me.safe = 9; b.me.still = 0; } assert.equal(top, 1, 'the fan and a mushroom: one');
});
test('nothing begins out of her sight: every move waits while she is further than the reach', () => {
  const far = (kind, at, extra = {}) => { const g = arena({}, [[kind, 5, -RULES.reach - 4, { wait: 0, form: kind === 'boss' ? 2 : undefined, hop: true, n: 1, alt: true, ...extra }]], at); return count(run(g, 0.8), 'mstart') + count(run(g, 0.1), 'wind'); };
  assert.equal(far('crab', 5), 0); assert.equal(far('clam', 5), 0); assert.equal(far('ray', 5), 0); assert.equal(far('boss', 9), 0); assert.equal(far('boss', 4, { form: 1, hp: 100 }), 0);
});
test('the vow of the fast: every new wind-up shorter, none under 0.45 s', () => {
  const ts = [];
  const go = (foes, at) => { const g = arena({ vows: ['fast'] }, foes, at); for (const e of run(g, 0.3)) if (e.k === 'mstart') ts.push(e.t); };
  go([['crab', 5, -4, { wait: 0, hop: true }]], 2); go([['clam', 5, -7, { wait: 0, n: 1 }]], 2); go([['boss', 5, -2, { wait: 0, form: 1 }]], 4); go([['boss', 5, -8, { wait: 0, form: 2, alt: true }]], 9);
  go([['boss', 5, -8, { wait: 0, form: 2 }]], 9); go([['boss', 5, -8, { wait: 0, form: 1, hp: 100 }]], 4);
  assert.equal(ts.length, 6); for (const t of ts) assert.ok(t >= 0.45 - 1e-9, `${t}`);
  const r = arena({ vows: ['fast'] }, [['ray', 0.6, 0, { act: 'wind', t: 0.01, full: 0.75, a: 0 }]], 5); run(r, 0.7);
  assert.ok(Math.abs(r.foes[0].full - 0.45) < 1e-9, 'the second dash: 0.5 × 0.8 = 0.4, but not under 0.45');
});
test('the push: it knocks down the leap, the dash and the flower\'s cast and turns the circles, and does not touch the bosses and the cracks', () => {
  const g = arena({ act: 'push' }, [['boss', 5, -2, { wait: 0, form: 2, alt: true }]], 9); g.me.y = 0; g.foes[0].y = -5; g.cracks.push({ x: 5, y: -5, a: Math.PI / 2, ex: 5, ey: 100, half: 0.5, t: 0, full: 1, set: 1, own: 0, fan: 1 });
  assert.ok(act(g)); assert.equal(g.cracks.length, 1); assert.equal(g.cracks[0].rev, undefined);
});

// ---------- the player and the numbers ----------
test('danger: the bot sees the leap, the trail, the stomp, the rocks and the strips, and leaves them after its 0.22 s', () => {
  const g = leaper(); run(g, 0.05); assert.ok(danger(g, 5, 0) > 0 && danger(g, 9, 0) === 0, 'the leap circle');
  const c = boss2({ alt: true }); run(c, 0.05); assert.ok(danger(c, 5, 0) > 0, 'the middle strip'); assert.equal(danger(c, 5 + 7 * Math.tan(0.25), -1), 0, 'the gap');
  const s = boss1(); run(s, 0.05); assert.ok(danger(s, 5, 0) > 0);
  const t = flower(); run(t, 0.3); assert.ok(danger(t, 5, 0) > 0);
  for (const mk of [() => leaper(), () => { const g = boss1(); g.foes[0].y = -2.2; return g; }, () => flower(), () => boss2({ alt: true }), () => boss2({ hp: 200, max: 500, alt: true })]) {   // the bot on the spot: it steps out and takes no heart
    let hurt = 0;
    for (const seed of [1, 2, 3, 4]) {
      const g = mk(); g.rnd = create(seed).rnd; const b = bot('play', 'any', ''); g.me.hp = 99; g.me.safe = 0;
      for (let i = 0; i < 60 * 3; i++) { const [x, y] = b(g, dt); step(g, x, y, dt); g.events.length = 0; g.me.safe = 0; }
      hurt += 99 - g.me.hp;
    }
    assert.ok(hurt <= 4, `the bot took ${hurt} hearts in 4 tries`);
  }
});
test('g.log.hurts: what each attack took, by part; the sum is the hits; the run is one run for one seed', () => {
  const a = play('play', 'focus', 7, 1200, { act: 'push' }), b = play('play', 'focus', 7, 1200, { act: 'push' });
  assert.deepEqual([a.t, a.hits, a.over, a.log.hurts, a.log.hurtAt], [b.t, b.hits, b.over, b.log.hurts, b.log.hurtAt]);
  const keys = new Set();
  for (const seed of seeds(10)) { const g = play('play', 'focus', seed, 1200, { act: 'push' }); assert.equal(Object.values(g.log.hurts).reduce((x, y) => x + y, 0), g.hits); assert.equal(Object.values(g.log.hurtAt).flatMap((o) => Object.values(o)).reduce((x, y) => x + y, 0), g.hits); for (const k of Object.keys(g.log.hurts)) keys.add(k); }
  for (const k of ['crab', 'ray', 'clam']) assert.ok(keys.has(k), k);
});
test('the bot while a mushroom leaps: it keeps its aim, shoots on and the mushroom falls; nothing is lost on the way', () => {
  for (const seed of [1, 2, 3]) {
    const g = arena({ act: 'push' }, [['crab', 5, -4, { wait: 0, hp: 60, max: 60 }]], 2, seed); g.me.hp = g.max = 99; g.rocks = [{ x: 3, y: -2, r: 0.8 }];
    const b = bot('play', 'any', ''), ev = [];
    for (let i = 0; i < 60 * 40 && g.foes.length; i++) {
      const f = g.foes[0]; if (f && f.hop === undefined) f.hop = true;
      const [x, y] = b(g, dt); step(g, x, y, dt); ev.push(...g.events); g.events.length = 0; g.me.safe = 0; assert.ok(finite(g));
    }
    assert.equal(g.foes.length, 0, `seed ${seed}: the mushroom is shot (${g.t.toFixed(0)} s)`); assert.ok(count(ev, 'leap') >= 1, 'it leapt'); assert.ok(count(ev, 'shot') + count(ev, 'volley') >= 5);
    assert.ok(hurts(g, 'leap') <= 1, `the bot kept out of the circle: ${hurts(g, 'leap')}`);
  }
});
test('sixty runs of bots with different crossbows end without a hang or a number that is not a number', () => {
  const bows = ['', ...Object.keys(BOWS)], ats = [0, 2, 5, 3, 9, 6];
  let ended = 0;
  for (let i = 0; i < 60; i++) {
    const bow = bows[i % bows.length], at = ats[i % ats.length], g = create(100 + i, at, null, { bow, act: 'push' }), b = bot('play', i % 2 ? 'any' : 'focus', bow), p = picker(i % 2 ? 'any' : 'focus');
    let ok = true;
    while (!g.over && g.t < 700) {
      if (g.pick) choose(g, p(g)); if (g.act) { const m = g.me; if (g.actReady && g.foes.some((f) => !f.sleep && f.born <= 0 && Math.hypot(f.x - m.x, f.y - m.y) < 2.6)) act(g); }
      const [x, y] = b(g, dt); step(g, x, y, dt); g.events.length = 0;
      if ((g.t * 60 | 0) % 30 === 0 && !finite(g)) { ok = false; break; }
    }
    assert.ok(ok && finite(g), `run ${i}: numbers`); assert.ok(g.over, `run ${i}: not over at ${g.t.toFixed(0)} s (bow ${bow || 'plain'}, part ${at + 1})`);
    ended++;
  }
  assert.equal(ended, 60);
});
